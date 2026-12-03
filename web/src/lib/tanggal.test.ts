import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { test } from "node:test"
import {
  hariKe,
  hariPekan,
  kunciWib,
  labelRentang,
  parseTanggalInput,
  seninPekan,
  tambahHari,
  tanggalDariKunci,
} from "./tanggal.ts"

test("kunciWib memakai hari kalender WIB, bukan UTC", () => {
  assert.equal(kunciWib("2026-12-01T17:30:00Z"), "2026-12-02")
  assert.equal(kunciWib("2026-12-01T16:59:59Z"), "2026-12-01")
  assert.equal(kunciWib("2026-12-02T02:32:00Z"), "2026-12-02")
  assert.equal(kunciWib(new Date("2026-12-31T17:00:00Z")), "2027-01-01")
  assert.equal(kunciWib(Date.UTC(2026, 11, 2, 2, 32)), "2026-12-02")
})

test("kunciWib menolak instan yang tidak valid", () => {
  assert.throws(() => kunciWib("bukan tanggal"), RangeError)
})

test("tanggalDariKunci memberi instan jam WIB pada hari itu", () => {
  assert.equal(tanggalDariKunci("2026-12-02").toISOString(), "2026-12-02T05:00:00.000Z")
  assert.equal(
    tanggalDariKunci("2026-12-02", "00:00").toISOString(),
    "2026-12-01T17:00:00.000Z",
  )
  assert.equal(
    tanggalDariKunci("2026-12-02", "23:59").toISOString(),
    "2026-12-02T16:59:00.000Z",
  )
  assert.equal(kunciWib(tanggalDariKunci("2026-12-02", "00:00")), "2026-12-02")
  assert.equal(kunciWib(tanggalDariKunci("2026-12-02", "23:59")), "2026-12-02")
})

test("tanggalDariKunci menolak kunci dan jam yang tidak valid", () => {
  assert.throws(() => tanggalDariKunci("2026-02-30"), RangeError)
  assert.throws(() => tanggalDariKunci("2026-12-02", "24:00"), RangeError)
  assert.throws(() => tanggalDariKunci("2026-12-02", "9:30"), RangeError)
})

test("tambahHari melewati batas bulan dan tahun", () => {
  assert.equal(tambahHari("2026-12-02", 0), "2026-12-02")
  assert.equal(tambahHari("2026-12-02", 1), "2026-12-03")
  assert.equal(tambahHari("2026-11-30", 1), "2026-12-01")
  assert.equal(tambahHari("2026-12-01", -1), "2026-11-30")
  assert.equal(tambahHari("2026-12-31", 1), "2027-01-01")
  assert.equal(tambahHari("2027-01-01", -1), "2026-12-31")
  assert.equal(tambahHari("2026-01-01", 365), "2027-01-01")
  assert.equal(tambahHari("2026-12-02", -33), "2026-10-30")
})

test("tambahHari mengenali hari kabisat", () => {
  assert.equal(tambahHari("2028-02-28", 1), "2028-02-29")
  assert.equal(tambahHari("2028-02-29", 1), "2028-03-01")
  assert.equal(tambahHari("2027-02-28", 1), "2027-03-01")
  assert.equal(tambahHari("2028-03-01", -1), "2028-02-29")
  assert.equal(tambahHari("2100-02-28", 1), "2100-03-01")
  assert.equal(tambahHari("2000-02-28", 1), "2000-02-29")
})

test("tambahHari menolak jumlah hari pecahan", () => {
  assert.throws(() => tambahHari("2026-12-02", 1.5), RangeError)
  assert.throws(() => tambahHari("2026-12-02", Number.NaN), RangeError)
})

test("hariKe: 1 Senin sampai 7 Minggu", () => {
  assert.equal(hariKe("2026-11-30"), 1)
  assert.equal(hariKe("2026-12-02"), 3)
  assert.equal(hariKe("2026-12-04"), 5)
  assert.equal(hariKe("2026-12-05"), 6)
  assert.equal(hariKe("2026-12-06"), 7)
  assert.equal(hariKe("2026-12-07"), 1)
})

test("seninPekan dan hariPekan untuk pekan 2 Des 2026", () => {
  assert.equal(seninPekan("2026-12-02"), "2026-11-30")
  assert.equal(seninPekan("2026-11-30"), "2026-11-30")
  assert.equal(seninPekan("2026-12-06"), "2026-11-30")
  assert.equal(seninPekan("2026-12-07"), "2026-12-07")
  assert.deepEqual(hariPekan("2026-12-02"), [
    "2026-11-30",
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
    "2026-12-04",
    "2026-12-05",
    "2026-12-06",
  ])
})

