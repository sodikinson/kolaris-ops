import { mkdirSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { createHash } from "node:crypto"
import { crc32 } from "node:zlib"
import { fileURLToPath } from "node:url"
import * as XLSX from "xlsx"

const keluaran = fileURLToPath(new URL("../public/contoh/", import.meta.url))
mkdirSync(keluaran, { recursive: true })

const tulis = (nama, isi) => {
  mkdirSync(dirname(keluaran + nama), { recursive: true })
  writeFileSync(keluaran + nama, isi)
  console.log(nama, isi.length, "byte")
}

const proyek = [
  ["Portal Mitra Atlas", "ATL"],
  ["Aplikasi Kasir Lentera", "LNT"],
  ["Migrasi Gudang Senja", "SNJ"],
  ["Dasbor Analitik Bentala", "BNT"],
]
const orang = [
  "Sekar Wulandari",
  "Bagas Pramudya",
  "Nirmala Kusumo",
  "Taufik Harahap",
  "Laksmi Anindita",
]

const hindari = (teks) => teks.replace(/[\\()]/g, (c) => `\\${c}`)
const latin1 = (teks) => Buffer.from(teks, "latin1")

const teks = (x, y, ukuran, isi, tebal = false) =>
  `BT /${tebal ? "F2" : "F1"} ${ukuran} Tf ${x} ${y} Td (${hindari(isi)}) Tj ET\n`
const garis = (x1, y1, x2, y2) => `${x1} ${y1} m ${x2} ${y2} l S\n`
const kotak = (x, y, l, t, abu) => `${abu} g ${x} ${y} ${l} ${t} re f 0 g\n`

function bungkus(isi, maks) {
  const baris = []
  let sekarang = ""
  for (const kata of isi.split(" ")) {
    if ((sekarang + " " + kata).trim().length > maks) {
      baris.push(sekarang)
      sekarang = kata
    } else sekarang = (sekarang + " " + kata).trim()
  }
  if (sekarang) baris.push(sekarang)
  return baris
}

const PAD_SANDI = Buffer.from("28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A", "hex")
const md5 = (...bagian) => createHash("md5").update(Buffer.concat(bagian)).digest()

function rc4(kunci, data) {
  const s = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + s[i] + kunci[i % kunci.length]) & 255
    ;[s[i], s[j]] = [s[j], s[i]]
  }
  const hasil = Buffer.alloc(data.length)
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255
    j = (j + s[i]) & 255
    ;[s[i], s[j]] = [s[j], s[i]]
    hasil[n] = data[n] ^ s[(s[i] + s[j]) & 255]
  }
  return hasil
}

function siapkanSandi(sandi, idHex) {
  const isi = Buffer.concat([Buffer.from(sandi, "latin1"), PAD_SANDI]).subarray(0, 32)
  const pemilik = rc4(md5(isi).subarray(0, 5), isi)
  const izin = Buffer.alloc(4)
  izin.writeInt32LE(-4)
  const kunci = md5(isi, pemilik, izin, Buffer.from(idHex, "hex")).subarray(0, 5)
  return { kunci, pemilik, pengguna: rc4(kunci, PAD_SANDI) }
}

const kunciObjek = (kunci, nomor) =>
  md5(kunci, Buffer.from([nomor & 255, (nomor >> 8) & 255, (nomor >> 16) & 255, 0, 0])).subarray(0, 10)

