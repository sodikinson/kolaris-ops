import type { DataStateKind } from "@/lib/status"

export interface SumberSinkron {
  id: "pumble" | "jira"
  nama: string
  state: DataStateKind | null
  berhasilPada: string | null
  cakupan: string
  catatan: string | null
}

export const sumberSinkron: readonly SumberSinkron[] = [
  {
    id: "jira",
    nama: "Jira",
    state: null,
    berhasilPada: "2026-12-02T02:30:00Z",
    cakupan: "4 proyek, 212 tiket",
    catatan: null,
  },
  {
    id: "pumble",
    nama: "Pumble",
    state: "parsial",
    berhasilPada: "2026-12-02T01:10:00Z",
    cakupan: "3 dari 5 channel standup",
    catatan: "Reply thread di 2 channel belum berhasil diambil.",
  },
]

export interface BackupTerakhir {
  selesaiPada: string
  tujuan: string
  ukuranMb: number
  checksum: string
}

export const backupTerakhir: BackupTerakhir = {
  selesaiPada: "2026-11-29T14:05:00Z",
  tujuan: "Drive eksternal Cadangan-Kolaris",
  ukuranMb: 184,
  checksum: "sha256:7c4e9a1f03d2b86e5a90c1d47f3b2e68",
}
