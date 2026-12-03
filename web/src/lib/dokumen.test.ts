import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFileSync, statSync } from "node:fs"
import { test } from "node:test"
import { actions } from "../fixtures/actions.ts"
import {
  berkasVaultDiDisk,
  catatanTerindeks,
  daftarDokumen,
  type Dokumen,
  type KategoriDokumen,
  type VersiDokumen,
} from "../fixtures/documents.ts"
import { agendaTerdekat } from "../fixtures/meetings.ts"
import { people } from "../fixtures/people.ts"
import { projects } from "../fixtures/projects.ts"
import {
  bedaBaris,
  bidangBerubah,
  bolehHapusVersi,
  buatDokumen,
  cariCatatan,
  hapusVersi,
  hrefInternalAman,
  idDokumenBerikut,
  indeksKanBaru,
  KATEGORI,
  kategoriLabel,
  kunciKategori,
  kunciProyek,
  opsiKategori,
  opsiProyek,
  pathArsip,
  periksaImpor,
  petakanKunciAction,
  pindaiVault,
  propsViewer,
  selesaikanKonflik,
  sha256Hex,
  tambahVersi,
  tautanSumber,
  teksCari,
  terapkanKegagalan,
  uraiCatatan,
  uraiInline,
  uraiMarkdown,
  validasiMetadata,
  versiTerbaru,
  type BerkasImpor,
  type MetadataMentah,
} from "./dokumen.ts"
import { tentukanTampilan } from "./viewer.ts"

const SEKARANG = "2026-12-02T02:32:00Z"

const bacaPublik = (src: string) =>
  readFileSync(new URL(`../../public${src}`, import.meta.url))
const shaFile = (src: string) =>
  createHash("sha256").update(bacaPublik(src)).digest("hex")

const bekukan = <T>(nilai: T): T => {
  if (typeof nilai === "object" && nilai !== null && !Object.isFrozen(nilai)) {
    Object.freeze(nilai)
    for (const anak of Object.values(nilai)) bekukan(anak)
  }
  return nilai
}

const semuaVersi = daftarDokumen.flatMap((d) => d.versi)
const dokumen = (id: string): Dokumen => {
  const d = daftarDokumen.find((x) => x.id === id)
  assert.ok(d, id)
  return d
}

const berkas = (
  namaFile: string,
  sha256: string,
  tambahan: Partial<BerkasImpor> = {},
): BerkasImpor => ({
  namaFile,
  ukuranByte: 1234,
  sha256,
  src: "blob:http://localhost:4321/contoh",
  jenis: "pdf",
  ...tambahan,
})

test("sha256Hex cocok dengan vektor uji baku dan node:crypto", async () => {
  assert.equal(
    await sha256Hex(""),
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  )
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  )
  const isi = bacaPublik("/contoh/anggaran-proyek.xlsx")
  assert.equal(
    await sha256Hex(isi),
    createHash("sha256").update(isi).digest("hex"),
  )
})

test("fixture: checksum dan ukuran versi sama dengan file asli di public/contoh", () => {
  for (const v of semuaVersi) {
    assert.equal(shaFile(v.src), v.sha256, `${v.namaFile} (${v.src})`)
    assert.equal(statSync(new URL(`../../public${v.src}`, import.meta.url)).size, v.ukuranByte)
    if (v.pratinjauPdfSrc) assert.ok(bacaPublik(v.pratinjauPdfSrc).length > 0)
  }
})

test("fixture: id stabil, checksum unik, path arsip relatif dan sesuai id serta versi", () => {
  assert.equal(new Set(daftarDokumen.map((d) => d.id)).size, daftarDokumen.length)
  assert.equal(new Set(semuaVersi.map((v) => v.sha256)).size, semuaVersi.length)
  for (const d of daftarDokumen) {
    assert.match(d.id, /^d\d{2,}$/)
    assert.match(d.tanggal, /^\d{4}-\d{2}-\d{2}$/)
    assert.deepEqual(
      d.versi.map((v) => v.nomor),
      d.versi.map((_, i) => i + 1),
      d.id,
    )
    for (const v of d.versi) {
      assert.equal(v.pathArsip, `documents/${d.id}/v${v.nomor}/${v.namaFile}`)
      assert.ok(!v.pathArsip.startsWith("/") && !v.pathArsip.includes(".."))
      assert.match(v.sha256, /^[0-9a-f]{64}$/)
    }
  }
})

test("fixture: id d01 sampai d04 adalah MoM dengan judul yang dirujuk kalender", () => {
  assert.deepEqual(
    ["d01", "d02", "d03", "d04"].map((id) => dokumen(id).judul),
    [
      "MoM Briefing Senin 30 Nov 2026",
      "MoM Weekly Holding 27 Nov 2026",
      "MoM Monthly Holding November 2026",
      "MoM Retrospective 27 Nov 2026",
    ],
  )
  for (const id of ["d01", "d02", "d03", "d04"]) {
    assert.equal(dokumen(id).kategori, "mom")
  }
})

