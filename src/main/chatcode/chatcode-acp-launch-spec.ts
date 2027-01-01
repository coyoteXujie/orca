import { join } from 'node:path'
import type { AcpLaunchSpec } from '../acp/launch/acp-launch-contract'
import { OPENCODE_ACP_DIALECT } from '../acp/acp-dialects/opencode-dialect'
import { directoryAccountBinding } from '../acp/launch/acp-account-binding'
import { deliverKiloInstructions } from '../acp/launch/acp-instructions'
import {
  OPENCODE_MODEL_LISTING_ARGS,
  parseOpenCodeModelListing
} from '../opencode/model-launch/opencode-model-catalog-listing'
import {
  openCodeUserConfigFiles,
  type OpenCodeConfigLayout
} from '../opencode/model-launch/opencode-model-config-files'
import { agentSessionSetupFor } from '../../shared/agent-session/lifecycle/launch/agent-session-setup-commands'
import { openCodeForkSessionHistory } from '../opencode/transcripts/opencode-session-history'
import { chatCodeInstallDirectories, resolveChatCodeBinary } from './chatcode-binary'

/** `chatcode auth login` alone names nothing on PATH; read lazily so an install is picked up. */
function chatCodeLoginCommand(): string[] {
  const setup: readonly string[] = agentSessionSetupFor('chatcode')?.loginCommand ?? []
  const binary = resolveChatCodeBinary()
  return binary && setup.length > 0 ? [binary, ...setup.slice(1)] : [...setup]
}

const CHATCODE_CONFIG_LAYOUT: OpenCodeConfigLayout = {
  app: 'chatcode',
  names: ['chatcode.jsonc', 'chatcode.json', 'opencode.jsonc', 'opencode.json'],
  homeFolders: ['.chatcode']
}

// Chinaunicom's ChatCode is an OpenCode/Kilo fork installed as a VS Code extension: its CLI is the
// extension folder's `bin/code`, it keeps sign-in and sessions in `<XDG_DATA_HOME>/chatcode`, and it
// answers ACP on `chatcode acp`. Its own KILO_-era environment names still drive instructions and
// the question tool, and its `models --verbose` listing is OpenCode 1.x's.
export const CHATCODE_LAUNCH_SPEC: AcpLaunchSpec = {
  agent: 'chatcode',
  // No fixed command name exists: the CLI lives in a versioned extension folder, so a launch
  // resolves the newest installed release (and an absolute path needs no PATH entry to be found).
  get command() {
    return resolveChatCodeBinary() ?? 'chatcode'
  },
  args: () => ['acp'],
  // Its ACP cannot answer the question tool.
  env: { KILO_ENABLE_QUESTION_TOOL: 'false' },
  // ChatCode's Build mode is `code`; `plan` is its only read-only plan mode.
  dialect: { ...OPENCODE_ACP_DIALECT, interactionModes: { default: 'code', plan: 'plan' } },
  historyCatchUp: 'user-message-id',
  // No `chatcode` on PATH: the sign-in line must name the extension binary the launch resolves.
  get loginCommand() {
    return chatCodeLoginCommand()
  },
  account: directoryAccountBinding('XDG_DATA_HOME', (homePath) =>
    join(homePath, '.local', 'share')
  ),
  // The extension folder's `bin`, beside the resolved CLI.
  installDirectories: (input) => {
    const directories = chatCodeInstallDirectories(input)
    return directories.length > 0 ? directories : [join(input.homePath, '.chatcode', 'bin')]
  },
  modelDiscovery: {
    kind: 'command',
    args: OPENCODE_MODEL_LISTING_ARGS,
    parse: parseOpenCodeModelListing,
    listingNamesConfiguredModel: false
  },
  // Project config is left out: one listing serves every folder, so it must not follow any one.
  modelConfigFiles: (input) => openCodeUserConfigFiles(input, CHATCODE_CONFIG_LAYOUT),
  // Read again at every start, so a reopened conversation takes the current ones.
  instructions: deliverKiloInstructions,
  compaction: true,
  transcriptImport: null,
  sessionHistory: openCodeForkSessionHistory('chatcode')
}
