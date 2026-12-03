import type { JenisDokumen, KegagalanViewer } from "../lib/viewer.ts"
import type { PersonId } from "./people.ts"
import type { ProjectId } from "./projects.ts"

export type KategoriDokumen =
  | "mom"
  | "kontrak-karyawan"
  | "quotation"
  | "invoice"
  | "laporan"
  | "lainnya"

export interface VersiDokumen {
  nomor: number
  namaFile: string
  ukuranByte: number
  sha256: string
  diimporPada: string
  pathArsip: string
  jenis: JenisDokumen
  src: string
  pratinjauPdfSrc?: string
  kegagalan?: KegagalanViewer
  dirujukLaporanFinal: readonly string[]
}

export interface Dokumen {
  id: string
  judul: string
  kategori: KategoriDokumen
  nomor: string | null
  tanggal: string
  pihak: readonly string[]
  projectId: ProjectId | null
  picId: PersonId | null
  rapatIds: readonly string[]
  actionIds: readonly string[]
  versi: readonly VersiDokumen[]
}

export interface CatatanTerindeks {
  id: string
  path: string
  isi: string
  sha256: string
}

export interface BerkasVault {
  path: string
  isi: string
}

const versi = (
  dokumenId: string,
  nomor: number,
  diimporPada: string,
  berkas: {
    namaFile: string
    ukuranByte: number
    sha256: string
    src: string
    jenis: JenisDokumen
  },
  tambahan: Partial<
    Pick<VersiDokumen, "pratinjauPdfSrc" | "kegagalan" | "dirujukLaporanFinal">
  > = {},
): VersiDokumen => ({
  nomor,
  namaFile: berkas.namaFile,
  ukuranByte: berkas.ukuranByte,
  sha256: berkas.sha256,
  diimporPada,
  pathArsip: `documents/${dokumenId}/v${nomor}/${berkas.namaFile}`,
  jenis: berkas.jenis,
  src: berkas.src,
  dirujukLaporanFinal: tambahan.dirujukLaporanFinal ?? [],
  ...(tambahan.pratinjauPdfSrc
    ? { pratinjauPdfSrc: tambahan.pratinjauPdfSrc }
    : {}),
  ...(tambahan.kegagalan ? { kegagalan: tambahan.kegagalan } : {}),
})

