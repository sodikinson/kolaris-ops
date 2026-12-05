import assert from "node:assert/strict"
import { test } from "node:test"
import { SEKARANG } from "../fixtures/clock.ts"
import { pengecualianRapat, rangkaianRapat } from "../fixtures/meetings.ts"
import { bangunIcs, escapeTeks, lipatBaris, ringkasIcs, uidSeri } from "./ics.ts"
import {
  batalkanKejadian,
  nilaiFormSeri,
  terapkanSeri,
  ubahKejadian,
  validasiFormSeri,
  type MeetingSeries,
  type PengecualianPertemuan,
} from "./kalender.ts"

const bukaLipatan = (teks: string) => teks.replace(/\r\n[ \t]/g, "")
const barisIcs = (teks: string) => bukaLipatan(teks).split("\r\n").slice(0, -1)

function peristiwa(teks: string): string[][] {
  const hasil: string[][] = []
  let saatIni: string[] | null = null
  for (const baris of barisIcs(teks)) {
    if (baris === "BEGIN:VEVENT") saatIni = []
    else if (baris === "END:VEVENT" && saatIni) {
      hasil.push(saatIni)
      saatIni = null
    } else if (saatIni) saatIni.push(baris)
  }
  return hasil
}

const seri = (id: string): MeetingSeries => {
  const ditemukan = rangkaianRapat.find((item) => item.id === id)
  assert.ok(ditemukan, id)
  return ditemukan
}

test("ICS memuat zona waktu Asia/Jakarta (VTIMEZONE) dan memakai CRLF di semua baris", () => {
  const ics = bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)
  const baris = barisIcs(ics)
  assert.equal(baris[0], "BEGIN:VCALENDAR")
  assert.equal(baris.at(-1), "END:VCALENDAR")
  assert.ok(baris.includes("VERSION:2.0"))
  assert.ok(baris.includes("X-WR-TIMEZONE:Asia/Jakarta"))
  const awal = baris.indexOf("BEGIN:VTIMEZONE")
  assert.ok(awal > 0)
  assert.deepEqual(baris.slice(awal, awal + 9), [
    "BEGIN:VTIMEZONE",
    "TZID:Asia/Jakarta",
    "BEGIN:STANDARD",
    "DTSTART:19700101T000000",
    "TZOFFSETFROM:+0700",
    "TZOFFSETTO:+0700",
    "TZNAME:WIB",
    "END:STANDARD",
    "END:VTIMEZONE",
  ])
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"))
  assert.ok(!/(^|[^\r])\n/.test(ics), "ada LF tanpa CR")
  assert.ok(!/\r(?!\n)/.test(ics), "ada CR tanpa LF")
})

test("setiap VEVENT memakai TZID pada DTSTART dan DTEND, bukan waktu UTC atau mengambang", () => {
  const ics = bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)
  for (const baris of barisIcs(ics)) {
    if (/^(DTSTART|DTEND)[:;]/.test(baris) && !baris.includes("19700101")) {
      assert.match(baris, /^(DTSTART|DTEND);TZID=Asia\/Jakarta:\d{8}T\d{6}$/, baris)
    }
  }
  const holding = peristiwa(ics).find((item) => item.includes("SUMMARY:Weekly Holding"))
  assert.ok(holding)
  assert.ok(holding.includes("DTSTART;TZID=Asia/Jakarta:20261002T140000"))
  assert.ok(holding.includes("DTEND;TZID=Asia/Jakarta:20261002T144500"))
})

