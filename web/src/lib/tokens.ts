export type TokenMap = Record<string, string>

const HEX = /^#[0-9a-f]{6}$/i

export function parseRootTokens(css: string): TokenMap {
  const block = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? ""
  const raw: TokenMap = {}
  for (const [, name, value] of block.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) {
    raw[name!] = value!.trim()
  }

  const resolve = (value: string, depth = 0): string => {
    const ref = /^var\(--([\w-]+)\)$/.exec(value)
    if (!ref || depth > 8) return value
    return resolve(raw[ref[1]!] ?? value, depth + 1)
  }

  const tokens: TokenMap = {}
  for (const [name, value] of Object.entries(raw)) tokens[name] = resolve(value)
  return tokens
}

function channel(value: number) {
  const unit = value / 255
  return unit <= 0.04045 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4
}

function luminance(hex: string) {
  if (!HEX.test(hex)) throw new Error(`Bukan warna hex 6 digit: ${hex}`)
  const n = Number.parseInt(hex.slice(1), 16)
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  )
}

export function contrastRatio(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)]
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

export type ContrastPair = {
  fg: string
  bg: string
  min: 3 | 4.5
  kind: "teks" | "ui"
}

const toneNames = ["neutral", "info", "warning", "danger", "success"] as const

export const contrastPairs: readonly ContrastPair[] = [
  { fg: "foreground", bg: "background", min: 4.5, kind: "teks" },
  { fg: "foreground", bg: "card", min: 4.5, kind: "teks" },
  { fg: "foreground", bg: "muted", min: 4.5, kind: "teks" },
  { fg: "card-foreground", bg: "card", min: 4.5, kind: "teks" },
  { fg: "popover-foreground", bg: "popover", min: 4.5, kind: "teks" },
  { fg: "secondary-foreground", bg: "secondary", min: 4.5, kind: "teks" },
  { fg: "accent-foreground", bg: "accent", min: 4.5, kind: "teks" },
  { fg: "sidebar-foreground", bg: "sidebar", min: 4.5, kind: "teks" },
  { fg: "sidebar-accent-foreground", bg: "sidebar-accent", min: 4.5, kind: "teks" },
  { fg: "muted-foreground", bg: "background", min: 4.5, kind: "teks" },
  { fg: "muted-foreground", bg: "card", min: 4.5, kind: "teks" },
  { fg: "muted-foreground", bg: "muted", min: 4.5, kind: "teks" },
  { fg: "muted-foreground", bg: "accent", min: 4.5, kind: "teks" },
  { fg: "primary-foreground", bg: "primary", min: 4.5, kind: "teks" },
  { fg: "primary", bg: "card", min: 4.5, kind: "teks" },
  { fg: "destructive", bg: "card", min: 4.5, kind: "teks" },
  { fg: "destructive", bg: "background", min: 4.5, kind: "teks" },
  { fg: "destructive", bg: "muted", min: 4.5, kind: "teks" },
  { fg: "destructive", bg: "accent", min: 4.5, kind: "teks" },
  { fg: "destructive-foreground", bg: "destructive", min: 4.5, kind: "teks" },
  { fg: "destructive-foreground", bg: "tone-danger-fg", min: 4.5, kind: "teks" },
  { fg: "primary-foreground", bg: "brand-strong", min: 4.5, kind: "teks" },
  { fg: "brand-strong", bg: "card", min: 4.5, kind: "teks" },
  { fg: "brand-strong", bg: "brand-soft", min: 4.5, kind: "teks" },
  { fg: "sidebar-primary-foreground", bg: "arus-from", min: 4.5, kind: "teks" },
  { fg: "sidebar-primary-foreground", bg: "arus-to", min: 4.5, kind: "teks" },
  ...toneNames.flatMap((tone): ContrastPair[] => [
    { fg: `tone-${tone}-fg`, bg: `tone-${tone}-soft`, min: 4.5, kind: "teks" },
    { fg: `tone-${tone}-fg`, bg: "card", min: 4.5, kind: "teks" },
  ]),
  { fg: "ring", bg: "card", min: 3, kind: "ui" },
  { fg: "ring", bg: "background", min: 3, kind: "ui" },
  { fg: "input", bg: "card", min: 3, kind: "ui" },
  { fg: "input", bg: "background", min: 3, kind: "ui" },
  { fg: "input", bg: "muted", min: 3, kind: "ui" },
]

export function measurePair(tokens: TokenMap, pair: ContrastPair) {
  const fg = tokens[pair.fg]
  const bg = tokens[pair.bg]
  if (!fg || !bg) throw new Error(`Token tidak ditemukan: ${pair.fg} / ${pair.bg}`)
  const ratio = contrastRatio(fg, bg)
  return { ...pair, fgHex: fg, bgHex: bg, ratio, pass: ratio >= pair.min }
}
