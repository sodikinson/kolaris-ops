import assert from "node:assert/strict"
import { test } from "node:test"
import { actions } from "../fixtures/actions.ts"
import { SEKARANG, HARI_INI } from "../fixtures/clock.ts"
import { pekanTerakhir } from "../fixtures/commitments.ts"
import { people } from "../fixtures/people.ts"
import { komitmenProyek, projects } from "../fixtures/projects.ts"
import { pekanRetro } from "../fixtures/retro.ts"
import type { BlockerPekan, Kontribusi, PerubahanScope, WeeklyReview } from "../fixtures/retro.ts"
import { sumberSinkron } from "../fixtures/sync.ts"
import {
  acuanWaktu,
  adaDariStandup,
  angkaDariTeks,
  batasMulaiBlocker,
  bukaKembaliTindakLanjut,
  buktiMeta,
  catatPerubahan,
  draftWaktuDariRiwayat,
  formatDurasi,
  formSama,
  gabungKontribusi,
  hariAcuan,
  hanyaStatusSaatIni,
  hasilSelesaiUnik,
  kelengkapanStandup,
  kelompokPerubahan,
  komitmenBisaDiubah,
  konfirmasiAlasan,
  konfirmasiWaktuBlocker,
  kontribusiHasilDariBaseline,
  kontribusiPerPic,
  maksTeks,
  pemenuhanKomitmen,
  pemenuhanPerProyek,
  rekamBaseline,
  selesaiDalamPekan,
  simpanHasilTindakLanjut,
  simpanKpi,
  statusKomitmen,
  statusKpi,
  statusPekan,
  statusTindakLanjut,
  tambahKontribusi,
  tambahTindakLanjut,
  teksDariAngka,
  teksProgresKosong,
  TEKS_TANPA_BASELINE,
  TEKS_TANPA_KOMITMEN_PROYEK,
  tandaiSelesai,
  tenggatEfektif,
  totalKontribusiTim,
  tutupTindakLanjut,
  uraiTiket,
  usulanBaseline,
  validasiBaris,
  validasiHasilTindakLanjut,
  validasiKontribusi,
  validasiKpi,
  validasiPerubahan,
  validasiTindakLanjut,
  validasiWaktuBlocker,
  waktuInputWib,
  waktuPembaruanBaseline,
  waktuPembaruanTindakLanjut,
  waktuTungguBlocker,
  type BarisBaseline,
  type DraftKontribusi,
  type DraftKpi,
  type DraftPerubahan,
  type DraftTindakLanjut,
  type DraftWaktuBlocker,
} from "./retro.ts"

const pekan = (id: string): WeeklyReview => {
  const ditemukan = pekanRetro.find((item) => item.id === id)
  assert.ok(ditemukan, id)
  return ditemukan
}
const pekanIni = pekan("2026-11-30")
const pekanLalu = pekan("2026-11-23")
const pekanDepan = pekan("2026-12-07")
const pumble = sumberSinkron.find((sumber) => sumber.id === "pumble")!

test("pemenuhan komitmen menampilkan pembilang dan penyebut dari baseline", () => {
  assert.deepEqual(pemenuhanKomitmen(pekanIni), {
    ada: true,
    pembilang: 14,
    penyebut: 24,
    persen: (14 / 24) * 100,
  })
})

test("pemenuhan minggu lalu sama dengan angka tren Ringkasan", () => {
  const hasil = pemenuhanKomitmen(pekanLalu)
  assert.ok(hasil.ada)
  assert.equal(hasil.pembilang, pekanTerakhir.pembilang)
  assert.equal(hasil.penyebut, pekanTerakhir.penyebut)
  assert.equal(Math.round(hasil.persen * 10) / 10, pekanTerakhir.persen)
})

test("pemenuhan per proyek sama dengan kartu progres Ringkasan", () => {
  const rincian = pemenuhanPerProyek(pekanIni, projects)
  assert.deepEqual(
    rincian,
    komitmenProyek.map((item) => ({
      projectId: item.projectId,
      pembilang: item.pembilang,
      penyebut: item.penyebut,
    })),
  )
})

test("proyek tanpa komitmen awal diberi teks sendiri; \"Baseline belum tersedia\" hanya bila tidak ada baseline", () => {
  const perProyek = pemenuhanPerProyek(pekanIni, projects)
  const bentala = perProyek.find((item) => item.projectId === "bentala")!
  assert.equal(bentala.penyebut, 0)
  const penyebutTotal = perProyek.reduce((jumlah, item) => jumlah + item.penyebut, 0)
  assert.equal(teksProgresKosong(penyebutTotal), TEKS_TANPA_KOMITMEN_PROYEK)
  assert.equal(teksProgresKosong(0), TEKS_TANPA_BASELINE)
  assert.equal(TEKS_TANPA_BASELINE, "Baseline belum tersedia")
  assert.equal(TEKS_TANPA_KOMITMEN_PROYEK, "Tidak ada komitmen awal untuk proyek ini")
})

test("tanpa baseline pemenuhan tidak tersedia dan bukan 0%", () => {
  assert.deepEqual(pemenuhanKomitmen(pekanDepan), { ada: false })
  assert.deepEqual(
    pemenuhanKomitmen({ selesai: "2026-12-04", baseline: { direkamPada: "2026-11-30T02:40:00Z", komitmen: [] } }),
    { ada: false },
  )
})

test("tiket tambahan tidak mengubah penyebut baseline", () => {
  const tambahan = pekanIni.perubahan.filter((item) => item.jenis === "tambahan")
  assert.ok(tambahan.length >= 1)

  const tiketBaseline = new Set(pekanIni.baseline!.komitmen.flatMap((item) => item.tiket))
  for (const item of tambahan) {
    for (const kunci of item.tiket) assert.equal(tiketBaseline.has(kunci), false, kunci)
  }

  const denganTambahanLagi: WeeklyReview = {
    ...pekanIni,
    perubahan: [
      ...pekanIni.perubahan,
      { ...tambahan[0]!, id: "scp-uji-1", tiket: ["ATL-901"] },
      { ...tambahan[0]!, id: "scp-uji-2", tiket: ["ATL-902"] },
    ],
  }
  const tanpaTambahan: WeeklyReview = {
    ...pekanIni,
    perubahan: pekanIni.perubahan.filter((item) => item.jenis !== "tambahan"),
  }
  const dasar = pemenuhanKomitmen(pekanIni)
  assert.deepEqual(pemenuhanKomitmen(denganTambahanLagi), dasar)
  assert.deepEqual(pemenuhanKomitmen(tanpaTambahan), dasar)
  assert.ok(dasar.ada && dasar.penyebut === 24)
})

test("pembatalan dan penjadwalan ulang juga tidak mengubah penyebut", () => {
  const kelompok = kelompokPerubahan(pekanIni.perubahan)
  assert.ok(kelompok.pembatalan.length >= 1)
  assert.ok(kelompok["jadwal-ulang"].length >= 1)
  assert.ok(kelompok.tambahan.length >= 1)
  const hasil = pemenuhanKomitmen(pekanIni)
  assert.ok(hasil.ada && hasil.penyebut === pekanIni.baseline!.komitmen.length)
})

test("hanya hasil yang dikonfirmasi selesai per Jumat masuk pembilang", () => {
  const baseline = pekanIni.baseline!
  const belum = baseline.komitmen.find((item) => item.selesaiPada === null && item.bukti === "menunggu")
  assert.ok(belum, "ada hasil yang menunggu konfirmasi")

  const sabtu = tandaiSelesai(baseline, belum.id, "2026-12-05T03:00:00Z")
  const jumat = tandaiSelesai(baseline, belum.id, "2026-12-04T16:59:00Z")
  const hasilSabtu = pemenuhanKomitmen({ selesai: pekanIni.selesai, baseline: sabtu })
  const hasilJumat = pemenuhanKomitmen({ selesai: pekanIni.selesai, baseline: jumat })
  assert.ok(hasilSabtu.ada && hasilJumat.ada)
  assert.equal(hasilSabtu.pembilang, 14)
  assert.equal(hasilJumat.pembilang, 15)
  assert.equal(hasilJumat.penyebut, 24)
})

test("tandaiSelesai tidak menimpa konfirmasi yang sudah ada", () => {
  const baseline = pekanIni.baseline!
  const sudah = baseline.komitmen.find((item) => item.selesaiPada !== null)!
  const hasil = tandaiSelesai(baseline, sudah.id, "2026-12-03T00:00:00Z")
  assert.equal(
    hasil.komitmen.find((item) => item.id === sudah.id)!.selesaiPada,
    sudah.selesaiPada,
  )
})

test("waktu pembaruan baseline adalah konfirmasi atau rekaman terbaru", () => {
  assert.equal(waktuPembaruanBaseline(pekanIni.baseline!), "2026-12-02T01:20:00Z")
  assert.equal(
    waktuPembaruanBaseline({ direkamPada: "2026-12-02T02:00:00Z", komitmen: [] }),
    "2026-12-02T02:00:00Z",
  )
})

const kontribusi = (
  id: string,
  picId: Kontribusi["picId"],
  hasilId: string | null,
): Kontribusi => ({
  id,
  picId,
  jenis: "hasil",
  deskripsi: id,
  hasilId,
  tiket: [],
  bukti: "sumber",
})

test("beberapa kontribusi satu PIC pada hasil yang sama tidak menggandakan total tim", () => {
  const satuPic = [
    kontribusi("a", "bagas", "h1"),
    kontribusi("b", "bagas", "h1"),
    kontribusi("c", "bagas", "h1"),
  ]
  assert.deepEqual(totalKontribusiTim(satuPic), { hasilUnik: 1, kontribusiLain: 0 })

  const banyakOrang = [...satuPic, kontribusi("d", "nirmala", "h1"), kontribusi("e", "sekar", "h2")]
  assert.deepEqual(totalKontribusiTim(banyakOrang), { hasilUnik: 2, kontribusiLain: 0 })

  const denganLain = [...banyakOrang, kontribusi("f", "taufik", null), kontribusi("g", "taufik", null)]
  assert.deepEqual(totalKontribusiTim(denganLain), { hasilUnik: 2, kontribusiLain: 2 })
})

test("fixture minggu ini punya PIC dengan beberapa kontribusi pada satu hasil, total tim tetap unik", () => {
  const perHasil = new Map<string, Map<string, number>>()
  for (const item of pekanIni.kontribusi) {
    if (item.hasilId === null) continue
    const perPic = perHasil.get(item.hasilId) ?? new Map<string, number>()
    perPic.set(item.picId, (perPic.get(item.picId) ?? 0) + 1)
    perHasil.set(item.hasilId, perPic)
  }
  const gandaSatuPic = [...perHasil.values()].some((perPic) => [...perPic.values()].some((n) => n > 1))
  const banyakOrang = [...perHasil.values()].some((perPic) => perPic.size > 1)
  assert.ok(gandaSatuPic)
  assert.ok(banyakOrang)

  const bertaut = pekanIni.kontribusi.filter((item) => item.hasilId !== null)
  const total = totalKontribusiTim(pekanIni.kontribusi)
  assert.equal(total.hasilUnik, perHasil.size)
  assert.ok(total.hasilUnik < bertaut.length)
  assert.equal(total.kontribusiLain, pekanIni.kontribusi.length - bertaut.length)
})