test("RRULE sesuai pola: mingguan, siklus sprint, bulanan tanggal tetap, dan bulanan urutan hari", () => {
  const dasar = seri("s-weekly-holding")
  const contoh: MeetingSeries[] = [
    { ...dasar, id: "a", pola: { tipe: "mingguan", hari: 5 } },
    { ...dasar, id: "b", pola: { tipe: "siklus", hariSiklus: 14 }, mulai: "2026-11-04" },
    { ...dasar, id: "c", pola: { tipe: "bulanan-tanggal", tanggal: 28 } },
    { ...dasar, id: "d", pola: { tipe: "bulanan-urutan", urutan: -1, hari: 4 } },
    { ...dasar, id: "e", pola: { tipe: "bulanan-urutan", urutan: 2, hari: 1 } },
  ]
  const rrule = peristiwa(bangunIcs(contoh, [], SEKARANG)).map(
    (item) => item.find((baris) => baris.startsWith("RRULE:")),
  )
  assert.deepEqual(rrule, [
    "RRULE:FREQ=WEEKLY;BYDAY=FR",
    "RRULE:FREQ=DAILY;INTERVAL=14",
    "RRULE:FREQ=MONTHLY;BYMONTHDAY=28",
    "RRULE:FREQ=MONTHLY;BYDAY=-1TH",
    "RRULE:FREQ=MONTHLY;BYDAY=2MO",
  ])
  const dtstart = peristiwa(bangunIcs(contoh, [], SEKARANG)).map(
    (item) => item.find((baris) => baris.startsWith("DTSTART;")),
  )
  assert.deepEqual(dtstart, [
    "DTSTART;TZID=Asia/Jakarta:20261002T140000",
    "DTSTART;TZID=Asia/Jakarta:20261104T140000",
    "DTSTART;TZID=Asia/Jakarta:20261028T140000",
    "DTSTART;TZID=Asia/Jakarta:20261029T140000",
    "DTSTART;TZID=Asia/Jakarta:20261012T140000",
  ])
})

test("pembatalan menjadi EXDATE pada jam rangkaian", () => {
  const ics = bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)
  const holding = peristiwa(ics).find((item) => item.includes("SUMMARY:Weekly Holding"))
  assert.ok(holding)
  assert.ok(holding.includes("EXDATE;TZID=Asia/Jakarta:20261120T140000"))

  const lagi = batalkanKejadian(pengecualianRapat, {
    serieId: "s-weekly-holding",
    tanggalAsli: "2026-12-11",
  })
  const dua = peristiwa(bangunIcs(rangkaianRapat, lagi, SEKARANG)).find((item) =>
    item.includes("SUMMARY:Weekly Holding"),
  )
  assert.ok(dua?.includes("EXDATE;TZID=Asia/Jakarta:20261120T140000,20261211T140000"))
})

test("pertemuan yang dipindah menjadi VEVENT RECURRENCE-ID dengan UID yang sama", () => {
  const holding = seri("s-weekly-holding")
  const pengecualian = ubahKejadian(holding, pengecualianRapat, "2026-12-04", {
    tanggal: "2026-12-04",
    jam: "11:30",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: holding.tautan,
  })
  const semua = peristiwa(bangunIcs(rangkaianRapat, pengecualian, SEKARANG))
  const milikHolding = semua.filter((item) => item.includes("SUMMARY:Weekly Holding"))
  assert.equal(milikHolding.length, 2)
  const [induk, ubah] = milikHolding
  assert.ok(induk && ubah)
  assert.ok(induk.includes("RRULE:FREQ=WEEKLY;BYDAY=FR"))
  assert.ok(!ubah.some((baris) => baris.startsWith("RRULE")))
  assert.ok(ubah.includes("RECURRENCE-ID;TZID=Asia/Jakarta:20261204T140000"))
  assert.ok(ubah.includes("DTSTART;TZID=Asia/Jakarta:20261204T113000"))
  assert.ok(ubah.includes("DTEND;TZID=Asia/Jakarta:20261204T121500"))
  assert.equal(
    induk.find((baris) => baris.startsWith("UID:")),
    ubah.find((baris) => baris.startsWith("UID:")),
  )
})

test("pertemuan yang dipindah ke hari lain memakai RECURRENCE-ID tanggal asli dan DTSTART baru", () => {
  const pengecualian: PengecualianPertemuan[] = [
    {
      serieId: "s-weekly-holding",
      tanggalAsli: "2026-12-04",
      jenis: "ubah",
      tanggal: "2026-12-08",
      jam: "09:00",
      durasiMenit: 30,
      lokasi: "Ruang rapat lantai 3",
      tautan: null,
    },
  ]
  const ubah = peristiwa(bangunIcs([seri("s-weekly-holding")], pengecualian, SEKARANG))[1]
  assert.ok(ubah)
  assert.ok(ubah.includes("RECURRENCE-ID;TZID=Asia/Jakarta:20261204T140000"))
  assert.ok(ubah.includes("DTSTART;TZID=Asia/Jakarta:20261208T090000"))
  assert.ok(ubah.includes("LOCATION:Ruang rapat lantai 3"))
  assert.ok(!ubah.some((baris) => baris.startsWith("URL:")))
})

