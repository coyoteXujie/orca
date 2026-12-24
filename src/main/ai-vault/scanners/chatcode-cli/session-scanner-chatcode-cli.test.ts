import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { scanAiVaultSessions } from '../../session-scanner'
import { parseChatCodeCliSessionFile } from './session-scanner-chatcode-cli-parser'
import {
  CHATCODE_CLI_AGENT_SOURCE,
  getChatCodeCliHome
} from './session-scanner-chatcode-cli-source'

const tempDirs: string[] = []
async function makeTempDir(): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'orca-chatcode-vault-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })))
})

function sessionLog(rows: readonly Record<string, unknown>[]): string {
  return `${rows.map((row) => JSON.stringify(row)).join('\n')}\n`
}

describe('ChatCode session scanner', () => {
  it('parses a ChatCode log labelled chatcode instead of dsh', async () => {
    const root = await makeTempDir()
    const cwd = join(root, 'repo')
    const file = join(root, 'sessions', '--repo--', 'sess-chatcode', 'session.v4.jsonl')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(
      file,
      sessionLog([
        {
          type: 'session',
          version: 4,
          id: 'sess-chatcode',
          createdAt: 1780000000000,
          cwd,
          isSeeded: false,
          delegationDepth: 0
        },
        {
          type: 'user/message',
          seq: 1,
          time: 1780000001000,
          data: {
            id: 'u1',
            role: 'user',
            source: { kind: 'user' },
            content: [{ type: 'text', text: 'Orca 里看看 ChatCode 的聊天记录' }]
          }
        }
      ])
    )

    const parsed = await parseChatCodeCliSessionFile({
      path: file,
      mtimeMs: 1780000002000,
      modifiedAt: new Date(1780000002000).toISOString()
    })
    expect(parsed).toMatchObject({
      agent: 'chatcode-cli',
      sessionId: 'sess-chatcode',
      cwd,
      messageCount: 1
    })
  })

  it('surfaces a ChatCode session with a resume command pinned to its home', async () => {
    const home = await makeTempDir()
    const cwd = join(home, 'repo')
    const file = join(home, 'sessions', '--repo--', 'sess-scan', 'session.v4.jsonl')
    await mkdir(dirname(file), { recursive: true })
    await writeFile(
      file,
      sessionLog([
        {
          type: 'session',
          version: 4,
          id: 'sess-scan',
          createdAt: 1780000000000,
          cwd,
          isSeeded: false,
          delegationDepth: 0
        },
        {
          type: 'user/message',
          seq: 1,
          time: 1780000001000,
          data: {
            id: 'u1',
            role: 'user',
            source: { kind: 'user' },
            content: [{ type: 'text', text: 'scan me' }]
          }
        }
      ])
    )

    const result = await scanAiVaultSessions({
      unlimited: true,
      chatcodeCliSessionsDir: join(home, 'sessions')
    })
    expect(result.sessions.filter((session) => session.agent === 'chatcode-cli')).toMatchObject([
      {
        sessionId: 'sess-scan',
        cwd,
        resumeCommand: `cd '${cwd}' && CHATCODE_CLI_HOME='${home}' chatcode-cli cli --resume 'sess-scan'`
      }
    ])
  })

  it('resolves roots from CHATCODE_CLI_HOME and the default ~/.chatcode-cli', () => {
    const previous = process.env.CHATCODE_CLI_HOME
    process.env.CHATCODE_CLI_HOME = '/tmp/chatcode-home'
    try {
      expect(getChatCodeCliHome()).toBe('/tmp/chatcode-home')
      expect(CHATCODE_CLI_AGENT_SOURCE.rootDirs({}, ['/home/wsl'])).toEqual([
        '/tmp/chatcode-home/sessions',
        join(homedir(), '.chatcode-cli', 'sessions'),
        '/home/wsl/.chatcode-cli/sessions'
      ])
    } finally {
      if (previous === undefined) {
        delete process.env.CHATCODE_CLI_HOME
      } else {
        process.env.CHATCODE_CLI_HOME = previous
      }
    }
  })
})
