import { describe, expect, it } from 'vitest'
import { acpLaunchSpecFor } from '../agent-acp/acp-launch-registry'
import { CHATCODE_LAUNCH_SPEC } from './chatcode-acp-launch-spec'

describe('ChatCode ACP launch spec', () => {
  it('is the spec the ACP registry launches chatcode with', () => {
    expect(acpLaunchSpecFor('chatcode')).toBe(CHATCODE_LAUNCH_SPEC)
  })

  it('starts the extension CLI in ACP mode and keeps Kilo question prompts off', () => {
    expect(CHATCODE_LAUNCH_SPEC.args({ fullAccess: false, pluginDirs: [] })).toEqual(['acp'])
    expect(CHATCODE_LAUNCH_SPEC.env).toEqual({ KILO_ENABLE_QUESTION_TOOL: 'false' })
    expect(CHATCODE_LAUNCH_SPEC.dialect.interactionModes).toEqual({ default: 'code', plan: 'plan' })
    expect(CHATCODE_LAUNCH_SPEC.historyCatchUp).toBe('user-message-id')
    // The sign-in line names the extension binary when one is installed, since no `chatcode` is on PATH.
    expect(CHATCODE_LAUNCH_SPEC.loginCommand.slice(-2)).toEqual(['auth', 'login'])
  })

  it('pins chat sessions to the ChatCode XDG store', async () => {
    expect(CHATCODE_LAUNCH_SPEC.account?.pin).toEqual({ accountHomeVariable: 'XDG_DATA_HOME' })
    await expect(
      CHATCODE_LAUNCH_SPEC.account?.resolve({
        launchEnv: { XDG_DATA_HOME: '/data', HOME: '/home/user' },
        stateDirectory: '/state'
      })
    ).resolves.toEqual({ variable: 'XDG_DATA_HOME', path: '/data' })
    await expect(
      CHATCODE_LAUNCH_SPEC.account?.resolve({
        launchEnv: { HOME: '/home/user' },
        stateDirectory: '/state'
      })
    ).resolves.toMatchObject({ variable: 'XDG_DATA_HOME' })
  })

  it('discovers models with the OpenCode 1.x listing', () => {
    expect(CHATCODE_LAUNCH_SPEC.modelDiscovery).toMatchObject({
      kind: 'command',
      args: ['models', '--verbose'],
      listingNamesConfiguredModel: false
    })
  })
})
