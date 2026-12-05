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

export const BATAS_METADATA = { nomor: 60, pihak: 80, jumlahPihak: 20 } as const

const POLA_KONTROL = /[\p{Cc}\u2028\u2029]/u

interface KunciAmbigu {
  kunci: string
  kandidat: readonly { id: string; judul?: string }[]
}

export function petakanKunciAction(
  teks: string,
  daftar: readonly { id: string; key: string; judul?: string }[],
  awal: readonly string[] = [],
): { ids: string[]; tidakDikenal: string[]; ambigu: KunciAmbigu[] } {
  const token = teks.split(/[\s,;]+/).map((s) => s.toUpperCase()).filter((s) => s !== "")
  const cocokKunci = (k: string) => daftar.filter((a) => a.key.toUpperCase() === k)
  const cocokId = (k: string) => daftar.find((a) => a.id.toUpperCase() === k)
  const eksplisit = new Set(
    token.flatMap((k) => (cocokKunci(k).length > 0 ? [] : (cocokId(k)?.id ?? []))),
  )
  const ids: string[] = []
  const tidakDikenal: string[] = []
  const perKunci = new Map<string, string[]>()
  for (const k of token) {
    const cocok = cocokKunci(k)
    if (cocok.length === 0) {
      const id = cocokId(k)?.id
      if (id === undefined) {
        if (!tidakDikenal.includes(k)) tidakDikenal.push(k)
      } else if (!ids.includes(id)) ids.push(id)
      continue
    }
    const sisa = cocok.filter((a) => !ids.includes(a.id) && !eksplisit.has(a.id))
    const tersimpan = awal.find((id) => sisa.some((a) => a.id === id))
    const pilih = tersimpan ?? sisa[0]?.id
    if (pilih === undefined) continue
    ids.push(pilih)
    perKunci.set(k, [...(perKunci.get(k) ?? []), pilih])
  }
  const ambigu: KunciAmbigu[] = []
  for (const [kunci, dipilih] of perKunci) {
    const kandidat = cocokKunci(kunci).filter((a) => !eksplisit.has(a.id))
    if (dipilih.length >= kandidat.length) continue
    const tersimpan = awal.filter((id) => kandidat.some((a) => a.id === id))
    if (dipilih.length === tersimpan.length && dipilih.every((id) => tersimpan.includes(id))) continue
    ambigu.push({ kunci, kandidat })
  }
  return { ids, tidakDikenal, ambigu }
}

function galatPihak(pihak: readonly string[]): string | undefined {
  if (pihak.length > BATAS_METADATA.jumlahPihak) {
    return `Pihak terkait maksimal ${BATAS_METADATA.jumlahPihak} butir.`
  }
  if (pihak.some((p) => p.length > BATAS_METADATA.pihak)) {
    return `Tiap pihak maksimal ${BATAS_METADATA.pihak} karakter.`
  }
  if (pihak.some((p) => POLA_KONTROL.test(p))) {
    return "Pihak terkait tidak boleh memuat karakter kontrol."
  }
  return undefined
}

