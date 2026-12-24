import type { TerminalAgent } from '../identity/terminal-agent'
import {
  CLAUDE_IDLE,
  GEMINI_IDLE,
  GEMINI_PERMISSION,
  GEMINI_SILENT_WORKING,
  GEMINI_WORKING
} from './agent-title-glyphs'
import { isCursorNativeAgentTitle } from './agent-title-core'
import { isDshFamilyTerminalTitle } from './providers/chatcode-cli-terminal-title'
import { isQoderTerminalTitle } from './providers/qoder-terminal-title'

export const GEMINI_GLYPHS = [GEMINI_WORKING, GEMINI_SILENT_WORKING, GEMINI_IDLE, GEMINI_PERMISSION]

export function collectVendorMarkers(segments: readonly string[]): TerminalAgent[] {
  const markers = new Set<TerminalAgent>()
  for (const segment of segments) {
    // Only a leading identity-position sigil counts; the same glyph inside task text is decoration.
    const geminiSigil = GEMINI_GLYPHS.some((glyph) => segment.startsWith(glyph))
    // Qoder, DSH and ChatCode titles share the glyphs.
    if (geminiSigil && !isQoderTerminalTitle(segment) && !isDshFamilyTerminalTitle(segment)) {
      markers.add('gemini')
    }
    if (
      segment.startsWith(`${CLAUDE_IDLE} `) ||
      segment === CLAUDE_IDLE ||
      segment.startsWith('. ') ||
      segment.startsWith('* ')
    ) {
      markers.add('claude')
    }
    if (isCursorNativeAgentTitle(segment)) {
      markers.add('cursor')
    }
  }
  return [...markers]
}
