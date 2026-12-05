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
  RUJUKAN_KOSONG,
  akhiranAksesibel,
  aturMom,
  awalanAksesibel,
  batalkanKejadian,
  bisaDibatalkan,
  bisaDitautkan,
  buatSeri,
  cariKejadian,
  geserMinggu,
  idKejadian,
  idSeriBaru,
  idSeriDipakai,
  keadaanKalender,
  kejadianPertamaSegmen,
  lepasAction,
  lepasBahan,
  segmenSeri,
  labelPola,
  labelRentangJam,
  awalBerlakuPerubahan,
  menitWib,
  mingguDariParameter,
  namaHari,
  nilaiFormBaru,
  nilaiFormSeri,
  pasangAction,
  pasangBahan,
  perluas,
  perubahanSama,
  pengingatJatuhTempo,
  pengingatJendela,
  pengingatLewatSebelumMulai,
  pengingatMendatang,
  pengingatTercapai,
  pengingatTerlewatBaru,
  pengecualianBerlaku,
  pertemuanBerikutnya,
  pindahKeLampau,
  pisahPengecualian,
  pulihkanKejadian,
  rapatSudahLewat,
  rentangJamGrid,
  seriTakBerubah,
  simpanSeri,
  statusSeri,
  susunLajur,
  tanggalDalamBatas,
  tanggalPola,
  terapkanSeri,
  ubahKejadian,
  validasiFormKejadian,
  validasiFormSeri,
  type BahanRapat,
  type MeetingSeries,
  type NilaiFormSeri,
  type PengecualianPertemuan,
  type PolaRutin,
  type RujukanRapat,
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

