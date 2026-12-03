import assert from "node:assert/strict"
import { test } from "node:test"
import {
  kandidatRestore,
  kandidatSesi,
  pengaturanBackupAwal,
  riwayatBackup,
  ringkasanPemulihan,
  tujuanBackup,
  workspaceAktifAwal,
  type KandidatRestore,
} from "../fixtures/backup.ts"
import { SEKARANG } from "../fixtures/clock.ts"
import { backupTerakhir } from "../fixtures/sync.ts"
import { kunciWib } from "./tanggal.ts"
import {
  VERSI_SKEMA_APLIKASI,
  alasanPaketTakTerbaca,
  backupEksternalTerakhir,
  backupJatuhTempo,
  beralih,
  bolehBeralih,
  catatJalan,
  cekVerifikasi,
  checksumSimulasi,
  awalRestore,
  formatUkuranMb,
  hasilLangkahSimulasi,
  kemajuanBackup,
  langkahBackup,
  lanjutKeBeralih,
  lanjutKeDirektori,
  majuBackup,
  mulaiBackup,
  mulaiRestoreBaru,
  percobaanTerakhir,
  statusBackupEksternal,
  pilihPaket,
  pulihkan,
  riwayatTerbaruDulu,
  terpakaiDariTujuan,
  ulangiRestore,
  usulanDirektori,
  validasiDirektori,
  validasiPaket,
  validasiPengaturan,
  validasiRestore,
  verifikasiLulus,
  type DirektoriTerpakai,
  type JalanBackup,
  type KeadaanBackup,
  type KeadaanRestore,
  type PaketBackup,
  type TujuanBackup,
} from "./backup.ts"

const kandidat = (id: string): KandidatRestore =>
  kandidatRestore.find((item) => item.id === id)!
const tujuan = (id: string): TujuanBackup =>
  tujuanBackup.find((item) => item.id === id)!
const pilih = (keadaan: KeadaanRestore, id: string) =>
  pilihPaket(keadaan, id, tujuan(kandidat(id).tujuanId))

function paketKecil(ubah: (paket: PaketBackup) => PaketBackup): PaketBackup {
  const dasar: PaketBackup = {
    manifest: {
      versiPaket: 1,
      versiSkema: 7,
      dibuatPada: "2026-11-29T14:05:00Z",
      berkas: [
        { path: "db/kolaris-ops.sqlite", sha256: "aa11" },
        { path: "documents/d01/v1/a.pdf", sha256: "bb22" },
      ],
    },
    isi: [
      { path: "db/kolaris-ops.sqlite", sha256: "aa11" },
      { path: "documents/d01/v1/a.pdf", sha256: "bb22" },
    ],
  }
  return ubah(dasar)
}

function jalankan(keadaan: KeadaanBackup, t: TujuanBackup, ukuranMb = 186) {
  let sekarang = keadaan
  const jejak: KeadaanBackup[] = [sekarang]
  while (sekarang.fase === "berjalan") {
    const langkah = langkahBackup[sekarang.indeks]!.id
    sekarang = majuBackup(sekarang, hasilLangkahSimulasi(langkah, t, ukuranMb))
    jejak.push(sekarang)
  }
  return jejak
}

test("validasi: paket utuh tidak punya masalah", () => {
  assert.deepEqual(validasiPaket(paketKecil((p) => p)), [])
  assert.deepEqual(validasiPaket(kandidat("pkg-20261129").paket), [])
  assert.deepEqual(validasiPaket(kandidat("pkg-20261128").paket), [])
})

test("validasi: checksum yang tidak cocok ditolak dengan nama berkasnya", () => {
  const masalah = validasiPaket(kandidat("pkg-20261118").paket)
  assert.deepEqual(
    masalah.map((m) => [m.kode, m.path]),
    [
      ["checksum", "db/kolaris-ops.sqlite"],
      ["checksum", "knowledge/mom/2026-11-16-briefing-senin.md"],
    ],
  )
  assert.match(masalah[0]!.pesan, /tidak cocok/)
})

test("validasi: checksum dibandingkan tanpa peduli huruf besar-kecil", () => {
  const paket = paketKecil((p) => ({
    ...p,
    isi: p.isi.map((b) => ({ ...b, sha256: b.sha256.toUpperCase() })),
  }))
  assert.deepEqual(validasiPaket(paket), [])
})

test("validasi: berkas yang dirujuk manifest tetapi tidak ada ditolak", () => {
  const masalah = validasiPaket(kandidat("pkg-20261125").paket)
  assert.deepEqual(
    masalah.map((m) => [m.kode, m.path]),
    [
      ["berkas-hilang", "config/pengaturan.json"],
      ["berkas-hilang", "knowledge/mom/2026-11-23-briefing-senin.md"],
    ],
  )
})

