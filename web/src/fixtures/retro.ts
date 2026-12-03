import type { ActionStatus } from "@/lib/status"
import type { KunciTanggal } from "@/lib/tanggal"
import type { ActorId, PersonId } from "./people.ts"
import type { ProjectId } from "./projects.ts"

export type Bukti = "sumber" | "manual" | "menunggu"

export interface Komitmen {
  id: string
  picId: PersonId
  projectId: ProjectId | null
  hasil: string
  tenggat: KunciTanggal
  tiket: string[]
  selesaiPada: string | null
  bukti: Bukti | null
}

export interface Baseline {
  direkamPada: string
  komitmen: Komitmen[]
}

export type JenisPerubahan = "tambahan" | "pembatalan" | "jadwal-ulang"

export interface PerubahanScope {
  id: string
  jenis: JenisPerubahan
  picId: PersonId
  judul: string
  tiket: string[]
  komitmenId: string | null
  tenggatLama: KunciTanggal | null
  tenggat: KunciTanggal | null
  alasan: string | null
  dikonfirmasiPada: string | null
  bukti: Bukti
}

export interface TransisiStatus {
  status: ActionStatus
  pada: string
}

export interface RiwayatBlocker {
  sumber: "jira" | "dikonfirmasi"
  transisi: TransisiStatus[]
}

export interface BlockerPekan {
  id: string
  tiket: string
  judul: string
  picId: PersonId
  pihakBerikutnyaId: ActorId
  statusSaatIni: ActionStatus
  terobservasiPada: string
  riwayat: RiwayatBlocker | null
  catatan: string | null
  bukti: Bukti
}

export type JenisKontribusi = "hasil" | "review" | "bantuan" | "luar-jira"

export interface Kontribusi {
  id: string
  picId: PersonId
  jenis: JenisKontribusi
  deskripsi: string
  hasilId: string | null
  tiket: string[]
  bukti: Bukti
}

export interface KpiPeran {
  id: string
  picId: PersonId
  nama: string
  target: number
  aktual: number | null
  satuan: string
  arah: "naik" | "turun"
  periode: string
  buktiTeks: string
  bukti: Bukti
}

export interface TindakLanjutRetro {
  id: string
  judul: string
  pemilikId: ActorId
  tenggat: KunciTanggal
  percobaan: string
  hasil: string | null
  masihTerbuka: boolean
  bukti: Bukti
  disepakatiPada: KunciTanggal
  diperbaruiPada: string
}

export type BagianForm =
  | "pencapaian"
  | "kendala"
  | "feedbackManajemen"
  | "pembelajaran"
  | "prioritasBerikutnya"
  | "bantuanDiminta"

export interface IsiBagian {
  teks: string
  bukti: Bukti
}

export type FormRetro = Record<BagianForm, IsiBagian>

export interface TautanTerkait {
  label: string
  href: string
}

export interface WeeklyReview {
  id: string
  mulai: KunciTanggal
  selesai: KunciTanggal
  baseline: Baseline | null
  perubahan: PerubahanScope[]
  blocker: BlockerPekan[]
  kontribusi: Kontribusi[]
  kpi: KpiPeran[]
  tindakLanjut: TindakLanjutRetro[]
  form: FormRetro
  formDisimpanPada: string | null
  tautan: TautanTerkait[]
}

const komitmen = (
  id: string,
  picId: PersonId,
  projectId: ProjectId,
  hasil: string,
  tenggat: KunciTanggal,
  tiket: string[],
  selesaiPada: string | null = null,
  bukti: Bukti | null = null,
): Komitmen => ({
  id,
  picId,
  projectId,
  hasil,
  tenggat,
  tiket,
  selesaiPada,
  bukti,
})

const k = (n: number) => `kmt-2026-11-30-${String(n).padStart(2, "0")}`
const kLalu = (n: number) => `kmt-2026-11-23-${String(n).padStart(2, "0")}`