test("pekan melintasi pergantian tahun", () => {
  assert.equal(seninPekan("2027-01-01"), "2026-12-28")
  assert.deepEqual(hariPekan("2027-01-01"), [
    "2026-12-28",
    "2026-12-29",
    "2026-12-30",
    "2026-12-31",
    "2027-01-01",
    "2027-01-02",
    "2027-01-03",
  ])
})

test("labelRentang memakai tanda pisah en dash dan format.ts", () => {
  assert.equal(labelRentang("2026-11-30", "2026-12-04"), "30 Nov – 4 Des 2026")
  assert.equal(labelRentang("2026-11-23", "2026-11-27"), "23 – 27 Nov 2026")
  assert.equal(labelRentang("2026-12-28", "2027-01-03"), "28 Des 2026 – 3 Jan 2027")
  assert.equal(labelRentang("2026-12-02", "2026-12-02"), "2 Des 2026")
})

test("parseTanggalInput hanya menerima tanggal kalender yang ada", () => {
  assert.equal(parseTanggalInput("2026-12-02"), "2026-12-02")
  assert.equal(parseTanggalInput("2028-02-29"), "2028-02-29")
  assert.equal(parseTanggalInput("2026-12-31"), "2026-12-31")
  assert.equal(parseTanggalInput(""), null)
  assert.equal(parseTanggalInput("2027-02-29"), null)
  assert.equal(parseTanggalInput("2026-02-30"), null)
  assert.equal(parseTanggalInput("2026-04-31"), null)
  assert.equal(parseTanggalInput("2026-13-01"), null)
  assert.equal(parseTanggalInput("2026-00-10"), null)
  assert.equal(parseTanggalInput("2026-12-00"), null)
  assert.equal(parseTanggalInput("0000-01-01"), null)
  assert.equal(parseTanggalInput("2026-1-2"), null)
  assert.equal(parseTanggalInput("02/12/2026"), null)
  assert.equal(parseTanggalInput(" 2026-12-02"), null)
  assert.equal(parseTanggalInput("2026-12-02T00:00:00Z"), null)
})

const PROBE = `
const m = await import(${JSON.stringify(new URL("./tanggal.ts", import.meta.url).href)})
const instan = ["2026-12-01T17:30:00Z", "2026-12-01T16:59:59Z", "2026-12-02T02:32:00Z", "2027-01-01T00:00:00Z", "2028-02-28T17:00:00Z"]
const kunci = ["2026-11-30", "2026-12-02", "2026-12-06", "2027-01-01", "2028-02-29"]
console.log(JSON.stringify({
  zona: Intl.DateTimeFormat().resolvedOptions().timeZone,
  kunciWib: instan.map((i) => m.kunciWib(i)),
  tanggalDariKunci: kunci.map((k) => [m.tanggalDariKunci(k).toISOString(), m.tanggalDariKunci(k, "00:00").toISOString()]),
  tambahHari: kunci.map((k) => [m.tambahHari(k, 1), m.tambahHari(k, -1), m.tambahHari(k, 31)]),
  hariKe: kunci.map((k) => m.hariKe(k)),
  seninPekan: kunci.map((k) => m.seninPekan(k)),
  hariPekan: kunci.map((k) => m.hariPekan(k)),
  labelRentang: [m.labelRentang("2026-11-30", "2026-12-04"), m.labelRentang("2026-12-28", "2027-01-03")],
  parse: ["2026-12-02", "2026-02-30", "2028-02-29"].map((t) => m.parseTanggalInput(t)),
}))
`

function jalankanDiZona(zona: string) {
  const keluaran = execFileSync(
    process.execPath,
    ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", PROBE],
    { env: { ...process.env, TZ: zona }, encoding: "utf8" },
  )
  return JSON.parse(keluaran) as { zona: string } & Record<string, unknown>
}

test("hasil identik di TZ=America/Los_Angeles dan TZ=Asia/Tokyo", () => {
  const { zona: zonaLa, ...la } = jalankanDiZona("America/Los_Angeles")
  const { zona: zonaTokyo, ...tokyo } = jalankanDiZona("Asia/Tokyo")

  assert.equal(zonaLa, "America/Los_Angeles")
  assert.equal(zonaTokyo, "Asia/Tokyo")
  assert.deepEqual(la, tokyo)
  assert.deepEqual(la.kunciWib, [
    "2026-12-02",
    "2026-12-01",
    "2026-12-02",
    "2027-01-01",
    "2028-02-29",
  ])
  assert.deepEqual(la.hariKe, [1, 3, 7, 5, 2])
  assert.deepEqual(la.labelRentang, ["30 Nov – 4 Des 2026", "28 Des 2026 – 3 Jan 2027"])
})
