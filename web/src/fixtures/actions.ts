import type { ActionStatus } from "@/lib/status"
import {
  filterTampilan,
  isTerlambat as isTerlambatPada,
} from "../lib/actions.ts"
import { HARI_INI } from "./clock.ts"
import type { ActorId, PersonId } from "./people.ts"
import type { ProjectId } from "./projects.ts"

export type SumberJenis = "tiket" | "standup" | "meeting" | "dokumen"

export interface SumberAction {
  jenis: SumberJenis
  label: string
  ref?: string
}

export type RiwayatJenis =
  "dibuat" | "diubah" | "selesai" | "dibuka-kembali" | "diarsipkan"

export interface RiwayatAction {
  jenis: RiwayatJenis
  pada: string
  catatan: string | null
}

export interface ActionItem {
  id: string
  key: string
  judul: string
  projectId: ProjectId
  picId: PersonId
  nextActorId: ActorId
  status: ActionStatus
  followUp: string
  deadline: string
  holding: boolean
  pertanyaan: string | null
  sumber: string
  selesaiPada?: string | null
  hasil?: string | null
  diarsipkan?: boolean
  daftarSumber?: readonly SumberAction[]
  riwayat?: readonly RiwayatAction[]
}

const actionsDasar: readonly ActionItem[] = [
  {
    id: "a01",
    key: "ATL-118",
    judul: "Finalisasi kontrak API pembayaran mitra",
    projectId: "atlas",
    picId: "sekar",
    nextActorId: "ari",
    status: "menunggu",
    followUp: "2026-12-02",
    deadline: "2026-12-04",
    holding: true,
    pertanyaan: "Setujui skema bagi hasil 70/30 untuk mitra tahap satu?",
    sumber: "Jira ATL-118, standup Pumble 30 Nov",
  },
  {
    id: "a02",
    key: "ATL-121",
    judul: "Uji beban portal pendaftaran mitra",
    projectId: "atlas",
    picId: "bagas",
    nextActorId: "bagas",
    status: "berjalan",
    followUp: "2026-12-03",
    deadline: "2026-12-08",
    holding: false,
    pertanyaan: null,
    sumber: "Jira ATL-121",
  },
  {
    id: "a03",
    key: "ATL-124",
    judul: "Desain ulang alur verifikasi dokumen mitra",
    projectId: "atlas",
    picId: "nirmala",
    nextActorId: "nirmala",
    status: "terbuka",
    followUp: "2026-12-07",
    deadline: "2026-12-18",
    holding: false,
    pertanyaan: null,
    sumber: "Jira ATL-124, MoM briefing Senin",
  },
  {
    id: "a04",
    key: "ATL-109",
    judul: "Perbaiki galat sinkron katalog produk mitra",
    projectId: "atlas",
    picId: "taufik",
    nextActorId: "sekar",
    status: "blocked",
    followUp: "2026-12-01",
    deadline: "2026-12-03",
    holding: true,
    pertanyaan: "Perlu eskalasi ke vendor katalog minggu ini?",
    sumber: "Jira ATL-109, standup Pumble 1 Des",
  },
  {
    id: "a05",
    key: "ATL-102",
    judul: "Rilis versi 1.4 portal mitra",
    projectId: "atlas",
    picId: "sekar",
    nextActorId: "sekar",
    status: "selesai",
    followUp: "2026-11-27",
    deadline: "2026-11-27",
    holding: false,
    pertanyaan: null,
    sumber: "Jira ATL-102",
  },
  {
    id: "a06",
    key: "ATL-127",
    judul: "Dokumentasi integrasi untuk mitra baru",
    projectId: "atlas",
    picId: "laksmi",
    nextActorId: "taufik",
    status: "menunggu",
    followUp: "2026-12-04",
    deadline: "2026-12-11",
    holding: false,
    pertanyaan: null,
    sumber: "Jira ATL-127",
  },
  {
    id: "a07",
    key: "LNT-204",
    judul: "Migrasi pembayaran QRIS ke penyedia baru",
    projectId: "lentera",
    picId: "bagas",
    nextActorId: "bagas",
    status: "berjalan",
    followUp: "2026-12-02",
    deadline: "2026-12-09",
    holding: true,
    pertanyaan: null,
    sumber: "Jira LNT-204, standup Pumble 2 Des",
  },
  {
    id: "a08",
    key: "LNT-211",
    judul: "Perbarui printer struk untuk gerai Surabaya",
    projectId: "lentera",
    picId: "taufik",
    nextActorId: "taufik",
    status: "terbuka",
    followUp: "2026-12-05",
    deadline: "2026-12-15",
    holding: false,
    pertanyaan: null,
    sumber: "Jira LNT-211",
  },
  {
    id: "a09",
    key: "LNT-198",
    judul: "Audit selisih kas harian gerai percontohan",
    projectId: "lentera",
    picId: "laksmi",
    nextActorId: "ari",
    status: "menunggu",
    followUp: "2026-12-02",
    deadline: "2026-12-05",
    holding: true,
    pertanyaan:
      "Apakah selisih di bawah Rp 50.000 per hari dapat ditoleransi?",
    sumber: "Jira LNT-198, dokumen audit kas",
  },
  {
    id: "a10",
    key: "LNT-215",
    judul: "Pelatihan kasir gerai baru",
    projectId: "lentera",
    picId: "nirmala",
    nextActorId: "nirmala",
    status: "berjalan",
    followUp: "2026-12-03",
    deadline: "2026-12-10",
    holding: false,
    pertanyaan: null,
    sumber: "Jira LNT-215",
  },
  {
    id: "a11",
    key: "LNT-190",
    judul: "Sinkronisasi stok offline gerai",
    projectId: "lentera",
    picId: "bagas",
    nextActorId: "taufik",
    status: "blocked",
    followUp: "2026-11-30",
    deadline: "2026-12-04",
    holding: false,
    pertanyaan: null,
    sumber: "Jira LNT-190, standup Pumble 30 Nov",
  },
  {
    id: "a12",
    key: "LNT-186",
    judul: "Rilis fitur diskon bertingkat",
    projectId: "lentera",
    picId: "sekar",
    nextActorId: "sekar",
    status: "selesai",
    followUp: "2026-11-25",
    deadline: "2026-11-27",
    holding: false,
    pertanyaan: null,
    sumber: "Jira LNT-186",
  },
  {
    id: "a13",
    key: "SNJ-302",
    judul: "Petakan struktur data gudang lama",
    projectId: "senja",
    picId: "taufik",
    nextActorId: "taufik",
    status: "berjalan",
    followUp: "2026-12-02",
    deadline: "2026-12-11",
    holding: false,
    pertanyaan: null,
    sumber: "Jira SNJ-302",
  },
  {
    id: "a14",
    key: "SNJ-305",
    judul: "Keputusan vendor pemindai barcode gudang",
    projectId: "senja",
    picId: "laksmi",
    nextActorId: "ari",
    status: "menunggu",
    followUp: "2026-12-03",
    deadline: "2026-12-07",
    holding: true,
    pertanyaan:
      "Pilih vendor A (harga lebih rendah) atau vendor B (garansi lebih panjang)?",
    sumber: "Jira SNJ-305, MoM weekly Holding 27 Nov",
  },
  {
    id: "a15",
    key: "SNJ-298",
    judul: "Validasi hasil impor data stok tahap satu",
    projectId: "senja",
    picId: "nirmala",
    nextActorId: "nirmala",
    status: "berjalan",
    followUp: "2026-12-04",
    deadline: "2026-12-09",
    holding: false,
    pertanyaan: null,
    sumber: "Jira SNJ-298",
  },
  {
    id: "a16",
    key: "SNJ-310",
    judul: "Jadwalkan jendela migrasi akhir pekan",
    projectId: "senja",
    picId: "sekar",
    nextActorId: "sekar",
    status: "terbuka",
    followUp: "2026-12-08",
    deadline: "2026-12-20",
    holding: true,
    pertanyaan: null,
    sumber: "Jira SNJ-310, MoM briefing Senin",
  },
  {
    id: "a17",
    key: "SNJ-290",
    judul: "Bersihkan data duplikat pemasok",
    projectId: "senja",
    picId: "taufik",
    nextActorId: "taufik",
    status: "selesai",
    followUp: "2026-11-26",
    deadline: "2026-11-30",
    holding: false,
    pertanyaan: null,
    sumber: "Jira SNJ-290",
  },
  {
    id: "a18",
    key: "SNJ-312",
    judul: "Tetapkan hak akses gudang cabang",
    projectId: "senja",
    picId: "bagas",
    nextActorId: "ari",
    status: "blocked",
    followUp: "2026-12-01",
    deadline: "2026-12-04",
    holding: false,
    pertanyaan: "Siapa pemilik persetujuan akses untuk gudang cabang?",
    sumber: "Jira SNJ-312, standup Pumble 1 Des",
  },
  {
    id: "a19",
    key: "BNT-401",
    judul: "Rancang metrik utama dasbor mitra",
    projectId: "bentala",
    picId: "nirmala",
    nextActorId: "nirmala",
    status: "berjalan",
    followUp: "2026-12-03",
    deadline: "2026-12-10",
    holding: false,
    pertanyaan: null,
    sumber: "Jira BNT-401",
  },
  {
    id: "a20",
    key: "BNT-405",
    judul: "Hubungkan sumber data penjualan harian",
    projectId: "bentala",
    picId: "bagas",
    nextActorId: "bagas",
    status: "terbuka",
    followUp: "2026-12-02",
    deadline: "2026-12-12",
    holding: false,
    pertanyaan: null,
    sumber: "Jira BNT-405",
  },
  {
    id: "a21",
    key: "BNT-398",
    judul: "Tinjau hasil prototipe bersama tim komersial",
    projectId: "bentala",
    picId: "laksmi",
    nextActorId: "sekar",
    status: "menunggu",
    followUp: "2026-12-02",
    deadline: "2026-12-04",
    holding: false,
    pertanyaan: null,
    sumber: "Jira BNT-398, standup Pumble 2 Des",
  },
  {
    id: "a22",
    key: "BNT-409",
    judul: "Tetapkan target KPI kuartal pertama",
    projectId: "bentala",
    picId: "sekar",
    nextActorId: "sekar",
    status: "terbuka",
    followUp: "2026-12-09",
    deadline: "2026-12-18",
    holding: true,
    pertanyaan: null,
    sumber: "Jira BNT-409, MoM monthly Holding",
  },
  {
    id: "a23",
    key: "BNT-392",
    judul: "Ekspor laporan mingguan format XLSX",
    projectId: "bentala",
    picId: "taufik",
    nextActorId: "taufik",
    status: "selesai",
    followUp: "2026-11-27",
    deadline: "2026-11-27",
    holding: false,
    pertanyaan: null,
    sumber: "Jira BNT-392",
  },
  {
    id: "a24",
    key: "BNT-412",
    judul: "Pastikan sumber data tidak menyimpan data pribadi",
    projectId: "bentala",
    picId: "laksmi",
    nextActorId: "taufik",
    status: "menunggu",
    followUp: "2026-12-01",
    deadline: "2026-12-08",
    holding: false,
    pertanyaan: null,
    sumber: "Jira BNT-412, dokumen kebijakan data",
  },
]

