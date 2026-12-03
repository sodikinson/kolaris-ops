import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

const root = import.meta.dirname

test("teks tidak memakai modifier alpha, kontrasnya tidak terukur oleh contrastPairs", () => {
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.(tsx|astro)$/.test(file),
  )
  const offenders = files.flatMap((file) =>
    [...readFileSync(join(root, file), "utf8").matchAll(/\btext-[a-z-]+\/\d+/g)].map(
      (match) => `${file}: ${match[0]}`,
    ),
  )
  assert.deepEqual(offenders, [])
})