test("template yang belum dikonfirmasi dan rangkaian nonaktif tidak pernah dianggap tanpa perubahan", () => {
  const template = seri("s-sprint-planning-bentala")
  assert.equal(statusSeri(template), "belum-dikonfirmasi")
  const { hasil } = validasiFormSeri(nilaiFormSeri(template))
  assert.ok(hasil)
  assert.equal(seriTakBerubah(template, hasil), false)
  const nonaktif = { ...seri("s-weekly-holding"), aktif: false }
  const formNonaktif = validasiFormSeri(nilaiFormSeri(nonaktif)).hasil
  assert.ok(formNonaktif)
  assert.equal(statusSeri(nonaktif), "nonaktif")
  assert.equal(seriTakBerubah(nonaktif, formNonaktif), false)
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
  const sekali = sekaliDasar()
  const [sekaliDiubah] = perluas(
    [sekali],
    ubahKejadian(sekali, [], "2026-12-03", geser("2026-12-03", "13:00")),
    "2026-12-03",
    "2026-12-03",
  )
  assert.ok(sekaliDiubah)
  assert.equal(
    akhiranAksesibel(sekaliDiubah),
    ", Ruang rapat lantai 3, jadwal diubah dari jadwal awal",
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

const sekaliDasar = (ubah: Partial<MeetingSeries> = {}): MeetingSeries => ({
  id: "s-vendor-barcode",
  judul: "Rapat vendor pemindai barcode",
  jenis: "sprint-review",
  pola: { tipe: "sekali" },
  mulai: "2026-12-03",
  jam: "11:00",
  durasiMenit: 60,
  lokasi: "Ruang rapat lantai 3",
  tautan: null,
  pengingatMenit: 15,
  aktif: true,
  dikonfirmasiPada: SEKARANG.toISOString(),
  ...ubah,
})

const geser = (
  tanggal: string,
  jam: string,
  durasiMenit = 60,
  lokasi = "Ruang rapat lantai 3",
) => ({ tanggal, jam, durasiMenit, lokasi, tautan: null })

test("rapat sekali: satu kejadian pada tanggalnya, tidak ada sebelum atau sesudahnya", () => {
  const sekali = sekaliDasar()
  assert.deepEqual(tanggalPola(sekali, "2026-11-01", "2027-12-31"), ["2026-12-03"])
  assert.deepEqual(tanggalPola(sekali, "2026-12-03", "2026-12-03"), ["2026-12-03"])
  assert.deepEqual(tanggalPola(sekali, "2026-12-04", "2027-12-31"), [])
  assert.deepEqual(tanggalPola(sekali, "2026-11-01", "2026-12-02"), [])

  const [kejadian, ...sisa] = perluas([sekali], [], "2026-11-30", "2026-12-06")
  assert.equal(sisa.length, 0)
  assert.equal(kejadian?.id, "s-vendor-barcode@2026-12-03")
  assert.equal(kejadian?.mulai.toISOString(), "2026-12-03T04:00:00.000Z")
  assert.equal(kejadian?.selesai.toISOString(), "2026-12-03T05:00:00.000Z")
  assert.equal(kejadian?.status, "terjadwal")
  assert.equal(kejadian?.jenis, "sprint-review")
  assert.equal(labelPola(sekali), "Sekali saja")
  assert.equal(cariKejadian([sekali], [], "s-vendor-barcode@2026-12-03")?.judul, sekali.judul)
  assert.equal(cariKejadian([sekali], [], "s-vendor-barcode@2026-12-10"), null)
  assert.equal(pertemuanBerikutnya(sekali, [], "2026-12-01", 3).length, 1)
  assert.equal(pertemuanBerikutnya(sekali, [], "2026-12-04", 3).length, 0)
})

test("rapat sekali muncul di jendela pengingat bersama rangkaian lain", () => {
  const semua = [...rangkaianRapat, sekaliDasar()]
  const daftar = pengingatJendela(semua, pengecualianRapat, SEKARANG, 7)
  const sekali = daftar.find((item) => item.kejadian.serieId === "s-vendor-barcode")
  assert.equal(sekali?.waktu.toISOString(), "2026-12-03T03:45:00.000Z")
  assert.equal(daftar.length, 6)
})

test("mengedit rapat sekali memindahkannya tanpa mengganti id, dan menyamakan lagi menghapus pengecualian", () => {
  const sekali = sekaliDasar()
  const pengecualian = ubahKejadian(sekali, [], "2026-12-03", geser("2026-12-08", "13:30", 45, "Rapat daring"))
  assert.equal(pengecualian.length, 1)
  const [dipindah] = perluas([sekali], pengecualian, "2026-11-30", "2026-12-13")
  assert.equal(dipindah?.id, "s-vendor-barcode@2026-12-03")
  assert.equal(dipindah?.tanggal, "2026-12-08")
  assert.equal(dipindah?.status, "diubah")
  assert.equal(dipindah?.mulai.toISOString(), "2026-12-08T06:30:00.000Z")
  assert.equal(dipindah?.selesai.toISOString(), "2026-12-08T07:15:00.000Z")
  assert.equal(dipindah?.lokasi, "Rapat daring")
  assert.deepEqual(perluas([sekali], pengecualian, "2026-11-30", "2026-12-06"), [])
  assert.equal(cariKejadian([sekali], pengecualian, "s-vendor-barcode@2026-12-03")?.tanggal, "2026-12-08")

  const kembali = ubahKejadian(sekali, pengecualian, "2026-12-03", geser("2026-12-03", "11:00"))
  assert.deepEqual(kembali, [])
})

test("rangkaian aktif tanpa perubahan dikenali dari hasil form, apa pun urutan kunci polanya", () => {
  for (const item of [...rangkaianRapat, sekaliDasar()].filter((s) => s.aktif)) {
    const { hasil } = validasiFormSeri(nilaiFormSeri(item))
    assert.ok(hasil, item.id)
    assert.equal(seriTakBerubah(item, hasil), true, item.id)
  }
  const mingguan = seri("s-weekly-holding")
  const { hasil } = validasiFormSeri(nilaiFormSeri(mingguan))
  assert.ok(hasil)
  assert.equal(seriTakBerubah({ ...mingguan, pola: { hari: 5, tipe: "mingguan" } }, hasil), true)
  const berubah = (ubah: Partial<NilaiFormSeri>) => {
    const form = validasiFormSeri({ ...nilaiFormSeri(mingguan), ...ubah }).hasil
    assert.ok(form)
    return seriTakBerubah(mingguan, form)
  }
  assert.equal(berubah({ judul: "Weekly Holding Grup" }), false)
  assert.equal(berubah({ hariMingguan: "4" }), false)
  assert.equal(berubah({ mulai: "2026-10-09" }), false)
  assert.equal(berubah({ jam: "14:05" }), false)
  assert.equal(berubah({ durasi: "50" }), false)
  assert.equal(berubah({ lokasi: "Ruang rapat lantai 3" }), false)
  assert.equal(berubah({ tautan: "https://rapat.example/ruang" }), false)
  assert.equal(berubah({ pengingat: "" }), false)
  assert.equal(berubah({ tipePola: "siklus", hariSiklus: "7" }), false)
  assert.equal(berubah({ judul: `  ${mingguan.judul}  ` }), true)
})

test("perubahan pertemuan dibandingkan dengan keadaan sekarang: sama bila kelima isian sama, termasuk pertemuan yang sudah diubah", () => {
  const sekali = sekaliDasar()
  const asal = cariKejadian([sekali], [], "s-vendor-barcode@2026-12-03")
  assert.ok(asal)
  assert.equal(perubahanSama(geser("2026-12-03", "11:00"), asal), true)
  assert.equal(perubahanSama(geser("2026-12-03", "11:30"), asal), false)

  const pengecualian = ubahKejadian(sekali, [], "2026-12-03", geser("2026-12-08", "13:30", 45, "Rapat daring"))
  const dipindah = cariKejadian([sekali], pengecualian, "s-vendor-barcode@2026-12-03")
  assert.equal(dipindah?.status, "diubah")
  assert.ok(dipindah)
  const ulang = geser("2026-12-08", "13:30", 45, "Rapat daring")
  assert.equal(perubahanSama(ulang, dipindah), true)
  assert.deepEqual(ubahKejadian(sekali, pengecualian, "2026-12-03", ulang), pengecualian)
  for (const ubah of [
    { ...ulang, tanggal: "2026-12-09" },
    { ...ulang, jam: "13:31" },
    { ...ulang, durasiMenit: 60 },
    { ...ulang, lokasi: "Rapat luring" },
    { ...ulang, tautan: "https://rapat.example/ruang" },
  ]) {
    assert.equal(perubahanSama(ubah, dipindah), false, JSON.stringify(ubah))
  }
  assert.equal(perubahanSama(geser("2026-12-03", "11:00"), dipindah), false)

  const holding = seri("s-weekly-holding")
  const biasa = cariKejadian([holding], [], "s-weekly-holding@2026-12-04")
  assert.ok(biasa)
  const samaBiasa = { tanggal: biasa.tanggal, jam: biasa.jam, durasiMenit: biasa.durasiMenit, lokasi: biasa.lokasi, tautan: biasa.tautan }
  assert.equal(perubahanSama(samaBiasa, biasa), true)
  assert.deepEqual(ubahKejadian(holding, [], "2026-12-04", samaBiasa), [])
})

test("membatalkan rapat sekali menghilangkannya dari kalender dan bisa dipulihkan", () => {
  const sekali = sekaliDasar()
  const kejadian = cariKejadian([sekali], [], "s-vendor-barcode@2026-12-03")
  assert.ok(kejadian)
  assert.equal(bisaDitautkan(kejadian), true)
  const batal = batalkanKejadian([], kejadian)
  assert.deepEqual(perluas([sekali], batal, "2026-11-30", "2026-12-06"), [])
  const [tercatat] = perluas([sekali], batal, "2026-11-30", "2026-12-06", { sertakanBatal: true })
  assert.equal(tercatat?.status, "batal")
  assert.equal(bisaDitautkan(tercatat!), false)
  assert.equal(cariKejadian([sekali], batal, "s-vendor-barcode@2026-12-03"), null)
  assert.equal(perluas([sekali], pulihkanKejadian(batal, sekali.id, "2026-12-03"), "2026-12-03", "2026-12-03").length, 1)
})

test("memajukan satu pertemuan tidak menggeser yang lain, juga dengan rapat sekali di sebelah rangkaian", () => {
  const holding = seri("s-weekly-holding")
  const sekali = sekaliDasar({ mulai: "2026-12-04", jam: "11:00" })
  const semua = [...rangkaianRapat, sekali]
  const waktu = (daftar: ReturnType<typeof perluas>) =>
    new Map(daftar.map((item) => [item.id, item.mulai.toISOString()]))
  const sebelum = waktu(perluas(semua, pengecualianRapat, "2026-12-01", "2027-01-31"))

  const majuHolding = ubahKejadian(holding, pengecualianRapat, "2026-12-04", geser("2026-12-03", "09:00", 45, "Rapat daring"))
  const sesudah = waktu(perluas(semua, majuHolding, "2026-12-01", "2027-01-31"))
  const berubah = [...sesudah].filter(([id, mulai]) => sebelum.get(id) !== mulai)
  assert.deepEqual(berubah, [["s-weekly-holding@2026-12-04", "2026-12-03T02:00:00.000Z"]])
  assert.equal(sesudah.get("s-weekly-holding@2026-12-11"), sebelum.get("s-weekly-holding@2026-12-11"))
  assert.equal(sesudah.get("s-vendor-barcode@2026-12-04"), sebelum.get("s-vendor-barcode@2026-12-04"))

  const majuSekali = ubahKejadian(sekali, pengecualianRapat, "2026-12-04", geser("2026-12-02", "16:00"))
  const lain = waktu(perluas(semua, majuSekali, "2026-12-01", "2027-01-31"))
  const berubahLagi = [...lain].filter(([id, mulai]) => sebelum.get(id) !== mulai)
  assert.deepEqual(berubahLagi, [["s-vendor-barcode@2026-12-04", "2026-12-02T09:00:00.000Z"]])
})

test("menerapkan nilai ke rapat sekali mengganti rapatnya, tidak membuat versi atau pertemuan kedua", () => {
  const sekali = sekaliDasar({ mulai: "2026-12-10" })
  const nilai = { ...nilaiFormSeri(sekali), mulai: "2026-12-15", judul: "Rapat vendor, dipindah", jenis: "briefing" }
  const { hasil } = validasiFormSeri(nilai)
  assert.ok(hasil)
  const baru = terapkanSeri(sekali, hasil, SEKARANG, [])
  assert.equal(baru.riwayat, undefined)
  assert.equal(baru.judul, "Rapat vendor, dipindah")
  assert.equal(baru.jenis, sekali.jenis)
  assert.deepEqual(
    perluas([baru], [], "2026-12-01", "2026-12-31").map((item) => item.id),
    ["s-vendor-barcode@2026-12-15"],
  )
})

test("template belum aktif sampai dikonfirmasi; rapat yang dibuat Ari dengan tanggal dan jam langsung terkonfirmasi", () => {
  const templat = rangkaianRapat.filter((item) => item.id.endsWith("-bentala"))
  assert.equal(templat.length, 2)
  for (const item of templat) assert.equal(statusSeri(item), "belum-dikonfirmasi")
  assert.deepEqual(perluas(templat, [], "2026-12-01", "2027-03-31"), [])

  const baru = buatSeri("briefing", sekaliDasar(), SEKARANG, new Set())
  assert.equal(baru.aktif, true)
  assert.match(baru.dikonfirmasiPada ?? "", /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/)
  assert.equal(baru.dikonfirmasiPada, SEKARANG.toISOString())
  assert.equal(statusSeri(baru), "aktif")
  const semua = [...rangkaianRapat, baru]
  assert.ok(perluas(semua, pengecualianRapat, "2026-12-01", "2026-12-31").some((item) => item.serieId === baru.id))
  assert.ok(!perluas(semua, pengecualianRapat, "2026-12-01", "2027-03-31").some((item) => item.serieId.endsWith("-bentala")))
  assert.equal(statusSeri(seri("s-sprint-planning-bentala")), "belum-dikonfirmasi")
})

const idJatuhTempo = (
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
  dari: string,
  sampai: string,
) =>
  pengingatJatuhTempo(rangkaian, pengecualian, new Date(dari), new Date(sampai)).map(
    (item) => item.kejadian.id,
  )

test("pengingat jatuh tempo: tepi jendela, awal dikecualikan dan akhir disertakan", () => {
  const atlas = "s-sprint-review-atlas@2026-12-02"
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:44:59Z", "2026-12-02T06:45:00Z"),
    [atlas],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:45:00Z", "2026-12-02T06:50:00Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:44:00Z", "2026-12-02T06:44:59Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:50:00Z", "2026-12-02T06:50:00Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:50:00Z", "2026-12-02T06:40:00Z"),
    [],
  )
})

test("pengingat jatuh tempo: tiap pengingat muncul tepat sekali pada jendela yang berurutan", () => {
  const semua = [...rangkaianRapat, sekaliDasar()]
  const muncul: string[] = []
  const LANGKAH = 5 * 60_000
  for (let t = SEKARANG.getTime(); t < new Date("2026-12-08T03:00:00Z").getTime(); t += LANGKAH) {
    muncul.push(
      ...pengingatJatuhTempo(semua, pengecualianRapat, new Date(t), new Date(t + LANGKAH)).map(
        (item) => `${item.kejadian.id}|${item.waktu.toISOString()}`,
      ),
    )
  }
  assert.deepEqual(muncul, [
    "s-sprint-review-atlas@2026-12-02|2026-12-02T06:45:00.000Z",
    "s-vendor-barcode@2026-12-03|2026-12-03T03:45:00.000Z",
    "s-sprint-planning-lentera@2026-12-03|2026-12-03T02:45:00.000Z",
    "s-retrospective-jumat@2026-12-04|2026-12-04T02:45:00.000Z",
    "s-weekly-holding@2026-12-04|2026-12-04T06:30:00.000Z",
    "s-briefing-senin@2026-12-07|2026-12-07T01:50:00.000Z",
  ].sort((a, b) => a.split("|")[1]!.localeCompare(b.split("|")[1]!)))
})

test("pengingat jatuh tempo: yang dibatalkan, tanpa pengingat, atau dari rangkaian tidak aktif tidak berbunyi", () => {
  const atlas = seri("s-sprint-review-atlas")
  const jendela: [string, string] = ["2026-12-02T06:00:00Z", "2026-12-02T06:50:00Z"]
  assert.equal(idJatuhTempo(rangkaianRapat, pengecualianRapat, ...jendela).length, 1)

  const batal = batalkanKejadian(pengecualianRapat, { serieId: atlas.id, tanggalAsli: "2026-12-02" })
  assert.deepEqual(idJatuhTempo(rangkaianRapat, batal, ...jendela), [])

  const tanpa = rangkaianRapat.map((item) => (item.id === atlas.id ? { ...item, pengingatMenit: null } : item))
  assert.deepEqual(idJatuhTempo(tanpa, pengecualianRapat, ...jendela), [])

  const nonaktif = rangkaianRapat.map((item) => (item.id === atlas.id ? { ...item, aktif: false } : item))
  assert.deepEqual(idJatuhTempo(nonaktif, pengecualianRapat, ...jendela), [])

  const belumTerkonfirmasi = [
    ...rangkaianRapat,
    sekaliDasar({ aktif: false, dikonfirmasiPada: null }),
  ]
  assert.deepEqual(
    idJatuhTempo(belumTerkonfirmasi, pengecualianRapat, "2026-12-03T03:40:00Z", "2026-12-03T03:50:00Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo([...rangkaianRapat, sekaliDasar()], pengecualianRapat, "2026-12-03T03:40:00Z", "2026-12-03T03:50:00Z"),
    ["s-vendor-barcode@2026-12-03"],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-14T00:00:00Z", "2026-12-14T03:00:00Z"),
    [],
  )

  const sekali = sekaliDasar()
  const sekaliJendela: [string, string] = ["2026-12-03T03:40:00Z", "2026-12-03T03:50:00Z"]
  assert.deepEqual(idJatuhTempo([sekali], [], ...sekaliJendela), ["s-vendor-barcode@2026-12-03"])
  const sekaliBatal = batalkanKejadian([], { serieId: sekali.id, tanggalAsli: "2026-12-03" })
  assert.deepEqual(idJatuhTempo([sekali], sekaliBatal, ...sekaliJendela), [])
})

test("pengingat jatuh tempo: pertemuan yang dipindah berbunyi pada waktu barunya, bukan waktu lamanya", () => {
  const atlas = seri("s-sprint-review-atlas")
  const dipindah = ubahKejadian(atlas, pengecualianRapat, "2026-12-02", {
    ...geser("2026-12-02", "16:00"),
    tautan: null,
  })
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, dipindah, "2026-12-02T06:44:00Z", "2026-12-02T06:46:00Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, dipindah, "2026-12-02T08:44:00Z", "2026-12-02T08:46:00Z"),
    ["s-sprint-review-atlas@2026-12-02"],
  )
  const kehari = ubahKejadian(atlas, pengecualianRapat, "2026-12-02", geser("2026-12-05", "09:00"))
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, kehari, "2026-12-05T01:40:00Z", "2026-12-05T01:50:00Z"),
    ["s-sprint-review-atlas@2026-12-02"],
  )
})

