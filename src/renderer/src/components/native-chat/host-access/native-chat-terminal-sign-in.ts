import { HOSTS_BEFORE, isMethodMissing } from '#shared/older-versions/hosts-before'
import { useMemo } from 'react'
import { useAppStore } from '@/store/index'
import { callStructuredAgentSession } from '@/runtime/native-chat/requests/structured-agent-session-call'
import { readRuntimeHostStatusEntry } from '@/store/slices/runtime-status/views/runtime-status-owner'
import { worktreeUsesWslPath } from '@/store/terminals/tabs/creation/terminal-workspace-routing'
import { resolveTerminalCreatedShell } from '@/store/terminals/tabs/creation/terminal-created-shell'
import { agentSessionSignInEnv } from '../../../../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { withTimeout } from '../../../../../shared/concurrency/promise-timeout-fallback'
import type { RuntimeClientTarget } from '../../../../../shared/remote-runtime/host-catalog/runtime-client-target'
import { lastVerifiedRuntimeStatus } from '../../../../../shared/remote-runtime/host-status/runtime-host-status'
import { isWslShellName } from '../../../../../shared/shell/launch/local-windows-terminal-runtime'
import type { NativeChatHostCommandTerminal } from './native-chat-host-command-terminal'
import type { NativeChatSignIn } from './native-chat-host-setup'

/** A slow host must not hold the press: the sign-in opens with the agent's own env instead. */
export const NATIVE_CHAT_SIGN_IN_ENV_TIMEOUT_MS = 3_000

/** The sign-in terminal's env: the agent's own, plus the account home the chat's launch pins. */
export async function readNativeChatSignInEnv(
  target: RuntimeClientTarget,
  sessionId: string,
  agent: string
): Promise<Record<string, string> | undefined> {
  return (await readNativeChatSignInSetup(target, sessionId, agent)).env
}

type SignInSetup = { env: Record<string, string>; program?: string }

/** The setup read behind a sign-in: the terminal's env and the host's resolved program, if any. */
async function readNativeChatSignInSetup(
  target: RuntimeClientTarget,
  sessionId: string,
  agent: string
): Promise<{ env: Record<string, string> | undefined; program?: string }> {
  // An older host has no such read; its sign-in uses the terminal's own home, as before.
  const answer = await withTimeout(
    callStructuredAgentSession(target, 'agentSession.signInEnv', {
      sessionId
    }).then(
      (value): SignInSetup => value,
      (error: unknown): SignInSetup => {
        if (!isMethodMissing(error, HOSTS_BEFORE.v1_4_292)) {
          console.warn('[native-chat] sign-in opens without the chat account home', error)
        }
        return { env: {} }
      }
    ),
    NATIVE_CHAT_SIGN_IN_ENV_TIMEOUT_MS,
    undefined
  )
  const env = { ...agentSessionSignInEnv(agent), ...answer?.env }
  return {
    env: Object.keys(env).length > 0 ? env : undefined,
    ...(answer?.program ? { program: answer.program } : {})
  }
}

/** The program this chat's host launches `agent` with, when it is not the stock name on PATH. */
export function readNativeChatSignInProgram(
  target: RuntimeClientTarget,
  sessionId: string,
  agent: string
): Promise<string | undefined> {
  return readNativeChatSignInSetup(target, sessionId, agent).then((setup) => setup.program)
}

/** Whether the sign-in terminal runs in WSL on a Windows host. The host's account home is a Windows
 *  path WSLENV forwards untranslated, so it keeps the agent's own home there. */
function nativeChatSignInRunsInWsl(target: RuntimeClientTarget, worktreeId: string): boolean {
  const state = useAppStore.getState()
  if (target.kind === 'local') {
    // The shell the sign-in tab gets, from the repo's project runtime as createTab resolves it.
    const { createdShellOverride } = resolveTerminalCreatedShell(
      state,
      worktreeId,
      undefined,
      undefined,
      undefined
    )
    return isWslShellName(createdShellOverride)
  }
  const status = lastVerifiedRuntimeStatus(readRuntimeHostStatusEntry(target.environmentId))
  return (
    status?.hostPlatform === 'win32' &&
    (isWslShellName(status.terminalWindowsShell ?? undefined) ||
      worktreeUsesWslPath(state, worktreeId))
  )
}

/** Sign-in by running `command` in a terminal on the chat's host, signed into the chat's account. */
export function useNativeChatTerminalSignIn(
  input: {
    agent: string
    sessionId: string
    target: RuntimeClientTarget
    worktreeId: string | null
  },
  terminal: NativeChatHostCommandTerminal | null,
  command: string | null,
  displayCommand: string | null,
  /** Rewrites the line for the program the host resolved, when the agent's CLI is not on PATH. */
  rewriteForProgram?: (program: string) => string | null
): NativeChatSignIn | null {
  const { agent, sessionId, target, worktreeId } = input
  return useMemo(
    () =>
      command && terminal
        ? {
            signingIn: terminal.opening,
            signIn: () => {
              const inWsl = worktreeId !== null && nativeChatSignInRunsInWsl(target, worktreeId)
              const env = () =>
                inWsl
                  ? Promise.resolve(agentSessionSignInEnv(agent))
                  : readNativeChatSignInEnv(target, sessionId, agent)
              // The host knows the program its own launch runs; the stock name may be nothing there.
              const line = rewriteForProgram
                ? readNativeChatSignInProgram(target, sessionId, agent)
                    .catch(() => undefined)
                    .then((program) => (program ? rewriteForProgram(program) : null) ?? command)
                : Promise.resolve(command)
              void line.then((resolved) => terminal.open(resolved, env))
            },
            loginCommand: displayCommand ?? command
          }
        : null,
    [agent, sessionId, target, worktreeId, command, displayCommand, rewriteForProgram, terminal]
  )
}
