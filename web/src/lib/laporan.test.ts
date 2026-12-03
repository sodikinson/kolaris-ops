import assert from "node:assert/strict"
import { test } from "node:test"
import {
  dataLaporanLive,
  laporanAwal,
  momTerakhir,
} from "../fixtures/reports.ts"
import { HARI_INI, SEKARANG } from "../fixtures/clock.ts"
import {
  BATAS_TEKS,
  DAMPAK_KOSONG,
  KAPASITAS_SLIDE,
  bangunSlide,
  bangunWorkbook,
  bulanBahanDefault,
  buatDraf,
  buangDraf,
  buatKoreksi,
  daftarBulan,
  finalkan,
  finalkanLaporan,
  formatSel,
  hitungBaris,
  idLaporan,
  jumlahPermintaanKeputusan,
  keputusanTertunda,
  labelBulan,
  laporanBaru,
  laporanDiBulan,
  mulaiKoreksi,
  paginasi,
  paginasiTeks,
  periksaFinalisasi,
  periodeBerikut,
  periodeDiBaseline,
  periodeLaporan,
  perubahanProgres,
  progresDasarDraf,
  revisiTerbaru,
  ringkasLaporan,
  statusLangkahDraf,
  totalProgres,
  pekanBerikut,
  ubahPeriode,
  ubahProgres,
  validasiPeriode,
  validasiProgres,
  type DataLive,
  type DrafLaporan,
  type Laporan,
  type SnapshotLaporan,
} from "./laporan.ts"

const PEKAN_INI = { mulai: "2026-11-30", selesai: "2026-12-04" }

const salin = <T>(nilai: T): T => structuredClone(nilai)
const live = (): DataLive => salin(dataLaporanLive)

function drafSiap(): DrafLaporan {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  draf.ringkasanEksekutif = "Ringkasan pekan ini."
  for (const b of draf.blocker) b.dampak = `Dampak ${b.key}.`
  return draf
}

function ambil(daftar: readonly Laporan[], id: string): Laporan {
  const hasil = daftar.find((l) => l.id === id)
  assert.ok(hasil, id)
  return hasil
}

test("buatDraf mengumpulkan item Holding, blocker, keputusan tertunda, dan angka komitmen dari data live", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)

  assert.equal(draf.id, "lap-2026-12-04")
  assert.equal(draf.revisi, 1)
  assert.equal(draf.dasarRevisi, null)
  assert.deepEqual(
    draf.aksi.map((a) => a.key),
    ["ATL-109", "ATL-118", "LNT-198", "SNJ-305", "LNT-204", "BNT-409", "SNJ-310"],
  )
  assert.deepEqual(
    draf.blocker.map((b) => b.key),
    ["ATL-109", "LNT-190", "SNJ-312"],
  )
  assert.deepEqual(
    draf.keputusan.map((k) => k.key),
    ["ATL-109", "ATL-118", "SNJ-312", "LNT-198", "SNJ-305"],
  )
  assert.deepEqual(
    draf.progres.map((p) => [p.proyek, p.pembilang, p.penyebut]),
    [
      ["Portal Atlas", 7, 10],
      ["Kasir Lentera", 4, 6],
      ["Gudang Senja", 3, 8],
      ["Dasbor Bentala", 0, 0],
    ],
  )
  for (const a of draf.aksi) assert.notEqual(a.status, "selesai")
  assert.equal(draf.blocker[0]?.pihakBerikutnya, "Sekar Wulandari")
  assert.equal(draf.keputusan.find((k) => k.key === "ATL-118")?.pemutus, "Ari")
})

test("komitmen minggu depan: tenggat Senin sampai Jumat pekan setelah periode, hanya action aktif", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  assert.deepEqual(
    draf.komitmen.map((k) => k.key),
    [
      "SNJ-305",
      "ATL-121",
      "BNT-412",
      "LNT-204",
      "SNJ-298",
      "BNT-401",
      "LNT-215",
      "ATL-127",
      "SNJ-302",
    ],
  )
  for (const k of draf.komitmen) {
    assert.ok(k.tenggat >= "2026-12-07" && k.tenggat <= "2026-12-11", k.key)
  }
})

test("pilihan publikasi awal: semua item terpilih, detail coaching dan dokumen HR mati", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  assert.deepEqual(draf.publikasi.aksi, draf.aksi.map((a) => a.id))
  assert.deepEqual(draf.publikasi.blocker, draf.blocker.map((b) => b.id))
  assert.deepEqual(draf.publikasi.keputusan, draf.keputusan.map((k) => k.id))
  assert.equal(draf.publikasi.detailCoaching, false)
  assert.equal(draf.publikasi.dokumenHr, false)
  assert.ok(draf.coaching.length > 0)
  assert.ok(draf.dokumenHr.length > 0)
})

test("periksaFinalisasi: ringkasan dan dampak blocker terpilih wajib, sumber parsial dan baseline kosong jadi peringatan", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  const awal = periksaFinalisasi(draf)
  assert.deepEqual(
    awal.galat.map((g) => [g.langkah, g.pesan]),
    [
      [3, "Ringkasan eksekutif belum ditulis."],
      [3, "Dampak blocker ATL-109 belum ditulis."],
      [3, "Dampak blocker LNT-190 belum ditulis."],
      [3, "Dampak blocker SNJ-312 belum ditulis."],
    ],
  )
  assert.ok(awal.peringatan.some((p) => p.pesan.startsWith("Pumble: data parsial")))
  assert.ok(awal.peringatan.some((p) => p.pesan.startsWith("Dasbor Bentala: baseline belum tersedia")))

  draf.publikasi.blocker = draf.publikasi.blocker.filter((id) => id !== "a11")
  draf.ringkasanEksekutif = "Ringkasan."
  draf.blocker.find((b) => b.id === "a04")!.dampak = "Dampak."
  draf.blocker.find((b) => b.id === "a18")!.dampak = "Dampak."
  assert.deepEqual(periksaFinalisasi(draf).galat, [])
})

test("statusLangkahDraf: langkah yang sudah dilihat tetapi masih punya galat ditandai perlu diperbaiki, bukan berikutnya", () => {
  const dilihat = new Set([1, 2, 3, 4])
  const galat = [{ langkah: 3 as const }]
  assert.equal(statusLangkahDraf(5, 5, dilihat, galat), "sekarang")
  assert.equal(statusLangkahDraf(3, 5, dilihat, galat), "perlu-diperbaiki")
  assert.equal(statusLangkahDraf(2, 5, dilihat, galat), "selesai")
  assert.equal(statusLangkahDraf(3, 3, dilihat, galat), "sekarang")
  assert.equal(statusLangkahDraf(4, 1, new Set([1]), galat), "berikutnya")
  assert.equal(statusLangkahDraf(5, 1, new Set([1, 5]), []), "berikutnya")
  assert.equal(statusLangkahDraf(3, 5, new Set([5]), galat), "berikutnya")
})

test("finalkan menolak draf yang belum lengkap", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  assert.throws(() => finalkan(draf, SEKARANG), /belum siap difinalisasi/)
})