test("fixture: semua kategori dan semua kasus viewer terwakili", () => {
  const kategori = new Set<KategoriDokumen>(daftarDokumen.map((d) => d.kategori))
  assert.deepEqual([...kategori].sort(), [...KATEGORI].sort())

  const rencana = new Set(
    semuaVersi.map((v) => {
      const r = tentukanTampilan({
        jenis: v.jenis,
        kegagalan: v.kegagalan,
        pratinjauPdfSrc: v.pratinjauPdfSrc,
      })
      return r.tampilan === "fallback" ? `fallback:${r.alasan}` : r.tampilan
    }),
  )
  for (const kasus of [
    "pdf",
    "pdf-pratinjau",
    "spreadsheet",
    "fallback:berpassword",
    "fallback:konversi-gagal",
    "fallback:libreoffice-belum-terpasang",
    "fallback:format-belum-didukung",
    "fallback:pratinjau-belum-ada",
  ]) {
    assert.ok(rencana.has(kasus), kasus)
  }
  assert.ok(semuaVersi.some((v) => v.src.endsWith(".csv")))
  assert.ok(semuaVersi.some((v) => v.src.endsWith(".xlsx")))
})

test("fixture: relasi menunjuk rapat m1-m5 dan action yang ada, dan konsisten dengan sumber action", () => {
  const rapat = new Set(agendaTerdekat.map((a) => a.id))
  const idAction = new Set(actions.map((a) => a.id))
  for (const d of daftarDokumen) {
    for (const id of d.rapatIds) assert.ok(rapat.has(id), `${d.id} ${id}`)
    for (const id of d.actionIds) assert.ok(idAction.has(id), `${d.id} ${id}`)
    if (d.picId) assert.ok(people.some((p) => p.id === d.picId))
    if (d.projectId) assert.ok(projects.some((p) => p.id === d.projectId))
  }
  for (const a of actions) {
    for (const s of a.daftarSumber ?? []) {
      if (s.jenis === "dokumen" && s.ref) {
        assert.ok(dokumen(s.ref).actionIds.includes(a.id), `${a.id} -> ${s.ref}`)
      }
    }
  }
})

test("fixture: versi yang dirujuk laporan final dan versi yang boleh dihapus sama-sama ada", () => {
  const dirujuk = semuaVersi.filter((v) => v.dirujukLaporanFinal.length > 0)
  assert.ok(dirujuk.length >= 2)
  for (const v of dirujuk) assert.deepEqual(v.dirujukLaporanFinal, ["lap-2026-11-27"])
  const d04 = dokumen("d04")
  assert.equal(d04.versi.length, 2)
  assert.equal(bolehHapusVersi(d04, 1).boleh, false)
  assert.equal(bolehHapusVersi(d04, 2).boleh, true)
})

test("impor: isi identik dengan versi yang ada adalah duplikat, apa pun nama filenya", () => {
  const d01 = dokumen("d01")
  const hasil = periksaImpor(
    berkas("nama-lain.pdf", d01.versi[0]!.sha256.toUpperCase()),
    daftarDokumen,
  )
  assert.equal(hasil.jenis, "duplikat")
  assert.ok(hasil.jenis === "duplikat" && hasil.dokumen.id === "d01")
  assert.ok(hasil.jenis === "duplikat" && hasil.versi.nomor === 1)
})

test("impor: file contoh yang sama dengan arsip dikenali sebagai duplikat lewat checksum nyata", () => {
  const hasil = periksaImpor(
    berkas("notulen-briefing-senin.pdf", shaFile("/contoh/notulen-briefing-senin.pdf")),
    daftarDokumen,
  )
  assert.equal(hasil.jenis, "duplikat")
  assert.ok(hasil.jenis === "duplikat" && hasil.dokumen.id === "d01")
})

test("impor: nama sama dengan isi berbeda menawarkan versi baru atau dokumen terpisah", () => {
  const hasil = periksaImpor(
    berkas(
      "mom-briefing-senin-2026-11-30.pdf",
      shaFile("/contoh/revisi/mom-briefing-senin-2026-11-30.pdf"),
    ),
    daftarDokumen,
  )
  assert.equal(hasil.jenis, "nama-sama")
  assert.ok(hasil.jenis === "nama-sama" && hasil.dokumen.id === "d01")
  assert.ok(hasil.jenis === "nama-sama" && hasil.versi.nomor === 1)
})

