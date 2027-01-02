import { expect, it } from 'vitest'
import { parseResumeInvocations } from './resume-invocations'

const EXTENSION_CODE =
  '/Users/me/.vscode/extensions/chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64/bin/code'

// ChatCode's CLI is the extension's `code`, a name VS Code owns too; the resume it runs is ChatCode's.
it('reads a resume run by the ChatCode extension binary', () => {
  const [invocation] = parseResumeInvocations(`${EXTENSION_CODE} --session ses_abc`)
  expect(invocation?.provider).toBe('chatcode')
  expect(invocation?.target).toBe('ses_abc')
})

it('does not hand VS Code own `code` a ChatCode resume', () => {
  expect(parseResumeInvocations('code --session ses_abc')).toEqual([])
  expect(parseResumeInvocations('/usr/local/bin/code --session ses_abc')).toEqual([])
})
