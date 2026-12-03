import { formatAngka, type DateInput } from "./format.ts"
import { kunciWib, seninPekan } from "./tanggal.ts"

export const VERSI_PAKET_DIDUKUNG: readonly number[] = [1]
export const VERSI_SKEMA_APLIKASI = 7
export const BERKAS_SNAPSHOT_DB = "db/kolaris-ops.sqlite"

export interface BerkasPaket {
  path: string
  sha256: string
}

export interface ManifestBackup {
  versiPaket: number
  versiSkema: number
  dibuatPada: string
  berkas: readonly BerkasPaket[]
}

export interface PaketBackup {
  manifest: ManifestBackup
  isi: readonly BerkasPaket[]
}

export type KodeMasalah =
  | "versi-paket"
  | "versi-skema"
  | "manifest"
  | "path"
  | "berkas-hilang"
  | "checksum"

export interface MasalahPaket {
  kode: KodeMasalah
  pesan: string
  path?: string
}

export interface OpsiValidasi {
  versiPaket?: readonly number[]
  versiSkema?: number
}

function pathAman(path: string): boolean {
  return path !== "" && !path.startsWith("/") && !path.split("/").includes("..")
}

export function validasiPaket(
  paket: PaketBackup,
  {
    versiPaket = VERSI_PAKET_DIDUKUNG,
    versiSkema = VERSI_SKEMA_APLIKASI,
  }: OpsiValidasi = {},
): MasalahPaket[] {
  const { manifest, isi } = paket

  // Format manifest versi lain tidak bisa dibaca, jadi pemeriksaan isi tidak berarti.
  if (!versiPaket.includes(manifest.versiPaket)) {
    return [
      {
        kode: "versi-paket",
        pesan: `Versi paket ${manifest.versiPaket} tidak dikenali. Aplikasi ini membaca paket versi ${versiPaket.join(", ")}.`,
      },
    ]
  }

  const masalah: MasalahPaket[] = []

  if (!Number.isInteger(manifest.versiSkema) || manifest.versiSkema < 1) {
    masalah.push({
      kode: "versi-skema",
      pesan: `Versi skema ${manifest.versiSkema} pada manifest tidak valid.`,
    })
  } else if (manifest.versiSkema > versiSkema) {
    masalah.push({
      kode: "versi-skema",
      pesan: `Paket memakai skema ${manifest.versiSkema}, lebih baru dari skema ${versiSkema} yang didukung aplikasi ini. Perbarui kolaris-ops lalu coba lagi.`,
    })
  }

  if (!manifest.berkas.some((berkas) => berkas.path === BERKAS_SNAPSHOT_DB)) {
    masalah.push({
      kode: "manifest",
      pesan: `Manifest tidak mencantumkan snapshot SQLite (${BERKAS_SNAPSHOT_DB}).`,
      path: BERKAS_SNAPSHOT_DB,
    })
  }

  const tersedia = new Map(isi.map((berkas) => [berkas.path, berkas.sha256]))
  for (const berkas of manifest.berkas) {
    if (!pathAman(berkas.path)) {
      masalah.push({
        kode: "path",
        pesan: `Path ${berkas.path} tidak aman: harus relatif dan tidak keluar dari paket.`,
        path: berkas.path,
      })
      continue
    }
    const aktual = tersedia.get(berkas.path)
    if (aktual === undefined) {
      masalah.push({
        kode: "berkas-hilang",
        pesan: `${berkas.path} tercantum di manifest tetapi tidak ada di paket.`,
        path: berkas.path,
      })
    } else if (aktual.toLowerCase() !== berkas.sha256.toLowerCase()) {
      masalah.push({
        kode: "checksum",
        pesan: `Checksum ${berkas.path} tidak cocok dengan manifest. Berkas rusak atau berubah setelah backup.`,
        path: berkas.path,
      })
    }
  }

  return masalah
}

export function checksumSimulasi(seed: string): string {
  let hasil = ""
  for (let putaran = 0; putaran < 4; putaran++) {
    let h = (0x811c9dc5 ^ Math.imul(putaran + 1, 0x9e3779b1)) >>> 0
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i)
      h = Math.imul(h, 0x01000193) >>> 0
    }
    hasil += h.toString(16).padStart(8, "0")
  }
  return hasil
}

export function formatUkuranMb(mb: number): string {
  return mb >= 1024 ? `${formatAngka(mb / 1024, 1)} GB` : `${formatAngka(mb)} MB`
}

export type HasilBackup = "terverifikasi" | "tertunda" | "gagal"

