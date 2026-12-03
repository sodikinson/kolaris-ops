import {
  buatDraf,
  type DataLive,
  type DrafLaporan,
  type ItemDasar,
  type Laporan,
  type PilihanPublikasi,
  type ProgresLaporan,
  type SnapshotLaporan,
  type SumberLaporan,
} from "../lib/laporan.ts"
import { actionStatusMeta, type ActionStatus } from "../lib/status.ts"
import { actions } from "./actions.ts"
import { SEKARANG } from "./clock.ts"
import { retroPekanIniPada } from "./commitments.ts"
import { actorNames } from "./people.ts"
import { komitmenProyek, projects } from "./projects.ts"
import { sumberSinkron } from "./sync.ts"

const sekarangIso = SEKARANG.toISOString()

export const dataLaporanLive: DataLive = {
  seninBaseline: "2026-11-30",
  aksi: actions,
  komitmenProyek,
  proyek: projects,
  namaOrang: actorNames,
  sumber: [
    ...sumberSinkron.map((s) => ({
      id: s.id,
      nama: s.nama,
      disinkronPada: s.berhasilPada,
      state: s.state,
      cakupan: s.cakupan,
      catatan: s.catatan,
    })),
    {
      id: "action-tracker",
      nama: "Action Tracker",
      disinkronPada: sekarangIso,
      state: null,
      cakupan: `${actions.length} action`,
      catatan: null,
    },
    {
      id: "retrospective",
      nama: "Retrospective",
      disinkronPada: retroPekanIniPada,
      state: null,
      cakupan: "Baseline Senin 30 Nov 2026",
      catatan: null,
    },
  ],
  coaching: [
    {
      pic: "Taufik Harahap",
      catatan:
        "Galat sinkron katalog sudah beberapa pekan terbuka. Tawarkan sesi satu lawan satu untuk menyusun eskalasi ke vendor dan tanyakan bantuan yang dibutuhkan.",
    },
    {
      pic: "Laksmi Anindita",
      catatan:
        "Menjadi reviewer lintas proyek. Diskusikan pembagian review dengan Sekar agar fokus QA tetap terjaga.",
    },
    {
      pic: "Bagas Pramudya",
      catatan:
        "Siap memimpin uji beban portal mitra. Sepakati rencana pengembangan dan dukungan yang ia butuhkan.",
    },
  ],
  dokumenHr: [
    {
      judul: "Rencana pengembangan karyawan semester dua",
      keterangan:
        "Dokumen HR internal. Disertakan hanya bila dipilih secara eksplisit.",
    },
    {
      judul: "Ringkasan umpan balik kuartal tiga",
      keterangan:
        "Berisi catatan per orang. Tidak untuk dibagikan di rapat Holding tanpa persetujuan.",
    },
  ],
}

export const momTerakhir = {
  id: "d03",
  judul: "MoM Monthly Holding November 2026",
} as const

const item = (
  id: string,
  key: string,
  judul: string,
  proyek: string,
  pic: string,
  status: ActionStatus,
  tenggat: string,
): ItemDasar => ({
  id,
  key,
  judul,
  proyek,
  pic,
  status,
  statusLabel: actionStatusMeta[status].label,
  tenggat,
})

const publikasiAwal = (
  aksi: string[],
  blocker: string[],
  keputusan: string[],
): PilihanPublikasi => ({
  aksi,
  blocker,
  keputusan,
  detailCoaching: false,
  dokumenHr: false,
})

const progres = (
  projectId: string,
  proyek: string,
  pembilang: number,
  penyebut: number,
  narasi: string,
): ProgresLaporan => ({ projectId, proyek, pembilang, penyebut, narasi })

const sumber = (
  id: string,
  nama: string,
  disinkronPada: string,
  cakupan: string,
  state: SumberLaporan["state"] = null,
  catatan: string | null = null,
): SumberLaporan => ({ id, nama, disinkronPada, state, cakupan, catatan })

const a01 = (tenggat: string, status: ActionStatus = "menunggu") =>
  item("a01", "ATL-118", "Finalisasi kontrak API pembayaran mitra", "Portal Atlas", "Sekar Wulandari", status, tenggat)
const a04 = (tenggat: string) =>
  item("a04", "ATL-109", "Perbaiki galat sinkron katalog produk mitra", "Portal Atlas", "Taufik Harahap", "blocked", tenggat)
const a09 = (tenggat: string) =>
  item("a09", "LNT-198", "Audit selisih kas harian gerai percontohan", "Kasir Lentera", "Laksmi Anindita", "menunggu", tenggat)
const a11 = (tenggat: string) =>
  item("a11", "LNT-190", "Sinkronisasi stok offline gerai", "Kasir Lentera", "Bagas Pramudya", "blocked", tenggat)