export function validasiMetadata(
  mentah: MetadataMentah,
  actions: readonly { id: string; key: string; judul?: string }[],
  awal: { actionIds: readonly string[]; rapatIds: readonly string[] } = {
    actionIds: [],
    rapatIds: [],
  },
):
  | { ok: true; nilai: NilaiMetadata }
  | { ok: false; galat: Partial<Record<BidangMetadata, string>> } {
  const galat: Partial<Record<BidangMetadata, string>> = {}
  const judul = mentah.judul.trim().replace(/\s+/g, " ")
  if (judul === "") galat.judul = "Judul wajib diisi."
  else if (judul.length > BATAS_JUDUL) {
    galat.judul = `Judul maksimal ${BATAS_JUDUL} karakter.`
  } else if (POLA_KONTROL.test(judul)) {
    galat.judul = "Judul tidak boleh memuat karakter kontrol."
  }
  const nomor = mentah.nomor.trim()
  if (nomor.length > BATAS_METADATA.nomor) {
    galat.nomor = `Nomor dokumen maksimal ${BATAS_METADATA.nomor} karakter.`
  } else if (POLA_KONTROL.test(nomor)) {
    galat.nomor = "Nomor dokumen tidak boleh memuat karakter kontrol."
  }
  const pihak = mentah.pihak
    .split(/[,;]+/)
    .map((p) => p.trim())
    .filter((p) => p !== "")
  const galatDaftarPihak = galatPihak(pihak)
  if (galatDaftarPihak) galat.pihak = galatDaftarPihak
  const tanggal = parseTanggalInput(mentah.tanggal)
  if (tanggal === null) galat.tanggal = "Tanggal dokumen wajib diisi dengan tanggal yang valid."
  const kunci = petakanKunciAction(mentah.actionKeys, actions, awal.actionIds)
  const galatAction = [
    ...(kunci.tidakDikenal.length > 0
      ? [`Kunci tidak dikenal: ${kunci.tidakDikenal.join(", ")}. Periksa di Action Tracker.`]
      : []),
    ...kunci.ambigu.map(
      ({ kunci: k, kandidat }) =>
        `Kunci ${k} dipakai beberapa action: ${kandidat.map((a) => (a.judul ? `${a.id} “${a.judul}”` : a.id)).join(", ")}. Tulis id action (mis. ${kandidat[0]!.id}) untuk memilih.`,
    ),
  ].join(" ")
  if (galatAction !== "") galat.action = galatAction
  if (Object.keys(galat).length > 0 || tanggal === null) return { ok: false, galat }

  return {
    ok: true,
    nilai: {
      judul,
      kategori: mentah.kategori,
      nomor: nomor === "" ? null : nomor,
      tanggal,
      pihak,
      projectId: mentah.projectId,
      picId: mentah.picId,
      rapatIds: [
        ...(mentah.rapatId ? [mentah.rapatId] : []),
        ...awal.rapatIds.slice(1).filter((id) => id !== mentah.rapatId),
      ],
      actionIds: [
        ...kunci.ids,
        ...awal.actionIds.filter((id) => !actions.some((a) => a.id === id)),
      ],
    },
  }
}

export function relasiActionAwal(
  ids: readonly string[],
  daftar: readonly { id: string; key: string }[] | null,
): { teks: string; dipertahankan: string[]; takDikenal: string[] } {
  if (daftar === null) return { teks: "", dipertahankan: [...ids], takDikenal: [] }
  return {
    teks: ids.flatMap((id) => daftar.find((a) => a.id === id)?.key ?? []).join(", "),
    dipertahankan: [],
    takDikenal: ids.filter((id) => !daftar.some((a) => a.id === id)),
  }
}

export function ubahMetadata(dokumen: Dokumen, nilai: NilaiMetadata): Dokumen {
  return {
    ...dokumen,
    judul: nilai.judul,
    kategori: nilai.kategori,
    nomor: nilai.nomor,
    tanggal: nilai.tanggal,
    pihak: nilai.pihak,
    projectId: nilai.projectId,
    picId: nilai.picId,
    rapatIds: nilai.rapatIds,
    actionIds: nilai.actionIds,
  }
}

export function metadataSama(dokumen: Dokumen, nilai: NilaiMetadata): boolean {
  const urutanSama = (a: readonly string[], b: readonly string[]) =>
    a.length === b.length && a.every((butir, i) => butir === b[i])
  return (
    dokumen.judul === nilai.judul &&
    dokumen.kategori === nilai.kategori &&
    dokumen.nomor === nilai.nomor &&
    dokumen.tanggal === nilai.tanggal &&
    dokumen.projectId === nilai.projectId &&
    dokumen.picId === nilai.picId &&
    urutanSama(dokumen.pihak, nilai.pihak) &&
    urutanSama(dokumen.rapatIds, nilai.rapatIds) &&
    dokumen.actionIds.length === nilai.actionIds.length &&
    dokumen.actionIds.every((id) => nilai.actionIds.includes(id))
  )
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
    if (titik <= 0 || /^\s/.test(baris)) continue
    medan[baris.slice(0, titik).trim().toLowerCase()] = baris
      .slice(titik + 1)
      .trim()
  }
  const sisa = teks.slice(akhir + 4)
  const isi = sisa.replace(/^[^\n]*\n?/, "").replace(/^\n+/, "").replace(/\n$/, "")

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