test("pengingat menjadi VALARM, dan tanpa pengingat tidak ada VALARM", () => {
  const holding = peristiwa(bangunIcs([seri("s-weekly-holding")], [], SEKARANG))[0]
  assert.ok(holding)
  const awal = holding.indexOf("BEGIN:VALARM")
  assert.deepEqual(holding.slice(awal, awal + 5), [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT30M",
    "DESCRIPTION:Weekly Holding",
    "END:VALARM",
  ])
  const tanpa = peristiwa(
    bangunIcs([{ ...seri("s-weekly-holding"), pengingatMenit: null }], [], SEKARANG),
  )[0]
  assert.ok(tanpa && !tanpa.some((baris) => baris.includes("VALARM")))
})

test("UID stabil antar ekspor dan unik per rangkaian, DTSTAMP dari jam yang diberikan", () => {
  const satu = bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)
  const dua = bangunIcs(rangkaianRapat, pengecualianRapat, new Date("2026-12-03T01:00:00Z"))
  const uid = (teks: string) =>
    barisIcs(teks).filter((baris) => baris.startsWith("UID:"))
  assert.deepEqual(uid(satu), uid(dua))
  const unik = new Set(
    peristiwa(satu)
      .filter((item) => item.some((baris) => baris.startsWith("RRULE")))
      .map((item) => item.find((baris) => baris.startsWith("UID:"))),
  )
  assert.equal(unik.size, 6)
  assert.equal(uidSeri("s-weekly-holding"), "s-weekly-holding@kolaris-ops.local")
  assert.ok(satu.includes("DTSTAMP:20261202T023200Z"))
  assert.ok(dua.includes("DTSTAMP:20261203T010000Z"))
})

test("hanya rangkaian aktif yang diekspor; template belum dikonfirmasi tidak", () => {
  const ics = bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)
  assert.ok(!ics.includes("Bentala"))
  assert.equal(peristiwa(ics).filter((item) => item.some((b) => b.startsWith("RRULE"))).length, 6)
  const kosong = bangunIcs(
    rangkaianRapat.map((item) => ({ ...item, aktif: false })),
    pengecualianRapat,
    SEKARANG,
  )
  assert.equal(peristiwa(kosong).length, 0)
})

test("pengecualian yatim (tanggal bukan bagian pola) tidak diekspor", () => {
  const yatim: PengecualianPertemuan[] = [
    { serieId: "s-weekly-holding", tanggalAsli: "2026-12-05", jenis: "batal" },
  ]
  const holding = peristiwa(bangunIcs([seri("s-weekly-holding")], yatim, SEKARANG))[0]
  assert.ok(holding && !holding.some((baris) => baris.startsWith("EXDATE")))
})

test("baris panjang dilipat maksimal 75 oktet dan isinya utuh setelah dibuka lipatannya", () => {
  const panjang: MeetingSeries = {
    ...seri("s-weekly-holding"),
    judul: "Rapat koordinasi lintas proyek dan evaluasi capaian triwulan, termasuk tinjauan anggaran; semua pihak hadir",
    lokasi: "Ruang rapat lantai 3, gedung timur — sayap kiri dekat perpustakaan internal, ruang Bukit Pelangi",
  }
  const ics = bangunIcs([panjang], [], SEKARANG)
  for (const baris of ics.split("\r\n")) {
    assert.ok(new TextEncoder().encode(baris).length <= 75, baris)
  }
  assert.ok(ics.includes("\r\n "))
  const summary = barisIcs(ics).find((baris) => baris.startsWith("SUMMARY:"))
  assert.equal(
    summary,
    `SUMMARY:${escapeTeks(panjang.judul)}`,
  )
  const lokasi = barisIcs(ics).find((baris) => baris.startsWith("LOCATION:"))
  assert.equal(lokasi, `LOCATION:${escapeTeks(panjang.lokasi)}`)
})

test("lipatBaris tidak memotong karakter multibyte dan tidak melipat baris pendek", () => {
  assert.equal(lipatBaris("SUMMARY:pendek"), "SUMMARY:pendek")
  const baris = `SUMMARY:${"é".repeat(60)}`
  const hasil = lipatBaris(baris)
  assert.equal(hasil.replace(/\r\n /g, ""), baris)
  for (const bagian of hasil.split("\r\n")) {
    assert.ok(new TextEncoder().encode(bagian).length <= 75)
  }
})