function susunPdf({ judul, halaman, lebar = 595, tinggi = 842, sandi }) {
  const idHex = "6b6f6c617269732d6f7073002d636f6e"
  const enkripsi = sandi ? siapkanSandi(sandi, idHex) : null
  const objek = []
  const tambah = (isi) => {
    objek.push(isi)
    return objek.length
  }
  tambah("<< /Type /Catalog /Pages 2 0 R /Lang (id-ID) >>")
  tambah("")
  tambah("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>")
  tambah("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>")
  tambah(`<< /Title (${hindari(judul)}) /Producer (kolaris-ops contoh) >>`)
  const daftarHalaman = []
  for (const isi of halaman) {
    const nomorHalaman = objek.length + 1
    daftarHalaman.push(nomorHalaman)
    tambah(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${lebar} ${tinggi}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${nomorHalaman + 1} 0 R >>`,
    )
    const nomorIsi = objek.length + 1
    const data = enkripsi
      ? rc4(kunciObjek(enkripsi.kunci, nomorIsi), latin1(isi)).toString("latin1")
      : isi
    tambah(`<< /Length ${data.length} >>\nstream\n${data}endstream`)
  }
  if (enkripsi) {
    tambah(
      `<< /Filter /Standard /V 1 /R 2 /P -4 /O <${enkripsi.pemilik.toString("hex")}> /U <${enkripsi.pengguna.toString("hex")}> >>`,
    )
  }
  objek[1] = `<< /Type /Pages /Kids [${daftarHalaman.map((n) => `${n} 0 R`).join(" ")}] /Count ${daftarHalaman.length} >>`

  const bagian = [latin1("%PDF-1.4\n")]
  const offset = []
  let posisi = bagian[0].length
  objek.forEach((isi, i) => {
    offset.push(posisi)
    const b = latin1(`${i + 1} 0 obj\n${isi}\nendobj\n`)
    bagian.push(b)
    posisi += b.length
  })
  const xref = [
    `xref\n0 ${objek.length + 1}\n0000000000 65535 f \n`,
    ...offset.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`),
    `trailer\n<< /Size ${objek.length + 1} /Root 1 0 R /Info 5 0 R${enkripsi ? ` /Encrypt ${objek.length} 0 R /ID [<${idHex}> <${idHex}>]` : ""} >>\nstartxref\n${posisi}\n%%EOF\n`,
  ].join("")
  bagian.push(latin1(xref))
  return Buffer.concat(bagian)
}

function halamanNotulen(nomor, total, judulBagian, badan, kaki = "Notulen Briefing Senin, 30 November 2026") {
  let s = ""
  s += teks(56, 790, 9, "Dokumen contoh sintetis, bukan data nyata")
  s += garis(56, 780, 539, 780)
  s += teks(56, 748, 20, judulBagian, true)
  let y = 716
  for (const item of badan) {
    if (item.tipe === "judul") {
      y -= 8
      s += teks(56, y, 13, item.isi, true)
      y -= 22
    } else if (item.tipe === "baris") {
      s += teks(56, y, 11, item.isi)
      y -= 18
    } else {
      for (const baris of bungkus(item.isi, 82)) {
        s += teks(56, y, 11, baris)
        y -= 16
      }
      y -= 8
    }
  }
  s += garis(56, 56, 539, 56)
  s += teks(56, 40, 9, kaki)
  s += teks(470, 40, 9, `Halaman ${nomor} dari ${total}`)
  return s
}

