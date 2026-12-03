import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import { test } from "node:test"
import { HARI_INI, SEKARANG } from "../fixtures/clock.ts"
import {
  agendaTerdekat,
  pengecualianRapat,
  rangkaianRapat,
  rujukanRapat,
} from "../fixtures/meetings.ts"
import {
  akhiranAksesibel,
  awalanAksesibel,
  batalkanKejadian,
  bisaDibatalkan,
  cariKejadian,
  geserMinggu,
  idKejadian,
  keadaanKalender,
  kejadianPertamaSegmen,
  segmenSeri,
  labelPola,
  labelRentangJam,
  awalBerlakuPerubahan,
  menitWib,
  mingguDariParameter,
  namaHari,
  nilaiFormSeri,
  perluas,
  pengingatJendela,
  pengingatMendatang,
  pengecualianBerlaku,
  pertemuanBerikutnya,
  pindahKeLampau,
  pisahPengecualian,
  pulihkanKejadian,
  rentangJamGrid,
  simpanSeri,
  statusSeri,
  susunLajur,
  tanggalDalamBatas,
  tanggalPola,
  terapkanSeri,
  ubahKejadian,
  validasiFormKejadian,
  validasiFormSeri,
  type MeetingSeries,
  type NilaiFormSeri,
  type PengecualianPertemuan,
  type PolaRutin,
} from "./kalender.ts"

const seri = (id: string): MeetingSeries => {
  const ditemukan = rangkaianRapat.find((item) => item.id === id)
  assert.ok(ditemukan, id)
  return ditemukan
}

const seriPola = (pola: PolaRutin, mulai = "2026-01-01") => ({ pola, mulai })

test("nama hari diturunkan dari Intl id-ID, Senin sampai Minggu", () => {
  assert.deepEqual(namaHari, [
    "Senin",
    "Selasa",
    "Rabu",
    "Kamis",
    "Jumat",
    "Sabtu",
    "Minggu",
  ])
})

test("mingguan: Jumat pada rentang yang melintasi batas bulan dan tahun", () => {
  const pola = seriPola({ tipe: "mingguan", hari: 5 })
  assert.deepEqual(tanggalPola(pola, "2026-12-01", "2027-01-15"), [
    "2026-12-04",
    "2026-12-11",
    "2026-12-18",
    "2026-12-25",
    "2027-01-01",
    "2027-01-08",
    "2027-01-15",
  ])
  assert.deepEqual(tanggalPola(pola, "2026-12-05", "2026-12-10"), [])
})

test("pola tidak menghasilkan tanggal sebelum mulai berlaku", () => {
  const pola = seriPola({ tipe: "mingguan", hari: 1 }, "2026-12-02")
  assert.deepEqual(tanggalPola(pola, "2026-11-01", "2026-12-14"), [
    "2026-12-07",
    "2026-12-14",
  ])
})

test("siklus sprint: tiap 14 hari dari tanggal mulai, melewati pergantian tahun", () => {
  const pola = seriPola({ tipe: "siklus", hariSiklus: 14 }, "2026-11-04")
  assert.deepEqual(tanggalPola(pola, "2026-11-01", "2027-01-31"), [
    "2026-11-04",
    "2026-11-18",
    "2026-12-02",
    "2026-12-16",
    "2026-12-30",
    "2027-01-13",
    "2027-01-27",
  ])
  assert.deepEqual(tanggalPola(pola, "2026-12-03", "2026-12-16"), ["2026-12-16"])
  assert.deepEqual(tanggalPola(pola, "2026-12-03", "2026-12-15"), [])
})

test("bulanan tanggal tetap: batas bulan, tahun, dan Februari kabisat", () => {
  const akhirBulan = seriPola({ tipe: "bulanan-tanggal", tanggal: 28 })
  assert.deepEqual(tanggalPola(akhirBulan, "2026-11-01", "2027-02-28"), [
    "2026-11-28",
    "2026-12-28",
    "2027-01-28",
    "2027-02-28",
  ])
  const awalBulan = seriPola({ tipe: "bulanan-tanggal", tanggal: 1 })
  assert.deepEqual(tanggalPola(awalBulan, "2026-12-31", "2027-01-01"), ["2027-01-01"])
  assert.deepEqual(tanggalPola(awalBulan, "2026-12-02", "2026-12-31"), [])
  const tanggal31 = seriPola({ tipe: "bulanan-tanggal", tanggal: 31 })
  assert.deepEqual(tanggalPola(tanggal31, "2028-01-01", "2028-05-31"), [
    "2028-01-31",
    "2028-03-31",
    "2028-05-31",
  ])
})

test("bulanan urutan hari: pertama, kedua, dan terakhir pada batas bulan dan tahun", () => {
  const jumatPertama = seriPola({ tipe: "bulanan-urutan", urutan: 1, hari: 5 })
  assert.deepEqual(tanggalPola(jumatPertama, "2026-11-01", "2027-02-28"), [
    "2026-11-06",
    "2026-12-04",
    "2027-01-01",
    "2027-02-05",
  ])
  const seninKedua = seriPola({ tipe: "bulanan-urutan", urutan: 2, hari: 1 })
  assert.deepEqual(tanggalPola(seninKedua, "2026-12-01", "2027-01-31"), [
    "2026-12-14",
    "2027-01-11",
  ])
  const kamisTerakhir = seriPola({ tipe: "bulanan-urutan", urutan: -1, hari: 4 })
  assert.deepEqual(tanggalPola(kamisTerakhir, "2026-11-01", "2027-02-28"), [
    "2026-11-26",
    "2026-12-31",
    "2027-01-28",
    "2027-02-25",
  ])
  const selasaTerakhir = seriPola({ tipe: "bulanan-urutan", urutan: -1, hari: 2 })
  assert.deepEqual(tanggalPola(selasaTerakhir, "2028-02-01", "2028-03-31"), [
    "2028-02-29",
    "2028-03-28",
  ])
  const hariTerakhirBulan = seriPola({ tipe: "bulanan-urutan", urutan: -1, hari: 7 })
  assert.deepEqual(tanggalPola(hariTerakhirBulan, "2026-10-01", "2026-10-31"), ["2026-10-25"])
})