test("karakter khusus teks di-escape: koma, titik koma, garis miring terbalik, baris baru", () => {
  assert.equal(escapeTeks("a,b;c\\d\ne"), "a\\,b\\;c\\\\d\\ne")
  const ics = bangunIcs([{ ...seri("s-weekly-holding"), judul: "Evaluasi, anggaran; Q1" }], [], SEKARANG)
  assert.ok(ics.includes("SUMMARY:Evaluasi\\, anggaran\\; Q1\r\n"))
})

test("tautan rapat menjadi URL dan lokasi menjadi LOCATION", () => {
  const holding = peristiwa(bangunIcs([seri("s-weekly-holding")], [], SEKARANG))[0]
  assert.ok(holding)
  assert.ok(holding.includes("LOCATION:Rapat daring"))
  assert.ok(holding.includes("URL:https://rapat.example/weekly-holding"))
})

test("rangkaian yang pernah diedit diekspor per versi: UNTIL pada versi lama, UID baru untuk versi berikutnya", () => {
  const lama = seri("s-weekly-holding")
  const form = validasiFormSeri({ ...nilaiFormSeri(lama), jam: "15:30", durasi: "60" })
  assert.ok(form.hasil)
  const diedit = terapkanSeri(lama, form.hasil, SEKARANG, pengecualianRapat)
  const pengecualian = ubahKejadian(diedit, pengecualianRapat, "2026-12-11", {
    tanggal: "2026-12-11",
    jam: "10:00",
    durasiMenit: 60,
    lokasi: "Rapat daring",
    tautan: lama.tautan,
  })
  const semua = peristiwa(bangunIcs([diedit], pengecualian, SEKARANG))
  assert.equal(semua.length, 3)
  const [versiLama, versiBaru, ubah] = semua
  assert.ok(versiLama && versiBaru && ubah)

  assert.ok(versiLama.includes("UID:s-weekly-holding@kolaris-ops.local"))
  assert.ok(versiLama.includes("DTSTART;TZID=Asia/Jakarta:20261002T140000"))
  assert.ok(versiLama.includes("DTEND;TZID=Asia/Jakarta:20261002T144500"))
  assert.ok(versiLama.includes("RRULE:FREQ=WEEKLY;BYDAY=FR;UNTIL=20261201T165959Z"))
  assert.ok(versiLama.includes("EXDATE;TZID=Asia/Jakarta:20261120T140000"))

  assert.ok(versiBaru.includes("UID:s-weekly-holding-v2@kolaris-ops.local"))
  assert.ok(versiBaru.includes("DTSTART;TZID=Asia/Jakarta:20261204T153000"))
  assert.ok(versiBaru.includes("DTEND;TZID=Asia/Jakarta:20261204T163000"))
  assert.ok(versiBaru.includes("RRULE:FREQ=WEEKLY;BYDAY=FR"))
  assert.ok(!versiBaru.some((baris) => baris.startsWith("EXDATE") || baris.includes("UNTIL")))

  assert.ok(ubah.includes("UID:s-weekly-holding-v2@kolaris-ops.local"))
  assert.ok(ubah.includes("RECURRENCE-ID;TZID=Asia/Jakarta:20261211T153000"))
  assert.ok(ubah.includes("DTSTART;TZID=Asia/Jakarta:20261211T100000"))
})

test("rangkaian tanpa riwayat tetap satu VEVENT dengan UID asli", () => {
  const ics = bangunIcs([seri("s-weekly-holding")], [], SEKARANG)
  assert.equal(peristiwa(ics).length, 1)
  assert.ok(ics.includes("UID:s-weekly-holding@kolaris-ops.local\r\n"))
  assert.ok(!ics.includes("UNTIL"))
})

test("pertemuan yang berakhir tepat tengah malam memakai DTEND di hari berikutnya", () => {
  const malam: MeetingSeries = {
    ...seri("s-weekly-holding"),
    jam: "23:00",
    durasiMenit: 60,
  }
  const [peristiwaMalam] = peristiwa(bangunIcs([malam], [], SEKARANG))
  assert.ok(peristiwaMalam?.includes("DTSTART;TZID=Asia/Jakarta:20261002T230000"))
  assert.ok(peristiwaMalam?.includes("DTEND;TZID=Asia/Jakarta:20261003T000000"))
  const pengecualian = ubahKejadian(malam, [], "2026-12-04", {
    tanggal: "2026-12-31",
    jam: "22:30",
    durasiMenit: 90,
    lokasi: "Rapat daring",
    tautan: null,
  })
  const [, ubah] = peristiwa(bangunIcs([malam], pengecualian, SEKARANG))
  assert.ok(ubah?.includes("DTSTART;TZID=Asia/Jakarta:20261231T223000"))
  assert.ok(ubah?.includes("DTEND;TZID=Asia/Jakarta:20270101T000000"))
})