export const daftarDokumen: readonly Dokumen[] = [
  {
    id: "d01",
    judul: "MoM Briefing Senin 30 Nov 2026",
    kategori: "mom",
    nomor: "MOM-2026-049",
    tanggal: "2026-11-30",
    pihak: [],
    projectId: null,
    picId: "sekar",
    rapatIds: ["m5"],
    actionIds: ["a02", "a03", "a16"],
    versi: [
      versi("d01", 1, "2026-11-30T03:40:00Z", {
        namaFile: "mom-briefing-senin-2026-11-30.pdf",
        ukuranByte: 6031,
        sha256: "8c660d6a408954aba18de560caa2221c0a100c0f04783a6f0c2e1f386cd4342c",
        src: "/contoh/notulen-briefing-senin.pdf",
        jenis: "pdf",
      }),
    ],
  },
  {
    id: "d02",
    judul: "MoM Weekly Holding 27 Nov 2026",
    kategori: "mom",
    nomor: "MOM-2026-047",
    tanggal: "2026-11-27",
    pihak: ["Holding"],
    projectId: null,
    picId: "sekar",
    rapatIds: ["m4"],
    actionIds: ["a01", "a14"],
    versi: [
      versi("d02", 1, "2026-11-27T08:20:00Z", {
        namaFile: "mom-weekly-holding-2026-11-27.pdf",
        ukuranByte: 3137,
        sha256: "611ff35a2ee248505eebee5505048657b9ed41f827ea61c350c24dcda08beeff",
        src: "/contoh/mom-weekly-holding-2026-11-27.pdf",
        jenis: "pdf",
      }),
    ],
  },
  {
    id: "d03",
    judul: "MoM Monthly Holding November 2026",
    kategori: "mom",
    nomor: "MOM-2026-046",
    tanggal: "2026-11-26",
    pihak: ["Holding"],
    projectId: null,
    picId: "sekar",
    rapatIds: [],
    actionIds: ["a22"],
    versi: [
      versi("d03", 1, "2026-11-26T09:10:00Z", {
        namaFile: "mom-monthly-holding-2026-11.pdf",
        ukuranByte: 2692,
        sha256: "9ac44b414f280b020876fef44cef517f138e440462e6948fa3ca186f55ae4544",
        src: "/contoh/mom-monthly-holding-2026-11.pdf",
        jenis: "pdf",
      }),
    ],
  },
  {
    id: "d04",
    judul: "MoM Retrospective 27 Nov 2026",
    kategori: "mom",
    nomor: "MOM-2026-048",
    tanggal: "2026-11-27",
    pihak: [],
    projectId: null,
    picId: "laksmi",
    rapatIds: ["m3"],
    actionIds: ["a14"],
    versi: [
      versi(
        "d04",
        1,
        "2026-11-27T04:30:00Z",
        {
          namaFile: "mom-retrospective-2026-11-27.pdf",
          ukuranByte: 2601,
          sha256: "71056dde0047ff4efe0ea9fd17df4edc2ecd48c4fcbc82aa688bc993cdd775de",
          src: "/contoh/mom-retrospective-2026-11-27.pdf",
          jenis: "pdf",
        },
        { dirujukLaporanFinal: ["lap-2026-11-27"] },
      ),
      versi("d04", 2, "2026-11-30T02:05:00Z", {
        namaFile: "mom-retrospective-2026-11-27-revisi.pdf",
        ukuranByte: 2896,
        sha256: "16198ff927cfa09707b0ed184229c20cfa862da8f16c284eba356f8f8476d292",
        src: "/contoh/mom-retrospective-2026-11-27-revisi.pdf",
        jenis: "pdf",
      }),
    ],
  },
  {
    id: "d05",
    judul: "Kontrak kerja Bagas Pramudya 2026",
    kategori: "kontrak-karyawan",
    nomor: "HR/PKWT/2026/011",
    tanggal: "2026-11-16",
    pihak: ["Bagas Pramudya"],
    projectId: null,
    picId: "bagas",
    rapatIds: [],
    actionIds: [],
    versi: [
      versi(
        "d05",
        1,
        "2026-11-18T04:00:00Z",
        {
          namaFile: "kontrak-kerja-bagas-pramudya-2026.pdf",
          ukuranByte: 1210,
          sha256: "7f3931197b6dc5bff32674694885b0dec682f74ef3898e81988fda9b832a717a",
          src: "/contoh/kontrak-berpassword.pdf",
          jenis: "pdf",
        },
        { kegagalan: "berpassword" },
      ),
    ],
  },
  {
    id: "d06",
    judul: "Quotation modul pembayaran mitra",
    kategori: "quotation",
    nomor: "QT/2026/11/007",
    tanggal: "2026-11-24",
    pihak: ["Mitra tahap satu Atlas"],
    projectId: "atlas",
    picId: "sekar",
    rapatIds: ["m1"],
    actionIds: ["a01"],
    versi: [
      versi("d06", 1, "2026-11-24T06:30:00Z", {
        namaFile: "anggaran-proyek.xlsx",
        ukuranByte: 20277,
        sha256: "0bf617a951142adff7afe95e89f0defe50e4f5fb2e7fefa8856928442ef15ad8",
        src: "/contoh/anggaran-proyek.xlsx",
        jenis: "spreadsheet",
      }),
    ],
  },
  {
    id: "d07",
    judul: "Invoice vendor pemindai barcode (hasil pindai)",
    kategori: "invoice",
    nomor: "INV-SNJ-2026-041",
    tanggal: "2026-11-25",
    pihak: ["Vendor Pemindai A"],
    projectId: "senja",
    picId: "laksmi",
    rapatIds: [],
    actionIds: ["a14"],
    versi: [
      versi("d07", 1, "2026-11-25T07:45:00Z", {
        namaFile: "invoice-vendor-pemindai-a.pdf",
        ukuranByte: 2807,
        sha256: "0cab66d8bb3b0b9553e5785cf9e7c62d17cfbf16cb08a6496528e4ed84d39b90",
        src: "/contoh/dokumen-pindai.pdf",
        jenis: "pdf",
      }),
    ],
  },
  {
    id: "d08",
    judul: "Materi Weekly Holding 27 Nov 2026",
    kategori: "laporan",
    nomor: "LAP-2026-11-27",
    tanggal: "2026-11-27",
    pihak: ["Holding"],
    projectId: null,
    picId: "sekar",
    rapatIds: ["m4"],
    actionIds: ["a01", "a14"],
    versi: [
      versi(
        "d08",
        1,
        "2026-11-27T04:45:00Z",
        {
          namaFile: "presentasi-weekly-holding.pptx",
          ukuranByte: 17283,
          sha256: "18de11e19844c6d42a07e57d754da09598dbe639cc0d8e60ea4b781004f28f9a",
          src: "/contoh/presentasi-weekly-holding.pptx",
          jenis: "presentasi",
        },
        {
          pratinjauPdfSrc: "/contoh/presentasi-weekly-holding-pratinjau.pdf",
          dirujukLaporanFinal: ["lap-2026-11-27"],
        },
      ),
    ],
  },
  {
    id: "d09",
    judul: "Ekspor daftar action November 2026",
    kategori: "laporan",
    nomor: null,
    tanggal: "2026-11-30",
    pihak: [],
    projectId: null,
    picId: "taufik",
    rapatIds: [],
    actionIds: ["a23"],
    versi: [
      versi("d09", 1, "2026-11-30T04:10:00Z", {
        namaFile: "daftar-action.csv",
        ukuranByte: 52316,
        sha256: "54d6ab70cfb5d27f389dd57332c289b528682b2a4564e4259cd3db23b43429c5",
        src: "/contoh/daftar-action.csv",
        jenis: "spreadsheet",
      }),
    ],
  },
  {
    id: "d10",
    judul: "Laporan audit selisih kas gerai percontohan",
    kategori: "laporan",
    nomor: "LAP-LNT-2026-009",
    tanggal: "2026-11-23",
    pihak: [],
    projectId: "lentera",
    picId: "laksmi",
    rapatIds: [],
    actionIds: ["a09"],
    versi: [
      versi("d10", 1, "2026-11-23T03:20:00Z", {
        namaFile: "laporan-audit-selisih-kas.pdf",
        ukuranByte: 51,
        sha256: "c7bb861e2f93481965e77c8fe1f3e0ba3fd7f292a9cb1f73a6e43cb2c5ce0427",
        src: "/contoh/laporan-rusak.pdf",
        jenis: "pdf",
      }),
    ],
  },
  {
    id: "d11",
    judul: "Catatan rapat vendor pemindai barcode",
    kategori: "lainnya",
    nomor: null,
    tanggal: "2026-11-26",
    pihak: ["Vendor Pemindai A", "Vendor Pemindai B"],
    projectId: "senja",
    picId: "laksmi",
    rapatIds: [],
    actionIds: ["a14"],
    versi: [
      versi(
        "d11",
        1,
        "2026-11-26T06:05:00Z",
        {
          namaFile: "catatan-rapat.txt",
          ukuranByte: 49,
          sha256: "40e6ff02f5a01c209eb253c9a8c8f862d5e287de3f9c661ee03ee124d1375503",
          src: "/contoh/catatan-rapat.txt",
          jenis: "lainnya",
        },
        { kegagalan: "format-belum-didukung" },
      ),
    ],
  },
  {
    id: "d12",
    judul: "Presentasi Retrospective Jumat 27 Nov 2026",
    kategori: "lainnya",
    nomor: null,
    tanggal: "2026-11-27",
    pihak: [],
    projectId: null,
    picId: "laksmi",
    rapatIds: ["m3"],
    actionIds: [],
    versi: [
      versi(
        "d12",
        1,
        "2026-11-27T03:10:00Z",
        {
          namaFile: "presentasi-retrospective.pptx",
          ukuranByte: 16953,
          sha256: "e3313a815f3e7664e8a86956d5f7f857b19ec393af412d51f64a05431575ef5c",
          src: "/contoh/presentasi-retrospective.pptx",
          jenis: "presentasi",
        },
        { kegagalan: "konversi-gagal" },
      ),
    ],
  },
  {
    id: "d13",
    judul: "Presentasi Monthly Holding Oktober 2026",
    kategori: "laporan",
    nomor: null,
    tanggal: "2026-10-29",
    pihak: ["Holding"],
    projectId: null,
    picId: "sekar",
    rapatIds: [],
    actionIds: [],
    versi: [
      versi(
        "d13",
        1,
        "2026-10-29T08:00:00Z",
        {
          namaFile: "presentasi-monthly-holding.pptx",
          ukuranByte: 14546,
          sha256: "7acacd80663a370e6ea105ac886162c903571b5b92ac24f61a770cc4f7f06cc8",
          src: "/contoh/presentasi-monthly-holding.pptx",
          jenis: "presentasi",
        },
        { kegagalan: "libreoffice-belum-terpasang" },
      ),
    ],
  },
  {
    id: "d14",
    judul: "Presentasi onboarding mitra tahap satu",
    kategori: "lainnya",
    nomor: null,
    tanggal: "2026-12-01",
    pihak: ["Mitra tahap satu Atlas"],
    projectId: "atlas",
    picId: "nirmala",
    rapatIds: [],
    actionIds: ["a06"],
    versi: [
      versi("d14", 1, "2026-12-01T05:15:00Z", {
        namaFile: "presentasi-onboarding-mitra.pptx",
        ukuranByte: 14543,
        sha256: "28b84a2274f61730685f7e7f412aa798cb876cfe684e0e70009be55b6834a67f",
        src: "/contoh/presentasi-onboarding-mitra.pptx",
        jenis: "presentasi",
      }),
    ],
  },
]