test("pengingat jatuh tempo: rapat yang sudah mulai pada akhir jendela tetap berbunyi sekali selama belum selesai", () => {
  const atlas = ["s-sprint-review-atlas@2026-12-02"]
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:00:00Z", "2026-12-02T06:59:59Z"),
    atlas,
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:00:00Z", "2026-12-02T07:00:00Z"),
    atlas,
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:00:00Z", "2026-12-02T07:59:59Z"),
    atlas,
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:00:00Z", "2026-12-02T08:00:00Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T06:00:00Z", "2026-12-02T09:00:00Z"),
    [],
  )
})

test("pengingat jatuh tempo: satu lompatan jam yang melewati waktu pengingat dan awal rapat tetap memberi satu pengingat", () => {
  const lompat = idJatuhTempo(
    rangkaianRapat,
    pengecualianRapat,
    "2026-12-02T08:00:00Z",
    "2026-12-03T03:17:00Z",
  )
  assert.deepEqual(lompat, ["s-sprint-planning-lentera@2026-12-03"])
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-03T03:17:00Z", "2026-12-03T03:17:20Z"),
    [],
  )
  assert.deepEqual(
    idJatuhTempo(rangkaianRapat, pengecualianRapat, "2026-12-02T08:00:00Z", "2026-12-03T04:30:00Z"),
    [],
  )
})