test("finalkan menjadikan draf revisi 1 dengan waktu finalisasi", () => {
  const draf = drafSiap()
  const snapshot = finalkan(draf, SEKARANG)
  assert.equal(snapshot.id, "lap-2026-12-04")
  assert.equal(snapshot.revisi, 1)
  assert.equal(snapshot.dasarRevisi, null)
  assert.equal(snapshot.difinalkanPada, "2026-12-02T02:32:00.000Z")
  assert.equal(snapshot.ringkasanEksekutif, "Ringkasan pekan ini.")
  assert.deepEqual(snapshot.periode, PEKAN_INI)
  assert.equal("dibuatPada" in snapshot, false)
})

test("kriteria 1: mengubah data live atau draf setelah finalisasi tidak mengubah snapshot final", () => {
  const sumber = live()
  const draf = buatDraf(PEKAN_INI, sumber, SEKARANG)
  draf.ringkasanEksekutif = "Ringkasan pekan ini."
  for (const b of draf.blocker) b.dampak = `Dampak ${b.key}.`
  const snapshot = finalkan(draf, SEKARANG)
  const sebelum = JSON.stringify(snapshot)
  const pratinjauSebelum = JSON.stringify([
    bangunSlide(snapshot),
    bangunWorkbook(snapshot, "holding"),
    bangunWorkbook(snapshot, "internal"),
  ])

  const ubahan = sumber as unknown as {
    aksi: { status: string; judul: string; pertanyaan: string | null }[]
    komitmenProyek: { pembilang: number }[]
    sumber: { state: string | null }[]
  }
  for (const a of ubahan.aksi) {
    a.status = "selesai"
    a.judul = "Judul diubah"
    a.pertanyaan = null
  }
  for (const k of ubahan.komitmenProyek) k.pembilang = 0
  for (const s of ubahan.sumber) s.state = "gagal"
  Object.assign(sumber.namaOrang, { sekar: "Nama lain" })
  draf.aksi[0]!.judul = "Draf diubah"
  draf.progres[0]!.pembilang = 99
  draf.publikasi.aksi.length = 0
  draf.sumber[0]!.nama = "Sumber lain"
  draf.ringkasanEksekutif = "Ringkasan diubah."

  assert.equal(JSON.stringify(snapshot), sebelum)
  assert.equal(
    JSON.stringify([
      bangunSlide(snapshot),
      bangunWorkbook(snapshot, "holding"),
      bangunWorkbook(snapshot, "internal"),
    ]),
    pratinjauSebelum,
  )
})

test("kriteria 2: koreksi membuat revisi n+1 dan revisi sebelumnya tetap terbaca", () => {
  const awal = ambil(laporanAwal, "lap-2026-11-27")
  const rev1 = salin(awal.revisi[0]!)
  const rev2 = salin(awal.revisi[1]!)

  const dikoreksi = mulaiKoreksi(awal, SEKARANG)
  assert.equal(dikoreksi.draf?.revisi, 3)
  assert.equal(dikoreksi.draf?.dasarRevisi, 2)
  assert.equal(dikoreksi.revisi.length, 2)
  assert.deepEqual(dikoreksi.draf?.progres, rev2.progres)

  dikoreksi.draf!.ringkasanEksekutif = "Ringkasan setelah koreksi."
  dikoreksi.draf = ubahProgres(dikoreksi.draf!, "atlas", { pembilang: 5, penyebut: 5 })
  dikoreksi.draf.alasanKoreksi = "Uji regresi Atlas ternyata selesai semua."
  const final = finalkanLaporan(dikoreksi, SEKARANG)

  assert.equal(final.draf, null)
  assert.deepEqual(
    final.revisi.map((r) => r.revisi),
    [1, 2, 3],
  )
  assert.deepEqual(final.revisi[0], rev1)
  assert.deepEqual(final.revisi[1], rev2)
  assert.equal(final.revisi[2]!.dasarRevisi, 2)
  assert.equal(final.revisi[2]!.ringkasanEksekutif, "Ringkasan setelah koreksi.")
  assert.equal(final.revisi[2]!.progres[0]!.pembilang, 5)
  assert.equal(final.revisi[2]!.alasanKoreksi, "Uji regresi Atlas ternyata selesai semua.")
  assert.equal(revisiTerbaru(final)?.revisi, 3)
  assert.deepEqual(awal.revisi, [rev1, rev2])
})

test("koreksi angka: validasi masukan, hanya pada draf revisi, dan tidak menyentuh draf asal", () => {
  assert.deepEqual(validasiProgres({ pembilang: "2", penyebut: "3" }), {
    nilai: { pembilang: 2, penyebut: 3 },
    galat: {},
  })
  assert.deepEqual(validasiProgres({ pembilang: " 0 ", penyebut: "0" }).nilai, { pembilang: 0, penyebut: 0 })
  for (const salah of ["", "-1", "1,5", "1.5", "abc", "1e2", "10000"]) {
    const hasil = validasiProgres({ pembilang: salah, penyebut: "3" })
    assert.equal(hasil.nilai, null, salah)
    assert.equal(hasil.galat.pembilang, "Isi bilangan bulat 0 sampai 9.999.", salah)
    assert.equal(validasiProgres({ pembilang: "1", penyebut: salah }).galat.penyebut, "Isi bilangan bulat 0 sampai 9.999.", salah)
  }
  assert.deepEqual(validasiProgres({ pembilang: "4", penyebut: "3" }), {
    nilai: null,
    galat: { pembilang: "Komitmen terpenuhi tidak boleh melebihi komitmen awal." },
  })

  const rev2 = ambil(laporanAwal, "lap-2026-11-27").revisi[1]!
  const koreksi = buatKoreksi(rev2, SEKARANG)
  const sebelum = JSON.stringify(koreksi)
  const baru = ubahProgres(koreksi, "senja", { pembilang: 2, penyebut: 2 })
  assert.equal(JSON.stringify(koreksi), sebelum)
  assert.deepEqual(
    baru.progres.map((p) => [p.projectId, p.pembilang, p.penyebut]),
    [["atlas", 3, 4], ["lentera", 4, 5], ["senja", 2, 2], ["bentala", 1, 1]],
  )
  assert.throws(() => ubahProgres(koreksi, "tidak-ada", { pembilang: 1, penyebut: 1 }), /tidak ada/)
  assert.throws(() => ubahProgres(koreksi, "senja", { pembilang: 4, penyebut: 3 }), RangeError)
  assert.throws(() => ubahProgres(drafSiap(), "senja", { pembilang: 1, penyebut: 1 }), /hanya bisa dikoreksi pada draf revisi/)
})