export interface JalanBackup {
  id: string
  waktu: string
  tujuan: string
  ukuranMb: number | null
  versiSkema: number
  checksum: string | null
  hasil: HasilBackup
  alasan: string | null
}

export interface TujuanBackup {
  id: string
  nama: string
  path: string
  tersambung: boolean
  ruangBebasMb: number | null
}

export const langkahBackup = [
  { id: "snapshot", label: "Snapshot SQLite yang konsisten" },
  { id: "berkas", label: "Mengumpulkan berkas arsip dan Markdown" },
  { id: "manifest", label: "Menulis manifest dan checksum" },
  { id: "salin", label: "Menyalin ke folder tujuan" },
  { id: "verifikasi", label: "Memverifikasi salinan di tujuan" },
] as const

export type LangkahBackupId = (typeof langkahBackup)[number]["id"]

export function kemajuanBackup(indeks: number): {
  selesai: number
  total: number
  persen: number
} {
  const total = langkahBackup.length
  const selesai = Math.min(total, Math.max(0, indeks))
  return { selesai, total, persen: Math.round((selesai / total) * 100) }
}

export type KeadaanBackup =
  | { fase: "berjalan"; indeks: number }
  | { fase: "terverifikasi" }
  | { fase: "tertunda"; alasan: string }
  | { fase: "gagal"; langkah: LangkahBackupId; alasan: string }

export type HasilLangkah =
  | { jenis: "ok" }
  | { jenis: "tujuan-hilang"; alasan: string }
  | { jenis: "gagal"; alasan: string }

export function alasanTujuanHilang(nama: string): string {
  return `${nama} tidak tersambung. Backup dicoba lagi saat drive tersambung.`
}

export function mulaiBackup(
  tujuan: Pick<TujuanBackup, "nama" | "tersambung">,
): KeadaanBackup {
  return tujuan.tersambung
    ? { fase: "berjalan", indeks: 0 }
    : { fase: "tertunda", alasan: alasanTujuanHilang(tujuan.nama) }
}

export function majuBackup(
  keadaan: KeadaanBackup,
  hasil: HasilLangkah,
): KeadaanBackup {
  if (keadaan.fase !== "berjalan") return keadaan
  if (hasil.jenis === "tujuan-hilang") {
    return { fase: "tertunda", alasan: hasil.alasan }
  }
  if (hasil.jenis === "gagal") {
    return {
      fase: "gagal",
      langkah: langkahBackup[keadaan.indeks]!.id,
      alasan: hasil.alasan,
    }
  }
  return keadaan.indeks === langkahBackup.length - 1
    ? { fase: "terverifikasi" }
    : { fase: "berjalan", indeks: keadaan.indeks + 1 }
}

export function hasilLangkahSimulasi(
  langkah: LangkahBackupId,
  tujuan: TujuanBackup,
  ukuranPaketMb: number,
): HasilLangkah {
  if (langkah !== "salin") return { jenis: "ok" }
  if (!tujuan.tersambung) {
    return { jenis: "tujuan-hilang", alasan: alasanTujuanHilang(tujuan.nama) }
  }
  if (tujuan.ruangBebasMb !== null && tujuan.ruangBebasMb < ukuranPaketMb) {
    return {
      jenis: "gagal",
      alasan: `Ruang kosong ${formatUkuranMb(tujuan.ruangBebasMb)} tidak cukup untuk paket ${formatUkuranMb(ukuranPaketMb)}.`,
    }
  }
  return { jenis: "ok" }
}

export interface KonteksJalan {
  id: string
  waktu: string
  tujuan: string
  ukuranMb: number
  versiSkema: number
  checksum: string
}

export function catatJalan(
  keadaan: KeadaanBackup,
  { id, waktu, tujuan, ukuranMb, versiSkema, checksum }: KonteksJalan,
): JalanBackup | null {
  const dasar = { id, waktu, tujuan, versiSkema }
  switch (keadaan.fase) {
    case "berjalan":
      return null
    case "terverifikasi":
      return { ...dasar, ukuranMb, checksum, hasil: "terverifikasi", alasan: null }
    case "tertunda":
      return {
        ...dasar,
        ukuranMb: null,
        checksum: null,
        hasil: "tertunda",
        alasan: keadaan.alasan,
      }
    case "gagal": {
      const label = langkahBackup.find((l) => l.id === keadaan.langkah)!.label
      return {
        ...dasar,
        ukuranMb: null,
        checksum: null,
        hasil: "gagal",
        alasan: `Gagal pada langkah "${label}": ${keadaan.alasan}`,
      }
    }
  }
}

