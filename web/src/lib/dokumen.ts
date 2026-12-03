import { people, type PersonId } from "../fixtures/people.ts"
import { projects, type ProjectId } from "../fixtures/projects.ts"
import type {
  BerkasVault,
  CatatanTerindeks,
  Dokumen,
  KategoriDokumen,
  VersiDokumen,
} from "../fixtures/documents.ts"
import { formatAngka, formatTanggal } from "./format.ts"
import { parseTanggalInput, tanggalDariKunci } from "./tanggal.ts"
import type { JenisDokumen, KegagalanViewer } from "./viewer.ts"

export const KATEGORI: readonly KategoriDokumen[] = [
  "mom",
  "kontrak-karyawan",
  "quotation",
  "invoice",
  "laporan",
  "lainnya",
]

export const kategoriLabel: Record<KategoriDokumen, string> = {
  mom: "MoM",
  "kontrak-karyawan": "Kontrak karyawan",
  quotation: "Quotation",
  invoice: "Invoice",
  laporan: "Laporan",
  lainnya: "Lainnya",
}

export const LABEL_LINTAS_PROYEK = "Lintas proyek"

export function namaProyek(projectId: ProjectId | null): string {
  if (projectId === null) return LABEL_LINTAS_PROYEK
  return projects.find((p) => p.id === projectId)?.singkat ?? projectId
}

export function namaPic(id: string | null): string {
  if (id === null) return ""
  return people.find((p) => p.id === id)?.nama ?? id
}

