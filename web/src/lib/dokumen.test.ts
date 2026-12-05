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
  BATAS_CATATAN,
  BATAS_METADATA,
  bedaBaris,
  bidangBerubah,
  bolehHapusVersi,
  buatDokumen,
  cariCatatan,
  catatanSama,
  FOLDER_CATATAN,
  hapusVersi,
  hrefInternalAman,
  idDokumenBerikut,
  indeksKanBaru,
  KATEGORI,
  kategoriLabel,
  kunciKategori,
  kunciProyek,
  mentahDariCatatan,
  metadataSama,
  opsiKategori,
  opsiProyek,
  pathArsip,
  pathCatatanBaru,
  periksaImpor,
  periksaBisaDisunting,
  petakanKunciAction,
  pindaiVault,
  propsViewer,
  relasiActionAwal,
  selaraskanIsian,
  selesaikanKonflik,
  sha256Hex,
  simpanCatatan,
  slugJudul,
  tambahVersi,
  tautanSumber,
  teksCari,
  terapkanKegagalan,
  tulisCatatan,
  ubahMetadata,
  uraiCatatan,
  uraiInline,
  uraiMarkdown,
  validasiCatatan,
  validasiMetadata,
  versiTerbaru,
  type BerkasImpor,
  type CatatanMentah,
  type CatatanUrai,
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
  assert.deepEqual(petakanKunciAction("", kunciAction), { ids: [], tidakDikenal: [], ambigu: [] })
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
  assert.ok(crlf.ok && crlf.catatan.isi === "isi")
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

const mentahCatatan: CatatanMentah = {
  judul: "Keputusan vendor: pilih A",
  tanggal: "2026-12-02",
  keputusan: "Pilih Vendor A.",
  alasan: "Lebih murah",
  pic: "laksmi",
  sumber: "d02, a14; lap-2026-11-27",
  isi: "## Rincian\n\n- satu",
}

const urai = (teks: string) => {
  const hasil = uraiCatatan(teks)
  assert.ok(hasil.ok)
  return hasil.catatan
}

const sahkan = (mentah: CatatanMentah): CatatanUrai => {
  const hasil = validasiCatatan(mentah)
  assert.ok(hasil.ok, JSON.stringify(hasil))
  return hasil.catatan
}

const dariBerkas = (teks: string, ubah: Partial<CatatanMentah> = {}) =>
  sahkan({ ...mentahDariCatatan(urai(teks)), ...ubah })

const tulis = (catatan: CatatanUrai, barisLain: string[] = []) => {
  const hasil = tulisCatatan(catatan, barisLain)
  assert.ok(hasil.ok, JSON.stringify(hasil))
  return hasil.teks
}

test("catatan: ditulis dengan front matter berurutan dan dibaca kembali apa adanya oleh uraiCatatan", () => {
  const catatan = sahkan(mentahCatatan)
  assert.deepEqual(catatan, {
    judul: "Keputusan vendor: pilih A",
    tanggal: "2026-12-02",
    keputusan: "Pilih Vendor A.",
    alasan: "Lebih murah",
    pic: "laksmi",
    sumber: ["d02", "a14", "lap-2026-11-27"],
    isi: "## Rincian\n\n- satu",
  })
  const teks = tulis(catatan)
  assert.equal(
    teks,
    "---\njudul: Keputusan vendor: pilih A\ntanggal: 2026-12-02\nkeputusan: Pilih Vendor A.\nalasan: Lebih murah\npic: laksmi\nsumber: d02, a14, lap-2026-11-27\n---\n\n## Rincian\n\n- satu\n",
  )
  assert.deepEqual(uraiCatatan(teks), { ok: true, catatan })
})

test("catatan: bidang opsional yang kosong tidak ditulis dan tetap kembali kosong", () => {
  const catatan = sahkan({
    judul: "Minimal",
    tanggal: "2026-12-02",
    keputusan: "Ya",
    alasan: "  ",
    pic: "",
    sumber: " ; , ",
    isi: "\n\n",
  })
  assert.deepEqual(catatan.sumber, [])
  const teks = tulis(catatan)
  assert.equal(teks, "---\njudul: Minimal\ntanggal: 2026-12-02\nkeputusan: Ya\n---\n")
  assert.deepEqual(uraiCatatan(teks), { ok: true, catatan: { ...catatan, alasan: "", pic: "", sumber: [], isi: "" } })
})

const nilaiAneh: { nama: string; mentah: CatatanMentah; harapan: Partial<CatatanUrai> }[] = [
  {
    nama: "titik dua dan tanda kutip",
    mentah: {
      ...mentahCatatan,
      judul: 'Rapat "vendor": A: B',
      keputusan: "Pilih 'A': ya, bukan \"B\"",
      alasan: "Kata kunci: harga # murah",
    },
    harapan: { judul: 'Rapat "vendor": A: B', keputusan: "Pilih 'A': ya, bukan \"B\"" },
  },
  {
    nama: "spasi di awal dan akhir",
    mentah: {
      judul: "   judul   ",
      tanggal: "2026-12-02",
      keputusan: "\u00a0keputusan\u00a0",
      alasan: "  alasan  ",
      pic: "  laksmi ",
      sumber: "  d01 ,  a02  ;; ",
      isi: "\n\n  isi  \n\n",
    },
    harapan: { judul: "judul", keputusan: "keputusan", sumber: ["d01", "a02"], isi: "isi" },
  },
  {
    nama: "unicode",
    mentah: {
      ...mentahCatatan,
      judul: "Évaluasi café — 日本語 😀 العربية",
      keputusan: "Pilih ß ñ ø 🎉 ﬁ",
      pic: "Ångström",
      sumber: "ré-fé, 文書-1",
    },
    harapan: { judul: "Évaluasi café — 日本語 😀 العربية", sumber: ["ré-fé", "文書-1"] },
  },
  {
    nama: "nilai yang menyerupai kunci dan penutup front matter",
    mentah: {
      ...mentahCatatan,
      judul: "keputusan: palsu",
      keputusan: "tanggal: 1999-01-01",
      alasan: "judul: x",
      pic: "---",
      isi: "---\njudul: palsu\n---\nisi\n\n---\nlagi",
    },
    harapan: { judul: "keputusan: palsu", pic: "---", isi: "---\njudul: palsu\n---\nisi\n\n---\nlagi" },
  },
  {
    nama: "baris baru Windows di isi",
    mentah: { ...mentahCatatan, isi: "a\r\nb\r\n\r\nc\r\n" },
    harapan: { isi: "a\nb\n\nc" },
  },
  {
    nama: "panjang tepat di batas",
    mentah: {
      ...mentahCatatan,
      judul: "j".repeat(BATAS_CATATAN.judul),
      keputusan: "k".repeat(BATAS_CATATAN.keputusan),
      alasan: "a".repeat(BATAS_CATATAN.alasan),
      pic: "p".repeat(BATAS_CATATAN.pic),
      sumber: "s".repeat(BATAS_CATATAN.sumber),
      isi: "i".repeat(BATAS_CATATAN.isi),
    },
    harapan: {},
  },
]

test("catatan: nilai aneh kembali persis seperti yang diketik (setelah dipangkas) lewat uraiCatatan", () => {
  for (const { nama, mentah, harapan } of nilaiAneh) {
    const catatan = sahkan(mentah)
    for (const [bidang, nilai] of Object.entries(harapan)) {
      assert.deepEqual(catatan[bidang as keyof CatatanUrai], nilai, `${nama}: ${bidang}`)
    }
    assert.deepEqual(uraiCatatan(tulis(catatan)), { ok: true, catatan }, nama)
  }
})

const sisipan = ["\n", "\r", "\r\n", "\u2028", "\u2029", "\u0085", "\u0000", "\t", "\u007f"]