test("impor: nama dibandingkan tanpa membedakan huruf besar, dan duplikat mengalahkan nama sama", () => {
  const huruf = periksaImpor(
    berkas("  MoM-Briefing-Senin-2026-11-30.PDF ", "a".repeat(64)),
    daftarDokumen,
  )
  assert.equal(huruf.jenis, "nama-sama")

  const d02 = dokumen("d02")
  const duplikat = periksaImpor(
    berkas("mom-briefing-senin-2026-11-30.pdf", d02.versi[0]!.sha256),
    daftarDokumen,
  )
  assert.equal(duplikat.jenis, "duplikat")
  assert.ok(duplikat.jenis === "duplikat" && duplikat.dokumen.id === "d02")
})

test("impor: file yang belum ada di arsip adalah baru, termasuk pratinjau turunan", () => {
  const baru = periksaImpor(
    berkas(
      "presentasi-weekly-holding-pratinjau.pdf",
      shaFile("/contoh/presentasi-weekly-holding-pratinjau.pdf"),
    ),
    daftarDokumen,
  )
  assert.equal(baru.jenis, "baru")
  assert.equal(periksaImpor(berkas("x.pdf", "b".repeat(64)), []).jenis, "baru")
})

test("impor: nama sama pada beberapa dokumen memilih versi yang paling baru diimpor", () => {
  const a = { ...dokumen("d02"), id: "d90" }
  const b = { ...dokumen("d03"), id: "d91" }
  const nama = "rapat.pdf"
  const ganti = (d: Dokumen, diimporPada: string): Dokumen => ({
    ...d,
    versi: d.versi.map((v) => ({ ...v, namaFile: nama, diimporPada })),
  })
  const hasil = periksaImpor(berkas(nama, "c".repeat(64)), [
    ganti(a, "2026-11-01T00:00:00Z"),
    ganti(b, "2026-11-20T00:00:00Z"),
  ])
  assert.ok(hasil.jenis === "nama-sama" && hasil.dokumen.id === "d91")
})

test("pathArsip relatif, tanpa pemisah folder atau .. dari nama file masukan", () => {
  assert.equal(pathArsip("d15", 2, "laporan.pdf"), "documents/d15/v2/laporan.pdf")
  const jahat = pathArsip("d15", 1, "../../etc/passwd")
  assert.equal(jahat, "documents/d15/v1/passwd")
  assert.equal(pathArsip("d15", 1, "C:\\Users\\a\\kontrak?.pdf"), "documents/d15/v1/kontrak.pdf")
  assert.equal(pathArsip("d15", 1, "..."), "documents/d15/v1/berkas")
})

test("idDokumenBerikut melanjutkan nomor terbesar, bukan jumlah dokumen", () => {
  assert.equal(idDokumenBerikut(daftarDokumen), "d15")
  assert.equal(idDokumenBerikut([]), "d01")
  assert.equal(idDokumenBerikut([{ ...dokumen("d01"), id: "d99" }]), "d100")
})

const metadataSah: MetadataMentah = {
  judul: "  Kontrak   vendor  ",
  kategori: "quotation",
  nomor: " QT/2026/12/001 ",
  tanggal: "2026-12-01",
  pihak: "Vendor Pemindai A, ;Vendor Pemindai B",
  projectId: "senja",
  picId: "laksmi",
  rapatId: "m2",
  actionKeys: "snj-305, ATL-118  snj-305",
}
const kunciAction = actions.map((a) => ({ id: a.id, key: a.key }))

test("validasiMetadata merapikan nilai dan memetakan kunci action ke id tanpa duplikat", () => {
  const hasil = validasiMetadata(metadataSah, kunciAction)
  assert.ok(hasil.ok)
  assert.deepEqual(hasil.nilai, {
    judul: "Kontrak vendor",
    kategori: "quotation",
    nomor: "QT/2026/12/001",
    tanggal: "2026-12-01",
    pihak: ["Vendor Pemindai A", "Vendor Pemindai B"],
    projectId: "senja",
    picId: "laksmi",
    rapatIds: ["m2"],
    actionIds: ["a14", "a01"],
  })
})

test("validasiMetadata menolak judul kosong, tanggal tidak valid, dan kunci action tak dikenal", () => {
  const hasil = validasiMetadata(
    { ...metadataSah, judul: "   ", tanggal: "2026-02-30", actionKeys: "ZZZ-1, atl-118" },
    kunciAction,
  )
  assert.ok(!hasil.ok)
  assert.equal(hasil.galat.judul, "Judul wajib diisi.")
  assert.match(hasil.galat.tanggal ?? "", /tanggal yang valid/)
  assert.match(hasil.galat.action ?? "", /ZZZ-1/)
  assert.ok(!(hasil.galat.action ?? "").includes("ATL-118"))
  assert.ok(!validasiMetadata({ ...metadataSah, judul: "x".repeat(121) }, kunciAction).ok)
  assert.deepEqual(petakanKunciAction("", kunciAction), { ids: [], tidakDikenal: [] })
})