test("tampilan individu berurutan abjad dan tidak memuat skor atau peringkat", () => {
  const hasil = kontribusiPerPic(pekanIni.kontribusi, pekanIni.kpi, people)
  const nama = hasil.map((item) => item.person.nama)
  assert.deepEqual(nama, [...nama].sort((a, b) => a.localeCompare(b, "id")))

  const banyak: Kontribusi[] = Array.from({ length: 40 }, (_, i) => kontribusi(`x${i}`, "taufik", `h${i}`))
  const diperbanyak = kontribusiPerPic([...pekanIni.kontribusi, ...banyak], pekanIni.kpi, people)
  assert.deepEqual(diperbanyak.map((item) => item.person.id), hasil.map((item) => item.person.id))

  for (const item of hasil) {
    assert.deepEqual(Object.keys(item).sort(), ["kosong", "kpi", "perJenis", "person"])
  }
})

test("PIC tanpa kontribusi apa pun ditandai kosong agar UI bisa menampilkan data belum lengkap", () => {
  const tanpaApaPun = kontribusiPerPic([], [], people)
  assert.ok(tanpaApaPun.every((item) => item.kosong))
  const hanyaKpi = kontribusiPerPic([], pekanIni.kpi, people)
  assert.ok(hanyaKpi.every((item) => item.kosong === false))
})

test("hasil yang sudah dikonfirmasi di baseline muncul sebagai kontribusi hasil tiap PIC", () => {
  const baseline = pekanIni.baseline!
  const semua = gabungKontribusi(pekanIni.kontribusi, baseline, pekanIni.selesai)
  const hasil = kontribusiPerPic(semua, pekanIni.kpi, people)
  const hasilPic = (id: string) => hasil.find((item) => item.person.id === id)!.perJenis.hasil
  assert.deepEqual(
    hasilPic("laksmi").map((item) => item.hasilId).sort(),
    ["kmt-2026-11-30-09", "kmt-2026-11-30-10", "kmt-2026-11-30-14", "kmt-2026-11-30-19"],
  )
  assert.deepEqual(
    hasilPic("sekar").map((item) => item.hasilId).sort(),
    ["kmt-2026-11-30-02", "kmt-2026-11-30-03", "kmt-2026-11-30-16", "kmt-2026-11-30-22"],
  )
  const sekarLnt187 = hasilPic("sekar").find((item) => item.hasilId === "kmt-2026-11-30-16")!
  assert.equal(sekarLnt187.bukti, "sumber")
  assert.equal(hasilPic("laksmi")[0]!.bukti, "manual")

  const dikonfirmasi = baseline.komitmen.filter((item) => item.selesaiPada !== null)
  const hasilTersusun = semua.filter((item) => item.jenis === "hasil")
  assert.deepEqual(
    new Set(hasilTersusun.map((item) => item.hasilId)),
    new Set(dikonfirmasi.map((item) => item.id)),
  )
  assert.equal(hasilSelesaiUnik(semua, baseline, pekanIni.selesai), dikonfirmasi.length)
})

test("kontribusi hasil dari baseline tidak menggandakan yang sudah tercatat dan total tim tetap unik", () => {
  const baseline = pekanIni.baseline!
  const semua = gabungKontribusi(pekanIni.kontribusi, baseline, pekanIni.selesai)
  const ganda = semua.filter((item) => item.jenis === "hasil")
  const kunci = ganda.map((item) => `${item.picId}:${item.hasilId}`)
  assert.equal(new Set(kunci).size, kunci.length - 1)
  assert.equal(gabungKontribusi(semua, baseline, pekanIni.selesai).length, semua.length)

  const total = totalKontribusiTim(semua)
  const pemenuhan = pemenuhanKomitmen(pekanIni)
  assert.ok(pemenuhan.ada)
  assert.ok(total.hasilUnik >= pemenuhan.pembilang)
  assert.equal(hasilSelesaiUnik(semua, baseline, pekanIni.selesai), pemenuhan.pembilang)
})

test("konfirmasi selesai menambah kontribusi hasil, tetapi konfirmasi setelah Jumat tidak", () => {
  const baseline = pekanIni.baseline!
  const belum = baseline.komitmen.find((item) => item.picId === "bagas" && item.selesaiPada === null)!
  const sebelum = gabungKontribusi(pekanIni.kontribusi, baseline, pekanIni.selesai)
  const sesudahJumat = gabungKontribusi(
    pekanIni.kontribusi,
    tandaiSelesai(baseline, belum.id, "2026-12-04T10:00:00Z"),
    pekanIni.selesai,
  )
  assert.equal(sesudahJumat.length, sebelum.length + 1)
  assert.ok(sesudahJumat.some((item) => item.hasilId === belum.id && item.picId === "bagas"))

  const terlambat = gabungKontribusi(
    pekanIni.kontribusi,
    tandaiSelesai(baseline, belum.id, "2026-12-05T03:00:00Z"),
    pekanIni.selesai,
  )
  assert.equal(terlambat.length, sebelum.length)
  assert.deepEqual(kontribusiHasilDariBaseline(null, pekanIni.selesai), [])
})

test("konfirmasi dihitung masuk pekan hanya bila sebelum akhir Jumat WIB", () => {
  assert.equal(selesaiDalamPekan("2026-12-04", "2026-12-04T16:59:59Z"), true)
  assert.equal(selesaiDalamPekan("2026-12-04", "2026-12-04T17:00:00Z"), false)
  assert.equal(selesaiDalamPekan("2026-11-27", "2026-12-02T02:32:00Z"), false)
  assert.equal(selesaiDalamPekan("2026-11-27", null), false)
})

test("status KPI membaca arah target dan aktual yang belum ada", () => {
  assert.equal(statusKpi({ target: 90, aktual: 85, arah: "naik" }), "belum-tercapai")
  assert.equal(statusKpi({ target: 70, aktual: 75, arah: "naik" }), "tercapai")
  assert.equal(statusKpi({ target: 8, aktual: 6, arah: "turun" }), "tercapai")
  assert.equal(statusKpi({ target: 8, aktual: 9, arah: "turun" }), "belum-tercapai")
  assert.equal(statusKpi({ target: 0, aktual: null, arah: "turun" }), "belum-tersedia")
  assert.equal(statusKpi({ target: 0, aktual: 0, arah: "turun" }), "tercapai")
})

test("waktu tunggu blocker dihitung dari histori transisi sampai sekarang", () => {
  const atl109 = pekanIni.blocker.find((item) => item.tiket === "ATL-109")!
  const hasil = waktuTungguBlocker(atl109, SEKARANG)
  assert.equal(hasil.jenis, "riwayat")
  if (hasil.jenis !== "riwayat") return
  assert.equal(hasil.menit, 2842)
  assert.equal(hasil.berlangsung, true)
  assert.equal(hasil.selesai, null)
  assert.equal(hasil.sumber, "jira")
  assert.equal(formatDurasi(hasil.menit), "1 hari 23 jam")
})

test("blocker yang sudah berjalan lagi berhenti dihitung pada transisi keluar", () => {
  const atl121 = pekanIni.blocker.find((item) => item.tiket === "ATL-121")!
  const hasil = waktuTungguBlocker(atl121, SEKARANG)
  assert.equal(hasil.jenis, "riwayat")
  if (hasil.jenis !== "riwayat") return
  assert.equal(hasil.menit, 29 * 60 + 30)
  assert.equal(hasil.berlangsung, false)
  assert.equal(hasil.selesai, "2026-12-01T08:00:00Z")
  assert.equal(formatDurasi(hasil.menit), "1 hari 5 jam")
})

test("waktu blocker yang dikonfirmasi ikut dihitung dan dibatasi sampai Jumat pada minggu lalu", () => {
  const lnt190 = pekanLalu.blocker.find((item) => item.tiket === "LNT-190")!
  const sampai = acuanWaktu(pekanLalu.selesai, SEKARANG)
  const hasil = waktuTungguBlocker(lnt190, sampai)
  assert.equal(hasil.jenis, "riwayat")
  if (hasil.jenis !== "riwayat") return
  assert.equal(hasil.sumber, "dikonfirmasi")
  assert.equal(hasil.menit, 10 * 60)
})

test("acuan waktu minggu berjalan adalah sekarang, minggu lalu adalah akhir Jumat", () => {
  assert.equal(acuanWaktu(pekanIni.selesai, SEKARANG).toISOString(), SEKARANG.toISOString())
  assert.equal(acuanWaktu(pekanLalu.selesai, SEKARANG).toISOString(), "2026-11-27T17:00:00.000Z")
})

test("tanpa histori transisi blocker menampilkan status dan waktu observasi pertama", () => {
  const snj312 = pekanIni.blocker.find((item) => item.tiket === "SNJ-312")!
  assert.deepEqual(waktuTungguBlocker(snj312, SEKARANG), {
    jenis: "observasi",
    status: "blocked",
    terobservasiPada: "2026-12-01T02:15:00Z",
  })
})

test("histori tanpa status Blocked jatuh ke status dan waktu observasi", () => {
  const dasar = pekanIni.blocker[0]!
  const hasil = waktuTungguBlocker(
    { ...dasar, riwayat: { sumber: "jira", transisi: [{ status: "berjalan", pada: "2026-11-30T03:00:00Z" }] } },
    SEKARANG,
  )
  assert.equal(hasil.jenis, "observasi")
})

test("beberapa periode Blocked dijumlahkan", () => {
  const dasar = pekanIni.blocker[0]!
  const hasil = waktuTungguBlocker(
    {
      ...dasar,
      riwayat: {
        sumber: "jira",
        transisi: [
          { status: "blocked", pada: "2026-12-01T00:00:00Z" },
          { status: "berjalan", pada: "2026-12-01T02:00:00Z" },
          { status: "blocked", pada: "2026-12-01T10:00:00Z" },
          { status: "berjalan", pada: "2026-12-01T11:30:00Z" },
        ],
      },
    },
    SEKARANG,
  )
  assert.equal(hasil.jenis, "riwayat")
  if (hasil.jenis !== "riwayat") return
  assert.equal(hasil.menit, 3 * 60 + 30)
  assert.equal(hasil.mulai, "2026-12-01T00:00:00Z")
  assert.equal(hasil.berlangsung, false)
})

test("durasi diformat dalam menit, jam, dan hari", () => {
  assert.equal(formatDurasi(45), "45 menit")
  assert.equal(formatDurasi(125), "2 jam")
  assert.equal(formatDurasi(24 * 60), "1 hari")
  assert.equal(formatDurasi(3 * 24 * 60 + 5 * 60), "3 hari 5 jam")
})

test("standup yang parsial di sumber sinkron tampil sebagai data belum lengkap", () => {
  assert.equal(pumble.state, "parsial")
  for (const review of [pekanIni, pekanLalu]) {
    const hasil = kelengkapanStandup(pumble, review, HARI_INI)
    assert.equal(hasil.lengkap, false)
    assert.equal(hasil.state, "parsial")
  }
})

test("standup yang belum pernah ditarik atau ditarik sebelum minggu dimulai belum sinkron", () => {
  const belumPernah = kelengkapanStandup({ state: null, berhasilPada: null }, pekanIni, HARI_INI)
  assert.equal(belumPernah.lengkap, false)
  assert.equal(belumPernah.state, "belum-sinkron")

  const terlalu = kelengkapanStandup({ state: null, berhasilPada: "2026-11-29T10:00:00Z" }, pekanIni, HARI_INI)
  assert.equal(terlalu.lengkap, false)
  assert.equal(terlalu.state, "belum-sinkron")
})