export async function sha256Hex(
  data: ArrayBuffer | ArrayBufferView | string,
): Promise<string> {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data
  const hasil = await globalThis.crypto.subtle.digest(
    "SHA-256",
    bytes as BufferSource,
  )
  return Array.from(new Uint8Array(hasil), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("")
}

export function formatUkuran(byte: number): string {
  if (byte < 1000) return `${formatAngka(byte)} B`
  if (byte < 1_000_000) return `${formatAngka(byte / 1000, 1)} KB`
  return `${formatAngka(byte / 1_000_000, 1)} MB`
}

export function versiTerbaru(dokumen: Dokumen): VersiDokumen {
  return dokumen.versi.reduce((a, b) => (b.nomor > a.nomor ? b : a))
}

export interface BerkasImpor {
  namaFile: string
  ukuranByte: number
  sha256: string
  src: string
  jenis: JenisDokumen
}

export type HasilPeriksaImpor =
  | { jenis: "duplikat"; dokumen: Dokumen; versi: VersiDokumen }
  | { jenis: "nama-sama"; dokumen: Dokumen; versi: VersiDokumen }
  | { jenis: "baru" }

const normalNama = (nama: string) => nama.normalize("NFC").trim().toLowerCase()

export function periksaImpor(
  berkas: Pick<BerkasImpor, "namaFile" | "sha256">,
  daftar: readonly Dokumen[],
): HasilPeriksaImpor {
  const sha = berkas.sha256.toLowerCase()
  for (const dokumen of daftar) {
    const versi = dokumen.versi.find((v) => v.sha256.toLowerCase() === sha)
    if (versi) return { jenis: "duplikat", dokumen, versi }
  }

  const nama = normalNama(berkas.namaFile)
  let terbaik: { dokumen: Dokumen; versi: VersiDokumen } | null = null
  for (const dokumen of daftar) {
    for (const versi of dokumen.versi) {
      if (normalNama(versi.namaFile) !== nama) continue
      if (!terbaik || versi.diimporPada > terbaik.versi.diimporPada) {
        terbaik = { dokumen, versi }
      }
    }
  }
  return terbaik ? { jenis: "nama-sama", ...terbaik } : { jenis: "baru" }
}

export function bersihkanNamaFile(nama: string): string {
  const dasar = nama.split(/[\\/]/).pop() ?? ""
  const bersih = dasar
    .normalize("NFC")
    .replace(/[\u0000-\u001f<>:"|?*]/g, "")
    .replace(/^\.+/, "")
    .trim()
  return bersih === "" ? "berkas" : bersih
}

export function pathArsip(
  dokumenId: string,
  nomor: number,
  namaFile: string,
): string {
  return `documents/${dokumenId}/v${nomor}/${bersihkanNamaFile(namaFile)}`
}

export function idDokumenBerikut(daftar: readonly Dokumen[]): string {
  const terbesar = daftar.reduce((maks, d) => {
    const cocok = /^d(\d+)$/.exec(d.id)
    return cocok ? Math.max(maks, Number(cocok[1])) : maks
  }, 0)
  return `d${String(terbesar + 1).padStart(2, "0")}`
}

function buatVersi(
  dokumenId: string,
  nomor: number,
  berkas: BerkasImpor,
  sekarang: Date | string,
): VersiDokumen {
  return {
    nomor,
    namaFile: bersihkanNamaFile(berkas.namaFile),
    ukuranByte: berkas.ukuranByte,
    sha256: berkas.sha256.toLowerCase(),
    diimporPada: new Date(sekarang).toISOString(),
    pathArsip: pathArsip(dokumenId, nomor, berkas.namaFile),
    jenis: berkas.jenis,
    src: berkas.src,
    dirujukLaporanFinal: [],
  }
}

export type BidangMetadata =
  | "judul"
  | "tanggal"
  | "nomor"
  | "pihak"
  | "action"

export interface MetadataMentah {
  judul: string
  kategori: KategoriDokumen
  nomor: string
  tanggal: string
  pihak: string
  projectId: ProjectId | null
  picId: PersonId | null
  rapatId: string | null
  actionKeys: string
}

export interface NilaiMetadata {
  judul: string
  kategori: KategoriDokumen
  nomor: string | null
  tanggal: string
  pihak: string[]
  projectId: ProjectId | null
  picId: PersonId | null
  rapatIds: string[]
  actionIds: string[]
}

export const BATAS_JUDUL = 120

export function petakanKunciAction(
  teks: string,
  daftar: readonly { id: string; key: string }[],
): { ids: string[]; tidakDikenal: string[] } {
  const kunci = Array.from(
    new Set(
      teks
        .split(/[\s,;]+/)
        .map((k) => k.trim().toUpperCase())
        .filter((k) => k !== ""),
    ),
  )
  const ids: string[] = []
  const tidakDikenal: string[] = []
  for (const k of kunci) {
    const action = daftar.find((a) => a.key.toUpperCase() === k)
    if (action) ids.push(action.id)
    else tidakDikenal.push(k)
  }
  return { ids, tidakDikenal }
}

export function validasiMetadata(
  mentah: MetadataMentah,
  actions: readonly { id: string; key: string }[],
):
  | { ok: true; nilai: NilaiMetadata }
  | { ok: false; galat: Partial<Record<BidangMetadata, string>> } {
  const galat: Partial<Record<BidangMetadata, string>> = {}
  const judul = mentah.judul.trim().replace(/\s+/g, " ")
  if (judul === "") galat.judul = "Judul wajib diisi."
  else if (judul.length > BATAS_JUDUL) {
    galat.judul = `Judul maksimal ${BATAS_JUDUL} karakter.`
  }
  const tanggal = parseTanggalInput(mentah.tanggal)
  if (tanggal === null) galat.tanggal = "Tanggal dokumen wajib diisi dengan tanggal yang valid."
  const kunci = petakanKunciAction(mentah.actionKeys, actions)
  if (kunci.tidakDikenal.length > 0) {
    galat.action = `Kunci tidak dikenal: ${kunci.tidakDikenal.join(", ")}. Periksa di Action Tracker.`
  }
  if (Object.keys(galat).length > 0 || tanggal === null) return { ok: false, galat }

  const nomor = mentah.nomor.trim()
  return {
    ok: true,
    nilai: {
      judul,
      kategori: mentah.kategori,
      nomor: nomor === "" ? null : nomor,
      tanggal,
      pihak: mentah.pihak
        .split(/[,;]+/)
        .map((p) => p.trim())
        .filter((p) => p !== ""),
      projectId: mentah.projectId,
      picId: mentah.picId,
      rapatIds: mentah.rapatId ? [mentah.rapatId] : [],
      actionIds: kunci.ids,
    },
  }
}

export function buatDokumen(
  daftar: readonly Dokumen[],
  nilai: NilaiMetadata,
  berkas: BerkasImpor,
  sekarang: Date | string,
): Dokumen {
  const id = idDokumenBerikut(daftar)
  return {
    id,
    judul: nilai.judul,
    kategori: nilai.kategori,
    nomor: nilai.nomor,
    tanggal: nilai.tanggal,
    pihak: nilai.pihak,
    projectId: nilai.projectId,
    picId: nilai.picId,
    rapatIds: nilai.rapatIds,
    actionIds: nilai.actionIds,
    versi: [buatVersi(id, 1, berkas, sekarang)],
  }
}

export function tambahVersi(
  dokumen: Dokumen,
  berkas: BerkasImpor,
  sekarang: Date | string,
): Dokumen {
  const nomor = Math.max(...dokumen.versi.map((v) => v.nomor)) + 1
  return {
    ...dokumen,
    versi: [...dokumen.versi, buatVersi(dokumen.id, nomor, berkas, sekarang)],
  }
}

export type HasilHapusVersi =
  | { ok: true; dokumen: Dokumen }
  | { ok: false; alasan: string }

export function bolehHapusVersi(
  dokumen: Dokumen,
  nomor: number,
): { boleh: true } | { boleh: false; alasan: string } {
  const versi = dokumen.versi.find((v) => v.nomor === nomor)
  if (!versi) return { boleh: false, alasan: "Versi tidak ditemukan." }
  if (versi.dirujukLaporanFinal.length > 0) {
    return {
      boleh: false,
      alasan: `Versi ${nomor} dirujuk laporan final (${versi.dirujukLaporanFinal.join(", ")}) dan harus dipertahankan.`,
    }
  }
  if (dokumen.versi.length === 1) {
    return {
      boleh: false,
      alasan: "Satu-satunya versi dokumen tidak bisa dihapus.",
    }
  }
  return { boleh: true }
}

export function hapusVersi(dokumen: Dokumen, nomor: number): HasilHapusVersi {
  const periksa = bolehHapusVersi(dokumen, nomor)
  if (!periksa.boleh) return { ok: false, alasan: periksa.alasan }
  return {
    ok: true,
    dokumen: { ...dokumen, versi: dokumen.versi.filter((v) => v.nomor !== nomor) },
  }
}

export function terapkanKegagalan(
  dokumen: Dokumen,
  nomor: number,
  kegagalan: KegagalanViewer,
): Dokumen {
  return {
    ...dokumen,
    versi: dokumen.versi.map((v) =>
      v.nomor === nomor && v.kegagalan !== kegagalan ? { ...v, kegagalan } : v,
    ),
  }
}

export interface PropsViewer {
  src: string
  namaFile: string
  jenis: JenisDokumen
  pratinjauPdfSrc?: string
  kegagalan?: KegagalanViewer
}

export function propsViewer(versi: VersiDokumen): PropsViewer {
  return {
    src: versi.src,
    namaFile: versi.namaFile,
    jenis: versi.jenis,
    ...(versi.pratinjauPdfSrc ? { pratinjauPdfSrc: versi.pratinjauPdfSrc } : {}),
    ...(versi.kegagalan ? { kegagalan: versi.kegagalan } : {}),
  }
}

export function teksCari(dokumen: Dokumen): string {
  return [
    dokumen.judul,
    dokumen.nomor ?? "",
    kategoriLabel[dokumen.kategori],
    dokumen.tanggal,
    formatTanggal(tanggalDariKunci(dokumen.tanggal)),
    ...dokumen.pihak,
    namaProyek(dokumen.projectId),
    dokumen.picId ? namaPic(dokumen.picId) : "",
    ...dokumen.versi.map((v) => v.namaFile),
  ]
    .filter((bagian) => bagian !== "")
    .join(" ")
}

export const kunciKategori = (dokumen: Dokumen): string => kategoriLabel[dokumen.kategori]

export const kunciProyek = (dokumen: Dokumen): string => namaProyek(dokumen.projectId)

export const opsiKategori: readonly string[] = KATEGORI.map((k) => kategoriLabel[k])

export const opsiProyek: readonly string[] = [
  ...projects.map((p) => p.singkat),
  LABEL_LINTAS_PROYEK,
]

export interface CatatanUrai {
  judul: string
  tanggal: string
  keputusan: string
  alasan: string
  pic: string
  sumber: string[]
  isi: string
}

export type HasilUrai =
  | { ok: true; catatan: CatatanUrai }
  | { ok: false; alasan: string }

export function uraiCatatan(isiBerkas: string): HasilUrai {
  const teks = isiBerkas.replace(/\r\n?/g, "\n")
  if (!teks.startsWith("---\n")) {
    return { ok: false, alasan: "Front matter tidak ditemukan di awal file." }
  }
  const akhir = teks.indexOf("\n---", 3)
  if (akhir === -1) {
    return { ok: false, alasan: "Front matter tidak ditutup dengan ---." }
  }
  const medan: Record<string, string> = {}
  for (const baris of teks.slice(4, akhir).split("\n")) {
    const titik = baris.indexOf(":")
    if (titik <= 0) continue
    medan[baris.slice(0, titik).trim().toLowerCase()] = baris
      .slice(titik + 1)
      .trim()
  }
  const sisa = teks.slice(akhir + 4)
  const isi = sisa.replace(/^[^\n]*\n?/, "").replace(/^\n+/, "")

  const judul = medan.judul ?? ""
  const keputusan = medan.keputusan ?? ""
  if (judul === "") return { ok: false, alasan: "Judul belum diisi di front matter." }
  if (keputusan === "") {
    return { ok: false, alasan: "Keputusan belum diisi di front matter." }
  }
  const tanggal = parseTanggalInput(medan.tanggal ?? "")
  if (tanggal === null) {
    return { ok: false, alasan: "Tanggal harus berformat YYYY-MM-DD." }
  }
  return {
    ok: true,
    catatan: {
      judul,
      tanggal,
      keputusan,
      alasan: medan.alasan ?? "",
      pic: medan.pic ?? "",
      sumber: (medan.sumber ?? "")
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter((s) => s !== ""),
      isi,
    },
  }
}

export type JenisSumber = "dokumen" | "action" | "laporan" | "rapat"

export function tautanSumber(
  ref: string,
): { jenis: JenisSumber; href: string; id: string } | null {
  const id = ref.trim()
  if (/^d\d+$/.test(id)) return { jenis: "dokumen", href: `/dokumen?id=${id}`, id }
  if (/^a\d+$/.test(id)) return { jenis: "action", href: `/actions?id=${id}`, id }
  if (/^lap-\d{4}-\d{2}-\d{2}$/.test(id)) {
    return { jenis: "laporan", href: `/laporan?id=${id}`, id }
  }
  if (/^m\d+$/.test(id)) return { jenis: "rapat", href: `/kalender?id=${id}`, id }
  return null
}

export interface Cuplikan {
  sebelum: string
  cocok: string
  sesudah: string
}

export interface CatatanDalamIndeks {
  id: string
  catatan: CatatanUrai
}

export interface HasilCariCatatan {
  id: string
  cuplikan: Cuplikan | null
}

function teksPolos(isi: string): string {
  return isi
    .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
}

const adalahHurufAtauAngka = (karakter: string | undefined) =>
  karakter !== undefined && /[\p{L}\p{N}]/u.test(karakter)

function cariAwalKata(teks: string, kata: string): number {
  if (!adalahHurufAtauAngka(kata[0])) return teks.indexOf(kata)
  const angkaSaja = /^\p{N}+$/u.test(kata)
  for (let i = teks.indexOf(kata); i !== -1; i = teks.indexOf(kata, i + 1)) {
    if (adalahHurufAtauAngka(teks[i - 1])) continue
    if (angkaSaja && adalahHurufAtauAngka(teks[i + kata.length])) continue
    return i
  }
  return -1
}

function buatCuplikan(isi: string, kata: readonly string[]): Cuplikan | null {
  const polos = teksPolos(isi)
  const kecil = polos.toLowerCase()
  let posisi = -1
  let panjang = 0
  for (const k of kata) {
    const i = cariAwalKata(kecil, k)
    if (i !== -1 && (posisi === -1 || i < posisi)) {
      posisi = i
      panjang = k.length
    }
  }
  if (posisi === -1) return null
  const mulai = Math.max(0, posisi - 40)
  const selesai = Math.min(polos.length, posisi + panjang + 60)
  return {
    sebelum: `${mulai > 0 ? "…" : ""}${polos.slice(mulai, posisi)}`,
    cocok: polos.slice(posisi, posisi + panjang),
    sesudah: `${polos.slice(posisi + panjang, selesai)}${selesai < polos.length ? "…" : ""}`,
  }
}

export function cariCatatan(
  daftar: readonly CatatanDalamIndeks[],
  kueri: string,
): HasilCariCatatan[] {
  const kata = kueri.toLowerCase().split(/\s+/).filter((k) => k !== "")
  if (kata.length === 0) return daftar.map(({ id }) => ({ id, cuplikan: null }))

  const hasil: HasilCariCatatan[] = []
  for (const { id, catatan } of daftar) {
    const gudang = [
      catatan.judul,
      catatan.tanggal,
      formatTanggal(tanggalDariKunci(catatan.tanggal)),
      catatan.keputusan,
      catatan.alasan,
      namaPic(catatan.pic),
      ...catatan.sumber,
      teksPolos(catatan.isi),
    ]
      .join("\n")
      .toLowerCase()
    if (kata.every((k) => cariAwalKata(gudang, k) !== -1)) {
      hasil.push({ id, cuplikan: buatCuplikan(catatan.isi, kata) })
    }
  }
  return hasil
}

export interface BerkasDisk {
  path: string
  sha256: string
}

export interface HasilPindai {
  sama: string[]
  berubah: string[]
  hilang: string[]
  baru: string[]
}

const adalahCatatanMd = (path: string) =>
  path.endsWith(".md") && path.split("/").every((bagian) => !bagian.startsWith("."))

export function pindaiVault(
  indeks: readonly Pick<CatatanTerindeks, "path" | "sha256">[],
  disk: readonly BerkasDisk[],
): HasilPindai {
  const diDisk = new Map(
    disk.filter((b) => adalahCatatanMd(b.path)).map((b) => [b.path, b.sha256]),
  )
  const hasil: HasilPindai = { sama: [], berubah: [], hilang: [], baru: [] }
  const terindeks = new Set<string>()
  for (const catatan of indeks) {
    terindeks.add(catatan.path)
    const sha = diDisk.get(catatan.path)
    if (sha === undefined) hasil.hilang.push(catatan.path)
    else if (sha.toLowerCase() === catatan.sha256.toLowerCase()) {
      hasil.sama.push(catatan.path)
    } else hasil.berubah.push(catatan.path)
  }
  for (const path of diDisk.keys()) {
    if (!terindeks.has(path)) hasil.baru.push(path)
  }
  return hasil
}

export function idCatatanBerikut(indeks: readonly { id: string }[]): string {
  const terbesar = indeks.reduce((maks, c) => {
    const cocok = /^n(\d+)$/.exec(c.id)
    return cocok ? Math.max(maks, Number(cocok[1])) : maks
  }, 0)
  return `n${String(terbesar + 1).padStart(2, "0")}`
}

export function indeksKanBaru(
  indeks: readonly CatatanTerindeks[],
  berkas: readonly { path: string; isi: string; sha256: string }[],
): CatatanTerindeks[] {
  const hasil = [...indeks]
  for (const b of berkas) {
    hasil.push({
      id: idCatatanBerikut(hasil),
      path: b.path,
      isi: b.isi,
      sha256: b.sha256,
    })
  }
  return hasil
}

export type PilihanKonflik = "pakai-folder" | "pakai-aplikasi"

export function selesaikanKonflik(
  indeks: readonly CatatanTerindeks[],
  disk: readonly BerkasVault[],
  path: string,
  pilihan: PilihanKonflik,
  sha256DiDisk: string,
): { indeks: CatatanTerindeks[]; disk: BerkasVault[] } {
  const terindeks = indeks.find((c) => c.path === path)
  const berkas = disk.find((b) => b.path === path)
  if (!terindeks || !berkas) return { indeks: [...indeks], disk: [...disk] }

  if (pilihan === "pakai-folder") {
    return {
      indeks: indeks.map((c) =>
        c.path === path ? { ...c, isi: berkas.isi, sha256: sha256DiDisk } : c,
      ),
      disk: [...disk],
    }
  }
  return {
    indeks: [...indeks],
    disk: disk.map((b) => (b.path === path ? { ...b, isi: terindeks.isi } : b)),
  }
}

export type BidangCatatan =
  | "judul"
  | "tanggal"
  | "keputusan"
  | "alasan"
  | "pic"
  | "sumber"
  | "isi"

export function bidangBerubah(a: CatatanUrai, b: CatatanUrai): BidangCatatan[] {
  const bidang: BidangCatatan[] = []
  if (a.judul !== b.judul) bidang.push("judul")
  if (a.tanggal !== b.tanggal) bidang.push("tanggal")
  if (a.keputusan !== b.keputusan) bidang.push("keputusan")
  if (a.alasan !== b.alasan) bidang.push("alasan")
  if (a.pic !== b.pic) bidang.push("pic")
  if (a.sumber.join(",") !== b.sumber.join(",")) bidang.push("sumber")
  if (a.isi !== b.isi) bidang.push("isi")
  return bidang
}

export interface BarisBeda {
  jenis: "sama" | "hapus" | "tambah"
  teks: string
}

export function bedaBaris(lama: string, baru: string): BarisBeda[] {
  const a = lama.split("\n")
  const b = baru.split("\n")
  const lcs: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  )
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i]![j] =
        a[i] === b[j]
          ? lcs[i + 1]![j + 1]! + 1
          : Math.max(lcs[i + 1]![j]!, lcs[i]![j + 1]!)
    }
  }
  const hasil: BarisBeda[] = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      hasil.push({ jenis: "sama", teks: a[i]! })
      i++
      j++
    } else if (lcs[i + 1]![j]! >= lcs[i]![j + 1]!) {
      hasil.push({ jenis: "hapus", teks: a[i++]! })
    } else {
      hasil.push({ jenis: "tambah", teks: b[j++]! })
    }
  }
  while (i < a.length) hasil.push({ jenis: "hapus", teks: a[i++]! })
  while (j < b.length) hasil.push({ jenis: "tambah", teks: b[j++]! })
  return hasil
}