test("buatDokumen menetapkan id stabil, versi 1, dan path relatif tanpa mengubah arsip lama", () => {
  const arsip = bekukan(structuredClone(daftarDokumen)) as readonly Dokumen[]
  const nilai = validasiMetadata(metadataSah, kunciAction)
  assert.ok(nilai.ok)
  const baru = buatDokumen(arsip, nilai.nilai, berkas("Kontrak Vendor.pdf", "d".repeat(64)), SEKARANG)
  assert.equal(baru.id, "d15")
  assert.equal(baru.versi.length, 1)
  assert.equal(baru.versi[0]!.nomor, 1)
  assert.equal(baru.versi[0]!.pathArsip, "documents/d15/v1/Kontrak Vendor.pdf")
  assert.equal(baru.versi[0]!.diimporPada, "2026-12-02T02:32:00.000Z")
  assert.deepEqual(baru.versi[0]!.dirujukLaporanFinal, [])
  assert.equal(arsip.length, daftarDokumen.length)
})

test("tambahVersi membuat versi berikutnya dan mempertahankan versi lama apa adanya", () => {
  const d04 = bekukan(structuredClone(dokumen("d04")))
  const baru = tambahVersi(d04, berkas("mom-retro.pdf", "e".repeat(64)), SEKARANG)
  assert.deepEqual(
    baru.versi.map((v) => v.nomor),
    [1, 2, 3],
  )
  assert.equal(baru.versi[2]!.pathArsip, "documents/d04/v3/mom-retro.pdf")
  assert.equal(baru.versi[0], d04.versi[0])
  assert.equal(versiTerbaru(baru).nomor, 3)
  assert.equal(d04.versi.length, 2)
})

test("versi yang dirujuk laporan final tidak bisa dihapus dan dokumen tidak berubah", () => {
  const d04 = bekukan(structuredClone(dokumen("d04")))
  const ditolak = hapusVersi(d04, 1)
  assert.ok(!ditolak.ok)
  assert.match(ditolak.alasan, /dirujuk laporan final \(lap-2026-11-27\)/)
  assert.equal(d04.versi.length, 2)
})

test("versi yang tidak dirujuk bisa dihapus; satu-satunya versi dan versi yang tidak ada ditolak", () => {
  const d04 = bekukan(structuredClone(dokumen("d04")))
  const hasil = hapusVersi(d04, 2)
  assert.ok(hasil.ok)
  assert.deepEqual(
    hasil.dokumen.versi.map((v) => v.nomor),
    [1],
  )
  assert.equal(d04.versi.length, 2)

  const satu = hapusVersi(dokumen("d01"), 1)
  assert.ok(!satu.ok)
  assert.match(satu.alasan, /Satu-satunya versi/)
  assert.deepEqual(bolehHapusVersi(dokumen("d01"), 9), {
    boleh: false,
    alasan: "Versi tidak ditemukan.",
  })
})

test("kegagalan viewer tidak mengubah data versi: checksum, ukuran, path, dan nama tetap", () => {
  const d05 = bekukan(structuredClone(dokumen("d05")))
  const lama = d05.versi[0]!
  const baru = terapkanKegagalan(d05, 1, "konversi-gagal")
  const versi = baru.versi[0]!
  assert.equal(versi.kegagalan, "konversi-gagal")
  const { kegagalan: _a, ...tanpaBaru } = versi
  const { kegagalan: _b, ...tanpaLama } = lama
  assert.deepEqual(tanpaBaru, tanpaLama)
  assert.equal(versi.sha256, lama.sha256)
  assert.equal(shaFile(versi.src), versi.sha256)
  assert.equal(lama.kegagalan, "berpassword")
})

test("terapkanKegagalan hanya menyentuh versi yang dituju dan tidak membuat objek baru bila sama", () => {
  const d04 = dokumen("d04")
  const baru = terapkanKegagalan(d04, 2, "libreoffice-belum-terpasang")
  assert.equal(baru.versi[0], d04.versi[0])
  assert.equal(baru.versi[1]!.kegagalan, "libreoffice-belum-terpasang")
  assert.equal(d04.versi[1]!.kegagalan, undefined)
  const d05 = dokumen("d05")
  assert.equal(terapkanKegagalan(d05, 1, "berpassword").versi[0], d05.versi[0])
})