test("pengingat tercapai: waktu pengingat sudah lewat atau tepat sekarang, tanpa pengingat tidak pernah", () => {
  const [atlas] = perluas(rangkaianRapat, pengecualianRapat, "2026-12-02", "2026-12-02")
  assert.ok(atlas)
  assert.equal(pengingatTercapai(atlas, new Date("2026-12-02T06:44:59Z")), false)
  assert.equal(pengingatTercapai(atlas, new Date("2026-12-02T06:45:00Z")), true)
  assert.equal(pengingatTercapai({ ...atlas, pengingatMenit: null }, new Date("2026-12-02T07:30:00Z")), false)
  const dipindah = ubahKejadian(seri("s-sprint-review-atlas"), pengecualianRapat, "2026-12-02", geser("2026-12-03", "16:00"))
  const [kemudian] = perluas(rangkaianRapat, dipindah, "2026-12-03", "2026-12-03").filter(
    (item) => item.serieId === "s-sprint-review-atlas",
  )
  assert.ok(kemudian)
  assert.equal(pengingatTercapai(kemudian, new Date("2026-12-02T06:50:00Z")), false)
  assert.equal(pengingatTercapai(kemudian, new Date("2026-12-03T08:45:00Z")), true)
})

test("pengingat lewat sebelum mulai: rapat belum mulai tetapi waktu pengingatnya sudah lewat", () => {
  const mulai = new Date("2026-12-02T02:45:00Z")
  const kejadian = { mulai, pengingatMenit: 15 }
  assert.equal(pengingatLewatSebelumMulai(kejadian, new Date("2026-12-02T02:29:59Z")), false)
  assert.equal(pengingatLewatSebelumMulai(kejadian, SEKARANG), true)
  assert.equal(pengingatLewatSebelumMulai(kejadian, new Date("2026-12-02T02:45:00Z")), false)
  assert.equal(pengingatLewatSebelumMulai({ mulai, pengingatMenit: null }, SEKARANG), false)
  assert.equal(pengingatLewatSebelumMulai({ mulai, pengingatMenit: 5 }, SEKARANG), false)
})

