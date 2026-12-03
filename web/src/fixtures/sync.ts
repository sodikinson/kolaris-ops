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