test("catatan: bidang satu baris menolak baris baru dan karakter kontrol, tanpa menulis berkas", () => {
  for (const bidang of ["judul", "keputusan", "alasan", "pic"] as const) {
    for (const pemisah of sisipan) {
      const hasil = validasiCatatan({ ...mentahCatatan, [bidang]: `a${pemisah}b` })
      assert.ok(!hasil.ok, `${bidang} ${JSON.stringify(pemisah)}`)
      assert.match(hasil.galat[bidang] ?? "", /satu baris/, bidang)
      assert.ok(!("teks" in hasil))
    }
  }
  for (const pemisah of sisipan) {
    const hasil = validasiCatatan({ ...mentahCatatan, sumber: `d01, a${pemisah}b` })
    assert.ok(!hasil.ok && /satu baris/.test(hasil.galat.sumber ?? ""), JSON.stringify(pemisah))
  }
})

test("catatan: tidak ada nilai yang bisa menutup atau memecah front matter", () => {
  for (const bidang of ["judul", "keputusan", "alasan", "pic"] as const) {
    for (const suntikan of [
      "x\n---\n# isi palsu",
      "x\r---\rjudul: palsu",
      "x\u2028---",
      "\n---\nkeputusan: palsu\n---",
    ]) {
      const hasil = validasiCatatan({ ...mentahCatatan, [bidang]: suntikan })
      assert.ok(!hasil.ok, `${bidang} ${JSON.stringify(suntikan)}`)
      assert.ok(hasil.galat[bidang])
    }
  }
  const isiAman = validasiCatatan({ ...mentahCatatan, isi: "---\n---\nkeputusan: palsu\n---" })
  assert.ok(isiAman.ok)
  assert.deepEqual(uraiCatatan(tulis(isiAman.catatan)), { ok: true, catatan: isiAman.catatan })
})

test("catatan: butir sumber tidak boleh memuat pemisah koma atau titik koma, kosong, atau ganda", () => {
  for (const butir of ["a,b", "a;b", ",", "x;"]) {
    const hasil = tulisCatatan({ ...sahkan(mentahCatatan), sumber: ["d01", butir] })
    assert.ok(!hasil.ok, butir)
    assert.match(hasil.galat.sumber ?? "", /koma atau titik koma/)
  }
  assert.ok(!tulisCatatan({ ...sahkan(mentahCatatan), sumber: [""] }).ok)
  assert.ok(!tulisCatatan({ ...sahkan(mentahCatatan), sumber: [" d01"] }).ok)
  const ganda = validasiCatatan({ ...mentahCatatan, sumber: "d01, a02; d01" })
  assert.ok(!ganda.ok)
  assert.match(ganda.galat.sumber ?? "", /dua kali/)
  assert.ok(
    !validasiCatatan({
      ...mentahCatatan,
      sumber: Array.from({ length: BATAS_CATATAN.jumlahSumber + 1 }, (_, i) => `s${i}`).join(", "),
    }).ok,
  )
})

test("catatan: bidang wajib, tanggal, dan panjang divalidasi di batas", () => {
  const galat = (mentah: Partial<CatatanMentah>) => {
    const hasil = validasiCatatan({ ...mentahCatatan, ...mentah })
    assert.ok(!hasil.ok, JSON.stringify(mentah))
    return hasil.galat
  }
  assert.equal(galat({ judul: "   " }).judul, "Judul wajib diisi.")
  assert.match(galat({ keputusan: "" }).keputusan ?? "", /wajib diisi/)
  for (const tanggal of ["", "2026-02-30", "02-12-2026", "2026-12-02 ", "2026-13-01", "0000-01-01", "2026-1-2"]) {
    assert.match(galat({ tanggal }).tanggal ?? "", /tanggal yang valid/, tanggal)
  }
  assert.match(galat({ judul: "j".repeat(BATAS_CATATAN.judul + 1) }).judul ?? "", /maksimal 120/)
  assert.match(galat({ keputusan: "k".repeat(BATAS_CATATAN.keputusan + 1) }).keputusan ?? "", /maksimal 300/)
  assert.match(galat({ alasan: "a".repeat(BATAS_CATATAN.alasan + 1) }).alasan ?? "", /maksimal 500/)
  assert.match(galat({ pic: "p".repeat(BATAS_CATATAN.pic + 1) }).pic ?? "", /maksimal 60/)
  assert.match(galat({ sumber: "s".repeat(BATAS_CATATAN.sumber + 1) }).sumber ?? "", /maksimal 80/)
  assert.match(galat({ isi: "i".repeat(BATAS_CATATAN.isi + 1) }).isi ?? "", /maksimal 20\.000/)
  assert.deepEqual(Object.keys(galat({ judul: "", keputusan: "", tanggal: "x" })).sort(), [
    "judul",
    "keputusan",
    "tanggal",
  ])
})

test("catatan: berkas yang ditulis tidak pernah dibaca berbeda oleh uraiCatatan (uji acak dengan benih tetap)", () => {
  const aman = ["a", "Z", "x", " ", ":", ": ", "-", "---", "#", '"', "'", "é", "日", "😀", "\u00a0", "d01"]
  const berbahaya = ["\n", "\r", "\u2028", "\t", ",", ";", "\n---\n"]
  const alfabet = [...aman, ...aman, ...aman, ...berbahaya]
  let benih = 12345
  const acak = (n: number) => {
    benih = (benih * 1103515245 + 12345) % 2147483648
    return Math.floor(benih / 65536) % n
  }
  const teks = (min = 0) =>
    Array.from({ length: min + acak(7) }, () => alfabet[acak(alfabet.length)]!).join("")
  let diterima = 0
  let ditolak = 0
  for (let i = 0; i < 6000; i++) {
    const hasil = validasiCatatan({
      judul: teks(1),
      tanggal: i % 7 === 0 ? teks() : "2026-12-02",
      keputusan: teks(1),
      alasan: teks(),
      pic: teks(),
      sumber: teks(),
      isi: teks(),
    })
    if (!hasil.ok) {
      ditolak++
      continue
    }
    diterima++
    assert.deepEqual(uraiCatatan(tulis(hasil.catatan)), { ok: true, catatan: hasil.catatan }, JSON.stringify(hasil.catatan))
  }
  assert.ok(diterima > 200 && ditolak > 200, `${diterima}/${ditolak}`)
})

test("path catatan: slug huruf kecil ASCII tanpa pemisah folder, .., atau titik di awal", () => {
  assert.equal(slugJudul("Keputusan Vendor Pemindai A"), "keputusan-vendor-pemindai-a")
  assert.equal(slugJudul("Évaluasi Å café"), "evaluasi-a-cafe")
  assert.equal(slugJudul("../../etc/passwd"), "etc-passwd")
  assert.equal(slugJudul("..\\..\\rahasia"), "rahasia")
  assert.equal(slugJudul(".tersembunyi"), "tersembunyi")
  assert.equal(slugJudul("日本語 😀"), "catatan")
  assert.equal(slugJudul("   "), "catatan")
  assert.equal(slugJudul("x".repeat(200)).length, 60)
  assert.equal(slugJudul(`${"x".repeat(59)} y`), "x".repeat(59))

  for (const judul of ["a/b", "a\\b", "..", "...x", ".env", "A  B", "x:y", "é", "‮", "CON"]) {
    const path = pathCatatanBaru("2026-12-02", judul, [])
    assert.match(path, /^knowledge\/keputusan\/2026-12-02-[a-z0-9]+(-[a-z0-9]+)*\.md$/, judul)
    assert.ok(!path.includes("..") && !path.includes("\\"), path)
    assert.ok(path.split("/").every((bagian) => !bagian.startsWith(".")), path)
    assert.ok(path.startsWith(`${FOLDER_CATATAN}/`))
  }
})