test("pengingat terlewat baru: hanya bila hasil suntingan membuat waktu pengingat lewat, bukan yang sudah lewat sebelumnya", () => {
  const atlas = seri("s-sprint-review-atlas")
  const berikut = (dasar: MeetingSeries, sisa: readonly PengecualianPertemuan[]) =>
    pertemuanBerikutnya(dasar, sisa, HARI_INI, 3)
  const lama = berikut(atlas, pengecualianRapat)
  const jam1350 = new Date("2026-12-02T06:50:00Z")
  assert.equal(pengingatTerlewatBaru(lama, lama, jam1350), undefined, "waktu pengingat tidak berubah dan sudah lewat sebelum disunting")
  assert.equal(pengingatTerlewatBaru(lama, lama, SEKARANG), undefined, "pengingat belum lewat")

  const pindahAwal = sunting("s-sprint-review-atlas", { jam: "09:40" })
  const awal = pengingatTerlewatBaru(lama, berikut(pindahAwal.baru, pindahAwal.sisa), SEKARANG)
  assert.equal(awal?.id, "s-sprint-review-atlas@2026-12-02")

  const pindahAkhir = sunting("s-sprint-review-atlas", { jam: "14:30" })
  assert.equal(pengingatTerlewatBaru(lama, berikut(pindahAkhir.baru, pindahAkhir.sisa), SEKARANG), undefined)

  const lebihAwal = sunting("s-sprint-review-atlas", { pengingat: "60" })
  assert.equal(
    pengingatTerlewatBaru(lama, berikut(lebihAwal.baru, lebihAwal.sisa), new Date("2026-12-02T06:30:00Z"))?.id,
    "s-sprint-review-atlas@2026-12-02",
    "pengingat diubah ke 60 menit sebelum mulai, waktunya (13.00) sudah lewat",
  )

  assert.equal(pengingatTerlewatBaru([], lama, jam1350)?.id, "s-sprint-review-atlas@2026-12-02", "tanpa jadwal sebelumnya (rangkaian baru atau diaktifkan kembali)")
  assert.deepEqual(berikut({ ...atlas, aktif: false }, pengecualianRapat), [])
  assert.equal(
    pengingatTerlewatBaru(berikut({ ...atlas, aktif: false }, pengecualianRapat), lama, jam1350)?.id,
    "s-sprint-review-atlas@2026-12-02",
  )
  assert.equal(pengingatTerlewatBaru(lama, lama.map((item) => ({ ...item, pengingatMenit: null })), jam1350), undefined)
})