const a14 = (tenggat: string) =>
  item("a14", "SNJ-305", "Keputusan vendor pemindai barcode gudang", "Gudang Senja", "Laksmi Anindita", "menunggu", tenggat)
const a18 = (tenggat: string) =>
  item("a18", "SNJ-312", "Tetapkan hak akses gudang cabang", "Gudang Senja", "Bagas Pramudya", "blocked", tenggat)
const a21 = (tenggat: string) =>
  item("a21", "BNT-398", "Tinjau hasil prototipe bersama tim komersial", "Dasbor Bentala", "Laksmi Anindita", "menunggu", tenggat)

const pertanyaanA01 = "Setujui skema bagi hasil 70/30 untuk mitra tahap satu?"
const pertanyaanA09 = "Apakah selisih di bawah Rp 50.000 per hari dapat ditoleransi?"
const pertanyaanA14 =
  "Pilih vendor A (harga lebih rendah) atau vendor B (garansi lebih panjang)?"

const lap1120: SnapshotLaporan = {
  id: "lap-2026-11-20",
  periode: { mulai: "2026-11-16", selesai: "2026-11-20" },
  revisi: 1,
  dasarRevisi: null,
  alasanKoreksi: "",
  difinalkanPada: "2026-11-20T06:10:00Z",
  ringkasanEksekutif:
    "Pekan 16 – 20 Nov: 8 dari 10 hasil awal terpenuhi per Jumat. Fitur diskon bertingkat Aplikasi Kasir Lentera lolos uji QA dan siap rilis pekan depan. Portal Mitra Atlas masih menunggu keputusan skema bagi hasil, dan migrasi Gudang Senja tertahan pada pemetaan data gudang lama.",
  progres: [
    progres("atlas", "Portal Atlas", 4, 5, "Uji regresi versi 1.4 berjalan. Kontrak API pembayaran menunggu keputusan bagi hasil."),
    progres("lentera", "Kasir Lentera", 2, 2, "Fitur diskon bertingkat lolos uji QA."),
    progres("senja", "Gudang Senja", 1, 2, "Pemetaan struktur data gudang lama tertunda dua hari."),
    progres("bentala", "Dasbor Bentala", 1, 1, "Prototipe metrik utama dikirim ke tim komersial."),
  ],
  aksi: [
    { ...a04("2026-11-25"), pertanyaan: null },
    { ...a01("2026-11-27"), pertanyaan: pertanyaanA01 },
    { ...a09("2026-11-27"), pertanyaan: pertanyaanA09 },
  ],
  blocker: [
    {
      ...a04("2026-11-25"),
      pihakBerikutnya: "Sekar Wulandari",
      dampak:
        "Katalog mitra tidak bisa diperbarui otomatis, sehingga tim komersial memperbaruinya manual setiap hari.",
    },
    {
      ...a11("2026-11-27"),
      pihakBerikutnya: "Taufik Harahap",
      dampak: "Gerai percontohan mencatat stok manual saat jaringan terputus.",
    },
  ],
  keputusan: [
    { ...a01("2026-11-27"), pertanyaan: pertanyaanA01, pemutus: "Ari" },
    { ...a09("2026-11-27"), pertanyaan: pertanyaanA09, pemutus: "Ari" },
  ],
  komitmen: [
    item("a05", "ATL-102", "Rilis versi 1.4 portal mitra", "Portal Atlas", "Sekar Wulandari", "berjalan", "2026-11-27"),
    item("a12", "LNT-186", "Rilis fitur diskon bertingkat", "Kasir Lentera", "Sekar Wulandari", "berjalan", "2026-11-27"),
    item("a23", "BNT-392", "Ekspor laporan mingguan format XLSX", "Dasbor Bentala", "Taufik Harahap", "berjalan", "2026-11-27"),
  ],
  sumber: [
    sumber("jira", "Jira", "2026-11-20T05:50:00Z", "4 proyek, 198 tiket"),
    sumber(
      "pumble",
      "Pumble",
      "2026-11-19T10:05:00Z",
      "5 dari 5 channel standup",
      "offline",
      "Koneksi ke Pumble terputus saat sinkronisasi; memakai data tersimpan terakhir.",
    ),
    sumber("action-tracker", "Action Tracker", "2026-11-20T06:05:00Z", "21 action"),
    sumber("retrospective", "Retrospective", "2026-11-20T03:40:00Z", "Baseline Senin 16 Nov 2026"),
  ],
  coaching: [],
  dokumenHr: [],
  publikasi: publikasiAwal(["a04", "a01", "a09"], ["a04", "a11"], ["a01", "a09"]),
}