function terbaru(
  riwayat: readonly JalanBackup[],
  cocok: (jalan: JalanBackup) => boolean,
): JalanBackup | null {
  let hasil: JalanBackup | null = null
  for (const jalan of riwayat) {
    if (!cocok(jalan)) continue
    if (hasil === null || Date.parse(jalan.waktu) >= Date.parse(hasil.waktu)) {
      hasil = jalan
    }
  }
  return hasil
}

export function backupEksternalTerakhir(
  riwayat: readonly JalanBackup[],
): JalanBackup | null {
  return terbaru(riwayat, (jalan) => jalan.hasil === "terverifikasi")
}

export function percobaanTerakhir(
  riwayat: readonly JalanBackup[],
): JalanBackup | null {
  return terbaru(riwayat, () => true)
}

export function riwayatTerbaruDulu(
  riwayat: readonly JalanBackup[],
): JalanBackup[] {
  return riwayat
    .map((jalan, urutan) => ({ jalan, urutan }))
    .sort(
      (a, b) =>
        Date.parse(b.jalan.waktu) - Date.parse(a.jalan.waktu) || b.urutan - a.urutan,
    )
    .map(({ jalan }) => jalan)
}

export type FrekuensiBackup = "harian" | "mingguan" | "manual"

export function backupJatuhTempo(
  terakhirTerverifikasi: JalanBackup | null,
  frekuensi: FrekuensiBackup,
  now: DateInput,
): boolean {
  if (frekuensi === "manual") return false
  if (terakhirTerverifikasi === null) return true
  const hariIni = kunciWib(now)
  const batas = frekuensi === "harian" ? hariIni : seninPekan(hariIni)
  return kunciWib(terakhirTerverifikasi.waktu) < batas
}

export interface StatusBackupEksternal {
  terakhir: JalanBackup | null
  percobaan: JalanBackup | null
  jatuhTempo: boolean
}

export function statusBackupEksternal(
  riwayat: readonly JalanBackup[],
  frekuensi: FrekuensiBackup,
  now: DateInput,
): StatusBackupEksternal {
  const terakhir = backupEksternalTerakhir(riwayat)
  return {
    terakhir,
    percobaan: percobaanTerakhir(riwayat),
    jatuhTempo: backupJatuhTempo(terakhir, frekuensi, now),
  }
}

export type JenisEnkripsi = "volume" | "paket"

export interface PengaturanBackup {
  tujuanId: string
  frekuensi: FrekuensiBackup
  enkripsi: JenisEnkripsi
  pahamKunci: boolean
}

export interface GalatPengaturan {
  tujuanId?: string
  pahamKunci?: string
}

export function validasiPengaturan(
  pengaturan: PengaturanBackup,
  tujuan: readonly Pick<TujuanBackup, "id">[],
): GalatPengaturan {
  const galat: GalatPengaturan = {}
  if (!tujuan.some((item) => item.id === pengaturan.tujuanId)) {
    galat.tujuanId = "Pilih folder tujuan backup."
  }
  if (pengaturan.enkripsi === "paket" && !pengaturan.pahamKunci) {
    galat.pahamKunci =
      "Centang pernyataan ini untuk memakai paket terenkripsi. Tanpa kunci pemulihan, paket tidak bisa dibuka."
  }
  return galat
}

export type IdCek = "dokumen-asli" | "mom" | "action" | "laporan-final"

export interface CekVerifikasi {
  id: IdCek
  label: string
  lulus: boolean
  rincian: string
}

export interface RingkasanIsi {
  dokumenAsli: {
    id: string
    nama: string
    ditemukan: boolean
    checksumCocok: boolean
  }
  mom: { jumlah: number; terbaru: string }
  action: { jumlah: number }
  laporanFinal: { id: string; periode: string; snapshotUtuh: boolean }
}

