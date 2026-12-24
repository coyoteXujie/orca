import { existsSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// ChatCode ships as a VS Code extension (Chinaunicom yuanjingchatcode) whose CLI is the extension
// folder's own `bin/code`; nothing named `chatcode` is on PATH, and each release installs into a
// versioned folder, so a launch resolves the newest installed one instead of a fixed command name.
const EXTENSION_FOLDER = /^chinaunicom-software\.yuanjingchatcode-(.+)$/i
const EXTENSION_HOST_FOLDERS = ['.vscode', '.vscode-insiders'] as const

export type ChatCodeBinaryInput = {
  env: Readonly<Record<string, string | undefined>>
  homePath: string
}

function compareReleaseParts(left: string, right: string): number {
  const a = left.split(/[.-]/)
  const b = right.split(/[.-]/)
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const x = a[index]
    const y = b[index]
    if (x === undefined) {
      return -1
    }
    if (y === undefined) {
      return 1
    }
    const nx = Number(x)
    const ny = Number(y)
    const order = Number.isFinite(nx) && Number.isFinite(ny) ? nx - ny : x.localeCompare(y, 'en')
    if (order !== 0) {
      return order
    }
  }
  return 0
}

/** Extension folders come from `<extension host>/extensions`, which `VSCODE_EXTENSIONS` can move. */
function extensionRoots(input: ChatCodeBinaryInput): string[] {
  const explicit = input.env.VSCODE_EXTENSIONS?.trim()
  return [
    ...(explicit ? [explicit] : []),
    ...EXTENSION_HOST_FOLDERS.map((folder) => join(input.homePath, folder, 'extensions'))
  ]
}

/** Every installed ChatCode CLI, newest release first, as absolute `<folder>/bin/code` paths. */
export function chatCodeBinaries(input: ChatCodeBinaryInput): string[] {
  const found: { release: string; binary: string }[] = []
  for (const root of extensionRoots(input)) {
    let entries: string[]
    try {
      entries = readdirSync(root)
    } catch {
      continue
    }
    for (const entry of entries) {
      const release = EXTENSION_FOLDER.exec(entry)?.[1]
      if (!release) {
        continue
      }
      const binary = join(root, entry, 'bin', process.platform === 'win32' ? 'code.cmd' : 'code')
      if (!existsSync(binary)) {
        continue
      }
      found.push({ release, binary })
    }
  }
  return found
    .sort((left, right) => compareReleaseParts(right.release, left.release))
    .map((entry) => entry.binary)
}

/** The absolute CLI a chat launches, or null when no ChatCode extension is installed. */
export function resolveChatCodeBinary(input?: Partial<ChatCodeBinaryInput>): string | null {
  return (
    chatCodeBinaries({
      env: input?.env ?? process.env,
      homePath: input?.homePath ?? homedir()
    })[0] ?? null
  )
}

/** The folder holding the resolved CLI, which a launch appends to PATH for the CLI's own helpers. */
export function chatCodeInstallDirectories(input: ChatCodeBinaryInput): string[] {
  return [
    ...new Set(
      chatCodeBinaries(input)
        .filter((binary) => {
          try {
            return statSync(binary).isFile()
          } catch {
            return false
          }
        })
        .map((binary) => join(binary, '..'))
    )
  ]
}