const komitmenIni: Komitmen[] = [
  komitmen(k(1), "sekar", "atlas", "Kontrak API pembayaran mitra siap ditandatangani", "2026-12-04", ["ATL-118"]),
  komitmen(k(2), "sekar", "atlas", "Jadwal rilis tahap dua portal disepakati dengan mitra", "2026-12-01", ["ATL-130"], "2026-12-01T08:30:00Z", "sumber"),
  komitmen(k(3), "sekar", "atlas", "Catatan rilis versi 1.4 dikirim ke mitra", "2026-12-01", ["ATL-131"], "2026-11-30T09:00:00Z", "sumber"),
  komitmen(k(4), "bagas", "atlas", "Uji beban portal pendaftaran mitra tahap satu", "2026-12-04", ["ATL-121"]),
  komitmen(k(5), "bagas", "atlas", "Endpoint status mitra menjawab di bawah 300 ms", "2026-12-02", ["ATL-132", "ATL-133"], "2026-12-01T10:00:00Z", "sumber"),
  komitmen(k(6), "nirmala", "atlas", "Prototipe alur pendaftaran mitra disetujui", "2026-12-02", ["ATL-122"], "2026-12-01T07:10:00Z", "sumber"),
  komitmen(k(7), "nirmala", "atlas", "Panduan gaya komponen portal dibagikan ke tim", "2026-12-03", ["ATL-123"], "2026-12-01T11:45:00Z", "manual"),
  komitmen(k(8), "taufik", "atlas", "Galat sinkron katalog produk mitra diperbaiki", "2026-12-03", ["ATL-109"]),
  komitmen(k(9), "laksmi", "atlas", "Skenario uji regresi portal mitra rampung", "2026-12-02", ["ATL-125"], "2026-12-01T09:30:00Z", "manual"),
  komitmen(k(10), "laksmi", "atlas", "Daftar temuan uji penerimaan mitra ditutup", "2026-12-04", ["ATL-126"], "2026-12-02T01:20:00Z", "manual"),
  komitmen(k(11), "bagas", "lentera", "Sinkronisasi stok offline berjalan di dua gerai uji", "2026-12-04", ["LNT-190"]),
  komitmen(k(12), "bagas", "lentera", "Penyedia QRIS baru lolos uji sandbox", "2026-12-01", ["LNT-204"]),
  komitmen(k(13), "taufik", "lentera", "Skrip perbaikan data transaksi ganda dijalankan", "2026-12-01", ["LNT-209"], "2026-11-30T10:20:00Z", "sumber"),
  komitmen(k(14), "laksmi", "lentera", "Temuan awal audit selisih kas gerai terdokumentasi", "2026-12-02", ["LNT-198"], "2026-12-01T06:50:00Z", "manual"),
  komitmen(k(15), "nirmala", "lentera", "Materi pelatihan kasir gerai baru selesai", "2026-12-02", ["LNT-215"], "2026-12-01T08:00:00Z", "sumber"),
  komitmen(k(16), "sekar", "lentera", "Catatan dampak diskon bertingkat dibagikan", "2026-12-01", ["LNT-187"], "2026-11-30T08:40:00Z", "sumber"),
  komitmen(k(17), "taufik", "senja", "Data duplikat pemasok dibersihkan", "2026-11-30", ["SNJ-290"], "2026-11-30T08:30:00Z", "sumber"),
  komitmen(k(18), "taufik", "senja", "Struktur data gudang lama terpetakan (tahap satu)", "2026-12-04", ["SNJ-302"]),
  komitmen(k(19), "laksmi", "senja", "Rekomendasi vendor pemindai barcode siap diputuskan", "2026-12-02", ["SNJ-305"], "2026-12-01T09:55:00Z", "manual"),
  komitmen(k(20), "nirmala", "senja", "Validasi hasil impor data stok tahap satu", "2026-12-04", ["SNJ-298"], null, "menunggu"),
  komitmen(k(21), "nirmala", "senja", "Alur peringatan stok minimum dirancang", "2026-12-03", ["SNJ-314"]),
  komitmen(k(22), "sekar", "senja", "Jendela migrasi akhir pekan diusulkan ke tim gudang", "2026-12-02", ["SNJ-310"], "2026-12-01T10:30:00Z", "manual"),
  komitmen(k(23), "sekar", "senja", "Rencana komunikasi migrasi untuk cabang", "2026-12-04", ["SNJ-311"]),
  komitmen(k(24), "bagas", "senja", "Hak akses gudang cabang ditetapkan", "2026-12-04", ["SNJ-312"]),
]

const komitmenLalu: Komitmen[] = [
  komitmen(kLalu(1), "sekar", "atlas", "Rilis versi 1.4 portal mitra", "2026-11-27", ["ATL-102"], "2026-11-27T06:00:00Z", "sumber"),
  komitmen(kLalu(2), "sekar", "lentera", "Rilis fitur diskon bertingkat", "2026-11-27", ["LNT-186"], "2026-11-26T09:30:00Z", "sumber"),
  komitmen(kLalu(3), "bagas", "lentera", "Uji coba penyedia QRIS baru dimulai", "2026-11-26", ["LNT-200"], "2026-11-26T08:00:00Z", "sumber"),
  komitmen(kLalu(4), "bagas", "lentera", "Rancangan sinkron stok offline disetujui", "2026-11-27", ["LNT-190"]),
  komitmen(kLalu(5), "nirmala", "atlas", "Desain halaman verifikasi dokumen mitra", "2026-11-25", ["ATL-120"], "2026-11-25T08:15:00Z", "sumber"),
  komitmen(kLalu(6), "nirmala", "lentera", "Kerangka materi pelatihan kasir", "2026-11-27", ["LNT-214"], "2026-11-27T03:40:00Z", "manual"),
  komitmen(kLalu(7), "taufik", "bentala", "Ekspor laporan mingguan format XLSX", "2026-11-27", ["BNT-392"], "2026-11-27T05:20:00Z", "sumber"),
  komitmen(kLalu(8), "taufik", "atlas", "Akar masalah galat sinkron katalog ditemukan", "2026-11-27", ["ATL-109"]),
  komitmen(kLalu(9), "laksmi", "atlas", "Rencana uji regresi portal mitra", "2026-11-24", ["ATL-119"], "2026-11-24T09:00:00Z", "sumber"),
  komitmen(kLalu(10), "laksmi", "lentera", "Panduan uji penerimaan gerai percontohan", "2026-11-26", ["LNT-196"], "2026-11-26T07:45:00Z", "manual"),
  komitmen(kLalu(11), "laksmi", "senja", "Vendor pemindai barcode dibandingkan", "2026-11-27", ["SNJ-303"], "2026-11-27T02:50:00Z", "manual"),
]