test("jam mulai fixture konsisten dengan agendaTerdekat m1 sampai m5", () => {
  for (const agenda of agendaTerdekat) {
    const hari = agenda.mulai.slice(0, 10)
    const wib = new Date(agenda.mulai)
    const kunci = new Date(wib.getTime() + 7 * 3_600_000).toISOString().slice(0, 10)
    const kejadian = perluas(rangkaianRapat, pengecualianRapat, kunci, kunci)
    const cocok = kejadian.find((item) => item.mulai.getTime() === wib.getTime())
    assert.ok(cocok, `${agenda.id} ${hari}`)
    assert.equal(cocok.judul, agenda.judul)
    assert.equal(cocok.durasiMenit, agenda.durasiMenit)
    assert.equal(cocok.lokasi, agenda.lokasi)
  }
  const tujuhHari = perluas(rangkaianRapat, pengecualianRapat, HARI_INI, "2026-12-08")
  assert.deepEqual(
    tujuhHari.map((item) => item.mulai.toISOString()),
    agendaTerdekat.map((agenda) => new Date(agenda.mulai).toISOString()),
  )
})

test("memindahkan Weekly Holding minggu ini lebih awal membuat pengecualian dan tidak menggeser minggu berikutnya", () => {
  const holding = seri("s-weekly-holding")
  const sebelum = perluas([holding], [], "2026-11-30", "2026-12-20")
  assert.deepEqual(
    sebelum.map((item) => item.tanggal),
    ["2026-12-04", "2026-12-11", "2026-12-18"],
  )
  assert.ok(sebelum.every((item) => item.jam === "14:00"))

  const pengecualian = ubahKejadian(holding, [], "2026-12-04", {
    tanggal: "2026-12-04",
    jam: "11:30",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: holding.tautan,
  })
  assert.equal(pengecualian.length, 1)
  assert.equal(pengecualian[0]?.jenis, "ubah")

  const sesudah = perluas([holding], pengecualian, "2026-11-30", "2026-12-20")
  assert.deepEqual(
    sesudah.map((item) => `${item.tanggal} ${item.jam} ${item.status}`),
    [
      "2026-12-04 11:30 diubah",
      "2026-12-11 14:00 terjadwal",
      "2026-12-18 14:00 terjadwal",
    ],
  )
  assert.equal(sesudah[0]?.id, "s-weekly-holding@2026-12-04")
  assert.equal(sesudah[0]?.tanggalAsli, "2026-12-04")
  assert.equal(sesudah[0]?.mulai.toISOString(), "2026-12-04T04:30:00.000Z")
})

test("memindahkan satu pertemuan ke minggu lain memindahkan hanya pertemuan itu", () => {
  const holding = seri("s-weekly-holding")
  const pengecualian = ubahKejadian(holding, [], "2026-12-04", {
    tanggal: "2026-12-08",
    jam: "09:00",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: holding.tautan,
  })
  const mingguIni = perluas([holding], pengecualian, "2026-11-30", "2026-12-06")
  const mingguDepan = perluas([holding], pengecualian, "2026-12-07", "2026-12-13")
  assert.deepEqual(mingguIni, [])
  assert.deepEqual(
    mingguDepan.map((item) => `${item.tanggal} ${item.jam} ${item.tanggalAsli}`),
    ["2026-12-08 09:00 2026-12-04", "2026-12-11 14:00 2026-12-11"],
  )
})

test("ubah tanpa selisih dari rangkaian tidak meninggalkan pengecualian", () => {
  const holding = seri("s-weekly-holding")
  const pengecualian = ubahKejadian(holding, [], "2026-12-04", {
    tanggal: "2026-12-04",
    jam: "14:00",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: holding.tautan,
  })
  assert.deepEqual(pengecualian, [])
})

test("membatalkan satu pertemuan hanya menghapus pertemuan itu", () => {
  const holding = seri("s-weekly-holding")
  const target = perluas([holding], [], "2026-12-11", "2026-12-11")[0]
  assert.ok(target)
  const pengecualian = batalkanKejadian([], target)
  assert.deepEqual(pengecualian, [
    { serieId: "s-weekly-holding", tanggalAsli: "2026-12-11", jenis: "batal" },
  ])
  const hasil = perluas([holding], pengecualian, "2026-12-01", "2026-12-31")
  assert.deepEqual(
    hasil.map((item) => item.tanggal),
    ["2026-12-04", "2026-12-18", "2026-12-25"],
  )
  const denganBatal = perluas([holding], pengecualian, "2026-12-01", "2026-12-31", {
    sertakanBatal: true,
  })
  assert.deepEqual(
    denganBatal.filter((item) => item.status === "batal").map((item) => item.tanggal),
    ["2026-12-11"],
  )
  assert.deepEqual(pulihkanKejadian(pengecualian, holding.id, "2026-12-11"), [])
})