export type InlineMd =
  | { t: "teks"; v: string }
  | { t: "tebal"; v: InlineMd[] }
  | { t: "miring"; v: InlineMd[] }
  | { t: "kode"; v: string }
  | { t: "tautan"; href: string; v: InlineMd[] }

export type BlokMd =
  | { t: "judul"; level: 1 | 2 | 3; isi: InlineMd[] }
  | { t: "paragraf"; isi: InlineMd[] }
  | { t: "daftar"; berurutan: boolean; butir: InlineMd[][] }
  | { t: "kutipan"; isi: InlineMd[] }
  | { t: "kode-blok"; isi: string }
  | { t: "pemisah" }

export function hrefInternalAman(href: string): boolean {
  return /^\/(?!\/)[A-Za-z0-9\-._~/?=&%#]*$/.test(href)
}

const HURUF_ANGKA = /[A-Za-z0-9]/

export function uraiInline(s: string): InlineMd[] {
  const hasil: InlineMd[] = []
  let teks = ""
  const dorong = () => {
    if (teks !== "") {
      hasil.push({ t: "teks", v: teks })
      teks = ""
    }
  }
  let i = 0
  while (i < s.length) {
    const c = s[i]!
    if (c === "\\" && i + 1 < s.length && "\\`*_[]()#<>-".includes(s[i + 1]!)) {
      teks += s[i + 1]
      i += 2
      continue
    }
    if (c === "`") {
      const j = s.indexOf("`", i + 1)
      if (j > i + 1) {
        dorong()
        hasil.push({ t: "kode", v: s.slice(i + 1, j) })
        i = j + 1
        continue
      }
    }
    if (s.startsWith("**", i)) {
      const j = s.indexOf("**", i + 2)
      if (j > i + 2) {
        dorong()
        hasil.push({ t: "tebal", v: uraiInline(s.slice(i + 2, j)) })
        i = j + 2
        continue
      }
    }
    if ((c === "*" || c === "_") && i + 1 < s.length && s[i + 1] !== " ") {
      const sebelum = i === 0 ? " " : s[i - 1]!
      if (c === "*" || !HURUF_ANGKA.test(sebelum)) {
        let j = s.indexOf(c, i + 1)
        while (
          j !== -1 &&
          (s[j - 1] === " " || (c === "_" && HURUF_ANGKA.test(s[j + 1] ?? " ")))
        ) {
          j = s.indexOf(c, j + 1)
        }
        if (j > i + 1) {
          dorong()
          hasil.push({ t: "miring", v: uraiInline(s.slice(i + 1, j)) })
          i = j + 1
          continue
        }
      }
    }
    if (s.startsWith("[[", i)) {
      const j = s.indexOf("]]", i + 2)
      if (j > i + 2) {
        teks += s.slice(i + 2, j).split("|").pop() ?? ""
        i = j + 2
        continue
      }
    }
    if (c === "[") {
      const cocok = /^\[([^\]]+)\]\(([^)\s]*)\)/.exec(s.slice(i))
      if (cocok) {
        const [semua, label = "", href = ""] = cocok
        dorong()
        if (hrefInternalAman(href)) {
          hasil.push({ t: "tautan", href, v: uraiInline(label) })
        } else {
          hasil.push({ t: "teks", v: href === "" ? label : `${label} (${href})` })
        }
        i += semua.length
        continue
      }
    }
    teks += c
    i++
  }
  dorong()
  return hasil
}