test("validasi: skema lebih baru dari aplikasi ditolak dengan penjelasan", () => {
  const masalah = validasiPaket(kandidat("pkg-20261201").paket)
  assert.equal(masalah.length, 1)
  assert.equal(masalah[0]!.kode, "versi-skema")
  assert.match(masalah[0]!.pesan, /skema 9/)
  assert.match(masalah[0]!.pesan, new RegExp(`skema ${VERSI_SKEMA_APLIKASI}`))
  assert.match(masalah[0]!.pesan, /Perbarui kolaris-ops/)
})

test("validasi: skema lama diterima, skema tak valid ditolak", () => {
  assert.deepEqual(
    validasiPaket(
      paketKecil((p) => ({ ...p, manifest: { ...p.manifest, versiSkema: 3 } })),
    ),
    [],
  )
  for (const versiSkema of [0, -1, 2.5, Number.NaN]) {
    const masalah = validasiPaket(
      paketKecil((p) => ({ ...p, manifest: { ...p.manifest, versiSkema } })),
    )
    assert.deepEqual(
      masalah.map((m) => m.kode),
      ["versi-skema"],
      String(versiSkema),
    )
  }
})

test("validasi: versi paket tak dikenal menghentikan pemeriksaan isi", () => {
  const paket = paketKecil((p) => ({
    manifest: { ...p.manifest, versiPaket: 2 },
    isi: [],
  }))
  const masalah = validasiPaket(paket)
  assert.deepEqual(
    masalah.map((m) => m.kode),
    ["versi-paket"],
  )
  assert.deepEqual(
    validasiPaket(paket, { versiPaket: [1, 2] }).map((m) => m.kode),
    ["berkas-hilang", "berkas-hilang"],
  )
})

test("validasi: manifest tanpa snapshot SQLite atau dengan path berbahaya ditolak", () => {
  const tanpaDb = validasiPaket(
    paketKecil((p) => ({
      manifest: { ...p.manifest, berkas: p.manifest.berkas.slice(1) },
      isi: p.isi.slice(1),
    })),
  )
  assert.deepEqual(
    tanpaDb.map((m) => m.kode),
    ["manifest"],
  )

  for (const path of ["/etc/passwd", "../luar.pdf", "documents/../../luar.pdf"]) {
    const masalah = validasiPaket(
      paketKecil((p) => ({
        manifest: {
          ...p.manifest,
          berkas: [...p.manifest.berkas, { path, sha256: "cc33" }],
        },
        isi: [...p.isi, { path, sha256: "cc33" }],
      })),
    )
    assert.deepEqual(
      masalah.map((m) => [m.kode, m.path]),
      [["path", path]],
      path,
    )
  }
})

test("backup: mulai ke tujuan yang terlepas langsung tertunda, bukan gagal atau sukses", () => {
  const keadaan = mulaiBackup(tujuan("cadangan-kolaris"))
  assert.equal(keadaan.fase, "tertunda")
  assert.match((keadaan as { alasan: string }).alasan, /tidak tersambung/)
  assert.deepEqual(majuBackup(keadaan, { jenis: "ok" }), keadaan)
})

test("backup: terverifikasi hanya tercapai setelah langkah verifikasi selesai", () => {
  const jejak = jalankan(mulaiBackup(tujuan("arsip-02")), tujuan("arsip-02"))
  assert.equal(langkahBackup.at(-1)!.id, "verifikasi")
  assert.deepEqual(
    jejak.map((k) => k.fase),
    ["berjalan", "berjalan", "berjalan", "berjalan", "berjalan", "terverifikasi"],
  )
  assert.equal(jejak.length, langkahBackup.length + 1)
  for (const k of jejak.slice(0, -1)) assert.notEqual(k.fase, "terverifikasi")
})

test("backup: kemajuan menghitung langkah selesai, bukan langkah yang sedang berjalan", () => {
  assert.deepEqual(kemajuanBackup(0), { selesai: 0, total: 5, persen: 0 })
  assert.deepEqual(kemajuanBackup(1), { selesai: 1, total: 5, persen: 20 })
  assert.deepEqual(kemajuanBackup(4), { selesai: 4, total: 5, persen: 80 })
  for (let i = 0; i < langkahBackup.length; i++) {
    const { selesai, total, persen } = kemajuanBackup(i)
    assert.equal(persen, Math.round((selesai / total) * 100))
    assert.ok(persen < 100)
  }
  assert.equal(kemajuanBackup(99).persen, 100)
  assert.equal(kemajuanBackup(-2).selesai, 0)
})

test("backup: verifikasi gagal tidak pernah menjadi sukses dan tidak mengubah backup terakhir", () => {
  let keadaan = mulaiBackup(tujuan("arsip-02"))
  for (let i = 0; i < langkahBackup.length - 1; i++) {
    keadaan = majuBackup(keadaan, { jenis: "ok" })
  }
  assert.deepEqual(keadaan, { fase: "berjalan", indeks: langkahBackup.length - 1 })

  keadaan = majuBackup(keadaan, {
    jenis: "gagal",
    alasan: "2 berkas tidak cocok dengan manifest.",
  })
  assert.equal(keadaan.fase, "gagal")

  const jalan = catatJalan(keadaan, {
    id: "run-baru",
    waktu: SEKARANG.toISOString(),
    tujuan: tujuan("arsip-02").nama,
    ukuranMb: 186,
    versiSkema: 7,
    checksum: `sha256:${checksumSimulasi("run-baru")}`,
  })!
  assert.equal(jalan.hasil, "gagal")
  assert.equal(jalan.checksum, null)
  assert.equal(jalan.ukuranMb, null)
  assert.match(jalan.alasan!, /Memverifikasi salinan di tujuan/)

  const sebelum = backupEksternalTerakhir(riwayatBackup)
  assert.equal(backupEksternalTerakhir([...riwayatBackup, jalan]), sebelum)
})

