import { isDshTerminalTitle } from './dsh-terminal-title'

/** ChatCode CLI (a DSH fork) sets `{spinner|✦} ChatCode CLI · {sessionTitle}`. Unlike DSH it keeps ✦ at rest, so identity and spinner separate cleanly. */
export const CHATCODE_TITLE_LABEL = 'ChatCode CLI'

export function isChatCodeCliTerminalTitle(title: string): boolean {
  return title.includes(CHATCODE_TITLE_LABEL)
}

/** ChatCode and DSH share dsh-tui's branded title format, so glyph-based checks must treat them as one vendor. */
export function isDshFamilyTerminalTitle(title: string): boolean {
  return isDshTerminalTitle(title) || isChatCodeCliTerminalTitle(title)
}
