import { afterEach, describe, expect, it } from 'vitest'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { resolveChatCodeLaunchCommand } from './runtime-agent-terminal-startup'

const roots: string[] = []
const savedEnv = { HOME: process.env.HOME, VSCODE_EXTENSIONS: process.env.VSCODE_EXTENSIONS }

function installedExtension(): string {
  const home = mkdtempSync(join(tmpdir(), 'chatcode-launch-'))
  roots.push(home)
  const binary = join(
    home,
    '.vscode',
    'extensions',
    'chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64',
    'bin',
    process.platform === 'win32' ? 'code.cmd' : 'code'
  )
  mkdirSync(join(binary, '..'), { recursive: true })
  writeFileSync(binary, '#!/bin/sh\n')
  process.env.HOME = home
  process.env.VSCODE_EXTENSIONS = join(home, '.vscode', 'extensions')
  return binary
}

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true })
  }
  for (const [name, value] of Object.entries(savedEnv)) {
    if (value === undefined) {
      delete process.env[name]
    } else {
      process.env[name] = value
    }
  }
})

describe('ChatCode terminal launch', () => {
  it('runs the extension binary instead of the uninstalled `chatcode` name', () => {
    const binary = installedExtension()
    const launch = resolveChatCodeLaunchCommand({
      launchAgent: 'chatcode',
      command: 'chatcode --auto'
    } as never)
    expect(launch.command).toBe(`${binary} --auto`)
  })

  it('leaves another agent command untouched', () => {
    installedExtension()
    const launch = resolveChatCodeLaunchCommand({
      launchAgent: 'claude',
      command: 'claude'
    } as never)
    expect(launch.command).toBe('claude')
  })

  it('keeps a Command setting naming the user own program', () => {
    installedExtension()
    const launch = resolveChatCodeLaunchCommand({
      launchAgent: 'chatcode',
      command: '/opt/my-chatcode',
      launchConfig: { agentCommand: '/opt/my-chatcode' }
    } as never)
    expect(launch.command).toBe('/opt/my-chatcode')
  })

  it('still substitutes when Orca appended its own flags such as --auto', () => {
    const binary = installedExtension()
    const launch = resolveChatCodeLaunchCommand({
      launchAgent: 'chatcode',
      command: 'chatcode --auto',
      launchConfig: { agentCommand: 'chatcode --auto' }
    } as never)
    expect(launch.command).toBe(`${binary} --auto`)
  })

  it('leaves a Command setting naming another program untouched even with flags', () => {
    installedExtension()
    const launch = resolveChatCodeLaunchCommand({
      launchAgent: 'chatcode',
      command: '/opt/my-chatcode --auto',
      launchConfig: { agentCommand: '/opt/my-chatcode --auto' }
    } as never)
    expect(launch.command).toBe('/opt/my-chatcode --auto')
  })

  it('leaves the stock name in place when no extension is installed', () => {
    const home = mkdtempSync(join(tmpdir(), 'chatcode-launch-'))
    roots.push(home)
    mkdirSync(join(home, '.vscode', 'extensions'), { recursive: true })
    process.env.HOME = home
    process.env.VSCODE_EXTENSIONS = join(home, '.vscode', 'extensions')
    const launch = resolveChatCodeLaunchCommand({
      launchAgent: 'chatcode',
      command: 'chatcode'
    } as never)
    expect(launch.command).toBe('chatcode')
  })
})