test("backup: drive terlepas di tengah penyalinan menjadi tertunda", () => {
  let keadaan = mulaiBackup(tujuan("arsip-02"))
  for (let i = 0; i < 3; i++) keadaan = majuBackup(keadaan, { jenis: "ok" })
  keadaan = majuBackup(keadaan, {
    jenis: "tujuan-hilang",
    alasan: "Drive dicabut saat menyalin.",
  })
  assert.deepEqual(keadaan, { fase: "tertunda", alasan: "Drive dicabut saat menyalin." })
})

test("backup: keadaan akhir tidak berubah lagi", () => {
  const selesai: KeadaanBackup = { fase: "terverifikasi" }
  assert.equal(majuBackup(selesai, { jenis: "gagal", alasan: "x" }), selesai)
  const tertunda: KeadaanBackup = { fase: "tertunda", alasan: "x" }
  assert.equal(majuBackup(tertunda, { jenis: "ok" }), tertunda)
})

test("backup: simulasi deterministik per tujuan fixture", () => {
  const akhir = (id: string) => jalankan(mulaiBackup(tujuan(id)), tujuan(id)).at(-1)!
  assert.equal(akhir("arsip-02").fase, "terverifikasi")
  assert.equal(akhir("cadangan-kolaris").fase, "tertunda")
  const gagal = akhir("flashdisk-kantor")
  assert.equal(gagal.fase, "gagal")
  assert.equal((gagal as { langkah: string }).langkah, "salin")
  assert.match((gagal as { alasan: string }).alasan, /96 MB tidak cukup untuk paket 186 MB/)
})

test("backup: catatan jalan hanya berisi ukuran dan checksum untuk salinan terverifikasi", () => {
  const konteks = {
    id: "run-baru",
    waktu: SEKARANG.toISOString(),
    tujuan: "Drive eksternal Arsip-02",
    ukuranMb: 186,
    versiSkema: 7,
    checksum: "sha256:abc",
  }
  assert.equal(catatJalan({ fase: "berjalan", indeks: 2 }, konteks), null)
  assert.deepEqual(catatJalan({ fase: "terverifikasi" }, konteks), {
    id: "run-baru",
    waktu: konteks.waktu,
    tujuan: konteks.tujuan,
    versiSkema: 7,
    ukuranMb: 186,
    checksum: "sha256:abc",
    hasil: "terverifikasi",
    alasan: null,
  })
  const tertunda = catatJalan({ fase: "tertunda", alasan: "Drive terlepas." }, konteks)!
  assert.equal(tertunda.hasil, "tertunda")
  assert.equal(tertunda.checksum, null)
  assert.equal(tertunda.ukuranMb, null)
  assert.equal(tertunda.alasan, "Drive terlepas.")
})

test("riwayat fixture: tiga hasil muncul dan setiap catatan konsisten dengan hasilnya", () => {
  assert.deepEqual(
    new Set(riwayatBackup.map((j) => j.hasil)),
    new Set(["terverifikasi", "tertunda", "gagal"]),
  )
  assert.equal(new Set(riwayatBackup.map((j) => j.id)).size, riwayatBackup.length)
  for (const jalan of riwayatBackup) {
    if (jalan.hasil === "terverifikasi") {
      assert.ok(jalan.ukuranMb !== null && jalan.checksum !== null, jalan.id)
      assert.equal(jalan.alasan, null, jalan.id)
    } else {
      assert.equal(jalan.ukuranMb, null, jalan.id)
      assert.equal(jalan.checksum, null, jalan.id)
      assert.ok(jalan.alasan, jalan.id)
    }
    assert.ok(jalan.versiSkema <= VERSI_SKEMA_APLIKASI, jalan.id)
  }
})

test("backup eksternal terakhir diturunkan dari riwayat dan cocok dengan ringkasan sinkron", () => {
  const terakhir = backupEksternalTerakhir(riwayatBackup)!
  assert.equal(terakhir.hasil, "terverifikasi")
  assert.equal(terakhir.waktu, backupTerakhir.selesaiPada)
  assert.equal(terakhir.tujuan, backupTerakhir.tujuan)
  assert.equal(terakhir.ukuranMb, backupTerakhir.ukuranMb)
  assert.equal(terakhir.checksum, backupTerakhir.checksum)
})

