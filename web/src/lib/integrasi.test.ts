import assert from "node:assert/strict"
import { test } from "node:test"
import {
  channelPumble,
  emailJira,
  identitasAwal,
  kirimanJira,
  kirimanPumble,
  kodeProyek,
  pesanAwal,
  remoteIntegrasi,
  situsJira,
  stateIntegrasiAwal,
  tiketAwal,
} from "../fixtures/integrations.ts"
import { actions } from "../fixtures/actions.ts"
import { SEKARANG } from "../fixtures/clock.ts"
import { sumberSinkron } from "../fixtures/sync.ts"
import { dataStateMeta } from "./status.ts"
import {
  bisaMulaiSync,
  catatanCakupan,
  cocokkanPesan,
  ekstrakKodeTiket,
  hapusToken,
  hasilDariCakupan,
  hitungTiket,
  hubungkanManual,
  jumlahMenunggu,
  keadaanDariStatus,
  labelStatusSync,
  konfirmasiPemetaan,
  lepasTautanManual,
  mulaiSync,
  ringkasPencocokan,
  selesaiSync,
  selesaikanSync,
  simpanToken,
  teksCakupan,
  ubahPemetaan,
  ujiKoneksi,
  upsertBySourceId,
  validasiCakupan,
  validasiFormKredensial,
  validasiToken,
  type Cakupan,
  type GalatSync,
  type SemuaSync,
  type StateSync,
  type StateIntegrasi,
} from "./integrasi.ts"

const stateSyncAwal = (): StateSync => ({
  status: "idle",
  berhasilPada: null,
  percobaanPada: null,
  cakupan: null,
  galat: null,
})

const TOKEN_BAIK = "tok-contoh-0123456789-abcdef"
const awal = stateIntegrasiAwal
const konteks = { now: SEKARANG, online: true }

function jalankan(state: StateIntegrasi, id: "jira" | "pumble", online = true) {
  const mulai = mulaiSync(state.sync, id, SEKARANG)
  return selesaikanSync({ ...state, sync: mulai.semua }, remoteIntegrasi, id, {
    now: SEKARANG,
    online,
  })
}

test("label status sync parsial sama dengan judul keadaan data parsial", () => {
  assert.equal(labelStatusSync.partial, dataStateMeta.parsial.title)
  assert.equal(labelStatusSync.failed, dataStateMeta.gagal.title)
})

const galatContoh: GalatSync = {
  kode: "token-kedaluwarsa",
  ringkas: "Token kedaluwarsa.",
  langkah: "Buat token baru.",
}

test("kode tiket diambil hanya untuk kode proyek yang dikenal", () => {
  assert.deepEqual(
    ekstrakKodeTiket("Selesai ATL-118 dan LNT-204, XYZ-12 belum dikenal", kodeProyek),
    ["ATL-118", "LNT-204"],
  )
  assert.deepEqual(ekstrakKodeTiket("snj-302 siap, lihat (bnt-401).", kodeProyek), [
    "SNJ-302",
    "BNT-401",
  ])
})

test("kode tiket: duplikat digabung, urutan kemunculan dipertahankan", () => {
  assert.deepEqual(
    ekstrakKodeTiket("LNT-1, ATL-2, LNT-1 lagi, ATL-2", kodeProyek),
    ["LNT-1", "ATL-2"],
  )
})

test("kode tiket: batas kata dihormati, tanpa kecocokan palsu", () => {
  for (const teks of [
    "XATL-118 bukan kode",
    "ATL-118a bukan kode",
    "ATL-0 nomor tidak valid",
    "ATL-1234567 terlalu panjang",
    "ATL 118 tanpa tanda hubung",
    "",
  ]) {
    assert.deepEqual(ekstrakKodeTiket(teks, kodeProyek), [], teks)
  }
  assert.deepEqual(
    ekstrakKodeTiket("lihat https://contoh-tim.atlassian.net/browse/ATL-118.", kodeProyek),
    ["ATL-118"],
  )
  assert.deepEqual(ekstrakKodeTiket("ATL-118", []), [])
})