export const BATAS_CATATAN = {
  judul: BATAS_JUDUL,
  keputusan: 300,
  alasan: 500,
  pic: 60,
  sumber: 80,
  jumlahSumber: 20,
  isi: 20_000,
} as const

export const FOLDER_CATATAN = "knowledge/keputusan"

const KUNCI_CATATAN = ["judul", "tanggal", "keputusan", "alasan", "pic", "sumber"]

export interface CatatanMentah {
  judul: string
  tanggal: string
  keputusan: string
  alasan: string
  pic: string
  sumber: string
  isi: string
}

export type GalatCatatan = Partial<Record<BidangCatatan, string>>

function galatBaris(
  nilai: string,
  label: string,
  batas: number,
  wajib: boolean,
): string | undefined {
  if (POLA_KONTROL.test(nilai)) {
    return `${label} harus satu baris, tanpa baris baru atau karakter kontrol.`
  }
  if (nilai !== nilai.trim()) return `${label} tidak boleh diawali atau diakhiri spasi.`
  if (wajib && nilai === "") return `${label} wajib diisi.`
  if (nilai.length > batas) return `${label} maksimal ${formatAngka(batas)} karakter.`
  return undefined
}

function galatSumber(sumber: readonly string[]): string | undefined {
  if (sumber.length > BATAS_CATATAN.jumlahSumber) {
    return `Sumber maksimal ${BATAS_CATATAN.jumlahSumber} butir.`
  }
  const terlihat = new Set<string>()
  for (const butir of sumber) {
    if (/[,;]/.test(butir)) {
      return `Sumber “${butir}” tidak boleh memuat koma atau titik koma; keduanya memisahkan butir.`
    }
    const galat = galatBaris(butir, "Sumber", BATAS_CATATAN.sumber, true)
    if (galat) return galat
    if (terlihat.has(butir)) return `Sumber “${butir}” ditulis dua kali.`
    terlihat.add(butir)
  }
  return undefined
}

export function tulisCatatan(
  catatan: CatatanUrai,
  barisLain: readonly string[] = [],
): { ok: true; teks: string } | { ok: false; galat: GalatCatatan } {
  const galat: GalatCatatan = {}
  const tulis = (bidang: BidangCatatan, pesan: string | undefined) => {
    if (pesan) galat[bidang] = pesan
  }
  tulis("judul", galatBaris(catatan.judul, "Judul", BATAS_CATATAN.judul, true))
  tulis(
    "tanggal",
    parseTanggalInput(catatan.tanggal) === null
      ? "Tanggal catatan wajib diisi dengan tanggal yang valid."
      : undefined,
  )
  tulis("keputusan", galatBaris(catatan.keputusan, "Keputusan", BATAS_CATATAN.keputusan, true))
  tulis("alasan", galatBaris(catatan.alasan, "Alasan", BATAS_CATATAN.alasan, false))
  tulis("pic", galatBaris(catatan.pic, "PIC", BATAS_CATATAN.pic, false))
  tulis("sumber", galatSumber(catatan.sumber))
  tulis(
    "isi",
    catatan.isi.includes("\r") || catatan.isi !== catatan.isi.trim()
      ? "Isi harus memakai baris baru biasa dan tidak diawali atau diakhiri ruang kosong."
      : catatan.isi.length > BATAS_CATATAN.isi
        ? `Isi maksimal ${formatAngka(BATAS_CATATAN.isi)} karakter.`
        : undefined,
  )
  if (Object.keys(galat).length > 0) return { ok: false, galat }

  const frontMatter = [
    "---",
    `judul: ${catatan.judul}`,
    `tanggal: ${catatan.tanggal}`,
    `keputusan: ${catatan.keputusan}`,
    ...(catatan.alasan === "" ? [] : [`alasan: ${catatan.alasan}`]),
    ...(catatan.pic === "" ? [] : [`pic: ${catatan.pic}`]),
    ...(catatan.sumber.length === 0 ? [] : [`sumber: ${catatan.sumber.join(", ")}`]),
    ...barisLain,
    "---",
  ].join("\n")
  return {
    ok: true,
    teks: catatan.isi === "" ? `${frontMatter}\n` : `${frontMatter}\n\n${catatan.isi}\n`,
  }
}