const buatNotulenBriefing = (tambahan = []) => susunPdf({
  judul: "Notulen Briefing Senin 30 November 2026",
  halaman: [
    halamanNotulen(1, 4, "Notulen Briefing Senin", [
      { tipe: "baris", isi: "Tanggal: Senin, 30 November 2026, 09.00 WIB" },
      { tipe: "baris", isi: "Pimpin rapat: Ari" },
      { tipe: "baris", isi: `Peserta: ${orang.join(", ")}` },
      { tipe: "judul", isi: "Agenda" },
      { tipe: "baris", isi: "1. Status komitmen minggu ini per proyek" },
      { tipe: "baris", isi: "2. Blocker yang membutuhkan keputusan" },
      { tipe: "baris", isi: "3. Persiapan weekly Holding hari Jumat" },
      { tipe: "judul", isi: "Ringkasan" },
      {
        tipe: "paragraf",
        isi: "Briefing membahas komitmen minggu ini untuk empat proyek. Portal Mitra Atlas berada di jalur, sedangkan Migrasi Gudang Senja masih menunggu keputusan mengenai jadwal cutover. Dasbor Analitik Bentala belum memiliki komitmen minggu ini karena menunggu persetujuan lingkup.",
      },
    ]),
    halamanNotulen(2, 4, "Keputusan", [
      {
        tipe: "paragraf",
        isi: "Setiap keputusan dicatat bersama alasan, PIC, dan sumbernya agar dapat dirujuk kembali pada laporan mingguan.",
      },
      { tipe: "judul", isi: "Keputusan 1: skema bagi hasil mitra tahap satu" },
      {
        tipe: "paragraf",
        isi: "Skema bagi hasil 70/30 disetujui untuk mitra tahap satu. Alasan: skema ini paling sederhana dihitung pada portal dan tidak menambah pekerjaan rekonsiliasi. PIC: Sekar Wulandari. Tenggat: Jumat, 4 Desember 2026.",
      },
      { tipe: "judul", isi: "Keputusan 2: jadwal cutover gudang" },
      {
        tipe: "paragraf",
        isi: "Cutover Migrasi Gudang Senja digeser satu minggu agar uji data selesai lebih dulu. Alasan: dua tabel stok belum cocok dengan sistem lama. PIC: Taufik Harahap.",
      },
      { tipe: "judul", isi: "Keputusan 3: uji beban portal" },
      {
        tipe: "paragraf",
        isi: "Uji beban portal pendaftaran mitra dijalankan sebelum sprint review hari Rabu. Hasilnya menjadi bahan keputusan rilis. PIC: Laksmi Anindita.",
      },
    ]),
    halamanNotulen(3, 4, "Action lanjutan", [
      { tipe: "baris", isi: "Kunci      PIC                 Tenggat        Status" },
      { tipe: "baris", isi: "ATL-118    Sekar Wulandari     4 Des 2026     Menunggu" },
      { tipe: "baris", isi: "ATL-121    Laksmi Anindita     2 Des 2026     Berjalan" },
      { tipe: "baris", isi: "SNJ-044    Taufik Harahap      9 Des 2026     Blocked" },
      { tipe: "baris", isi: "LNT-072    Nirmala Kusumo      4 Des 2026     Berjalan" },
      { tipe: "judul", isi: "Catatan tindak lanjut" },
      {
        tipe: "paragraf",
        isi: "Action yang menunggu keputusan Ari ditandai pada Action Tracker. Follow-up dilakukan hari Rabu pagi sebelum sprint review. Action yang Blocked dibahas ulang pada weekly Holding.",
      },
    ]),
    halamanNotulen(4, 4, "Risiko dan catatan", [
      { tipe: "judul", isi: "Risiko" },
      {
        tipe: "paragraf",
        isi: "Risiko utama minggu ini adalah keterlambatan data stok pada Migrasi Gudang Senja. Jika tabel stok belum cocok sampai Jumat, cutover bergeser lagi dan komitmen kuartal ikut berubah.",
      },
      { tipe: "judul", isi: "Catatan" },
      {
        tipe: "paragraf",
        isi: "Rapat berikutnya: sprint review Portal Mitra Atlas, Rabu, 2 Desember 2026, 14.00 WIB. Dokumen ini adalah contoh dengan isi sintetis untuk menguji penampil dokumen.",
      },
      ...tambahan,
    ]),
  ],
})
tulis("notulen-briefing-senin.pdf", buatNotulenBriefing())
tulis(
  "revisi/mom-briefing-senin-2026-11-30.pdf",
  buatNotulenBriefing([
    { tipe: "judul", isi: "Revisi notulen" },
    {
      tipe: "paragraf",
      isi: "Revisi ini memakai nama file yang sama dengan arsip tetapi isinya berbeda: tenggat uji beban portal dimajukan ke Selasa sore dan PIC tetap Laksmi Anindita.",
    },
  ]),
)

const notulenSingkat = ({ judulPdf, kaki, halaman }) =>
  susunPdf({
    judul: judulPdf,
    halaman: halaman.map(([judulBagian, badan], i) =>
      halamanNotulen(i + 1, halaman.length, judulBagian, badan, kaki),
    ),
  })