test("sumber sehat yang terakhir ditarik sebelum hari yang ditinjau tetap belum lengkap", () => {
  const seninPagi = { state: null, berhasilPada: "2026-11-30T02:00:00Z" }
  const hariJumat = kelengkapanStandup(seninPagi, pekanIni, "2026-12-04")
  assert.equal(hariJumat.lengkap, false)
  assert.equal(hariJumat.state, "belum-sinkron")
  assert.match(hariJumat.alasan, /30 Nov 2026/)
  assert.match(hariJumat.alasan, /4 Des 2026/)

  const kemarin = kelengkapanStandup({ state: null, berhasilPada: "2026-12-01T02:00:00Z" }, pekanIni, HARI_INI)
  assert.equal(kemarin.lengkap, false)
  assert.equal(kemarin.state, "belum-sinkron")

  const pekanSelesaiSenin = kelengkapanStandup(
    { state: null, berhasilPada: "2026-11-23T02:00:00Z" },
    pekanLalu,
    HARI_INI,
  )
  assert.equal(pekanSelesaiSenin.lengkap, false)
  assert.equal(pekanSelesaiSenin.state, "belum-sinkron")
})

test("standup minggu selesai lengkap bila ditarik pada Jumat atau sesudahnya dan sumber sehat", () => {
  const jumatPagi = { state: null, berhasilPada: "2026-11-27T02:00:00Z" }
  assert.equal(kelengkapanStandup(jumatPagi, pekanLalu, HARI_INI).lengkap, true)
  assert.equal(
    kelengkapanStandup({ state: null, berhasilPada: "2026-12-02T01:10:00Z" }, pekanLalu, HARI_INI).lengkap,
    true,
  )
  assert.equal(kelengkapanStandup({ state: "parsial", berhasilPada: "2026-12-02T01:10:00Z" }, pekanLalu, HARI_INI).lengkap, false)
})

test("minggu yang belum dimulai tidak dianggap tanpa kontribusi tetapi belum ada data", () => {
  const hasil = kelengkapanStandup({ state: null, berhasilPada: "2026-12-02T01:10:00Z" }, pekanDepan, HARI_INI)
  assert.equal(hasil.lengkap, false)
  assert.equal(hasil.state, "kosong")
})

test("standup lengkap hanya bila sumber sehat dan sudah ditarik sampai hari yang ditinjau", () => {
  const hasil = kelengkapanStandup({ state: null, berhasilPada: "2026-12-02T01:10:00Z" }, pekanIni, HARI_INI)
  assert.deepEqual(hasil.lengkap, true)
  assert.equal(hasil.state, null)
  assert.equal(kelengkapanStandup({ state: "offline", berhasilPada: "2026-12-02T01:10:00Z" }, pekanIni, HARI_INI).state, "offline")
  assert.equal(kelengkapanStandup({ state: "gagal", berhasilPada: "2026-12-02T01:10:00Z" }, pekanIni, HARI_INI).lengkap, false)
})

test("status minggu mengikuti tanggal hari ini", () => {
  assert.equal(statusPekan(pekanDepan, HARI_INI), "mendatang")
  assert.equal(statusPekan(pekanIni, HARI_INI), "berjalan")
  assert.equal(statusPekan(pekanLalu, HARI_INI), "selesai")
  assert.equal(statusPekan(pekanIni, "2026-12-04"), "berjalan")
  assert.equal(statusPekan(pekanIni, "2026-12-05"), "selesai")
})

test("status komitmen membedakan selesai, menunggu konfirmasi, tertunda, jadwal ulang, dan batal", () => {
  const { komitmen } = pekanIni.baseline!
  const status = (nomor: number) =>
    statusKomitmen(
      komitmen.find((item) => item.id === `kmt-2026-11-30-${String(nomor).padStart(2, "0")}`)!,
      pekanIni.perubahan,
      HARI_INI,
    )
  assert.equal(status(2), "selesai")
  assert.equal(status(20), "menunggu-konfirmasi")
  assert.equal(status(12), "tertunda")
  assert.equal(status(4), "dijadwal-ulang")
  assert.equal(status(21), "dibatalkan")
  assert.equal(status(1), "belum-selesai")
})

test("tenggat efektif memakai tanggal jadwal ulang", () => {
  const k4 = pekanIni.baseline!.komitmen.find((item) => item.id === "kmt-2026-11-30-04")!
  assert.equal(k4.tenggat, "2026-12-04")
  assert.equal(tenggatEfektif(k4, pekanIni.perubahan), "2026-12-08")
})

test("konfirmasi alasan mengisi alasan, waktu, dan label catatan manual", () => {
  const menunggu = pekanIni.perubahan.find((item) => item.dikonfirmasiPada === null)!
  assert.equal(menunggu.alasan, null)
  assert.equal(menunggu.bukti, "menunggu")
  const hasil = konfirmasiAlasan(pekanIni.perubahan, menunggu.id, "Permintaan tim komersial.", "2026-12-02T02:32:00Z")
  const diperbarui = hasil.find((item) => item.id === menunggu.id)!
  assert.equal(diperbarui.alasan, "Permintaan tim komersial.")
  assert.equal(diperbarui.dikonfirmasiPada, "2026-12-02T02:32:00Z")
  assert.equal(diperbarui.bukti, "manual")
  assert.equal(hasil.length, pekanIni.perubahan.length)
})

test("tiga label bukti tersedia dengan teks Indonesia", () => {
  assert.deepEqual(
    Object.values(buktiMeta).map((meta) => meta.label),
    ["Bukti sumber", "Catatan manual", "Menunggu konfirmasi"],
  )
})

const baris = (ubah: Partial<BarisBaseline> = {}): BarisBaseline => ({
  uid: "b1",
  sertakan: true,
  picId: "bagas",
  hasil: "Uji beban portal selesai",
  tenggat: "2026-12-08",
  tiket: "ATL-121",
  ...ubah,
})

test("tiket diurai dari teks, disatukan, dan dijadikan huruf besar", () => {
  assert.deepEqual(uraiTiket("atl-121, ATL-122  atl-121;snj-9"), ["ATL-121", "ATL-122", "SNJ-9"])
  assert.deepEqual(uraiTiket("  "), [])
})

test("validasi baris baseline memeriksa hasil, tenggat dalam minggu, dan format tiket", () => {
  assert.deepEqual(validasiBaris(baris(), pekanDepan), {})
  assert.deepEqual(Object.keys(validasiBaris(baris({ hasil: "  " }), pekanDepan)), ["hasil"])
  assert.deepEqual(Object.keys(validasiBaris(baris({ tenggat: "" }), pekanDepan)), ["tenggat"])
  assert.match(validasiBaris(baris({ tenggat: "2026-12-14" }), pekanDepan).tenggat!, /antara 7 Des 2026 dan 11 Des 2026/)
  assert.match(validasiBaris(baris({ tiket: "ATL121, ATL-1" }), pekanDepan).tiket!, /ATL121/)
  assert.deepEqual(validasiBaris(baris({ tiket: "" }), pekanDepan), {})
})

test("usulan baseline mengambil action aktif yang deadline-nya jatuh dalam minggu", () => {
  const usulan = usulanBaseline(actions, pekanDepan).map((item) => item.key).sort()
  assert.deepEqual(usulan, [
    "ATL-121", "ATL-127", "BNT-401", "BNT-412", "LNT-204", "LNT-215", "SNJ-298", "SNJ-302", "SNJ-305",
  ])
  assert.ok(usulanBaseline(actions, pekanDepan).every((item) => item.status !== "selesai"))
})

test("merekam baseline membuat indikator pemenuhan muncul dengan penyebut dari baris yang dipilih", () => {
  assert.deepEqual(pemenuhanKomitmen(pekanDepan), { ada: false })
  const baseline = rekamBaseline(
    [
      baris({ uid: "a" }),
      baris({ uid: "b", picId: "laksmi", hasil: "Dokumentasi integrasi selesai", tenggat: "2026-12-11", tiket: "ATL-127" }),
      baris({ uid: "c", sertakan: false, hasil: "Tidak dipilih" }),
    ],
    pekanDepan,
    SEKARANG,
    projects,
  )
  assert.ok(baseline)
  assert.equal(baseline.direkamPada, SEKARANG.toISOString())
  assert.equal(baseline.komitmen.length, 2)
  assert.deepEqual(baseline.komitmen.map((item) => item.id), ["kmt-2026-12-07-01", "kmt-2026-12-07-02"])
  assert.equal(baseline.komitmen[0]!.projectId, "atlas")
  assert.equal(baseline.komitmen[0]!.selesaiPada, null)
  assert.deepEqual(pemenuhanKomitmen({ selesai: pekanDepan.selesai, baseline }), {
    ada: true,
    pembilang: 0,
    penyebut: 2,
    persen: 0,
  })
})

test("merekam tanpa baris yang dipilih tidak membuat baseline", () => {
  assert.equal(rekamBaseline([baris({ sertakan: false })], pekanDepan, SEKARANG, projects), null)
  assert.equal(rekamBaseline([], pekanDepan, SEKARANG, projects), null)
})

test("tiket dengan awalan proyek tidak dikenal tidak diberi proyek", () => {
  const baseline = rekamBaseline([baris({ tiket: "ZZZ-1" }), baris({ tiket: "" })], pekanDepan, SEKARANG, projects)!
  assert.deepEqual(baseline.komitmen.map((item) => item.projectId), [null, null])
  const rincian = pemenuhanPerProyek({ selesai: pekanDepan.selesai, baseline }, projects)
  assert.equal(rincian.at(-1)!.projectId, null)
  assert.equal(rincian.at(-1)!.penyebut, 2)
})

test("formulir retro dibandingkan menurut teks dan label bukti", () => {
  const dasar = pekanIni.form
  assert.equal(formSama(dasar, { ...dasar }), true)
  assert.equal(formSama(dasar, { ...dasar, kendala: { ...dasar.kendala, teks: dasar.kendala.teks + "." } }), false)
  assert.equal(formSama(dasar, { ...dasar, kendala: { ...dasar.kendala, bukti: "menunggu" } }), false)
})

test("integritas fixture: id unik, rujukan valid, dan tidak ada waktu setelah sekarang", () => {
  const ids = new Set<string>()
  for (const review of pekanRetro) {
    for (const item of review.baseline?.komitmen ?? []) {
      assert.equal(ids.has(item.id), false, item.id)
      ids.add(item.id)
      assert.ok(item.tenggat >= review.mulai && item.tenggat <= review.selesai, item.id)
    }
    const komitmenIds = new Set(review.baseline?.komitmen.map((item) => item.id))
    for (const item of review.perubahan) {
      if (item.komitmenId !== null) assert.ok(komitmenIds.has(item.komitmenId), item.id)
      if (item.jenis === "tambahan") assert.equal(item.komitmenId, null)
      assert.equal(item.dikonfirmasiPada === null, item.bukti === "menunggu", item.id)
    }
    const asalHasil = new Set([...komitmenIds, ...review.perubahan.map((item) => item.id)])
    for (const item of review.kontribusi) {
      if (item.hasilId !== null) assert.ok(asalHasil.has(item.hasilId), item.id)
    }
    const waktu = [
      review.baseline?.direkamPada,
      ...(review.baseline?.komitmen.map((item) => item.selesaiPada) ?? []),
      ...review.perubahan.map((item) => item.dikonfirmasiPada),
      ...review.blocker.flatMap((item) => item.riwayat?.transisi.map((t) => t.pada) ?? []),
      ...review.blocker.map((item) => item.terobservasiPada),
      review.formDisimpanPada,
      ...review.tindakLanjut.map((item) => item.diperbaruiPada),
    ].filter((nilai): nilai is string => typeof nilai === "string")
    for (const nilai of waktu) {
      assert.ok(new Date(nilai).getTime() <= SEKARANG.getTime(), `${review.id} ${nilai}`)
    }
  }
})