test("mengedit rangkaian mengubah semua pertemuan mendatang yang tidak dikecualikan", () => {
  const holding = seri("s-weekly-holding")
  let pengecualian: readonly PengecualianPertemuan[] = batalkanKejadian([], {
    serieId: holding.id,
    tanggalAsli: "2026-12-11",
  })
  pengecualian = ubahKejadian(holding, pengecualian, "2026-12-18", {
    tanggal: "2026-12-18",
    jam: "09:00",
    durasiMenit: 30,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
  })

  const nilai = validasiFormSeri({ ...nilaiFormSeri(holding), jam: "15:30", durasi: "60" })
  assert.ok(nilai.hasil, JSON.stringify(nilai.galat))
  const rangkaian = simpanSeri(
    rangkaianRapat,
    terapkanSeri(holding, nilai.hasil, SEKARANG, pengecualian),
  )

  const hasil = perluas(rangkaian, pengecualian, "2026-12-01", "2027-01-08").filter(
    (item) => item.serieId === holding.id,
  )
  assert.deepEqual(
    hasil.map((item) => `${item.tanggal} ${item.jam} ${item.durasiMenit} ${item.status}`),
    [
      "2026-12-04 15:30 60 terjadwal",
      "2026-12-18 09:00 30 diubah",
      "2026-12-25 15:30 60 terjadwal",
      "2027-01-01 15:30 60 terjadwal",
      "2027-01-08 15:30 60 terjadwal",
    ],
  )
})

const sunting = (
  id: string,
  ubah: Partial<NilaiFormSeri>,
  pengecualian: readonly PengecualianPertemuan[] = pengecualianRapat,
  sekarang = SEKARANG,
  dasar: MeetingSeries = seri(id),
) => {
  const form = validasiFormSeri({ ...nilaiFormSeri(dasar), ...ubah })
  assert.ok(form.hasil, JSON.stringify(form.galat))
  const baru = terapkanSeri(dasar, form.hasil, sekarang, pengecualian)
  return { baru, ...pisahPengecualian(baru, pengecualian) }
}

test("mengedit rangkaian tidak mengubah pertemuan yang sudah berlangsung dan rujukannya tetap terjangkau", () => {
  const { baru, sisa } = sunting("s-weekly-holding", { jam: "15:30", durasi: "60" })
  const lalu = perluas([baru], sisa, "2026-10-01", "2026-12-01")
  assert.equal(lalu.length, 8)
  assert.ok(lalu.every((item) => item.jam === "14:00" && item.durasiMenit === 45))
  const dua7 = lalu.find((item) => item.tanggal === "2026-11-27")
  assert.ok(dua7)
  assert.equal(dua7.id, "s-weekly-holding@2026-11-27")
  assert.equal(dua7.versi.jam, "14:00")
  assert.equal(rujukanRapat[dua7.id]?.mom?.id, "d02")
  assert.deepEqual(rujukanRapat[dua7.id]?.actionIds, ["a14"])
  assert.equal(cariKejadian([baru], sisa, dua7.id)?.jam, "14:00")

  const depan = perluas([baru], sisa, "2026-12-02", "2026-12-20")
  assert.deepEqual(
    depan.map((item) => `${item.tanggal} ${item.jam} ${item.durasiMenit}`),
    ["2026-12-04 15:30 60", "2026-12-11 15:30 60", "2026-12-18 15:30 60"],
  )
  assert.equal(baru.dikonfirmasiPada, SEKARANG.toISOString())
})

test("mengganti hari rangkaian menjaga pertemuan lalu dan pembatalan lamanya, pertemuan mendatang mengikuti pola baru", () => {
  const { baru, sisa, terbuang } = sunting("s-weekly-holding", { hariMingguan: "4" })
  assert.deepEqual(terbuang, [])
  assert.deepEqual(sisa, [...pengecualianRapat])
  const hasil = perluas([baru], sisa, "2026-11-16", "2026-12-12", { sertakanBatal: true })
  assert.deepEqual(
    hasil.map((item) => `${item.tanggal} ${item.status}`),
    [
      "2026-11-20 batal",
      "2026-11-27 terjadwal",
      "2026-12-03 terjadwal",
      "2026-12-10 terjadwal",
    ],
  )
  assert.equal(baru.riwayat?.length, 1)
  assert.equal(baru.riwayat?.[0]?.sampaiSebelum, "2026-12-02")
})

test("pengecualian mendatang yang tidak cocok lagi dengan pola baru dilaporkan sebagai terbuang", () => {
  const holding = seri("s-weekly-holding")
  const pengecualian = batalkanKejadian(pengecualianRapat, {
    serieId: holding.id,
    tanggalAsli: "2026-12-11",
  })
  const { baru, sisa, terbuang } = sunting("s-weekly-holding", { hariMingguan: "4" }, pengecualian)
  assert.deepEqual(terbuang, [
    { serieId: holding.id, tanggalAsli: "2026-12-11", jenis: "batal" },
  ])
  assert.equal(sisa.length, pengecualian.length - 1)
  assert.equal(pengecualianBerlaku(baru, sisa).length, sisa.filter((item) => item.serieId === holding.id).length)
  const lain = pengecualian.find((item) => item.serieId === "s-briefing-senin")
  assert.ok(lain && sisa.includes(lain))
})

test("berlaku mulai di masa depan: pertemuan sebelum tanggal itu tetap memakai pola lama tanpa celah", () => {
  const { baru, sisa } = sunting("s-retrospective-jumat", {
    mulai: "2026-12-07",
    hariMingguan: "3",
  })
  const hasil = perluas([baru], sisa, "2026-11-20", "2026-12-20")
  assert.deepEqual(
    hasil.map((item) => `${item.tanggal} ${item.id}`),
    [
      "2026-11-20 s-retrospective-jumat@2026-11-20",
      "2026-11-27 s-retrospective-jumat@2026-11-27",
      "2026-12-04 s-retrospective-jumat@2026-12-04",
      "2026-12-09 s-retrospective-jumat@2026-12-09",
      "2026-12-16 s-retrospective-jumat@2026-12-16",
    ],
  )
  assert.equal(rujukanRapat[hasil[1]!.id]?.mom?.id, "d04")
  assert.equal(baru.riwayat?.[0]?.sampaiSebelum, "2026-12-07")
})

