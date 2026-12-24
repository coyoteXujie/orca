import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { AiVaultScanIssue } from '../../../../shared/ai-vault/contracts/ai-vault-types'
import { chatcodeDatabasePath, chatcodeDataDirectory } from './session-scanner-chatcode-sources'

const roots: string[] = []

function tempRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'chatcode-vault-'))
  roots.push(root)
  return root
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

describe('chatcode store location', () => {
  it('puts the store under XDG_DATA_HOME when the environment sets it', () => {
    const data = tempRoot()

    expect(chatcodeDataDirectory({ XDG_DATA_HOME: data }, '/home/user')).toBe(
      join(data, 'chatcode')
    )
    expect(chatcodeDatabasePath({ XDG_DATA_HOME: data }, '/home/user')).toBe(
      join(data, 'chatcode', 'chatcode.db')
    )
  })

  it('falls back to ~/.local/share/chatcode', () => {
    expect(chatcodeDataDirectory({}, '/home/user')).toBe(
      join('/home/user', '.local', 'share', 'chatcode')
    )
    expect(chatcodeDatabasePath({ XDG_DATA_HOME: '   ' }, '/home/user')).toBe(
      join('/home/user', '.local', 'share', 'chatcode', 'chatcode.db')
    )
  })

  it('discovers the single configured database once', async () => {
    const { chatcodeDiscoveries } = await import('./session-scanner-chatcode-sources')
    const root = tempRoot()
    const dbPath = join(root, 'chatcode', 'chatcode.db')
    const issues: AiVaultScanIssue[] = []

    const discoveries = await Promise.all(
      chatcodeDiscoveries({ unlimited: true, chatcodeDbPath: dbPath }, [], 10, issues)
    )

    expect(discoveries).toHaveLength(1)
    expect(discoveries[0]?.agent).toBe('chatcode')
    expect(issues).toEqual([])
  })
})
