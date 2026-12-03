import { formatAngka, formatTanggalJam } from "./format.ts"
import type { Tone } from "./status.ts"

export type StatusBackup = "terverifikasi" | "tertunda" | "gagal"

export interface BackupRun {
  id: string
  mulaiPada: string
  selesaiPada: string | null
  tujuan: string
  paket: string | null
  ukuranByte: number | null
  skemaVersi: number
  checksum: string | null
  status: StatusBackup
  alasan: string | null
}

export interface InfoBackup {
  tujuan: string | null
  runs: BackupRun[]
  terakhirTerverifikasi: BackupRun | null
}

export interface InfoMeta {
  sekarang: string
  hariIni: string
  skemaVersi: number
  workspace: string
  workspaceBerikutnya: string | null
}

export interface ValidasiRestore {
  valid: boolean
  masalah: string[]
  skemaVersi: number | null
  dibuatPada: string | null
}

export interface HasilRestore {
  direktori: string
  verifikasi: { actions: number; integritas: string }
}

export interface HasilAktifkan {
  workspace: string
  perluRestart: boolean
}

export const statusMeta: Record<StatusBackup, { label: string; tone: Tone }> = {
  terverifikasi: { label: "Terverifikasi", tone: "success" },
  tertunda: { label: "Tertunda", tone: "warning" },
  gagal: { label: "Gagal", tone: "danger" },
}

export const waktuRun = (run: BackupRun) => run.selesaiPada ?? run.mulaiPada

export function percobaanBermasalah(
  info: Pick<InfoBackup, "runs">,
): BackupRun | null {
  const terbaru = info.runs[0] ?? null
  return terbaru !== null && terbaru.status !== "terverifikasi" ? terbaru : null
}

const KB = 1024

export function formatUkuran(byte: number): string {
  if (byte >= KB ** 3) return `${formatAngka(byte / KB ** 3, 1)} GB`
  if (byte >= KB ** 2) return `${formatAngka(byte / KB ** 2, 1)} MB`
  if (byte >= KB) return `${formatAngka(byte / KB)} KB`
  return `${formatAngka(byte)} B`
}

export function ringkasChecksum(checksum: string): string {
  return checksum.length > 24
    ? `${checksum.slice(0, 15)}…${checksum.slice(-4)}`
    : checksum
}

export function usulanDirektoriPulih(workspace: string, hariIni: string): string {
  const induk = workspace.replace(/\/+$/, "").replace(/\/[^/]*$/, "")
  return `${induk}/kolaris-ops-pulih-${hariIni}`
}

export interface CatatanBackup {
  tone: "success" | "warning" | "danger"
  title: string
  isi: string
}

const SARAN_TERTUNDA =
  "Jalankan Backup sekarang lagi setelah drive tersambung atau folder tujuan lain dipilih."

function kalimat(teks: string): string {
  const polos = teks.replace(/^Backup gagal:\s*/, "")
  const kapital = polos.charAt(0).toUpperCase() + polos.slice(1)
  return /[.!?]$/.test(kapital) ? kapital : `${kapital}.`
}

export function catatanBackup(run: BackupRun, turunan: boolean): CatatanBackup {
  const awal = turunan ? `${formatTanggalJam(waktuRun(run))}. ` : ""
  if (run.status === "terverifikasi") {
    return {
      tone: "success",
      title: "Backup terverifikasi",
      isi: `Salinan di ${run.paket} dibaca ulang dan cocok dengan manifest (${formatUkuran(run.ukuranByte ?? 0)}). Backup eksternal terakhir kini diperbarui.`,
    }
  }
  if (run.status === "tertunda") {
    return {
      tone: "warning",
      title: turunan ? "Percobaan backup terakhir tertunda" : "Backup tertunda, belum ada salinan baru",
      isi: `${awal}${kalimat(run.alasan ?? "")} ${SARAN_TERTUNDA}`,
    }
  }
  return {
    tone: "danger",
    title: turunan ? "Percobaan backup terakhir gagal" : "Backup gagal",
    isi: `${awal}${kalimat(run.alasan ?? "")} Backup eksternal terakhir tidak berubah.`,
  }
}

export type StatusLangkah = "selesai" | "sekarang" | "ditolak" | "berikutnya"

export interface KeadaanRestore {
  validasi: ValidasiRestore | null
  paketDitolak: boolean
  hasil: HasilRestore | null
  aktif: HasilAktifkan | null
}

export function langkahRestore({ validasi, paketDitolak, hasil, aktif }: KeadaanRestore) {
  const valid = validasi?.valid === true && !paketDitolak
  const sekarang = aktif ? 3 : hasil ? 2 : valid ? 1 : 0
  const ditolak = paketDitolak || (validasi !== null && !validasi.valid)
  const status = (langkah: 0 | 1 | 2): StatusLangkah =>
    langkah < sekarang
      ? "selesai"
      : langkah > sekarang
        ? "berikutnya"
        : langkah === 0 && ditolak
          ? "ditolak"
          : "sekarang"
  return {
    status: [status(0), status(1), status(2)] as const,
    boleh: { pulihkan: sekarang === 1, aktifkan: sekarang === 2 },
  }
}