type Pelengkap = Pick<
  ActionItem,
  "selesaiPada" | "hasil" | "diarsipkan" | "daftarSumber" | "riwayat"
>

const tiket = (label: string): SumberAction => ({ jenis: "tiket", label })
const standup = (label: string): SumberAction => ({ jenis: "standup", label })
const dokumen = (label: string, ref?: string): SumberAction =>
  ref ? { jenis: "dokumen", label, ref } : { jenis: "dokumen", label }

const peristiwa = (
  jenis: RiwayatJenis,
  pada: string,
  catatan: string | null = null,
): RiwayatAction => ({ jenis, pada, catatan })

const hasilA05 =
  "Versi 1.4 dirilis ke produksi. Tidak ada galat setelah 24 jam dan mitra pilot sudah memakai portal baru."
const hasilA12 =
  "Diskon bertingkat aktif di semua gerai percontohan; laporan penjualan cocok dengan perhitungan kasir."
const hasilA17 =
  "Data pemasok ganda berkurang dari 312 menjadi 0 dan hasilnya dikonfirmasi tim gudang."
const hasilA23 =
  "Ekspor XLSX mingguan berjalan; kolom tanggal dan angka bertipe sesuai dan terbuka di aplikasi spreadsheet standar."

const pelengkap: Record<string, Pelengkap> = {
  a01: {
    daftarSumber: [tiket("ATL-118"), standup("Standup Pumble 30 Nov")],
    riwayat: [
      peristiwa(
        "dibuat",
        "2026-11-30T02:20:00Z",
        "Dicatat saat Briefing Senin.",
      ),
      peristiwa(
        "diubah",
        "2026-12-01T03:10:00Z",
        "Diubah: status, pihak berikutnya",
      ),
    ],
  },
  a02: {
    daftarSumber: [tiket("ATL-121")],
    riwayat: [peristiwa("dibuat", "2026-11-30T02:25:00Z")],
  },
  a03: {
    daftarSumber: [
      tiket("ATL-124"),
      dokumen("MoM Briefing Senin 30 Nov 2026", "d01"),
    ],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:00:00Z")],
  },
  a04: {
    daftarSumber: [tiket("ATL-109"), standup("Standup Pumble 1 Des")],
    riwayat: [
      peristiwa("dibuat", "2026-11-26T03:00:00Z"),
      peristiwa("diubah", "2026-12-01T03:20:00Z", "Diubah: status, follow-up"),
    ],
  },
  a05: {
    daftarSumber: [tiket("ATL-102")],
    selesaiPada: "2026-11-27T10:15:00Z",
    hasil: hasilA05,
    riwayat: [
      peristiwa("dibuat", "2026-11-16T02:10:00Z"),
      peristiwa("selesai", "2026-11-27T10:15:00Z", hasilA05),
    ],
  },
  a06: {
    daftarSumber: [tiket("ATL-127")],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:10:00Z")],
  },
  a07: {
    daftarSumber: [tiket("LNT-204"), standup("Standup Pumble 2 Des")],
    riwayat: [
      peristiwa("dibuat", "2026-11-30T02:40:00Z"),
      peristiwa("diubah", "2026-12-02T01:15:00Z", "Diubah: follow-up"),
    ],
  },
  a08: {
    daftarSumber: [tiket("LNT-211")],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:20:00Z")],
  },
  a09: {
    daftarSumber: [tiket("LNT-198"), dokumen("Dokumen audit kas")],
    riwayat: [
      peristiwa("dibuat", "2026-11-30T02:45:00Z"),
      peristiwa(
        "diubah",
        "2026-12-01T04:00:00Z",
        "Diubah: pertanyaan, pihak berikutnya",
      ),
    ],
  },
  a10: {
    daftarSumber: [tiket("LNT-215")],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:30:00Z")],
  },
  a11: {
    daftarSumber: [tiket("LNT-190"), standup("Standup Pumble 30 Nov")],
    riwayat: [
      peristiwa("dibuat", "2026-11-25T03:00:00Z"),
      peristiwa("diubah", "2026-11-30T03:05:00Z", "Diubah: status"),
    ],
  },
  a12: {
    daftarSumber: [tiket("LNT-186")],
    selesaiPada: "2026-11-27T09:40:00Z",
    hasil: hasilA12,
    diarsipkan: true,
    riwayat: [
      peristiwa("dibuat", "2026-11-17T02:00:00Z"),
      peristiwa("selesai", "2026-11-27T09:40:00Z", hasilA12),
      peristiwa(
        "diarsipkan",
        "2026-11-30T02:40:00Z",
        "Dirapikan setelah Briefing Senin.",
      ),
    ],
  },
  a13: {
    daftarSumber: [tiket("SNJ-302")],
    riwayat: [peristiwa("dibuat", "2026-11-30T02:50:00Z")],
  },
  a14: {
    daftarSumber: [
      tiket("SNJ-305"),
      dokumen("MoM Weekly Holding 27 Nov 2026", "d02"),
    ],
    riwayat: [
      peristiwa(
        "dibuat",
        "2026-11-27T09:30:00Z",
        "Dicatat dari weekly Holding.",
      ),
    ],
  },
  a15: {
    daftarSumber: [tiket("SNJ-298")],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:15:00Z")],
  },
  a16: {
    daftarSumber: [
      tiket("SNJ-310"),
      dokumen("MoM Briefing Senin 30 Nov 2026", "d01"),
    ],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:00:00Z")],
  },
  a17: {
    daftarSumber: [tiket("SNJ-290")],
    selesaiPada: "2026-11-30T08:30:00Z",
    hasil: hasilA17,
    riwayat: [
      peristiwa("dibuat", "2026-11-18T02:30:00Z"),
      peristiwa(
        "selesai",
        "2026-11-26T09:00:00Z",
        "Pembersihan tahap satu selesai.",
      ),
      peristiwa(
        "dibuka-kembali",
        "2026-11-27T03:00:00Z",
        "Hasil sebelumnya: Pembersihan tahap satu selesai.",
      ),
      peristiwa("selesai", "2026-11-30T08:30:00Z", hasilA17),
    ],
  },
  a18: {
    daftarSumber: [tiket("SNJ-312"), standup("Standup Pumble 1 Des")],
    riwayat: [
      peristiwa("dibuat", "2026-12-01T03:30:00Z"),
      peristiwa(
        "diubah",
        "2026-12-01T08:00:00Z",
        "Diubah: status, pihak berikutnya",
      ),
    ],
  },
  a19: {
    daftarSumber: [tiket("BNT-401")],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:40:00Z")],
  },
  a20: {
    daftarSumber: [tiket("BNT-405")],
    riwayat: [peristiwa("dibuat", "2026-11-30T03:45:00Z")],
  },
  a21: {
    daftarSumber: [tiket("BNT-398"), standup("Standup Pumble 2 Des")],
    riwayat: [
      peristiwa("dibuat", "2026-11-30T03:50:00Z"),
      peristiwa(
        "diubah",
        "2026-12-02T01:20:00Z",
        "Diubah: status, pihak berikutnya",
      ),
    ],
  },
  a22: {
    daftarSumber: [
      tiket("BNT-409"),
      dokumen("MoM Monthly Holding November 2026", "d03"),
    ],
    riwayat: [
      peristiwa(
        "dibuat",
        "2026-11-27T10:00:00Z",
        "Dicatat dari monthly Holding.",
      ),
    ],
  },
  a23: {
    daftarSumber: [tiket("BNT-392")],
    selesaiPada: "2026-11-27T08:20:00Z",
    hasil: hasilA23,
    diarsipkan: true,
    riwayat: [
      peristiwa("dibuat", "2026-11-19T02:00:00Z"),
      peristiwa("selesai", "2026-11-27T08:20:00Z", hasilA23),
      peristiwa(
        "diarsipkan",
        "2026-11-30T02:40:00Z",
        "Dirapikan setelah Briefing Senin.",
      ),
    ],
  },
  a24: {
    daftarSumber: [tiket("BNT-412"), dokumen("Dokumen kebijakan data")],
    riwayat: [
      peristiwa("dibuat", "2026-11-30T04:00:00Z"),
      peristiwa("diubah", "2026-12-01T05:00:00Z", "Diubah: pihak berikutnya"),
    ],
  },
}

export const actions: readonly ActionItem[] = actionsDasar.map((item) => ({
  ...item,
  ...pelengkap[item.id],
}))

export const isTerlambat = (item: ActionItem) =>
  isTerlambatPada(item, HARI_INI)

export const ringkasanAction = {
  keputusanAri: filterTampilan(actions, "menunggu-ari", HARI_INI),
  followUpHariIni: filterTampilan(actions, "follow-up-hari-ini", HARI_INI),
  terlambat: filterTampilan(actions, "terlambat", HARI_INI),
  menungguPicLain: filterTampilan(actions, "menunggu-pic-lain", HARI_INI),
  untukHolding: filterTampilan(actions, "untuk-holding", HARI_INI),
}

export const kpiMingguLalu = {
  keputusanAri: 5,
  terlambat: 3,
  menungguPicLain: 2,
  untukHolding: 7,
}
