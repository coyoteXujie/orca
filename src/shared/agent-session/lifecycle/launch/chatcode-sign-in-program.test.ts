import { expect, it } from 'vitest'
import {
  agentSessionSignInCommand,
  agentSessionSignInCommandForProgram
} from './agent-session-setup-commands'

const EXTENSION_CODE =
  '/Users/me/.vscode/extensions/chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64/bin/code'
const options = { remote: false, shell: 'posix' as const, platform: 'darwin' as const }

// ChatCode's CLI is the extension's `bin/code`, so the host that launched the chat is the only one
// that can spell its sign-in line; the stock table's `chatcode` is on no PATH.
it('signs ChatCode in with the program the host resolved', () => {
  expect(agentSessionSignInCommand('chatcode', options)).toBe('chatcode auth login')
  expect(agentSessionSignInCommandForProgram('chatcode', EXTENSION_CODE, options)).toBe(
    `command env ${EXTENSION_CODE} auth login`
  )
})

it('leaves the stock name and other agents alone', () => {
  // A resolved program that is the stock name adds nothing.
  expect(agentSessionSignInCommandForProgram('chatcode', 'chatcode', options)).toBe(
    'chatcode auth login'
  )
  // The program stands in for the first word only, never another agent's.
  expect(agentSessionSignInCommandForProgram('codex', '/opt/codex', options)).toBe(
    'command env /opt/codex login'
  )
})
