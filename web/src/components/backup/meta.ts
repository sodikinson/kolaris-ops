import type {
  FrekuensiBackup,
  HasilBackup,
  JenisEnkripsi,
  TujuanBackup,
} from "@/lib/backup"
import type { Tone } from "@/lib/status"

export const hasilMeta: Record<HasilBackup, { label: string; tone: Tone }> = {
  terverifikasi: { label: "Terverifikasi", tone: "success" },
  tertunda: { label: "Tertunda", tone: "warning" },
  gagal: { label: "Gagal", tone: "danger" },
}

export const frekuensiMeta: Record<
  FrekuensiBackup,
  { label: string; hint: string }
> = {
  harian: {
    label: "Harian (usulan)",
    hint: "Aplikasi mencoba backup tiap hari selama berjalan dan drive tujuan tersedia.",
  },
  mingguan: {
    label: "Mingguan",
    hint: "Aplikasi mencoba backup sekali per pekan selama berjalan dan drive tujuan tersedia.",
  },
  manual: {
    label: "Hanya manual",
    hint: "Backup hanya berjalan saat Anda menekan Backup sekarang. Tidak ada pengingat.",
  },
}

export const enkripsiMeta: Record<JenisEnkripsi, { label: string }> = {
  volume: { label: "Volume eksternal terenkripsi" },
  paket: { label: "Paket terenkripsi dengan kunci pemulihan" },
}

export const labelSambungan = (tujuan: Pick<TujuanBackup, "tersambung">) =>
  tujuan.tersambung ? "Tersambung" : "Tidak tersambung"

export function ringkasChecksum(checksum: string): string {
  return checksum.length > 24
    ? `${checksum.slice(0, 15)}…${checksum.slice(-4)}`
    : checksum
}
