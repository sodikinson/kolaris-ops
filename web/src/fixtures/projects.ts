export type ProjectId = "atlas" | "lentera" | "senja" | "bentala"

export interface Project {
  id: ProjectId
  nama: string
  singkat: string
  kode: string
}

export const projects: readonly Project[] = [
  { id: "atlas", nama: "Portal Mitra Atlas", singkat: "Portal Atlas", kode: "ATL" },
  { id: "lentera", nama: "Aplikasi Kasir Lentera", singkat: "Kasir Lentera", kode: "LNT" },
  { id: "senja", nama: "Migrasi Gudang Senja", singkat: "Gudang Senja", kode: "SNJ" },
  { id: "bentala", nama: "Dasbor Analitik Bentala", singkat: "Dasbor Bentala", kode: "BNT" },
]

export interface KomitmenProyek {
  projectId: ProjectId
  pembilang: number
  penyebut: number
}

export const komitmenProyek: readonly KomitmenProyek[] = [
  { projectId: "atlas", pembilang: 7, penyebut: 10 },
  { projectId: "lentera", pembilang: 4, penyebut: 6 },
  { projectId: "senja", pembilang: 3, penyebut: 8 },
  { projectId: "bentala", pembilang: 0, penyebut: 0 },
]