export const mentahDariCatatan = (catatan: CatatanUrai): CatatanMentah => ({
  ...catatan,
  sumber: catatan.sumber.join(", "),
})

const BIDANG_CATATAN: readonly BidangCatatan[] = [
  "judul",
  "tanggal",
  "keputusan",
  "alasan",
  "pic",
  "sumber",
  "isi",
]

export function selaraskanIsian(
  nilai: CatatanMentah,
  dasarLama: CatatanMentah,
  dasarBaru: CatatanMentah,
): { nilai: CatatanMentah; menggantikan: BidangCatatan[] } {
  const hasil = { ...nilai }
  const menggantikan: BidangCatatan[] = []
  for (const bidang of BIDANG_CATATAN) {
    if (nilai[bidang] === dasarLama[bidang]) hasil[bidang] = dasarBaru[bidang]
    else if (
      dasarBaru[bidang] !== dasarLama[bidang] &&
      nilai[bidang].trim() !== dasarBaru[bidang].trim()
    ) {
      menggantikan.push(bidang)
    }
  }
  return { nilai: hasil, menggantikan }
}

export function validasiCatatan(
  mentah: CatatanMentah,
): { ok: true; catatan: CatatanUrai } | { ok: false; galat: GalatCatatan } {
  const catatan: CatatanUrai = {
    judul: mentah.judul.trim(),
    tanggal: mentah.tanggal,
    keputusan: mentah.keputusan.trim(),
    alasan: mentah.alasan.trim(),
    pic: mentah.pic.trim(),
    sumber: mentah.sumber
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter((s) => s !== ""),
    isi: mentah.isi.replace(/\r\n?/g, "\n").trim(),
  }
  const hasil = tulisCatatan(catatan)
  return hasil.ok ? { ok: true, catatan } : hasil
}

export function catatanSama(dasar: CatatanMentah, nilai: CatatanMentah): boolean {
  const lama = validasiCatatan(dasar)
  const baru = validasiCatatan(nilai)
  return lama.ok && baru.ok && bidangBerubah(lama.catatan, baru.catatan).length === 0
}

export function slugJudul(judul: string): string {
  const slug = judul
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+/, "")
    .slice(0, 60)
    .replace(/-+$/, "")
  return slug === "" ? "catatan" : slug
}

export function pathCatatanBaru(
  tanggal: string,
  judul: string,
  terpakai: Iterable<string>,
): string {
  const dipakai = new Set(Array.from(terpakai, (path) => path.toLowerCase()))
  const dasar = `${FOLDER_CATATAN}/${tanggal}-${slugJudul(judul)}`
  let path = `${dasar}.md`
  for (let n = 2; dipakai.has(path); n++) path = `${dasar}-${n}.md`
  return path
}

const POLA_LANJUTAN = /^(\s|-(\s|$))/

const kurungTerbuka = (teks: string) => {
  const polos = teks.replace(/"[^"]*"|'[^']*'/g, "")
  return (polos.match(/[{[]/g)?.length ?? 0) - (polos.match(/[}\]]/g)?.length ?? 0)
}