tulis(
  "mom-weekly-holding-2026-11-27.pdf",
  notulenSingkat({
    judulPdf: "Notulen Weekly Holding 27 November 2026",
    kaki: "Notulen Weekly Holding, 27 November 2026",
    halaman: [
      [
        "Notulen Weekly Holding",
        [
          { tipe: "baris", isi: "Tanggal: Jumat, 27 November 2026, 14.00 WIB" },
          { tipe: "baris", isi: "Pimpin rapat: Ari" },
          { tipe: "baris", isi: "Peserta: Ari, Sekar Wulandari, Laksmi Anindita, perwakilan Holding" },
          { tipe: "judul", isi: "Ringkasan" },
          {
            tipe: "paragraf",
            isi: "Pekan 23 sampai 27 November: 8 dari 11 hasil awal terpenuhi per Jumat. Rilis versi 1.4 Portal Mitra Atlas dan fitur diskon bertingkat Aplikasi Kasir Lentera selesai sesuai jadwal. Migrasi Gudang Senja tertinggal karena perbandingan vendor pemindai barcode belum terkonfirmasi selesai.",
          },
        ],
      ],
      [
        "Keputusan dan action",
        [
          { tipe: "judul", isi: "Keputusan 1: vendor pemindai barcode gudang" },
          {
            tipe: "paragraf",
            isi: "Holding meminta dua penawaran vendor pemindai dibandingkan sebelum memilih. Alasan: selisih harga antar vendor besar dan garansi berbeda. PIC: Laksmi Anindita.",
          },
          { tipe: "judul", isi: "Keputusan 2: skema bagi hasil mitra tahap satu" },
          {
            tipe: "paragraf",
            isi: "Skema bagi hasil 70/30 menunggu persetujuan Ari pada ATL-118 sebelum kontrak API pembayaran difinalisasi. PIC: Sekar Wulandari.",
          },
          { tipe: "judul", isi: "Action lanjutan" },
          { tipe: "baris", isi: "SNJ-305    Laksmi Anindita     4 Des 2026     Menunggu" },
          { tipe: "baris", isi: "ATL-118    Sekar Wulandari     4 Des 2026     Menunggu" },
        ],
      ],
    ],
  }),
)

tulis(
  "mom-monthly-holding-2026-11.pdf",
  notulenSingkat({
    judulPdf: "Notulen Monthly Holding November 2026",
    kaki: "Notulen Monthly Holding, November 2026",
    halaman: [
      [
        "Notulen Monthly Holding",
        [
          { tipe: "baris", isi: "Tanggal: Kamis, 26 November 2026, 15.00 WIB" },
          { tipe: "baris", isi: "Pimpin rapat: Ari" },
          { tipe: "baris", isi: "Peserta: Ari, Sekar Wulandari, perwakilan Holding" },
          { tipe: "judul", isi: "Ringkasan" },
          {
            tipe: "paragraf",
            isi: "Rapat bulanan meninjau capaian komitmen November untuk empat proyek dan menyiapkan target kuartal pertama. Dasbor Analitik Bentala baru memiliki satu baseline komitmen tiap pekan, jadi persentasenya belum dibandingkan dengan proyek lain.",
          },
        ],
      ],
      [
        "Keputusan",
        [
          { tipe: "judul", isi: "Keputusan: target KPI kuartal pertama" },
          {
            tipe: "paragraf",
            isi: "Target KPI kuartal pertama ditetapkan per proyek dan tidak dipakai untuk membandingkan orang. Alasan: capaian individu mudah salah dibaca tanpa konteks beban kerja. PIC: Sekar Wulandari.",
          },
          { tipe: "judul", isi: "Action lanjutan" },
          { tipe: "baris", isi: "BNT-409    Sekar Wulandari     11 Des 2026    Berjalan" },
        ],
      ],
    ],
  }),
)

const halamanRetro = (tambahan) => [
  [
    "Notulen Retrospective",
    [
      { tipe: "baris", isi: "Tanggal: Jumat, 27 November 2026, 10.00 WIB" },
      { tipe: "baris", isi: "Pimpin rapat: Ari" },
      { tipe: "baris", isi: `Peserta: ${orang.join(", ")}` },
      { tipe: "judul", isi: "Ringkasan" },
      {
        tipe: "paragraf",
        isi: "Retrospective membahas hasil pekan 23 sampai 27 November. Perbandingan vendor pemindai barcode di Migrasi Gudang Senja ternyata selesai Jumat pagi dan baru terkonfirmasi setelah sesi ini.",
      },
    ],
  ],
  [
    "Keputusan dan tindak lanjut",
    [
      { tipe: "judul", isi: "Keputusan: koreksi angka laporan" },
      {
        tipe: "paragraf",
        isi: "Angka laporan 27 November dikoreksi lewat revisi 2: 9 dari 11 hasil awal terpenuhi, dan progres Gudang Senja menjadi 1 dari 1. Alasan: konfirmasi perbandingan vendor datang setelah laporan difinalisasi. PIC: Sekar Wulandari.",
      },
      ...tambahan,
    ],
  ],
]