const sekali = (ubah: Partial<MeetingSeries> = {}): MeetingSeries => ({
  id: "s-vendor-barcode",
  judul: "Rapat vendor pemindai barcode",
  jenis: "sprint-review",
  pola: { tipe: "sekali" },
  mulai: "2026-12-03",
  jam: "11:00",
  durasiMenit: 60,
  lokasi: "Ruang rapat lantai 3",
  tautan: "https://rapat.example/vendor",
  pengingatMenit: 15,
  aktif: true,
  dikonfirmasiPada: SEKARANG.toISOString(),
  ...ubah,
})

test("rapat sekali diekspor sebagai satu VEVENT tanpa RRULE, dengan zona waktu dan alarm", () => {
  const ics = bangunIcs([sekali()], [], SEKARANG)
  const semua = peristiwa(ics)
  assert.equal(semua.length, 1)
  const [rapat] = semua
  assert.ok(rapat)
  assert.ok(barisIcs(ics).includes("BEGIN:VTIMEZONE"))
  assert.ok(barisIcs(ics).includes("TZID:Asia/Jakarta"))
  assert.ok(rapat.includes("UID:s-vendor-barcode@kolaris-ops.local"))
  assert.ok(rapat.includes("DTSTART;TZID=Asia/Jakarta:20261203T110000"))
  assert.ok(rapat.includes("DTEND;TZID=Asia/Jakarta:20261203T120000"))
  assert.ok(rapat.includes("SUMMARY:Rapat vendor pemindai barcode"))
  assert.ok(rapat.includes("LOCATION:Ruang rapat lantai 3"))
  assert.ok(rapat.includes("URL:https://rapat.example/vendor"))
  assert.ok(!rapat.some((baris) => /^(RRULE|EXDATE|RECURRENCE-ID)/.test(baris)))
  const awal = rapat.indexOf("BEGIN:VALARM")
  assert.deepEqual(rapat.slice(awal, awal + 5), [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT15M",
    "DESCRIPTION:Rapat vendor pemindai barcode",
    "END:VALARM",
  ])
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"))
  assert.ok(!/(^|[^\r])\n/.test(ics), "ada LF tanpa CR")
})

test("rapat sekali tanpa pengingat tidak punya VALARM", () => {
  const [rapat] = peristiwa(bangunIcs([sekali({ pengingatMenit: null })], [], SEKARANG))
  assert.ok(rapat && !rapat.some((baris) => baris.includes("VALARM")))
})

test("rapat sekali yang dipindah diekspor sebagai satu VEVENT pada waktu barunya, bukan RECURRENCE-ID", () => {
  const dasar = sekali()
  const pengecualian = ubahKejadian(dasar, [], "2026-12-03", {
    tanggal: "2026-12-08",
    jam: "13:30",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: null,
  })
  const semua = peristiwa(bangunIcs([dasar], pengecualian, SEKARANG))
  assert.equal(semua.length, 1)
  const [rapat] = semua
  assert.ok(rapat)
  assert.ok(rapat.includes("UID:s-vendor-barcode@kolaris-ops.local"))
  assert.ok(rapat.includes("DTSTART;TZID=Asia/Jakarta:20261208T133000"))
  assert.ok(rapat.includes("DTEND;TZID=Asia/Jakarta:20261208T141500"))
  assert.ok(rapat.includes("LOCATION:Rapat daring"))
  assert.ok(!rapat.some((baris) => /^(RRULE|EXDATE|RECURRENCE-ID|URL)/.test(baris)))
  assert.ok(rapat.includes("TRIGGER:-PT15M"))
})

test("rapat sekali yang dibatalkan tidak diekspor, sama seperti pertemuan rangkaian yang dibatalkan", () => {
  const dasar = sekali()
  const batal = batalkanKejadian([], { serieId: dasar.id, tanggalAsli: "2026-12-03" })
  const ics = bangunIcs([dasar], batal, SEKARANG)
  assert.equal(peristiwa(ics).length, 0)
  assert.ok(!ics.includes("Rapat vendor"))
  assert.ok(ics.includes("BEGIN:VTIMEZONE"))

  const bersama = peristiwa(
    bangunIcs([...rangkaianRapat, dasar], [...pengecualianRapat, ...batal], SEKARANG),
  )
  assert.equal(bersama.length, peristiwa(bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)).length)
  assert.ok(!bersama.some((item) => item.includes("SUMMARY:Rapat vendor pemindai barcode")))
})

