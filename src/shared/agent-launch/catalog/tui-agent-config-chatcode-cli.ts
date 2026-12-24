import type { TuiAgentConfigSource } from './tui-agent-config-types'

/** ChatCode CLI is a DSH fork: same dsh-tui composer marker, Enter-retry budget and Node launcher. */
export const CHATCODE_CLI_TUI_AGENT_CONFIG: TuiAgentConfigSource = {
  detectCmd: 'chatcode-cli',
  detectCmdAliases: ['cco'],
  // Pin the TUI profile so CHATCODE_CLI_DEFAULT_PROFILE=web cannot open the browser app in a pane.
  launchCmd: 'chatcode-cli cli',
  // The bin is a Node launcher, so recognition leans on the node entrypoint identities.
  expectedProcess: 'chatcode-cli',
  promptInjectionMode: 'stdin-after-start',
  draftPasteReadySignal: 'dsh-composer-prompt',
  submitRetryDelayMs: 1000,
  submitRetryBudgetMs: 30_000
}
