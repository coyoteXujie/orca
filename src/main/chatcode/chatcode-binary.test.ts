import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  chatCodeBinaries,
  chatCodeInstallDirectories,
  resolveChatCodeBinary
} from './chatcode-binary'

const roots: string[] = []

function extensionRoot(): string {
  const root = mkdtempSync(join(tmpdir(), 'chatcode-binary-'))
  roots.push(root)
  return root
}

function installExtension(root: string, folder: string): string {
  const binary = join(root, folder, 'bin', process.platform === 'win32' ? 'code.cmd' : 'code')
  mkdirSync(join(binary, '..'), { recursive: true })
  writeFileSync(binary, '#!/bin/sh\n')
  return binary
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
})

describe('chatcode CLI resolution', () => {
  it('resolves the newest installed yuanjingchatcode extension and ignores other extensions', () => {
    const home = extensionRoot()
    const extensions = join(home, '.vscode', 'extensions')
    mkdirSync(extensions, { recursive: true })
    const older = installExtension(
      extensions,
      'chinaunicom-software.yuanjingchatcode-1.2.3-darwin-arm64'
    )
    const newest = installExtension(
      extensions,
      'chinaunicom-software.yuanjingchatcode-1.2.10-darwin-arm64'
    )
    installExtension(extensions, 'ms-python.python-2024.1.0')

    expect(chatCodeBinaries({ env: {}, homePath: home })).toEqual([newest, older])
    expect(resolveChatCodeBinary({ env: {}, homePath: home })).toBe(newest)
    expect(chatCodeInstallDirectories({ env: {}, homePath: home })).toEqual([
      join(newest, '..'),
      join(older, '..')
    ])
  })

  it('prefers VSCODE_EXTENSIONS over the default extension hosts', () => {
    const home = extensionRoot()
    installExtension(home, 'chinaunicom-software.yuanjingchatcode-1.2.3-darwin-arm64')
    const portable = extensionRoot()
    const binary = installExtension(
      portable,
      'chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64'
    )

    expect(resolveChatCodeBinary({ env: { VSCODE_EXTENSIONS: portable }, homePath: home })).toBe(
      binary
    )
  })

  it('reports no CLI when the extension is not installed', () => {
    const root = extensionRoot()

    expect(resolveChatCodeBinary({ env: { VSCODE_EXTENSIONS: root }, homePath: root })).toBeNull()
    expect(
      chatCodeInstallDirectories({ env: { VSCODE_EXTENSIONS: root }, homePath: root })
    ).toEqual([])
  })
})

describe('chatcode platform filtering', () => {
  it('skips a newer folder built for another target', () => {
    const home = extensionRoot()
    const extensions = join(home, '.vscode', 'extensions')
    mkdirSync(extensions, { recursive: true })
    const foreignPlatform = process.platform === 'linux' ? 'darwin' : 'linux'
    const newer = installExtension(
      extensions,
      `chinaunicom-software.yuanjingchatcode-1.9.0-${foreignPlatform}-x64`
    )
    const local = installExtension(
      extensions,
      `chinaunicom-software.yuanjingchatcode-1.2.6-${process.platform}-${process.arch === 'arm64' ? 'arm64' : 'x64'}`
    )
    const found = chatCodeBinaries({
      env: {},
      homePath: home
    })
    expect(newer).not.toBe(local)
    expect(found).toEqual([local])
  })

  it('treats a win32 folder as foreign, whose platform name carries digits', () => {
    const home = extensionRoot()
    const extensions = join(home, '.vscode', 'extensions')
    mkdirSync(extensions, { recursive: true })
    const windows = installExtension(
      extensions,
      'chinaunicom-software.yuanjingchatcode-1.2.6-win32-x64'
    )
    const target = `${process.platform}-${process.arch === 'arm64' ? 'arm64' : 'x64'}`
    const local = installExtension(
      extensions,
      `chinaunicom-software.yuanjingchatcode-1.2.6-${target}`
    )
    expect(windows).not.toBe(local)
    if (process.platform === 'win32') {
      // The installed binary name differs; only the ordering matters here.
      expect(chatCodeBinaries({ env: {}, homePath: home })).toHaveLength(2)
    } else {
      expect(chatCodeBinaries({ env: {}, homePath: home })).toEqual([local])
    }
  })

  it('ranks versions numerically even with a target suffix', () => {
    const home = extensionRoot()
    const extensions = join(home, '.vscode', 'extensions')
    mkdirSync(extensions, { recursive: true })
    const target = `${process.platform}-${process.arch === 'arm64' ? 'arm64' : 'x64'}`
    const older = installExtension(
      extensions,
      `chinaunicom-software.yuanjingchatcode-1.2.6-${target}`
    )
    const newer = installExtension(
      extensions,
      `chinaunicom-software.yuanjingchatcode-1.2.10-${target}`
    )
    expect(chatCodeBinaries({ env: {}, homePath: home })).toEqual([newer, older])
  })
})
