import assert from "node:assert/strict"
import { test } from "node:test"
import { teksTanpaWaktu } from "./status.ts"

test("sumber tanpa waktu: kata sinkron hanya untuk keadaan belum disinkronkan", () => {
  assert.equal(teksTanpaWaktu("belum-sinkron"), "Belum pernah disinkronkan")
  assert.equal(teksTanpaWaktu(), "Belum pernah diperbarui")
  assert.equal(teksTanpaWaktu("gagal"), "Belum pernah diperbarui")
})

test("keadaan kosong tidak memakai kalimat waktu agar tidak bercampur dengan belum disinkronkan", () => {
  assert.equal(teksTanpaWaktu("kosong"), null)
})
