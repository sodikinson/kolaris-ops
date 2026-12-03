import assert from "node:assert/strict"
import { test } from "node:test"
import {
  catatanBackup,
  formatUkuran,
  langkahRestore,
  percobaanBermasalah,
  ringkasChecksum,
  statusMeta,
  usulanDirektoriPulih,
  waktuRun,
  type BackupRun,
  type KeadaanRestore,
} from "./backup.ts"
import { formatTanggalJam } from "./format.ts"

const run = (status: BackupRun["status"], ubah: Partial<BackupRun> = {}): BackupRun => ({
  id: `bk-${status}`,
  mulaiPada: "2026-12-03T02:00:00Z",
  selesaiPada: "2026-12-03T02:01:00Z",
  tujuan: "/Volumes/Cadangan/kolaris-ops",
  paket: status === "terverifikasi" ? "/Volumes/Cadangan/kolaris-ops/kolaris-ops-20261203T020100Z" : null,
  ukuranByte: status === "terverifikasi" ? 4096 : null,
  skemaVersi: 1,
  checksum: status === "terverifikasi" ? "a".repeat(64) : null,
  status,
  alasan: status === "terverifikasi" ? null : "Folder tujuan tidak ditemukan.",
  ...ubah,
})

test("status backup: tiga hasil dengan label teks dan tone berbeda", () => {
  assert.deepEqual(Object.keys(statusMeta), ["terverifikasi", "tertunda", "gagal"])
  assert.equal(new Set(Object.values(statusMeta).map((meta) => meta.tone)).size, 3)
  assert.equal(statusMeta.terverifikasi.label, "Terverifikasi")
})

test("waktuRun memakai waktu selesai, dan waktu mulai bila belum selesai", () => {
  assert.equal(waktuRun(run("terverifikasi")), "2026-12-03T02:01:00Z")
  assert.equal(waktuRun(run("gagal", { selesaiPada: null })), "2026-12-03T02:00:00Z")
})

test("percobaanBermasalah: hanya percobaan terbaru yang tidak terverifikasi", () => {
  assert.equal(percobaanBermasalah({ runs: [] }), null)
  assert.equal(percobaanBermasalah({ runs: [run("terverifikasi")] }), null)
  const tertunda = run("tertunda")
  assert.equal(percobaanBermasalah({ runs: [tertunda, run("terverifikasi")] }), tertunda)
  assert.equal(percobaanBermasalah({ runs: [run("terverifikasi"), run("gagal")] }), null)
})

test("formatUkuran: satuan mengikuti besar paket, tanpa pembulatan ke 0 MB", () => {
  assert.equal(formatUkuran(0), "0 B")
  assert.equal(formatUkuran(900), "900 B")
  assert.equal(formatUkuran(4096), "4 KB")
  assert.equal(formatUkuran(150 * 1024), "150 KB")
  assert.equal(formatUkuran(1.5 * 1024 ** 2), "1,5 MB")
  assert.equal(formatUkuran(1.2 * 1024 ** 3), "1,2 GB")
})

test("ringkasChecksum memotong sha256 panjang dan membiarkan yang pendek", () => {
  const sha = `${"ab".repeat(16)}${"cd".repeat(16)}`
  assert.equal(ringkasChecksum(sha), `${sha.slice(0, 15)}…${sha.slice(-4)}`)
  assert.equal(ringkasChecksum("pendek"), "pendek")
})

test("usulanDirektoriPulih: folder saudara workspace aktif dengan tanggal WIB server", () => {
  assert.equal(
    usulanDirektoriPulih("/Users/ari/Library/Application Support/kolaris-ops/workspace", "2026-12-03"),
    "/Users/ari/Library/Application Support/kolaris-ops/kolaris-ops-pulih-2026-12-03",
  )
  assert.equal(
    usulanDirektoriPulih("/data/ws/", "2026-12-03"),
    "/data/kolaris-ops-pulih-2026-12-03",
  )
})