test("percobaan terakhir yang tertunda tidak dihitung sebagai sukses eksternal", () => {
  const percobaan = percobaanTerakhir(riwayatBackup)!
  assert.equal(percobaan.hasil, "tertunda")
  assert.ok(percobaan.waktu > backupEksternalTerakhir(riwayatBackup)!.waktu)
})

test("backup eksternal terakhir: tanpa riwayat terverifikasi hasilnya null, bukan nol", () => {
  assert.equal(backupEksternalTerakhir([]), null)
  assert.equal(percobaanTerakhir([]), null)
  assert.equal(
    backupEksternalTerakhir(riwayatBackup.filter((j) => j.hasil !== "terverifikasi")),
    null,
  )
})

test("backup eksternal terakhir: urutan array tidak menentukan, waktu sama dimenangkan yang belakangan", () => {
  const acak = [...riwayatBackup].reverse()
  assert.equal(backupEksternalTerakhir(acak)!.id, "run-20261129")

  const kembar: JalanBackup[] = [
    { ...riwayatBackup[0]!, id: "a", waktu: "2026-12-02T02:32:00Z" },
    { ...riwayatBackup[0]!, id: "b", waktu: "2026-12-02T02:32:00Z" },
  ]
  assert.equal(backupEksternalTerakhir(kembar)!.id, "b")
})

test("jatuh tempo harian dan mingguan memakai hari kalender WIB", () => {
  const terakhir = backupEksternalTerakhir(riwayatBackup)
  assert.equal(backupJatuhTempo(terakhir, "harian", SEKARANG), true)
  assert.equal(backupJatuhTempo(terakhir, "mingguan", SEKARANG), true)
  assert.equal(backupJatuhTempo(terakhir, "manual", SEKARANG), false)
  assert.equal(backupJatuhTempo(null, "harian", SEKARANG), true)
  assert.equal(backupJatuhTempo(null, "manual", SEKARANG), false)

  const pada = (waktu: string): JalanBackup => ({ ...riwayatBackup[0]!, waktu })
  assert.equal(
    backupJatuhTempo(pada("2026-12-01T17:30:00Z"), "harian", SEKARANG),
    false,
  )
  assert.equal(
    backupJatuhTempo(pada("2026-12-01T16:59:00Z"), "harian", SEKARANG),
    true,
  )
  assert.equal(
    backupJatuhTempo(pada("2026-11-30T03:00:00Z"), "mingguan", SEKARANG),
    false,
  )
  assert.equal(
    backupJatuhTempo(pada("2026-11-29T16:59:00Z"), "mingguan", SEKARANG),
    true,
  )
})

test("pengaturan: paket terenkripsi wajib disertai pernyataan kunci pemulihan", () => {
  assert.deepEqual(validasiPengaturan(pengaturanBackupAwal, tujuanBackup), {})
  assert.deepEqual(
    validasiPengaturan(
      { ...pengaturanBackupAwal, enkripsi: "paket", pahamKunci: true },
      tujuanBackup,
    ),
    {},
  )
  const galat = validasiPengaturan(
    { ...pengaturanBackupAwal, enkripsi: "paket", pahamKunci: false },
    tujuanBackup,
  )
  assert.deepEqual(Object.keys(galat), ["pahamKunci"])
  assert.match(galat.pahamKunci!, /tidak bisa dibuka/)
  assert.deepEqual(
    Object.keys(validasiPengaturan({ ...pengaturanBackupAwal, tujuanId: "hilang" }, tujuanBackup)),
    ["tujuanId"],
  )
})

function hingga(keadaan: KeadaanRestore, id: string, direktori: string) {
  const paket = kandidat(id)
  let k = pilih(keadaan, id)
  k = validasiRestore(k, paket.paket)
  k = lanjutKeDirektori(k)
  return pulihkan(k, direktori, paket.ringkasan!)
}

const AKTIF = workspaceAktifAwal.path
const VALID = "pkg-20261128"
const BARU = "/Users/ari/kolaris-ops-pulih-2026-11-28"
const TERPAKAI = terpakaiDariTujuan(tujuanBackup)
const awal = () => awalRestore(AKTIF, TERPAKAI)

test("restore: alur utuh ke direktori baru, beralih hanya setelah verifikasi dan pilihan eksplisit", () => {
  const mulai = awal()
  assert.equal(mulai.langkah, "pilih")

  const dipilih = pilih(mulai, VALID)
  const tervalidasi = validasiRestore(dipilih, kandidat(VALID).paket)
  assert.equal(tervalidasi.langkah, "validasi")
  assert.deepEqual(tervalidasi.masalah, [])

  const direktori = lanjutKeDirektori(tervalidasi)
  assert.equal(direktori.langkah, "direktori")

  const dipulihkan = pulihkan(direktori, BARU, ringkasanPemulihan)
  assert.equal(dipulihkan.langkah, "verifikasi")
  assert.equal(dipulihkan.direktoriBaru, BARU)
  assert.equal(dipulihkan.workspaceAktif, AKTIF)
  assert.equal(bolehBeralih(dipulihkan), false)
  assert.equal(beralih(dipulihkan), dipulihkan)

  const siapBeralih = lanjutKeBeralih(dipulihkan)
  assert.equal(siapBeralih.langkah, "beralih")
  assert.equal(siapBeralih.workspaceAktif, AKTIF)
  assert.equal(bolehBeralih(siapBeralih), true)

  const selesai = beralih(siapBeralih)
  assert.equal(selesai.langkah, "selesai")
  assert.equal(selesai.workspaceAktif, BARU)
})