test("fixture memuat satu minggu berjalan, satu selesai, dan satu tanpa baseline", () => {
  assert.deepEqual(
    pekanRetro.map((item) => [item.id, statusPekan(item, HARI_INI), item.baseline !== null]),
    [
      ["2026-12-07", "mendatang", false],
      ["2026-11-30", "berjalan", true],
      ["2026-11-23", "selesai", true],
    ],
  )
  assert.ok(pekanIni.perubahan.some((item) => item.jenis === "tambahan"))
  assert.ok(pekanIni.perubahan.some((item) => item.jenis === "jadwal-ulang"))
  assert.ok(pekanIni.blocker.some((item) => item.riwayat === null))
  assert.ok(pekanIni.tindakLanjut.some((item) => item.masihTerbuka))
})

test("tindak lanjut retro: selesai, masih terbuka, atau lewat tenggat terhadap hari acuan", () => {
  const item = (masihTerbuka: boolean, tenggat: string) => ({ masihTerbuka, tenggat })
  assert.equal(statusTindakLanjut(item(false, "2026-11-20"), "2026-12-02"), "selesai")
  assert.equal(statusTindakLanjut(item(true, "2026-12-03"), "2026-12-02"), "terbuka")
  assert.equal(statusTindakLanjut(item(true, "2026-12-02"), "2026-12-02"), "terbuka")
  assert.equal(statusTindakLanjut(item(true, "2026-12-01"), "2026-12-02"), "lewat-tenggat")
  assert.equal(hariAcuan(pekanIni, HARI_INI), HARI_INI)
  assert.equal(hariAcuan(pekanLalu, HARI_INI), "2026-11-27")
})

test("waktu pembaruan tindak lanjut adalah waktu terbaru dari datanya, bukan jam bawaan", () => {
  assert.equal(waktuPembaruanTindakLanjut(pekanIni.tindakLanjut), "2026-12-02T01:30:00Z")
  assert.equal(waktuPembaruanTindakLanjut(pekanLalu.tindakLanjut), "2026-11-27T03:30:00Z")
  assert.equal(waktuPembaruanTindakLanjut([]), null)
  for (const review of pekanRetro) {
    for (const item of review.tindakLanjut) {
      assert.ok(item.diperbaruiPada.slice(0, 10) >= item.disepakatiPada, item.id)
    }
  }
})

test("minggu berjalan punya tindak lanjut yang masih terbuka dan yang sudah ada hasil percobaan", () => {
  const acuan = hariAcuan(pekanIni, HARI_INI)
  const status = pekanIni.tindakLanjut.map((item) => statusTindakLanjut(item, acuan))
  assert.ok(status.includes("terbuka"))
  assert.ok(status.includes("selesai"))
  assert.ok(pekanIni.tindakLanjut.some((item) => item.hasil === null))
  assert.ok(pekanIni.tindakLanjut.some((item) => item.pemilikId === "ari"))
})

const sekarangIso = SEKARANG.toISOString()
const acuanIni = hariAcuan(pekanIni, HARI_INI)
const komitmenIni = (nomor: number) => `kmt-2026-11-30-${String(nomor).padStart(2, "0")}`

const draftTl = (ubah: Partial<DraftTindakLanjut> = {}): DraftTindakLanjut => ({
  judul: "Catat asumsi data di setiap tiket baru",
  pemilikId: "taufik",
  tenggat: "2026-12-04",
  percobaan: "Satu paragraf asumsi di tiap tiket pipeline.",
  ...ubah,
})

test("validasi kesepakatan retro: judul, pemilik, tenggat, dan percobaan dicek satu per satu", () => {
  assert.deepEqual(validasiTindakLanjut(draftTl(), pekanIni, acuanIni), {})
  assert.deepEqual(Object.keys(validasiTindakLanjut(draftTl({ judul: "   " }), pekanIni, acuanIni)), ["judul"])
  assert.match(
    validasiTindakLanjut(draftTl({ judul: "x".repeat(maksTeks.judul + 1) }), pekanIni, acuanIni).judul!,
    /maksimal 120/,
  )
  assert.deepEqual(validasiTindakLanjut(draftTl({ judul: "x".repeat(maksTeks.judul) }), pekanIni, acuanIni), {})
  assert.deepEqual(Object.keys(validasiTindakLanjut(draftTl({ pemilikId: "" }), pekanIni, acuanIni)), ["pemilikId"])
  assert.deepEqual(Object.keys(validasiTindakLanjut(draftTl({ pemilikId: "orang-lain" }), pekanIni, acuanIni)), ["pemilikId"])
  assert.deepEqual(validasiTindakLanjut(draftTl({ pemilikId: "ari" }), pekanIni, acuanIni), {})
  assert.deepEqual(Object.keys(validasiTindakLanjut(draftTl({ percobaan: "" }), pekanIni, acuanIni)), ["percobaan"])
  assert.deepEqual(
    Object.keys(validasiTindakLanjut(draftTl({ percobaan: "y".repeat(maksTeks.percobaan + 1) }), pekanIni, acuanIni)),
    ["percobaan"],
  )
})

test("tenggat kesepakatan retro: tanggal yang ada, tidak sebelum hari acuan, dan tidak lebih dari empat minggu setelah pekan", () => {
  const galat = (tenggat: string) => validasiTindakLanjut(draftTl({ tenggat }), pekanIni, acuanIni).tenggat
  assert.equal(galat(""), "Isi tenggat.")
  assert.equal(galat("2026-02-30"), "Isi tenggat.")
  assert.equal(galat("besok"), "Isi tenggat.")
  assert.match(galat("2026-12-01")!, /antara 2 Des 2026 dan 1 Jan 2027/)
  assert.equal(galat("2026-12-02"), undefined)
  assert.equal(galat("2027-01-01"), undefined)
  assert.match(galat("2027-01-02")!, /antara 2 Des 2026/)
})

test("kesepakatan retro baru: catatan manual, disepakati pada hari acuan, dan belum ada hasil", () => {
  const daftar = tambahTindakLanjut(pekanIni.tindakLanjut, draftTl({ judul: "  Catat asumsi  ", percobaan: " Satu paragraf. " }), pekanIni, acuanIni, SEKARANG)!
  assert.equal(daftar.length, pekanIni.tindakLanjut.length + 1)
  assert.deepEqual(daftar.slice(0, -1), pekanIni.tindakLanjut)
  assert.deepEqual(daftar.at(-1), {
    id: "tlr-1130-06",
    judul: "Catat asumsi",
    pemilikId: "taufik",
    tenggat: "2026-12-04",
    percobaan: "Satu paragraf.",
    hasil: null,
    masihTerbuka: true,
    bukti: "manual",
    disepakatiPada: "2026-12-02",
    diperbaruiPada: sekarangIso,
  })
  assert.equal(pekanIni.tindakLanjut.length, 5)
  assert.equal(statusTindakLanjut(daftar.at(-1)!, acuanIni), "terbuka")
  assert.equal(waktuPembaruanTindakLanjut(daftar), sekarangIso)

  const lagi = tambahTindakLanjut(daftar, draftTl({ pemilikId: "ari" }), pekanIni, acuanIni, SEKARANG)!
  assert.equal(new Set(lagi.map((item) => item.id)).size, lagi.length)
  assert.equal(lagi.at(-1)!.id, "tlr-1130-07")
})

test("kesepakatan retro minggu lalu memakai Jumat sebagai hari acuan, minggu tanpa daftar mulai dari nomor satu", () => {
  const acuanLalu = hariAcuan(pekanLalu, HARI_INI)
  assert.equal(acuanLalu, "2026-11-27")
  const daftar = tambahTindakLanjut(pekanLalu.tindakLanjut, draftTl({ tenggat: "2026-12-01" }), pekanLalu, acuanLalu, SEKARANG)!
  assert.equal(daftar.at(-1)!.disepakatiPada, "2026-11-27")
  assert.equal(statusTindakLanjut(daftar.at(-1)!, acuanLalu), "terbuka")

  const acuanDepan = hariAcuan(pekanDepan, HARI_INI)
  const kosong = tambahTindakLanjut([], draftTl({ tenggat: "2026-12-09" }), pekanDepan, acuanDepan, SEKARANG)!
  assert.deepEqual(kosong.map((item) => item.id), ["tlr-1207-01"])
})

test("kesepakatan retro yang tidak valid tidak pernah menjadi data", () => {
  assert.equal(tambahTindakLanjut(pekanIni.tindakLanjut, draftTl({ judul: "" }), pekanIni, acuanIni, SEKARANG), null)
  assert.equal(tambahTindakLanjut(pekanIni.tindakLanjut, draftTl({ tenggat: "2026-12-01" }), pekanIni, acuanIni, SEKARANG), null)
  assert.equal(tambahTindakLanjut(pekanIni.tindakLanjut, draftTl({ pemilikId: "x" }), pekanIni, acuanIni, SEKARANG), null)
})

test("hasil percobaan ditulis atau diubah sebagai catatan manual, tanpa mengubah item lain", () => {
  const sasaran = pekanIni.tindakLanjut.find((item) => item.hasil === null && item.id === "tlr-1130-03")!
  const daftar = simpanHasilTindakLanjut(pekanIni.tindakLanjut, sasaran.id, "  Vendor menjawab Selasa.  ", SEKARANG)!
  const baru = daftar.find((item) => item.id === sasaran.id)!
  assert.equal(baru.hasil, "Vendor menjawab Selasa.")
  assert.equal(baru.bukti, "manual")
  assert.equal(baru.diperbaruiPada, sekarangIso)
  assert.equal(baru.masihTerbuka, sasaran.masihTerbuka)
  assert.deepEqual(daftar.filter((item) => item.id !== sasaran.id), pekanIni.tindakLanjut.filter((item) => item.id !== sasaran.id))

  const diubah = simpanHasilTindakLanjut(daftar, sasaran.id, "Vendor menjawab Rabu.", SEKARANG)!
  assert.equal(diubah.find((item) => item.id === sasaran.id)!.hasil, "Vendor menjawab Rabu.")
})

test("hasil percobaan yang disimpan tanpa perubahan tidak mengganti label bukti atau waktu pembaruan", () => {
  const sumber = pekanIni.tindakLanjut.find((item) => item.hasil !== null && item.bukti === "sumber")!
  const sama = simpanHasilTindakLanjut(pekanIni.tindakLanjut, sumber.id, `  ${sumber.hasil}  `, SEKARANG)!
  assert.deepEqual(sama, pekanIni.tindakLanjut)
  const ubah = simpanHasilTindakLanjut(pekanIni.tindakLanjut, sumber.id, `${sumber.hasil} Lengkap.`, SEKARANG)!
  assert.equal(ubah.find((item) => item.id === sumber.id)!.bukti, "manual")
})

test("hasil percobaan wajib diisi, dibatasi panjangnya, dan harus menunjuk item yang ada", () => {
  const id = pekanIni.tindakLanjut[0]!.id
  assert.equal(validasiHasilTindakLanjut("  "), "Tulis hasil percobaan.")
  assert.match(validasiHasilTindakLanjut("x".repeat(maksTeks.hasil + 1))!, /maksimal 500/)
  assert.equal(validasiHasilTindakLanjut("x".repeat(maksTeks.hasil)), undefined)
  assert.equal(simpanHasilTindakLanjut(pekanIni.tindakLanjut, id, "", SEKARANG), null)
  assert.equal(simpanHasilTindakLanjut(pekanIni.tindakLanjut, "tidak-ada", "Hasil", SEKARANG), null)
})