const FORM_KOSONG: FormRetro = {
  pencapaian: { teks: "", bukti: "manual" },
  kendala: { teks: "", bukti: "manual" },
  feedbackManajemen: { teks: "", bukti: "manual" },
  pembelajaran: { teks: "", bukti: "manual" },
  prioritasBerikutnya: { teks: "", bukti: "manual" },
  bantuanDiminta: { teks: "", bukti: "manual" },
}

const pekanIni: WeeklyReview = {
  id: "2026-11-30",
  mulai: "2026-11-30",
  selesai: "2026-12-04",
  baseline: { direkamPada: "2026-11-30T03:20:00Z", komitmen: komitmenIni },
  perubahan: [
    {
      id: "scp-1130-01",
      jenis: "tambahan",
      picId: "laksmi",
      judul: "Dokumentasi integrasi untuk mitra baru",
      tiket: ["ATL-127"],
      komitmenId: null,
      tenggatLama: null,
      tenggat: "2026-12-11",
      alasan: "Mitra baru dijadwalkan onboarding 14 Des dan meminta dokumentasi lebih awal.",
      dikonfirmasiPada: "2026-12-01T03:15:00Z",
      bukti: "manual",
    },
    {
      id: "scp-1130-02",
      jenis: "tambahan",
      picId: "bagas",
      judul: "Hubungkan sumber data penjualan harian",
      tiket: ["BNT-405"],
      komitmenId: null,
      tenggatLama: null,
      tenggat: "2026-12-12",
      alasan: "Tim komersial meminta data penjualan setelah prototipe dasbor ditinjau.",
      dikonfirmasiPada: "2026-12-01T08:05:00Z",
      bukti: "sumber",
    },
    {
      id: "scp-1130-03",
      jenis: "tambahan",
      picId: "laksmi",
      judul: "Tinjau hasil prototipe bersama tim komersial",
      tiket: ["BNT-398"],
      komitmenId: null,
      tenggatLama: null,
      tenggat: "2026-12-04",
      alasan: null,
      dikonfirmasiPada: null,
      bukti: "menunggu",
    },
    {
      id: "scp-1130-04",
      jenis: "pembatalan",
      picId: "nirmala",
      judul: "Alur peringatan stok minimum dirancang",
      tiket: ["SNJ-314"],
      komitmenId: k(21),
      tenggatLama: "2026-12-03",
      tenggat: null,
      alasan: "Vendor pemindai barcode belum diputuskan, sedangkan alur peringatan bergantung pada pilihan vendor.",
      dikonfirmasiPada: "2026-12-01T09:00:00Z",
      bukti: "manual",
    },
    {
      id: "scp-1130-05",
      jenis: "jadwal-ulang",
      picId: "bagas",
      judul: "Uji beban portal pendaftaran mitra tahap satu",
      tiket: ["ATL-121"],
      komitmenId: k(4),
      tenggatLama: "2026-12-04",
      tenggat: "2026-12-08",
      alasan: "Data uji dari mitra baru datang Selasa siang, sehingga uji beban digeser ke Senin 8 Des.",
      dikonfirmasiPada: "2026-12-01T09:30:00Z",
      bukti: "manual",
    },
    {
      id: "scp-1130-06",
      jenis: "jadwal-ulang",
      picId: "taufik",
      judul: "Struktur data gudang lama terpetakan (tahap satu)",
      tiket: ["SNJ-302"],
      komitmenId: k(18),
      tenggatLama: "2026-12-04",
      tenggat: "2026-12-11",
      alasan: "Jumlah tabel gudang lama lebih banyak dari perkiraan, sehingga tahap satu mundur satu minggu.",
      dikonfirmasiPada: "2026-12-02T01:50:00Z",
      bukti: "sumber",
    },
  ],
  blocker: [
    {
      id: "blk-1130-01",
      tiket: "ATL-109",
      judul: "Perbaiki galat sinkron katalog produk mitra",
      picId: "taufik",
      pihakBerikutnyaId: "sekar",
      statusSaatIni: "blocked",
      terobservasiPada: "2026-11-30T03:10:00Z",
      riwayat: { sumber: "jira", transisi: [
        { status: "berjalan", pada: "2026-11-27T03:00:00Z" },
        { status: "blocked", pada: "2026-11-30T03:10:00Z" },
      ] },
      catatan: "Menunggu respons vendor katalog.",
      bukti: "sumber",
    },
    {
      id: "blk-1130-02",
      tiket: "LNT-190",
      judul: "Sinkronisasi stok offline gerai",
      picId: "bagas",
      pihakBerikutnyaId: "taufik",
      statusSaatIni: "blocked",
      terobservasiPada: "2026-11-30T02:20:00Z",
      riwayat: { sumber: "dikonfirmasi", transisi: [{ status: "blocked", pada: "2026-11-27T07:00:00Z" }] },
      catatan: "Menunggu skema data stok dari Taufik.",
      bukti: "manual",
    },
    {
      id: "blk-1130-03",
      tiket: "SNJ-312",
      judul: "Tetapkan hak akses gudang cabang",
      picId: "bagas",
      pihakBerikutnyaId: "ari",
      statusSaatIni: "blocked",
      terobservasiPada: "2026-12-01T02:15:00Z",
      riwayat: null,
      catatan: "Menunggu keputusan pemilik persetujuan akses.",
      bukti: "sumber",
    },
    {
      id: "blk-1130-04",
      tiket: "ATL-121",
      judul: "Uji beban portal pendaftaran mitra",
      picId: "bagas",
      pihakBerikutnyaId: "bagas",
      statusSaatIni: "berjalan",
      terobservasiPada: "2026-11-30T02:30:00Z",
      riwayat: { sumber: "jira", transisi: [
        { status: "blocked", pada: "2026-11-30T02:30:00Z" },
        { status: "berjalan", pada: "2026-12-01T08:00:00Z" },
      ] },
      catatan: "Data uji dari mitra tiba Selasa siang.",
      bukti: "sumber",
    },
  ],
  kontribusi: [
    { id: "ctr-1130-01", picId: "sekar", jenis: "hasil", deskripsi: "Jadwal rilis tahap dua portal disepakati dengan mitra", hasilId: k(2), tiket: ["ATL-130"], bukti: "sumber" },
    { id: "ctr-1130-02", picId: "sekar", jenis: "hasil", deskripsi: "Catatan rilis versi 1.4 dikirim ke mitra", hasilId: k(3), tiket: ["ATL-131"], bukti: "sumber" },
    { id: "ctr-1130-03", picId: "sekar", jenis: "review", deskripsi: "Meninjau prototipe alur pendaftaran mitra bersama Nirmala", hasilId: k(6), tiket: ["ATL-122"], bukti: "sumber" },
    { id: "ctr-1130-04", picId: "sekar", jenis: "bantuan", deskripsi: "Menjelaskan skema bagi hasil kepada tim komersial Bentala", hasilId: null, tiket: [], bukti: "manual" },
    { id: "ctr-1130-05", picId: "bagas", jenis: "hasil", deskripsi: "Endpoint status mitra menjawab di bawah 300 ms", hasilId: k(5), tiket: ["ATL-132", "ATL-133"], bukti: "sumber" },
    { id: "ctr-1130-06", picId: "bagas", jenis: "review", deskripsi: "Review kode skrip perbaikan data transaksi ganda", hasilId: k(13), tiket: ["LNT-209"], bukti: "sumber" },
    { id: "ctr-1130-07", picId: "bagas", jenis: "bantuan", deskripsi: "Memeriksa log sinkron katalog bersama Taufik", hasilId: k(8), tiket: ["ATL-109"], bukti: "menunggu" },
    { id: "ctr-1130-08", picId: "nirmala", jenis: "hasil", deskripsi: "Prototipe alur pendaftaran mitra disetujui", hasilId: k(6), tiket: ["ATL-122"], bukti: "sumber" },
    { id: "ctr-1130-09", picId: "nirmala", jenis: "hasil", deskripsi: "Panduan gaya komponen portal dibagikan ke tim", hasilId: k(7), tiket: ["ATL-123"], bukti: "manual" },
    { id: "ctr-1130-10", picId: "nirmala", jenis: "hasil", deskripsi: "Materi pelatihan kasir gerai baru selesai", hasilId: k(15), tiket: ["LNT-215"], bukti: "sumber" },
    { id: "ctr-1130-11", picId: "nirmala", jenis: "luar-jira", deskripsi: "Sesi desain bersama tim komersial Bentala", hasilId: null, tiket: [], bukti: "manual" },
    { id: "ctr-1130-12", picId: "taufik", jenis: "hasil", deskripsi: "Skrip perbaikan data transaksi ganda dijalankan", hasilId: k(13), tiket: ["LNT-209"], bukti: "sumber" },
    { id: "ctr-1130-13", picId: "taufik", jenis: "hasil", deskripsi: "Hasil perbaikan diverifikasi pada data gerai percontohan", hasilId: k(13), tiket: ["LNT-209"], bukti: "manual" },
    { id: "ctr-1130-14", picId: "taufik", jenis: "hasil", deskripsi: "Data duplikat pemasok dibersihkan", hasilId: k(17), tiket: ["SNJ-290"], bukti: "sumber" },
    { id: "ctr-1130-15", picId: "taufik", jenis: "luar-jira", deskripsi: "Menyiapkan data contoh untuk uji beban portal mitra", hasilId: null, tiket: [], bukti: "manual" },
  ],
  kpi: [
    { id: "kpi-1130-sekar", picId: "sekar", nama: "Keputusan produk ditutup sebelum tenggat", target: 90, aktual: 85, satuan: "%", arah: "naik", periode: "30 Nov – 4 Des 2026 (sementara)", buktiTeks: "Dihitung dari Action Tracker, 2 Des 2026", bukti: "sumber" },
    { id: "kpi-1130-bagas", picId: "bagas", nama: "Waktu respons review kode", target: 8, aktual: 6, satuan: "jam", arah: "turun", periode: "30 Nov – 4 Des 2026 (sementara)", buktiTeks: "Rata-rata dari permintaan review sampai komentar pertama di Jira", bukti: "sumber" },
    { id: "kpi-1130-nirmala", picId: "nirmala", nama: "Desain disetujui tanpa revisi besar", target: 70, aktual: 75, satuan: "%", arah: "naik", periode: "30 Nov – 4 Des 2026 (sementara)", buktiTeks: "Catatan Ari saat review desain 1 Des 2026", bukti: "manual" },
    { id: "kpi-1130-taufik", picId: "taufik", nama: "Keberhasilan pipeline data harian", target: 99, aktual: 97.5, satuan: "%", arah: "naik", periode: "30 Nov – 4 Des 2026 (sementara)", buktiTeks: "Log pipeline yang ditempel di standup 2 Des 2026", bukti: "manual" },
    { id: "kpi-1130-laksmi", picId: "laksmi", nama: "Temuan kritis yang lolos ke produksi", target: 0, aktual: null, satuan: "temuan", arah: "turun", periode: "30 Nov – 4 Des 2026 (sementara)", buktiTeks: "Menunggu laporan uji penerimaan dari tim gerai", bukti: "menunggu" },
  ],
  tindakLanjut: [
    {
      id: "tlr-1130-01",
      judul: "Tetapkan pemilik persetujuan akses di tiap proyek",
      pemilikId: "sekar",
      tenggat: "2026-12-03",
      percobaan: "Daftar pemilik persetujuan disusun di briefing Senin.",
      hasil: "Atlas dan Lentera sudah punya pemilik; Gudang Senja masih menunggu Ari (SNJ-312).",
      masihTerbuka: true,
      bukti: "manual",
      disepakatiPada: "2026-11-27",
      diperbaruiPada: "2026-12-01T09:00:00Z",
    },
    {
      id: "tlr-1130-02",
      judul: "Jalankan uji regresi dua hari sebelum review sprint",
      pemilikId: "laksmi",
      tenggat: "2026-12-02",
      percobaan: "Uji regresi Portal Atlas dijadwalkan Senin, review sprint Rabu.",
      hasil: "Dua temuan ditutup sebelum review Atlas (2 Des 14.00 WIB).",
      masihTerbuka: false,
      bukti: "sumber",
      disepakatiPada: "2026-11-27",
      diperbaruiPada: "2026-12-02T01:30:00Z",
    },
    {
      id: "tlr-1130-03",
      judul: "Pantau respons vendor katalog setiap hari selama ATL-109 Blocked",
      pemilikId: "taufik",
      tenggat: "2026-12-04",
      percobaan: "Satu catatan status vendor per hari di standup.",
      hasil: null,
      masihTerbuka: true,
      bukti: "menunggu",
      disepakatiPada: "2026-11-27",
      diperbaruiPada: "2026-11-27T04:30:00Z",
    },
    {
      id: "tlr-1130-04",
      judul: "Tinjau desain bersama QA sebelum dikirim ke engineer",
      pemilikId: "nirmala",
      tenggat: "2026-12-01",
      percobaan: "Dua desain ditinjau bersama Laksmi sebelum serah-terima.",
      hasil: "Revisi setelah serah-terima turun dari tiga menjadi satu pada kedua desain.",
      masihTerbuka: false,
      bukti: "manual",
      disepakatiPada: "2026-11-27",
      diperbaruiPada: "2026-12-01T08:20:00Z",
    },
    {
      id: "tlr-1130-05",
      judul: "Tetapkan batas waktu jawaban untuk keputusan yang menunggu Ari",
      pemilikId: "ari",
      tenggat: "2026-12-03",
      percobaan: "Setiap keputusan yang menunggu Ari diberi tanggal jawaban.",
      hasil: null,
      masihTerbuka: true,
      bukti: "menunggu",
      disepakatiPada: "2026-11-27",
      diperbaruiPada: "2026-11-27T04:30:00Z",
    },
  ],
  form: {
    ...FORM_KOSONG,
    kendala: {
      teks: "Tiga blocker aktif: ATL-109, LNT-190, dan SNJ-312. ATL-121 sempat Blocked dan sudah berjalan lagi.",
      bukti: "sumber",
    },
    prioritasBerikutnya: {
      teks: "Putuskan vendor pemindai barcode (SNJ-305) dan skema bagi hasil mitra (ATL-118).",
      bukti: "menunggu",
    },
  },
  formDisimpanPada: "2026-12-01T10:15:00Z",
  tautan: [
    { label: "MoM Briefing Senin 30 Nov 2026", href: "/dokumen?id=d01" },
    { label: "MoM Retrospective 27 Nov 2026", href: "/dokumen?id=d04" },
    { label: "Laporan mingguan 4 Des (draf)", href: "/laporan?id=lap-2026-12-04" },
  ],
}