test("koreksi angka wajib beralasan; tanpa perubahan angka alasan tidak disimpan", () => {
  const awal = ambil(laporanAwal, "lap-2026-11-27")
  const dasar = progresDasarDraf(mulaiKoreksi(awal, SEKARANG))
  assert.deepEqual(dasar, awal.revisi[1]!.progres)
  assert.equal(progresDasarDraf(ambil(laporanAwal, "lap-2026-12-04")), undefined)

  const laporan = mulaiKoreksi(awal, SEKARANG)
  assert.deepEqual(perubahanProgres(dasar!, laporan.draf!.progres), [])
  assert.deepEqual(periksaFinalisasi(laporan.draf!, dasar).galat, [])

  laporan.draf = ubahProgres(laporan.draf!, "senja", { pembilang: 2, penyebut: 2 })
  assert.deepEqual(perubahanProgres(dasar!, laporan.draf.progres), [
    { projectId: "senja", proyek: "Gudang Senja", dari: { pembilang: 1, penyebut: 1 }, ke: { pembilang: 2, penyebut: 2 } },
  ])
  assert.deepEqual(periksaFinalisasi(laporan.draf, dasar).galat, [
    { langkah: 2, pesan: "Alasan koreksi angka belum ditulis." },
  ])
  assert.throws(() => finalkanLaporan(laporan, SEKARANG), /Alasan koreksi angka belum ditulis/)

  laporan.draf.alasanKoreksi = "   "
  assert.throws(() => finalkanLaporan(laporan, SEKARANG), /Alasan koreksi angka/)

  laporan.draf.alasanKoreksi = "  Hasil awal Senja dikonfirmasi ulang.  "
  const final = finalkanLaporan(laporan, SEKARANG)
  assert.equal(final.revisi[2]!.alasanKoreksi, "Hasil awal Senja dikonfirmasi ulang.")
  assert.deepEqual(final.revisi[1]!.progres, awal.revisi[1]!.progres)
  assert.equal(final.revisi[1]!.alasanKoreksi, awal.revisi[1]!.alasanKoreksi)

  const dikembalikan = mulaiKoreksi(awal, SEKARANG)
  dikembalikan.draf!.alasanKoreksi = "Alasan lama yang tidak dipakai."
  const tanpaUbah = finalkanLaporan(dikembalikan, SEKARANG)
  assert.equal(tanpaUbah.revisi[2]!.alasanKoreksi, "")
})

test("revisi 2 fixture bisa dicapai lewat interaksi yang tersedia: koreksi angka, narasi, dan alasan dari revisi 1", () => {
  const awal = ambil(laporanAwal, "lap-2026-11-27")
  const [rev1, rev2] = awal.revisi as [SnapshotLaporan, SnapshotLaporan]
  const dasar = { ...awal, revisi: [salin(rev1)] }

  const laporan = mulaiKoreksi(dasar, new Date(rev2.difinalkanPada))
  let draf = laporan.draf!
  assert.equal(draf.revisi, rev2.revisi)
  draf = ubahProgres(draf, "senja", { pembilang: 1, penyebut: 1 })
  draf.progres = draf.progres.map((p) => ({ ...p, narasi: rev2.progres.find((x) => x.projectId === p.projectId)!.narasi }))
  draf.ringkasanEksekutif = rev2.ringkasanEksekutif
  draf.alasanKoreksi = rev2.alasanKoreksi
  const final = finalkanLaporan({ ...laporan, draf }, new Date(rev2.difinalkanPada))

  assert.deepEqual(final.revisi[1], { ...rev2, difinalkanPada: new Date(rev2.difinalkanPada).toISOString() })
  assert.deepEqual(final.revisi[0], rev1)
})

test("koreksi tidak berbagi referensi dengan snapshot asal", () => {
  const rev2 = ambil(laporanAwal, "lap-2026-11-27").revisi[1]!
  const sebelum = JSON.stringify(rev2)
  const draf = buatKoreksi(rev2, SEKARANG)
  draf.aksi[0]!.judul = "Diubah"
  draf.publikasi.keputusan.length = 0
  draf.sumber[0]!.state = "gagal"
  assert.equal(JSON.stringify(rev2), sebelum)
})

test("koreksi hanya dari laporan final tanpa draf; finalisasi menjaga urutan waktu", () => {
  assert.throws(() => mulaiKoreksi(ambil(laporanAwal, "lap-2026-12-04"), SEKARANG), /Belum ada revisi final/)
  const sudahAdaDraf = mulaiKoreksi(ambil(laporanAwal, "lap-2026-11-20"), SEKARANG)
  assert.throws(() => mulaiKoreksi(sudahAdaDraf, SEKARANG), /Draf revisi sudah ada/)
  sudahAdaDraf.draf!.ringkasanEksekutif = "Koreksi."
  assert.throws(
    () => finalkanLaporan(sudahAdaDraf, new Date("2026-11-20T06:00:00Z")),
    RangeError,
  )
  assert.throws(
    () => finalkanLaporan(ambil(laporanAwal, "lap-2026-11-20"), SEKARANG),
    /tidak punya draf/,
  )
})

test("periode revisi tidak bisa diubah, periode draf pertama mengikuti komitmen pekan berikutnya", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  const geser = ubahPeriode(draf, { mulai: "2026-12-07", selesai: "2026-12-11" }, live())
  assert.equal(geser.id, "lap-2026-12-04")
  assert.deepEqual(geser.periode, { mulai: "2026-12-07", selesai: "2026-12-11" })
  assert.ok(geser.komitmen.every((k) => k.tenggat >= "2026-12-14"))

  const koreksi = buatKoreksi(ambil(laporanAwal, "lap-2026-11-20").revisi[0]!, SEKARANG)
  assert.throws(() => ubahPeriode(koreksi, PEKAN_INI, live()), /tidak berubah/)
})

test("validasiPeriode: tanggal wajib, urutan, maksimal tujuh hari, dan tanpa tumpang tindih", () => {
  const lain = laporanAwal
    .filter((l) => l.id !== "lap-2026-12-04")
    .map((l) => ({ id: l.id, periode: periodeLaporan(l) }))

  assert.deepEqual(validasiPeriode({ mulai: "2026-11-30", selesai: "2026-12-04" }, lain), {})
  assert.deepEqual(validasiPeriode({ mulai: "", selesai: "2026-12-04" }, lain), {
    mulai: "Isi tanggal mulai periode.",
  })
  assert.deepEqual(validasiPeriode({ mulai: "2026-12-01", selesai: "" }, lain), {
    selesai: "Isi tanggal selesai periode.",
  })
  assert.deepEqual(validasiPeriode({ mulai: "2026-02-30", selesai: "2026-12-04" }, lain), {
    mulai: "Tanggal mulai tidak valid.",
  })
  assert.equal(
    validasiPeriode({ mulai: "2026-12-04", selesai: "2026-12-03" }, lain).selesai,
    "Tanggal selesai tidak boleh sebelum tanggal mulai.",
  )
  assert.equal(
    validasiPeriode({ mulai: "2026-12-01", selesai: "2026-12-08" }, lain).selesai,
    "Periode laporan mingguan maksimal 7 hari.",
  )
  assert.deepEqual(validasiPeriode({ mulai: "2026-12-01", selesai: "2026-12-07" }, lain), {})
  assert.equal(
    validasiPeriode({ mulai: "2026-11-26", selesai: "2026-12-02" }, lain).mulai,
    "Periode bertumpang tindih dengan lap-2026-11-27 (23 – 27 Nov 2026).",
  )
})