const bahanDokumen: BahanRapat = { jenis: "dokumen", id: "d06", label: "Quotation modul pembayaran mitra" }
const bahanLaporan: BahanRapat = { jenis: "laporan", id: "lap-2026-11-27", label: "Laporan mingguan 27 Nov 2026", keterangan: "Final" }

test("menautkan bahan: tanpa duplikat per jenis dan id, dokumen dan laporan beda jenis boleh berbagi id", () => {
  const satu = pasangBahan(RUJUKAN_KOSONG, bahanDokumen)
  assert.deepEqual(satu.bahan, [bahanDokumen])
  assert.equal(pasangBahan(satu, { ...bahanDokumen, label: "Label lain" }), satu)
  const dua = pasangBahan(satu, bahanLaporan)
  assert.deepEqual(dua.bahan, [bahanDokumen, bahanLaporan])
  assert.equal(pasangBahan(dua, bahanLaporan), dua)
  assert.equal(pasangBahan(dua, { ...bahanLaporan, jenis: "dokumen" }).bahan.length, 3)
  assert.deepEqual(RUJUKAN_KOSONG, { bahan: [], mom: null, actionIds: [] })
})

test("melepas bahan hanya membuang yang cocok jenis dan id, dan tidak mengubah masukan", () => {
  const rujukan: RujukanRapat = { bahan: [bahanDokumen, bahanLaporan], mom: null, actionIds: [] }
  const hasil = lepasBahan(rujukan, { jenis: "laporan", id: "lap-2026-11-27" })
  assert.deepEqual(hasil.bahan, [bahanDokumen])
  assert.equal(rujukan.bahan.length, 2)
  assert.deepEqual(lepasBahan(rujukan, { jenis: "dokumen", id: "lap-2026-11-27" }).bahan, rujukan.bahan)
  assert.deepEqual(lepasBahan(RUJUKAN_KOSONG, bahanDokumen), RUJUKAN_KOSONG)
})