tulis(
  "mom-retrospective-2026-11-27.pdf",
  notulenSingkat({
    judulPdf: "Notulen Retrospective 27 November 2026",
    kaki: "Notulen Retrospective, 27 November 2026",
    halaman: halamanRetro([]),
  }),
)
tulis(
  "mom-retrospective-2026-11-27-revisi.pdf",
  notulenSingkat({
    judulPdf: "Notulen Retrospective 27 November 2026, revisi",
    kaki: "Notulen Retrospective, 27 November 2026 (revisi)",
    halaman: halamanRetro([
      { tipe: "judul", isi: "Catatan revisi" },
      {
        tipe: "paragraf",
        isi: "Revisi menambahkan catatan bahwa Dasbor Analitik Bentala belum memiliki komitmen awal untuk pekan 30 November dan baru ditetapkan setelah lingkup disetujui.",
      },
    ]),
  }),
)

const slide = (nomor, total, judul, butir) => {
  let s = kotak(0, 0, 960, 540, "0.97")
  s += kotak(0, 0, 18, 540, "0.35")
  s += teks(64, 440, 34, judul, true)
  let y = 370
  for (const b of butir) {
    s += teks(80, y, 20, b)
    y -= 44
  }
  s += teks(64, 28, 11, `Pratinjau hasil konversi, slide ${nomor} dari ${total}`)
  return s
}
const butirSlide = [
  [
    "Weekly Holding, 27 November 2026",
    "Disusun dari data sintetis untuk menguji penampil dokumen",
  ],
  [
    "Empat proyek aktif, tiga berada di jalur",
    "Komitmen minggu lalu: 14 dari 24 selesai",
    "Satu action Blocked membutuhkan keputusan",
  ],
  [
    "Portal Mitra Atlas: 7 dari 10 komitmen selesai",
    "Aplikasi Kasir Lentera: 4 dari 6 komitmen selesai",
    "Migrasi Gudang Senja: 3 dari 8, cutover bergeser",
  ],
  [
    "Setujui skema bagi hasil 70/30 untuk mitra tahap satu",
    "Putuskan jadwal cutover Migrasi Gudang Senja",
  ],
]
const judulSlide = [
  "Laporan Mingguan",
  "Ringkasan eksekutif",
  "Progres per proyek",
  "Keputusan yang diminta",
]
tulis(
  "presentasi-weekly-holding-pratinjau.pdf",
  susunPdf({
    judul: "Pratinjau Weekly Holding 27 November 2026",
    lebar: 960,
    tinggi: 540,
    halaman: judulSlide.map((j, i) => slide(i + 1, 4, j, butirSlide[i])),
  }),
)

const halamanPindai = () => {
  let s = kotak(48, 740, 220, 18, "0.6")
  for (let i = 0; i < 28; i++) {
    const panjang = 360 + ((i * 37) % 140)
    s += kotak(48, 700 - i * 22, panjang, 8, "0.75")
  }
  s += kotak(48, 60, 120, 40, "0.85")
  return s
}
tulis(
  "dokumen-pindai.pdf",
  susunPdf({
    judul: "Dokumen pindai contoh",
    halaman: [halamanPindai(), halamanPindai()],
  }),
)

tulis(
  "kontrak-berpassword.pdf",
  susunPdf({
    judul: "Kontrak contoh berpassword",
    sandi: "rahasia-contoh",
    halaman: [teks(56, 780, 14, "Isi dokumen ini terlindungi password", true)],
  }),
)

tulis("laporan-rusak.pdf", Buffer.from("%PDF-1.4\nisi file ini bukan dokumen PDF yang valid\n", "latin1"))

tulis(
  "catatan-rapat.txt",
  Buffer.from("Catatan rapat contoh sintetis.\nBukan data nyata.\n", "utf8"),
)