test("upsert: dua sync atas data identik menghasilkan jumlah record yang sama", () => {
  const pertama = upsertBySourceId(tiketAwal, kirimanJira, (t) => t.id)
  const kedua = upsertBySourceId(pertama.records, kirimanJira, (t) => t.id)
  assert.equal(pertama.records.length, tiketAwal.length + 1)
  assert.equal(kedua.records.length, pertama.records.length)
  assert.deepEqual(kedua.records, pertama.records)
  assert.deepEqual(
    [kedua.ditambah, kedua.diperbarui, kedua.takBerubah],
    [0, 0, kirimanJira.length],
  )
})

test("upsert: tiket atau pesan yang berubah memperbarui record, bukan menambah", () => {
  const hasilTiket = upsertBySourceId(tiketAwal, kirimanJira, (t) => t.id)
  const atl121 = hasilTiket.records.filter((t) => t.key === "ATL-121")
  assert.equal(atl121.length, 1)
  assert.equal(atl121[0]!.status, "In Review")
  assert.equal(hasilTiket.diperbarui, 1)
  assert.equal(hasilTiket.ditambah, 1)

  const hasilPesan = upsertBySourceId(pesanAwal, kirimanPumble, (m) => m.id)
  const pm1004 = hasilPesan.records.filter((m) => m.id === "pm-1004")
  assert.equal(pm1004.length, 1)
  assert.match(pm1004[0]!.teks, /sejak Senin/)
  assert.equal(hasilPesan.diperbarui, 1)
})

test("upsert: urutan awal tetap, rekam baru di akhir, masukan tidak dimutasi", () => {
  const ada = [
    { id: "a", nilai: 1 },
    { id: "b", nilai: 2 },
  ]
  const salinan = structuredClone(ada)
  const masuk = [
    { id: "c", nilai: 3 },
    { id: "a", nilai: 10 },
    { id: "c", nilai: 4 },
  ]
  const hasil = upsertBySourceId(ada, masuk, (r) => r.id)
  assert.deepEqual(hasil.records.map((r) => r.id), ["a", "b", "c"])
  assert.deepEqual(hasil.records.map((r) => r.nilai), [10, 2, 4])
  assert.deepEqual([hasil.ditambah, hasil.diperbarui, hasil.takBerubah], [1, 1, 0])
  assert.deepEqual(ada, salinan)
})

test("sync tidak bisa dimulai saat sumber yang sama masih berjalan", () => {
  const mulai = mulaiSync(awal.sync, "jira", SEKARANG)
  assert.equal(mulai.dimulai, true)
  assert.equal(mulai.semua.jira.status, "running")
  assert.equal(bisaMulaiSync(mulai.semua.jira), false)

  const kedua = mulaiSync(mulai.semua, "jira", SEKARANG)
  assert.equal(kedua.dimulai, false)
  assert.equal(kedua.semua, mulai.semua)
})

test("mesin status: idle ke running ke success, partial, atau failed", () => {
  const dasar: SemuaSync = { jira: stateSyncAwal(), pumble: stateSyncAwal() }
  const jalan = mulaiSync(dasar, "pumble", SEKARANG).semua
  const lengkap: Cakupan = { jenis: "pumble", channelLengkap: 5, channelTerpilih: 5 }
  const sebagian: Cakupan = { jenis: "pumble", channelLengkap: 3, channelTerpilih: 5 }

  assert.equal(selesaiSync(jalan, "pumble", hasilDariCakupan(lengkap), SEKARANG).pumble.status, "success")
  assert.equal(selesaiSync(jalan, "pumble", hasilDariCakupan(sebagian), SEKARANG).pumble.status, "partial")
  const gagal = selesaiSync(jalan, "pumble", { jenis: "failed", galat: galatContoh }, SEKARANG)
  assert.equal(gagal.pumble.status, "failed")
  assert.equal(gagal.pumble.berhasilPada, null)
  assert.deepEqual(gagal.pumble.galat, galatContoh)
})