test("path catatan: unik terhadap indeks dan disk, tanpa membedakan huruf besar-kecil", () => {
  const dasar = "knowledge/keputusan/2026-12-02-uji-path"
  assert.equal(pathCatatanBaru("2026-12-02", "Uji path", []), `${dasar}.md`)
  assert.equal(pathCatatanBaru("2026-12-02", "Uji path", [`${dasar}.md`]), `${dasar}-2.md`)
  assert.equal(
    pathCatatanBaru("2026-12-02", "Uji path", [`${dasar}.md`, `${dasar}-2.md`, "x.md"]),
    `${dasar}-3.md`,
  )
  assert.equal(
    pathCatatanBaru("2026-12-02", "Uji path", ["Knowledge/Keputusan/2026-12-02-Uji-Path.MD"]),
    `${dasar}-2.md`,
  )
  assert.equal(
    pathCatatanBaru("2026-12-02", "Uji path", [`${dasar.toUpperCase()}.MD`]),
    `${dasar}-2.md`,
  )
})

test("buat catatan: masuk ke indeks dan disk dengan id berikutnya, path unik, dan langsung bisa dicari", async () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan(structuredClone([...berkasVaultDiDisk]))
  const catatan = sahkan({ ...mentahCatatan, judul: "Pilih vendor Zebra", isi: "Rincian tentang zebra." })
  const hasil = await simpanCatatan(indeks, disk, catatan)
  assert.ok(hasil.ok)
  assert.equal(hasil.id, "n07")
  assert.equal(hasil.path, "knowledge/keputusan/2026-12-02-pilih-vendor-zebra.md")
  assert.equal(hasil.indeks.length, indeks.length + 1)
  assert.equal(hasil.disk.length, disk.length + 1)
  assert.equal(hasil.indeks[0], indeks[0])
  assert.equal(hasil.disk[0], disk[0])

  const baru = hasil.indeks[hasil.indeks.length - 1]!
  assert.deepEqual(baru, { id: "n07", path: hasil.path, isi: tulis(catatan), sha256: hashDisk(tulis(catatan)) })
  assert.equal(hasil.sha256, baru.sha256)
  assert.deepEqual(hasil.disk[hasil.disk.length - 1], { path: hasil.path, isi: baru.isi })
  assert.deepEqual(urai(baru.isi), catatan)

  const dalamIndeks = hasil.indeks.flatMap((c) => {
    const u = uraiCatatan(c.isi)
    return u.ok ? [{ id: c.id, catatan: u.catatan }] : []
  })
  assert.deepEqual(cariCatatan(dalamIndeks, "zebra").map((r) => r.id), ["n07"])
  assert.deepEqual(cariCatatan(dalamIndeks, "pilih vendor zebra").map((r) => r.id), ["n07"])

  const pindai = pindaiVault(
    hasil.indeks,
    hasil.disk.map((b) => ({ path: b.path, sha256: hashDisk(b.isi) })),
  )
  assert.ok(pindai.sama.includes(hasil.path))
  assert.ok(!pindai.berubah.includes(hasil.path) && !pindai.baru.includes(hasil.path))
})

test("buat catatan: judul dan tanggal yang sama atau path yang sudah ada di disk diberi akhiran", async () => {
  const pertama = await simpanCatatan(catatanTerindeks, berkasVaultDiDisk, sahkan(mentahCatatan))
  assert.ok(pertama.ok)
  const kedua = await simpanCatatan(pertama.indeks, pertama.disk, sahkan(mentahCatatan))
  assert.ok(kedua.ok)
  assert.equal(pertama.id, "n07")
  assert.equal(kedua.id, "n08")
  assert.equal(kedua.path, pertama.path.replace(/\.md$/, "-2.md"))

  const diDiskSaja = await simpanCatatan(
    catatanTerindeks,
    berkasVaultDiDisk,
    sahkan({ ...mentahCatatan, tanggal: "2026-12-01", judul: "Jadwal sprint review Atlas" }),
  )
  assert.ok(diDiskSaja.ok)
  assert.equal(diDiskSaja.path, "knowledge/keputusan/2026-12-01-jadwal-sprint-review-atlas-2.md")

  const diIndeksSaja = await simpanCatatan(
    catatanTerindeks,
    berkasVaultDiDisk,
    sahkan({ ...mentahCatatan, tanggal: "2026-11-18", judul: "Akses dokumen HR" }),
  )
  assert.ok(diIndeksSaja.ok)
  assert.equal(diIndeksSaja.path, "knowledge/keputusan/2026-11-18-akses-dokumen-hr-2.md")
})

test("buat catatan: isian yang tidak sah ditolak tanpa mengubah indeks atau disk", async () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan(structuredClone([...berkasVaultDiDisk]))
  const hasil = await simpanCatatan(indeks, disk, { ...sahkan(mentahCatatan), judul: "a\n---\nb", sumber: ["a,b"] })
  assert.ok(!hasil.ok && hasil.alasan === "galat")
  assert.ok(hasil.galat.judul && hasil.galat.sumber)
  assert.ok(!("indeks" in hasil))
})

test("sunting catatan: id dan path tetap, hanya entri itu yang berubah, dan berkas dibaca kembali", async () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan(structuredClone([...berkasVaultDiDisk]))
  const lama = urai(indeks[0]!.isi)
  const catatan = dariBerkas(indeks[0]!.isi, {
    judul: "Briefing Senin (direvisi)",
    sumber: [...lama.sumber, "m5"].join(", "),
    isi: `${lama.isi}\n\nTambahan.`,
  })
  assert.ok(catatan.isi.endsWith("Tambahan."))
  const hasil = await simpanCatatan(indeks, disk, catatan, "n01")
  assert.ok(hasil.ok)
  assert.equal(hasil.id, "n01")
  assert.equal(hasil.path, indeks[0]!.path)
  assert.deepEqual(
    hasil.indeks.map((c) => [c.id, c.path]),
    indeks.map((c) => [c.id, c.path]),
  )
  assert.equal(hasil.indeks.length, indeks.length)
  assert.equal(hasil.disk.length, disk.length)
  for (let i = 1; i < indeks.length; i++) assert.equal(hasil.indeks[i], indeks[i])
  for (let i = 1; i < disk.length; i++) assert.equal(hasil.disk[i], disk[i])
  assert.deepEqual(urai(hasil.indeks[0]!.isi), catatan)
  assert.equal(hasil.indeks[0]!.sha256, hashDisk(hasil.indeks[0]!.isi))
  assert.equal(hasil.disk[0]!.isi, hasil.indeks[0]!.isi)
  assert.equal(hasil.sha256, hasil.indeks[0]!.sha256)

  const lagi = await simpanCatatan(hasil.indeks, hasil.disk, dariBerkas(hasil.indeks[0]!.isi), "n01")
  assert.ok(lagi.ok)
  assert.equal(lagi.indeks[0]!.isi, hasil.indeks[0]!.isi)
})

test("sunting catatan: baris front matter lain (mis. tags) dipertahankan apa adanya", async () => {
  const isi = "---\r\njudul: Lama\r\ntanggal: 2026-11-01\r\nkeputusan: Lama\r\ntags: [mom, holding]\r\naliases:\r\n  - lain\r\nsumber: d01\r\n---\r\n\r\nisi lama\r\n"
  const path = "knowledge/mom/lama.md"
  const hasil = await simpanCatatan(
    [{ id: "n01", path, isi, sha256: await sha256Hex(isi) }],
    [{ path, isi }],
    dariBerkas(isi, { judul: "Baru", isi: "isi baru" }),
    "n01",
  )
  assert.ok(hasil.ok)
  assert.equal(
    hasil.indeks[0]!.isi,
    "---\njudul: Baru\ntanggal: 2026-11-01\nkeputusan: Lama\nsumber: d01\ntags: [mom, holding]\naliases:\n  - lain\n---\n\nisi baru\n",
  )
  assert.deepEqual(urai(hasil.indeks[0]!.isi), dariBerkas(isi, { judul: "Baru", isi: "isi baru" }))
})