const kolomRupiah = "#,##0"
const serialTanggal = (teksTanggal) => Date.parse(`${teksTanggal}T00:00:00Z`) / 86400000 + 25569
const lembarAnggaran = XLSX.utils.aoa_to_sheet(
  [
    ["Proyek", "Kode", "Mulai", "Anggaran (Rp)", "Realisasi (Rp)", "Sisa (Rp)"],
    [proyek[0][0], proyek[0][1], serialTanggal("2026-08-03"), 480000000, 312500000],
    [proyek[1][0], proyek[1][1], serialTanggal("2026-09-14"), 260000000, 148750000],
    [proyek[2][0], proyek[2][1], serialTanggal("2026-10-05"), 395000000, 120000000],
    [proyek[3][0], proyek[3][1], serialTanggal("2026-11-02"), 150000000, 0],
    ["Total"],
  ],
)
for (let baris = 2; baris <= 5; baris++) {
  const anggaran = lembarAnggaran[`D${baris}`].v
  const realisasi = lembarAnggaran[`E${baris}`].v
  lembarAnggaran[`F${baris}`] = { t: "n", f: `D${baris}-E${baris}`, v: anggaran - realisasi }
  lembarAnggaran[`C${baris}`].z = "yyyy-mm-dd"
  for (const kolom of ["D", "E", "F"]) lembarAnggaran[`${kolom}${baris}`].z = kolomRupiah
}
lembarAnggaran.D6 = { t: "n", f: "SUM(D2:D5)", v: 1285000000, z: kolomRupiah }
lembarAnggaran.E6 = { t: "n", f: "SUM(E2:E5)", v: 581250000, z: kolomRupiah }
lembarAnggaran.F6 = { t: "z", f: "SUM(F2:F5)", z: kolomRupiah }
lembarAnggaran["!ref"] = "A1:F6"
lembarAnggaran["!cols"] = [{ wch: 28 }, { wch: 8 }, { wch: 12 }, { wch: 16 }, { wch: 16 }, { wch: 16 }]

const lembarRilis = XLSX.utils.aoa_to_sheet(
  [
    ["Tonggak", "Proyek", "Tanggal target", "Disetujui", "Catatan"],
    ["Rilis beta portal mitra", "ATL", serialTanggal("2026-12-11"), true, "Menunggu hasil uji beban"],
    ["Pelatihan kasir toko pilot", "LNT", serialTanggal("2026-12-09"), true, "Dua toko pilot"],
    ["Cutover gudang tahap 1", "SNJ", serialTanggal("2026-12-16"), false, "Digeser satu minggu dari rencana awal"],
    ["Lingkup dasbor disetujui", "BNT", serialTanggal("2026-12-04"), false, "<b>cetak tebal</b> dan =1+1 tampil apa adanya sebagai teks"],
  ],
)
for (let baris = 2; baris <= 5; baris++) lembarRilis[`C${baris}`].z = "yyyy-mm-dd"
lembarRilis["!cols"] = [{ wch: 28 }, { wch: 8 }, { wch: 14 }, { wch: 10 }, { wch: 60 }]

const buku = XLSX.utils.book_new()
buku.Props = { Title: "Anggaran dan jadwal proyek contoh", CreatedDate: new Date("2026-12-02T02:32:00Z") }
XLSX.utils.book_append_sheet(buku, lembarAnggaran, "Anggaran Proyek")
XLSX.utils.book_append_sheet(buku, lembarRilis, "Jadwal Rilis")
tulis("anggaran-proyek.xlsx", XLSX.write(buku, { type: "buffer", bookType: "xlsx" }))

const judulAction = [
  "Finalisasi kontrak API",
  "Uji beban portal",
  "Review desain kasir",
  "Rekonsiliasi tabel stok",
  "Siapkan materi Holding",
  "Perbarui dokumentasi integrasi",
]
const status = ["Terbuka", "Berjalan", "Menunggu", "Blocked", "Selesai"]
const barisCsv = ["Kunci,Judul,Proyek,PIC,Tenggat,Status"]
for (let i = 0; i < 520; i++) {
  const [namaProyek, kode] = proyek[i % proyek.length]
  const hari = 1 + (i % 28)
  const tenggat = `2026-12-${String(hari).padStart(2, "0")}`
  const judul = `${judulAction[i % judulAction.length]}, tahap ${1 + (i % 3)}`
  barisCsv.push(
    [`${kode}-${100 + i}`, `"${judul}"`, `"${namaProyek}"`, orang[i % orang.length], tenggat, status[(i * 7) % status.length]].join(","),
  )
}
tulis("daftar-action.csv", Buffer.from(barisCsv.join("\n") + "\n", "utf8"))