test("hasil sync yang datang saat sumber tidak berjalan diabaikan", () => {
  const hasil = selesaiSync(
    awal.sync,
    "jira",
    { jenis: "failed", galat: galatContoh },
    SEKARANG,
  )
  assert.equal(hasil, awal.sync)
})

test("kegagalan tidak menghapus sukses terakhir dan cakupan sebelumnya", () => {
  const jalan = mulaiSync(awal.sync, "pumble", SEKARANG).semua
  assert.equal(jalan.pumble.galat, null)
  const gagal = selesaiSync(jalan, "pumble", { jenis: "failed", galat: galatContoh }, SEKARANG)
  assert.equal(gagal.pumble.berhasilPada, awal.sync.pumble.berhasilPada)
  assert.deepEqual(gagal.pumble.cakupan, awal.sync.pumble.cakupan)
  assert.equal(gagal.pumble.percobaanPada, SEKARANG.toISOString())
})

test("satu sumber gagal tidak menyentuh sumber lain", () => {
  let semua = mulaiSync(awal.sync, "jira", SEKARANG).semua
  semua = mulaiSync(semua, "pumble", SEKARANG).semua
  const jiraAsli = semua.jira

  const pumbleGagal = selesaiSync(semua, "pumble", { jenis: "failed", galat: galatContoh }, SEKARANG)
  assert.equal(pumbleGagal.jira, jiraAsli)
  assert.equal(pumbleGagal.jira.status, "running")

  const jiraSukses = selesaiSync(
    pumbleGagal,
    "jira",
    hasilDariCakupan({ jenis: "jira", proyekDiambil: 4, proyekTerpilih: 4, tiket: 213 }),
    SEKARANG,
  )
  assert.equal(jiraSukses.jira.status, "success")
  assert.equal(jiraSukses.pumble, pumbleGagal.pumble)
  assert.equal(jiraSukses.pumble.status, "failed")
})

test("teks cakupan awal sama dengan ringkasan sinkron di fixture sync.ts", () => {
  for (const sumber of sumberSinkron) {
    const state = awal.sync[sumber.id]
    assert.ok(state.cakupan, sumber.id)
    assert.equal(teksCakupan(state.cakupan), sumber.cakupan)
    assert.equal(catatanCakupan(state.cakupan), sumber.catatan)
    assert.equal(state.berhasilPada, sumber.berhasilPada)
    assert.equal(keadaanDariStatus(state), sumber.state)
  }
})

test("teks cakupan jujur: lengkap, sebagian, dan angka ribuan", () => {
  assert.equal(
    teksCakupan({ jenis: "pumble", channelLengkap: 5, channelTerpilih: 5 }),
    "5 dari 5 channel standup",
  )
  assert.equal(
    catatanCakupan({ jenis: "pumble", channelLengkap: 5, channelTerpilih: 5 }),
    null,
  )
  const jiraSebagian: Cakupan = { jenis: "jira", proyekDiambil: 3, proyekTerpilih: 4, tiket: 1234 }
  assert.equal(teksCakupan(jiraSebagian), "3 dari 4 proyek, 1.234 tiket")
  assert.equal(catatanCakupan(jiraSebagian), "1 proyek belum berhasil diambil.")
  assert.equal(hasilDariCakupan(jiraSebagian).jenis, "partial")
})

test("status idle tanpa sukses tampil sebagai belum disinkronkan", () => {
  assert.equal(keadaanDariStatus(stateSyncAwal()), "belum-sinkron")
  assert.equal(keadaanDariStatus({ ...stateSyncAwal(), status: "running" }), null)
})

test("token Pumble kedaluwarsa: Jira tetap sukses, Pumble gagal dengan langkah pemulihan", () => {
  const pumble = jalankan(awal, "pumble")
  assert.equal(pumble.ringkasan?.jenis, "failed")
  assert.equal(pumble.ringkasan?.galat?.kode, "token-kedaluwarsa")
  assert.match(pumble.ringkasan?.galat?.langkah ?? "", /token baru/)
  assert.equal(pumble.state.sync.pumble.status, "failed")
  assert.equal(pumble.state.kredensial.pumble.status, "kedaluwarsa")
  assert.deepEqual(pumble.state.pesan, awal.pesan)

  const jira = jalankan(pumble.state, "jira")
  assert.equal(jira.ringkasan?.jenis, "success")
  assert.equal(jira.state.sync.jira.status, "success")
  assert.equal(jira.state.sync.pumble.status, "failed")
  assert.equal(jira.state.kredensial.jira.status, "tersimpan")
  assert.equal(jira.state.sync.jira.cakupan?.jenis === "jira" && jira.state.sync.jira.cakupan.tiket, 213)
})

