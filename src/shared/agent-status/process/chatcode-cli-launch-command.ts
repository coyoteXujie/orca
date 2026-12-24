import { isDshNonInteractiveCommand } from './dsh-launch-command'

// ChatCode CLI keeps DSH's launcher grammar: `chatcode-cli <profile>`, `--profile <name>`, and
// the same non-interactive profiles (web, headless, sdk, sdk-minimal, acp, desktop).
export const isChatCodeCliNonInteractiveCommand = isDshNonInteractiveCommand
