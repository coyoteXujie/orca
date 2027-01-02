import {
  isLegacyAgentSessionAccountHome,
  type AgentSessionAccountHome
} from '../../../../../../shared/agent-session/lifecycle/accounts/agent-session-account-home'
import { isAgentSessionHandleProvider } from '../../../../../../shared/agent-session/lifecycle/provider-handles/agent-session-provider-handle'
import {
  agentSessionSetupFor,
  type AgentSessionSignInEnv
} from '../../../../../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { isNativeLocalLocation } from '../../../../../../shared/execution-host/execution-host'
import { OptionsParams } from '../../../../../../shared/rpc-contract/structured-agent-session/structured-agent-session-core-params'
import { acpLaunchSpecForAccount } from '../../../../../acp/launch/acp-launch-command'
import { acpLaunchSpecFor } from '../../../../../agent-acp/acp-launch-registry'
import { structuredAgentSettingsEnv } from '../../../../agent-session/environment/structured-agent-launch-env'
import { structuredAgentRuntimeMetadata } from '../../../../agent-session/installation/structured-agent-runtime-metadata'
import { resolveHostStructuredAgentLaunchEnvironment } from '../../../../agent-session/launch/structured-agent-launch-support'
import { defineMethod } from '../../../core'
import { requireInstalledStructuredHost } from '../creation/structured-agent-session-gate'

/** The account-home variable and allowed edition selector as the chat sets them, so a sign-in
 *  terminal authenticates against the same account and site. Do not expose the rest of launchEnv. */
export function agentSessionSignInAccountEnv(
  provider: string,
  home: AgentSessionAccountHome,
  launchEnv: Record<string, string>
): Record<string, string> {
  if (!isLegacyAgentSessionAccountHome(home)) {
    return {}
  }
  const spec = acpLaunchSpecFor(provider)
  if (!spec) {
    // A non-ACP chat (Pi) launches with the record's home as it is, as pinnedAgentSessionLaunchEnv sets it.
    return { [home.variable]: home.path }
  }
  const backend = spec.hostBackend
  // A host program's Orca home (agy's) copies its login from the program's own home.
  if (backend?.pins(home) && !backend.ownLogin?.(home)) {
    return {}
  }
  const account = acpLaunchSpecForAccount(spec, home).account
  if (!('accountHomeVariable' in account.pin)) {
    return {}
  }
  const variable = account.pin.accountHomeVariable
  const value = account.environment(home, launchEnv)[variable]
  const env: Record<string, string> = value === undefined ? {} : { [variable]: value }
  if (provider === 'codebuddy') {
    const edition = launchEnv.CODEBUDDY_INTERNET_ENVIRONMENT
    // Pass only documented edition values, never arbitrary settings or credentials.
    if (
      edition === 'internal' ||
      edition === 'ioa' ||
      edition === 'cloudhosted' ||
      edition === 'selfhosted'
    ) {
      env.CODEBUDDY_INTERNET_ENVIRONMENT = edition
    }
  }
  return env
}

/** The program this host's own launch of `agent` runs, when it is not the stock name the sign-in
 *  table spells. ChatCode ships its CLI inside a VS Code extension, so `chatcode` names nothing. */
async function resolvedSignInProgram(
  agent: string,
  settings: Parameters<typeof resolveHostStructuredAgentLaunchEnvironment>[1]
): Promise<string | undefined> {
  const resolve = structuredAgentRuntimeMetadata(agent)?.chatProgram?.resolve
  if (!resolve) {
    return undefined
  }
  const env = await resolveHostStructuredAgentLaunchEnvironment(agent, settings)
  const resolved = await Promise.resolve(resolve(env, settings)).catch(() => null)
  // A Command setting with leading args is the user's line; the stock name already covers it.
  if (!resolved || resolved.prefixArgs.length > 0) {
    return undefined
  }
  const stock = agentSessionSetupFor(agent)?.loginCommand[0]
  return stock !== undefined && resolved.command !== stock ? resolved.command : undefined
}

export const STRUCTURED_AGENT_SESSION_SIGN_IN_ENV_METHODS = [
  defineMethod({
    name: 'agentSession.signInEnv',
    permission: 'workspace',
    share: 'not-shared',
    callers: { phone: 'refused', teammate: { class: 'scoped', hostWindow: 'none' } },
    params: OptionsParams,
    handler: async ({ sessionId }, ctx): Promise<AgentSessionSignInEnv> => {
      const host = await requireInstalledStructuredHost(ctx, sessionId)
      const saved = host.deps.store.getRecord(sessionId)
      // Claude and Codex sign in to a managed or system account; a WSL or remote chat's home isn't this host's.
      if (
        !saved ||
        isAgentSessionHandleProvider(saved.provider) ||
        !isNativeLocalLocation(saved.location)
      ) {
        return { env: {} }
      }
      // The account the chat's next turn launches on, as its launch resolves it.
      const home =
        (await host.deps.launchAccountHome?.(saved).catch(() => null)) ?? saved.accountHome
      const settings = ctx.runtime.parts.host.requireStore().getSettings()
      const program = await resolvedSignInProgram(saved.provider, settings).catch(() => undefined)
      return {
        env: agentSessionSignInAccountEnv(
          saved.provider,
          home,
          structuredAgentSettingsEnv(saved.provider, settings)
        ),
        ...(program ? { program } : {})
      }
    }
  })
]