test("mengedit dua kali tidak menumpuk versi dan versi yang dimulai lebih lambat dibuang", () => {
  const satu = sunting("s-retrospective-jumat", { mulai: "2026-12-07", hariMingguan: "3" }).baru
  const dua = sunting(
    "s-retrospective-jumat",
    { hariMingguan: "4", mulai: "2026-12-02" },
    pengecualianRapat,
    SEKARANG,
    satu,
  ).baru
  assert.equal(dua.riwayat?.length, 1)
  assert.equal(dua.riwayat?.[0]?.sampaiSebelum, "2026-12-02")
  assert.equal(dua.riwayat?.[0]?.pola.tipe === "mingguan" && dua.riwayat[0].pola.hari, 5)
  assert.deepEqual(
    perluas([dua], pengecualianRapat, "2026-11-20", "2026-12-12").map((item) => item.tanggal),
    ["2026-11-20", "2026-11-27", "2026-12-03", "2026-12-10"],
  )
  const tiga = sunting("s-retrospective-jumat", { jam: "11:00" }, pengecualianRapat, SEKARANG, dua).baru
  assert.equal(tiga.riwayat?.length, 1)
})

test("pertemuan yang sudah dimulai hari ini tidak ikut berubah saat rangkaian diedit", () => {
  const review = seri("s-sprint-review-atlas")
  assert.equal(awalBerlakuPerubahan(review, [], SEKARANG), "2026-12-02")
  const sesudahMulai = new Date("2026-12-02T07:30:00Z")
  assert.equal(awalBerlakuPerubahan(review, [], sesudahMulai), "2026-12-03")
  const { baru, sisa } = sunting("s-sprint-review-atlas", { jam: "16:00" }, [], sesudahMulai)
  assert.deepEqual(
    perluas([baru], sisa, "2026-12-02", "2026-12-16").map((item) => `${item.tanggal} ${item.jam}`),
    ["2026-12-02 14:00", "2026-12-16 16:00"],
  )
  const sebelumMulai = sunting("s-sprint-review-atlas", { jam: "16:00" }, [], SEKARANG)
  assert.equal(perluas([sebelumMulai.baru], [], "2026-12-02", "2026-12-02")[0]?.jam, "16:00")
})

test("template yang belum pernah dikonfirmasi tidak membuat riwayat", () => {
  const { baru } = sunting("s-sprint-planning-bentala", { jam: "11:00" })
  assert.equal(baru.riwayat, undefined)
  assert.equal(baru.dikonfirmasiPada, SEKARANG.toISOString())
})

test("mengubah satu pertemuan lama dibandingkan dengan versi rangkaian saat itu", () => {
  const { baru } = sunting("s-weekly-holding", { jam: "15:30" })
  const sama = ubahKejadian(baru, [], "2026-11-27", {
    tanggal: "2026-11-27",
    jam: "14:00",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: baru.tautan,
  })
  assert.deepEqual(sama, [])
})

test("pertemuan berikutnya melewati yang dibatalkan dan memakai tanggal serta jam yang dipindah", () => {
  const holding = seri("s-weekly-holding")
  const dibatalkan = batalkanKejadian([], {
    serieId: holding.id,
    tanggalAsli: "2026-12-04",
  })
  const pengecualian = ubahKejadian(holding, dibatalkan, "2026-12-11", {
    tanggal: "2026-12-12",
    jam: "09:00",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: holding.tautan,
  })
  assert.deepEqual(
    pertemuanBerikutnya(holding, pengecualian, "2026-12-02", 3).map(
      (item) => `${item.tanggal} ${item.jam}`,
    ),
    ["2026-12-12 09:00", "2026-12-18 14:00", "2026-12-25 14:00"],
  )
  assert.equal(pertemuanBerikutnya(holding, [], "2026-12-02", 1)[0]?.tanggal, "2026-12-04")
})

test("pengecualian yatim setelah pola berubah diabaikan", () => {
  const holding = seri("s-weekly-holding")
  const pengecualian = batalkanKejadian([], {
    serieId: holding.id,
    tanggalAsli: "2026-12-04",
  })
  const kamis: MeetingSeries = { ...holding, pola: { tipe: "mingguan", hari: 4 } }
  assert.deepEqual(pengecualianBerlaku(kamis, pengecualian), [])
  assert.deepEqual(
    perluas([kamis], pengecualian, "2026-12-01", "2026-12-07").map((item) => item.tanggal),
    ["2026-12-03"],
  )
})

test("rangkaian yang tidak aktif tidak menghasilkan pertemuan dan keadaan kalender kosong", () => {
  assert.equal(keadaanKalender(rangkaianRapat), "terisi")
  const nonaktif = rangkaianRapat.map((item) => ({ ...item, aktif: false }))
  assert.equal(keadaanKalender(nonaktif), "kosong")
  assert.equal(keadaanKalender([]), "kosong")
  assert.deepEqual(perluas(nonaktif, pengecualianRapat, "2026-11-01", "2026-12-31"), [])
})

test("template belum aktif sampai jadwalnya dikonfirmasi", () => {
  const bentala = seri("s-sprint-planning-bentala")
  assert.equal(statusSeri(bentala), "belum-dikonfirmasi")
  assert.equal(bentala.dikonfirmasiPada, null)
  assert.deepEqual(
    perluas(rangkaianRapat, [], "2026-12-14", "2026-12-14").filter((k) => k.serieId === bentala.id),
    [],
  )

  const form = validasiFormSeri({ ...nilaiFormSeri(bentala), jam: "11:00" })
  assert.ok(form.hasil)
  const dikonfirmasi = terapkanSeri(bentala, form.hasil, SEKARANG, [])
  assert.equal(statusSeri(dikonfirmasi), "aktif")
  assert.equal(dikonfirmasi.dikonfirmasiPada, SEKARANG.toISOString())
  const hasil = perluas([dikonfirmasi], [], "2026-12-14", "2026-12-14")
  assert.equal(hasil[0]?.jam, "11:00")

  const nonaktif = { ...dikonfirmasi, aktif: false }
  assert.equal(statusSeri(nonaktif), "nonaktif")
})