export function cekVerifikasi(ringkasan: RingkasanIsi): CekVerifikasi[] {
  const { dokumenAsli, mom, action, laporanFinal } = ringkasan
  const dokumenLulus = dokumenAsli.ditemukan && dokumenAsli.checksumCocok

  return [
    {
      id: "dokumen-asli",
      label: "Satu dokumen asli terbuka",
      lulus: dokumenLulus,
      rincian: !dokumenAsli.ditemukan
        ? `${dokumenAsli.nama} (${dokumenAsli.id}) tidak ditemukan di arsip hasil pemulihan.`
        : dokumenAsli.checksumCocok
          ? `${dokumenAsli.nama} (${dokumenAsli.id}) terbuka dan checksum berkasnya cocok.`
          : `${dokumenAsli.nama} (${dokumenAsli.id}) ditemukan tetapi checksum berkasnya tidak cocok.`,
    },
    {
      id: "mom",
      label: "MoM ditemukan",
      lulus: mom.jumlah > 0,
      rincian:
        mom.jumlah > 0
          ? `${formatAngka(mom.jumlah)} MoM ditemukan, terbaru: ${mom.terbaru}.`
          : "Tidak ada MoM di hasil pemulihan.",
    },
    {
      id: "action",
      label: "Action tampil",
      lulus: action.jumlah > 0,
      rincian:
        action.jumlah > 0
          ? `${formatAngka(action.jumlah)} action terdaftar di Action Tracker.`
          : "Tidak ada action di hasil pemulihan.",
    },
    {
      id: "laporan-final",
      label: "Laporan final dapat diekspor ulang",
      lulus: laporanFinal.snapshotUtuh,
      rincian: laporanFinal.snapshotUtuh
        ? `Laporan final ${laporanFinal.id} (${laporanFinal.periode}) utuh dan bisa diekspor ulang dari snapshot-nya.`
        : `Snapshot laporan final ${laporanFinal.id} (${laporanFinal.periode}) tidak utuh, ekspor ulang tidak bisa dijamin.`,
    },
  ]
}

export interface DirektoriTerpakai {
  path: string
  peran: string
}

const PERAN_TUJUAN = "folder tujuan backup"
const PERAN_HASIL_PULIH = "hasil pemulihan sebelumnya"
const PERAN_WORKSPACE_LAMA = "workspace sebelumnya"

export function terpakaiDariTujuan(
  tujuan: readonly Pick<TujuanBackup, "path">[],
): DirektoriTerpakai[] {
  return tujuan.map(({ path }) => ({ path, peran: PERAN_TUJUAN }))
}

const tanpaGarisAkhir = (path: string) => path.replace(/\/+$/, "")

function hubungan(baru: string, lain: string): "sama" | "dalam" | "memuat" | null {
  const dasar = tanpaGarisAkhir(lain)
  if (baru === dasar) return "sama"
  if (baru.startsWith(`${dasar}/`)) return "dalam"
  if (dasar.startsWith(`${baru}/`)) return "memuat"
  return null
}

export function validasiDirektori(
  path: string,
  workspaceAktif: string,
  terpakai: readonly DirektoriTerpakai[] = [],
): string | null {
  const nilai = path.trim()
  if (nilai === "") return "Isi path direktori tujuan."
  if (!nilai.startsWith("/")) return "Gunakan path absolut yang diawali /."
  if (nilai.split("/").includes("..")) return "Path tidak boleh memuat .."

  const baru = tanpaGarisAkhir(nilai)
  const terhadapAktif = hubungan(baru, workspaceAktif)
  if (terhadapAktif === "sama" || terhadapAktif === "dalam") {
    return "Direktori ini adalah workspace aktif atau berada di dalamnya. Pilih direktori baru di luarnya."
  }
  if (terhadapAktif === "memuat") {
    return "Direktori ini memuat workspace aktif. Pilih direktori baru di luarnya."
  }
  for (const { path: lain, peran } of terpakai) {
    const terhadap = hubungan(baru, lain)
    if (terhadap === "sama" || terhadap === "dalam") {
      return `Direktori ini sudah dipakai: ${lain} (${peran}) atau berada di dalamnya. Pilih direktori baru yang belum dipakai.`
    }
    if (terhadap === "memuat") {
      return `Direktori ini memuat ${lain} (${peran}). Pilih direktori baru di luarnya.`
    }
  }
  return null
}

export function usulanDirektori(
  workspaceAktif: string,
  dibuatPada: DateInput,
  terpakai: readonly DirektoriTerpakai[],
): string {
  const induk = tanpaGarisAkhir(workspaceAktif).replace(/\/[^/]+$/, "")
  const dasar = `${induk}/kolaris-ops-pulih-${kunciWib(dibuatPada)}`
  for (let n = 1; n <= terpakai.length + 1; n++) {
    const usulan = n === 1 ? dasar : `${dasar}-${n}`
    if (validasiDirektori(usulan, workspaceAktif, terpakai) === null) return usulan
  }
  return dasar
}

export type LangkahRestore =
  | "pilih"
  | "validasi"
  | "direktori"
  | "verifikasi"
  | "beralih"
  | "selesai"