test("menutup dan membuka kembali tindak lanjut mengubah status lewat statusTindakLanjut", () => {
  const daftar = pekanIni.tindakLanjut.map((item) => (item.id === "tlr-1130-03" ? { ...item, tenggat: "2026-12-01" } : item))
  const sasaran = daftar.find((item) => item.id === "tlr-1130-03")!
  assert.equal(statusTindakLanjut(sasaran, acuanIni), "lewat-tenggat")

  const ditutup = tutupTindakLanjut(daftar, sasaran.id, SEKARANG)
  const item = ditutup.find((nilai) => nilai.id === sasaran.id)!
  assert.equal(item.masihTerbuka, false)
  assert.equal(item.bukti, "manual")
  assert.equal(item.diperbaruiPada, sekarangIso)
  assert.equal(statusTindakLanjut(item, acuanIni), "selesai")

  const dibuka = bukaKembaliTindakLanjut(ditutup, sasaran.id, SEKARANG).find((nilai) => nilai.id === sasaran.id)!
  assert.equal(dibuka.masihTerbuka, true)
  assert.equal(statusTindakLanjut(dibuka, acuanIni), "lewat-tenggat")
  assert.deepEqual(ditutup.filter((nilai) => nilai.id !== sasaran.id), daftar.filter((nilai) => nilai.id !== sasaran.id))
})

test("menutup atau membuka kembali dua kali tidak mengubah apa pun pada langkah kedua", () => {
  const sekali = tutupTindakLanjut(pekanIni.tindakLanjut, "tlr-1130-01", SEKARANG)
  assert.deepEqual(tutupTindakLanjut(sekali, "tlr-1130-01", new Date("2026-12-02T03:00:00Z")), sekali)
  const sudahTutup = pekanIni.tindakLanjut.find((item) => !item.masihTerbuka)!
  assert.deepEqual(tutupTindakLanjut(pekanIni.tindakLanjut, sudahTutup.id, SEKARANG), pekanIni.tindakLanjut)
  assert.deepEqual(bukaKembaliTindakLanjut(pekanIni.tindakLanjut, "tlr-1130-01", SEKARANG), pekanIni.tindakLanjut)
})

const baselineIni = pekanIni.baseline!
const denganPerubahan = (perubahan: PerubahanScope[]): WeeklyReview => ({ ...pekanIni, perubahan })
const draftScope = (ubah: Partial<DraftPerubahan> = {}): DraftPerubahan => ({
  jenis: "tambahan",
  judul: "Dokumentasi API untuk mitra baru",
  picId: "laksmi",
  tiket: "ATL-140",
  komitmenId: "",
  tenggat: "2026-12-11",
  alasan: "Mitra meminta dokumentasi lebih awal.",
  ...ubah,
})
const galatScope = (ubah: Partial<DraftPerubahan>, perubahan: readonly PerubahanScope[] = pekanIni.perubahan) =>
  validasiPerubahan(draftScope(ubah), baselineIni, perubahan, pekanIni)

test("validasi tambahan: judul, PIC, tiket, tenggat, dan alasan", () => {
  assert.deepEqual(galatScope({}), {})
  assert.deepEqual(Object.keys(galatScope({ judul: " " })), ["judul"])
  assert.deepEqual(Object.keys(galatScope({ picId: "ari" })), ["picId"])
  assert.deepEqual(Object.keys(galatScope({ picId: "" })), ["picId"])
  assert.deepEqual(galatScope({ tiket: "" }), {})
  assert.match(galatScope({ tiket: "ATL140" }).tiket!, /ATL140/)
  assert.match(galatScope({ tiket: "ATL-121" }).tiket!, /ATL-121 sudah ada di baseline/)
  assert.match(galatScope({ tiket: "ATL-1, ".repeat(30) }).tiket!, /maksimal 100/)
  const tambahanAda = pekanIni.perubahan.find((item) => item.jenis === "tambahan" && item.tiket.length > 0)!
  assert.match(galatScope({ tiket: tambahanAda.tiket[0]!.toLowerCase() }).tiket!, new RegExp(`${tambahanAda.tiket[0]} sudah tercatat sebagai tambahan`))
  assert.equal(galatScope({ tenggat: "" }).tenggat, "Isi tenggat.")
  assert.equal(galatScope({ tenggat: "2026-11-29" }).tenggat?.startsWith("Tenggat harus antara 30 Nov 2026"), true)
  assert.equal(galatScope({ tenggat: "2026-11-30" }).tenggat, undefined)
  assert.equal(galatScope({ tenggat: "2027-01-02" }).tenggat?.startsWith("Tenggat harus antara"), true)
  assert.deepEqual(Object.keys(galatScope({ alasan: "  " })), ["alasan"])
  assert.deepEqual(Object.keys(galatScope({ alasan: "x".repeat(maksTeks.alasan + 1) })), ["alasan"])
})

test("tiket yang baru dicatat sebagai tambahan tidak bisa dicatat sebagai tambahan lagi", () => {
  const sekali = catatPerubahan(pekanIni.perubahan, draftScope({ tiket: "snj-999, ATL-141" }), baselineIni, pekanIni, SEKARANG)!
  assert.equal(galatScope({ tiket: "SNJ-999" }).tiket, undefined)
  assert.match(galatScope({ tiket: "SNJ-999" }, sekali).tiket!, /SNJ-999 sudah tercatat sebagai tambahan/)
  assert.match(galatScope({ tiket: "ATL-142, ATL-141" }, sekali).tiket!, /^ATL-141 sudah tercatat sebagai tambahan/)
  assert.equal(galatScope({ tiket: "ATL-142" }, sekali).tiket, undefined)
  assert.equal(galatScope({ tiket: "" }, sekali).tiket, undefined)
  assert.equal(catatPerubahan(sekali, draftScope({ tiket: "SNJ-999" }), baselineIni, pekanIni, SEKARANG), null)
  const tanpaTiket = catatPerubahan(sekali, draftScope({ judul: "Tanpa tiket", tiket: "" }), baselineIni, pekanIni, SEKARANG)!
  assert.equal(catatPerubahan(tanpaTiket, draftScope({ judul: "Tanpa tiket lagi", tiket: "" }), baselineIni, pekanIni, SEKARANG)!.length, tanpaTiket.length + 1)
})

test("hanya bidang yang dipakai jenisnya yang divalidasi", () => {
  const sisa = { judul: "", picId: "", tiket: "XX", tenggat: "" }
  assert.deepEqual(galatScope({ ...sisa, jenis: "pembatalan", komitmenId: komitmenIni(1) }), {})
  assert.deepEqual(Object.keys(galatScope({ ...sisa, jenis: "jadwal-ulang", komitmenId: komitmenIni(1) })), ["tenggat"])
  assert.deepEqual(Object.keys(galatScope({ jenis: "pembatalan", komitmenId: "" })), ["komitmenId"])
  assert.deepEqual(Object.keys(galatScope({ jenis: "jadwal-ulang", komitmenId: "kmt-tidak-ada" })), ["komitmenId"])
})

test("komitmen tidak bisa dibatalkan dua kali, yang dibatalkan tidak bisa dijadwal ulang, dan yang selesai tidak bisa dibatalkan", () => {
  const dibatalkan = komitmenIni(21)
  const selesai = komitmenIni(2)
  assert.equal(galatScope({ jenis: "pembatalan", komitmenId: dibatalkan }).komitmenId, "Komitmen ini sudah dibatalkan.")
  assert.equal(
    galatScope({ jenis: "jadwal-ulang", komitmenId: dibatalkan, tenggat: "2026-12-09" }).komitmenId,
    "Komitmen yang dibatalkan tidak bisa dijadwal ulang.",
  )
  assert.equal(
    galatScope({ jenis: "pembatalan", komitmenId: selesai }).komitmenId,
    "Komitmen yang sudah dikonfirmasi selesai tidak bisa dibatalkan.",
  )
  assert.match(galatScope({ jenis: "jadwal-ulang", komitmenId: selesai, tenggat: "2026-12-09" }).komitmenId!, /tidak perlu dijadwal ulang/)
  for (const [jenis, komitmenId] of [["pembatalan", dibatalkan], ["pembatalan", selesai], ["jadwal-ulang", dibatalkan]] as const) {
    assert.equal(catatPerubahan(pekanIni.perubahan, draftScope({ jenis, komitmenId, tenggat: "2026-12-09" }), baselineIni, pekanIni, SEKARANG), null)
  }
})

test("komitmen yang baru dibatalkan langsung tidak bisa dibatalkan lagi atau dijadwal ulang", () => {
  const sekali = catatPerubahan(pekanIni.perubahan, draftScope({ jenis: "pembatalan", komitmenId: komitmenIni(1) }), baselineIni, pekanIni, SEKARANG)!
  assert.equal(validasiPerubahan(draftScope({ jenis: "pembatalan", komitmenId: komitmenIni(1) }), baselineIni, sekali, pekanIni).komitmenId, "Komitmen ini sudah dibatalkan.")
  assert.equal(catatPerubahan(sekali, draftScope({ jenis: "jadwal-ulang", komitmenId: komitmenIni(1), tenggat: "2026-12-09" }), baselineIni, pekanIni, SEKARANG), null)
  assert.ok(!komitmenBisaDiubah(baselineIni, sekali).some((item) => item.id === komitmenIni(1)))
})

test("komitmen yang dikonfirmasi selesai keluar dari pilihan pembatalan dan jadwal ulang", () => {
  const sebelum = komitmenBisaDiubah(baselineIni, pekanIni.perubahan)
  assert.ok(sebelum.every((item) => item.selesaiPada === null))
  assert.ok(!sebelum.some((item) => item.id === komitmenIni(21)))
  assert.ok(sebelum.some((item) => item.id === komitmenIni(1)))
  const sesudahSelesai = komitmenBisaDiubah(tandaiSelesai(baselineIni, komitmenIni(1), sekarangIso), pekanIni.perubahan)
  assert.equal(sesudahSelesai.length, sebelum.length - 1)
})

test("tanpa baseline tidak ada perubahan scope yang bisa dicatat", () => {
  assert.equal(catatPerubahan([], draftScope({ tiket: "" }), null, pekanDepan, SEKARANG), null)
  assert.equal(catatPerubahan(pekanDepan.perubahan, draftScope({ tiket: "", tenggat: "2026-12-09" }), pekanDepan.baseline, pekanDepan, SEKARANG), null)
})

test("tambahan baru tidak mengubah penyebut maupun pembilang pemenuhan komitmen", () => {
  const sebelum = pemenuhanKomitmen(pekanIni)
  const perubahan = catatPerubahan(pekanIni.perubahan, draftScope(), baselineIni, pekanIni, SEKARANG)!
  const tambahan = perubahan.at(-1)!
  assert.deepEqual(tambahan, {
    id: "scp-1130-07",
    jenis: "tambahan",
    picId: "laksmi",
    judul: "Dokumentasi API untuk mitra baru",
    tiket: ["ATL-140"],
    komitmenId: null,
    tenggatLama: null,
    tenggat: "2026-12-11",
    alasan: "Mitra meminta dokumentasi lebih awal.",
    dikonfirmasiPada: sekarangIso,
    bukti: "manual",
  })
  assert.deepEqual(pemenuhanKomitmen(denganPerubahan(perubahan)), sebelum)
  assert.deepEqual(pemenuhanPerProyek(denganPerubahan(perubahan), projects), pemenuhanPerProyek(pekanIni, projects))
  assert.ok(sebelum.ada && sebelum.penyebut === 24)
  assert.equal(kelompokPerubahan(perubahan).tambahan.length, kelompokPerubahan(pekanIni.perubahan).tambahan.length + 1)
  assert.equal(pekanIni.perubahan.length, 6)
})