test("kejadian pertama dan pratinjau pertemuan berikutnya", () => {
  assert.equal(kejadianPertamaSegmen(segmenSeri(seri("s-weekly-holding"))[0]!), "2026-10-02")
  assert.equal(kejadianPertamaSegmen(segmenSeri(seri("s-monthly-holding"))[0]!), "2026-10-29")
  assert.equal(kejadianPertamaSegmen(segmenSeri(seri("s-sprint-review-atlas"))[0]!), "2026-11-04")
  assert.deepEqual(
    pertemuanBerikutnya(seri("s-monthly-holding"), [], "2026-12-02", 3).map(
      (item) => item.tanggal,
    ),
    ["2026-12-31", "2027-01-28", "2027-02-25"],
  )
})

test("cariKejadian menemukan pertemuan lewat id dan menolak yang dibatalkan atau tidak ada", () => {
  const id = idKejadian("s-weekly-holding", "2026-12-04")
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, id)?.jam, "14:00")
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, "s-weekly-holding@2026-12-05"), null)
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, "s-weekly-holding@2026-11-20"), null)
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, "tidak-ada@2026-12-04"), null)
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, "m4"), null)
  assert.equal(
    cariKejadian(rangkaianRapat, pengecualianRapat, "s-briefing-senin@2026-11-30")?.status,
    "diubah",
  )
})

test("pengecualian fixture: Briefing 30 Nov dipindah ke 10.00, Weekly Holding 20 Nov dibatalkan", () => {
  const minggu = perluas(rangkaianRapat, pengecualianRapat, "2026-11-30", "2026-12-06")
  const briefing = minggu.find((item) => item.serieId === "s-briefing-senin")
  assert.equal(briefing?.jam, "10:00")
  assert.equal(briefing?.status, "diubah")
  const dua = perluas(rangkaianRapat, pengecualianRapat, "2026-11-16", "2026-11-22")
  assert.ok(!dua.some((item) => item.serieId === "s-weekly-holding"))
  assert.ok(dua.some((item) => item.serieId === "s-sprint-review-atlas"))
})

test("pengingat dihitung dari pertemuan dan jam tetap, urut menurut waktu", () => {
  const agenda = perluas(rangkaianRapat, pengecualianRapat, HARI_INI, "2026-12-08")
  const daftar = pengingatMendatang(agenda, SEKARANG)
  assert.equal(daftar.length, 5)
  assert.deepEqual(
    daftar.map((item) => item.waktu.toISOString()),
    [...daftar.map((item) => item.waktu.toISOString())].sort(),
  )
  const pertama = daftar[0]
  assert.equal(pertama?.kejadian.serieId, "s-sprint-review-atlas")
  assert.equal(pertama?.waktu.toISOString(), "2026-12-02T06:45:00.000Z")
  assert.equal(pertama?.fase, "menunggu")
  const holding = daftar.find((item) => item.kejadian.serieId === "s-weekly-holding")
  assert.equal(holding?.waktu.toISOString(), "2026-12-04T06:30:00.000Z")
  assert.equal(holding?.menit, 30)
})

test("pengingat: yang waktunya sudah lewat tetap tampil sampai mulai, yang sudah mulai atau tanpa pengingat tidak", () => {
  const sejam = new Date("2026-12-02T06:50:00Z")
  const agenda = perluas(rangkaianRapat, pengecualianRapat, HARI_INI, HARI_INI)
  const daftar = pengingatMendatang(agenda, sejam)
  assert.equal(daftar[0]?.fase, "waktu-lewat")
  assert.deepEqual(pengingatMendatang(agenda, new Date("2026-12-02T07:00:00Z")), [])
  const tanpa = agenda.map((item) => ({ ...item, pengingatMenit: null }))
  assert.deepEqual(pengingatMendatang(tanpa, SEKARANG), [])
})

test("jendela pengingat memakai waktu bunyi, bukan tanggal mulai rapat", () => {
  const harian = rangkaianRapat.filter((item) => item.id !== "s-monthly-holding")
  const tanggal9 = (tanggal: number, pengingatMenit: number | null): MeetingSeries => ({
    ...seri("s-monthly-holding"),
    pola: { tipe: "bulanan-tanggal", tanggal },
    mulai: "2026-10-01",
    jam: "13:00",
    pengingatMenit,
  })
  const hariKe8 = pengingatJendela([...harian, tanggal9(9, 1440)], pengecualianRapat, SEKARANG, 7)
  const holding = hariKe8.find((item) => item.kejadian.serieId === "s-monthly-holding")
  assert.equal(holding?.kejadian.tanggal, "2026-12-09")
  assert.equal(holding?.waktu.toISOString(), "2026-12-08T06:00:00.000Z")
  assert.equal(holding?.fase, "menunggu")

  const hariKe9 = pengingatJendela([...harian, tanggal9(10, 1440)], pengecualianRapat, SEKARANG, 7)
  assert.equal(hariKe9.some((item) => item.kejadian.serieId === "s-monthly-holding"), false)

  const tanpa = pengingatJendela([...harian, tanggal9(9, null)], pengecualianRapat, SEKARANG, 7)
  assert.equal(tanpa.some((item) => item.kejadian.serieId === "s-monthly-holding"), false)

  const agenda = perluas(rangkaianRapat, pengecualianRapat, HARI_INI, "2026-12-08")
  assert.deepEqual(
    pengingatJendela(rangkaianRapat, pengecualianRapat, SEKARANG, 7).map((item) => item.kejadian.id),
    pengingatMendatang(agenda, SEKARANG).map((item) => item.kejadian.id),
  )
})