test("rapat sekali di samping rangkaian: satu VEVENT sendiri dengan UID unik, rangkaian tidak berubah", () => {
  const sebelum = bangunIcs(rangkaianRapat, pengecualianRapat, SEKARANG)
  const sesudah = bangunIcs([...rangkaianRapat, sekali()], pengecualianRapat, SEKARANG)
  const semua = peristiwa(sesudah)
  assert.equal(semua.length, peristiwa(sebelum).length + 1)
  assert.equal(semua.filter((item) => item.some((baris) => baris.startsWith("RRULE"))).length, 6)
  const induk = semua.filter((item) => !item.some((baris) => baris.startsWith("RECURRENCE-ID")))
  assert.equal(induk.length, 7)
  assert.equal(
    new Set(induk.map((item) => item.find((baris) => baris.startsWith("UID:")))).size,
    7,
  )
  const tanpaSekali = peristiwa(sesudah).filter((item) => !item.includes("SUMMARY:Rapat vendor pemindai barcode"))
  assert.deepEqual(tanpaSekali, peristiwa(sebelum))
})

test("rapat sekali yang belum aktif tidak diekspor", () => {
  assert.equal(
    peristiwa(bangunIcs([sekali({ aktif: false, dikonfirmasiPada: null })], [], SEKARANG)).length,
    0,
  )
})

test("ringkasan ekspor memisahkan rangkaian dan rapat sekali, dan cocok dengan isi berkas", () => {
  const semua = [...rangkaianRapat, sekali(), sekali({ id: "s-rapat-lain", mulai: "2026-12-08" })]
  const ringkas = ringkasIcs(semua, pengecualianRapat)
  const berkas = peristiwa(bangunIcs(semua, pengecualianRapat, SEKARANG))
  const induk = berkas.filter((item) => !item.some((baris) => baris.startsWith("RECURRENCE-ID")))
  assert.equal(ringkas.rangkaian, induk.filter((item) => item.some((baris) => baris.startsWith("RRULE"))).length)
  assert.equal(ringkas.sekali, induk.filter((item) => !item.some((baris) => baris.startsWith("RRULE"))).length)
  assert.equal(ringkas.rangkaian, 6)
  assert.equal(ringkas.sekali, 2)

  const dibatalkan = batalkanKejadian(pengecualianRapat, { serieId: "s-vendor-barcode", tanggalAsli: "2026-12-03" })
  const sesudahBatal = ringkasIcs(semua, dibatalkan)
  assert.equal(sesudahBatal.sekali, 1)
  assert.equal(sesudahBatal.rangkaian, 6)
  assert.equal(sesudahBatal.pengecualian, ringkas.pengecualian)

  const dipindah = ubahKejadian(sekali(), pengecualianRapat, "2026-12-03", {
    tanggal: "2026-12-04",
    jam: "09:00",
    durasiMenit: 30,
    lokasi: "Rapat daring",
    tautan: null,
  })
  assert.equal(ringkasIcs([...rangkaianRapat, sekali()], dipindah).pengecualian, ringkas.pengecualian)
  assert.equal(ringkasIcs([...rangkaianRapat, sekali({ aktif: false })], pengecualianRapat).sekali, 0)
})

test("menerapkan nilai ke rapat sekali menghasilkan tetap satu VEVENT tanpa RRULE", () => {
  const asal = sekali({ mulai: "2026-12-10" })
  const { hasil } = validasiFormSeri({ ...nilaiFormSeri(asal), mulai: "2026-12-15" })
  assert.ok(hasil)
  const baru = terapkanSeri(asal, hasil, SEKARANG, [])
  const berkas = peristiwa(bangunIcs([baru], [], SEKARANG))
  assert.equal(berkas.length, 1)
  assert.ok(berkas[0]?.includes("DTSTART;TZID=Asia/Jakarta:20261215T110000"))
  assert.ok(berkas[0]?.includes("UID:s-vendor-barcode@kolaris-ops.local"))
  assert.ok(!berkas[0]?.some((baris) => baris.startsWith("RRULE")))
})