const POLA_BUTIR = /^\s*[-*+]\s+(.*)$/
const POLA_BUTIR_BERURUT = /^\s*\d+[.)]\s+(.*)$/
const POLA_PEMISAH = /^\s*(-{3,}|\*{3,}|_{3,})\s*$/
const POLA_JUDUL = /^(#{1,6})\s+(.+?)\s*$/

function awalBlok(baris: string): boolean {
  return (
    POLA_JUDUL.test(baris) ||
    POLA_PEMISAH.test(baris) ||
    POLA_BUTIR.test(baris) ||
    POLA_BUTIR_BERURUT.test(baris) ||
    /^>/.test(baris) ||
    /^```/.test(baris)
  )
}

export function uraiMarkdown(isi: string): BlokMd[] {
  const baris = isi.replace(/\r\n?/g, "\n").split("\n")
  const hasil: BlokMd[] = []
  let paragraf: string[] = []
  const tutupParagraf = () => {
    if (paragraf.length > 0) {
      hasil.push({ t: "paragraf", isi: uraiInline(paragraf.join(" ")) })
      paragraf = []
    }
  }

  let i = 0
  while (i < baris.length) {
    const b = baris[i]!
    if (/^\s*$/.test(b)) {
      tutupParagraf()
      i++
      continue
    }
    if (/^```/.test(b)) {
      tutupParagraf()
      const kode: string[] = []
      i++
      while (i < baris.length && !/^```/.test(baris[i]!)) kode.push(baris[i++]!)
      i++
      hasil.push({ t: "kode-blok", isi: kode.join("\n") })
      continue
    }
    const judul = POLA_JUDUL.exec(b)
    if (judul) {
      tutupParagraf()
      const level = Math.min(judul[1]!.length, 3) as 1 | 2 | 3
      hasil.push({ t: "judul", level, isi: uraiInline(judul[2]!) })
      i++
      continue
    }
    if (POLA_PEMISAH.test(b)) {
      tutupParagraf()
      hasil.push({ t: "pemisah" })
      i++
      continue
    }
    const butir = POLA_BUTIR.test(b)
    if (butir || POLA_BUTIR_BERURUT.test(b)) {
      tutupParagraf()
      const pola = butir ? POLA_BUTIR : POLA_BUTIR_BERURUT
      const daftar: string[] = []
      while (i < baris.length) {
        const isiButir = pola.exec(baris[i]!)
        if (isiButir) {
          daftar.push(isiButir[1]!)
          i++
        } else if (/^\s{2,}\S/.test(baris[i]!) && daftar.length > 0) {
          daftar[daftar.length - 1] += ` ${baris[i]!.trim()}`
          i++
        } else break
      }
      hasil.push({
        t: "daftar",
        berurutan: !butir,
        butir: daftar.map(uraiInline),
      })
      continue
    }
    if (/^>/.test(b)) {
      tutupParagraf()
      const kutipan: string[] = []
      while (i < baris.length && /^>/.test(baris[i]!)) {
        kutipan.push(baris[i]!.replace(/^>\s?/, ""))
        i++
      }
      hasil.push({ t: "kutipan", isi: uraiInline(kutipan.join(" ").trim()) })
      continue
    }
    paragraf.push(b.trim())
    i++
    while (i < baris.length && !/^\s*$/.test(baris[i]!) && !awalBlok(baris[i]!)) {
      paragraf.push(baris[i]!.trim())
      i++
    }
    tutupParagraf()
  }
  tutupParagraf()
  return hasil
}