test("sync Jira dua kali: record sama banyak, kedua kali tanpa perubahan", () => {
  const pertama = jalankan(awal, "jira")
  assert.deepEqual(pertama.ringkasan?.upsert, { ditambah: 1, diperbarui: 1, takBerubah: 5 })
  const kedua = jalankan(pertama.state, "jira")
  assert.deepEqual(kedua.ringkasan?.upsert, { ditambah: 0, diperbarui: 0, takBerubah: 7 })
  assert.equal(kedua.state.tiket.length, pertama.state.tiket.length)
  assert.equal(new Set(kedua.state.tiket.map((t) => t.key)).size, kedua.state.tiket.length)
})

test("token baru memulihkan Pumble: parsial, balasan channel tanpa akses tidak ditarik", () => {
  const gagal = jalankan(awal, "pumble").state
  const simpan = simpanToken("pumble", gagal.kredensial.pumble, TOKEN_BAIK, SEKARANG)
  assert.ok("kredensial" in simpan)
  const pulih: StateIntegrasi = {
    ...gagal,
    kredensial: { ...gagal.kredensial, pumble: simpan.kredensial },
  }
  const hasil = jalankan(pulih, "pumble")
  assert.equal(hasil.ringkasan?.jenis, "partial")
  assert.equal(teksCakupan(hasil.ringkasan!.cakupan!), "3 dari 5 channel standup")
  assert.deepEqual(hasil.ringkasan?.upsert, { ditambah: 1, diperbarui: 1, takBerubah: 4 })
  const idPesan = hasil.state.pesan.map((m) => m.id)
  assert.ok(idPesan.includes("pm-1016"))
  assert.ok(!idPesan.includes("pm-1017"))
  assert.ok(!idPesan.includes("pm-1018"))
  assert.equal(hasil.state.sync.pumble.status, "partial")

  const ulang = jalankan(hasil.state, "pumble")
  assert.deepEqual(ulang.ringkasan?.upsert, { ditambah: 0, diperbarui: 0, takBerubah: 6 })
  assert.equal(ulang.state.pesan.length, hasil.state.pesan.length)
})

test("cakupan hanya channel dengan balasan tersedia membuat sync Pumble sukses penuh", () => {
  const pulih: StateIntegrasi = {
    ...awal,
    kredensial: {
      ...awal.kredensial,
      pumble: { status: "tersimpan", versi: 2, tersimpanPada: SEKARANG.toISOString() },
    },
    cakupan: {
      ...awal.cakupan,
      pumble: {
        ...awal.cakupan.pumble,
        dipilih: channelPumble.filter((c) => c.balasanTersedia && c.nama.startsWith("standup")).map((c) => c.id),
      },
    },
  }
  const hasil = jalankan(pulih, "pumble")
  assert.equal(hasil.ringkasan?.jenis, "success")
  assert.equal(teksCakupan(hasil.ringkasan!.cakupan!), "3 dari 3 channel standup")
})

test("tanpa koneksi, sync gagal dengan alasan offline dan token tetap tersimpan", () => {
  const hasil = jalankan(awal, "jira", false)
  assert.equal(hasil.ringkasan?.galat?.kode, "offline")
  assert.equal(hasil.state.sync.jira.status, "failed")
  assert.equal(hasil.state.kredensial.jira.status, "tersimpan")
  assert.equal(hasil.state.sync.jira.berhasilPada, awal.sync.jira.berhasilPada)
  assert.deepEqual(hasil.state.tiket, awal.tiket)
})