test("jendela pengingat menghitung pertemuan yang dipindah ke dalam jendela", () => {
  const pindah = ubahKejadian(seri("s-weekly-holding"), pengecualianRapat, "2026-12-11", {
    tanggal: "2026-12-08",
    jam: "09:00",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: null,
  })
  const daftar = pengingatJendela(rangkaianRapat, pindah, SEKARANG, 7)
  const dipindah = daftar.find((item) => item.kejadian.id === "s-weekly-holding@2026-12-11")
  assert.equal(dipindah?.waktu.toISOString(), "2026-12-08T01:30:00.000Z")
})

test("batas tanggal kalender: minggu di luar rentang diabaikan, navigasi berhenti di batas", () => {
  assert.equal(tanggalDalamBatas("1900-01-01"), true)
  assert.equal(tanggalDalamBatas("2100-12-31"), true)
  assert.equal(tanggalDalamBatas("1899-12-31"), false)
  assert.equal(tanggalDalamBatas("9999-12-31"), false)

  assert.equal(mingguDariParameter("2026-12-02"), "2026-11-30")
  assert.equal(mingguDariParameter("9999-12-20"), null)
  assert.equal(mingguDariParameter("0001-01-01"), null)
  assert.equal(mingguDariParameter("2026-02-30"), null)
  assert.equal(mingguDariParameter("bukan-tanggal"), null)

  assert.equal(geserMinggu("2026-11-30", 1), "2026-12-07")
  assert.equal(geserMinggu("2026-11-30", -1), "2026-11-23")
  assert.equal(geserMinggu("1900-01-01", -1), "1900-01-01")
  assert.equal(geserMinggu("2100-12-27", 1), "2100-12-27")
})

test("cariKejadian menolak tanggal di luar batas kalender tanpa melempar galat", () => {
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, "s-briefing-senin@9999-12-31"), null)
  assert.equal(cariKejadian(rangkaianRapat, pengecualianRapat, "s-briefing-senin@0001-01-01"), null)
})

test("pindah ke masa lalu hanya terdeteksi untuk pertemuan yang belum selesai", () => {
  const holding = perluas(rangkaianRapat, pengecualianRapat, "2026-12-04", "2026-12-04").find(
    (item) => item.serieId === "s-weekly-holding",
  )!
  const ke = (tanggal: string, jam: string, durasiMenit = 45) => ({ tanggal, jam, durasiMenit })
  assert.equal(pindahKeLampau(holding, ke("2026-12-01", "14:00"), SEKARANG), true)
  assert.equal(pindahKeLampau(holding, ke("2026-12-02", "08:00"), SEKARANG), true)
  assert.equal(pindahKeLampau(holding, ke("2026-12-02", "09:00"), SEKARANG), false)
  assert.equal(pindahKeLampau(holding, ke("2026-12-04", "11:00"), SEKARANG), false)
  const lalu = perluas(rangkaianRapat, pengecualianRapat, "2026-11-27", "2026-11-27")[0]!
  assert.equal(pindahKeLampau(lalu, ke("2026-11-26", "10:00"), SEKARANG), false)
})

test("hanya pertemuan yang belum selesai yang bisa dibatalkan", () => {
  const [senin] = perluas(rangkaianRapat, pengecualianRapat, "2026-11-30", "2026-11-30")
  const [rabu] = perluas(rangkaianRapat, pengecualianRapat, "2026-12-02", "2026-12-02")
  assert.ok(senin && rabu)
  assert.equal(bisaDibatalkan(senin, SEKARANG), false)
  assert.equal(bisaDibatalkan(rabu, SEKARANG), true)
})

test("lajur: pertemuan yang tumpang tindih berbagi lebar, yang berurutan tidak", () => {
  const holding = seri("s-weekly-holding")
  const pengecualian = ubahKejadian(holding, [], "2026-12-04", {
    tanggal: "2026-12-04",
    jam: "10:30",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: null,
  })
  const hari = perluas(rangkaianRapat, pengecualian, "2026-12-04", "2026-12-04")
  assert.equal(hari.length, 2)
  const lajur = susunLajur(hari)
  assert.deepEqual(lajur.get("s-retrospective-jumat@2026-12-04"), { lajur: 0, jumlah: 2 })
  assert.deepEqual(lajur.get("s-weekly-holding@2026-12-04"), { lajur: 1, jumlah: 2 })

  const biasa = perluas(rangkaianRapat, pengecualianRapat, "2026-12-04", "2026-12-04")
  const lajurBiasa = susunLajur(biasa)
  for (const item of biasa) assert.deepEqual(lajurBiasa.get(item.id), { lajur: 0, jumlah: 1 })
})

test("rentang jam grid memakai jam kerja dan melebar bila ada pertemuan di luarnya", () => {
  assert.deepEqual(rentangJamGrid([]), { awal: 8, akhir: 18 })
  assert.deepEqual(rentangJamGrid([{ jam: "14:00", durasiMenit: 45 }]), { awal: 8, akhir: 18 })
  assert.deepEqual(
    rentangJamGrid([
      { jam: "07:30", durasiMenit: 30 },
      { jam: "18:30", durasiMenit: 90 },
    ]),
    { awal: 7, akhir: 20 },
  )
})

test("menitWib memberi menit dalam hari menurut WIB, bukan zona runtime", () => {
  assert.equal(menitWib(SEKARANG), 9 * 60 + 32)
  assert.equal(menitWib(new Date("2026-12-01T17:00:00Z")), 0)
  assert.equal(menitWib(new Date("2026-12-02T16:59:00Z")), 23 * 60 + 59)
})