test("periodeBerikut dan laporanBaru membuat draf untuk pekan setelah laporan terakhir", () => {
  assert.deepEqual(periodeBerikut(laporanAwal, HARI_INI), {
    mulai: "2026-12-07",
    selesai: "2026-12-11",
  })
  assert.deepEqual(periodeBerikut([], HARI_INI), PEKAN_INI)
  const baru = laporanBaru(laporanAwal, live(), SEKARANG, HARI_INI)
  assert.equal(baru.id, "lap-2026-12-11")
  assert.equal(baru.revisi.length, 0)
  assert.equal(baru.draf?.revisi, 1)
})

test("paginasi: setiap item muncul tepat sekali, berurutan, dan tidak melebihi kapasitas", () => {
  for (const jumlah of [0, 1, 4, 5, 6, 23, 100]) {
    for (const kapasitas of [1, 2, 5, 7]) {
      const items = Array.from({ length: jumlah }, (_, i) => i)
      const halaman = paginasi(items, kapasitas)
      assert.deepEqual(halaman.flat(), items)
      for (const h of halaman) {
        assert.ok(h.length > 0)
        assert.ok(h.length <= kapasitas)
      }
      assert.equal(halaman.length, Math.ceil(jumlah / kapasitas))
    }
  }
})

test("paginasi berbobot: halaman tidak melewati kapasitas kecuali satu item yang lebih berat sendirian", () => {
  const items = [3, 4, 2, 9, 1, 1, 5, 12, 2]
  const halaman = paginasi(items, 10, (n) => n)
  assert.deepEqual(halaman.flat(), items)
  for (const h of halaman) {
    const beban = h.reduce((a, b) => a + b, 0)
    assert.ok(beban <= 10 || h.length === 1, JSON.stringify(h))
  }
  assert.deepEqual(halaman, [[3, 4, 2], [9, 1], [1, 5], [12], [2]])
})

test("paginasi menolak kapasitas dan bobot yang tidak valid", () => {
  assert.throws(() => paginasi([1], 0), RangeError)
  assert.throws(() => paginasi([1], Number.NaN), RangeError)
  assert.throws(() => paginasi([1], 5, () => 0), RangeError)
})

test("paginasiTeks: setiap karakter muncul tepat sekali, berurutan, dan tiap halaman muat", () => {
  const kalimat =
    "Komitmen pekan ini terpenuhi sebagian. Rilis portal selesai sesuai jadwal; migrasi gudang tertinggal.\n\nKeputusan diminta: skema bagi hasil dan vendor pemindai. "
  const kasus = [
    "",
    "a",
    "kata",
    kalimat,
    kalimat.repeat(7),
    "x".repeat(250),
    "emoji 😀😀😀 dan aksara 日本語 tetap utuh ".repeat(15),
    "baris\n".repeat(80),
    `${"panjangtanpaspasi".repeat(40)} akhir`,
    "  spasi   di   awal dan akhir  ",
  ]
  for (const teks of kasus) {
    for (const kapasitas of [1, 3, 10, 37, 100, 600]) {
      const halaman = paginasiTeks(teks, kapasitas)
      assert.equal(halaman.join(""), teks, `${kapasitas}: ${teks.slice(0, 20)}`)
      for (const h of halaman) {
        assert.ok(h.length > 0)
        assert.ok(Array.from(h).length <= kapasitas)
      }
    }
  }
})

test("paginasiTeks memotong di batas paragraf atau kata bila ada, bukan di tengah kata", () => {
  const halaman = paginasiTeks("satu dua tiga empat lima enam tujuh", 12)
  assert.deepEqual(halaman, ["satu dua ", "tiga empat ", "lima enam ", "tujuh"])
  const paragraf = paginasiTeks("paragraf pertama\nparagraf kedua panjang sekali", 24)
  assert.equal(paragraf[0], "paragraf pertama\n")
  assert.throws(() => paginasiTeks("a", 0), RangeError)
  assert.throws(() => paginasiTeks("a", 1.5), RangeError)
})

test("kriteria 4: ringkasan panjang dan daftar panjang dipaginasi ke banyak slide tanpa terpotong", () => {
  const draf = drafSiap()
  draf.ringkasanEksekutif = Array.from(
    { length: 40 },
    (_, i) => `Kalimat ke-${i + 1} menjelaskan perkembangan pekan ini.`,
  ).join(" ")
  const snapshot = finalkan(draf, SEKARANG)
  const slide = bangunSlide(snapshot)

  const teksSlide = slide.filter((s) => s.bagian === "ringkasan")
  assert.ok(teksSlide.length > 2)
  assert.equal(
    teksSlide.map((s) => (s.isi.jenis === "teks" ? s.isi.teks : "")).join(""),
    snapshot.ringkasanEksekutif,
  )
  for (const s of teksSlide) {
    assert.equal(s.dariHalaman, teksSlide.length)
    assert.ok(s.isi.jenis === "teks" && Array.from(s.isi.teks).length <= KAPASITAS_SLIDE.karakter)
  }

  const komitmen = slide.filter((s) => s.bagian === "komitmen")
  assert.ok(komitmen.length >= 2)
  assert.deepEqual(
    komitmen.flatMap((s) => (s.isi.jenis === "komitmen" ? s.isi.baris.map((k) => k.key) : [])),
    snapshot.komitmen.map((k) => k.key),
  )
  assert.deepEqual(
    slide.map((s) => s.nomor),
    slide.map((_, i) => i + 1),
  )
})

test("teks terpanjang yang boleh diisi tetap muat sendirian dalam satu slide", () => {
  const panjang = "k".repeat(BATAS_TEKS.dampak)
  const draf = drafSiap()
  for (const b of draf.blocker) b.dampak = panjang
  for (const p of draf.progres) p.narasi = "n".repeat(BATAS_TEKS.narasi)
  const snapshot = finalkan(draf, SEKARANG)
  for (const b of snapshot.blocker) assert.ok(2 + hitungBaris(b.dampak) <= KAPASITAS_SLIDE.baris)
  for (const p of snapshot.progres) assert.ok(1 + hitungBaris(p.narasi) <= KAPASITAS_SLIDE.baris)
  const slide = bangunSlide(snapshot)
  const blocker = slide
    .filter((s) => s.isi.jenis === "blocker")
    .flatMap((s) => (s.isi.jenis === "blocker" ? s.isi.baris : []))
  assert.equal(blocker.length, snapshot.publikasi.blocker.length)
})