test("pembatalan baru berefek seperti baris pembatalan fixture: dibatalkan, tetap di penyebut, tenggat semula tersimpan", () => {
  const perubahan = catatPerubahan(pekanIni.perubahan, draftScope({ jenis: "pembatalan", komitmenId: komitmenIni(1), alasan: "Mitra menunda kontrak." }), baselineIni, pekanIni, SEKARANG)!
  assert.deepEqual(perubahan.at(-1), {
    id: "scp-1130-07",
    jenis: "pembatalan",
    picId: "sekar",
    judul: "Kontrak API pembayaran mitra siap ditandatangani",
    tiket: ["ATL-118"],
    komitmenId: komitmenIni(1),
    tenggatLama: "2026-12-04",
    tenggat: null,
    alasan: "Mitra menunda kontrak.",
    dikonfirmasiPada: sekarangIso,
    bukti: "manual",
  })
  const komitmen = baselineIni.komitmen.find((item) => item.id === komitmenIni(1))!
  assert.equal(statusKomitmen(komitmen, pekanIni.perubahan, HARI_INI), "belum-selesai")
  assert.equal(statusKomitmen(komitmen, perubahan, HARI_INI), "dibatalkan")
  assert.deepEqual(pemenuhanKomitmen(denganPerubahan(perubahan)), pemenuhanKomitmen(pekanIni))
  const fixture = pekanIni.perubahan.find((item) => item.jenis === "pembatalan")!
  assert.deepEqual(Object.keys(perubahan.at(-1)!).sort(), Object.keys(fixture).sort())
})

test("jadwal ulang baru memindahkan tenggat efektif, menyimpan tenggat lama, dan tetap di penyebut", () => {
  const perubahan = catatPerubahan(pekanIni.perubahan, draftScope({ jenis: "jadwal-ulang", komitmenId: komitmenIni(1), tenggat: "2026-12-09", alasan: "Menunggu mitra." }), baselineIni, pekanIni, SEKARANG)!
  const baru = perubahan.at(-1)!
  assert.equal(baru.jenis, "jadwal-ulang")
  assert.equal(baru.tenggatLama, "2026-12-04")
  assert.equal(baru.tenggat, "2026-12-09")
  assert.equal(baru.dikonfirmasiPada, sekarangIso)
  assert.equal(baru.bukti, "manual")
  const komitmen = baselineIni.komitmen.find((item) => item.id === komitmenIni(1))!
  assert.equal(tenggatEfektif(komitmen, perubahan), "2026-12-09")
  assert.equal(komitmen.tenggat, "2026-12-04")
  assert.equal(statusKomitmen(komitmen, perubahan, HARI_INI), "dijadwal-ulang")
  assert.deepEqual(pemenuhanKomitmen(denganPerubahan(perubahan)), pemenuhanKomitmen(pekanIni))
})

test("komitmen yang sudah tertunda kembali ke jadwal ulang saat tenggat barunya belum lewat", () => {
  const tertunda = baselineIni.komitmen.find((item) => item.id === komitmenIni(12))!
  assert.equal(statusKomitmen(tertunda, pekanIni.perubahan, HARI_INI), "tertunda")
  const perubahan = catatPerubahan(pekanIni.perubahan, draftScope({ jenis: "jadwal-ulang", komitmenId: tertunda.id, tenggat: "2026-12-08" }), baselineIni, pekanIni, SEKARANG)!
  assert.equal(statusKomitmen(tertunda, perubahan, HARI_INI), "dijadwal-ulang")
})

test("jadwal ulang kedua memakai tenggat efektif sebagai tenggat lama dan menang atas yang pertama", () => {
  const k4 = baselineIni.komitmen.find((item) => item.id === komitmenIni(4))!
  assert.equal(tenggatEfektif(k4, pekanIni.perubahan), "2026-12-08")
  assert.equal(galatScope({ jenis: "jadwal-ulang", komitmenId: k4.id, tenggat: "2026-12-08" }).tenggat, "Tenggat baru sama dengan tenggat sekarang.")
  const perubahan = catatPerubahan(pekanIni.perubahan, draftScope({ jenis: "jadwal-ulang", komitmenId: k4.id, tenggat: "2026-12-10" }), baselineIni, pekanIni, SEKARANG)!
  assert.equal(perubahan.at(-1)!.tenggatLama, "2026-12-08")
  assert.equal(tenggatEfektif(k4, perubahan), "2026-12-10")
  assert.equal(statusKomitmen(k4, perubahan, HARI_INI), "dijadwal-ulang")
})

test("nomor perubahan baru tidak menabrak yang ada dan mulai dari satu di minggu kosong", () => {
  const dua = catatPerubahan(catatPerubahan(pekanIni.perubahan, draftScope(), baselineIni, pekanIni, SEKARANG)!, draftScope({ judul: "Lain", tiket: "" }), baselineIni, pekanIni, SEKARANG)!
  assert.equal(new Set(dua.map((item) => item.id)).size, dua.length)
  assert.equal(dua.at(-1)!.id, "scp-1130-08")
  const baselineDepan = rekamBaseline([baris({ tenggat: "2026-12-08" })], pekanDepan, SEKARANG, projects)!
  const depan = catatPerubahan([], draftScope({ tiket: "ATL-140" }), baselineDepan, pekanDepan, SEKARANG)!
  assert.equal(depan[0]!.id, "scp-1207-01")
})

const blockerIni = (id: string) => pekanIni.blocker.find((item) => item.id === id)!
const snj312 = blockerIni("blk-1130-03")
const draftWaktu = (ubah: Partial<DraftWaktuBlocker> = {}): DraftWaktuBlocker => ({
  mulai: "2026-12-01T09:00",
  selesai: "",
  ...ubah,
})

test("waktu masukan blocker dibaca sebagai WIB dan sekarang ditulis balik sebagai WIB", () => {
  assert.equal(waktuInputWib(SEKARANG), "2026-12-02T09:32")
  assert.equal(waktuInputWib(new Date("2026-12-01T17:00:00Z")), "2026-12-02T00:00")
  const daftar = konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu(), SEKARANG)!
  assert.equal(daftar.find((item) => item.id === snj312.id)!.riwayat!.transisi[0]!.pada, "2026-12-01T02:00:00.000Z")
})

test("validasi waktu blocker: mulai wajib, format valid, tidak setelah sekarang, tidak terlalu lama", () => {
  const sudahBerjalan = { ...snj312, statusSaatIni: "berjalan" } as const
  const galat = (ubah: Partial<DraftWaktuBlocker>) => validasiWaktuBlocker(draftWaktu({ selesai: "2026-12-02T09:00", ...ubah }), sudahBerjalan, SEKARANG)
  assert.deepEqual(galat({}), {})
  assert.equal(galat({ mulai: "" }).mulai, "Isi kapan blocker mulai.")
  assert.equal(galat({ mulai: "2026-12-01" }).mulai, "Waktu mulai tidak valid.")
  assert.equal(galat({ mulai: "2026-12-01T25:00" }).mulai, "Waktu mulai tidak valid.")
  assert.equal(galat({ mulai: "2026-02-30T10:00" }).mulai, "Waktu mulai tidak valid.")
  assert.equal(galat({ mulai: "2026-12-02T09:00" }).mulai, undefined)
  assert.match(galat({ mulai: "2026-12-02T09:33" }).mulai!, /tidak boleh setelah sekarang \(2 Des 2026 09\.32 WIB\)/)
  assert.equal(galat({ mulai: "2026-09-03T09:32" }).mulai, undefined)
  assert.match(galat({ mulai: "2026-09-03T09:31" }).mulai!, /paling awal 3 Sep 2026 09\.32 WIB/)
  assert.match(galat({ mulai: "0001-01-01T00:00" }).mulai!, /paling awal/)
})

test("validasi waktu blocker: selesai tidak sebelum mulai dan tidak setelah sekarang", () => {
  const galat = (ubah: Partial<DraftWaktuBlocker>) => validasiWaktuBlocker(draftWaktu(ubah), snj312, SEKARANG)
  assert.deepEqual(galat({ selesai: "2026-12-01T17:00" }), {})
  assert.deepEqual(galat({ selesai: "2026-12-01T09:00" }), {})
  assert.equal(galat({ selesai: "2026-12-01T08:59" }).selesai, "Waktu selesai tidak boleh sebelum waktu mulai.")
  assert.match(galat({ selesai: "2026-12-02T09:33" }).selesai!, /tidak boleh setelah sekarang/)
  assert.equal(galat({ selesai: "kemarin" }).selesai, "Waktu selesai tidak valid.")
  assert.deepEqual(Object.keys(galat({ mulai: "2026-12-03T09:00", selesai: "2026-12-02T09:00" })), ["mulai", "selesai"])
  assert.deepEqual(Object.keys(galat({ mulai: "2026-12-03T09:00", selesai: "2026-12-03T10:00" })), ["mulai", "selesai"])
  assert.deepEqual(Object.keys(galat({ mulai: "", selesai: "2026-12-01T10:00" })), ["mulai"])
})

test("selesai wajib diisi bila status kini bukan Blocked, supaya waktu tunggu tidak berjalan terus", () => {
  const berjalan = { statusSaatIni: "berjalan", terobservasiPada: snj312.terobservasiPada } as const
  const galat = validasiWaktuBlocker(draftWaktu(), berjalan, SEKARANG)
  assert.match(galat.selesai!, /Status kini bukan Blocked/)
  assert.deepEqual(validasiWaktuBlocker(draftWaktu({ selesai: "2026-12-01T12:00" }), berjalan, SEKARANG), {})
})

test("blocker yang kini Blocked sudah terobservasi Blocked, jadi waktu mulai tidak boleh sesudah observasi pertama", () => {
  assert.equal(snj312.terobservasiPada, "2026-12-01T02:15:00Z")
  assert.deepEqual(batasMulaiBlocker(snj312, SEKARANG), new Date("2026-12-01T02:15:00Z"))
  const galat = (mulai: string) => validasiWaktuBlocker(draftWaktu({ mulai }), snj312, SEKARANG).mulai
  assert.equal(galat("2026-12-01T09:15"), undefined)
  assert.match(galat("2026-12-01T09:16")!, /tidak boleh setelah 1 Des 2026 09\.15 WIB, saat blocker pertama terobservasi/)
  assert.match(galat("2026-12-02T09:00")!, /tidak boleh setelah 1 Des 2026 09\.15 WIB/)
  assert.match(galat("2026-12-02T09:33")!, /tidak boleh setelah sekarang/)
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu({ mulai: "2026-12-02T09:00" }), SEKARANG), null)
  const berjalan = { statusSaatIni: "berjalan", terobservasiPada: snj312.terobservasiPada } as const
  assert.deepEqual(batasMulaiBlocker(berjalan, SEKARANG), SEKARANG)
  assert.equal(validasiWaktuBlocker(draftWaktu({ mulai: "2026-12-02T09:00", selesai: "2026-12-02T09:10" }), berjalan, SEKARANG).mulai, undefined)
})