test("teks aksesibel pertemuan memuat hari, tanggal, jam WIB, judul, lokasi, dan penanda perubahan", () => {
  const [kejadian] = perluas(rangkaianRapat, pengecualianRapat, "2026-12-02", "2026-12-02")
  assert.ok(kejadian)
  assert.equal(
    `${awalanAksesibel(kejadian)}${kejadian.judul}${akhiranAksesibel(kejadian)}`,
    "Rabu, 2 Des 2026, 14.00–15.00 WIB, Sprint review Portal Mitra Atlas, Ruang rapat lantai 3",
  )
  assert.equal(labelRentangJam(kejadian), "14.00–15.00 WIB")
  const [diubah] = perluas(rangkaianRapat, pengecualianRapat, "2026-11-30", "2026-11-30")
  assert.ok(diubah)
  assert.equal(
    `${awalanAksesibel(diubah)}${diubah.judul}${akhiranAksesibel(diubah)}`,
    "Senin, 30 Nov 2026, 10.00–10.30 WIB, Briefing Senin, Ruang rapat lantai 3, jadwal diubah dari rangkaian",
  )
})

test("label pola terbaca untuk keempat jenis", () => {
  assert.equal(labelPola(seri("s-weekly-holding")), "Setiap Jumat")
  assert.equal(labelPola(seri("s-sprint-review-atlas")), "Tiap 14 hari sejak 4 Nov 2026")
  assert.equal(labelPola(seri("s-monthly-holding")), "Kamis terakhir tiap bulan")
  assert.equal(
    labelPola(seriPola({ tipe: "bulanan-tanggal", tanggal: 15 })),
    "Tanggal 15 tiap bulan",
  )
})

test("rujukan rapat memakai id dokumen dan action yang ada, termasuk d01 sampai d04", () => {
  const dokumen = new Set<string>()
  for (const rujukan of Object.values(rujukanRapat)) {
    if (rujukan.mom) dokumen.add(rujukan.mom.id)
    for (const bahan of rujukan.bahan) if (bahan.jenis === "dokumen") dokumen.add(bahan.id)
    for (const id of rujukan.actionIds) assert.match(id, /^a(0[1-9]|1\d|2[0-4])$/)
  }
  for (const id of ["d01", "d02", "d03", "d04"]) assert.ok(dokumen.has(id), id)
  for (const id of dokumen) assert.match(id, /^d\d{2}$/)
  for (const kunci of Object.keys(rujukanRapat)) {
    const [serieId, tanggal] = kunci.split("@")
    assert.ok(serieId && tanggal)
    const seriItem = seri(serieId)
    assert.equal(tanggalPola(seriItem, tanggal, tanggal).length, 1, kunci)
  }
})

test("validasi form rangkaian menolak masukan tidak valid dengan pesan per kolom", () => {
  const dasar = nilaiFormSeri(seri("s-weekly-holding"))
  assert.ok(validasiFormSeri(dasar).hasil)

  const hasil = validasiFormSeri({
    ...dasar,
    judul: "  ",
    jam: "",
    durasi: "0",
    mulai: "2026-02-30",
    lokasi: "",
    tautan: "",
  })
  assert.equal(hasil.hasil, null)
  assert.deepEqual(Object.keys(hasil.galat).sort(), ["durasi", "jam", "judul", "lokasi", "mulai"])

  assert.equal(validasiFormSeri({ ...dasar, tautan: "javascript:alert(1)" }).galat.tautan?.includes("alamat web"), true)
  assert.equal(validasiFormSeri({ ...dasar, tautan: "tidak valid" }).hasil, null)
  assert.equal(validasiFormSeri({ ...dasar, lokasi: "", tautan: "https://rapat.example/x" }).hasil?.lokasi, "")
  assert.equal(validasiFormSeri({ ...dasar, jam: "23:30", durasi: "45" }).galat.durasi?.includes("tengah malam"), true)
  assert.equal(validasiFormSeri({ ...dasar, durasi: "481" }).hasil, null)
  assert.equal(validasiFormSeri({ ...dasar, durasi: "45,5" }).hasil, null)
  assert.equal(validasiFormSeri({ ...dasar, pengingat: "7" }).galat.pengingat !== undefined, true)
  assert.equal(validasiFormSeri({ ...dasar, pengingat: "" }).hasil?.pengingatMenit, null)
  assert.equal(validasiFormSeri({ ...dasar, tipePola: "harian" }).galat.tipePola !== undefined, true)
})

test("validasi pola: tanggal bulanan 1 sampai 28, siklus 1 sampai 90, urutan wajib", () => {
  const dasar = nilaiFormSeri(seri("s-weekly-holding"))
  const bulanan = { ...dasar, tipePola: "bulanan-tanggal" }
  assert.deepEqual(validasiFormSeri({ ...bulanan, tanggalBulanan: "28" }).hasil?.pola, {
    tipe: "bulanan-tanggal",
    tanggal: 28,
  })
  assert.equal(validasiFormSeri({ ...bulanan, tanggalBulanan: "29" }).hasil, null)
  assert.equal(validasiFormSeri({ ...bulanan, tanggalBulanan: "0" }).hasil, null)
  const siklus = { ...dasar, tipePola: "siklus" }
  assert.deepEqual(validasiFormSeri({ ...siklus, hariSiklus: "21" }).hasil?.pola, {
    tipe: "siklus",
    hariSiklus: 21,
  })
  assert.equal(validasiFormSeri({ ...siklus, hariSiklus: "91" }).hasil, null)
  const urutan = { ...dasar, tipePola: "bulanan-urutan", hariUrutan: "4" }
  assert.deepEqual(validasiFormSeri({ ...urutan, urutan: "-1" }).hasil?.pola, {
    tipe: "bulanan-urutan",
    urutan: -1,
    hari: 4,
  })
  assert.equal(validasiFormSeri({ ...urutan, urutan: "5" }).galat.urutan !== undefined, true)
})

