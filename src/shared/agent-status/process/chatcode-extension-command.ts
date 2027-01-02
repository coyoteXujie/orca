/** ChatCode's CLI is the `bin/code` inside a versioned Chinaunicom VS Code extension folder. */
export const CHATCODE_EXTENSION_FOLDER_RE = /chinaunicom-software\.yuanjingchatcode-/i

const CODE_EXECUTABLE_RE = /^(?:code|code\.exe)$/i
const PATH_SEPARATOR_RE = /[\\/]/

/**
 * Why: `code` alone proves nothing — VS Code ships the same executable name, so a launch of it, or a
 * process table entry for it, must not be read as ChatCode. The extension folder in the path is what
 * distinguishes Orca's ChatCode launch from VS Code's own CLI.
 */
export function isChatCodeExtensionExecutablePath(token: string | null | undefined): boolean {
  if (!token) {
    return false
  }
  const unquoted = token.trim().replace(/^["']|["']$/g, '')
  if (!PATH_SEPARATOR_RE.test(unquoted) || !CHATCODE_EXTENSION_FOLDER_RE.test(unquoted)) {
    return false
  }
  const basename = unquoted.split(PATH_SEPARATOR_RE).pop() ?? ''
  return CODE_EXECUTABLE_RE.test(basename)
}