test("MoM hanya dokumen kategori mom, bisa diganti dan dilepas", () => {
  const mom = { id: "d02", judul: "MoM Weekly Holding 27 Nov 2026", kategori: "mom" }
  const terpasang = aturMom(RUJUKAN_KOSONG, mom)
  assert.deepEqual(terpasang.mom, { id: "d02", label: mom.judul })
  const diganti = aturMom(terpasang, { id: "d03", judul: "MoM Monthly Holding November 2026", kategori: "mom" })
  assert.equal(diganti.mom?.id, "d03")
  assert.equal(aturMom(diganti, { id: "d06", judul: "Quotation", kategori: "quotation" }), diganti)
  assert.equal(aturMom(diganti, null).mom, null)
  assert.equal(terpasang.mom?.id, "d02")
})

test("menautkan action: tanpa duplikat dan tanpa id kosong; id yang tidak dikenal tetap bisa dilepas", () => {
  const satu = pasangAction(RUJUKAN_KOSONG, "a03")
  assert.deepEqual(satu.actionIds, ["a03"])
  assert.equal(pasangAction(satu, "a03"), satu)
  assert.equal(pasangAction(satu, ""), satu)
  const dua = pasangAction(satu, "zz-tidak-ada")
  assert.deepEqual(dua.actionIds, ["a03", "zz-tidak-ada"])
  assert.deepEqual(lepasAction(dua, "zz-tidak-ada").actionIds, ["a03"])
  assert.deepEqual(lepasAction(dua, "a99").actionIds, ["a03", "zz-tidak-ada"])
  assert.deepEqual(dua.actionIds, ["a03", "zz-tidak-ada"])
})

test("pertemuan yang dibatalkan menampilkan tautan tetapi tidak bisa ditautkan", () => {
  const kejadian = cariKejadian(rangkaianRapat, pengecualianRapat, "s-weekly-holding@2026-12-04")
  assert.ok(kejadian)
  assert.equal(bisaDitautkan(kejadian), true)
  const [batal] = perluas(
    rangkaianRapat,
    batalkanKejadian(pengecualianRapat, kejadian),
    "2026-12-04",
    "2026-12-04",
    { sertakanBatal: true },
  ).filter((item) => item.status === "batal")
  assert.ok(batal)
  assert.equal(bisaDitautkan(batal), false)
  assert.ok(rujukanRapat["s-weekly-holding@2026-12-04"])
})

test("id seri baru: dari judul, unik terhadap yang ada dan sesamanya, aman untuk UID ICS", () => {
  assert.equal(idSeriBaru("Rapat Vendor Barcode", new Set()), "s-rapat-vendor-barcode")
  assert.equal(idSeriBaru("Évaluasi: Q1/2027!", new Set()), "s-evaluasi-q1-2027")
  assert.equal(idSeriBaru("!!!", new Set()), "s-rapat")
  assert.equal(idSeriBaru("   ", new Set()), "s-rapat")
  assert.ok(idSeriBaru("x".repeat(80), new Set()).length <= 42)
  assert.ok(!idSeriBaru("a".repeat(39) + " b", new Set()).endsWith("-"))

  const dipakai = new Set(rangkaianRapat.map((item) => item.id))
  assert.equal(idSeriBaru("Weekly Holding", dipakai), "s-weekly-holding-2")
  dipakai.add("s-weekly-holding-2")
  assert.equal(idSeriBaru("Weekly Holding", dipakai), "s-weekly-holding-3")

  const hasil = new Set<string>()
  for (let i = 0; i < 25; i += 1) hasil.add(idSeriBaru("Rapat", (hasil.size === 0 ? new Set<string>() : hasil)))
  assert.equal(hasil.size, 25)

  assert.equal(idSeriBaru("Weekly Holding v2", new Set()), "s-weekly-holding-v2-2")
  assert.ok(!/-v\d+$/.test(idSeriBaru("Sprint v10", new Set())))
})

test("membuat dua seri berturut-turut dari judul sama tidak menghasilkan id kembar, juga setelah rujukan yatim", () => {
  let rangkaian: MeetingSeries[] = [...rangkaianRapat]
  const rujukan: Record<string, RujukanRapat> = { ...rujukanRapat }
  const nilai = sekaliDasar()
  const dibuat: string[] = []
  for (let i = 0; i < 3; i += 1) {
    const baru = buatSeri("briefing", nilai, SEKARANG, idSeriDipakai(rangkaian, rujukan))
    dibuat.push(baru.id)
    rangkaian = [...rangkaian, baru]
  }
  assert.deepEqual(dibuat, ["s-rapat-vendor-pemindai-barcode", "s-rapat-vendor-pemindai-barcode-2", "s-rapat-vendor-pemindai-barcode-3"])
  assert.equal(new Set(rangkaian.map((item) => item.id)).size, rangkaian.length)

  const yatim = { ...rujukan, "s-rapat-vendor-pemindai-barcode-4@2026-12-03": RUJUKAN_KOSONG }
  assert.equal(buatSeri("briefing", nilai, SEKARANG, idSeriDipakai(rangkaian, yatim)).id, "s-rapat-vendor-pemindai-barcode-5")
  assert.ok(idSeriDipakai(rangkaian, yatim).has("s-weekly-holding"))
})