test("waktu blocker yang dikonfirmasi menjadi riwayat dikonfirmasi dan dihitung oleh waktuTungguBlocker", () => {
  const berlangsung = konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu(), SEKARANG)!
  const baru = berlangsung.find((item) => item.id === snj312.id)!
  assert.equal(baru.bukti, "manual")
  assert.equal(baru.statusSaatIni, "blocked")
  assert.deepEqual(baru.riwayat, { sumber: "dikonfirmasi", transisi: [{ status: "blocked", pada: "2026-12-01T02:00:00.000Z" }] })
  assert.deepEqual(waktuTungguBlocker(baru, SEKARANG), {
    jenis: "riwayat",
    menit: 24 * 60 + 32,
    mulai: "2026-12-01T02:00:00.000Z",
    selesai: null,
    berlangsung: true,
    sumber: "dikonfirmasi",
  })
  assert.equal(pekanIni.blocker.find((item) => item.id === snj312.id)!.riwayat, null)
  assert.deepEqual(berlangsung.filter((item) => item.id !== snj312.id), pekanIni.blocker.filter((item) => item.id !== snj312.id))

  const selesai = konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu({ selesai: "2026-12-01T17:00" }), SEKARANG)!.find((item) => item.id === snj312.id)!
  assert.deepEqual(waktuTungguBlocker(selesai, SEKARANG), {
    jenis: "riwayat",
    menit: 8 * 60,
    mulai: "2026-12-01T02:00:00.000Z",
    selesai: "2026-12-01T10:00:00.000Z",
    berlangsung: false,
    sumber: "dikonfirmasi",
  })
})

test("waktu blocker hanya bisa dikonfirmasi untuk blocker tanpa riwayat Blocked, atau diubah bila dikonfirmasi tangan, dan yang ada", () => {
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, "blk-1130-01", draftWaktu(), SEKARANG), null)
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, "blk-1130-04", draftWaktu(), SEKARANG), null)
  assert.notEqual(konfirmasiWaktuBlocker(pekanIni.blocker, "blk-1130-02", draftWaktu({ mulai: "2026-11-27T15:00" }), SEKARANG), null)
  assert.equal(konfirmasiWaktuBlocker(pekanLalu.blocker, "blk-1123-02", draftWaktu({ mulai: "2026-11-25T10:00", selesai: "2026-11-26T11:00" }), SEKARANG), null)
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, "tidak-ada", draftWaktu(), SEKARANG), null)
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu({ mulai: "2026-12-03T09:00" }), SEKARANG), null)
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu({ selesai: "2026-12-01T08:00" }), SEKARANG), null)
})

test("waktu blocker yang dikonfirmasi tangan bisa dikoreksi dan menggantikan waktu lama, tanpa mengubah blocker lain", () => {
  const dikonfirmasi = konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu({ selesai: "2026-12-01T17:00" }), SEKARANG)!
  const baru = dikonfirmasi.find((item) => item.id === snj312.id)!
  assert.deepEqual(draftWaktuDariRiwayat(baru), { mulai: "2026-12-01T09:00", selesai: "2026-12-01T17:00" })
  assert.deepEqual(draftWaktuDariRiwayat(blockerIni("blk-1130-02")), { mulai: "2026-11-27T14:00", selesai: "" })
  const koreksi = konfirmasiWaktuBlocker(dikonfirmasi, snj312.id, draftWaktu({ mulai: "2026-12-01T08:00" }), SEKARANG)!
  const dikoreksi = koreksi.find((item) => item.id === snj312.id)!
  assert.deepEqual(dikoreksi.riwayat, { sumber: "dikonfirmasi", transisi: [{ status: "blocked", pada: "2026-12-01T01:00:00.000Z" }] })
  assert.equal(dikoreksi.bukti, "manual")
  assert.deepEqual(koreksi.filter((item) => item.id !== snj312.id), pekanIni.blocker.filter((item) => item.id !== snj312.id))
  assert.equal(konfirmasiWaktuBlocker(dikonfirmasi, snj312.id, draftWaktu({ mulai: "2026-12-02T09:00" }), SEKARANG), null)
})

test("waktu blocker yang disimpan tanpa perubahan mengembalikan daftar yang sama persis, termasuk format waktu dan label bukti", () => {
  const diubahTangan = pekanIni.blocker.filter((item) => draftWaktuDariRiwayat(item) !== null)
  assert.ok(diubahTangan.length > 0)
  for (const item of diubahTangan) {
    const sama = konfirmasiWaktuBlocker(pekanIni.blocker, item.id, draftWaktuDariRiwayat(item)!, SEKARANG)!
    assert.equal(JSON.stringify(sama), JSON.stringify(pekanIni.blocker))
  }
  const lama = blockerIni("blk-1130-02")
  const awal = draftWaktuDariRiwayat(lama)!
  const diubah = konfirmasiWaktuBlocker(pekanIni.blocker, lama.id, { ...awal, selesai: "2026-11-27T16:00" }, SEKARANG)!
  assert.notEqual(JSON.stringify(diubah), JSON.stringify(pekanIni.blocker))

  const dikonfirmasi = konfirmasiWaktuBlocker(pekanIni.blocker, snj312.id, draftWaktu({ selesai: "2026-12-01T17:00" }), SEKARANG)!
  const ulang = konfirmasiWaktuBlocker(dikonfirmasi, snj312.id, draftWaktu({ selesai: "2026-12-01T17:00" }), SEKARANG)!
  assert.equal(JSON.stringify(ulang), JSON.stringify(dikonfirmasi))
})

test("waktu blocker tanpa perubahan tetap ditolak bila sudah tidak lolos validasi", () => {
  const lama = blockerIni("blk-1130-02")
  const jauhKemudian = new Date("2027-06-01T00:00:00Z")
  assert.equal(konfirmasiWaktuBlocker(pekanIni.blocker, lama.id, draftWaktuDariRiwayat(lama)!, jauhKemudian), null)
})

test("riwayat dari Jira atau dengan bentuk di luar form tidak bisa dikoreksi lewat form waktu", () => {
  assert.equal(draftWaktuDariRiwayat(blockerIni("blk-1130-01")), null)
  assert.equal(draftWaktuDariRiwayat(snj312), null)
  const kompleks = pekanLalu.blocker.find((item) => item.id === "blk-1123-02")!
  assert.equal(kompleks.riwayat!.sumber, "dikonfirmasi")
  assert.equal(draftWaktuDariRiwayat(kompleks), null)
})

test("blocker tanpa transisi Blocked diperlakukan sebagai hanya status saat ini, dan transisi Jira yang ada tidak hilang saat dikonfirmasi", () => {
  assert.equal(hanyaStatusSaatIni(snj312), true)
  assert.equal(hanyaStatusSaatIni(blockerIni("blk-1130-01")), false)
  const tanpaBlocked: BlockerPekan = { ...snj312, riwayat: { sumber: "jira", transisi: [{ status: "berjalan", pada: "2026-11-30T02:00:00Z" }] } }
  assert.equal(waktuTungguBlocker(tanpaBlocked, SEKARANG).jenis, "observasi")
  assert.equal(hanyaStatusSaatIni(tanpaBlocked), true)
  const daftar = konfirmasiWaktuBlocker([tanpaBlocked], snj312.id, draftWaktu(), SEKARANG)!
  assert.deepEqual(daftar[0]!.riwayat, {
    sumber: "dikonfirmasi",
    transisi: [
      { status: "berjalan", pada: "2026-11-30T02:00:00Z" },
      { status: "blocked", pada: "2026-12-01T02:00:00.000Z" },
    ],
  })
  assert.equal(waktuTungguBlocker(daftar[0]!, SEKARANG).jenis, "riwayat")
})

const draftKontribusi = (ubah: Partial<DraftKontribusi> = {}): DraftKontribusi => ({
  deskripsi: "Sesi tanya jawab dengan tim gerai",
  hasilId: "",
  ...ubah,
})

test("validasi kontribusi di luar Jira: deskripsi wajib dan tautan harus ke hasil baseline", () => {
  assert.deepEqual(validasiKontribusi(draftKontribusi(), baselineIni), {})
  assert.deepEqual(validasiKontribusi(draftKontribusi(), null), {})
  assert.deepEqual(Object.keys(validasiKontribusi(draftKontribusi({ deskripsi: "  " }), baselineIni)), ["deskripsi"])
  assert.deepEqual(Object.keys(validasiKontribusi(draftKontribusi({ deskripsi: "x".repeat(maksTeks.deskripsi + 1) }), baselineIni)), ["deskripsi"])
  assert.deepEqual(validasiKontribusi(draftKontribusi({ hasilId: komitmenIni(13) }), baselineIni), {})
  assert.deepEqual(Object.keys(validasiKontribusi(draftKontribusi({ hasilId: "kmt-tidak-ada" }), baselineIni)), ["hasilId"])
  assert.deepEqual(Object.keys(validasiKontribusi(draftKontribusi({ hasilId: komitmenIni(13) }), null)), ["hasilId"])
})

test("kontribusi di luar Jira baru: catatan manual, tanpa tautan atau menyalin tiket hasil yang dipilih", () => {
  const tanpa = tambahKontribusi(pekanIni.kontribusi, "nirmala", draftKontribusi({ deskripsi: "  Sesi tanya jawab  " }), baselineIni, pekanIni)!
  assert.deepEqual(tanpa.at(-1), {
    id: "ctr-1130-16",
    picId: "nirmala",
    jenis: "luar-jira",
    deskripsi: "Sesi tanya jawab",
    hasilId: null,
    tiket: [],
    bukti: "manual",
  })
  const terkait = tambahKontribusi(tanpa, "nirmala", draftKontribusi({ hasilId: komitmenIni(5) }), baselineIni, pekanIni)!
  assert.deepEqual([terkait.at(-1)!.id, terkait.at(-1)!.hasilId, terkait.at(-1)!.tiket], ["ctr-1130-17", komitmenIni(5), ["ATL-132", "ATL-133"]])
  assert.equal(pekanIni.kontribusi.length, 15)
})

test("kontribusi di luar Jira yang tidak valid tidak pernah menjadi data", () => {
  assert.equal(tambahKontribusi(pekanIni.kontribusi, "nirmala", draftKontribusi({ deskripsi: "" }), baselineIni, pekanIni), null)
  assert.equal(tambahKontribusi(pekanIni.kontribusi, "orang-lain", draftKontribusi(), baselineIni, pekanIni), null)
  assert.equal(tambahKontribusi(pekanIni.kontribusi, "ari", draftKontribusi(), baselineIni, pekanIni), null)
  assert.equal(tambahKontribusi(pekanIni.kontribusi, "nirmala", draftKontribusi({ hasilId: "x" }), baselineIni, pekanIni), null)
})

test("kontribusi kedua satu PIC pada hasil yang sama tidak menggandakan total tim", () => {
  const sebelum = gabungKontribusi(pekanIni.kontribusi, baselineIni, pekanIni.selesai)
  const totalSebelum = totalKontribusiTim(sebelum)
  const selesaiSebelum = hasilSelesaiUnik(sebelum, baselineIni, pekanIni.selesai)
  const punyaTaufik = sebelum.filter((item) => item.picId === "taufik" && item.hasilId === komitmenIni(13)).length
  assert.ok(punyaTaufik >= 2)

  const tambah = (daftar: readonly Kontribusi[], deskripsi: string) =>
    tambahKontribusi(daftar, "taufik", draftKontribusi({ deskripsi, hasilId: komitmenIni(13) }), baselineIni, pekanIni)!
  const satu = tambah(pekanIni.kontribusi, "Pendampingan verifikasi di gerai")
  const dua = tambah(satu, "Dokumentasi langkah verifikasi")
  for (const daftar of [satu, dua]) {
    const gabungan = gabungKontribusi(daftar, baselineIni, pekanIni.selesai)
    assert.deepEqual(totalKontribusiTim(gabungan), totalSebelum)
    assert.equal(hasilSelesaiUnik(gabungan, baselineIni, pekanIni.selesai), selesaiSebelum)
  }
  const gabungDua = gabungKontribusi(dua, baselineIni, pekanIni.selesai)
  assert.equal(gabungDua.filter((item) => item.picId === "taufik" && item.hasilId === komitmenIni(13)).length, punyaTaufik + 2)

  const tanpaTautan = gabungKontribusi(tambahKontribusi(pekanIni.kontribusi, "taufik", draftKontribusi(), baselineIni, pekanIni)!, baselineIni, pekanIni.selesai)
  assert.deepEqual(totalKontribusiTim(tanpaTautan), { hasilUnik: totalSebelum.hasilUnik, kontribusiLain: totalSebelum.kontribusiLain + 1 })
})