function barisLainFrontMatter(
  isiBerkas: string,
): { ok: true; baris: string[] } | { ok: false; pesan: string } {
  const teks = isiBerkas.replace(/\r\n?/g, "\n")
  const baris: string[] = []
  let induk = ""
  let terbuka = 0
  for (const b of teks.slice(4, teks.indexOf("\n---", 3)).split("\n")) {
    if (b.trim() === "") continue
    if (b.trimStart().startsWith("#")) {
      baris.push(b)
      continue
    }
    const titik = b.indexOf(":")
    const kunci = titik > 0 ? b.slice(0, titik).trim().toLowerCase() : ""
    const lanjutan = terbuka > 0 || titik <= 0 || POLA_LANJUTAN.test(b)
    if (!lanjutan) induk = kunci
    const nilai = lanjutan ? b : b.slice(titik + 1).trim()
    terbuka =
      terbuka > 0 || /^[{[]/.test(nilai) ? Math.max(0, terbuka + kurungTerbuka(nilai)) : 0
    const milikFormulir = KUNCI_CATATAN.includes(kunci)
    if (milikFormulir && !lanjutan) continue
    if (lanjutan && (milikFormulir || KUNCI_CATATAN.includes(induk))) {
      return {
        ok: false,
        pesan: `Baris lanjutan di bawah “${induk || kunci}” tidak bisa ditulis ulang formulir tanpa mengubah artinya.`,
      }
    }
    baris.push(b)
  }
  return { ok: true, baris }
}

export function periksaBisaDisunting(
  isiBerkas: string,
): { ok: true; baris: string[] } | { ok: false; pesan: string } {
  const urai = uraiCatatan(isiBerkas)
  return urai.ok ? barisLainFrontMatter(isiBerkas) : { ok: false, pesan: urai.alasan }
}

export type HasilSimpanCatatan =
  | {
      ok: true
      id: string
      path: string
      sha256: string
      indeks: CatatanTerindeks[]
      disk: BerkasVault[]
    }
  | { ok: false; alasan: "galat"; galat: GalatCatatan }
  | { ok: false; alasan: "tidak-terbaca"; path: string; pesan: string }
  | { ok: false; alasan: "hilang"; path: string }
  | { ok: false; alasan: "konflik"; path: string; sha256Disk: string }

export async function simpanCatatan(
  indeks: readonly CatatanTerindeks[],
  disk: readonly BerkasVault[],
  catatan: CatatanUrai,
  id?: string,
): Promise<HasilSimpanCatatan> {
  const terindeks = indeks.find((c) => c.id === id)

  const lain = terindeks ? periksaBisaDisunting(terindeks.isi) : null
  if (terindeks && lain && !lain.ok) {
    return { ok: false, alasan: "tidak-terbaca", path: terindeks.path, pesan: lain.pesan }
  }
  const ditulis = tulisCatatan(catatan, lain?.ok ? lain.baris : [])
  if (!ditulis.ok) return { ok: false, alasan: "galat", galat: ditulis.galat }

  if (!terindeks) {
    const baru = {
      id: idCatatanBerikut(indeks),
      path: pathCatatanBaru(catatan.tanggal, catatan.judul, [
        ...indeks.map((c) => c.path),
        ...disk.map((b) => b.path),
      ]),
      isi: ditulis.teks,
      sha256: await sha256Hex(ditulis.teks),
    }
    return {
      ok: true,
      id: baru.id,
      path: baru.path,
      sha256: baru.sha256,
      indeks: [...indeks, baru],
      disk: [...disk, { path: baru.path, isi: baru.isi }],
    }
  }

  const berkas = disk.find((b) => b.path === terindeks.path)
  if (!berkas) return { ok: false, alasan: "hilang", path: terindeks.path }
  const sha256Disk = await sha256Hex(berkas.isi)
  if (sha256Disk.toLowerCase() !== terindeks.sha256.toLowerCase()) {
    return { ok: false, alasan: "konflik", path: terindeks.path, sha256Disk }
  }
  const sha256 = await sha256Hex(ditulis.teks)
  return {
    ok: true,
    id: terindeks.id,
    path: terindeks.path,
    sha256,
    indeks: indeks.map((c) =>
      c.id === terindeks.id ? { ...c, isi: ditulis.teks, sha256 } : c,
    ),
    disk: disk.map((b) => (b.path === terindeks.path ? { ...b, isi: ditulis.teks } : b)),
  }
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