test("sunting catatan: file di folder yang berbeda dari indeks tidak ditimpa, perubahan diblokir", async () => {
  const indeks = bekukan(structuredClone([...catatanTerindeks]))
  const disk = bekukan(structuredClone([...berkasVaultDiDisk]))
  const diDisk = disk.find((b) => b.path === PATH_N02)!
  const catatan = dariBerkas(indeks[1]!.isi, { keputusan: "Keputusan baru dari aplikasi." })
  const hasil = await simpanCatatan(indeks, disk, catatan, "n02")
  assert.deepEqual(hasil, { ok: false, alasan: "konflik", path: PATH_N02, sha256Disk: hashDisk(diDisk.isi) })
})

test("sunting catatan: setelah konflik diselesaikan lewat resolusi yang ada, simpan berikutnya menulis persis isian yang diberikan", async () => {
  const indeks = [...catatanTerindeks]
  const disk = [...berkasVaultDiDisk]
  const catatan = dariBerkas(indeks[1]!.isi, { keputusan: "Keputusan baru dari aplikasi." })
  const blok = await simpanCatatan(indeks, disk, catatan, "n02")
  assert.ok(!blok.ok && blok.alasan === "konflik")

  const dariFolder = selesaikanKonflik(indeks, disk, PATH_N02, "pakai-folder", blok.sha256Disk)
  const a = await simpanCatatan(dariFolder.indeks, dariFolder.disk, catatan, "n02")
  assert.ok(a.ok)
  assert.equal(urai(a.disk.find((b) => b.path === PATH_N02)!.isi).keputusan, "Keputusan baru dari aplikasi.")

  const dariAplikasi = selesaikanKonflik(indeks, disk, PATH_N02, "pakai-aplikasi", blok.sha256Disk)
  const b = await simpanCatatan(dariAplikasi.indeks, dariAplikasi.disk, catatan, "n02")
  assert.ok(b.ok)
})

test("sunting catatan: file hilang dari folder atau tidak terbaca ditolak dengan alasan", async () => {
  const catatan = dariBerkas(catatanTerindeks[0]!.isi)
  const hilang = await simpanCatatan(catatanTerindeks, berkasVaultDiDisk, catatan, "n06")
  assert.deepEqual(hilang, { ok: false, alasan: "hilang", path: "knowledge/keputusan/2026-11-18-akses-dokumen-hr.md" })

  const takTerbaca = berkasVaultDiDisk.find((b) => b.path.endsWith("draf-retensi-dokumen.md"))!
  const indeksBaru = indeksKanBaru(catatanTerindeks, [{ ...takTerbaca, sha256: hashDisk(takTerbaca.isi) }])
  const ditolak = await simpanCatatan(indeksBaru, berkasVaultDiDisk, catatan, "n07")
  assert.ok(!ditolak.ok && ditolak.alasan === "tidak-terbaca")
  assert.equal(ditolak.path, takTerbaca.path)
  assert.match(ditolak.pesan, /Keputusan belum diisi/)
})

const mentahDokumen = (d: Dokumen, actionKeys: string): MetadataMentah => ({
  judul: d.judul,
  kategori: d.kategori,
  nomor: d.nomor ?? "",
  tanggal: d.tanggal,
  pihak: d.pihak.join(", "),
  projectId: d.projectId,
  picId: d.picId,
  rapatId: d.rapatIds[0] ?? null,
  actionKeys,
})

test("ubah metadata: id, versi, checksum, dan path arsip tidak berubah; pencarian dan facet mengikuti", () => {
  const asli = bekukan(structuredClone(dokumen("d02")))
  const nilai = validasiMetadata(
    {
      ...mentahDokumen(asli, "ATL-118"),
      judul: "  Judul   baru zebra ",
      kategori: "laporan",
      nomor: " NOMOR-9 ",
      tanggal: "2026-12-01",
      pihak: "Pihak Zebra; Pihak Dua",
      projectId: "atlas",
      picId: "bagas",
      rapatId: "m1",
    },
    kunciAction,
  )
  assert.ok(nilai.ok)
  const baru = ubahMetadata(asli, nilai.nilai)
  assert.equal(baru.id, "d02")
  assert.equal(baru.versi, asli.versi)
  assert.deepEqual(
    baru.versi.map((v) => [v.nomor, v.sha256, v.pathArsip, v.namaFile, v.src]),
    asli.versi.map((v) => [v.nomor, v.sha256, v.pathArsip, v.namaFile, v.src]),
  )
  assert.deepEqual(
    { judul: baru.judul, kategori: baru.kategori, nomor: baru.nomor, tanggal: baru.tanggal, pihak: baru.pihak, projectId: baru.projectId, picId: baru.picId, rapatIds: baru.rapatIds, actionIds: baru.actionIds },
    { judul: "Judul baru zebra", kategori: "laporan", nomor: "NOMOR-9", tanggal: "2026-12-01", pihak: ["Pihak Zebra", "Pihak Dua"], projectId: "atlas", picId: "bagas", rapatIds: ["m1"], actionIds: ["a01"] },
  )
  assert.ok(teksCari(baru).includes("zebra") && !teksCari(asli).includes("zebra"))
  assert.equal(kunciKategori(baru), "Laporan")
  assert.equal(kunciProyek(baru), namaProyekFixture("atlas"))
  assert.equal(asli.judul, "MoM Weekly Holding 27 Nov 2026")
})

const namaProyekFixture = (id: string) => projects.find((p) => p.id === id)!.singkat

test("ubah metadata: validasi yang sama dengan impor menolak judul kosong, tanggal salah, dan kunci tak dikenal", () => {
  const d = dokumen("d02")
  const hasil = validasiMetadata({ ...mentahDokumen(d, "ZZZ-1"), judul: " ", tanggal: "2026-02-31" }, kunciAction)
  assert.ok(!hasil.ok)
  assert.deepEqual(Object.keys(hasil.galat).sort(), ["action", "judul", "tanggal"])
})

const daftarApi = [
  { id: "a01", key: "ATL-118" },
  { id: "a14", key: "SNJ-305" },
  { id: "a05", key: "LTR-210" },
]

test("relasi action: semua id dipertahankan otomatis selama daftar memuat atau gagal, id tak dikenal bisa dilepas begitu daftar siap", () => {
  const ids = ["a01", "a99", "a14"]
  assert.deepEqual(relasiActionAwal(ids, daftarApi), { teks: "ATL-118, SNJ-305", dipertahankan: [], takDikenal: ["a99"] })
  assert.deepEqual(relasiActionAwal(ids, null), { teks: "", dipertahankan: ids, takDikenal: [] })
  assert.deepEqual(relasiActionAwal([], daftarApi), { teks: "", dipertahankan: [], takDikenal: [] })
  assert.deepEqual(relasiActionAwal(ids, []), { teks: "", dipertahankan: [], takDikenal: ids })

  const d = { ...dokumen("d02"), actionIds: ids }
  const awal = relasiActionAwal(ids, daftarApi)
  const tanpaUbah = validasiMetadata(mentahDokumen(d, awal.teks), daftarApi, d)
  assert.ok(tanpaUbah.ok)
  assert.deepEqual([...tanpaUbah.nilai.actionIds].sort(), ["a01", "a14", "a99"])
  assert.deepEqual(ubahMetadata(d, tanpaUbah.nilai).actionIds.length, 3)

  const apiGagal = relasiActionAwal(ids, null)
  const saatGagal = validasiMetadata({ ...mentahDokumen(d, apiGagal.teks), judul: "Judul lain" }, [], d)
  assert.ok(saatGagal.ok)
  assert.deepEqual(saatGagal.nilai.actionIds, ids)
  assert.equal(ubahMetadata(d, saatGagal.nilai).judul, "Judul lain")
})

