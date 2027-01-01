import { isDshTerminalTitle } from './dsh-terminal-title'

/** ChatCode CLI (a DSH fork) sets `{spinner|✦} ChatCode CLI · {sessionTitle}`. Unlike DSH it keeps ✦ at rest, so identity and spinner separate cleanly. */
export const CHATCODE_TITLE_LABEL = 'ChatCode CLI'

// The live format puts one spinner glyph, then the brand, then ` · ` and the session title
// (chatcode-cli `useTerminalTitle`). Anchoring on that shape keeps a task line that merely
// mentions ChatCode CLI — in a shell prompt or another agent's title — from claiming the pane.
// The session title starts out empty, so the separator must be allowed to carry nothing.
const CHATCODE_LABEL_RE = new RegExp(
  String.raw`^\s*(?:(?![\u2802\u2810\u2726])[^|]+? \| )?(?:[\u2802\u2810\u2726] )?${CHATCODE_TITLE_LABEL}(?: ·.*)?\s*$`,
  'u'
)

export function isChatCodeCliTerminalTitle(title: string): boolean {
  return CHATCODE_LABEL_RE.test(title)
}

/** ChatCode and DSH share dsh-tui's branded title format, so glyph-based checks must treat them as one vendor. */
export function isDshFamilyTerminalTitle(title: string): boolean {
  return isDshTerminalTitle(title) || isChatCodeCliTerminalTitle(title)
}