export const waktuIndeksVault = "2026-12-02T01:15:00Z"

const isiN01 = `---
judul: MoM Briefing Senin 30 Nov 2026
tanggal: 2026-11-30
keputusan: Cutover Migrasi Gudang Senja digeser satu minggu agar uji data selesai lebih dulu.
alasan: Dua tabel stok belum cocok dengan sistem lama.
pic: taufik
sumber: d01, a16, a03
---
# Briefing Senin 30 Nov 2026

Briefing membahas komitmen minggu ini untuk empat proyek.

## Keputusan

- Cutover Gudang Senja digeser satu minggu. PIC **Taufik Harahap**.
- Uji beban portal pendaftaran mitra dijalankan sebelum sprint review Rabu; hasilnya menjadi bahan keputusan rilis.

## Tindak lanjut

1. Jadwalkan jendela migrasi akhir pekan ([SNJ-310](/actions?id=a16)).
2. Ulas desain alur verifikasi dokumen mitra ([ATL-124](/actions?id=a03)).

Dokumen sumber: [MoM Briefing Senin](/dokumen?id=d01).
`

const isiN02Terindeks = `---
judul: MoM Weekly Holding 27 Nov 2026
tanggal: 2026-11-27
keputusan: Dua penawaran vendor pemindai barcode dibandingkan sebelum vendor dipilih.
alasan: Selisih harga antar vendor besar dan masa garansi berbeda.
pic: laksmi
sumber: d02, a14, a01
---
# Weekly Holding 27 Nov 2026

Pekan 23 sampai 27 Nov: 8 dari 11 hasil awal terpenuhi per Jumat.

## Keputusan

- Bandingkan dua penawaran vendor pemindai barcode gudang ([SNJ-305](/actions?id=a14)).
- Skema bagi hasil 70/30 menunggu persetujuan Ari ([ATL-118](/actions?id=a01)).

## Catatan

Vendor dipilih pada Weekly Holding berikutnya, 4 Des 2026.
`