test("relasi action: id tak dikenal hanya hilang bila pengguna melepasnya setelah daftar siap, tidak saat memuat atau gagal", () => {
  const ids = ["a01", "a99", "a14", "a98"]
  const d = { ...dokumen("d02"), actionIds: ids }
  const tanpa = (dilepas: readonly string[]) => ({
    actionIds: ids.filter((id) => !dilepas.includes(id)),
    rapatIds: d.rapatIds,
  })

  const memuatAtauGagal = relasiActionAwal(ids, null)
  assert.deepEqual(memuatAtauGagal.takDikenal, [])
  const saatGagal = validasiMetadata({ ...mentahDokumen(d, memuatAtauGagal.teks), judul: "Judul lain" }, [], tanpa([]))
  assert.ok(saatGagal.ok)
  assert.deepEqual(saatGagal.nilai.actionIds, ids)

  const siap = relasiActionAwal(ids, daftarApi)
  assert.deepEqual(siap.dipertahankan, [])
  assert.deepEqual(siap.takDikenal, ["a99", "a98"])
  const utuh = validasiMetadata(mentahDokumen(d, siap.teks), daftarApi, tanpa([]))
  assert.ok(utuh.ok)
  assert.deepEqual(utuh.nilai.actionIds, ["a01", "a14", "a99", "a98"])
  const lepasSatu = validasiMetadata(mentahDokumen(d, siap.teks), daftarApi, tanpa(["a99"]))
  assert.ok(lepasSatu.ok)
  assert.deepEqual(lepasSatu.nilai.actionIds, ["a01", "a14", "a98"])
  const lepasSemua = validasiMetadata(mentahDokumen(d, siap.teks), daftarApi, tanpa(siap.takDikenal))
  assert.ok(lepasSemua.ok)
  assert.deepEqual(lepasSemua.nilai.actionIds, ["a01", "a14"])

  const siapKosong = relasiActionAwal(ids, [])
  assert.deepEqual(siapKosong.takDikenal, ids)
  const kosongDilepas = validasiMetadata(mentahDokumen(d, siapKosong.teks), [], tanpa(ids))
  assert.ok(kosongDilepas.ok)
  assert.deepEqual(kosongDilepas.nilai.actionIds, [])
})

test("relasi action: relasi yang dikenal bisa dilepas atau ditambah, yang tak dikenal tetap, kunci salah ditolak", () => {
  const ids = ["a01", "a99", "a14"]
  const d = { ...dokumen("d02"), actionIds: ids }
  const lepas = validasiMetadata(mentahDokumen(d, "ATL-118"), daftarApi, d)
  assert.ok(lepas.ok)
  assert.deepEqual(lepas.nilai.actionIds, ["a01", "a99"])
  const tambah = validasiMetadata(mentahDokumen(d, "ATL-118, snj-305, LTR-210"), daftarApi, d)
  assert.ok(tambah.ok)
  assert.deepEqual(tambah.nilai.actionIds, ["a01", "a14", "a05", "a99"])
  const salah = validasiMetadata(mentahDokumen(d, "ATL-118, XYZ-1"), daftarApi, d)
  assert.ok(!salah.ok)
  assert.match(salah.galat.action ?? "", /XYZ-1/)
  const kosong = validasiMetadata(mentahDokumen(d, ""), daftarApi, d)
  assert.ok(kosong.ok)
  assert.deepEqual(kosong.nilai.actionIds, ["a99"])
})

const dua = [
  { id: "a01", key: "ATL-118" },
  { id: "a14", key: "ATL-118" },
  { id: "a30", key: "ATL-118" },
  { id: "a05", key: "LTR-210" },
]

test("relasi action: dua action berkunci sama tetap menunjuk id yang tersimpan, bukan yang pertama cocok", () => {
  const d = { ...dokumen("d04"), actionIds: ["a14"] }
  const awal = relasiActionAwal(d.actionIds, dua)
  assert.equal(awal.teks, "ATL-118")
  const tanpaUbah = validasiMetadata({ ...mentahDokumen(d, awal.teks), nomor: "NOMOR-BARU" }, dua, d)
  assert.ok(tanpaUbah.ok)
  assert.deepEqual(tanpaUbah.nilai.actionIds, ["a14"])
  assert.deepEqual(ubahMetadata(d, tanpaUbah.nilai).actionIds, ["a14"])

  const ganda = { ...dokumen("d04"), actionIds: ["a30", "a01"] }
  const teksGanda = relasiActionAwal(ganda.actionIds, dua).teks
  assert.equal(teksGanda, "ATL-118, ATL-118")
  const utuh = validasiMetadata(mentahDokumen(ganda, teksGanda), dua, ganda)
  assert.ok(utuh.ok)
  assert.deepEqual(utuh.nilai.actionIds, ["a30", "a01"])

  const lepasSatu = validasiMetadata(mentahDokumen(ganda, "ATL-118"), dua, ganda)
  assert.ok(!lepasSatu.ok)
  assert.match(lepasSatu.galat.action ?? "", /ATL-118.*a01.*a14.*a30/)
  const lepasDenganId = validasiMetadata(mentahDokumen(ganda, "a30"), dua, ganda)
  assert.ok(lepasDenganId.ok)
  assert.deepEqual(lepasDenganId.nilai.actionIds, ["a30"])

  const tambah = validasiMetadata(mentahDokumen(d, "ATL-118, LTR-210"), dua, d)
  assert.ok(tambah.ok)
  assert.deepEqual(tambah.nilai.actionIds, ["a14", "a05"])
})

const duaBerjudul = dua.map((a) => ({ ...a, judul: `Judul ${a.id}` }))

test("relasi action: kunci yang dipakai beberapa action dilaporkan di bidang, bukan dipilihkan yang pertama", () => {
  const baru = petakanKunciAction("atl-118", dua)
  assert.deepEqual(
    baru.ambigu.map((a) => [a.kunci, a.kandidat.map((c) => c.id)]),
    [["ATL-118", ["a01", "a14", "a30"]]],
  )
  const tanpaRelasi = validasiMetadata(mentahDokumen(dokumen("d04"), "ATL-118"), duaBerjudul)
  assert.ok(!tanpaRelasi.ok)
  assert.match(tanpaRelasi.galat.action ?? "", /ATL-118.*a01 “Judul a01”, a14 “Judul a14”, a30 “Judul a30”.*id action/)
  assert.deepEqual(Object.keys(tanpaRelasi.galat), ["action"])

  const sebagian = validasiMetadata(mentahDokumen(dokumen("d04"), "ATL-118, atl-118"), dua)
  assert.ok(!sebagian.ok)
  const tambahSatu = { ...dokumen("d04"), actionIds: ["a14"] }
  assert.ok(!validasiMetadata(mentahDokumen(tambahSatu, "ATL-118, ATL-118"), dua, tambahSatu).ok)
  const dengan = validasiMetadata(mentahDokumen(dokumen("d04"), "ATL-118, ZZZ-1"), dua)
  assert.ok(!dengan.ok)
  assert.match(dengan.galat.action ?? "", /ZZZ-1.*ATL-118/)
})

test("relasi action: id action memilih satu dari kunci kembar, kunci ditulis sebanyak action memilih semuanya", () => {
  const pilih = (teks: string) => petakanKunciAction(teks, dua)
  assert.deepEqual(pilih("a30"), { ids: ["a30"], tidakDikenal: [], ambigu: [] })
  assert.deepEqual(pilih("A30, LTR-210"), { ids: ["a30", "a05"], tidakDikenal: [], ambigu: [] })
  assert.deepEqual(pilih("ATL-118, atl-118, ATL-118"), { ids: ["a01", "a14", "a30"], tidakDikenal: [], ambigu: [] })
  assert.deepEqual(pilih("a30, ATL-118, ATL-118"), { ids: ["a30", "a01", "a14"], tidakDikenal: [], ambigu: [] })
  assert.equal(pilih("ATL-118, a30").ambigu.length, 1)
  assert.deepEqual(pilih("LTR-210, ltr-210"), { ids: ["a05"], tidakDikenal: [], ambigu: [] })
  assert.deepEqual(pilih("ZZZ-1, ZZZ-1, LTR-210"), { ids: ["a05"], tidakDikenal: ["ZZZ-1"], ambigu: [] })
  assert.deepEqual(pilih("a99"), { ids: [], tidakDikenal: ["A99"], ambigu: [] })
  const tersimpan = petakanKunciAction("ATL-118", dua, ["a14"])
  assert.deepEqual(tersimpan, { ids: ["a14"], tidakDikenal: [], ambigu: [] })
})