const lap1127Rev1: SnapshotLaporan = {
  id: "lap-2026-11-27",
  periode: { mulai: "2026-11-23", selesai: "2026-11-27" },
  revisi: 1,
  dasarRevisi: null,
  alasanKoreksi: "",
  difinalkanPada: "2026-11-27T06:30:00Z",
  ringkasanEksekutif:
    "Pekan 23 – 27 Nov: 8 dari 11 hasil awal terpenuhi per Jumat. Rilis versi 1.4 Portal Mitra Atlas dan fitur diskon bertingkat Aplikasi Kasir Lentera selesai sesuai jadwal. Tiga komitmen belum terpenuhi: akar masalah galat sinkron katalog (ATL-109) menunggu vendor, rancangan sinkron stok offline (LNT-190) menunggu skema data stok, dan perbandingan vendor pemindai barcode Gudang Senja (SNJ-303) belum terkonfirmasi selesai.\n\nDua hal perlu keputusan di Weekly Holding: skema bagi hasil 70/30 untuk mitra tahap satu dan pilihan vendor pemindai barcode gudang. Galat sinkron katalog produk mitra masih memblokir uji dengan mitra pertama, dan sinkronisasi stok offline gerai menunggu dukungan data dari tim data.\n\nData Pumble parsial saat laporan ini disusun: reply thread di tiga channel standup belum berhasil diambil, sehingga kendala yang hanya disebut di thread belum masuk laporan.",
  progres: [
    progres("atlas", "Portal Atlas", 3, 4, "Versi 1.4 dirilis Jumat. Akar masalah galat sinkron katalog menunggu vendor."),
    progres("lentera", "Kasir Lentera", 4, 5, "Diskon bertingkat dirilis; rancangan sinkron stok offline digeser ke pekan depan."),
    progres("senja", "Gudang Senja", 0, 1, "Perbandingan vendor pemindai barcode belum terkonfirmasi selesai."),
    progres("bentala", "Dasbor Bentala", 1, 1, "Ekspor laporan mingguan XLSX selesai Jumat."),
  ],
  aksi: [
    { ...a04("2026-12-03"), pertanyaan: null },
    { ...a01("2026-12-04"), pertanyaan: pertanyaanA01 },
    { ...a14("2026-12-07"), pertanyaan: pertanyaanA14 },
  ],
  blocker: [
    {
      ...a04("2026-12-03"),
      pihakBerikutnya: "Sekar Wulandari",
      dampak:
        "Uji dengan mitra pertama tertunda karena katalog produk tidak sinkron; peluncuran mitra tahap satu berisiko mundur.",
    },
    {
      ...a11("2026-12-04"),
      pihakBerikutnya: "Taufik Harahap",
      dampak:
        "Gerai percontohan mencatat stok manual saat jaringan terputus; selisih stok baru terlihat setelah rekonsiliasi.",
    },
  ],
  keputusan: [
    { ...a01("2026-12-04"), pertanyaan: pertanyaanA01, pemutus: "Ari" },
    { ...a14("2026-12-07"), pertanyaan: pertanyaanA14, pemutus: "Ari" },
  ],
  komitmen: [
    a04("2026-12-03"),
    a01("2026-12-04"),
    a11("2026-12-04"),
    a21("2026-12-04"),
    a09("2026-12-04"),
    a18("2026-12-04"),
  ],
  sumber: [
    sumber("jira", "Jira", "2026-11-27T05:55:00Z", "4 proyek, 205 tiket"),
    sumber(
      "pumble",
      "Pumble",
      "2026-11-27T05:40:00Z",
      "2 dari 5 channel standup",
      "parsial",
      "Reply thread di 3 channel belum berhasil diambil.",
    ),
    sumber("action-tracker", "Action Tracker", "2026-11-27T06:20:00Z", "22 action"),
    sumber("retrospective", "Retrospective", "2026-11-27T06:00:00Z", "Baseline Senin 23 Nov 2026"),
  ],
  coaching: [
    {
      pic: "Taufik Harahap",
      catatan:
        "Galat sinkron katalog sudah beberapa pekan terbuka. Tawarkan sesi satu lawan satu untuk menyusun eskalasi ke vendor.",
    },
    {
      pic: "Laksmi Anindita",
      catatan: "Menjadi reviewer lintas proyek. Diskusikan pembagian review dengan Sekar.",
    },
  ],
  dokumenHr: [
    {
      judul: "Rencana pengembangan karyawan semester dua",
      keterangan: "Dokumen HR internal. Disertakan hanya bila dipilih secara eksplisit.",
    },
  ],
  publikasi: publikasiAwal(["a04", "a01", "a14"], ["a04", "a11"], ["a01", "a14"]),
}