test("selesaikanSync tidak melakukan apa pun bila sumber tidak berjalan", () => {
  const hasil = selesaikanSync(awal, remoteIntegrasi, "jira", konteks)
  assert.equal(hasil.state, awal)
  assert.equal(hasil.ringkasan, null)
})

test("jumlah tiket mengikuti proyek yang dipilih dan tiket baru", () => {
  const empat = remoteIntegrasi.proyek.filter((p) => ["atlas", "lentera", "senja", "bentala"].includes(p.id))
  const idAwal = remoteIntegrasi.idTiketAwal
  assert.equal(hitungTiket(empat, tiketAwal, idAwal), 212)
  const hasil = upsertBySourceId(tiketAwal, kirimanJira, (t) => t.id)
  assert.equal(hitungTiket(empat, hasil.records, idAwal), 213)
  assert.equal(hitungTiket(empat.slice(1), hasil.records, idAwal), 213 - 74 - 1)
})

test("validasi token: kosong, spasi, terlalu pendek, karakter aneh, dan valid", () => {
  const kosong = validasiToken("jira", "   ")
  assert.equal(kosong?.kode, "token-kosong")
  assert.match(kosong?.langkah ?? "", /Jira/)
  assert.equal(validasiToken("pumble", "abc def ghi jkl mno pqr")?.kode, "token-format")
  assert.match(validasiToken("pumble", "pendek")?.ringkas ?? "", /terlalu pendek/)
  assert.match(validasiToken("pumble", "a".repeat(24) + "!@#")?.ringkas ?? "", /tidak lazim/)
  assert.equal(validasiToken("pumble", `  ${TOKEN_BAIK}\n`), null)
})

test("pesan galat tidak pernah memuat isi token", () => {
  const rahasia = "RAHASIA-JANGAN-TAMPIL-12345!!"
  const galat = validasiToken("jira", rahasia)
  assert.ok(galat)
  assert.ok(!JSON.stringify(galat).includes(rahasia))
  const form = validasiFormKredensial("jira", {
    situs: "contoh-tim.atlassian.net",
    email: "ari@contoh-tim.example",
    token: rahasia,
  })
  assert.ok(!JSON.stringify(form).includes(rahasia))
})

test("uji koneksi: kosong atau salah format gagal dengan alasan dan langkah", () => {
  const dasar = { kredensial: awal.kredensial.pumble, versiMinimal: remoteIntegrasi.versiMinimal.pumble }
  const belum = ujiKoneksi("pumble", {
    ...dasar,
    tokenInput: "",
    kredensial: { status: "belum-disimpan", versi: 0, tersimpanPada: null },
  })
  assert.ok(!belum.ok && belum.galat.kode === "belum-ada-token")
  assert.ok(!belum.ok && belum.galat.langkah.length > 0)

  const rusak = ujiKoneksi("pumble", { ...dasar, tokenInput: "tidak valid" })
  assert.ok(!rusak.ok && rusak.galat.kode === "token-format")

  const kedaluwarsa = ujiKoneksi("pumble", { ...dasar, tokenInput: "" })
  assert.ok(!kedaluwarsa.ok && kedaluwarsa.galat.kode === "token-kedaluwarsa")
})

test("uji koneksi: token baru yang wajar diterima, token tersimpan yang sehat diterima", () => {
  const baru = ujiKoneksi("pumble", {
    tokenInput: TOKEN_BAIK,
    kredensial: awal.kredensial.pumble,
    versiMinimal: remoteIntegrasi.versiMinimal.pumble,
  })
  assert.ok(baru.ok)
  assert.match(baru.ringkas, /belum disimpan/)
  assert.match(baru.detail, /tetap memakai token yang tersimpan/)
  const tersimpan = ujiKoneksi("jira", {
    tokenInput: "",
    kredensial: awal.kredensial.jira,
    versiMinimal: remoteIntegrasi.versiMinimal.jira,
    situs: situsJira,
    email: emailJira,
  })
  assert.ok(tersimpan.ok && /Jira Cloud/.test(tersimpan.detail))
  assert.ok(tersimpan.ok && !/belum disimpan/.test(tersimpan.ringkas))
})

