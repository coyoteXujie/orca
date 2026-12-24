import { homedir } from 'node:os'
import { join } from 'node:path'
import {
  isChatCodeCliSessionLogPath,
  selectChatCodeCliCanonicalGenerationFiles
} from '../../../../shared/chatcode-cli-session-log'
import type { AiVaultAgentSource } from '../../discovery/session-scanner-agent-sources'

export function getChatCodeCliHome(): string {
  return process.env.CHATCODE_CLI_HOME?.trim() || join(homedir(), '.chatcode-cli')
}

function chatcodeCliSessionRootDirs(
  overrideDir: string | undefined,
  wslHomeDirs: readonly string[]
): string[] {
  const localRoot = overrideDir ?? join(getChatCodeCliHome(), 'sessions')
  const defaultHomeRoot = join(homedir(), '.chatcode-cli', 'sessions')
  const roots = [localRoot]
  if (!overrideDir && defaultHomeRoot !== localRoot) {
    roots.push(defaultHomeRoot)
  }
  for (const wslHome of wslHomeDirs) {
    roots.push(join(wslHome, '.chatcode-cli', 'sessions'))
  }
  return roots
}

/** Scans `$CHATCODE_CLI_HOME/sessions/<cwd-slug>/<session-id>/session(.vN)?.jsonl(.zstd)?`, selecting the highest canonical generation per session. */
export const CHATCODE_CLI_AGENT_SOURCE: AiVaultAgentSource = {
  rootDirs: (options, wslHomeDirs) =>
    chatcodeCliSessionRootDirs(options.chatcodeCliSessionsDir, wslHomeDirs),
  extensions: ['.jsonl', '.zstd'],
  filePredicate: isChatCodeCliSessionLogPath,
  selectFiles: selectChatCodeCliCanonicalGenerationFiles,
  dedupeRealRootDirs: true
}