test("kriteria 3: pratinjau slide dan workbook memuat angka, daftar keputusan, ID snapshot, dan revisi yang sama", () => {
  for (const laporan of laporanAwal) {
    const snapshot = revisiTerbaru(laporan)
    if (!snapshot) continue
    const slide = bangunSlide(snapshot)
    const workbook = bangunWorkbook(snapshot, "holding")
    const sheet = (nama: string) => {
      const hasil = workbook.find((s) => s.nama === nama)
      assert.ok(hasil, nama)
      return hasil
    }

    const angkaSlide = slide.flatMap((s) =>
      s.isi.jenis === "progres" ? s.isi.baris.map((b) => [b.proyek, b.pembilang, b.penyebut, b.persen]) : [],
    )
    const angkaSheet = sheet("Progres proyek").baris.map((r) => [
      r[0]!.tipe === "teks" ? r[0]!.nilai : null,
      r[1]!.tipe === "angka" ? r[1]!.nilai : 0,
      r[2]!.tipe === "angka" ? r[2]!.nilai : 0,
      r[3]!.tipe === "persen" ? r[3]!.nilai : null,
    ])
    assert.deepEqual(angkaSheet, angkaSlide)

    const keputusanSlide = slide.flatMap((s) =>
      s.isi.jenis === "keputusan" ? s.isi.baris.map((k) => [k.key, k.pertanyaan, k.pic, k.pemutus]) : [],
    )
    const keputusanSheet = sheet("Blocker dan keputusan")
      .baris.filter((r) => formatSel(r[0]!) === "Keputusan")
      .map((r) => [formatSel(r[1]!), formatSel(r[5]!), formatSel(r[4]!), formatSel(r[6]!)])
    assert.deepEqual(keputusanSheet, keputusanSlide)

    const blockerSlide = slide.flatMap((s) =>
      s.isi.jenis === "blocker" ? s.isi.baris.map((b) => b.key) : [],
    )
    const blockerSheet = sheet("Blocker dan keputusan")
      .baris.filter((r) => formatSel(r[0]!) === "Blocker")
      .map((r) => formatSel(r[1]!))
    assert.deepEqual(blockerSheet, blockerSlide)

    const ringkasan = sheet("Ringkasan")
    const nilai = (butir: string) => ringkasan.baris.find((r) => formatSel(r[0]!) === butir)?.[1]
    assert.deepEqual(nilai("ID snapshot"), { tipe: "teks", nilai: snapshot.id })
    assert.deepEqual(nilai("Revisi"), { tipe: "angka", nilai: snapshot.revisi })
    for (const s of slide) {
      assert.ok(s.footer.startsWith(`${snapshot.id} · Revisi ${snapshot.revisi} · `))
    }
    assert.equal(
      workbook.map((s) => s.nama).join(","),
      "Ringkasan,Progres proyek,Action items,Blocker dan keputusan",
    )
  }
})

test("slide memuat lima bagian PPTX; bagian kosong tetap tampil dengan pesan, bukan nol", () => {
  const draf = drafSiap()
  draf.publikasi.blocker = []
  draf.publikasi.keputusan = []
  const slide = bangunSlide(finalkan(draf, SEKARANG))
  assert.deepEqual(
    [...new Set(slide.map((s) => s.judul))],
    [
      "Ringkasan eksekutif",
      "Progres per proyek",
      "Blocker dan dampaknya",
      "Keputusan yang diminta",
      "Komitmen minggu depan",
    ],
  )
  const blocker = slide.find((s) => s.bagian === "blocker")
  assert.deepEqual(blocker?.isi, {
    jenis: "kosong",
    pesan: "Tidak ada blocker yang dipilih untuk Holding.",
  })
})

test("data tidak lengkap tampil sebagai belum tersedia, bukan nol", () => {
  const snapshot = finalkan(drafSiap(), SEKARANG)
  const bentala = bangunSlide(snapshot)
    .flatMap((s) => (s.isi.jenis === "progres" ? s.isi.baris : []))
    .find((b) => b.proyek === "Dasbor Bentala")
  assert.equal(bentala?.persen, null)
  assert.equal(bentala?.catatan, "Tidak ada komitmen awal untuk proyek ini")

  const workbook = bangunWorkbook(snapshot, "holding")
  const baris = workbook.find((s) => s.nama === "Progres proyek")!.baris.find(
    (r) => formatSel(r[0]!) === "Dasbor Bentala",
  )!
  assert.deepEqual(baris.slice(1, 4), [{ tipe: "kosong" }, { tipe: "kosong" }, { tipe: "kosong" }])
  assert.equal(formatSel(baris[5]!), "Tidak ada komitmen awal untuk proyek ini")

  const total = totalProgres(snapshot.progres)
  assert.deepEqual([total.pembilang, total.penyebut], [14, 24])
  assert.equal(totalProgres([]).persen, null)
  assert.equal(totalProgres([{ projectId: "x", proyek: "X", pembilang: 0, penyebut: 0, narasi: "" }]).persen, null)
})

test("dampak blocker kosong yang tidak dipilih diberi label, tidak dibiarkan kosong, di ekspor internal", () => {
  const draf = drafSiap()
  draf.blocker.find((b) => b.id === "a11")!.dampak = ""
  draf.publikasi.blocker = draf.publikasi.blocker.filter((id) => id !== "a11")
  const snapshot = finalkan(draf, SEKARANG)

  const internal = bangunWorkbook(snapshot, "internal").find((s) => s.nama === "Blocker dan keputusan")!
  const baris = internal.baris.find((r) => formatSel(r[1]!) === "LNT-190")!
  assert.equal(formatSel(baris[5]!), DAMPAK_KOSONG)
  assert.equal(formatSel(baris[8]!), "Tidak")

  const holding = bangunWorkbook(snapshot, "holding").find((s) => s.nama === "Blocker dan keputusan")!
  assert.equal(holding.baris.some((r) => formatSel(r[1]!) === "LNT-190"), false)
})

test("alasan koreksi angka ikut di keterangan revisi pada workbook", () => {
  const rev2 = ambil(laporanAwal, "lap-2026-11-27").revisi[1]!
  for (const mode of ["holding", "internal"] as const) {
    const ringkasan = bangunWorkbook(rev2, mode)[0]!
    const revisi = ringkasan.baris.find((r) => formatSel(r[0]!) === "Revisi")!
    assert.equal(formatSel(revisi[2]!), `Koreksi atas revisi 1. Alasan koreksi angka: ${rev2.alasanKoreksi}`)
  }
  const rev1 = ambil(laporanAwal, "lap-2026-11-27").revisi[0]!
  const biasa = bangunWorkbook(rev1, "holding")[0]!.baris.find((r) => formatSel(r[0]!) === "Revisi")!
  assert.equal(formatSel(biasa[2]!), "Revisi pertama")
})

test("workbook memakai sel bertipe: tanggal, waktu, angka, dan persen", () => {
  const snapshot = ambil(laporanAwal, "lap-2026-11-27").revisi[1]!
  const workbook = bangunWorkbook(snapshot, "holding")
  const ringkasan = workbook[0]!
  const sel = (butir: string) => ringkasan.baris.find((r) => formatSel(r[0]!) === butir)![1]!

  assert.equal(sel("Periode mulai (WIB)").tipe, "tanggal")
  assert.equal(formatSel(sel("Periode mulai (WIB)")), "23 Nov 2026")
  assert.equal(sel("Difinalkan (WIB)").tipe, "waktu")
  assert.equal(formatSel(sel("Difinalkan (WIB)")), "30 Nov 2026 10.20 WIB")
  assert.equal(sel("Revisi").tipe, "angka")
  assert.equal(formatSel(sel("Persentase terpenuhi")), "82%")

  const aksi = workbook.find((s) => s.nama === "Action items")!
  const tenggat = aksi.kolom.findIndex((k) => k.judul === "Tenggat")
  for (const baris of aksi.baris) assert.equal(baris[tenggat]!.tipe, "tanggal")
  for (const sheet of workbook) {
    for (const baris of sheet.baris) assert.equal(baris.length, sheet.kolom.length, sheet.nama)
  }
})