test("uji koneksi Jira: situs bukan Jira Cloud atau email salah gagal, platform tidak dinyatakan terverifikasi", () => {
  const dasar = {
    tokenInput: "",
    kredensial: awal.kredensial.jira,
    versiMinimal: remoteIntegrasi.versiMinimal.jira,
    situs: situsJira,
    email: emailJira,
  }
  const situsSalah = ujiKoneksi("jira", { ...dasar, situs: "jira.internal.local" })
  assert.ok(!situsSalah.ok && situsSalah.galat.kode === "situs-tidak-valid")
  assert.match(!situsSalah.ok ? situsSalah.galat.langkah : "", /atlassian\.net/)

  const emailKosong = ujiKoneksi("jira", { ...dasar, email: "" })
  assert.ok(!emailKosong.ok && emailKosong.galat.kode === "email-tidak-valid")
  assert.ok(!ujiKoneksi("jira", { ...dasar, email: "bukan-email" }).ok)

  const tanpaAkun = ujiKoneksi("jira", {
    tokenInput: dasar.tokenInput,
    kredensial: dasar.kredensial,
    versiMinimal: dasar.versiMinimal,
  })
  assert.ok(!tanpaAkun.ok && tanpaAkun.galat.kode === "situs-tidak-valid")

  assert.ok(ujiKoneksi("jira", { ...dasar, situs: "Contoh-Tim.atlassian.net" }).ok)
  assert.ok(
    ujiKoneksi("pumble", {
      tokenInput: TOKEN_BAIK,
      kredensial: awal.kredensial.pumble,
      versiMinimal: remoteIntegrasi.versiMinimal.pumble,
      situs: "jira.internal.local",
    }).ok,
  )
})

test("simpan token: versi naik, status tersimpan, token tidak ikut tersimpan di hasil", () => {
  const hasil = simpanToken("jira", awal.kredensial.jira, TOKEN_BAIK, SEKARANG)
  assert.ok("kredensial" in hasil)
  assert.deepEqual(hasil.kredensial, {
    status: "tersimpan",
    versi: 2,
    tersimpanPada: SEKARANG.toISOString(),
  })
  assert.ok(!JSON.stringify(hasil).includes(TOKEN_BAIK))
  const ditolak = simpanToken("jira", awal.kredensial.jira, "pendek", SEKARANG)
  assert.ok("galat" in ditolak)
})

test("hapus token: kembali ke belum disimpan, sync berikutnya gagal dengan langkah pemulihan, simpan ulang menaikkan versi", () => {
  const dihapus = hapusToken(awal.kredensial.jira)
  assert.deepEqual(dihapus, { status: "belum-disimpan", versi: 1, tersimpanPada: null })

  const hasil = jalankan({ ...awal, kredensial: { ...awal.kredensial, jira: dihapus } }, "jira")
  assert.equal(hasil.ringkasan?.galat?.kode, "belum-ada-token")
  assert.equal(hasil.state.kredensial.jira.status, "belum-disimpan")
  assert.equal(hasil.state.sync.jira.berhasilPada, awal.sync.jira.berhasilPada)

  const lagi = simpanToken("jira", dihapus, TOKEN_BAIK, SEKARANG)
  assert.ok("kredensial" in lagi && lagi.kredensial.versi === 2)
})

test("form kredensial Jira: situs harus Jira Cloud dan email berformat benar", () => {
  const galat = validasiFormKredensial("jira", {
    situs: "jira.perusahaan.id",
    email: "bukan-email",
    token: "",
  })
  assert.match(galat.situs ?? "", /Jira Cloud/)
  assert.match(galat.email ?? "", /email/i)
  assert.match(galat.token ?? "", /Token belum diisi/)
  assert.deepEqual(
    validasiFormKredensial("jira", {
      situs: "Contoh-Tim.atlassian.net",
      email: "ari@contoh-tim.example",
      token: TOKEN_BAIK,
    }),
    {},
  )
  assert.equal(
    Object.keys(validasiFormKredensial("pumble", { situs: "", email: "", token: TOKEN_BAIK })).length,
    0,
  )
})