test("ubah metadata: relasi rapat yang tidak tampil di formulir dipertahankan", () => {
  const d = { ...dokumen("d02"), rapatIds: ["m5", "m4", "m9"] }
  const tanpaUbah = validasiMetadata(mentahDokumen(d, ""), [], d)
  assert.ok(tanpaUbah.ok)
  assert.deepEqual(tanpaUbah.nilai.rapatIds, ["m5", "m4", "m9"])
  const ganti = validasiMetadata({ ...mentahDokumen(d, ""), rapatId: "m2" }, [], d)
  assert.ok(ganti.ok)
  assert.deepEqual(ganti.nilai.rapatIds, ["m2", "m4", "m9"])
  const sama = validasiMetadata({ ...mentahDokumen(d, ""), rapatId: "m4" }, [], d)
  assert.ok(sama.ok)
  assert.deepEqual(sama.nilai.rapatIds, ["m4", "m9"])
  const lepas = validasiMetadata({ ...mentahDokumen(d, ""), rapatId: null }, [], d)
  assert.ok(lepas.ok)
  assert.deepEqual(lepas.nilai.rapatIds, ["m4", "m9"])
  const impor = validasiMetadata({ ...mentahDokumen(d, ""), rapatId: "m1" }, [])
  assert.ok(impor.ok)
  assert.deepEqual(impor.nilai.rapatIds, ["m1"])
})

test("metadata: judul, nomor, dan tiap pihak dibatasi panjangnya dan menolak karakter kontrol", () => {
  const d = dokumen("d02")
  const galat = (ubah: Partial<MetadataMentah>) => {
    const hasil = validasiMetadata({ ...mentahDokumen(d, ""), ...ubah }, [])
    assert.ok(!hasil.ok, JSON.stringify(ubah))
    return hasil.galat
  }
  const tepat = validasiMetadata(
    {
      ...mentahDokumen(d, ""),
      nomor: "n".repeat(BATAS_METADATA.nomor),
      pihak: Array.from({ length: BATAS_METADATA.jumlahPihak }, () => "p".repeat(BATAS_METADATA.pihak)).join(", "),
    },
    [],
  )
  assert.ok(tepat.ok)

  assert.match(galat({ nomor: "n".repeat(BATAS_METADATA.nomor + 1) }).nomor ?? "", /maksimal 60/)
  assert.match(galat({ nomor: "n".repeat(100_000) }).nomor ?? "", /maksimal 60/)
  assert.match(galat({ pihak: "p".repeat(BATAS_METADATA.pihak + 1) }).pihak ?? "", /maksimal 80/)
  assert.match(galat({ pihak: `ok, ${"p".repeat(100_002)}` }).pihak ?? "", /maksimal 80/)
  assert.match(
    galat({ pihak: Array.from({ length: BATAS_METADATA.jumlahPihak + 1 }, (_, i) => `p${i}`).join(", ") }).pihak ?? "",
    /maksimal 20 butir/,
  )
  for (const sisip of ["\u0000", "\t", "\u007f", "\u0085"]) {
    assert.match(galat({ nomor: `a${sisip}b` }).nomor ?? "", /karakter kontrol/, JSON.stringify(sisip))
    assert.match(galat({ pihak: `Holding, a${sisip}b` }).pihak ?? "", /karakter kontrol/, JSON.stringify(sisip))
    if (sisip !== "\t") {
      assert.match(galat({ judul: `a${sisip}b` }).judul ?? "", /karakter kontrol/, JSON.stringify(sisip))
    }
  }
  assert.deepEqual(Object.keys(galat({ nomor: "x".repeat(61), pihak: "y".repeat(81), judul: "" })).sort(), [
    "judul",
    "nomor",
    "pihak",
  ])
})

test("tulisCatatan menolak isi dengan CR atau ruang kosong di tepi tanpa menulis berkas", () => {
  const catatan = sahkan(mentahCatatan)
  for (const isi of ["a\rb", "a\r\nb", " isi", "isi ", "isi\n", "\nisi", "\tisi"]) {
    const hasil = tulisCatatan({ ...catatan, isi })
    assert.ok(!hasil.ok, JSON.stringify(isi))
    assert.match(hasil.galat.isi ?? "", /baris baru biasa/, JSON.stringify(isi))
    assert.ok(!("teks" in hasil))
  }
  assert.ok(tulisCatatan({ ...catatan, isi: "a\nb" }).ok)
})

const dengan = (isiFrontMatter: string) =>
  `---\njudul: Lama\ntanggal: 2026-11-01\nkeputusan: Lama\n${isiFrontMatter}---\n\nisi lama\n`

const simpanDari = async (isi: string, ubah: Partial<CatatanMentah>) => {
  const path = "knowledge/mom/lama.md"
  return simpanCatatan(
    [{ id: "n01", path, isi, sha256: await sha256Hex(isi) }],
    [{ path, isi }],
    dariBerkas(isi, ubah),
    "n01",
  )
}

test("sunting catatan: baris lanjutan milik kunci yang dikenal menolak penyuntingan, tidak dipindah ke kunci lain", async () => {
  for (const isi of [
    dengan("sumber:\n  - d01\n  - a02\n"),
    dengan("sumber: d01\n  - a02\n"),
    dengan("alasan: satu\n  lanjutan alasan\n"),
  ]) {
    const hasil = await simpanDari(isi, { judul: "Baru" })
    assert.ok(!hasil.ok && hasil.alasan === "tidak-terbaca", isi)
    assert.equal(hasil.path, "knowledge/mom/lama.md")
    assert.match(hasil.pesan, /baris lanjutan di bawah “(sumber|alasan)”/i)
  }
})

test("sunting catatan: baris lanjutan milik kunci lain tetap menempel pada kuncinya", async () => {
  const isi = dengan("tags:\n  - mom\n  - holding\nsumber: d01\n# komentar\naliases: [x]\n")
  const hasil = await simpanDari(isi, { judul: "Baru" })
  assert.ok(hasil.ok)
  assert.equal(
    hasil.indeks[0]!.isi,
    "---\njudul: Baru\ntanggal: 2026-11-01\nkeputusan: Lama\nsumber: d01\ntags:\n  - mom\n  - holding\n# komentar\naliases: [x]\n---\n\nisi lama\n",
  )
})

test("sunting catatan: butir daftar bertitik dua di bawah kunci yang dikenal menolak penyuntingan, di bawah kunci lain tetap menempel", async () => {
  for (const isi of [
    dengan("sumber:\n  - https://contoh.example/a\n  - d01\n"),
    dengan("sumber:\n- d01: lampiran\n"),
    dengan("alasan: satu\n  rinci: dua\n"),
  ]) {
    const hasil = await simpanDari(isi, { judul: "Baru" })
    assert.ok(!hasil.ok && hasil.alasan === "tidak-terbaca", isi)
  }
  const aman = await simpanDari(dengan("tags:\n  - mom: a\n  - b\nsumber: d01\nmeta:\n  lain: x\n"), { judul: "Baru" })
  assert.ok(aman.ok)
  assert.equal(
    aman.indeks[0]!.isi,
    "---\njudul: Baru\ntanggal: 2026-11-01\nkeputusan: Lama\nsumber: d01\ntags:\n  - mom: a\n  - b\nmeta:\n  lain: x\n---\n\nisi lama\n",
  )
})