test("kriteria 5: detail coaching dan dokumen HR hanya masuk lewat pilihan eksplisit", () => {
  const draf = drafSiap()
  const biasa = finalkan(draf, SEKARANG)
  for (const mode of ["holding", "internal"] as const) {
    const nama = bangunWorkbook(biasa, mode).map((s) => s.nama)
    assert.equal(nama.includes("Detail coaching"), false, mode)
    assert.equal(nama.includes("Dokumen HR"), false, mode)
  }
  const judulSlide = bangunSlide(biasa).map((s) => s.judul)
  assert.equal(judulSlide.some((j) => j.startsWith("Lampiran")), false)

  draf.publikasi.detailCoaching = true
  const coaching = finalkan(draf, SEKARANG)
  assert.ok(bangunWorkbook(coaching, "holding").some((s) => s.nama === "Detail coaching"))
  assert.equal(bangunWorkbook(coaching, "holding").some((s) => s.nama === "Dokumen HR"), false)
  assert.ok(bangunSlide(coaching).some((s) => s.judul === "Lampiran: detail coaching"))
  assert.equal(bangunSlide(coaching).some((s) => s.judul === "Lampiran: dokumen HR"), false)

  draf.publikasi.dokumenHr = true
  const keduanya = finalkan(draf, SEKARANG)
  assert.ok(bangunWorkbook(keduanya, "internal").some((s) => s.nama === "Dokumen HR"))
  assert.ok(bangunSlide(keduanya).some((s) => s.judul === "Lampiran: dokumen HR"))
})

test("kriteria 5: ekspor internal rinci terpisah dari materi Holding tetapi memakai ID dan revisi yang sama", () => {
  const draf = drafSiap()
  draf.publikasi.aksi = draf.publikasi.aksi.slice(0, 2)
  draf.publikasi.blocker = draf.publikasi.blocker.slice(0, 1)
  draf.publikasi.keputusan = draf.publikasi.keputusan.slice(0, 1)
  const snapshot = finalkan(draf, SEKARANG)
  const holding = bangunWorkbook(snapshot, "holding")
  const internal = bangunWorkbook(snapshot, "internal")
  const baris = (sheets: typeof holding, nama: string) => sheets.find((s) => s.nama === nama)!.baris

  assert.deepEqual(
    internal.map((s) => s.nama),
    ["Ringkasan", "Progres proyek", "Action items", "Blocker dan keputusan", "Sumber data"],
  )
  assert.ok(baris(internal, "Action items").length > baris(holding, "Action items").length)
  assert.ok(baris(internal, "Blocker dan keputusan").length > baris(holding, "Blocker dan keputusan").length)
  const kolomInternal = internal.find((s) => s.nama === "Action items")!.kolom.map((k) => k.judul)
  assert.equal(kolomInternal.includes("Masuk materi Holding"), true)
  assert.equal(
    holding.find((s) => s.nama === "Action items")!.kolom.some((k) => k.judul === "Masuk materi Holding"),
    false,
  )
  const jenis = (sheets: typeof holding) => formatSel(baris(sheets, "Ringkasan")[0]![1]!)
  assert.equal(jenis(holding), "Materi Holding")
  assert.equal(jenis(internal), "Ekspor internal rinci")
  const idRevisi = (sheets: typeof holding) =>
    baris(sheets, "Ringkasan").slice(1, 3).map((r) => formatSel(r[1]!))
  assert.deepEqual(idRevisi(holding), idRevisi(internal))
  assert.deepEqual(idRevisi(holding), ["lap-2026-12-04", "1"])
})

test("action item dan komitmen yang sama muncul sekali di sheet Action items dengan kedua kelompok", () => {
  const draf = drafSiap()
  draf.komitmen.push({ ...draf.aksi[0]! })
  const snapshot = finalkan(draf, SEKARANG)
  const aksi = bangunWorkbook(snapshot, "holding").find((s) => s.nama === "Action items")!
  const kunci = aksi.baris.map((r) => formatSel(r[0]!))
  assert.equal(new Set(kunci).size, kunci.length)
  const baris = aksi.baris.find((r) => formatSel(r[0]!) === draf.aksi[0]!.key)!
  assert.equal(formatSel(baris[6]!), "Item Holding; Komitmen minggu depan")
})

test("fixture: tiga laporan dengan status, revisi, dan waktu finalisasi yang diminta", () => {
  assert.deepEqual(laporanAwal.map((l) => l.id), ["lap-2026-12-04", "lap-2026-11-27", "lap-2026-11-20"])
  assert.deepEqual(laporanAwal.map((l) => ringkasLaporan(l).status), ["draf", "final", "final"])
  assert.deepEqual(laporanAwal.map((l) => ringkasLaporan(l).revisi), [null, 2, 1])
  assert.deepEqual(ambil(laporanAwal, "lap-2026-11-27").revisi.map((r) => r.revisi), [1, 2])
  assert.equal(ambil(laporanAwal, "lap-2026-11-27").revisi[1]!.dasarRevisi, 1)
  assert.equal(ringkasLaporan(laporanAwal[0]!).periode, "30 Nov – 4 Des 2026")
  assert.deepEqual(periodeLaporan(laporanAwal[0]!), PEKAN_INI)
})

test("fixture: waktu sync sumber tidak lebih baru dari waktu finalisasi dan nomor revisi berurutan", () => {
  for (const laporan of laporanAwal) {
    laporan.revisi.forEach((snapshot: SnapshotLaporan, i) => {
      assert.equal(snapshot.revisi, i + 1)
      assert.equal(snapshot.id, laporan.id)
      for (const s of snapshot.sumber) {
        assert.ok(
          s.disinkronPada !== null &&
            new Date(s.disinkronPada).getTime() <= new Date(snapshot.difinalkanPada).getTime(),
          `${snapshot.id} r${snapshot.revisi} ${s.nama}`,
        )
      }
      assert.deepEqual(periksaFinalisasi(snapshot as unknown as DrafLaporan).galat, [])
      assert.equal(snapshot.publikasi.detailCoaching, false)
      assert.equal(snapshot.publikasi.dokumenHr, false)
      const semuaId = new Set(snapshot.aksi.map((a) => a.id))
      for (const id of snapshot.publikasi.aksi) assert.ok(semuaId.has(id))
    })
  }
})

