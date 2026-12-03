import type {
  BerkasPaket,
  JalanBackup,
  PaketBackup,
  PengaturanBackup,
  RingkasanIsi,
  TujuanBackup,
} from "@/lib/backup"
import { checksumSimulasi } from "../lib/backup.ts"
import { formatTanggal } from "../lib/format.ts"
import { labelRentang } from "../lib/tanggal.ts"
import { actions } from "./actions.ts"
import { backupTerakhir } from "./sync.ts"

export const workspaceAktifAwal = {
  path: "/Users/ari/kolaris-ops-workspace",
  versiSkema: 7,
  ukuranPaketMb: 186,
}

export interface BagianWorkspace {
  path: string
  deskripsi: string
  ikutBackup: boolean
}

export const bagianWorkspace: readonly BagianWorkspace[] = [
  {
    path: "db/kolaris-ops.sqlite",
    deskripsi: "Database utama: action, jadwal, relasi, dan snapshot laporan.",
    ikutBackup: true,
  },
  {
    path: "documents/",
    deskripsi: "Arsip dokumen asli beserta semua versinya.",
    ikutBackup: true,
  },
  {
    path: "knowledge/",
    deskripsi: "MoM dan keputusan dalam Markdown, bisa dibuka sebagai vault Obsidian.",
    ikutBackup: true,
  },
  {
    path: "cache/previews/",
    deskripsi: "Cache pratinjau dokumen. Dibuat ulang saat dibutuhkan, jadi tidak ikut backup.",
    ikutBackup: false,
  },
]

export const tujuanBackup: readonly TujuanBackup[] = [
  {
    id: "cadangan-kolaris",
    nama: "Drive eksternal Cadangan-Kolaris",
    path: "/Volumes/Cadangan-Kolaris/kolaris-ops",
    tersambung: false,
    ruangBebasMb: null,
  },
  {
    id: "arsip-02",
    nama: "Drive eksternal Arsip-02",
    path: "/Volumes/Arsip-02/kolaris-ops",
    tersambung: true,
    ruangBebasMb: 238_000,
  },
  {
    id: "flashdisk-kantor",
    nama: "Flashdisk kantor",
    path: "/Volumes/FLASH-KANTOR/kolaris-ops",
    tersambung: true,
    ruangBebasMb: 96,
  },
]

export const pengaturanBackupAwal: PengaturanBackup = {
  tujuanId: "cadangan-kolaris",
  frekuensi: "harian",
  enkripsi: "volume",
  pahamKunci: false,
}

const namaTujuan = (id: string) => tujuanBackup.find((t) => t.id === id)!.nama

const terverifikasi = (
  id: string,
  waktu: string,
  tujuanId: string,
  ukuranMb: number,
  versiSkema: number,
): JalanBackup => ({
  id,
  waktu,
  tujuan: namaTujuan(tujuanId),
  ukuranMb,
  versiSkema,
  checksum: `sha256:${checksumSimulasi(id)}`,
  hasil: "terverifikasi",
  alasan: null,
})

export const riwayatBackup: readonly JalanBackup[] = [
  terverifikasi("run-20261117", "2026-11-17T14:02:00Z", "cadangan-kolaris", 171, 6),
  terverifikasi("run-20261118", "2026-11-18T10:30:00Z", "flashdisk-kantor", 172, 6),
  terverifikasi("run-20261120", "2026-11-20T10:41:00Z", "cadangan-kolaris", 173, 6),
  terverifikasi("run-20261124", "2026-11-24T02:20:00Z", "cadangan-kolaris", 178, 7),
  terverifikasi("run-20261125", "2026-11-25T11:30:00Z", "flashdisk-kantor", 179, 7),
  terverifikasi("run-20261126", "2026-11-26T12:40:00Z", "arsip-02", 181, 7),
  {
    id: "run-20261127",
    waktu: "2026-11-27T10:48:00Z",
    tujuan: namaTujuan("cadangan-kolaris"),
    ukuranMb: null,
    versiSkema: 7,
    checksum: null,
    hasil: "gagal",
    alasan:
      'Gagal pada langkah "Memverifikasi salinan di tujuan": 2 berkas tidak cocok dengan manifest.',
  },
  terverifikasi("run-20261128", "2026-11-28T10:20:00Z", "arsip-02", 183, 7),
  {
    id: "run-20261129",
    waktu: backupTerakhir.selesaiPada,
    tujuan: backupTerakhir.tujuan,
    ukuranMb: backupTerakhir.ukuranMb,
    versiSkema: 7,
    checksum: backupTerakhir.checksum,
    hasil: "terverifikasi",
    alasan: null,
  },
  {
    id: "run-20261202",
    waktu: "2026-12-02T02:05:00Z",
    tujuan: namaTujuan("cadangan-kolaris"),
    ukuranMb: null,
    versiSkema: 7,
    checksum: null,
    hasil: "tertunda",
    alasan: `${namaTujuan("cadangan-kolaris")} tidak tersambung. Backup dicoba lagi saat drive tersambung.`,
  },
]

