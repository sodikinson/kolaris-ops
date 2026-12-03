import assert from "node:assert/strict"
import { test } from "node:test"
import { tableMinWidths } from "./layout.ts"

const kolom = [
  { primary: true },
  { width: "8rem", hideBelowXl: true },
  { width: "9rem" },
  { width: "7.5rem" },
  {},
]

test("lantai tabel = lebar minimum kolom judul + kolom sekunder yang tampil", () => {
  assert.deepEqual(tableMinWidths(kolom), {
    base: "calc(14rem + 9rem + 7.5rem + 8rem)",
    xl: "calc(14rem + 8rem + 9rem + 7.5rem + 8rem)",
  })
})

test("tanpa kolom sekunder hanya lantai kolom judul", () => {
  assert.deepEqual(tableMinWidths([{ primary: true }]), {
    base: "calc(14rem)",
    xl: "calc(14rem)",
  })
})