test("fixture: draf pekan ini belum bisa difinalisasi sampai satu dampak blocker ditulis, lalu bisa", () => {
  const laporan = ambil(laporanAwal, "lap-2026-12-04")
  const draf = laporan.draf!
  assert.deepEqual(periksaFinalisasi(draf).galat.map((g) => g.pesan), [
    "Dampak blocker LNT-190 belum ditulis.",
  ])
  assert.ok(draf.ringkasanEksekutif.length > KAPASITAS_SLIDE.karakter)

  const lengkap = salin(laporan)
  lengkap.draf!.blocker.find((b) => b.id === "a11")!.dampak = "Gerai mencatat stok manual."
  const final = finalkanLaporan(lengkap, SEKARANG)
  assert.equal(ringkasLaporan(final).status, "final")
  assert.equal(final.revisi[0]!.revisi, 1)
  assert.equal(laporan.draf, draf)
})

test("fixture draf pekan ini sama dengan hasil buatDraf dari data live untuk bagian data", () => {
  const draf = ambil(laporanAwal, "lap-2026-12-04").draf!
  const baru = buatDraf(PEKAN_INI, dataLaporanLive, SEKARANG)
  assert.deepEqual(draf.aksi, baru.aksi)
  assert.deepEqual(draf.keputusan, baru.keputusan)
  assert.deepEqual(draf.komitmen, baru.komitmen)
  assert.deepEqual(draf.sumber, baru.sumber)
  assert.deepEqual(
    draf.blocker.map(({ dampak: _dampak, ...sisa }) => sisa),
    baru.blocker.map(({ dampak: _dampak, ...sisa }) => sisa),
  )
})

test("ringkasLaporan: status Final tetap bila koreksi sedang disusun, dengan nomor revisi draf", () => {
  const dikoreksi = mulaiKoreksi(ambil(laporanAwal, "lap-2026-11-27"), SEKARANG)
  const ringkas = ringkasLaporan(dikoreksi)
  assert.equal(ringkas.status, "final")
  assert.equal(ringkas.revisi, 2)
  assert.equal(ringkas.revisiDraf, 3)
  assert.equal(ringkas.difinalkanPada, "2026-11-30T03:20:00Z")
  assert.equal(ringkas.periode, "23 – 27 Nov 2026")
})

test("bahan Monthly Holding: bulan bawaan, laporan per bulan, keputusan tertunda, dan tautan MoM", () => {
  assert.equal(labelBulan("2026-11"), "November 2026")
  assert.deepEqual(daftarBulan(laporanAwal, HARI_INI), ["2026-12", "2026-11"])
  assert.equal(bulanBahanDefault(laporanAwal, HARI_INI), "2026-11")
  assert.equal(bulanBahanDefault([], HARI_INI), "2026-12")
  assert.deepEqual(laporanDiBulan(laporanAwal, "2026-11").map((l) => l.id), ["lap-2026-11-20", "lap-2026-11-27"])
  assert.deepEqual(laporanDiBulan(laporanAwal, "2026-12").map((l) => l.id), ["lap-2026-12-04"])

  const tertunda = keputusanTertunda(dataLaporanLive)
  assert.deepEqual(tertunda.map((k) => k.id), ["a04", "a01", "a18", "a09", "a14"])
  assert.equal(jumlahPermintaanKeputusan(laporanAwal, "a01"), 2)
  assert.equal(jumlahPermintaanKeputusan(laporanAwal, "a14"), 1)
  assert.equal(jumlahPermintaanKeputusan(laporanAwal, "a04"), 0)
  assert.equal(momTerakhir.id, "d03")
})

const DEPAN = { mulai: "2026-12-07", selesai: "2026-12-11" }

test("id laporan baru unik dan stabil: periode yang digeser tidak membuat id kembar", () => {
  assert.equal(idLaporan(PEKAN_INI, []), "lap-2026-12-04")
  assert.equal(idLaporan(PEKAN_INI, ["lap-2026-12-04"]), "lap-2026-12-04-2")
  assert.equal(idLaporan(PEKAN_INI, ["lap-2026-12-04", "lap-2026-12-04-2"]), "lap-2026-12-04-3")

  const pertama = laporanBaru(laporanAwal, live(), SEKARANG, HARI_INI)
  assert.equal(pertama.id, "lap-2026-12-11")
  const digeser: Laporan = {
    ...pertama,
    draf: ubahPeriode(pertama.draf!, { mulai: "2026-12-05", selesai: "2026-12-06" }, live()),
  }
  assert.equal(digeser.id, "lap-2026-12-11")
  assert.equal(digeser.draf?.id, "lap-2026-12-11")

  const kedua = laporanBaru([digeser, ...laporanAwal], live(), SEKARANG, HARI_INI)
  assert.deepEqual(periodeLaporan(kedua), DEPAN)
  assert.notEqual(kedua.id, digeser.id)

  let daftar: Laporan[] = [...laporanAwal]
  for (let i = 0; i < 5; i++) daftar = [laporanBaru(daftar, live(), SEKARANG, HARI_INI), ...daftar]
  const ids = daftar.map((l) => l.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const l of daftar) assert.equal(l.draf?.id ?? l.revisi[0]?.id, l.id)
})

test("angka progres hanya milik periode yang punya baseline; periode lain tampil belum tersedia, bukan angka pekan ini", () => {
  assert.equal(periodeDiBaseline(PEKAN_INI, dataLaporanLive), true)
  assert.equal(periodeDiBaseline({ mulai: "2026-12-01", selesai: "2026-12-03" }, dataLaporanLive), true)
  assert.equal(periodeDiBaseline(DEPAN, dataLaporanLive), false)
  assert.equal(periodeDiBaseline({ mulai: "2026-12-04", selesai: "2026-12-08" }, dataLaporanLive), false)

  const depan = buatDraf(DEPAN, live(), SEKARANG)
  assert.deepEqual(
    depan.progres.map((p) => [p.proyek, p.pembilang, p.penyebut]),
    [
      ["Portal Atlas", 0, 0],
      ["Kasir Lentera", 0, 0],
      ["Gudang Senja", 0, 0],
      ["Dasbor Bentala", 0, 0],
    ],
  )
  const retrospective = depan.sumber.find((s) => s.id === "retrospective")!
  assert.equal(retrospective.state, "kosong")
  assert.match(retrospective.cakupan, /7 – 11 Des 2026/)
  assert.equal(depan.sumber.find((s) => s.id === "jira")?.state, dataLaporanLive.sumber.find((s) => s.id === "jira")?.state)

  const peringatan = periksaFinalisasi(depan).peringatan.map((p) => p.pesan)
  assert.ok(peringatan.some((p) => p.startsWith("Retrospective: belum ada data")))
  for (const nama of ["Portal Atlas", "Kasir Lentera", "Gudang Senja", "Dasbor Bentala"]) {
    assert.ok(peringatan.some((p) => p.startsWith(`${nama}: baseline belum tersedia`)), nama)
  }
  assert.deepEqual(totalProgres(depan.progres).persen, null)
})

