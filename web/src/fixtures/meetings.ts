import type {
  MeetingSeries,
  PengecualianPertemuan,
  RujukanRapat,
} from "../lib/kalender.ts"

export interface Agenda {
  id: string
  judul: string
  mulai: string
  durasiMenit: number
  lokasi: string
  jenis: string
}

export const agendaTerdekat: readonly Agenda[] = [
  {
    id: "m1",
    judul: "Sprint review Portal Mitra Atlas",
    mulai: "2026-12-02T07:00:00Z",
    durasiMenit: 60,
    lokasi: "Ruang rapat lantai 3",
    jenis: "Sprint review",
  },
  {
    id: "m2",
    judul: "Sprint planning Aplikasi Kasir Lentera",
    mulai: "2026-12-03T03:00:00Z",
    durasiMenit: 90,
    lokasi: "Rapat daring",
    jenis: "Sprint planning",
  },
  {
    id: "m3",
    judul: "Retrospective Jumat",
    mulai: "2026-12-04T03:00:00Z",
    durasiMenit: 60,
    lokasi: "Ruang rapat lantai 3",
    jenis: "Retrospective",
  },
  {
    id: "m4",
    judul: "Weekly Holding",
    mulai: "2026-12-04T07:00:00Z",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    jenis: "Weekly Holding",
  },
  {
    id: "m5",
    judul: "Briefing Senin",
    mulai: "2026-12-07T02:00:00Z",
    durasiMenit: 30,
    lokasi: "Ruang rapat lantai 3",
    jenis: "Briefing",
  },
]

export const rangkaianRapat: readonly MeetingSeries[] = [
  {
    id: "s-briefing-senin",
    judul: "Briefing Senin",
    jenis: "briefing",
    pola: { tipe: "mingguan", hari: 1 },
    mulai: "2026-10-05",
    jam: "09:00",
    durasiMenit: 30,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
    pengingatMenit: 10,
    aktif: true,
    dikonfirmasiPada: "2026-10-01T04:00:00Z",
  },
  {
    id: "s-sprint-review-atlas",
    judul: "Sprint review Portal Mitra Atlas",
    jenis: "sprint-review",
    pola: { tipe: "siklus", hariSiklus: 14 },
    mulai: "2026-11-04",
    jam: "14:00",
    durasiMenit: 60,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
    pengingatMenit: 15,
    aktif: true,
    dikonfirmasiPada: "2026-11-03T03:30:00Z",
  },
  {
    id: "s-sprint-planning-lentera",
    judul: "Sprint planning Aplikasi Kasir Lentera",
    jenis: "sprint-planning",
    pola: { tipe: "siklus", hariSiklus: 14 },
    mulai: "2026-11-05",
    jam: "10:00",
    durasiMenit: 90,
    lokasi: "Rapat daring",
    tautan: "https://rapat.example/sprint-planning-lentera",
    pengingatMenit: 15,
    aktif: true,
    dikonfirmasiPada: "2026-11-03T03:35:00Z",
  },
  {
    id: "s-retrospective-jumat",
    judul: "Retrospective Jumat",
    jenis: "retrospective",
    pola: { tipe: "mingguan", hari: 5 },
    mulai: "2026-10-02",
    jam: "10:00",
    durasiMenit: 60,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
    pengingatMenit: 15,
    aktif: true,
    dikonfirmasiPada: "2026-10-01T04:00:00Z",
  },
  {
    id: "s-weekly-holding",
    judul: "Weekly Holding",
    jenis: "weekly-holding",
    pola: { tipe: "mingguan", hari: 5 },
    mulai: "2026-10-02",
    jam: "14:00",
    durasiMenit: 45,
    lokasi: "Rapat daring",
    tautan: "https://rapat.example/weekly-holding",
    pengingatMenit: 30,
    aktif: true,
    dikonfirmasiPada: "2026-10-01T04:00:00Z",
  },
  {
    id: "s-monthly-holding",
    judul: "Monthly Holding",
    jenis: "monthly-holding",
    pola: { tipe: "bulanan-urutan", urutan: -1, hari: 4 },
    mulai: "2026-10-01",
    jam: "13:00",
    durasiMenit: 120,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
    pengingatMenit: 60,
    aktif: true,
    dikonfirmasiPada: "2026-10-01T04:10:00Z",
  },
  {
    id: "s-sprint-planning-bentala",
    judul: "Sprint planning Dasbor Analitik Bentala",
    jenis: "sprint-planning",
    pola: { tipe: "siklus", hariSiklus: 14 },
    mulai: "2026-12-14",
    jam: "10:00",
    durasiMenit: 90,
    lokasi: "Rapat daring",
    tautan: "https://rapat.example/sprint-planning-bentala",
    pengingatMenit: 15,
    aktif: false,
    dikonfirmasiPada: null,
  },
  {
    id: "s-sprint-review-bentala",
    judul: "Sprint review Dasbor Analitik Bentala",
    jenis: "sprint-review",
    pola: { tipe: "siklus", hariSiklus: 14 },
    mulai: "2026-12-28",
    jam: "15:00",
    durasiMenit: 60,
    lokasi: "Rapat daring",
    tautan: "https://rapat.example/sprint-review-bentala",
    pengingatMenit: 15,
    aktif: false,
    dikonfirmasiPada: null,
  },
]