test("form rapat baru kosong ditolak per kolom; rapat sekali dan rangkaian baru yang lengkap diterima", () => {
  const kosong = validasiFormSeri(nilaiFormBaru(true, "2026-12-02"))
  assert.equal(kosong.hasil, null)
  assert.deepEqual(Object.keys(kosong.galat).sort(), ["jam", "jenis", "judul", "lokasi", "mulai"])
  assert.equal(kosong.galat.mulai, "Tanggal wajib diisi dengan tanggal yang ada.")

  const sekali = validasiFormSeri({
    ...nilaiFormBaru(true, "2026-12-02"),
    judul: "  Rapat vendor  ",
    jenis: "sprint-review",
    mulai: "2026-12-03",
    jam: "11:00",
    lokasi: " Ruang rapat lantai 3 ",
    pengingat: "15",
  })
  assert.deepEqual(sekali.galat, {})
  assert.deepEqual(sekali.hasil, {
    judul: "Rapat vendor",
    jenis: "sprint-review",
    pola: { tipe: "sekali" },
    mulai: "2026-12-03",
    jam: "11:00",
    durasiMenit: 60,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
    pengingatMenit: 15,
  })

  const rangkaian = validasiFormSeri({
    ...nilaiFormBaru(false, "2026-12-02"),
    judul: "Koordinasi vendor",
    jenis: "briefing",
    jam: "08:30",
    tautan: "https://rapat.example/vendor",
    pengingat: "",
  })
  assert.equal(rangkaian.hasil?.pola.tipe, "mingguan")
  assert.equal(rangkaian.hasil?.mulai, "2026-12-02")
  assert.equal(rangkaian.hasil?.pengingatMenit, null)
})

test("form rapat baru menolak jenis tak dikenal, tanggal di luar batas, teks terlalu panjang, dan angka tak wajar", () => {
  const lengkap: NilaiFormSeri = {
    ...nilaiFormBaru(true, "2026-12-02"),
    judul: "Rapat",
    jenis: "briefing",
    mulai: "2026-12-03",
    jam: "11:00",
    lokasi: "Ruang",
  }
  assert.ok(validasiFormSeri(lengkap).hasil)
  assert.equal(validasiFormSeri({ ...lengkap, jenis: "harian" }).galat.jenis, "Pilih jenis rapat.")
  assert.equal(validasiFormSeri({ ...lengkap, jenis: "__proto__" }).hasil, null)
  assert.equal(validasiFormSeri({ ...lengkap, mulai: "2026-02-30" }).hasil, null)
  assert.equal(validasiFormSeri({ ...lengkap, mulai: "2101-01-01" }).hasil, null)
  assert.equal(validasiFormSeri({ ...lengkap, judul: "x".repeat(81) }).hasil, null)
  assert.equal(validasiFormSeri({ ...lengkap, lokasi: "x".repeat(121) }).galat.lokasi, "Lokasi maksimal 120 karakter.")
  assert.ok(validasiFormSeri({ ...lengkap, lokasi: "x".repeat(120) }).hasil)
  assert.equal(
    validasiFormSeri({ ...lengkap, tautan: `https://rapat.example/${"x".repeat(500)}` }).galat.tautan,
    "Tautan maksimal 500 karakter.",
  )
  for (const durasi of ["NaN", "Infinity", "-30", "1e3", "60.5", ""]) {
    assert.equal(validasiFormSeri({ ...lengkap, durasi }).hasil, null, durasi)
  }
  assert.equal(validasiFormSeri({ ...lengkap, jam: "24:00" }).hasil, null)
  for (const pengingat of ["NaN", "abc", "7", "15.5", "-5"]) {
    assert.equal(validasiFormSeri({ ...lengkap, pengingat }).galat.pengingat, "Pilih salah satu pilihan pengingat.", pengingat)
  }
  assert.equal(validasiFormSeri({ ...lengkap, pengingat: "" }).hasil?.pengingatMenit, null)
  assert.equal(validasiFormSeri({ ...lengkap, pengingat: "1440" }).hasil?.pengingatMenit, 1440)
})

test("rapat yang sudah lewat dikenali dari tanggal, jam, dan durasinya", () => {
  const nilai = { mulai: "2026-12-02", jam: "08:00", durasiMenit: 60 } as const
  assert.equal(rapatSudahLewat(nilai, SEKARANG), true)
  assert.equal(rapatSudahLewat({ ...nilai, jam: "09:00", durasiMenit: 32 }, SEKARANG), true)
  assert.equal(rapatSudahLewat({ ...nilai, jam: "09:00", durasiMenit: 33 }, SEKARANG), false)
  assert.equal(rapatSudahLewat({ ...nilai, mulai: "2026-12-03" }, SEKARANG), false)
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