const valid = { valid: true, masalah: [], skemaVersi: 1, dibuatPada: "2026-12-03T02:01:00Z" }
const ditolak = { ...valid, valid: false, masalah: ["checksum tidak cocok"] }
const hasil = { direktori: "/data/pulih", verifikasi: { actions: 25, integritas: "ok" } }
const aktif = { workspace: "/data/pulih", perluRestart: true }
const awal: KeadaanRestore = { validasi: null, paketDitolak: false, hasil: null, aktif: null }

test("langkahRestore: tiap langkah hanya terbuka setelah langkah sebelumnya selesai", () => {
  const boleh = (k: KeadaanRestore) => langkahRestore(k).boleh
  assert.deepEqual(langkahRestore(awal).status, ["sekarang", "berikutnya", "berikutnya"])
  assert.deepEqual(boleh(awal), { pulihkan: false, aktifkan: false })

  const sesudahValidasi = { ...awal, validasi: valid }
  assert.deepEqual(langkahRestore(sesudahValidasi).status, ["selesai", "sekarang", "berikutnya"])
  assert.deepEqual(boleh(sesudahValidasi), { pulihkan: true, aktifkan: false })

  const sesudahRestore = { ...sesudahValidasi, hasil }
  assert.deepEqual(langkahRestore(sesudahRestore).status, ["selesai", "selesai", "sekarang"])
  assert.deepEqual(boleh(sesudahRestore), { pulihkan: false, aktifkan: true })

  const sesudahAktif = { ...sesudahRestore, aktif }
  assert.deepEqual(langkahRestore(sesudahAktif).status, ["selesai", "selesai", "selesai"])
  assert.deepEqual(boleh(sesudahAktif), { pulihkan: false, aktifkan: false })
})

test("langkahRestore: hasil restore bertahan walau validasi dihapus karena path paket diubah", () => {
  const k = { ...awal, hasil }
  assert.deepEqual(langkahRestore(k).status, ["selesai", "selesai", "sekarang"])
  assert.deepEqual(langkahRestore(k).boleh, { pulihkan: false, aktifkan: true })
})

test("langkahRestore: paket ditolak, saat validasi atau saat restore, menutup langkah berikutnya", () => {
  const saatValidasi = langkahRestore({ ...awal, validasi: ditolak })
  assert.deepEqual(saatValidasi.status, ["ditolak", "berikutnya", "berikutnya"])
  assert.deepEqual(saatValidasi.boleh, { pulihkan: false, aktifkan: false })

  const saatRestore = langkahRestore({ ...awal, validasi: valid, paketDitolak: true })
  assert.deepEqual(saatRestore.status, ["ditolak", "berikutnya", "berikutnya"])
  assert.deepEqual(saatRestore.boleh, { pulihkan: false, aktifkan: false })
  assert.deepEqual(langkahRestore({ ...awal, paketDitolak: true }).status, [
    "ditolak",
    "berikutnya",
    "berikutnya",
  ])
})

test("catatanBackup: tiap hasil punya tone sendiri dan tertunda atau gagal tidak tampil sebagai sukses", () => {
  const sukses = catatanBackup(run("terverifikasi"), false)
  assert.equal(sukses.tone, "success")
  assert.match(sukses.isi, /kolaris-ops-20261203T020100Z/)

  const tertunda = catatanBackup(run("tertunda"), false)
  assert.equal(tertunda.tone, "warning")
  assert.match(tertunda.isi, /^Folder tujuan tidak ditemukan\. Jalankan Backup sekarang lagi/)

  const turunan = catatanBackup(run("tertunda"), true)
  assert.equal(turunan.title, "Percobaan backup terakhir tertunda")
  assert.ok(turunan.isi.startsWith(`${formatTanggalJam("2026-12-03T02:01:00Z")}. `))
})

test("catatanBackup: gagal tanpa awalan ganda dan dengan pemisah kalimat", () => {
  const gagal = catatanBackup(run("gagal", { alasan: "Backup gagal: verifikasi salinan gagal (tabel hilang)" }), false)
  assert.equal(gagal.tone, "danger")
  assert.equal(gagal.title, "Backup gagal")
  assert.equal(
    gagal.isi,
    "Verifikasi salinan gagal (tabel hilang). Backup eksternal terakhir tidak berubah.",
  )
})