test("propsViewer memetakan versi ke props viewer tanpa mengubah versi", () => {
  const v: VersiDokumen = bekukan(structuredClone(dokumen("d08").versi[0]!))
  assert.deepEqual(propsViewer(v), {
    src: "/contoh/presentasi-weekly-holding.pptx",
    namaFile: "presentasi-weekly-holding.pptx",
    jenis: "presentasi",
    pratinjauPdfSrc: "/contoh/presentasi-weekly-holding-pratinjau.pdf",
  })
  assert.deepEqual(propsViewer(dokumen("d05").versi[0]!), {
    src: "/contoh/kontrak-berpassword.pdf",
    namaFile: "kontrak-kerja-bagas-pramudya-2026.pdf",
    jenis: "pdf",
    kegagalan: "berpassword",
  })
  const rencana = tentukanTampilan(propsViewer(dokumen("d05").versi[0]!))
  assert.deepEqual(rencana, { tampilan: "fallback", alasan: "berpassword" })
})

test("teksCari memuat judul, nomor, kategori, tanggal, pihak, proyek, PIC, dan nama file", () => {
  const teks = teksCari(dokumen("d07")).toLowerCase()
  for (const bagian of [
    "invoice vendor pemindai barcode",
    "inv-snj-2026-041",
    "invoice",
    "2026-11-25",
    "25 nov 2026",
    "vendor pemindai a",
    "gudang senja",
    "laksmi anindita",
    "invoice-vendor-pemindai-a.pdf",
  ]) {
    assert.ok(teks.includes(bagian), bagian)
  }
})

const saringSepertiHalaman = (
  kueri: string,
  kategori: readonly string[] = [],
  proyek: readonly string[] = [],
) =>
  daftarDokumen
    .filter(
      (d) =>
        (kueri === "" || teksCari(d).toLowerCase().includes(kueri.toLowerCase())) &&
        (kategori.length === 0 || kategori.includes(kunciKategori(d))) &&
        (proyek.length === 0 || proyek.includes(kunciProyek(d))),
    )
    .map((d) => d.id)
    .sort()

test("pencarian metadata dan filter kategori serta proyek memakai nilai yang sama dengan kolom tabel", () => {
  assert.equal(saringSepertiHalaman("").length, daftarDokumen.length)
  assert.deepEqual(saringSepertiHalaman("MOM-2026-047"), ["d02"])
  assert.deepEqual(saringSepertiHalaman("bagas"), ["d05"])
  assert.deepEqual(saringSepertiHalaman("27 nov 2026"), ["d02", "d04", "d08", "d12"])
  assert.deepEqual(saringSepertiHalaman("", ["Invoice", "Quotation"]), ["d06", "d07"])
  assert.deepEqual(saringSepertiHalaman("", [], ["Gudang Senja"]), ["d07", "d11"])
  assert.deepEqual(saringSepertiHalaman("vendor", ["Lainnya"], ["Gudang Senja"]), ["d11"])
  assert.deepEqual(saringSepertiHalaman("vendor", ["MoM"]), [])
  assert.ok(
    saringSepertiHalaman("", [], ["Lintas proyek"]).every(
      (id) => daftarDokumen.find((d) => d.id === id)!.projectId === null,
    ),
  )
})

test("pilihan facet mencakup nilai kolom setiap dokumen dan tidak ada pilihan yang tak bisa cocok", () => {
  assert.deepEqual(opsiKategori, ["MoM", "Kontrak karyawan", "Quotation", "Invoice", "Laporan", "Lainnya"])
  assert.deepEqual(opsiProyek, [...projects.map((p) => p.singkat), "Lintas proyek"])
  for (const d of daftarDokumen) {
    assert.ok(opsiKategori.includes(kunciKategori(d)), d.id)
    assert.ok(opsiProyek.includes(kunciProyek(d)), d.id)
  }
  for (const nilai of opsiKategori) {
    assert.ok(saringSepertiHalaman("", [nilai]).length > 0, nilai)
  }
})

test("kategoriLabel mencakup semua kategori", () => {
  assert.deepEqual(
    KATEGORI.map((k) => kategoriLabel[k]),
    ["MoM", "Kontrak karyawan", "Quotation", "Invoice", "Laporan", "Lainnya"],
  )
})

const indeksParse = catatanTerindeks.map((c) => {
  const hasil = uraiCatatan(c.isi)
  assert.ok(hasil.ok, c.path)
  return { id: c.id, catatan: hasil.catatan }
})

test("uraiCatatan membaca tanggal, keputusan, alasan, PIC, sumber, dan isi", () => {
  const n02 = indeksParse.find((c) => c.id === "n02")!.catatan
  assert.equal(n02.judul, "MoM Weekly Holding 27 Nov 2026")
  assert.equal(n02.tanggal, "2026-11-27")
  assert.match(n02.keputusan, /Dua penawaran vendor/)
  assert.match(n02.alasan, /garansi/)
  assert.equal(n02.pic, "laksmi")
  assert.deepEqual(n02.sumber, ["d02", "a14", "a01"])
  assert.ok(n02.isi.startsWith("# Weekly Holding 27 Nov 2026"))
})