interface BerkasArsip {
  path: string
  sejak: string
  judul?: string
}

const katalogBerkas: readonly BerkasArsip[] = [
  { path: "db/kolaris-ops.sqlite", sejak: "2026-01-01T00:00:00Z" },
  { path: "config/pengaturan.json", sejak: "2026-01-01T00:00:00Z" },
  {
    path: "knowledge/mom/2026-11-16-briefing-senin.md",
    sejak: "2026-11-16T04:00:00Z",
    judul: "MoM Briefing Senin 16 Nov 2026",
  },
  {
    path: "knowledge/mom/2026-11-23-briefing-senin.md",
    sejak: "2026-11-23T04:00:00Z",
    judul: "MoM Briefing Senin 23 Nov 2026",
  },
  {
    path: "documents/d03/v1/mom-monthly-holding-2026-11.pdf",
    sejak: "2026-11-26T09:00:00Z",
    judul: "MoM Monthly Holding November 2026",
  },
  {
    path: "knowledge/mom/2026-11-26-monthly-holding.md",
    sejak: "2026-11-26T09:00:00Z",
    judul: "MoM Monthly Holding November 2026",
  },
  {
    path: "documents/d04/v1/mom-retrospective-2026-11-27.pdf",
    sejak: "2026-11-27T04:00:00Z",
    judul: "MoM Retrospective 27 Nov 2026",
  },
  {
    path: "knowledge/mom/2026-11-27-retrospective.md",
    sejak: "2026-11-27T04:00:00Z",
    judul: "MoM Retrospective 27 Nov 2026",
  },
  {
    path: "documents/d02/v1/mom-weekly-holding-2026-11-27.pdf",
    sejak: "2026-11-27T08:00:00Z",
    judul: "MoM Weekly Holding 27 Nov 2026",
  },
  {
    path: "knowledge/mom/2026-11-27-weekly-holding.md",
    sejak: "2026-11-27T08:00:00Z",
    judul: "MoM Weekly Holding 27 Nov 2026",
  },
  {
    path: "documents/d01/v1/mom-briefing-senin-2026-11-30.pdf",
    sejak: "2026-11-30T03:00:00Z",
    judul: "MoM Briefing Senin 30 Nov 2026",
  },
  {
    path: "knowledge/mom/2026-11-30-briefing-senin.md",
    sejak: "2026-11-30T03:00:00Z",
    judul: "MoM Briefing Senin 30 Nov 2026",
  },
]

const arsipSampai = (dibuatPada: string) =>
  katalogBerkas.filter((berkas) => Date.parse(berkas.sejak) <= Date.parse(dibuatPada))

const laporanFinal = (
  id: string,
  mulai: string,
  selesai: string,
  snapshotUtuh = true,
) => ({ id, periode: labelRentang(mulai, selesai), snapshotUtuh })

function ringkasanPaket(
  dibuatPada: string,
  jumlahAction: number,
  laporan: RingkasanIsi["laporanFinal"],
): RingkasanIsi {
  const arsip = arsipSampai(dibuatPada)
  const dokumen = arsip.filter((berkas) => berkas.path.startsWith("documents/")).at(-1)!
  const mom = arsip.filter((berkas) => berkas.path.startsWith("knowledge/mom/"))
  return {
    dokumenAsli: {
      id: dokumen.path.split("/")[1]!,
      nama: dokumen.judul!,
      ditemukan: true,
      checksumCocok: true,
    },
    mom: { jumlah: mom.length, terbaru: mom.at(-1)!.judul! },
    action: { jumlah: jumlahAction },
    laporanFinal: laporan,
  }
}

