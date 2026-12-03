export type JenisDokumen = "pdf" | "spreadsheet" | "presentasi" | "lainnya"

export type KegagalanViewer =
  | "berpassword"
  | "konversi-gagal"
  | "libreoffice-belum-terpasang"
  | "format-belum-didukung"

export type AlasanFallback = KegagalanViewer | "pratinjau-belum-ada"

export type RencanaTampilan =
  | { tampilan: "pdf" }
  | { tampilan: "pdf-pratinjau" }
  | { tampilan: "spreadsheet" }
  | { tampilan: "fallback"; alasan: AlasanFallback }

const ekstensiJenis: Record<string, JenisDokumen> = {
  pdf: "pdf",
  xls: "spreadsheet",
  xlsx: "spreadsheet",
  csv: "spreadsheet",
  ppt: "presentasi",
  pptx: "presentasi",
}

export function ekstensiDariNamaFile(namaFile: string): string {
  const titik = namaFile.lastIndexOf(".")
  if (titik <= 0 || titik === namaFile.length - 1) return ""
  return namaFile.slice(titik + 1).toLowerCase()
}

export function jenisDariNamaFile(namaFile: string): JenisDokumen {
  return ekstensiJenis[ekstensiDariNamaFile(namaFile)] ?? "lainnya"
}

export function tentukanTampilan(masukan: {
  jenis: JenisDokumen
  kegagalan?: KegagalanViewer
  pratinjauPdfSrc?: string
}): RencanaTampilan {
  if (masukan.kegagalan) return { tampilan: "fallback", alasan: masukan.kegagalan }
  switch (masukan.jenis) {
    case "pdf":
      return { tampilan: "pdf" }
    case "spreadsheet":
      return { tampilan: "spreadsheet" }
    case "presentasi":
      return masukan.pratinjauPdfSrc
        ? { tampilan: "pdf-pratinjau" }
        : { tampilan: "fallback", alasan: "pratinjau-belum-ada" }
    default:
      return { tampilan: "fallback", alasan: "format-belum-didukung" }
  }
}

export function galatBerpassword(galat: unknown): boolean {
  if (typeof galat !== "object" || galat === null) return false
  const { name, message } = galat as { name?: unknown; message?: unknown }
  if (name === "PasswordException") return true
  return typeof message === "string" && /password|encrypted/i.test(message)
}

export const TINGKAT_ZOOM = [50, 75, 100, 125, 150, 200, 300] as const

export function zoomBerikutnya(persen: number, arah: 1 | -1): number {
  const terendah = TINGKAT_ZOOM[0]
  const tertinggi = TINGKAT_ZOOM[TINGKAT_ZOOM.length - 1]
  if (arah === 1) {
    return TINGKAT_ZOOM.find((tingkat) => tingkat > persen) ?? tertinggi
  }
  return [...TINGKAT_ZOOM].reverse().find((tingkat) => tingkat < persen) ?? terendah
}

export function persenLebarHalaman(
  lebarKontainer: number,
  lebarHalamanPdf: number,
  pikselPerSatuan = 96 / 72,
): number {
  if (!(lebarKontainer > 0) || !(lebarHalamanPdf > 0)) return 100
  return Math.round((lebarKontainer / (lebarHalamanPdf * pikselPerSatuan)) * 100)
}

export function parseHalaman(teks: string, total: number): number | null {
  if (!/^\d{1,6}$/.test(teks.trim())) return null
  const nomor = Number(teks)
  return nomor >= 1 && nomor <= total ? nomor : null
}

export interface ItemTeks {
  str: string
  hasEOL?: boolean
}

export interface PotonganKecocokan {
  item: number
  mulai: number
  akhir: number
}

export interface Kecocokan {
  halaman: number
  potongan: PotonganKecocokan[]
}

function huruf(kecil: string): string {
  const hasil = kecil.toLowerCase()
  return hasil.length === kecil.length ? hasil : kecil
}

const SPASI = /\s/