const isiN02DiDisk = `---
judul: MoM Weekly Holding 27 Nov 2026
tanggal: 2026-11-27
keputusan: Vendor Pemindai A dipilih bila uji lapangan di gudang lolos pekan depan.
alasan: Penawaran Vendor Pemindai A lebih murah dan garansinya lebih panjang.
pic: laksmi
sumber: d02, a14, a01
---
# Weekly Holding 27 Nov 2026

Pekan 23 sampai 27 Nov: 8 dari 11 hasil awal terpenuhi per Jumat.

## Keputusan

- Pilih Vendor Pemindai A secara bersyarat ([SNJ-305](/actions?id=a14)).
- Skema bagi hasil 70/30 menunggu persetujuan Ari ([ATL-118](/actions?id=a01)).

## Catatan

Vendor ditetapkan setelah uji lapangan selesai.
Hasil uji lapangan dilaporkan di Weekly Holding 4 Des 2026.
`

const isiN03 = `---
judul: MoM Monthly Holding November 2026
tanggal: 2026-11-26
keputusan: Target KPI kuartal pertama ditetapkan per proyek, bukan untuk membandingkan orang.
alasan: Capaian individu mudah salah dibaca tanpa konteks beban kerja.
pic: sekar
sumber: d03, a22
---
# Monthly Holding November 2026

## Keputusan

- Target KPI kuartal pertama disusun per proyek ([BNT-409](/actions?id=a22)).
- Data per orang hanya dipakai untuk pembinaan, tidak untuk peringkat.

## Catatan

Dasbor Analitik Bentala baru memiliki satu baseline komitmen tiap pekan, jadi persentasenya belum dibandingkan dengan proyek lain.
`