test("restore: tidak bisa beralih sebelum validasi dan verifikasi lulus", () => {
  const mulai = awal()
  const dipilih = pilih(mulai, VALID)
  const tervalidasi = validasiRestore(dipilih, kandidat(VALID).paket)
  const direktori = lanjutKeDirektori(tervalidasi)
  const dipulihkan = pulihkan(direktori, BARU, ringkasanPemulihan)

  for (const k of [mulai, dipilih, tervalidasi, direktori, dipulihkan]) {
    assert.equal(bolehBeralih(k), false, k.langkah)
    assert.equal(beralih(k), k, k.langkah)
    assert.equal(k.workspaceAktif, AKTIF, k.langkah)
  }

  assert.equal(validasiRestore(mulai, kandidat(VALID).paket), mulai)
  assert.equal(lanjutKeDirektori(dipilih), dipilih)
  assert.equal(pulihkan(tervalidasi, BARU, ringkasanPemulihan), tervalidasi)
  assert.equal(lanjutKeBeralih(direktori), direktori)
})

test("restore: paket rusak ditolak saat validasi dan workspace aktif tidak berubah", () => {
  const dipilih = pilih(awal(), "pkg-20261118")
  const ditolak = validasiRestore(dipilih, kandidat("pkg-20261118").paket)

  assert.equal(ditolak.langkah, "validasi")
  assert.deepEqual(
    ditolak.masalah.map((m) => m.kode),
    ["checksum", "checksum"],
  )
  assert.equal(ditolak.workspaceAktif, AKTIF)
  assert.equal(ditolak.direktoriBaru, null)

  assert.equal(lanjutKeDirektori(ditolak), ditolak)
  assert.equal(pulihkan(ditolak, BARU, ringkasanPemulihan), ditolak)
  assert.equal(lanjutKeBeralih(ditolak), ditolak)
  assert.equal(beralih(ditolak), ditolak)
  assert.equal(bolehBeralih(ditolak), false)
})

test("restore: paket tidak lengkap dan skema yang tak didukung ditolak di validasi", () => {
  for (const [id, kode] of [
    ["pkg-20261125", "berkas-hilang"],
    ["pkg-20261201", "versi-skema"],
  ] as const) {
    const ditolak = validasiRestore(pilih(awal(), id), kandidat(id).paket)
    assert.ok(ditolak.masalah.length > 0, id)
    assert.ok(ditolak.masalah.every((m) => m.kode === kode), id)
    assert.equal(lanjutKeDirektori(ditolak), ditolak, id)
    assert.equal(ditolak.workspaceAktif, AKTIF, id)
  }
})

test("restore: validasi tanpa paket terpilih tidak berjalan", () => {
  const mulai = awal()
  assert.equal(validasiRestore(mulai, kandidat(VALID).paket), mulai)
})

test("restore: paket di drive yang tidak tersambung tidak bisa dipilih atau divalidasi", () => {
  const terlepas = kandidat("pkg-20261129")
  assert.equal(tujuan(terlepas.tujuanId).tersambung, false)
  assert.match(alasanPaketTakTerbaca(tujuan(terlepas.tujuanId))!, /tidak tersambung/)
  assert.equal(alasanPaketTakTerbaca(tujuan("arsip-02")), null)

  const mulai = awal()
  assert.equal(pilih(mulai, terlepas.id), mulai)
  assert.equal(validasiRestore(pilih(mulai, terlepas.id), terlepas.paket), mulai)
})

test("restore: direktori tujuan harus baru, absolut, dan di luar workspace aktif", () => {
  assert.equal(validasiDirektori(BARU, AKTIF), null)
  assert.equal(validasiDirektori("/Volumes/Arsip-02/pulih", AKTIF), null)
  assert.match(validasiDirektori("", AKTIF)!, /Isi path/)
  assert.match(validasiDirektori("   ", AKTIF)!, /Isi path/)
  assert.match(validasiDirektori("pulih", AKTIF)!, /absolut/)
  assert.match(validasiDirektori("~/pulih", AKTIF)!, /absolut/)
  assert.match(validasiDirektori("/Users/ari/../pulih", AKTIF)!, /\.\./)
  assert.match(validasiDirektori(AKTIF, AKTIF)!, /workspace aktif/)
  assert.match(validasiDirektori(`${AKTIF}/`, AKTIF)!, /workspace aktif/)
  assert.match(validasiDirektori(`${AKTIF}/pulih`, AKTIF)!, /workspace aktif/)
  assert.match(validasiDirektori("/Users/ari", AKTIF)!, /memuat workspace aktif/)
  assert.match(validasiDirektori("/", AKTIF)!, /memuat workspace aktif/)
  assert.equal(validasiDirektori(`${AKTIF}-pulih`, AKTIF), null)
})