test("ubahPeriode menghitung ulang angka dan sumber menurut periode baru dan menjaga narasi", () => {
  const draf = buatDraf(PEKAN_INI, live(), SEKARANG)
  draf.progres[0]!.narasi = "Narasi Atlas."
  const angkaAwal = draf.progres.map((p) => [p.pembilang, p.penyebut])

  const pindah = ubahPeriode(draf, DEPAN, live())
  assert.ok(pindah.progres.every((p) => p.pembilang === 0 && p.penyebut === 0))
  assert.equal(pindah.progres[0]!.narasi, "Narasi Atlas.")
  assert.equal(pindah.sumber.find((s) => s.id === "retrospective")?.state, "kosong")

  const kembali = ubahPeriode(pindah, PEKAN_INI, live())
  assert.deepEqual(kembali.progres.map((p) => [p.pembilang, p.penyebut]), angkaAwal)
  assert.equal(kembali.progres[0]!.narasi, "Narasi Atlas.")
  assert.deepEqual(kembali.sumber, draf.sumber)
  assert.equal(draf.progres[0]!.pembilang, 7)
})

test("paginasiTeks menghormati batas baris: teks berisi banyak baris tidak melebihi kapasitas baris dan tidak ada karakter hilang", () => {
  const kasus = [
    "- butir singkat\n".repeat(40),
    "x\n".repeat(120),
    "\n\n\n".repeat(30),
    `${"a".repeat(170)}\n${"b".repeat(90)}\n`.repeat(6),
    "paragraf satu\n\nparagraf dua yang agak lebih panjang dari satu baris biasa\n".repeat(9),
  ]
  for (const teks of kasus) {
    for (const maksBaris of [1, 2, 5, 10]) {
      for (const kapasitas of [50, 600]) {
        const halaman = paginasiTeks(teks, kapasitas, maksBaris)
        assert.equal(halaman.join(""), teks, `${maksBaris}/${kapasitas}`)
        for (const h of halaman) {
          assert.ok(h.length > 0)
          assert.ok(Array.from(h).length <= kapasitas)
          assert.ok(hitungBaris(h) <= maksBaris, `${maksBaris}/${kapasitas}: ${hitungBaris(h)} baris`)
        }
      }
    }
  }
  assert.throws(() => paginasiTeks("a", 10, 0), RangeError)
  assert.equal(hitungBaris("a\nb\n"), 2)
  assert.equal(hitungBaris("a\n\n"), 2)
  assert.equal(hitungBaris("abc"), 1)
})

test("kriteria 4: ringkasan berisi banyak baris dibagi per kapasitas baris slide, bukan hanya per karakter", () => {
  const draf = drafSiap()
  draf.ringkasanEksekutif = Array.from({ length: 40 }, (_, i) => `- butir ${i + 1}`).join("\n")
  assert.ok(Array.from(draf.ringkasanEksekutif).length < KAPASITAS_SLIDE.karakter)
  const snapshot = finalkan(draf, SEKARANG)
  const teksSlide = bangunSlide(snapshot).filter((s) => s.bagian === "ringkasan")
  assert.ok(teksSlide.length >= 4)
  assert.equal(
    teksSlide.map((s) => (s.isi.jenis === "teks" ? s.isi.teks : "")).join(""),
    snapshot.ringkasanEksekutif,
  )
  for (const s of teksSlide) {
    assert.ok(s.isi.jenis === "teks" && hitungBaris(s.isi.teks) <= KAPASITAS_SLIDE.baris)
  }
})

test("kriteria 4: dampak dan narasi proyek berisi banyak baris dipecah ke beberapa slide dengan seluruh teks utuh", () => {
  const draf = drafSiap()
  const dampak = Array.from({ length: 50 }, (_, i) => `- langkah ${i + 1}`).join("\n")
  const narasi = Array.from({ length: 45 }, (_, i) => `- catatan ${i + 1}`).join("\n")
  draf.blocker[0]!.dampak = dampak
  draf.progres[0]!.narasi = narasi
  const snapshot = finalkan(draf, SEKARANG)
  const slide = bangunSlide(snapshot)

  const blocker = slide.flatMap((s) => (s.isi.jenis === "blocker" ? s.isi.baris : []))
  const potongan = blocker.filter((b) => b.id === draf.blocker[0]!.id)
  assert.ok(potongan.length > 1)
  assert.equal(potongan.map((b) => b.dampak).join(""), dampak)
  assert.deepEqual(potongan.map((b) => b.lanjutan), potongan.map((_, i) => i > 0))
  assert.deepEqual(
    [...new Set(blocker.map((b) => b.id))],
    snapshot.publikasi.blocker.filter((id) => blocker.some((b) => b.id === id)),
  )
  for (const s of slide.filter((x) => x.isi.jenis === "blocker")) {
    const beban = s.isi.jenis === "blocker" ? s.isi.baris.reduce((n, b) => n + 2 + hitungBaris(b.dampak), 0) : 0
    assert.ok(beban <= KAPASITAS_SLIDE.baris, `slide ${s.nomor}: ${beban} baris`)
  }

  const progres = slide.flatMap((s) => (s.isi.jenis === "progres" ? s.isi.baris : []))
  const atlas = progres.filter((b) => b.proyek === "Portal Atlas")
  assert.ok(atlas.length > 1)
  assert.equal(atlas.map((b) => b.narasi).join(""), narasi)
  assert.equal(progres.filter((b) => !b.lanjutan).length, snapshot.progres.length)
  for (const s of slide.filter((x) => x.isi.jenis === "progres")) {
    const beban = s.isi.jenis === "progres" ? s.isi.baris.reduce((n, b) => n + 1 + hitungBaris(b.narasi), 0) : 0
    assert.ok(beban <= KAPASITAS_SLIDE.baris, `slide ${s.nomor}: ${beban} baris`)
  }

  const sheet = bangunWorkbook(snapshot, "holding").find((x) => x.nama === "Blocker dan keputusan")!
  const dampakSheet = sheet.baris.find((r) => formatSel(r[1]!) === draf.blocker[0]!.key)!
  assert.equal(formatSel(dampakSheet[5]!), dampak)
})

test("buangDraf: laporan tanpa revisi final dihapus, draf koreksi dibuang dan revisi final tetap utuh", () => {
  assert.equal(buangDraf(ambil(laporanAwal, "lap-2026-12-04")), null)

  const awal = ambil(laporanAwal, "lap-2026-11-27")
  const dikoreksi = mulaiKoreksi(awal, SEKARANG)
  const batal = buangDraf(dikoreksi)
  assert.ok(batal)
  assert.equal(batal.draf, null)
  assert.deepEqual(batal.revisi, awal.revisi)
  assert.deepEqual(ringkasLaporan(batal), ringkasLaporan(awal))
  assert.doesNotThrow(() => mulaiKoreksi(batal, SEKARANG))

  assert.throws(() => buangDraf(awal), /tidak punya draf/)
})

test("fixture: komitmen minggu depan tiap revisi jatuh Senin sampai Jumat pekan setelah periodenya", () => {
  for (const laporan of laporanAwal) {
    for (const snapshot of laporan.revisi) {
      const { mulai, selesai } = pekanBerikut(snapshot.periode)
      for (const k of snapshot.komitmen) {
        assert.ok(k.tenggat >= mulai && k.tenggat <= selesai, `${snapshot.id} r${snapshot.revisi} ${k.key} ${k.tenggat}`)
      }
    }
  }
})