const pekanLalu: WeeklyReview = {
  id: "2026-11-23",
  mulai: "2026-11-23",
  selesai: "2026-11-27",
  baseline: { direkamPada: "2026-11-23T02:35:00Z", komitmen: komitmenLalu },
  perubahan: [
    {
      id: "scp-1123-01",
      jenis: "tambahan",
      picId: "taufik",
      judul: "Bersihkan data duplikat pemasok",
      tiket: ["SNJ-290"],
      komitmenId: null,
      tenggatLama: null,
      tenggat: "2026-11-30",
      alasan: "Data duplikat menghambat impor stok tahap satu di Gudang Senja.",
      dikonfirmasiPada: "2026-11-24T04:00:00Z",
      bukti: "sumber",
    },
    {
      id: "scp-1123-02",
      jenis: "jadwal-ulang",
      picId: "bagas",
      judul: "Rancangan sinkron stok offline disetujui",
      tiket: ["LNT-190"],
      komitmenId: kLalu(4),
      tenggatLama: "2026-11-27",
      tenggat: "2026-12-04",
      alasan: "Persetujuan rancangan menunggu skema data stok dari tim data.",
      dikonfirmasiPada: "2026-11-27T07:10:00Z",
      bukti: "manual",
    },
    {
      id: "scp-1123-03",
      jenis: "jadwal-ulang",
      picId: "taufik",
      judul: "Akar masalah galat sinkron katalog ditemukan",
      tiket: ["ATL-109"],
      komitmenId: kLalu(8),
      tenggatLama: "2026-11-27",
      tenggat: "2026-12-03",
      alasan: "Akar masalah ada di sisi vendor katalog, sehingga perbaikan menunggu respons mereka.",
      dikonfirmasiPada: "2026-11-27T07:15:00Z",
      bukti: "sumber",
    },
  ],
  blocker: [
    {
      id: "blk-1123-01",
      tiket: "LNT-186",
      judul: "Rilis fitur diskon bertingkat",
      picId: "sekar",
      pihakBerikutnyaId: "sekar",
      statusSaatIni: "selesai",
      terobservasiPada: "2026-11-24T02:00:00Z",
      riwayat: { sumber: "jira", transisi: [
        { status: "blocked", pada: "2026-11-24T02:00:00Z" },
        { status: "berjalan", pada: "2026-11-25T09:00:00Z" },
        { status: "selesai", pada: "2026-11-26T09:30:00Z" },
      ] },
      catatan: "Menunggu persetujuan aturan diskon dari tim komersial.",
      bukti: "sumber",
    },
    {
      id: "blk-1123-02",
      tiket: "SNJ-290",
      judul: "Bersihkan data duplikat pemasok",
      picId: "taufik",
      pihakBerikutnyaId: "taufik",
      statusSaatIni: "selesai",
      terobservasiPada: "2026-11-25T03:00:00Z",
      riwayat: { sumber: "dikonfirmasi", transisi: [
        { status: "blocked", pada: "2026-11-25T03:00:00Z" },
        { status: "berjalan", pada: "2026-11-26T04:00:00Z" },
        { status: "selesai", pada: "2026-11-26T09:00:00Z" },
        { status: "berjalan", pada: "2026-11-27T03:00:00Z" },
        { status: "selesai", pada: "2026-11-30T08:30:00Z" },
      ] },
      catatan: "Menunggu akses ke basis data pemasok.",
      bukti: "manual",
    },
    {
      id: "blk-1123-03",
      tiket: "LNT-190",
      judul: "Sinkronisasi stok offline gerai",
      picId: "bagas",
      pihakBerikutnyaId: "taufik",
      statusSaatIni: "blocked",
      terobservasiPada: "2026-11-27T07:00:00Z",
      riwayat: { sumber: "dikonfirmasi", transisi: [{ status: "blocked", pada: "2026-11-27T07:00:00Z" }] },
      catatan: "Menunggu skema data stok dari Taufik.",
      bukti: "manual",
    },
  ],
  kontribusi: [
    { id: "ctr-1123-01", picId: "sekar", jenis: "hasil", deskripsi: "Rilis versi 1.4 portal mitra", hasilId: kLalu(1), tiket: ["ATL-102"], bukti: "sumber" },
    { id: "ctr-1123-02", picId: "sekar", jenis: "hasil", deskripsi: "Rilis fitur diskon bertingkat", hasilId: kLalu(2), tiket: ["LNT-186"], bukti: "sumber" },
    { id: "ctr-1123-03", picId: "sekar", jenis: "review", deskripsi: "Meninjau rancangan sinkron stok offline", hasilId: kLalu(4), tiket: ["LNT-190"], bukti: "manual" },
    { id: "ctr-1123-04", picId: "sekar", jenis: "luar-jira", deskripsi: "Menyiapkan bahan weekly Holding 27 Nov", hasilId: null, tiket: [], bukti: "manual" },
    { id: "ctr-1123-05", picId: "bagas", jenis: "hasil", deskripsi: "Uji coba penyedia QRIS baru dimulai", hasilId: kLalu(3), tiket: ["LNT-200"], bukti: "sumber" },
    { id: "ctr-1123-06", picId: "bagas", jenis: "review", deskripsi: "Review kode rilis versi 1.4", hasilId: kLalu(1), tiket: ["ATL-102"], bukti: "sumber" },
    { id: "ctr-1123-07", picId: "bagas", jenis: "bantuan", deskripsi: "Menelusuri log galat sinkron katalog bersama Taufik", hasilId: kLalu(8), tiket: ["ATL-109"], bukti: "menunggu" },
    { id: "ctr-1123-08", picId: "nirmala", jenis: "hasil", deskripsi: "Desain halaman verifikasi dokumen mitra", hasilId: kLalu(5), tiket: ["ATL-120"], bukti: "sumber" },
    { id: "ctr-1123-09", picId: "nirmala", jenis: "hasil", deskripsi: "Kerangka materi pelatihan kasir", hasilId: kLalu(6), tiket: ["LNT-214"], bukti: "manual" },
    { id: "ctr-1123-10", picId: "nirmala", jenis: "bantuan", deskripsi: "Mendampingi tim komersial Bentala menyusun contoh dasbor", hasilId: null, tiket: [], bukti: "manual" },
    { id: "ctr-1123-11", picId: "taufik", jenis: "hasil", deskripsi: "Templat ekspor laporan mingguan XLSX disusun", hasilId: kLalu(7), tiket: ["BNT-392"], bukti: "sumber" },
    { id: "ctr-1123-12", picId: "taufik", jenis: "hasil", deskripsi: "Angka ekspor divalidasi terhadap Action Tracker", hasilId: kLalu(7), tiket: ["BNT-392"], bukti: "manual" },
    { id: "ctr-1123-13", picId: "taufik", jenis: "review", deskripsi: "Review skrip uji regresi portal mitra", hasilId: kLalu(9), tiket: ["ATL-119"], bukti: "sumber" },
    { id: "ctr-1123-14", picId: "laksmi", jenis: "hasil", deskripsi: "Rencana uji regresi portal mitra", hasilId: kLalu(9), tiket: ["ATL-119"], bukti: "sumber" },
    { id: "ctr-1123-15", picId: "laksmi", jenis: "hasil", deskripsi: "Panduan uji penerimaan gerai percontohan", hasilId: kLalu(10), tiket: ["LNT-196"], bukti: "manual" },
    { id: "ctr-1123-16", picId: "laksmi", jenis: "review", deskripsi: "Review kerangka materi pelatihan kasir", hasilId: kLalu(6), tiket: ["LNT-214"], bukti: "manual" },
  ],
  kpi: [
    { id: "kpi-1123-sekar", picId: "sekar", nama: "Keputusan produk ditutup sebelum tenggat", target: 90, aktual: 83, satuan: "%", arah: "naik", periode: "23 – 27 Nov 2026", buktiTeks: "Dihitung dari Action Tracker, 27 Nov 2026", bukti: "sumber" },
    { id: "kpi-1123-bagas", picId: "bagas", nama: "Waktu respons review kode", target: 8, aktual: 6, satuan: "jam", arah: "turun", periode: "23 – 27 Nov 2026", buktiTeks: "Rata-rata dari permintaan review sampai komentar pertama di Jira", bukti: "sumber" },
    { id: "kpi-1123-nirmala", picId: "nirmala", nama: "Desain disetujui tanpa revisi besar", target: 70, aktual: 75, satuan: "%", arah: "naik", periode: "23 – 27 Nov 2026", buktiTeks: "Catatan Ari saat review desain 26 Nov 2026", bukti: "manual" },
    { id: "kpi-1123-taufik", picId: "taufik", nama: "Keberhasilan pipeline data harian", target: 99, aktual: 98, satuan: "%", arah: "naik", periode: "23 – 27 Nov 2026", buktiTeks: "Log pipeline yang ditempel di standup 27 Nov 2026", bukti: "manual" },
    { id: "kpi-1123-laksmi", picId: "laksmi", nama: "Temuan kritis yang lolos ke produksi", target: 0, aktual: 0, satuan: "temuan", arah: "turun", periode: "23 – 27 Nov 2026", buktiTeks: "Laporan uji penerimaan gerai percontohan", bukti: "sumber" },
  ],
  tindakLanjut: [
    {
      id: "tlr-1123-01",
      judul: "Beri tanggal dan pertanyaan pada tiap action yang menunggu keputusan",
      pemilikId: "sekar",
      tenggat: "2026-11-25",
      percobaan: "Semua action menunggu keputusan diberi tanggal follow-up dan satu pertanyaan.",
      hasil: "Sebagian besar keputusan sudah bertanggal; SNJ-305 masih tanpa tanggal jawaban.",
      masihTerbuka: true,
      bukti: "manual",
      disepakatiPada: "2026-11-20",
      diperbaruiPada: "2026-11-26T08:00:00Z",
    },
    {
      id: "tlr-1123-02",
      judul: "Uji regresi sebelum review sprint, bukan sesudahnya",
      pemilikId: "laksmi",
      tenggat: "2026-11-26",
      percobaan: "Satu sprint review diawali dengan uji regresi dua hari sebelumnya.",
      hasil: "Berjalan di Portal Atlas; Kasir Lentera belum dicoba.",
      masihTerbuka: true,
      bukti: "manual",
      disepakatiPada: "2026-11-20",
      diperbaruiPada: "2026-11-27T02:30:00Z",
    },
    {
      id: "tlr-1123-03",
      judul: "Pairing 30 menit sebelum pull request besar",
      pemilikId: "bagas",
      tenggat: "2026-11-24",
      percobaan: "Pairing singkat dengan reviewer sebelum pull request lebih dari 400 baris.",
      hasil: "Waktu respons review turun dari 10 jam menjadi 6 jam.",
      masihTerbuka: false,
      bukti: "sumber",
      disepakatiPada: "2026-11-20",
      diperbaruiPada: "2026-11-26T09:00:00Z",
    },
    {
      id: "tlr-1123-04",
      judul: "Catat asumsi data di tiket sebelum mulai mengerjakan",
      pemilikId: "taufik",
      tenggat: "2026-11-25",
      percobaan: "Satu paragraf asumsi data di setiap tiket pipeline baru.",
      hasil: null,
      masihTerbuka: true,
      bukti: "menunggu",
      disepakatiPada: "2026-11-20",
      diperbaruiPada: "2026-11-20T04:30:00Z",
    },
    {
      id: "tlr-1123-05",
      judul: "Jawab permintaan keputusan dalam dua hari kerja",
      pemilikId: "ari",
      tenggat: "2026-11-27",
      percobaan: "Setiap permintaan keputusan dari tim dijawab atau dijadwalkan dalam dua hari kerja.",
      hasil: "Tiga dari lima permintaan dijawab tepat waktu.",
      masihTerbuka: true,
      bukti: "manual",
      disepakatiPada: "2026-11-20",
      diperbaruiPada: "2026-11-27T03:30:00Z",
    },
  ],
  form: {
    pencapaian: {
      teks: "Versi 1.4 portal mitra dan fitur diskon bertingkat dirilis sesuai tenggat. Sembilan dari sebelas komitmen awal terkonfirmasi selesai.",
      bukti: "sumber",
    },
    kendala: {
      teks: "Sinkron stok offline dan galat katalog mitra tertahan menunggu pihak lain, sehingga dua komitmen digeser ke minggu berikutnya.",
      bukti: "sumber",
    },
    feedbackManajemen: {
      teks: "Jawaban atas keputusan vendor dan skema bagi hasil datang terlambat; tim butuh jawaban sebelum Rabu.",
      bukti: "manual",
    },
    pembelajaran: {
      teks: "Serah-terima desain ke engineer perlu catatan tertulis supaya revisi tidak berulang.",
      bukti: "manual",
    },
    prioritasBerikutnya: {
      teks: "Selesaikan kontrak API pembayaran mitra (ATL-118), pulihkan sinkron katalog (ATL-109), dan tuntaskan stok offline (LNT-190).",
      bukti: "sumber",
    },
    bantuanDiminta: {
      teks: "Keputusan Ari atas skema bagi hasil 70/30 dan pemilik persetujuan akses gudang cabang.",
      bukti: "menunggu",
    },
  },
  formDisimpanPada: "2026-11-27T09:40:00Z",
  tautan: [
    { label: "MoM Retrospective 27 Nov 2026", href: "/dokumen?id=d04" },
    { label: "MoM Weekly Holding 27 Nov 2026", href: "/dokumen?id=d02" },
    { label: "Laporan mingguan 27 Nov (final)", href: "/laporan?id=lap-2026-11-27" },
  ],
}

const pekanDepan: WeeklyReview = {
  id: "2026-12-07",
  mulai: "2026-12-07",
  selesai: "2026-12-11",
  baseline: null,
  perubahan: [],
  blocker: [],
  kontribusi: [],
  kpi: [],
  tindakLanjut: [],
  form: FORM_KOSONG,
  formDisimpanPada: null,
  tautan: [{ label: "Briefing Senin 7 Des 2026 09.00 WIB", href: "/kalender" }],
}

export const pekanRetro: readonly WeeklyReview[] = [pekanDepan, pekanIni, pekanLalu]

export const pekanRetroDefault = pekanIni.id
