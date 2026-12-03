import assert from "node:assert/strict"
import { test } from "node:test"
import { actions } from "../fixtures/actions.ts"
import { HARI_INI, SEKARANG } from "../fixtures/clock.ts"
import { agendaTerdekat } from "../fixtures/meetings.ts"
import { hitungTampilan } from "./actions.ts"
import {
  daftarKpi,
  hrefAction,
  hrefRapat,
  hrefTampilan,
  kartuKpi,
  rapatBerikutnya,
} from "./ringkasan.ts"

test("setiap KPI sama dengan jumlah baris tampilan Action Tracker yang ditautkan", () => {
  const hitung = hitungTampilan(actions, HARI_INI)
  const daftar = daftarKpi(actions, HARI_INI)
  for (const { tampilan } of kartuKpi) {
    assert.equal(daftar[tampilan].length, hitung[tampilan], tampilan)
  }
  assert.deepEqual(
    kartuKpi.map(({ tampilan }) => daftar[tampilan].length),
    [4, 6, 4, 3, 7],
  )
})

test("daftar KPI terurut menurut tenggat terdekat, terlambat menurut follow-up tertua", () => {
  const daftar = daftarKpi(actions, HARI_INI)
  const deadline = daftar["menunggu-ari"].map((item) => item.deadline)
  assert.deepEqual([...deadline].sort(), deadline)
  const followUp = daftar.terlambat.map((item) => item.followUp)
  assert.deepEqual([...followUp].sort(), followUp)
  assert.ok(followUp.every((tanggal) => tanggal < HARI_INI))
})

test("action dengan deadline Jumat dan follow-up Rabu muncul di follow-up hari ini pada hari Rabu", () => {
  const contoh = { ...actions[0]!, id: "x1", followUp: "2026-12-02", deadline: "2026-12-04", status: "berjalan" as const, diarsipkan: false }
  assert.ok(daftarKpi([contoh], "2026-12-02")["follow-up-hari-ini"].some((item) => item.id === "x1"))
  assert.equal(daftarKpi([contoh], "2026-12-03")["follow-up-hari-ini"].length, 0)
  assert.equal(daftarKpi([contoh], "2026-12-03").terlambat.length, 1)
})

test("tautan ringkasan memakai kontrak deep link", () => {
  assert.equal(hrefTampilan("menunggu-ari"), "/actions?tampilan=menunggu-ari")
  assert.equal(hrefAction("a05"), "/actions?id=a05")
  assert.equal(hrefRapat("m1"), "/kalender?id=m1")
})

test("rapat berikutnya adalah rapat pertama setelah sekarang", () => {
  assert.equal(rapatBerikutnya(agendaTerdekat, SEKARANG)?.id, "m1")
  assert.equal(rapatBerikutnya(agendaTerdekat, new Date("2026-12-02T08:00:00Z"))?.id, "m2")
  assert.equal(rapatBerikutnya(agendaTerdekat, new Date("2026-12-08T00:00:00Z")), null)
})
