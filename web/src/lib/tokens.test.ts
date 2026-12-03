import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import {
  contrastPairs,
  contrastRatio,
  measurePair,
  parseRootTokens,
} from "./tokens.ts"

const css = readFileSync(
  new URL("../styles/global.css", import.meta.url),
  "utf8",
)
const tokens = parseRootTokens(css)

test("rasio kontras hitam di atas putih adalah 21", () => {
  assert.equal(contrastRatio("#000000", "#ffffff").toFixed(2), "21.00")
  assert.equal(contrastRatio("#ffffff", "#000000").toFixed(2), "21.00")
})

test("referensi var() antar token diselesaikan", () => {
  assert.equal(tokens["sidebar-primary"], tokens["arus-to"])
  assert.equal(tokens["sidebar-border"], tokens["border"])
})

test("semua token warna inti terbaca dari global.css", () => {
  for (const name of ["background", "card", "primary", "ring", "input", "brand"]) {
    assert.match(tokens[name] ?? "", /^#[0-9a-f]{6}$/i, name)
  }
})

test("semua pasangan teks lulus 4,5:1 dan batas UI lulus 3:1", () => {
  const failures = contrastPairs
    .map((pair) => measurePair(tokens, pair))
    .filter((result) => !result.pass)
    .map((r) => `${r.fg} di ${r.bg}: ${r.ratio.toFixed(2)} < ${r.min}`)
  assert.deepEqual(failures, [])
})

test("pasangan hover dan fokus yang memakai token solid ikut diukur", () => {
  const terukur = new Set(contrastPairs.map((pair) => `${pair.fg}|${pair.bg}`))
  for (const pasangan of [
    "primary-foreground|brand-strong",
    "destructive-foreground|tone-danger-fg",
    "tone-danger-fg|tone-danger-soft",
    "destructive|background",
    "muted-foreground|muted",
  ]) {
    assert.ok(terukur.has(pasangan), pasangan)
  }
})