test("sunting catatan: baris lanjutan bernama seperti kunci formulir di bawah kunci lain menolak penyuntingan, sebelum atau sesudah kunci aslinya", async () => {
  const sesudah = (kunci: string, nilai: string) => dengan(`meta:\n  ${kunci}: ${nilai}\n`)
  const sebelum = (kunci: string, nilai: string) =>
    `---\nmeta:\n  ${kunci}: ${nilai}\njudul: Lama\ntanggal: 2026-11-01\nkeputusan: Lama\n---\n\nisi lama\n`
  for (const [kunci, nilai] of [
    ["judul", "Lain"],
    ["tanggal", "2026-11-02"],
    ["keputusan", "Lain"],
    ["alasan", "Lain"],
    ["pic", "laksmi"],
    ["sumber", "d01"],
  ] as const) {
    for (const isi of [sesudah(kunci, nilai), sebelum(kunci, nilai)]) {
      const cek = periksaBisaDisunting(isi)
      assert.ok(!cek.ok, isi)
      assert.match(cek.pesan, /baris lanjutan di bawah “meta”/i, isi)
      const hasil = await simpanDari(isi, { judul: "Baru" })
      assert.ok(!hasil.ok && hasil.alasan === "tidak-terbaca", isi)
    }
  }
  const huruf = periksaBisaDisunting(dengan("meta:\n  Judul : Lain\n"))
  assert.ok(!huruf.ok)
  assert.match(huruf.pesan, /“meta”/)
  assert.ok(periksaBisaDisunting(dengan("meta:\n  lain: x\n")).ok)
})

test("uraiCatatan: baris berindentasi di bawah kunci lain bukan bidang catatan, sebelum atau sesudah kunci aslinya", () => {
  const bungkus = (frontMatter: string) => `---\n${frontMatter}---\n\nisi\n`
  const dasar = "tanggal: 2026-11-01\nkeputusan: Asli\n"
  for (const [kunci, nilai] of [
    ["judul", "Lain"],
    ["tanggal", "2026-11-02"],
    ["keputusan", "Lain"],
    ["alasan", "Lain"],
    ["pic", "laksmi"],
    ["sumber", "d01"],
  ] as const) {
    for (const indentasi of ["  ", "\t", " "]) {
      const sesudah = uraiCatatan(bungkus(`judul: A\n${dasar}meta:\n${indentasi}${kunci}: ${nilai}\n`))
      const sebelum = uraiCatatan(bungkus(`meta:\n${indentasi}${kunci}: ${nilai}\njudul: A\n${dasar}`))
      for (const hasil of [sesudah, sebelum]) {
        assert.ok(hasil.ok, kunci)
        assert.deepEqual(
          { judul: hasil.catatan.judul, tanggal: hasil.catatan.tanggal, keputusan: hasil.catatan.keputusan },
          { judul: "A", tanggal: "2026-11-01", keputusan: "Asli" },
          kunci,
        )
        assert.equal(hasil.catatan.alasan, "", kunci)
        assert.equal(hasil.catatan.pic, "", kunci)
        assert.deepEqual(hasil.catatan.sumber, [], kunci)
      }
    }
  }
  const tanpaJudulAsli = uraiCatatan(bungkus(`meta:\n  judul: Lain\n${dasar}`))
  assert.ok(!tanpaJudulAsli.ok && /Judul belum diisi/.test(tanpaJudulAsli.alasan))
})

test("periksaBisaDisunting: pemetaan bersusun yang membentang beberapa baris ditolak, yang utuh tetap menempel", async () => {
  const sebelum = (alir: string) =>
    `---\n${alir}judul: Lama\ntanggal: 2026-11-01\nkeputusan: Lama\n---\n\nisi lama\n`
  for (const isi of [
    dengan("meta: {\njudul: Lain }\n"),
    dengan("meta: {\n  a: 1,\njudul: Lain }\n"),
    dengan("meta: [a,\nsumber: d01]\n"),
    dengan("meta: {a: {b: 1,\nkeputusan: Lain }}\n"),
    sebelum("meta: {\njudul: Lain }\n"),
    sebelum("meta: {\ntanggal: 2026-11-02 }\n"),
  ]) {
    const cek = periksaBisaDisunting(isi)
    assert.ok(!cek.ok, isi)
    assert.match(cek.pesan, /baris lanjutan di bawah “meta”/i, isi)
    const hasil = await simpanDari(isi, { judul: "Baru" })
    assert.ok(!hasil.ok && hasil.alasan === "tidak-terbaca", isi)
  }
  assert.deepEqual(periksaBisaDisunting(dengan("meta: {a: 1}\n")), { ok: true, baris: ["meta: {a: 1}"] })
  assert.deepEqual(periksaBisaDisunting(dengan('meta: "{ judul: x"\n')), { ok: true, baris: ['meta: "{ judul: x"'] })
  const utuh = await simpanDari(dengan("tags: [a,\n  b]\nsumber: d01\nmeta: {\n  c: 1 }\n"), { judul: "Baru" })
  assert.ok(utuh.ok)
  assert.equal(
    utuh.indeks[0]!.isi,
    "---\njudul: Baru\ntanggal: 2026-11-01\nkeputusan: Lama\nsumber: d01\ntags: [a,\n  b]\nmeta: {\n  c: 1 }\n---\n\nisi lama\n",
  )
})

test("catatanSama: tanpa ubahan dan hanya spasi sama, perubahan nyata atau isian tak sah berbeda", () => {
  const dasar = mentahDariCatatan(urai(catatanTerindeks[1]!.isi))
  assert.ok(catatanSama(dasar, dasar))
  assert.ok(
    catatanSama(dasar, {
      ...dasar,
      judul: `  ${dasar.judul} `,
      keputusan: `${dasar.keputusan}\t`,
      alasan: ` ${dasar.alasan}`,
      pic: `${dasar.pic}  `,
      sumber: dasar.sumber.replace(/, /g, " ;  "),
      isi: `\n${dasar.isi.replace(/\n/g, "\r\n")}\n\n`,
    }),
  )
  const berubah: Partial<CatatanMentah>[] = [
    { judul: `${dasar.judul} 2` },
    { tanggal: "2026-11-28" },
    { keputusan: `${dasar.keputusan}.` },
    { alasan: "" },
    { pic: "" },
    { sumber: "d01" },
    { sumber: `${dasar.sumber}, d01` },
    { isi: `${dasar.isi}\n\ntambahan` },
  ]
  for (const ubah of berubah) {
    assert.ok(!catatanSama(dasar, { ...dasar, ...ubah }), JSON.stringify(ubah))
  }
  assert.ok(!catatanSama(dasar, { ...dasar, judul: "  " }))
  assert.ok(!catatanSama(dasar, { ...dasar, tanggal: "" }))
  assert.ok(!catatanSama({ ...dasar, judul: "" }, dasar))
  const diubahLaluKembali = { ...dasar, alasan: "sementara" }
  assert.ok(!catatanSama(dasar, diubahLaluKembali))
  assert.ok(catatanSama(dasar, { ...diubahLaluKembali, alasan: dasar.alasan }))
})