const isiN04 = `---
judul: MoM Retrospective 27 Nov 2026
tanggal: 2026-11-27
keputusan: Angka laporan 27 Nov dikoreksi lewat revisi 2 setelah hasil awal Gudang Senja terkonfirmasi selesai.
alasan: Konfirmasi datang setelah laporan difinalisasi, jadi koreksi dicatat sebagai revisi dan snapshot lama tidak ditimpa.
pic: sekar
sumber: d04, a14, lap-2026-11-27
---
# Retrospective 27 Nov 2026

## Keputusan

- Revisi 2 laporan: 9 dari 11 hasil awal terpenuhi ([laporan](/laporan?id=lap-2026-11-27)).
- Progres Gudang Senja menjadi 1 dari 1 (SNJ-303, tindak lanjutnya di [SNJ-305](/actions?id=a14)).

> Koreksi setelah finalisasi selalu membuat revisi baru.
`

const isiN05 = `---
judul: Keputusan format laporan Holding
tanggal: 2026-11-20
keputusan: Detail coaching dan dokumen HR hanya masuk laporan Holding lewat pilihan eksplisit.
alasan: Materi Holding cukup memuat progres, blocker, dan keputusan; catatan per orang bersifat pembinaan.
pic: sekar
sumber: lap-2026-11-20, a23
---
# Format laporan Holding

Ekspor internal yang rinci dipisahkan dari materi Holding.

- Detail coaching tidak ikut kecuali dipilih.
- Dokumen HR tidak ikut kecuali dipilih.

Catatan penulisan: tag HTML seperti <b>cetak tebal</b> atau \`<script>\` hanya tampil sebagai teks.
`