export function cariDiHalaman(
  items: readonly ItemTeks[],
  kueri: string,
  halaman: number,
): Kecocokan[] {
  const cari = Array.from(kueri.trim().replace(/\s+/g, " "), huruf).join("")
  if (!cari) return []

  const karakter: string[] = []
  const asalItem: number[] = []
  const asalOffset: number[] = []
  const tambah = (ch: string, item: number, offset: number) => {
    if (SPASI.test(ch)) {
      if (karakter.length === 0 || karakter[karakter.length - 1] === " ") return
      karakter.push(" ")
    } else {
      karakter.push(huruf(ch))
    }
    asalItem.push(item)
    asalOffset.push(offset)
  }
  items.forEach((item, indeks) => {
    for (let offset = 0; offset < item.str.length; offset++) {
      tambah(item.str[offset], indeks, offset)
    }
    if (item.hasEOL) tambah(" ", -1, 0)
  })

  const teks = karakter.join("")
  const hasil: Kecocokan[] = []
  let dari = 0
  for (;;) {
    const awal = teks.indexOf(cari, dari)
    if (awal === -1) break
    const akhir = awal + cari.length
    const potongan: PotonganKecocokan[] = []
    for (let i = awal; i < akhir; i++) {
      const item = asalItem[i]
      if (item === -1) continue
      const terakhir = potongan[potongan.length - 1]
      if (terakhir && terakhir.item === item) terakhir.akhir = asalOffset[i] + 1
      else potongan.push({ item, mulai: asalOffset[i], akhir: asalOffset[i] + 1 })
    }
    if (potongan.length > 0) hasil.push({ halaman, potongan })
    dari = akhir
  }
  return hasil
}

export const BARIS_PER_LANGKAH = 200
export const KOLOM_MAKS = 100

export function labelKolom(indeks: number): string {
  let sisa = Math.floor(indeks)
  let hasil = ""
  while (sisa >= 0) {
    hasil = String.fromCharCode(65 + (sisa % 26)) + hasil
    sisa = Math.floor(sisa / 26) - 1
  }
  return hasil
}

export function barisDitampilkan(kuota: number, totalBaris: number): number {
  return Math.max(0, Math.min(kuota, totalBaris))
}

export function kuotaBerikut(
  kuota: number,
  totalBaris: number,
  langkah = BARIS_PER_LANGKAH,
): number {
  return Math.min(totalBaris, kuota + langkah)
}

export interface SelSumber {
  t?: string
  v?: unknown
  w?: string
  f?: string
}

export interface TeksSel {
  teks: string
  angka: boolean
  rumusTanpaHasil: boolean
  rumus?: string
}

const KOMA_RIBUAN = /^-?\d{1,3}(,\d{3})+(\.\d+)?$/
const TITIK_DESIMAL = /^-?\d+\.\d+$/

export function keAngkaIndonesia(teks: string): string {
  if (KOMA_RIBUAN.test(teks)) {
    return teks.replace(/[,.]/g, (tanda) => (tanda === "," ? "." : ","))
  }
  if (TITIK_DESIMAL.test(teks)) return teks.replace(".", ",")
  return teks
}

export function teksSel(sel: SelSumber | null | undefined): TeksSel {
  const kosong = { teks: "", angka: false, rumusTanpaHasil: false }
  if (!sel) return kosong
  const rumus = typeof sel.f === "string" && sel.f !== "" ? sel.f : undefined

  if (sel.t === "z") {
    return rumus ? { ...kosong, rumusTanpaHasil: true, rumus } : kosong
  }
  const hasil = (teks: string, angka = false): TeksSel => ({
    teks,
    angka,
    rumusTanpaHasil: false,
    rumus,
  })
  switch (sel.t) {
    case "n":
      return hasil(keAngkaIndonesia(sel.w ?? String(sel.v ?? "")), true)
    case "b":
      return hasil(sel.v ? "BENAR" : "SALAH")
    case "e":
      return hasil(sel.w ?? "#GALAT!")
    default:
      return hasil(sel.w ?? (sel.v == null ? "" : String(sel.v)))
  }
}