test("validasi form satu pertemuan", () => {
  assert.deepEqual(
    validasiFormKejadian({
      tanggal: "2026-12-04",
      jam: "11:30",
      durasi: "45",
      lokasi: "Rapat daring",
      tautan: "",
    }).hasil,
    { tanggal: "2026-12-04", jam: "11:30", durasiMenit: 45, lokasi: "Rapat daring", tautan: null },
  )
  const salah = validasiFormKejadian({
    tanggal: "",
    jam: "25:00",
    durasi: "abc",
    lokasi: "",
    tautan: "",
  })
  assert.equal(salah.hasil, null)
  assert.deepEqual(Object.keys(salah.galat).sort(), ["durasi", "jam", "lokasi", "tanggal"])

  const luar = (tanggal: string) =>
    validasiFormKejadian({ tanggal, jam: "11:30", durasi: "45", lokasi: "Rapat daring", tautan: "" })
  assert.equal(luar("9999-12-31").hasil, null)
  assert.equal(luar("9999-12-31").galat.tanggal?.includes("1900 dan 2100"), true)
  assert.equal(luar("1899-12-31").hasil, null)
  assert.ok(luar("2100-12-31").hasil)
})

test("validasi form rangkaian menolak tanggal mulai di luar batas kalender", () => {
  const dasar = nilaiFormSeri(seri("s-weekly-holding"))
  const luar = validasiFormSeri({ ...dasar, mulai: "9999-12-31" })
  assert.equal(luar.hasil, null)
  assert.equal(luar.galat.mulai?.includes("1900 dan 2100"), true)
  assert.equal(validasiFormSeri({ ...dasar, mulai: "1899-12-31" }).hasil, null)
  assert.ok(validasiFormSeri({ ...dasar, mulai: "2100-12-31" }).hasil)
})

const PROBE = `
const kal = await import(${JSON.stringify(new URL("./kalender.ts", import.meta.url).href)})
const fix = await import(${JSON.stringify(new URL("../fixtures/meetings.ts", import.meta.url).href)})
const bulanan = { pola: { tipe: "bulanan-urutan", urutan: -1, hari: 4 }, mulai: "2026-01-01" }
const tanggal = { pola: { tipe: "bulanan-tanggal", tanggal: 28 }, mulai: "2026-01-01" }
const sprint = { pola: { tipe: "siklus", hariSiklus: 14 }, mulai: "2026-11-04" }
const perluas = kal.perluas(fix.rangkaianRapat, fix.pengecualianRapat, "2026-11-16", "2027-01-31")
const holding = fix.rangkaianRapat.find((s) => s.id === "s-weekly-holding")
const form = kal.validasiFormSeri({ ...kal.nilaiFormSeri(holding), jam: "15:30", hariMingguan: "4" }).hasil
const diedit = kal.terapkanSeri(holding, form, new Date("2026-12-02T02:32:00Z"), fix.pengecualianRapat)
console.log(JSON.stringify({
  zona: Intl.DateTimeFormat().resolvedOptions().timeZone,
  bulanan: kal.tanggalPola(bulanan, "2026-11-01", "2027-02-28"),
  tanggal: kal.tanggalPola(tanggal, "2026-11-01", "2027-02-28"),
  sprint: kal.tanggalPola(sprint, "2026-11-01", "2027-01-31"),
  perluas: perluas.map((k) => [k.id, k.mulai.toISOString(), k.selesai.toISOString(), k.status]),
  riwayat: diedit.riwayat,
  diedit: kal.perluas([diedit], fix.pengecualianRapat, "2026-11-16", "2026-12-20", { sertakanBatal: true }).map((k) => [k.id, k.mulai.toISOString(), k.status]),
  nama: perluas.slice(0, 3).map((k) => kal.awalanAksesibel(k) + k.judul + kal.akhiranAksesibel(k)),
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

test("hasil ekspansi identik di TZ=America/Los_Angeles dan TZ=Asia/Tokyo", () => {
  const { zona: zonaLa, ...la } = jalankanDiZona("America/Los_Angeles")
  const { zona: zonaTokyo, ...tokyo } = jalankanDiZona("Asia/Tokyo")
  assert.equal(zonaLa, "America/Los_Angeles")
  assert.equal(zonaTokyo, "Asia/Tokyo")
  assert.deepEqual(la, tokyo)
  assert.deepEqual(la.diedit, [
    ["s-weekly-holding@2026-11-20", "2026-11-20T07:00:00.000Z", "batal"],
    ["s-weekly-holding@2026-11-27", "2026-11-27T07:00:00.000Z", "terjadwal"],
    ["s-weekly-holding@2026-12-03", "2026-12-03T08:30:00.000Z", "terjadwal"],
    ["s-weekly-holding@2026-12-10", "2026-12-10T08:30:00.000Z", "terjadwal"],
    ["s-weekly-holding@2026-12-17", "2026-12-17T08:30:00.000Z", "terjadwal"],
  ])
  assert.deepEqual(la.bulanan, ["2026-11-26", "2026-12-31", "2027-01-28", "2027-02-25"])
  assert.deepEqual(la.tanggal, ["2026-11-28", "2026-12-28", "2027-01-28", "2027-02-28"])
  assert.deepEqual(la.sprint, [
    "2026-11-04",
    "2026-11-18",
    "2026-12-02",
    "2026-12-16",
    "2026-12-30",
    "2027-01-13",
    "2027-01-27",
  ])
})
