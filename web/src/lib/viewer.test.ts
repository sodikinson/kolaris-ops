import assert from "node:assert/strict"
import { test } from "node:test"
import {
  BARIS_PER_LANGKAH,
  barisDitampilkan,
  cariDiHalaman,
  ekstensiDariNamaFile,
  galatBerpassword,
  jenisDariNamaFile,
  keAngkaIndonesia,
  kuotaBerikut,
  labelKolom,
  parseHalaman,
  persenLebarHalaman,
  tentukanTampilan,
  teksSel,
  zoomBerikutnya,
} from "./viewer.ts"

test("jenisDariNamaFile: pdf, spreadsheet, presentasi, lainnya", () => {
  assert.equal(jenisDariNamaFile("notulen.pdf"), "pdf")
  assert.equal(jenisDariNamaFile("anggaran.xls"), "spreadsheet")
  assert.equal(jenisDariNamaFile("anggaran.xlsx"), "spreadsheet")
  assert.equal(jenisDariNamaFile("daftar.csv"), "spreadsheet")
  assert.equal(jenisDariNamaFile("slide.ppt"), "presentasi")
  assert.equal(jenisDariNamaFile("slide.pptx"), "presentasi")
  assert.equal(jenisDariNamaFile("kontrak.docx"), "lainnya")
  assert.equal(jenisDariNamaFile("gambar.png"), "lainnya")
})

test("jenisDariNamaFile: huruf besar, banyak titik, tanpa ekstensi", () => {
  assert.equal(jenisDariNamaFile("LAPORAN.PDF"), "pdf")
  assert.equal(jenisDariNamaFile("laporan.final.v2.XLSX"), "spreadsheet")
  assert.equal(jenisDariNamaFile("pdf"), "lainnya")
  assert.equal(jenisDariNamaFile(".pdf"), "lainnya")
  assert.equal(jenisDariNamaFile("laporan."), "lainnya")
  assert.equal(jenisDariNamaFile(""), "lainnya")
  assert.equal(ekstensiDariNamaFile("a/b.c/laporan.Pptx"), "pptx")
})

test("tentukanTampilan: kegagalan yang diberikan pemanggil selalu menang", () => {
  for (const jenis of ["pdf", "spreadsheet", "presentasi", "lainnya"] as const) {
    assert.deepEqual(
      tentukanTampilan({ jenis, kegagalan: "berpassword", pratinjauPdfSrc: "/x.pdf" }),
      { tampilan: "fallback", alasan: "berpassword" },
    )
  }
  assert.deepEqual(
    tentukanTampilan({ jenis: "presentasi", kegagalan: "libreoffice-belum-terpasang" }),
    { tampilan: "fallback", alasan: "libreoffice-belum-terpasang" },
  )
  assert.deepEqual(
    tentukanTampilan({ jenis: "presentasi", kegagalan: "konversi-gagal" }),
    { tampilan: "fallback", alasan: "konversi-gagal" },
  )
  assert.deepEqual(
    tentukanTampilan({ jenis: "lainnya", kegagalan: "format-belum-didukung" }),
    { tampilan: "fallback", alasan: "format-belum-didukung" },
  )
})

test("tentukanTampilan: presentasi tampil lewat pratinjau PDF, tanpa pratinjau jadi fallback", () => {
  assert.deepEqual(
    tentukanTampilan({ jenis: "presentasi", pratinjauPdfSrc: "/contoh/p.pdf" }),
    { tampilan: "pdf-pratinjau" },
  )
  assert.deepEqual(tentukanTampilan({ jenis: "presentasi" }), {
    tampilan: "fallback",
    alasan: "pratinjau-belum-ada",
  })
  assert.deepEqual(tentukanTampilan({ jenis: "presentasi", pratinjauPdfSrc: "" }), {
    tampilan: "fallback",
    alasan: "pratinjau-belum-ada",
  })
})

test("tentukanTampilan: pdf, spreadsheet, dan format lain", () => {
  assert.deepEqual(tentukanTampilan({ jenis: "pdf" }), { tampilan: "pdf" })
  assert.deepEqual(tentukanTampilan({ jenis: "spreadsheet" }), { tampilan: "spreadsheet" })
  assert.deepEqual(tentukanTampilan({ jenis: "lainnya" }), {
    tampilan: "fallback",
    alasan: "format-belum-didukung",
  })
})

