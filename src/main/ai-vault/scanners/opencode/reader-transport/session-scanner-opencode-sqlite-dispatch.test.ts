import { describe, expect, it } from 'vitest'
import {
  openCodeSqliteReaderKey,
  openCodeSqliteSqlAgent
} from './session-scanner-opencode-sqlite-dispatch'

describe('OpenCode SQLite reader routing', () => {
  it('serves ChatCode from the OpenCode 1 reader under its own agent', () => {
    expect(openCodeSqliteReaderKey('chatcode')).toBe('chatcode')
    expect(openCodeSqliteSqlAgent('chatcode')).toBe('chatcode')
  })

  it('keeps ZCode on the OpenCode 1 reader while its SQL stays ZCode dialect', () => {
    expect(openCodeSqliteReaderKey('zcode')).toBe('opencode')
    expect(openCodeSqliteSqlAgent('zcode')).toBe('zcode')
  })

  it('routes each other store to its own reader with OpenCode SQL', () => {
    // `opencode` is the default; the readers it shares are named explicitly.
    for (const agent of ['opencode2', 'hermes', 'devin'] as const) {
      expect(openCodeSqliteReaderKey(agent), agent).toBe(agent)
      expect(openCodeSqliteSqlAgent(agent), agent).toBe('opencode')
    }
    expect(openCodeSqliteReaderKey(undefined)).toBe('opencode')
    expect(openCodeSqliteSqlAgent(undefined)).toBe('opencode')
  })
})