const lap1127Rev2: SnapshotLaporan = {
  ...structuredClone(lap1127Rev1),
  revisi: 2,
  dasarRevisi: 1,
  alasanKoreksi:
    "Perbandingan vendor pemindai barcode (SNJ-303) di Gudang Senja selesai Jumat pagi tetapi baru dikonfirmasi di Retrospective setelah revisi 1 difinalkan, jadi hasil awal terpenuhi Gudang Senja menjadi 1 dari 1.",
  difinalkanPada: "2026-11-30T03:20:00Z",
  ringkasanEksekutif:
    "Pekan 23 – 27 Nov: 9 dari 11 hasil awal terpenuhi per Jumat (revisi 2, menggantikan angka 8 dari 11). Rilis versi 1.4 Portal Mitra Atlas dan fitur diskon bertingkat Aplikasi Kasir Lentera selesai sesuai jadwal. Perbandingan vendor pemindai barcode Gudang Senja (SNJ-303) ternyata selesai Jumat pagi dan baru terkonfirmasi di Retrospective, sehingga progres Gudang Senja menjadi 1 dari 1. Dua komitmen belum terpenuhi dan digeser ke pekan berikutnya: akar masalah galat sinkron katalog (ATL-109) dan rancangan sinkron stok offline (LNT-190).\n\nDua hal perlu keputusan di Weekly Holding: skema bagi hasil 70/30 untuk mitra tahap satu dan pilihan vendor pemindai barcode gudang. Galat sinkron katalog produk mitra masih memblokir uji dengan mitra pertama, dan sinkronisasi stok offline gerai menunggu dukungan data dari tim data.\n\nData Pumble masih parsial seperti pada revisi 1: reply thread di tiga channel standup belum berhasil diambil, sehingga kendala yang hanya disebut di thread belum masuk laporan.",
  progres: [
    progres("atlas", "Portal Atlas", 3, 4, "Versi 1.4 dirilis Jumat. Akar masalah galat sinkron katalog menunggu vendor."),
    progres("lentera", "Kasir Lentera", 4, 5, "Diskon bertingkat dirilis; rancangan sinkron stok offline digeser ke pekan depan."),
    progres("senja", "Gudang Senja", 1, 1, "Perbandingan vendor pemindai barcode terkonfirmasi selesai Jumat pagi."),
    progres("bentala", "Dasbor Bentala", 1, 1, "Ekspor laporan mingguan XLSX selesai Jumat."),
  ],
}

const dasarDraf = buatDraf(
  { mulai: "2026-11-30", selesai: "2026-12-04" },
  dataLaporanLive,
  SEKARANG,
)

const narasiDraf: Record<string, string> = {
  atlas:
    "Kontrak API pembayaran menunggu keputusan bagi hasil; galat sinkron katalog masih memblokir uji dengan mitra pertama.",
  lentera:
    "Migrasi pembayaran QRIS sesuai jadwal. Audit selisih kas menunggu keputusan toleransi dari Ari.",
}

const dampakDraf: Record<string, string> = {
  a04: "Uji dengan mitra pertama tertunda karena katalog produk tidak sinkron; peluncuran mitra tahap satu berisiko mundur.",
  a18: "Gudang cabang belum bisa memakai sistem baru sebelum pemilik persetujuan akses ditetapkan; jendela migrasi akhir pekan terancam.",
}

const draf1204: DrafLaporan = {
  ...dasarDraf,
  ringkasanEksekutif:
    "Pekan 30 Nov – 4 Des, per Rabu: 14 dari 24 hasil awal sudah terpenuhi di tiga proyek yang punya baseline. Migrasi pembayaran QRIS Aplikasi Kasir Lentera berjalan sesuai jadwal. Portal Mitra Atlas dan Gudang Senja sama-sama menunggu keputusan Ari: skema bagi hasil 70/30 untuk mitra tahap satu dan pilihan vendor pemindai barcode gudang.\n\nTiga blocker aktif: galat sinkron katalog produk mitra, sinkronisasi stok offline gerai, dan hak akses gudang cabang. Dasbor Bentala belum memiliki baseline komitmen, jadi progresnya belum dihitung.\n\nData Pumble parsial: reply thread di dua channel standup belum berhasil diambil, sehingga kendala yang hanya disebut di thread bisa belum masuk laporan ini.",
  progres: dasarDraf.progres.map((p) => ({
    ...p,
    narasi: narasiDraf[p.projectId] ?? "",
  })),
  blocker: dasarDraf.blocker.map((b) => ({
    ...b,
    dampak: dampakDraf[b.id] ?? "",
  })),
}

export const laporanAwal: readonly Laporan[] = [
  { id: "lap-2026-12-04", revisi: [], draf: draf1204 },
  { id: "lap-2026-11-27", revisi: [lap1127Rev1, lap1127Rev2], draf: null },
  { id: "lap-2026-11-20", revisi: [lap1120], draf: null },
]