export interface KandidatRestore {
  id: string
  jalanId: string | null
  judul: string
  sumber: string
  tujuanId: string
  dibuatPada: string
  ukuranMb: number
  checksum: string
  paket: PaketBackup
  ringkasan: RingkasanIsi | null
}

function paketKandidat(
  seed: string,
  versiSkema: number,
  dibuatPada: string,
  ubah: (berkas: BerkasPaket[]) => BerkasPaket[] = (berkas) => berkas,
): PaketBackup {
  const manifest = arsipSampai(dibuatPada).map(({ path }) => ({
    path,
    sha256: checksumSimulasi(`${seed}:${path}`),
  }))
  return {
    manifest: { versiPaket: 1, versiSkema, dibuatPada, berkas: manifest },
    isi: ubah(manifest.map((berkas) => ({ ...berkas }))),
  }
}

function kandidatDariJalan(
  jalan: JalanBackup,
  ringkasan: RingkasanIsi | null,
  ubah?: (berkas: BerkasPaket[]) => BerkasPaket[],
): KandidatRestore {
  const tujuan = tujuanBackup.find((item) => item.nama === jalan.tujuan)!
  return {
    id: `pkg-${jalan.id.slice(4)}`,
    jalanId: jalan.id,
    judul: `Backup ${formatTanggal(jalan.waktu)}`,
    sumber: tujuan.nama,
    tujuanId: tujuan.id,
    dibuatPada: jalan.waktu,
    ukuranMb: jalan.ukuranMb!,
    checksum: jalan.checksum!,
    paket: paketKandidat(jalan.id, jalan.versiSkema, jalan.waktu, ubah),
    ringkasan,
  }
}

const jalanBackup = (id: string) => riwayatBackup.find((jalan) => jalan.id === id)!

const lap1120 = (snapshotUtuh: boolean) =>
  laporanFinal("lap-2026-11-20", "2026-11-16", "2026-11-20", snapshotUtuh)
const lap1127 = laporanFinal("lap-2026-11-27", "2026-11-23", "2026-11-27")

export const ringkasanPemulihan: RingkasanIsi = ringkasanPaket(
  jalanBackup("run-20261128").waktu,
  22,
  lap1127,
)

export const kandidatRestore: readonly KandidatRestore[] = [
  {
    id: "pkg-20261201",
    jalanId: null,
    judul: "Backup 1 Des 2026",
    sumber: namaTujuan("arsip-02"),
    tujuanId: "arsip-02",
    dibuatPada: "2026-12-01T09:00:00Z",
    ukuranMb: 190,
    checksum: `sha256:${checksumSimulasi("pkg-20261201")}`,
    paket: paketKandidat("pkg-20261201", 9, "2026-12-01T09:00:00Z"),
    ringkasan: null,
  },
  kandidatDariJalan(
    jalanBackup("run-20261129"),
    ringkasanPaket(jalanBackup("run-20261129").waktu, 22, lap1127),
  ),
  kandidatDariJalan(jalanBackup("run-20261128"), ringkasanPemulihan),
  kandidatDariJalan(
    jalanBackup("run-20261126"),
    ringkasanPaket(jalanBackup("run-20261126").waktu, 21, lap1120(false)),
  ),
  kandidatDariJalan(jalanBackup("run-20261125"), null, (isi) =>
    isi.filter(
      (berkas) =>
        berkas.path !== "knowledge/mom/2026-11-23-briefing-senin.md" &&
        berkas.path !== "config/pengaturan.json",
    ),
  ),
  kandidatDariJalan(jalanBackup("run-20261118"), null, (isi) =>
    isi.map((berkas) =>
      berkas.path === "db/kolaris-ops.sqlite" ||
      berkas.path === "knowledge/mom/2026-11-16-briefing-senin.md"
        ? { ...berkas, sha256: checksumSimulasi(`rusak:${berkas.path}`) }
        : berkas,
    ),
  ),
]

export function kandidatSesi(jalan: JalanBackup): KandidatRestore {
  return kandidatDariJalan(
    jalan,
    ringkasanPaket(jalan.waktu, actions.length, lap1127),
  )
}