test("validasi cakupan: minimal satu pilihan dan tanggal mulai yang sah", () => {
  assert.deepEqual(validasiCakupan("jira", ["atlas"], "2026-09-02", "2026-12-02"), {})
  assert.match(validasiCakupan("pumble", [], "2026-09-02", "2026-12-02").pilihan ?? "", /channel/)
  assert.match(validasiCakupan("jira", [], "2026-09-02", "2026-12-02").pilihan ?? "", /proyek/)
  assert.match(validasiCakupan("jira", ["a"], "", "2026-12-02").sejak ?? "", /wajib/)
  assert.match(validasiCakupan("jira", ["a"], "2026-02-30", "2026-12-02").sejak ?? "", /tidak valid/)
  assert.match(validasiCakupan("jira", ["a"], "2026-12-03", "2026-12-02").sejak ?? "", /masa depan/)
  assert.deepEqual(validasiCakupan("jira", ["a"], "2026-12-02", "2026-12-02"), {})
})

test("pencocokan: kode eksplisit cocok otomatis, kode asing dan tanpa kode tetap belum cocok", () => {
  const keys = tiketAwal.map((t) => t.key)
  const hasil = cocokkanPesan(pesanAwal, keys, kodeProyek, {})
  const per = Object.fromEntries(hasil.map((h) => [h.pesanId, h]))

  assert.deepEqual(per["pm-1001"]!.tiketKeys, ["ATL-118"])
  assert.equal(per["pm-1001"]!.jenis, "otomatis")
  assert.equal(per["pm-1014"]!.jenis, "belum")
  assert.deepEqual(per["pm-1014"]!.kodeTakDitemukan, ["ATL-999"])
  assert.equal(per["pm-1015"]!.jenis, "belum")
  assert.deepEqual(per["pm-1015"]!.kodeTakDitemukan, [])
  assert.deepEqual(ringkasPencocokan(hasil), { otomatis: 11, manual: 0, belum: 6 })
})

test("pencocokan manual hanya berlaku untuk pesan tanpa kode dan tiket yang ada", () => {
  const keys = tiketAwal.map((t) => t.key)
  const manual = {
    "pm-1009": "LNT-215",
    "pm-1011": "ZZZ-1",
    "pm-1001": "BNT-405",
  }
  const per = Object.fromEntries(
    cocokkanPesan(pesanAwal, keys, kodeProyek, manual).map((h) => [h.pesanId, h]),
  )
  assert.equal(per["pm-1009"]!.jenis, "manual")
  assert.deepEqual(per["pm-1009"]!.tiketKeys, ["LNT-215"])
  assert.equal(per["pm-1011"]!.jenis, "belum")
  assert.equal(per["pm-1001"]!.jenis, "otomatis")
  assert.deepEqual(per["pm-1001"]!.tiketKeys, ["ATL-118"])
})

test("fixture awal: satu tautan manual tercatat dan dapat dilepas", () => {
  const keys = tiketAwal.map((t) => t.key)
  const hasil = cocokkanPesan(awal.pesan, keys, kodeProyek, awal.tautanManual)
  assert.deepEqual(ringkasPencocokan(hasil), { otomatis: 11, manual: 1, belum: 5 })

  const ditambah = hubungkanManual(awal.tautanManual, "pm-1009", "LNT-215")
  assert.deepEqual(ditambah, { "pm-1003": "ATL-121", "pm-1009": "LNT-215" })
  assert.deepEqual(awal.tautanManual, { "pm-1003": "ATL-121" })
  assert.deepEqual(lepasTautanManual(ditambah, "pm-1003"), { "pm-1009": "LNT-215" })
})

test("identitas ambigu menunggu konfirmasi Ari dan tidak terkonfirmasi sendiri", () => {
  const menunggu = identitasAwal.filter((i) => i.status === "menunggu")
  assert.equal(jumlahMenunggu(identitasAwal), 2)
  assert.ok(menunggu.length === 2 && menunggu.every((i) => i.alasan !== null))

  const gudang = identitasAwal.find((i) => i.picId === null)!
  assert.equal(
    konfirmasiPemetaan(identitasAwal, gudang.id).find((i) => i.id === gudang.id)?.status,
    "menunggu",
  )
})