test("galatBerpassword: mengenali galat PDF.js dan SheetJS", () => {
  assert.equal(galatBerpassword({ name: "PasswordException", message: "No password given" }), true)
  assert.equal(galatBerpassword(new Error("File is password-protected: CFB")), true)
  assert.equal(galatBerpassword(new Error("Unsupported encrypted workbook")), true)
  assert.equal(galatBerpassword(new Error("Missing PDF")), false)
  assert.equal(galatBerpassword(null), false)
  assert.equal(galatBerpassword("password"), false)
})

test("zoom: naik dan turun lewat tingkat terdekat, dari persen hasil lebar halaman", () => {
  assert.equal(zoomBerikutnya(100, 1), 125)
  assert.equal(zoomBerikutnya(100, -1), 75)
  assert.equal(zoomBerikutnya(137, 1), 150)
  assert.equal(zoomBerikutnya(137, -1), 125)
  assert.equal(zoomBerikutnya(300, 1), 300)
  assert.equal(zoomBerikutnya(50, -1), 50)
  assert.equal(zoomBerikutnya(20, 1), 50)
  assert.equal(zoomBerikutnya(900, -1), 300)
})

test("persenLebarHalaman: halaman A4 pada kontainer 794px sama dengan 100%", () => {
  assert.equal(persenLebarHalaman(793.7, 595.28), 100)
  assert.equal(persenLebarHalaman(400, 595.28), 50)
  assert.equal(persenLebarHalaman(0, 595), 100)
  assert.equal(persenLebarHalaman(500, 0), 100)
})

test("parseHalaman: hanya bilangan bulat di dalam rentang", () => {
  assert.equal(parseHalaman("3", 4), 3)
  assert.equal(parseHalaman(" 4 ", 4), 4)
  assert.equal(parseHalaman("1", 4), 1)
  assert.equal(parseHalaman("0", 4), null)
  assert.equal(parseHalaman("5", 4), null)
  assert.equal(parseHalaman("2.5", 4), null)
  assert.equal(parseHalaman("-1", 4), null)
  assert.equal(parseHalaman("", 4), null)
  assert.equal(parseHalaman("tiga", 4), null)
})

test("cariDiHalaman: tanpa beda huruf besar kecil dan menghitung setiap kemunculan", () => {
  const items = [{ str: "Keputusan 1: setujui. " }, { str: "KEPUTUSAN 2: tunda", hasEOL: true }]
  const hasil = cariDiHalaman(items, "keputusan", 3)
  assert.equal(hasil.length, 2)
  assert.deepEqual(hasil[0], { halaman: 3, potongan: [{ item: 0, mulai: 0, akhir: 9 }] })
  assert.deepEqual(hasil[1], { halaman: 3, potongan: [{ item: 1, mulai: 0, akhir: 9 }] })
})

test("cariDiHalaman: kecocokan melintasi beberapa item dan spasi berlebih diringkas", () => {
  const items = [
    { str: "Skema bagi " },
    { str: "hasil", hasEOL: true },
    { str: "70/30    disetujui" },
  ]
  const lintas = cariDiHalaman(items, "bagi hasil", 1)
  assert.deepEqual(lintas, [
    {
      halaman: 1,
      potongan: [
        { item: 0, mulai: 6, akhir: 11 },
        { item: 1, mulai: 0, akhir: 5 },
      ],
    },
  ])
  assert.equal(cariDiHalaman(items, "70/30 disetujui", 1).length, 1)
  assert.equal(cariDiHalaman(items, "hasil 70/30", 1).length, 1)
})

test("cariDiHalaman: kueri kosong, hanya spasi, atau tidak ada hasil", () => {
  const items = [{ str: "Notulen briefing" }]
  assert.deepEqual(cariDiHalaman(items, "", 1), [])
  assert.deepEqual(cariDiHalaman(items, "   ", 1), [])
  assert.deepEqual(cariDiHalaman(items, "blocker", 1), [])
  assert.deepEqual(cariDiHalaman([], "notulen", 1), [])
})