function zipTanpaKompresi(entri) {
  const lokal = []
  const pusat = []
  let posisi = 0
  const tanggalDos = ((2026 - 1980) << 9) | (12 << 5) | 2
  for (const [nama, isi] of entri) {
    const namaBuf = Buffer.from(nama, "utf8")
    const data = Buffer.from(isi, "utf8")
    const crc = crc32(data)
    const kepala = Buffer.alloc(30)
    kepala.writeUInt32LE(0x04034b50, 0)
    kepala.writeUInt16LE(20, 4)
    kepala.writeUInt16LE(0x0800, 6)
    kepala.writeUInt16LE(0, 8)
    kepala.writeUInt16LE(0, 10)
    kepala.writeUInt16LE(tanggalDos, 12)
    kepala.writeUInt32LE(crc, 14)
    kepala.writeUInt32LE(data.length, 18)
    kepala.writeUInt32LE(data.length, 22)
    kepala.writeUInt16LE(namaBuf.length, 26)
    kepala.writeUInt16LE(0, 28)
    lokal.push(kepala, namaBuf, data)

    const dir = Buffer.alloc(46)
    dir.writeUInt32LE(0x02014b50, 0)
    dir.writeUInt16LE(20, 4)
    dir.writeUInt16LE(20, 6)
    dir.writeUInt16LE(0x0800, 8)
    dir.writeUInt16LE(0, 10)
    dir.writeUInt16LE(0, 12)
    dir.writeUInt16LE(tanggalDos, 14)
    dir.writeUInt32LE(crc, 16)
    dir.writeUInt32LE(data.length, 20)
    dir.writeUInt32LE(data.length, 24)
    dir.writeUInt16LE(namaBuf.length, 28)
    dir.writeUInt32LE(posisi, 42)
    pusat.push(dir, namaBuf)
    posisi += kepala.length + namaBuf.length + data.length
  }
  const ukuranPusat = pusat.reduce((n, b) => n + b.length, 0)
  const akhir = Buffer.alloc(22)
  akhir.writeUInt32LE(0x06054b50, 0)
  akhir.writeUInt16LE(entri.length, 8)
  akhir.writeUInt16LE(entri.length, 10)
  akhir.writeUInt32LE(ukuranPusat, 12)
  akhir.writeUInt32LE(posisi, 16)
  return Buffer.concat([...lokal, ...pusat, akhir])
}

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const NS_A = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"'
const NS_R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
const NS_P = 'xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"'
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
const rels = (daftar) =>
  `${XML}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${daftar
    .map(([id, jenis, sasaran]) => `<Relationship Id="${id}" Type="${REL}/${jenis}" Target="${sasaran}"/>`)
    .join("")}</Relationships>`
const grupKosong =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>'
const kotakTeks = (id, nama, x, y, cx, cy, ukuran, tebal, isi) =>
  `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${nama}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${isi
    .map(
      (baris) =>
        `<a:p><a:r><a:rPr lang="id-ID" sz="${ukuran}" b="${tebal ? 1 : 0}" dirty="0"/><a:t>${baris}</a:t></a:r></a:p>`,
    )
    .join("")}</p:txBody></p:sp>`
const slidePptx = (judul, butir) =>
  `${XML}<p:sld ${NS_A} ${NS_R} ${NS_P}><p:cSld><p:spTree>${grupKosong}${kotakTeks(2, "Judul", 457200, 342900, 8229600, 800100, 3200, true, [judul])}${kotakTeks(3, "Isi", 457200, 1485900, 8229600, 2971800, 2000, false, butir)}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`
const isianTema = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>'.repeat(3)
const warnaTema = (nama, hex) => `<a:${nama}><a:srgbClr val="${hex}"/></a:${nama}>`
const tema = `${XML}<a:theme ${NS_A} name="Contoh"><a:themeElements><a:clrScheme name="Contoh"><a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>${warnaTema("dk2", "1F2937")}${warnaTema("lt2", "EEF0F3")}${warnaTema("accent1", "0B7A55")}${warnaTema("accent2", "1257A6")}${warnaTema("accent3", "8A4B00")}${warnaTema("accent4", "B42318")}${warnaTema("accent5", "3F4856")}${warnaTema("accent6", "12B076")}${warnaTema("hlink", "1257A6")}${warnaTema("folHlink", "3F4856")}</a:clrScheme><a:fontScheme name="Contoh"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme><a:fmtScheme name="Contoh"><a:fillStyleLst>${isianTema}</a:fillStyleLst><a:lnStyleLst>${'<a:ln w="6350"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'.repeat(3)}</a:lnStyleLst><a:effectStyleLst>${"<a:effectStyle><a:effectLst/></a:effectStyle>".repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${isianTema}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`
const pemetaanWarna =
  '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>'