test("uraiCatatan menolak file tanpa front matter, tanpa keputusan, atau dengan tanggal salah", () => {
  assert.equal(uraiCatatan("# Hanya isi").ok, false)
  assert.equal(uraiCatatan("---\njudul: a\n").ok, false)
  const tanpaKeputusan = uraiCatatan("---\njudul: a\ntanggal: 2026-11-01\n---\nisi")
  assert.ok(!tanpaKeputusan.ok && /Keputusan/.test(tanpaKeputusan.alasan))
  const tanggalSalah = uraiCatatan("---\njudul: a\ntanggal: 1 Nov\nkeputusan: b\n---\nisi")
  assert.ok(!tanggalSalah.ok && /YYYY-MM-DD/.test(tanggalSalah.alasan))
  const crlf = uraiCatatan("---\r\njudul: a\r\ntanggal: 2026-11-01\r\nkeputusan: b\r\n---\r\nisi\r\n")
  assert.ok(crlf.ok && crlf.catatan.isi === "isi\n")
})

test("tautanSumber memetakan id sumber ke URL area lain dan menolak yang tak dikenal", () => {
  assert.deepEqual(tautanSumber("d01"), { jenis: "dokumen", href: "/dokumen?id=d01", id: "d01" })
  assert.equal(tautanSumber("a16")?.href, "/actions?id=a16")
  assert.equal(tautanSumber("lap-2026-11-27")?.href, "/laporan?id=lap-2026-11-27")
  assert.equal(tautanSumber("m3")?.href, "/kalender?id=m3")
  assert.equal(tautanSumber("https://contoh.example"), null)
  assert.equal(tautanSumber("javascript:alert(1)"), null)
})

test("cariCatatan: pencarian teks memakai semua kata, mencakup isi dan metadata, dengan cuplikan", () => {
  const ids = (k: string) => cariCatatan(indeksParse, k).map((r) => r.id)
  assert.deepEqual(ids(""), indeksParse.map((c) => c.id))
  assert.deepEqual(ids("garansi"), ["n02"])
  assert.deepEqual(ids("vendor pemindai"), ["n02"])
  assert.deepEqual(ids("PERINGKAT"), ["n03"])
  assert.deepEqual(ids("laksmi"), ["n02"])
  assert.deepEqual(ids("lap-2026-11-27"), ["n04"])
  assert.deepEqual(ids("tidak-ada-di-mana-pun"), [])
  assert.deepEqual(ids("garansi peringkat"), [])

  const hasil = cariCatatan(indeksParse, "baseline")
  assert.deepEqual(hasil.map((r) => r.id), ["n03"])
  const cuplikan = hasil[0]!.cuplikan
  assert.ok(cuplikan)
  assert.equal(cuplikan.cocok.toLowerCase(), "baseline")
  assert.ok(`${cuplikan.sebelum}${cuplikan.cocok}${cuplikan.sesudah}`.includes("baru memiliki satu baseline komitmen"))
})

test("cariCatatan: kata cocok di awal kata, jadi tanggal mempersempit hasil", () => {
  const ids = (k: string) => cariCatatan(indeksParse, k).map((r) => r.id)
  assert.deepEqual(ids("26 nov 2026"), ["n03"])
  assert.deepEqual(ids("27 nov 2026").sort(), ["n02", "n04"])
  assert.deepEqual(ids("2026-11-20"), ["n05"])
  assert.deepEqual(ids("20 nov"), ["n05"])
  assert.deepEqual(ids("garan"), ["n02"])
  assert.deepEqual(ids("aransi"), [])
  assert.deepEqual(ids("atl-118"), ["n02"])
})

test("cariCatatan tidak mencocokkan alamat tautan Markdown, hanya teksnya", () => {
  assert.deepEqual(cariCatatan(indeksParse, "dokumen?id=d01"), [])
})

const hashDisk = (isi: string) => createHash("sha256").update(isi, "utf8").digest("hex")

test("fixture: indeks cocok dengan isinya; folder punya satu catatan berubah, dua berkas baru (satu tak terbaca), satu hilang", () => {
  for (const c of catatanTerindeks) assert.equal(c.sha256, hashDisk(c.isi), c.id)
  const hasil = pindaiVault(
    catatanTerindeks,
    berkasVaultDiDisk.map((b) => ({ path: b.path, sha256: hashDisk(b.isi) })),
  )
  assert.deepEqual(hasil.berubah, ["knowledge/mom/2026-11-27-weekly-holding.md"])
  assert.deepEqual(hasil.baru, [
    "knowledge/keputusan/2026-12-01-jadwal-sprint-review-atlas.md",
    "knowledge/keputusan/2026-12-02-draf-retensi-dokumen.md",
  ])
  assert.deepEqual(hasil.hilang, ["knowledge/keputusan/2026-11-18-akses-dokumen-hr.md"])
  assert.equal(hasil.sama.length, 4)
  const takTerbaca = berkasVaultDiDisk.filter((b) => !uraiCatatan(b.isi).ok)
  assert.deepEqual(
    takTerbaca.map((b) => b.path),
    ["knowledge/keputusan/2026-12-02-draf-retensi-dokumen.md"],
  )
})

