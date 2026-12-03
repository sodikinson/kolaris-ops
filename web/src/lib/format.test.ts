import assert from "node:assert/strict"
import { test } from "node:test"
import {
  formatAngka,
  formatHariTanggal,
  formatJam,
  formatPersen,
  formatRelatif,
  formatTanggal,
  formatTanggalJam,
  formatTanggalPendek,
} from "./format.ts"

const SELASA_MALAM_UTC = new Date("2026-12-01T18:32:00Z")

test("tanggal dan jam dikonversi ke WIB meski di UTC masih hari sebelumnya", () => {
  assert.equal(formatTanggal(SELASA_MALAM_UTC), "2 Des 2026")
  assert.equal(formatHariTanggal(SELASA_MALAM_UTC), "Rabu, 2 Des 2026")
  assert.equal(formatJam(SELASA_MALAM_UTC), "01.32 WIB")
  assert.equal(formatTanggalJam(SELASA_MALAM_UTC), "2 Des 2026 01.32 WIB")
})

test("tanggal pendek tanpa tahun dihitung di WIB", () => {
  assert.equal(formatTanggalPendek(SELASA_MALAM_UTC), "2 Des")
  assert.equal(formatTanggalPendek("2026-12-04T17:00:00Z"), "5 Des")
})

test("string ISO diperlakukan sebagai instan yang sama dengan Date", () => {
  assert.equal(formatJam("2026-12-02T02:32:00Z"), "09.32 WIB")
})

test("waktu relatif dihitung dari argumen now", () => {
  const now = new Date("2026-12-02T09:32:00Z")
  assert.equal(formatRelatif("2026-12-02T06:32:00Z", now), "3 jam lalu")
  assert.equal(formatRelatif("2026-12-04T09:32:00Z", now), "dalam 2 hari")
  assert.equal(formatRelatif("2026-12-02T09:31:40Z", now), "baru saja")
})

test("satuan hari dihitung dari selisih tanggal kalender WIB, bukan blok 24 jam", () => {
  const rabuPagi = new Date("2026-12-02T02:32:00Z")
  assert.equal(formatRelatif("2026-12-07T02:00:00Z", rabuPagi), "dalam 5 hari")
  assert.equal(formatRelatif("2026-12-07T03:00:00Z", rabuPagi), "dalam 5 hari")
  assert.equal(formatRelatif("2026-12-04T03:00:00Z", rabuPagi), "dalam 2 hari")
  assert.equal(formatRelatif("2026-11-30T09:00:00Z", rabuPagi), "2 hari lalu")
})

test("selisih hari memakai tengah malam WIB sebagai batas", () => {
  const malam = new Date("2026-12-02T16:50:00Z")
  assert.equal(formatRelatif("2026-12-04T17:10:00Z", malam), "dalam 3 hari")
  assert.equal(formatRelatif("2026-12-04T16:30:00Z", malam), "dalam 2 hari")
  assert.equal(formatRelatif("2026-12-03T06:50:00Z", malam), "dalam 14 jam")
})

test("angka dan persen memakai pemisah id-ID", () => {
  assert.equal(formatAngka(1234567.891, 1), "1.234.567,9")
  assert.equal(formatPersen(16.84, { fractionDigits: 1, signed: true }), "+16,8%")
  assert.equal(formatPersen(70), "70%")
})