test("metadataSama: hasil yang sama dengan dokumen tidak berubah, spasi dan urutan relasi saja sama, perubahan nyata berbeda", () => {
  const d = dokumen("d02")
  const awal = relasiActionAwal(d.actionIds, daftarApi)
  const nilaiDari = (
    ubah: Partial<MetadataMentah> = {},
    dilepas: readonly string[] = [],
    mentah = { ...mentahDokumen(d, awal.teks), ...ubah },
  ) => {
    const hasil = validasiMetadata(
      mentah,
      daftarApi,
      { actionIds: d.actionIds.filter((id) => !dilepas.includes(id)), rapatIds: d.rapatIds },
    )
    assert.ok(hasil.ok, JSON.stringify(hasil))
    return hasil.nilai
  }

  assert.ok(metadataSama(d, nilaiDari()))
  assert.ok(
    metadataSama(
      d,
      nilaiDari({
        judul: `  ${d.judul.replace(/ /g, "   ")}  `,
        nomor: ` ${d.nomor} `,
        pihak: ` ${d.pihak.join(" ;  ")} ,`,
        actionKeys: ` ${awal.teks.replace(", ", " ;  ")} `,
      }),
    ),
  )
  assert.ok(metadataSama(d, nilaiDari({ actionKeys: "SNJ-305, ATL-118" })))
  const berubah: Partial<MetadataMentah>[] = [
    { judul: `${d.judul} 2` },
    { kategori: "laporan" },
    { nomor: "" },
    { nomor: "NOMOR-BARU" },
    { tanggal: "2026-11-28" },
    { pihak: `${d.pihak.join(", ")}, Pihak Baru` },
    { pihak: "" },
    { projectId: "atlas" },
    { picId: null },
    { rapatId: "m1" },
    { rapatId: null },
    { actionKeys: "ATL-118" },
    { actionKeys: `${awal.teks}, LTR-210` },
  ]
  for (const ubah of berubah) {
    assert.ok(!metadataSama(d, nilaiDari(ubah)), JSON.stringify(ubah))
  }

  const dTakDikenal = { ...d, actionIds: ["a01", "a99", "a14"] }
  const awalTakDikenal = relasiActionAwal(dTakDikenal.actionIds, daftarApi)
  assert.deepEqual(awalTakDikenal.takDikenal, ["a99"])
  const hasilTakDikenal = (dilepas: readonly string[]) => {
    const hasil = validasiMetadata(
      mentahDokumen(dTakDikenal, awalTakDikenal.teks),
      daftarApi,
      { actionIds: dTakDikenal.actionIds.filter((id) => !dilepas.includes(id)), rapatIds: dTakDikenal.rapatIds },
    )
    assert.ok(hasil.ok)
    return hasil.nilai
  }
  assert.ok(metadataSama(dTakDikenal, hasilTakDikenal([])))
  assert.ok(!metadataSama(dTakDikenal, hasilTakDikenal(["a99"])))
})

test("periksaBisaDisunting: file yang bisa ditulis ulang lolos, yang tak terbaca atau punya baris lanjutan ditolak dengan alasan sebelum diisi", () => {
  const sah = periksaBisaDisunting(dengan("tags:\n  - mom\nsumber: d01\n"))
  assert.deepEqual(sah, { ok: true, baris: ["tags:", "  - mom"] })
  const lanjutan = periksaBisaDisunting(dengan("sumber:\n  - d01\n  - a02\n"))
  assert.ok(!lanjutan.ok)
  assert.match(lanjutan.pesan, /baris lanjutan di bawah “sumber”/i)
  const rusak = periksaBisaDisunting("# Hanya isi")
  assert.ok(!rusak.ok)
  assert.match(rusak.pesan, /Front matter/)
  for (const c of catatanTerindeks) {
    const hasil = periksaBisaDisunting(c.isi)
    assert.equal(hasil.ok, uraiCatatan(c.isi).ok, c.id)
  }
})

test("catatan: berkas yang ditulis berakhir dengan satu baris baru dan menyimpan tanpa ubahan tidak mengubah checksum berkas vault", async () => {
  const catatan = sahkan(mentahCatatan)
  assert.ok(tulis(catatan).endsWith("- satu\n") && !tulis(catatan).endsWith("\n\n"))
  assert.ok(tulis({ ...catatan, isi: "" }).endsWith("---\n"))
  for (const c of catatanTerindeks) {
    const dibaca = uraiCatatan(c.isi)
    if (!dibaca.ok) continue
    assert.ok(c.isi.endsWith("\n") && !dibaca.catatan.isi.endsWith("\n"), c.id)
    const diDisk = catatanTerindeks.map((x) => ({ path: x.path, isi: x.isi }))
    const hasil = await simpanCatatan(catatanTerindeks, diDisk, dibaca.catatan, c.id)
    assert.ok(hasil.ok, c.id)
    const tanpaBarisKosong = (teks: string) => teks.replace(/^(---\n[\s\S]*?\n---\n)\n/, "$1")
    const ditulis = hasil.indeks.find((x) => x.id === c.id)!.isi
    assert.equal(tanpaBarisKosong(ditulis), tanpaBarisKosong(c.isi), c.id)
    assert.ok(ditulis.endsWith("\n"), c.id)
  }
  const kanonik = "---\njudul: Kanonik\ntanggal: 2026-11-01\nkeputusan: K\n---\n\nisi\n"
  const path = "knowledge/mom/kanonik.md"
  const sama = await simpanCatatan(
    [{ id: "n01", path, isi: kanonik, sha256: await sha256Hex(kanonik) }],
    [{ path, isi: kanonik }],
    dariBerkas(kanonik),
    "n01",
  )
  assert.ok(sama.ok)
  assert.equal(sama.indeks[0]!.isi, kanonik)
  assert.equal(sama.sha256, await sha256Hex(kanonik))
})

test("selaraskanIsian: bidang yang tidak diubah ikut versi folder, bidang yang diubah tetap dan dicatat", () => {
  const lama = mentahDariCatatan(urai(catatanTerindeks[1]!.isi))
  const baru = mentahDariCatatan(urai(berkasVaultDiDisk.find((b) => b.path === PATH_N02)!.isi))
  assert.notEqual(lama.keputusan, baru.keputusan)

  const diubah = { ...lama, alasan: "Alasan ketikan pengguna" }
  const hasil = selaraskanIsian(diubah, lama, baru)
  assert.deepEqual(hasil.nilai, { ...baru, alasan: "Alasan ketikan pengguna" })
  assert.deepEqual(hasil.menggantikan, ["alasan"])

  const samaDenganFolder = selaraskanIsian({ ...lama, keputusan: ` ${baru.keputusan} ` }, lama, baru)
  assert.deepEqual(samaDenganFolder.menggantikan, [])
  assert.equal(samaDenganFolder.nilai.keputusan, ` ${baru.keputusan} `)

  const tanpaUbah = selaraskanIsian(lama, lama, baru)
  assert.deepEqual(tanpaUbah, { nilai: baru, menggantikan: [] })

  const hanyaJudul = selaraskanIsian({ ...lama, judul: "Judul baru dari aplikasi" }, lama, baru)
  assert.deepEqual(hanyaJudul, { nilai: { ...baru, judul: "Judul baru dari aplikasi" }, menggantikan: [] })
})

test("sunting catatan: setelah memilih versi di folder, isian yang diselaraskan tidak menimpa perubahan eksternal", async () => {
  const indeks = [...catatanTerindeks]
  const disk = [...berkasVaultDiDisk]
  const dasarLama = mentahDariCatatan(urai(indeks[1]!.isi))
  const diketik = { ...dasarLama, alasan: "Alasan ketikan pengguna" }
  const blok = await simpanCatatan(indeks, disk, sahkan(diketik), "n02")
  assert.ok(!blok.ok && blok.alasan === "konflik")

  const dariFolder = selesaikanKonflik(indeks, disk, PATH_N02, "pakai-folder", blok.sha256Disk)
  const dasarBaru = mentahDariCatatan(urai(dariFolder.indeks[1]!.isi))
  const selaras = selaraskanIsian(diketik, dasarLama, dasarBaru)
  const hasil = await simpanCatatan(dariFolder.indeks, dariFolder.disk, sahkan(selaras.nilai), "n02")
  assert.ok(hasil.ok)
  const tertulis = urai(hasil.disk.find((b) => b.path === PATH_N02)!.isi)
  const dariDisk = urai(berkasVaultDiDisk.find((b) => b.path === PATH_N02)!.isi)
  assert.equal(tertulis.alasan, "Alasan ketikan pengguna")
  assert.equal(tertulis.keputusan, dariDisk.keputusan)
  assert.equal(tertulis.isi.trim(), dariDisk.isi.trim())
})