test("pindaiVault tidak mengubah indeks atau disk dan melaporkan hilang serta mengabaikan folder tersembunyi", () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan([
    { path: "knowledge/mom/2026-11-30-briefing-senin.md", sha256: indeks[0]!.sha256 },
    { path: "knowledge/mom/2026-11-27-weekly-holding.md", sha256: "f".repeat(64) },
    { path: ".obsidian/workspace.json", sha256: "1".repeat(64) },
    { path: "knowledge/.trash/lama.md", sha256: "2".repeat(64) },
    { path: "knowledge/gambar.png", sha256: "3".repeat(64) },
    { path: "knowledge/baru.md", sha256: "4".repeat(64) },
  ])
  const hasil = pindaiVault(indeks, disk)
  assert.deepEqual(hasil.sama, ["knowledge/mom/2026-11-30-briefing-senin.md"])
  assert.deepEqual(hasil.berubah, ["knowledge/mom/2026-11-27-weekly-holding.md"])
  assert.equal(hasil.hilang.length, 4)
  assert.ok(hasil.hilang.includes("knowledge/mom/2026-11-26-monthly-holding.md"))
  assert.deepEqual(hasil.baru, ["knowledge/baru.md"])
})

test("pindaiVault membandingkan checksum tanpa peduli huruf besar-kecil heksadesimal", () => {
  const hasil = pindaiVault(
    [{ path: "a.md", sha256: "abc123" }],
    [{ path: "a.md", sha256: "ABC123" }],
  )
  assert.deepEqual(hasil.sama, ["a.md"])
})

const PATH_N02 = "knowledge/mom/2026-11-27-weekly-holding.md"

test("selesaikanKonflik 'pakai folder' memperbarui indeks dari folder dan tidak menyentuh folder", () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan(structuredClone([...berkasVaultDiDisk]))
  const dariDisk = disk.find((b) => b.path === PATH_N02)!
  const hasil = selesaikanKonflik(indeks, disk, PATH_N02, "pakai-folder", hashDisk(dariDisk.isi))
  const n02 = hasil.indeks.find((c) => c.path === PATH_N02)!
  assert.equal(n02.isi, dariDisk.isi)
  assert.equal(n02.sha256, hashDisk(dariDisk.isi))
  assert.deepEqual(hasil.disk, [...disk])
  for (const c of hasil.indeks.filter((c) => c.path !== PATH_N02)) {
    assert.equal(c, indeks.find((x) => x.id === c.id))
  }
})

test("selesaikanKonflik 'pakai aplikasi' menulis ulang folder dari indeks dan tidak mengubah indeks", () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan(structuredClone([...berkasVaultDiDisk]))
  const hasil = selesaikanKonflik(indeks, disk, PATH_N02, "pakai-aplikasi", "x")
  assert.equal(hasil.disk.find((b) => b.path === PATH_N02)!.isi, indeks.find((c) => c.path === PATH_N02)!.isi)
  assert.deepEqual(hasil.indeks, [...indeks])
  assert.equal(hasil.disk.length, disk.length)
  const diPindai = pindaiVault(
    hasil.indeks,
    hasil.disk.map((b) => ({ path: b.path, sha256: hashDisk(b.isi) })),
  )
  assert.deepEqual(diPindai.berubah, [])
})

test("indeksKanBaru menambah catatan berkas baru tanpa menimpa catatan yang ada", () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const hasil = indeksKanBaru(indeks, [
    { path: "knowledge/baru.md", isi: "isi", sha256: "9".repeat(64) },
  ])
  assert.equal(hasil.length, indeks.length + 1)
  assert.equal(hasil[hasil.length - 1]!.id, "n07")
  assert.equal(hasil[0], indeks[0])
})