test("mengubah atau mengonfirmasi pemetaan: ubah selalu minta konfirmasi ulang", () => {
  const laksmi = identitasAwal.find((i) => i.handle === "@laksmi.qa")!
  const sama = ubahPemetaan(identitasAwal, laksmi.id, "laksmi")
  assert.equal(sama.find((i) => i.id === laksmi.id)?.status, "menunggu")

  const dikonfirmasi = konfirmasiPemetaan(identitasAwal, laksmi.id)
  assert.equal(dikonfirmasi.find((i) => i.id === laksmi.id)?.status, "terkonfirmasi")
  assert.equal(jumlahMenunggu(dikonfirmasi), 1)

  const diubah = ubahPemetaan(dikonfirmasi, laksmi.id, "taufik")
  const baris = diubah.find((i) => i.id === laksmi.id)
  assert.equal(baris?.picId, "taufik")
  assert.equal(baris?.status, "menunggu")

  const tetap = ubahPemetaan(dikonfirmasi, laksmi.id, "laksmi")
  assert.equal(
    tetap.find((i) => i.id === laksmi.id),
    dikonfirmasi.find((i) => i.id === laksmi.id),
  )
  assert.equal(tetap.find((i) => i.id === laksmi.id)?.status, "terkonfirmasi")
  assert.equal(identitasAwal.find((i) => i.id === laksmi.id)?.status, "menunggu")
})

test("fixture konsisten: kunci tiket sama dengan action, kode proyek dikenal, satu PIC per akun", () => {
  assert.deepEqual(
    tiketAwal.map((t) => t.key),
    actions.map((a) => a.key),
  )
  assert.equal(new Set(tiketAwal.map((t) => t.id)).size, tiketAwal.length)
  assert.equal(new Set(pesanAwal.map((m) => m.id)).size, pesanAwal.length)
  assert.deepEqual([...kodeProyek].sort(), ["ATL", "BNT", "LNT", "SNJ"])

  const channelIds = new Set(channelPumble.map((c) => c.id))
  for (const pesan of [...pesanAwal, ...kirimanPumble]) {
    assert.ok(channelIds.has(pesan.channelId), pesan.id)
    assert.match(pesan.waktu, /Z$/)
  }
  for (const pesan of kirimanPumble.filter((m) => m.threadDari)) {
    const induk = [...pesanAwal, ...kirimanPumble].find((m) => m.id === pesan.threadDari)
    assert.equal(induk?.channelId, pesan.channelId, pesan.id)
  }
  assert.ok(kirimanJira.every((t) => new Date(t.diperbaruiPada) <= SEKARANG))
})

test("fixture konsisten dengan waktu ambil di sync.ts: data awal tidak lebih baru dari sukses terakhir, kiriman baru lebih baru", () => {
  const sukses = Object.fromEntries(
    sumberSinkron.map((sumber) => [sumber.id, new Date(sumber.berhasilPada!)]),
  ) as Record<"jira" | "pumble", Date>

  for (const pesan of pesanAwal) {
    assert.ok(new Date(pesan.waktu) <= sukses.pumble, pesan.id)
  }
  for (const tiket of tiketAwal) {
    assert.ok(new Date(tiket.diperbaruiPada) <= sukses.jira, tiket.key)
  }
  for (const pesan of kirimanPumble) {
    const baru = !pesanAwal.some((m) => m.id === pesan.id)
    assert.equal(new Date(pesan.waktu) > sukses.pumble, baru, pesan.id)
  }
  for (const tiket of kirimanJira) {
    const awalnya = tiketAwal.find((t) => t.id === tiket.id)
    const berubah = !awalnya || JSON.stringify(awalnya) !== JSON.stringify(tiket)
    assert.equal(new Date(tiket.diperbaruiPada) > sukses.jira, berubah, tiket.key)
  }
})
