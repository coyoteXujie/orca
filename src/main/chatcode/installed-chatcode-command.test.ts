import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { installedChatCodeCommand } from './installed-chatcode-command'

const roots: string[] = []

function extensionRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'chatcode-installed-'))
  roots.push(root)
  return root
}

/** Point both the VS Code extension host and the home at one throwaway root. */
function withIsolatedSearch<T>(root: string, run: () => T): T {
  const previous = { HOME: process.env.HOME, VSCODE_EXTENSIONS: process.env.VSCODE_EXTENSIONS }
  process.env.HOME = root
  process.env.VSCODE_EXTENSIONS = join(root, '.vscode', 'extensions')
  try {
    return run()
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[name]
      } else {
        process.env[name] = value
      }
    }
  }
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

describe('installed ChatCode command', () => {
  it('names the extension binary so a resume line is runnable', () => {
    const home = extensionRoot()
    const binary = join(
      home,
      '.vscode',
      'extensions',
      'chinaunicom-software.yuanjingchatcode-9.9.9-darwin-arm64',
      'bin',
      process.platform === 'win32' ? 'code.cmd' : 'code'
    )
    mkdirSync(join(binary, '..'), { recursive: true })
    writeFileSync(binary, '#!/bin/sh\n')
    expect(withIsolatedSearch(home, installedChatCodeCommand)).toBe(binary)
  })

  it('quotes for cmd.exe on Windows, whose shell keeps POSIX single quotes verbatim', () => {
    const home = extensionRoot()
    const target = `${process.platform}-${process.arch === 'arm64' ? 'arm64' : 'x64'}`
    const binary = join(
      home,
      '.vscode',
      'extensions',
      `chinaunicom-software.yuanjingchatcode-9.9.9-${target}`,
      'bin',
      process.platform === 'win32' ? 'code.cmd' : 'code'
    )
    mkdirSync(join(binary, '..'), { recursive: true })
    writeFileSync(binary, '#!/bin/sh\n')
    // The lookup resolves this machine's folder; only the quoting follows the shell argument.
    expect(withIsolatedSearch(home, () => installedChatCodeCommand('win32'))).toBe(`"${binary}"`)
    expect(withIsolatedSearch(home, () => installedChatCodeCommand('darwin'))).toBe(binary)
  })

  it('reports nothing when no extension is installed, so the scanned line stands', () => {
    const home = extensionRoot()
    mkdirSync(join(home, '.vscode', 'extensions'), { recursive: true })
    expect(withIsolatedSearch(home, installedChatCodeCommand)).toBeUndefined()
  })
})