test("bidangBerubah dan bedaBaris menunjukkan persis bagian yang berbeda antara indeks dan folder", () => {
  const disk = berkasVaultDiDisk.find((b) => b.path === PATH_N02)!
  const lama = uraiCatatan(catatanTerindeks.find((c) => c.path === PATH_N02)!.isi)
  const baru = uraiCatatan(disk.isi)
  assert.ok(lama.ok && baru.ok)
  assert.deepEqual(bidangBerubah(lama.catatan, baru.catatan), ["keputusan", "alasan", "isi"])
  assert.deepEqual(bidangBerubah(lama.catatan, lama.catatan), [])

  const beda = bedaBaris(lama.catatan.isi, baru.catatan.isi)
  const hapus = beda.filter((b) => b.jenis === "hapus").map((b) => b.teks)
  const tambah = beda.filter((b) => b.jenis === "tambah").map((b) => b.teks)
  assert.ok(hapus.some((t) => t.includes("Bandingkan dua penawaran")))
  assert.ok(tambah.some((t) => t.includes("Pilih Vendor Pemindai A")))
  assert.ok(tambah.some((t) => t.includes("Hasil uji lapangan")))
  assert.ok(beda.some((b) => b.jenis === "sama" && b.teks === "## Catatan"))
  assert.deepEqual(
    beda.filter((b) => b.jenis !== "tambah").map((b) => b.teks),
    lama.catatan.isi.split("\n"),
  )
  assert.deepEqual(
    beda.filter((b) => b.jenis !== "hapus").map((b) => b.teks),
    baru.catatan.isi.split("\n"),
  )
})

test("uraiMarkdown: judul, daftar, kutipan, kode, dan pemisah menjadi blok", () => {
  const blok = uraiMarkdown(
    "# Judul\n\nParagraf **tebal** dan *miring* dengan `kode`.\n\n- satu\n- dua\n\n1. a\n2. b\n\n> kutipan\n\n---\n\n```\nbaris 1\nbaris 2\n```\n",
  )
  assert.deepEqual(
    blok.map((b) => b.t),
    ["judul", "paragraf", "daftar", "daftar", "kutipan", "pemisah", "kode-blok"],
  )
  assert.deepEqual(blok[2], {
    t: "daftar",
    berurutan: false,
    butir: [[{ t: "teks", v: "satu" }], [{ t: "teks", v: "dua" }]],
  })
  assert.equal((blok[3] as { berurutan: boolean }).berurutan, true)
  assert.deepEqual(blok[6], { t: "kode-blok", isi: "baris 1\nbaris 2" })
  assert.deepEqual(uraiInline("a **b** *c* `d`"), [
    { t: "teks", v: "a " },
    { t: "tebal", v: [{ t: "teks", v: "b" }] },
    { t: "teks", v: " " },
    { t: "miring", v: [{ t: "teks", v: "c" }] },
    { t: "teks", v: " " },
    { t: "kode", v: "d" },
  ])
})

test("uraiMarkdown tidak pernah menghasilkan HTML mentah: tag tetap teks biasa", () => {
  const blok = uraiMarkdown('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">\n\ntag <b>tebal</b> di tengah')
  for (const b of blok) {
    assert.equal(b.t, "paragraf")
    const teks = (b as { isi: { t: string; v?: unknown }[] }).isi
    assert.ok(teks.every((i) => i.t === "teks"))
  }
  assert.equal(
    (blok[0] as { isi: { v: string }[] }).isi[0]!.v,
    "<script>alert(1)</script>",
  )
  assert.equal(
    (blok[2] as { isi: { v: string }[] }).isi[0]!.v,
    "tag <b>tebal</b> di tengah",
  )
})

test("tautan Markdown: hanya alamat internal yang menjadi tautan, sisanya jadi teks", () => {
  assert.deepEqual(uraiInline("[a](/dokumen?id=d01)"), [
    { t: "tautan", href: "/dokumen?id=d01", v: [{ t: "teks", v: "a" }] },
  ])
  for (const href of [
    "javascript:alert(1)",
    "https://contoh.example/x",
    "//contoh.example/x",
    "data:text/html,x",
    "/\\contoh.example",
    "/x\"onclick=\"y",
  ]) {
    const hasil = uraiInline(`[klik](${href})`)
    assert.ok(hasil.every((i) => i.t === "teks"), href)
    assert.equal(hrefInternalAman(href), false, href)
  }
  assert.deepEqual(uraiInline("[[Catatan lain|alias]] dan [[Polos]]"), [
    { t: "teks", v: "alias dan Polos" },
  ])
  assert.deepEqual(uraiInline("snake_case_nama dan 2 * 3 * 4"), [
    { t: "teks", v: "snake_case_nama dan 2 * 3 * 4" },
  ])
})

test("catatan fixture n05 menampilkan tag HTML sebagai teks, bukan elemen", () => {
  const n05 = catatanTerindeks.find((c) => c.id === "n05")!
  const urai = uraiCatatan(n05.isi)
  assert.ok(urai.ok)
  const blok = uraiMarkdown(urai.catatan.isi)
  const teks = JSON.stringify(blok)
  assert.ok(teks.includes("<b>cetak tebal</b>"))
  const tagBerbahaya = `<${"scr"}ipt>`
  assert.ok(
    blok.some(
      (b) => b.t === "paragraf" && b.isi.some((i) => i.t === "kode" && i.v === tagBerbahaya),
    ),
  )
})
