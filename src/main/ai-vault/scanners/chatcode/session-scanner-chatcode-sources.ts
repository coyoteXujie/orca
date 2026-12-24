import { homedir } from 'node:os'
import { join } from 'node:path'
import type { AiVaultScanIssue } from '../../../../shared/ai-vault/contracts/ai-vault-types'
import type { AiVaultScanOptions, SessionFileDiscovery } from '../../session-scanner-types'
import { discoverStandaloneSqliteSessions } from '../opencode/sqlite/session-scanner-opencode-sqlite-discovery'

/** ChatCode follows the XDG specification: its whole store lives in `$XDG_DATA_HOME/chatcode`. */
export function chatcodeDataDirectory(
  environment: Readonly<Record<string, string | undefined>> = process.env,
  homePath = homedir()
): string {
  return join(environment.XDG_DATA_HOME?.trim() || join(homePath, '.local', 'share'), 'chatcode')
}

export function chatcodeDatabasePath(
  environment: Readonly<Record<string, string | undefined>> = process.env,
  homePath = homedir()
): string {
  return join(chatcodeDataDirectory(environment, homePath), 'chatcode.db')
}

export function chatcodeDiscoveries(
  options: AiVaultScanOptions,
  wslHomeDirs: readonly string[],
  limit: number,
  issues: AiVaultScanIssue[]
): Promise<SessionFileDiscovery>[] {
  const paths = options.chatcodeDbPath
    ? [options.chatcodeDbPath]
    : [
        chatcodeDatabasePath(),
        ...wslHomeDirs.map((home) => join(home, '.local', 'share', 'chatcode', 'chatcode.db'))
      ]
  return [...new Set(paths)].map((dbPath) =>
    discoverStandaloneSqliteSessions('chatcode', dbPath, options, limit, issues)
  )
}