test("restore: direktori yang sudah dipakai (folder backup, hasil pemulihan) ditolak", () => {
  const dest = tujuan("cadangan-kolaris").path
  assert.match(validasiDirektori(dest, AKTIF, TERPAKAI)!, /sudah dipakai.*folder tujuan backup/)
  assert.match(validasiDirektori(`${dest}/`, AKTIF, TERPAKAI)!, /sudah dipakai/)
  assert.match(validasiDirektori(`${dest}/pulih`, AKTIF, TERPAKAI)!, /sudah dipakai/)
  assert.match(validasiDirektori("/Volumes/Cadangan-Kolaris", AKTIF, TERPAKAI)!, /memuat/)
  assert.match(validasiDirektori("/Volumes", AKTIF, TERPAKAI)!, /memuat/)
  assert.equal(validasiDirektori("/Volumes/Cadangan-Kolaris-2/pulih", AKTIF, TERPAKAI), null)
  assert.equal(validasiDirektori(BARU, AKTIF, TERPAKAI), null)

  const sesudah: DirektoriTerpakai[] = [
    ...TERPAKAI,
    { path: BARU, peran: "hasil pemulihan sebelumnya" },
  ]
  assert.match(validasiDirektori(BARU, AKTIF, sesudah)!, /sudah dipakai.*hasil pemulihan sebelumnya/)
  assert.match(validasiDirektori(`${BARU}/di-dalam`, AKTIF, sesudah)!, /sudah dipakai/)
})

test("restore: direktori tidak sah tidak memulai pemulihan", () => {
  const k = lanjutKeDirektori(
    validasiRestore(pilih(awal(), VALID), kandidat(VALID).paket),
  )
  const dest = tujuan("cadangan-kolaris").path
  for (const salah of ["", "relatif", AKTIF, `${AKTIF}/di-dalam`, dest, `${dest}/pulih`]) {
    assert.equal(pulihkan(k, salah, ringkasanPemulihan), k, salah)
  }
})

test("restore: direktori dirapikan sebelum dicatat", () => {
  const k = hingga(awal(), VALID, `  ${BARU}//  `)
  assert.equal(k.direktoriBaru, BARU)
})

test("restore: restore kedua tidak menimpa hasil pertama dan usulan direktori bergeser", () => {
  const dibuatPada = kandidat(VALID).dibuatPada
  const usulan1 = usulanDirektori(AKTIF, dibuatPada, TERPAKAI)
  assert.equal(usulan1, BARU)

  const pertama = hingga(awal(), VALID, usulan1)
  const ulang = ulangiRestore(pertama)
  assert.equal(ulang.langkah, "pilih")
  assert.deepEqual(ulang.terpakai.at(-1), {
    path: BARU,
    peran: "hasil pemulihan sebelumnya",
  })

  const usulan2 = usulanDirektori(AKTIF, dibuatPada, ulang.terpakai)
  assert.equal(usulan2, `${BARU}-2`)
  const lagi = lanjutKeDirektori(validasiRestore(pilih(ulang, VALID), kandidat(VALID).paket))
  assert.equal(pulihkan(lagi, BARU, ringkasanPemulihan), lagi)
  const kedua = pulihkan(lagi, usulan2, ringkasanPemulihan)
  assert.equal(kedua.langkah, "verifikasi")
  assert.equal(
    usulanDirektori(AKTIF, dibuatPada, ulangiRestore(kedua).terpakai),
    `${BARU}-3`,
  )
})

test("verifikasi mencakup empat pemeriksaan PRD dan menolak beralih bila ada yang gagal", () => {
  const cek = cekVerifikasi(ringkasanPemulihan)
  assert.deepEqual(
    cek.map((c) => c.id),
    ["dokumen-asli", "mom", "action", "laporan-final"],
  )
  assert.ok(cek.every((c) => c.lulus))
  assert.match(cek[0]!.rincian, /d02/)
  assert.match(cek[1]!.rincian, /5 MoM.*MoM Weekly Holding 27 Nov 2026/)
  assert.match(cek[2]!.rincian, /22 action/)
  assert.match(cek[3]!.rincian, /lap-2026-11-27/)

  const rusak = {
    ...ringkasanPemulihan,
    laporanFinal: { ...ringkasanPemulihan.laporanFinal, snapshotUtuh: false },
  }
  assert.equal(cekVerifikasi(rusak).find((c) => c.id === "laporan-final")!.lulus, false)

  const direktori = lanjutKeDirektori(
    validasiRestore(pilih(awal(), VALID), kandidat(VALID).paket),
  )
  const gagal = pulihkan(direktori, BARU, rusak)
  assert.equal(gagal.langkah, "verifikasi")
  assert.equal(lanjutKeBeralih(gagal), gagal)
  assert.equal(beralih(gagal), gagal)

  const tanpaDokumen = cekVerifikasi({
    ...ringkasanPemulihan,
    dokumenAsli: { ...ringkasanPemulihan.dokumenAsli, checksumCocok: false },
    mom: { jumlah: 0, terbaru: "" },
    action: { jumlah: 0 },
  })
  assert.deepEqual(
    tanpaDokumen.map((c) => c.lulus),
    [false, false, false, true],
  )
})

