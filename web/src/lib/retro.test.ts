import assert from "node:assert/strict"
import { test } from "node:test"
import { actions } from "../fixtures/actions.ts"
import { SEKARANG, HARI_INI } from "../fixtures/clock.ts"
import { pekanTerakhir } from "../fixtures/commitments.ts"
import { people } from "../fixtures/people.ts"
import { komitmenProyek, projects } from "../fixtures/projects.ts"
import { pekanRetro } from "../fixtures/retro.ts"
import type { Kontribusi, WeeklyReview } from "../fixtures/retro.ts"
import { sumberSinkron } from "../fixtures/sync.ts"
import {
  acuanWaktu,
  buktiMeta,
  formatDurasi,
  formSama,
  gabungKontribusi,
  hariAcuan,
  hasilSelesaiUnik,
  kelengkapanStandup,
  kelompokPerubahan,
  konfirmasiAlasan,
  kontribusiHasilDariBaseline,
  kontribusiPerPic,
  pemenuhanKomitmen,
  pemenuhanPerProyek,
  rekamBaseline,
  selesaiDalamPekan,
  statusKomitmen,
  statusKpi,
  statusPekan,
  statusTindakLanjut,
  teksProgresKosong,
  TEKS_TANPA_BASELINE,
  TEKS_TANPA_KOMITMEN_PROYEK,
  tandaiSelesai,
  tenggatEfektif,
  totalKontribusiTim,
  uraiTiket,
  usulanBaseline,
  validasiBaris,
  waktuPembaruanBaseline,
  waktuPembaruanTindakLanjut,
  waktuTungguBlocker,
  type BarisBaseline,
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