test("tampilan individu setelah kontribusi baru tetap berurutan abjad, tanpa skor dan peringkat", () => {
  const sebelum = kontribusiPerPic(pekanIni.kontribusi, pekanIni.kpi, people)
  let daftar: readonly Kontribusi[] = pekanIni.kontribusi
  for (let i = 0; i < 12; i += 1) {
    daftar = tambahKontribusi(daftar, "taufik", draftKontribusi({ deskripsi: `Pekerjaan ${i}` }), baselineIni, pekanIni)!
  }
  const sesudah = kontribusiPerPic(daftar, pekanIni.kpi, people)
  assert.deepEqual(sesudah.map((item) => item.person.id), sebelum.map((item) => item.person.id))
  for (const item of sesudah) assert.deepEqual(Object.keys(item).sort(), ["kosong", "kpi", "perJenis", "person"])
  assert.equal(sesudah.find((item) => item.person.id === "taufik")!.perJenis["luar-jira"].length, 13)
  assert.deepEqual(
    sesudah.filter((item) => item.person.id !== "taufik").map((item) => item.perJenis),
    sebelum.filter((item) => item.person.id !== "taufik").map((item) => item.perJenis),
  )
})

test("kerja yang diketik manual tidak dianggap berasal dari standup", () => {
  const perJenis = (daftar: readonly Kontribusi[], picId: string) =>
    kontribusiPerPic(daftar, pekanIni.kpi, people).find((item) => item.person.id === picId)!.perJenis
  const tanpaStandup = (daftar: readonly Kontribusi[], picId: string) => !adaDariStandup(perJenis(daftar, picId))

  assert.ok(tanpaStandup([], "laksmi"))
  assert.ok(tanpaStandup(pekanIni.kontribusi, "laksmi"))
  const manual = tambahKontribusi(pekanIni.kontribusi, "laksmi", draftKontribusi({ deskripsi: "Sesi pelatihan kasir" }), baselineIni, pekanIni)!
  assert.ok(tanpaStandup(manual, "laksmi"))

  assert.ok(tanpaStandup(pekanIni.kontribusi, "nirmala"), "luar-jira manual dari fixture tidak menyembunyikan peringatan")
  assert.ok(tanpaStandup(pekanIni.kontribusi, "taufik"))
  assert.ok(!tanpaStandup(pekanIni.kontribusi, "sekar"))
  assert.ok(!tanpaStandup(pekanIni.kontribusi, "bagas"))

  const lain = (jenis: Kontribusi["jenis"], bukti: Kontribusi["bukti"]): Kontribusi => ({
    id: `x-${jenis}-${bukti}`, picId: "laksmi", jenis, deskripsi: "x", hasilId: null, tiket: [], bukti,
  })
  assert.ok(!tanpaStandup([lain("review", "sumber")], "laksmi"))
  assert.ok(!tanpaStandup([lain("bantuan", "menunggu")], "laksmi"))
  assert.ok(!tanpaStandup([lain("luar-jira", "sumber")], "laksmi"))
  assert.ok(tanpaStandup([lain("review", "manual"), lain("bantuan", "manual"), lain("luar-jira", "manual")], "laksmi"))
  assert.ok(tanpaStandup([lain("hasil", "sumber")], "laksmi"), "hasil datang dari Jira, bukan standup")
  assert.ok(!tanpaStandup([lain("luar-jira", "manual"), lain("review", "sumber")], "laksmi"))
})

const draftKpi = (ubah: Partial<DraftKpi> = {}): DraftKpi => ({
  nama: "Waktu respons permintaan desain",
  target: "4",
  aktual: "3,5",
  satuan: "jam",
  arah: "turun",
  periode: "30 Nov – 4 Des 2026",
  buktiTeks: "Catatan Ari dari standup 2 Des 2026",
  ...ubah,
})

test("angka KPI dibaca dengan koma atau titik desimal dan menolak yang bukan angka terhingga", () => {
  assert.equal(angkaDariTeks("97,5"), 97.5)
  assert.equal(angkaDariTeks("97.5"), 97.5)
  assert.equal(angkaDariTeks(" 0 "), 0)
  assert.equal(angkaDariTeks("1000000000"), 1_000_000_000)
  for (const salah of ["", "abc", "1e5", "-1", "+1", "1.000.000", "1,2,3", ".5", "5.", "NaN", "Infinity", "1000000001", "97,125", "9".repeat(400)]) {
    assert.equal(angkaDariTeks(salah), null, salah)
  }
  assert.equal(teksDariAngka(97.5), "97,5")
  assert.equal(teksDariAngka(null), "")
  assert.equal(angkaDariTeks(teksDariAngka(0.25)), 0.25)
})

test("validasi KPI memeriksa nama, target, aktual, satuan, arah, periode, dan bukti", () => {
  assert.deepEqual(validasiKpi(draftKpi()), {})
  assert.deepEqual(validasiKpi(draftKpi({ aktual: "" })), {})
  assert.deepEqual(validasiKpi(draftKpi({ target: "0", aktual: "0" })), {})
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ nama: " " }))), ["nama"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ nama: "x".repeat(maksTeks.namaKpi + 1) }))), ["nama"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ target: "" }))), ["target"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ target: "tinggi" }))), ["target"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ aktual: "belum" }))), ["aktual"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ aktual: "Infinity" }))), ["aktual"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ satuan: "" }))), ["satuan"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ satuan: "x".repeat(maksTeks.satuan + 1) }))), ["satuan"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ arah: "" }))), ["arah"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ arah: "datar" }))), ["arah"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ periode: "" }))), ["periode"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ periode: "p".repeat(maksTeks.periode + 1) }))), ["periode"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ buktiTeks: "" }))), ["buktiTeks"])
  assert.deepEqual(Object.keys(validasiKpi(draftKpi({ buktiTeks: "b".repeat(maksTeks.buktiTeks + 1) }))), ["buktiTeks"])
})

test("KPI baru untuk seseorang: catatan manual dengan target, aktual, satuan, periode, dan bukti tersimpan", () => {
  const daftar = simpanKpi(pekanIni.kpi, "bagas", null, draftKpi({ nama: " Waktu respons permintaan desain " }), pekanIni)!
  assert.equal(daftar.length, pekanIni.kpi.length + 1)
  assert.deepEqual(daftar.slice(0, -1), pekanIni.kpi)
  assert.deepEqual(daftar.at(-1), {
    id: "kpi-1130-01",
    picId: "bagas",
    nama: "Waktu respons permintaan desain",
    target: 4,
    aktual: 3.5,
    satuan: "jam",
    arah: "turun",
    periode: "30 Nov – 4 Des 2026",
    buktiTeks: "Catatan Ari dari standup 2 Des 2026",
    bukti: "manual",
  })
  assert.equal(statusKpi(daftar.at(-1)!), "tercapai")
  const lagi = simpanKpi(daftar, "bagas", null, draftKpi({ aktual: "" }), pekanIni)!
  assert.equal(lagi.at(-1)!.id, "kpi-1130-02")
  assert.equal(lagi.at(-1)!.aktual, null)
  assert.equal(statusKpi(lagi.at(-1)!), "belum-tersedia")
  assert.equal(new Set(lagi.map((item) => item.id)).size, lagi.length)
  assert.equal(kontribusiPerPic([], lagi, people).find((item) => item.person.id === "bagas")!.kpi.length, 3)
})

test("KPI yang ada bisa diubah tanpa berpindah orang, dan aktual boleh dikosongkan", () => {
  const sasaran = pekanIni.kpi.find((item) => item.picId === "taufik")!
  const daftar = simpanKpi(pekanIni.kpi, "taufik", sasaran.id, draftKpi({ nama: "Pipeline harian", target: "99", aktual: "", satuan: "%", arah: "naik" }), pekanIni)!
  assert.equal(daftar.length, pekanIni.kpi.length)
  const baru = daftar.find((item) => item.id === sasaran.id)!
  assert.deepEqual(
    [baru.picId, baru.nama, baru.target, baru.aktual, baru.satuan, baru.arah, baru.bukti],
    ["taufik", "Pipeline harian", 99, null, "%", "naik", "manual"],
  )
  assert.equal(statusKpi(baru), "belum-tersedia")
  assert.deepEqual(daftar.filter((item) => item.id !== sasaran.id), pekanIni.kpi.filter((item) => item.id !== sasaran.id))
  assert.equal(sasaran.bukti, "manual")
  const sumber = pekanIni.kpi.find((item) => item.bukti === "sumber")!
  assert.equal(simpanKpi(pekanIni.kpi, sumber.picId, sumber.id, draftKpi(), pekanIni)!.find((item) => item.id === sumber.id)!.bukti, "manual")
})

test("KPI yang disimpan tanpa perubahan nilai tetap berlabel bukti semula", () => {
  const sumber = pekanIni.kpi.find((item) => item.bukti === "sumber")!
  const draft = draftKpi({
    nama: `  ${sumber.nama}  `,
    target: teksDariAngka(sumber.target),
    aktual: teksDariAngka(sumber.aktual),
    satuan: sumber.satuan,
    arah: sumber.arah,
    periode: sumber.periode,
    buktiTeks: sumber.buktiTeks,
  })
  const sama = simpanKpi(pekanIni.kpi, sumber.picId, sumber.id, draft, pekanIni)!
  assert.deepEqual(sama, pekanIni.kpi)
  assert.equal(sama.find((item) => item.id === sumber.id)!.bukti, "sumber")
  const ubah = simpanKpi(pekanIni.kpi, sumber.picId, sumber.id, { ...draft, buktiTeks: `${sumber.buktiTeks} (revisi)` }, pekanIni)!
  assert.equal(ubah.find((item) => item.id === sumber.id)!.bukti, "manual")
  const aktualKosong = simpanKpi(pekanIni.kpi, sumber.picId, sumber.id, { ...draft, aktual: "" }, pekanIni)!
  assert.equal(aktualKosong.find((item) => item.id === sumber.id)!.bukti, "manual")
})

test("KPI yang tidak valid, milik orang lain, atau tidak ada tidak pernah menjadi data", () => {
  const taufik = pekanIni.kpi.find((item) => item.picId === "taufik")!
  assert.equal(simpanKpi(pekanIni.kpi, "taufik", null, draftKpi({ target: "x" }), pekanIni), null)
  assert.equal(simpanKpi(pekanIni.kpi, "taufik", taufik.id, draftKpi({ nama: "" }), pekanIni), null)
  assert.equal(simpanKpi(pekanIni.kpi, "orang-lain", null, draftKpi(), pekanIni), null)
  assert.equal(simpanKpi(pekanIni.kpi, "ari", null, draftKpi(), pekanIni), null)
  assert.equal(simpanKpi(pekanIni.kpi, "bagas", taufik.id, draftKpi(), pekanIni), null)
  assert.equal(simpanKpi(pekanIni.kpi, "taufik", "kpi-tidak-ada", draftKpi(), pekanIni), null)
})
