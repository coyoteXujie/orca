import type { AiVaultSession } from '../../../../shared/ai-vault/contracts/ai-vault-types'
import { createDshSessionResumeState, parseDshSessionFile } from '../dsh/session-scanner-dsh-parser'
import type { FileWithMtime, ResumableSessionParseState } from '../../session-scanner-types'
import type { TranscriptMessageSink } from '../../transcripts/session-transcript-consumers'
import type { SkippedTranscriptRecord } from '../../transcripts/session-transcript-record-budget'

// ChatCode CLI is a DSH fork with an identical session log format, so the DSH parser runs labelled `chatcode`.
export function createChatCodeCliSessionResumeState(
  file: FileWithMtime,
  messages?: TranscriptMessageSink
): ResumableSessionParseState {
  return createDshSessionResumeState(file, messages, 'chatcode-cli')
}

/** Parses a ChatCode JSONL or concatenated-Zstandard session log into a Session History row. */
export function parseChatCodeCliSessionFile(
  file: FileWithMtime,
  platform: NodeJS.Platform = process.platform,
  messages?: TranscriptMessageSink,
  signal?: AbortSignal,
  onSkippedRecords?: (records: SkippedTranscriptRecord[]) => void
): Promise<AiVaultSession | null> {
  return parseDshSessionFile(file, platform, messages, signal, onSkippedRecords, 'chatcode-cli')
}
