import assert from "node:assert/strict"
import { test } from "node:test"
import { cn } from "./utils.ts"

test("custom type scale tokens survive merging with color utilities", () => {
  assert.equal(
    cn("text-page-title", "text-foreground"),
    "text-page-title text-foreground",
  )
  assert.equal(
    cn("text-small", "text-muted-foreground"),
    "text-small text-muted-foreground",
  )
})

test("custom type scale tokens still override other font sizes", () => {
  assert.equal(cn("text-sm", "text-card-title"), "text-card-title")
})

test("conflicting standard utilities resolve to the last one", () => {
  assert.equal(cn("px-4", "px-2"), "px-2")
})

test("custom spacing tokens merge with numeric spacing utilities", () => {
  assert.equal(cn("px-6", "px-card"), "px-card")
  assert.equal(cn("px-card", "p-0"), "p-0")
  assert.equal(cn("gap-6", "gap-grid"), "gap-grid")
  assert.equal(cn("w-64", "w-sidebar"), "w-sidebar")
})

test("custom shadow tokens merge with stock shadows", () => {
  assert.equal(cn("shadow-xs", "shadow-card"), "shadow-card")
  assert.equal(cn("shadow-pop", "shadow-none"), "shadow-none")
  assert.equal(cn("shadow-card", "shadow-sm"), "shadow-sm")
  assert.equal(cn("shadow-card", "shadow-black/10"), "shadow-card shadow-black/10")
})