test("restore: paket yang lolos validasi tetapi gagal verifikasi tidak bisa dipakai beralih", () => {
  const id = "pkg-20261126"
  assert.deepEqual(validasiPaket(kandidat(id).paket), [])

  const k = hingga(awal(), id, "/Users/ari/kolaris-ops-pulih-2026-11-26")
  assert.equal(k.langkah, "verifikasi")
  assert.deepEqual(
    k.cek.filter((c) => !c.lulus).map((c) => c.id),
    ["laporan-final"],
  )
  assert.equal(verifikasiLulus(k), false)
  assert.equal(lanjutKeBeralih(k), k)
  assert.equal(beralih(k), k)
  assert.equal(bolehBeralih(k), false)
  assert.equal(k.workspaceAktif, AKTIF)
})

test("restore: mulai ulang mengembalikan ke awal tanpa mengubah workspace aktif", () => {
  const k = hingga(awal(), VALID, BARU)
  const ulang = ulangiRestore(k)
  assert.deepEqual(
    ulang,
    awalRestore(AKTIF, [...TERPAKAI, { path: BARU, peran: "hasil pemulihan sebelumnya" }]),
  )

  const selesai = beralih(lanjutKeBeralih(k))
  assert.equal(ulangiRestore(selesai), selesai)
})

test("restore: setelah beralih, restore baru dimulai dari workspace baru dan yang lama tetap terpakai", () => {
  const siap = lanjutKeBeralih(hingga(awal(), VALID, BARU))
  assert.equal(mulaiRestoreBaru(siap), siap)

  const selesai = beralih(siap)
  assert.deepEqual(selesai.terpakai.at(-1), { path: AKTIF, peran: "workspace sebelumnya" })

  const baru = mulaiRestoreBaru(selesai)
  assert.equal(baru.langkah, "pilih")
  assert.equal(baru.paketId, null)
  assert.equal(baru.workspaceAktif, BARU)
  assert.deepEqual(baru.terpakai, selesai.terpakai)
  assert.match(validasiDirektori(AKTIF, baru.workspaceAktif, baru.terpakai)!, /sudah dipakai/)
  assert.match(validasiDirektori(BARU, baru.workspaceAktif, baru.terpakai)!, /workspace aktif/)
})

test("kandidat restore fixture: validasi per paket dan keterbacaan sumbernya", () => {
  const hasil = Object.fromEntries(
    kandidatRestore.map((item) => [
      item.id,
      validasiPaket(item.paket).map((m) => m.kode),
    ]),
  )
  assert.deepEqual(hasil, {
    "pkg-20261201": ["versi-skema"],
    "pkg-20261129": [],
    "pkg-20261128": [],
    "pkg-20261126": [],
    "pkg-20261125": ["berkas-hilang", "berkas-hilang"],
    "pkg-20261118": ["checksum", "checksum"],
  })

  const terbaca = Object.fromEntries(
    kandidatRestore.map((item) => [
      item.id,
      alasanPaketTakTerbaca(tujuan(item.tujuanId)) === null,
    ]),
  )
  assert.deepEqual(terbaca, {
    "pkg-20261201": true,
    "pkg-20261129": false,
    "pkg-20261128": true,
    "pkg-20261126": true,
    "pkg-20261125": true,
    "pkg-20261118": true,
  })

  const utuh = kandidat("pkg-20261129")
  assert.equal(utuh.checksum, backupTerakhir.checksum)
  assert.equal(utuh.dibuatPada, backupTerakhir.selesaiPada)
  assert.equal(utuh.sumber, backupTerakhir.tujuan)
})

test("kandidat restore fixture: setiap paket berasal dari jalan backup yang cocok", () => {
  for (const item of kandidatRestore) {
    if (item.jalanId === null) {
      assert.equal(item.id, "pkg-20261201")
      assert.ok(item.paket.manifest.versiSkema > VERSI_SKEMA_APLIKASI)
      continue
    }
    const jalan = riwayatBackup.find((j) => j.id === item.jalanId)!
    assert.equal(jalan.hasil, "terverifikasi", item.id)
    assert.equal(item.dibuatPada, jalan.waktu, item.id)
    assert.equal(item.sumber, jalan.tujuan, item.id)
    assert.equal(item.ukuranMb, jalan.ukuranMb, item.id)
    assert.equal(item.checksum, jalan.checksum, item.id)
    assert.equal(item.paket.manifest.versiSkema, jalan.versiSkema, item.id)
    assert.equal(item.id, `pkg-${jalan.id.slice(4)}`)
  }
})

