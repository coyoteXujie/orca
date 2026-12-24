import {
  dshHomeFromSessionFilePath,
  isDshSessionLogPath,
  selectDshCanonicalGenerationFiles
} from './dsh-session-log'

// ChatCode CLI is a DSH fork: it keeps the `<home>/sessions/<cwd-slug>/<session-id>/session(.vN)?.jsonl(.zstd)?`
// layout and log format, but resolves its own home (`$CHATCODE_CLI_HOME`, default `~/.chatcode-cli`).
export const CHATCODE_CLI_HOME_ENV = 'CHATCODE_CLI_HOME'

export const isChatCodeCliSessionLogPath = isDshSessionLogPath
export const selectChatCodeCliCanonicalGenerationFiles = selectDshCanonicalGenerationFiles

/** Extracts `<chatcodeCliHome>` from `<chatcodeCliHome>/sessions/<cwd-slug>/<session-id>/session*.jsonl*`. */
export function chatcodeCliHomeFromSessionFilePath(filePath: string | undefined): string | null {
  return dshHomeFromSessionFilePath(filePath)
}
