import { existsSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

// ChatCode ships as a VS Code extension (Chinaunicom yuanjingchatcode) whose CLI is the extension
// folder's own `bin/code`; nothing named `chatcode` is on PATH, and each release installs into a
// versioned folder, so a launch resolves the newest installed one instead of a fixed command name.
const EXTENSION_FOLDER = /^chinaunicom-software\.yuanjingchatcode-(.+)$/i
// Released as `<version>-<platform>-<arch>`, and the extension host keeps a folder for every target
// it ever installed (a Linux copy pulled in by Settings Sync, an x64 build on Apple silicon), so the
// newest folder alone can name a binary this machine cannot exec.
// `win32` carries digits, so the platform segment cannot be `[a-z]+`: a Windows folder that missed
// this match went on to outrank the darwin one by its longer release string and was picked.
const EXTENSION_TARGET = /^(.*?)-([a-z0-9]+)-(x64|arm64|ia32)$/i
const ARCH_ALIASES: Record<string, readonly string[]> = { arm64: ['arm64', 'aarch64'] }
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

/** A release suffix that names another OS or CPU than the one running, so its binary cannot exec here. */
function namesForeignTarget(release: string): boolean {
  const target = EXTENSION_TARGET.exec(release)
  if (!target) {
    return false
  }
  const [, , platformName, architecture] = target
  if ((platformName ?? '').toLowerCase() !== process.platform) {
    return true
  }
  const arch = (architecture ?? '').toLowerCase()
  const wanted = ARCH_ALIASES[process.arch] ?? [process.arch]
  return !wanted.includes(arch)
}

/** Every installed ChatCode CLI for this platform, newest release first, as `<folder>/bin/code` paths. */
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
      if (!release || namesForeignTarget(release)) {
        continue
      }
      const binary = join(root, entry, 'bin', process.platform === 'win32' ? 'code.cmd' : 'code')
      if (!existsSync(binary)) {
        continue
      }
      // Rank on the version alone: the target suffix would otherwise compare as version parts.
      found.push({
        release: EXTENSION_TARGET.exec(release)?.[1] ?? release,
        binary
      })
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
