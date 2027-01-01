import {
  quoteCmdDoubleQuoted,
  quotePosixShellUnlessPlain
} from '#shared/shell/launch/shell-argument-quoting'
import type {
  AiVaultPrepareSessionResumeArgs,
  AiVaultPrepareSessionResumeResult
} from '#shared/ai-vault/resume/ai-vault-resume-preparation'
import type { AiVaultSearchResponse } from '#shared/ai-vault/search/ai-vault-search-types'
import { buildAiVaultResumeCommand } from '#shared/ai-vault/resume/ai-vault-resume-command'
import { LOCAL_EXECUTION_HOST_ID } from '#shared/execution-host/execution-host'
import { isWslUncPath } from '#shared/file-access/wsl-paths'
import { resolveChatCodeBinary } from './chatcode-binary'

/** A hit whose transcript this machine scans: only then does this machine's binary apply. */
function isLocalHit(executionHostId: string | undefined): boolean {
  return executionHostId === undefined || executionHostId === LOCAL_EXECUTION_HOST_ID
}

/**
 * ChatCode's CLI deliberately has no `chatcode` on PATH: it ships inside a versioned VS Code
 * extension folder, so a scanned `chatcode --session <id>` names nothing the user can run.
 * Resume therefore reports the extension's own absolute binary, the way OpenCode 2 reports
 * the command its host actually has.
 */
export function installedChatCodeCommand(
  platform: NodeJS.Platform = process.platform
): string | undefined {
  const binary = resolveChatCodeBinary()
  if (!binary) {
    return undefined
  }
  // The resume line spells the program for the shell that will run it; cmd.exe keeps the single
  // quotes of POSIX quoting verbatim and then cannot find the file.
  return platform === 'win32' ? quoteCmdDoubleQuoted(binary) : quotePosixShellUnlessPlain(binary)
}

export async function withInstalledChatCodeCommand(
  args: Pick<AiVaultPrepareSessionResumeArgs, 'agent' | 'filePath'> | { agent?: string },
  result: AiVaultPrepareSessionResumeResult
): Promise<AiVaultPrepareSessionResumeResult> {
  // A transcript under a WSL or SSH share belongs to that host's shell, where this path is wrong.
  const filePath = 'filePath' in args ? args.filePath : undefined
  if (args.agent !== 'chatcode' || (filePath && isWslUncPath(filePath))) {
    return result
  }
  const installedAgentCommand = installedChatCodeCommand()
  return installedAgentCommand ? { ...result, installedAgentCommand } : result
}

/** Search hits carry a scanned resume line; swap in the extension binary for this host's rows only. */
export async function withInstalledChatCodeSearchCommands(
  response: AiVaultSearchResponse
): Promise<AiVaultSearchResponse> {
  if (response.kind !== 'results') {
    return response
  }
  // A remote row's line belongs to that host's shell, where this machine's extension path is wrong.
  const command = response.hits.some(
    (hit) => hit.agent === 'chatcode' && isLocalHit(hit.executionHostId)
  )
    ? installedChatCodeCommand()
    : undefined
  if (!command) {
    return response
  }
  return {
    ...response,
    hits: response.hits.map((hit) =>
      hit.agent === 'chatcode' && hit.resumeCommand !== undefined && isLocalHit(hit.executionHostId)
        ? {
            ...hit,
            resumeCommand: buildAiVaultResumeCommand({
              agent: 'chatcode',
              sessionId: hit.sessionId,
              cwd: hit.cwd,
              platform: process.platform,
              commandOverride: command
            })
          }
        : hit
    )
  }
}