test("kandidat restore fixture: isi paket dan ringkasan verifikasi tidak lebih baru dari paketnya", () => {
  for (const item of [...kandidatRestore, kandidatSesi(sesiTerverifikasi)]) {
    const batas = kunciWib(item.dibuatPada)
    for (const berkas of item.paket.manifest.berkas) {
      const tanggal = /\d{4}-\d{2}-\d{2}/.exec(berkas.path)?.[0]
      if (tanggal) assert.ok(tanggal <= batas, `${item.id}: ${berkas.path}`)
    }

    if (item.ringkasan === null) continue
    const paths = item.paket.manifest.berkas.map((berkas) => berkas.path)
    const { dokumenAsli, mom } = item.ringkasan
    assert.ok(
      paths.some((path) => path.startsWith(`documents/${dokumenAsli.id}/`)),
      `${item.id}: ${dokumenAsli.id}`,
    )
    assert.equal(
      mom.jumlah,
      paths.filter((path) => path.startsWith("knowledge/mom/")).length,
      item.id,
    )
  }
})

test("kandidat restore fixture: tersedia paket valid di drive yang tersambung untuk alur restore", () => {
  const bisa = kandidatRestore.filter(
    (item) =>
      alasanPaketTakTerbaca(tujuan(item.tujuanId)) === null &&
      validasiPaket(item.paket).length === 0 &&
      item.ringkasan !== null &&
      cekVerifikasi(item.ringkasan).every((c) => c.lulus),
  )
  assert.deepEqual(
    bisa.map((item) => item.id),
    ["pkg-20261128"],
  )
})

const sesiTerverifikasi: JalanBackup = {
  id: "run-sesi-11",
  waktu: "2026-12-02T02:32:00Z",
  tujuan: tujuan("arsip-02").nama,
  ukuranMb: workspaceAktifAwal.ukuranPaketMb,
  versiSkema: workspaceAktifAwal.versiSkema,
  checksum: `sha256:${checksumSimulasi("run-sesi-11")}`,
  hasil: "terverifikasi",
  alasan: null,
}

test("kandidat dari backup sesi: paket baru lolos validasi dan verifikasi", () => {
  const baru = kandidatSesi(sesiTerverifikasi)
  assert.equal(baru.id, "pkg-sesi-11")
  assert.equal(baru.tujuanId, "arsip-02")
  assert.deepEqual(validasiPaket(baru.paket), [])
  assert.ok(cekVerifikasi(baru.ringkasan!).every((c) => c.lulus))
  assert.equal(baru.ringkasan!.dokumenAsli.id, "d01")
})

test("riwayat terbaru dulu: waktu sama dimenangkan percobaan yang belakangan, sama dengan percobaan terakhir", () => {
  const kembar: JalanBackup[] = [
    { ...riwayatBackup[0]!, id: "a", waktu: "2026-12-02T02:32:00Z", hasil: "tertunda" },
    { ...riwayatBackup[0]!, id: "b", waktu: "2026-12-02T02:32:00Z" },
    { ...riwayatBackup[0]!, id: "c", waktu: "2026-12-02T02:32:00Z", hasil: "gagal" },
  ]
  const urut = riwayatTerbaruDulu([...riwayatBackup, ...kembar])
  assert.deepEqual(
    urut.slice(0, 3).map((j) => j.id),
    ["c", "b", "a"],
  )
  assert.equal(urut[0], percobaanTerakhir([...riwayatBackup, ...kembar]))
  assert.equal(urut.length, riwayatBackup.length + 3)
  assert.equal(riwayatTerbaruDulu(riwayatBackup)[0]!.id, "run-20261202")
  assert.deepEqual(riwayatTerbaruDulu([]), [])
})

test("checksum simulasi deterministik, 32 heksadesimal, dan berbeda per masukan", () => {
  assert.equal(checksumSimulasi("a"), checksumSimulasi("a"))
  assert.match(checksumSimulasi("a"), /^[0-9a-f]{32}$/)
  assert.notEqual(checksumSimulasi("a"), checksumSimulasi("b"))
})

test("ukuran tampil dalam MB atau GB", () => {
  assert.equal(formatUkuranMb(96), "96 MB")
  assert.equal(formatUkuranMb(184), "184 MB")
  assert.equal(formatUkuranMb(1024), "1 GB")
  assert.equal(formatUkuranMb(238_000), "232,4 GB")
})

test("status backup eksternal menggabungkan sukses terakhir, percobaan terakhir, dan jadwal", () => {
  const status = statusBackupEksternal(riwayatBackup, "harian", SEKARANG)
  assert.equal(status.terakhir, backupEksternalTerakhir(riwayatBackup))
  assert.equal(status.percobaan, percobaanTerakhir(riwayatBackup))
  assert.equal(status.jatuhTempo, true)
  assert.equal(statusBackupEksternal(riwayatBackup, "manual", SEKARANG).jatuhTempo, false)
  assert.deepEqual(statusBackupEksternal([], "harian", SEKARANG), {
    terakhir: null,
    percobaan: null,
    jatuhTempo: true,
  })
})