export const urutanRestore: readonly LangkahRestore[] = [
  "pilih",
  "validasi",
  "direktori",
  "verifikasi",
  "beralih",
  "selesai",
]

export interface KeadaanRestore {
  langkah: LangkahRestore
  paketId: string | null
  masalah: readonly MasalahPaket[]
  direktoriBaru: string | null
  cek: readonly CekVerifikasi[]
  workspaceAktif: string
  terpakai: readonly DirektoriTerpakai[]
}

export function awalRestore(
  workspaceAktif: string,
  terpakai: readonly DirektoriTerpakai[] = [],
): KeadaanRestore {
  return {
    langkah: "pilih",
    paketId: null,
    masalah: [],
    direktoriBaru: null,
    cek: [],
    workspaceAktif,
    terpakai,
  }
}

export function alasanPaketTakTerbaca(
  sumber: Pick<TujuanBackup, "nama" | "tersambung">,
): string | null {
  return sumber.tersambung
    ? null
    : `${sumber.nama} tidak tersambung, jadi paket di dalamnya belum bisa dibaca. Sambungkan drive lalu pilih paket ini.`
}

export function pilihPaket(
  keadaan: KeadaanRestore,
  paketId: string,
  sumber: Pick<TujuanBackup, "nama" | "tersambung">,
): KeadaanRestore {
  if (keadaan.langkah !== "pilih" || alasanPaketTakTerbaca(sumber) !== null) {
    return keadaan
  }
  return { ...keadaan, paketId }
}

export function validasiRestore(
  keadaan: KeadaanRestore,
  paket: PaketBackup,
): KeadaanRestore {
  if (keadaan.langkah !== "pilih" || keadaan.paketId === null) return keadaan
  return { ...keadaan, langkah: "validasi", masalah: validasiPaket(paket) }
}

export function lanjutKeDirektori(keadaan: KeadaanRestore): KeadaanRestore {
  return keadaan.langkah === "validasi" && keadaan.masalah.length === 0
    ? { ...keadaan, langkah: "direktori" }
    : keadaan
}

export function pulihkan(
  keadaan: KeadaanRestore,
  direktori: string,
  ringkasan: RingkasanIsi,
): KeadaanRestore {
  if (keadaan.langkah !== "direktori") return keadaan
  if (validasiDirektori(direktori, keadaan.workspaceAktif, keadaan.terpakai) !== null) {
    return keadaan
  }
  return {
    ...keadaan,
    langkah: "verifikasi",
    direktoriBaru: tanpaGarisAkhir(direktori.trim()),
    cek: cekVerifikasi(ringkasan),
  }
}

export function verifikasiLulus(keadaan: KeadaanRestore): boolean {
  return keadaan.cek.length > 0 && keadaan.cek.every((cek) => cek.lulus)
}

export function lanjutKeBeralih(keadaan: KeadaanRestore): KeadaanRestore {
  return keadaan.langkah === "verifikasi" && verifikasiLulus(keadaan)
    ? { ...keadaan, langkah: "beralih" }
    : keadaan
}

export function bolehBeralih(keadaan: KeadaanRestore): boolean {
  return (
    keadaan.langkah === "beralih" &&
    keadaan.masalah.length === 0 &&
    keadaan.direktoriBaru !== null &&
    verifikasiLulus(keadaan)
  )
}

export function beralih(keadaan: KeadaanRestore): KeadaanRestore {
  if (!bolehBeralih(keadaan)) return keadaan
  return {
    ...keadaan,
    langkah: "selesai",
    workspaceAktif: keadaan.direktoriBaru!,
    terpakai: [
      ...keadaan.terpakai,
      { path: keadaan.workspaceAktif, peran: PERAN_WORKSPACE_LAMA },
    ],
  }
}

export function ulangiRestore(keadaan: KeadaanRestore): KeadaanRestore {
  if (keadaan.langkah === "selesai") return keadaan
  return awalRestore(
    keadaan.workspaceAktif,
    keadaan.direktoriBaru === null
      ? keadaan.terpakai
      : [
          ...keadaan.terpakai,
          { path: keadaan.direktoriBaru, peran: PERAN_HASIL_PULIH },
        ],
  )
}

export function mulaiRestoreBaru(keadaan: KeadaanRestore): KeadaanRestore {
  return keadaan.langkah === "selesai"
    ? awalRestore(keadaan.workspaceAktif, keadaan.terpakai)
    : keadaan
}
