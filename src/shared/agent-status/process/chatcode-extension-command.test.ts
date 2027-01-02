import { describe, expect, it } from 'vitest'
import { isChatCodeExtensionExecutablePath } from './chatcode-extension-command'

const EXTENSION = '/Users/dev/.vscode/extensions'
const CODE = `${EXTENSION}/chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64/bin/code`

describe('isChatCodeExtensionExecutablePath', () => {
  it('recognises the extension binary its launcher runs, quoted or bare', () => {
    expect(isChatCodeExtensionExecutablePath(CODE)).toBe(true)
    expect(isChatCodeExtensionExecutablePath(`"${CODE}"`)).toBe(true)
    expect(isChatCodeExtensionExecutablePath("'code with space' ")).toBe(false)
  })

  it('leaves VS Code own `code` alone, which ships the same executable name', () => {
    expect(isChatCodeExtensionExecutablePath('/usr/local/bin/code')).toBe(false)
    expect(
      isChatCodeExtensionExecutablePath(
        '/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code'
      )
    ).toBe(false)
    expect(isChatCodeExtensionExecutablePath('code')).toBe(false)
    expect(isChatCodeExtensionExecutablePath(null)).toBe(false)
  })

  it('requires the binary itself, not any file under the extension folder', () => {
    expect(
      isChatCodeExtensionExecutablePath(
        `${EXTENSION}/chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64/bin/kilo-sandbox-mutation-worker.js`
      )
    ).toBe(false)
    expect(
      isChatCodeExtensionExecutablePath(
        `${EXTENSION}/chinaunicom-software.yuanjingchatcode-1.2.6-darwin-arm64/package.json`
      )
    ).toBe(false)
  })
})