const isiN06 = `---
judul: Keputusan akses dokumen HR
tanggal: 2026-11-18
keputusan: Kontrak karyawan hanya dibuka dari Dokumen dan tidak ikut paket ekspor Holding.
alasan: Kontrak memuat data pribadi dan tidak diperlukan untuk laporan mingguan.
pic: sekar
sumber: d05
---
# Akses dokumen HR

Kontrak karyawan diarsipkan sebagai kategori **Kontrak karyawan** ([kontrak](/dokumen?id=d05)).

1. Dibuka hanya dari Document Center.
2. Tidak disertakan dalam ekspor tanpa pilihan eksplisit.
`

const isiN07 = `---
judul: Keputusan jadwal sprint review Atlas
tanggal: 2026-12-01
keputusan: Sprint review Portal Mitra Atlas tetap Rabu 2 Des 2026 pukul 14.00 WIB.
alasan: Uji beban portal selesai sebelum rapat.
pic: bagas
sumber: m1, a02
---
# Jadwal sprint review Atlas

Sprint review tidak digeser. Hasil uji beban dibawa sebagai bahan rapat ([ATL-121](/actions?id=a02)).
`

const isiN08 = `---
judul: Draf kebijakan retensi dokumen
tanggal: 2026-12-02
pic: sekar
---
# Draf kebijakan retensi dokumen

Keputusan belum ditulis; bagian ini masih bahan diskusi.
`

export const catatanTerindeks: readonly CatatanTerindeks[] = [
  {
    id: "n01",
    path: "knowledge/mom/2026-11-30-briefing-senin.md",
    isi: isiN01,
    sha256: "c5fad8173fa86ad041bbec28a549f8a6256d8b0f4759ed7bb7501aae543393c3",
  },
  {
    id: "n02",
    path: "knowledge/mom/2026-11-27-weekly-holding.md",
    isi: isiN02Terindeks,
    sha256: "5d3f8b2b084d5d7d4b4fa853524ab6918d27bfa3ef4f436d7f305ed210aeb340",
  },
  {
    id: "n03",
    path: "knowledge/mom/2026-11-26-monthly-holding.md",
    isi: isiN03,
    sha256: "8e3cc5bc74e88ee88364f515422d96e10008e09a5c40073a16731be98269c14f",
  },
  {
    id: "n04",
    path: "knowledge/mom/2026-11-27-retrospective.md",
    isi: isiN04,
    sha256: "f8215c5812f5075b7cb7a6dcc6e24a112dc6eb9eb7392cfb05514575e93e2c3c",
  },
  {
    id: "n05",
    path: "knowledge/keputusan/2026-11-20-format-laporan-holding.md",
    isi: isiN05,
    sha256: "d84a5d18c970a7d9e46ca73177d2b1e82cfdd67d30dab9ab20f18aa4afaf02fb",
  },
  {
    id: "n06",
    path: "knowledge/keputusan/2026-11-18-akses-dokumen-hr.md",
    isi: isiN06,
    sha256: "3a7dffcea006ff33c8e6927e049671274315fc988f761c23c42f9797e1b0644c",
  },
]

export const berkasVaultDiDisk: readonly BerkasVault[] = [
  { path: "knowledge/mom/2026-11-30-briefing-senin.md", isi: isiN01 },
  { path: "knowledge/mom/2026-11-27-weekly-holding.md", isi: isiN02DiDisk },
  { path: "knowledge/mom/2026-11-26-monthly-holding.md", isi: isiN03 },
  { path: "knowledge/mom/2026-11-27-retrospective.md", isi: isiN04 },
  {
    path: "knowledge/keputusan/2026-11-20-format-laporan-holding.md",
    isi: isiN05,
  },
  {
    path: "knowledge/keputusan/2026-12-01-jadwal-sprint-review-atlas.md",
    isi: isiN07,
  },
  {
    path: "knowledge/keputusan/2026-12-02-draf-retensi-dokumen.md",
    isi: isiN08,
  },
]