const entriPptxDari = (judulSlide, butirSlide) => {
const jumlahSlide = judulSlide.length
return [
  [
    "[Content_Types].xml",
    `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/><Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/><Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>${judulSlide
      .map(
        (_, i) =>
          `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
      )
      .join("")}<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/></Types>`,
  ],
  ["_rels/.rels", rels([["rId1", "officeDocument", "ppt/presentation.xml"]])],
  [
    "ppt/presentation.xml",
    `${XML}<p:presentation ${NS_A} ${NS_R} ${NS_P}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${judulSlide
      .map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`)
      .join("")}</p:sldIdLst><p:sldSz cx="9144000" cy="5143500"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
  ],
  [
    "ppt/_rels/presentation.xml.rels",
    rels([
      ["rId1", "slideMaster", "slideMasters/slideMaster1.xml"],
      ...judulSlide.map((_, i) => [`rId${i + 2}`, "slide", `slides/slide${i + 1}.xml`]),
      [`rId${jumlahSlide + 2}`, "theme", "theme/theme1.xml"],
    ]),
  ],
  [
    "ppt/slideMasters/slideMaster1.xml",
    `${XML}<p:sldMaster ${NS_A} ${NS_R} ${NS_P}><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>${grupKosong}</p:spTree></p:cSld>${pemetaanWarna}<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
  ],
  [
    "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    rels([
      ["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"],
      ["rId2", "theme", "../theme/theme1.xml"],
    ]),
  ],
  [
    "ppt/slideLayouts/slideLayout1.xml",
    `${XML}<p:sldLayout ${NS_A} ${NS_R} ${NS_P} type="blank" preserve="1"><p:cSld name="Kosong"><p:spTree>${grupKosong}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
  ],
  [
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    rels([["rId1", "slideMaster", "../slideMasters/slideMaster1.xml"]]),
  ],
  ...judulSlide.flatMap((judul, i) => [
    [`ppt/slides/slide${i + 1}.xml`, slidePptx(judul, butirSlide[i])],
    [
      `ppt/slides/_rels/slide${i + 1}.xml.rels`,
      rels([["rId1", "slideLayout", "../slideLayouts/slideLayout1.xml"]]),
    ],
  ]),
  ["ppt/theme/theme1.xml", tema],
]
}
tulis("presentasi-weekly-holding.pptx", zipTanpaKompresi(entriPptxDari(judulSlide, butirSlide)))

const deckSingkat = (nama, daftar) =>
  tulis(
    nama,
    zipTanpaKompresi(
      entriPptxDari(
        daftar.map(([judul]) => judul),
        daftar.map(([, butir]) => butir),
      ),
    ),
  )
deckSingkat("presentasi-retrospective.pptx", [
  ["Retrospective Jumat", ["Pekan 23 sampai 27 November 2026", "Disusun dari data sintetis"]],
  ["Yang berjalan baik", ["Rilis versi 1.4 sesuai jadwal", "Diskon bertingkat aktif di gerai percontohan"]],
  ["Yang perlu diperbaiki", ["Konfirmasi pembersihan data datang terlambat", "Baseline Bentala belum direkam"]],
  ["Tindak lanjut", ["Rekam baseline Bentala pada Briefing Senin", "Konfirmasi data pemasok sebelum Jumat"]],
])
deckSingkat("presentasi-monthly-holding.pptx", [
  ["Monthly Holding Oktober 2026", ["Ringkasan capaian bulanan", "Disusun dari data sintetis"]],
  ["Capaian per proyek", ["Portal Mitra Atlas di jalur", "Gudang Senja menunggu keputusan cutover"]],
  ["Risiko", ["Data stok belum cocok dengan sistem lama", "Lingkup Bentala belum disetujui"]],
])
deckSingkat("presentasi-onboarding-mitra.pptx", [
  ["Onboarding mitra tahap satu", ["Rencana onboarding 14 Desember 2026", "Disusun dari data sintetis"]],
  ["Alur pendaftaran", ["Pendaftaran lewat portal mitra", "Verifikasi dokumen oleh tim"]],
  ["Dukungan", ["Dokumentasi integrasi untuk mitra baru", "Kontak dukungan pada jam kerja"]],
])