test("labelKolom: A sampai Z, AA, AZ, BA, dan seterusnya", () => {
  assert.equal(labelKolom(0), "A")
  assert.equal(labelKolom(25), "Z")
  assert.equal(labelKolom(26), "AA")
  assert.equal(labelKolom(51), "AZ")
  assert.equal(labelKolom(52), "BA")
  assert.equal(labelKolom(701), "ZZ")
  assert.equal(labelKolom(702), "AAA")
})

test("batas baris: kuota awal, penambahan, dan tidak melebihi total", () => {
  assert.equal(barisDitampilkan(BARIS_PER_LANGKAH, 520), 200)
  assert.equal(barisDitampilkan(BARIS_PER_LANGKAH, 50), 50)
  assert.equal(barisDitampilkan(BARIS_PER_LANGKAH, 0), 0)
  assert.equal(kuotaBerikut(200, 520), 400)
  assert.equal(kuotaBerikut(400, 520), 520)
  assert.equal(kuotaBerikut(520, 520), 520)
})

test("keAngkaIndonesia: pemisah ribuan dan desimal mengikuti id-ID, teks lain tidak berubah", () => {
  assert.equal(keAngkaIndonesia("1,285,000,000"), "1.285.000.000")
  assert.equal(keAngkaIndonesia("1,234.56"), "1.234,56")
  assert.equal(keAngkaIndonesia("2.5"), "2,5")
  assert.equal(keAngkaIndonesia("-480,000"), "-480.000")
  assert.equal(keAngkaIndonesia("0"), "0")
  assert.equal(keAngkaIndonesia("2026-12-02"), "2026-12-02")
  assert.equal(keAngkaIndonesia("12.5%"), "12.5%")
  assert.equal(keAngkaIndonesia("ATL-118"), "ATL-118")
})

test("teksSel: nilai tersimpan tampil sebagai teks apa adanya", () => {
  assert.deepEqual(teksSel({ t: "s", v: "<b>cetak tebal</b>", w: "<b>cetak tebal</b>" }), {
    teks: "<b>cetak tebal</b>",
    angka: false,
    rumusTanpaHasil: false,
    rumus: undefined,
  })
  assert.equal(teksSel({ t: "s", v: "=1+1" }).teks, "=1+1")
  assert.equal(teksSel({ t: "n", v: 46237, w: "2026-08-03" }).teks, "2026-08-03")
  assert.equal(teksSel({ t: "n", v: 480000000, w: "480,000,000" }).teks, "480.000.000")
  assert.equal(teksSel({ t: "n", v: 2.5 }).teks, "2,5")
  assert.equal(teksSel({ t: "n", v: 0, w: "0" }).teks, "0")
  assert.equal(teksSel({ t: "n", v: 1 }).angka, true)
  assert.equal(teksSel({ t: "b", v: true }).teks, "BENAR")
  assert.equal(teksSel({ t: "b", v: false }).teks, "SALAH")
  assert.equal(teksSel({ t: "e", w: "#DIV/0!" }).teks, "#DIV/0!")
})

test("teksSel: rumus dengan hasil tersimpan tampil sebagai hasil, tanpa hasil ditandai", () => {
  const dengan = teksSel({ t: "n", v: 167500000, w: "167,500,000", f: "D2-E2" })
  assert.equal(dengan.teks, "167.500.000")
  assert.equal(dengan.rumusTanpaHasil, false)
  assert.equal(dengan.rumus, "D2-E2")

  const tanpa = teksSel({ t: "z", v: 0, f: "SUM(F2:F5)" })
  assert.equal(tanpa.rumusTanpaHasil, true)
  assert.equal(tanpa.teks, "")
  assert.equal(tanpa.rumus, "SUM(F2:F5)")
})

test("teksSel: sel kosong tidak dianggap rumus tanpa hasil dan tidak menjadi nol", () => {
  assert.deepEqual(teksSel(undefined), { teks: "", angka: false, rumusTanpaHasil: false })
  assert.deepEqual(teksSel(null), { teks: "", angka: false, rumusTanpaHasil: false })
  assert.deepEqual(teksSel({ t: "z" }), { teks: "", angka: false, rumusTanpaHasil: false })
  assert.equal(teksSel({ t: "z", v: 0, f: "" }).rumusTanpaHasil, false)
})
