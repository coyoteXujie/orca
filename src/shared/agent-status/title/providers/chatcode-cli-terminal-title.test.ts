import { describe, expect, it } from 'vitest'
import { isChatCodeCliTerminalTitle } from './chatcode-cli-terminal-title'
import { getAgentLabel, isClaudeAgent } from '../agent-title-identity'
import { detectAgentStatusFromTitle } from '../agent-title-status'

describe('isChatCodeCliTerminalTitle', () => {
  it('matches the branded title in every spinner frame', () => {
    // chatcode-cli's `useTerminalTitle` writes `{⠂|⠐|✦} ChatCode CLI · <session title>`.
    expect(isChatCodeCliTerminalTitle('✦ ChatCode CLI · 打招呼')).toBe(true)
    expect(isChatCodeCliTerminalTitle('⠂ ChatCode CLI · 修复登录')).toBe(true)
    expect(isChatCodeCliTerminalTitle('⠐ ChatCode CLI · 修复登录')).toBe(true)
  })

  it('matches before the session title is known', () => {
    // The session title starts empty, so the separator carries nothing for the first frames.
    expect(isChatCodeCliTerminalTitle('✦ ChatCode CLI · ')).toBe(true)
    expect(isChatCodeCliTerminalTitle('⠂ ChatCode CLI · ')).toBe(true)
    expect(isChatCodeCliTerminalTitle('✦ ChatCode CLI')).toBe(true)
  })

  it('matches behind a wrapper-provided prefix', () => {
    expect(isChatCodeCliTerminalTitle('zsh | ✦ ChatCode CLI · 打招呼')).toBe(true)
  })

  it('rejects task text that merely names the brand', () => {
    expect(isChatCodeCliTerminalTitle('✦ 修复 ChatCode CLI 的登录问题 - zsh')).toBe(false)
    expect(isChatCodeCliTerminalTitle('问 ChatCode CLI 怎么用 - bash')).toBe(false)
    expect(isChatCodeCliTerminalTitle('ChatCode CLI 文档阅读 - vim')).toBe(false)
  })
})

describe('ChatCode CLI title identity', () => {
  const working = '⠂ ChatCode CLI · 修复登录'
  const resting = '✦ ChatCode CLI · 修复登录'

  it('is never mistaken for Claude, whose prompt-cache timer it would start', () => {
    expect(isClaudeAgent(working)).toBe(false)
    expect(isClaudeAgent(resting)).toBe(false)
  })

  it('reports its own label instead of falling through to another vendor', () => {
    expect(getAgentLabel(working)).toBe('ChatCode CLI')
    expect(getAgentLabel(resting)).toBe('ChatCode CLI')
    expect(getAgentLabel('✦ ChatCode CLI · ')).toBe('ChatCode CLI')
  })

  it('reads braille as working and the resting star as idle', () => {
    expect(detectAgentStatusFromTitle(working)).toBe('working')
    expect(detectAgentStatusFromTitle(resting)).toBe('idle')
    expect(detectAgentStatusFromTitle('✦ ChatCode CLI · ')).toBe('idle')
  })
})