export const pengecualianRapat: readonly PengecualianPertemuan[] = [
  {
    serieId: "s-briefing-senin",
    tanggalAsli: "2026-11-30",
    jenis: "ubah",
    tanggal: "2026-11-30",
    jam: "10:00",
    durasiMenit: 30,
    lokasi: "Ruang rapat lantai 3",
    tautan: null,
  },
  {
    serieId: "s-weekly-holding",
    tanggalAsli: "2026-11-20",
    jenis: "batal",
  },
]

export const rujukanRapat: Readonly<Record<string, RujukanRapat>> = {
  "s-briefing-senin@2026-11-30": {
    bahan: [],
    mom: { id: "d01", label: "MoM Briefing Senin 30 Nov 2026" },
    actionIds: ["a03", "a16"],
  },
  "s-briefing-senin@2026-12-07": {
    bahan: [
      { jenis: "dokumen", id: "d01", label: "MoM Briefing Senin 30 Nov 2026" },
      {
        jenis: "laporan",
        id: "lap-2026-11-27",
        label: "Laporan mingguan 27 Nov 2026",
        keterangan: "Final",
      },
    ],
    mom: null,
    actionIds: [],
  },
  "s-sprint-review-atlas@2026-12-02": {
    bahan: [{ jenis: "dokumen", id: "d06", label: "Quotation modul pembayaran mitra" }],
    mom: null,
    actionIds: [],
  },
  "s-retrospective-jumat@2026-11-27": {
    bahan: [],
    mom: { id: "d04", label: "MoM Retrospective 27 Nov 2026" },
    actionIds: [],
  },
  "s-retrospective-jumat@2026-12-04": {
    bahan: [
      { jenis: "dokumen", id: "d04", label: "MoM Retrospective 27 Nov 2026" },
      {
        jenis: "dokumen",
        id: "d12",
        label: "Presentasi Retrospective Jumat 27 Nov 2026",
      },
    ],
    mom: null,
    actionIds: [],
  },
  "s-weekly-holding@2026-11-27": {
    bahan: [
      {
        jenis: "laporan",
        id: "lap-2026-11-27",
        label: "Laporan mingguan 27 Nov 2026",
        keterangan: "Final",
      },
    ],
    mom: { id: "d02", label: "MoM Weekly Holding 27 Nov 2026" },
    actionIds: ["a14"],
  },
  "s-weekly-holding@2026-12-04": {
    bahan: [
      {
        jenis: "laporan",
        id: "lap-2026-12-04",
        label: "Laporan mingguan 4 Des 2026",
        keterangan: "Draf",
      },
      { jenis: "dokumen", id: "d02", label: "MoM Weekly Holding 27 Nov 2026" },
      { jenis: "dokumen", id: "d08", label: "Materi Weekly Holding 27 Nov 2026" },
    ],
    mom: null,
    actionIds: [],
  },
  "s-monthly-holding@2026-11-26": {
    bahan: [],
    mom: { id: "d03", label: "MoM Monthly Holding November 2026" },
    actionIds: ["a22"],
  },
  "s-monthly-holding@2026-12-31": {
    bahan: [
      {
        jenis: "laporan",
        id: "lap-2026-11-27",
        label: "Laporan mingguan 27 Nov 2026",
        keterangan: "Final",
      },
      { jenis: "dokumen", id: "d03", label: "MoM Monthly Holding November 2026" },
    ],
    mom: null,
    actionIds: [],
  },
}
