import { formatHariTanggal, formatJam, formatTanggal } from "./format.ts"
import {
  hariKe,
  kunciWib,
  parseTanggalInput,
  seninPekan,
  tambahHari,
  tanggalDariKunci,
  type KunciTanggal,
} from "./tanggal.ts"

export type JenisRapat =
  | "briefing"
  | "sprint-planning"
  | "sprint-review"
  | "retrospective"
  | "weekly-holding"
  | "monthly-holding"

export const jenisRapatLabel: Record<JenisRapat, string> = {
  briefing: "Briefing",
  "sprint-planning": "Sprint planning",
  "sprint-review": "Sprint review",
  retrospective: "Retrospective",
  "weekly-holding": "Weekly Holding",
  "monthly-holding": "Monthly Holding",
}

export type UrutanHari = 1 | 2 | 3 | 4 | -1

export type PolaRutin =
  | { tipe: "mingguan"; hari: number }
  | { tipe: "siklus"; hariSiklus: number }
  | { tipe: "bulanan-tanggal"; tanggal: number }
  | { tipe: "bulanan-urutan"; urutan: UrutanHari; hari: number }
  | { tipe: "sekali" }

export type TipePola = PolaRutin["tipe"]

export interface NilaiSeri {
  judul: string
  pola: PolaRutin
  mulai: KunciTanggal
  jam: string
  durasiMenit: number
  lokasi: string
  tautan: string | null
  pengingatMenit: number | null
}

export interface VersiSeri extends NilaiSeri {
  sampaiSebelum: KunciTanggal
}

export interface MeetingSeries extends NilaiSeri {
  id: string
  jenis: JenisRapat
  aktif: boolean
  dikonfirmasiPada: string | null
  riwayat?: readonly VersiSeri[]
}

export type SeriBerversi = NilaiSeri & { riwayat?: readonly VersiSeri[] }

export interface PerubahanKejadian {
  tanggal: KunciTanggal
  jam: string
  durasiMenit: number
  lokasi: string
  tautan: string | null
}

export type PengecualianPertemuan =
  | { serieId: string; tanggalAsli: KunciTanggal; jenis: "batal" }
  | ({
      serieId: string
      tanggalAsli: KunciTanggal
      jenis: "ubah"
    } & PerubahanKejadian)

export type StatusKejadian = "terjadwal" | "diubah" | "batal"

export interface Kejadian {
  id: string
  serieId: string
  judul: string
  jenis: JenisRapat
  tanggalAsli: KunciTanggal
  tanggal: KunciTanggal
  jam: string
  mulai: Date
  selesai: Date
  durasiMenit: number
  lokasi: string
  tautan: string | null
  pengingatMenit: number | null
  status: StatusKejadian
  versi: NilaiSeri
}

export interface BahanRapat {
  jenis: "dokumen" | "laporan"
  id: string
  label: string
  keterangan?: string
}

export interface RujukanRapat {
  bahan: readonly BahanRapat[]
  mom: { id: string; label: string } | null
  actionIds: readonly string[]
}

const HARI_MS = 86_400_000
const MENIT_MS = 60_000
const SENIN_ACUAN: KunciTanggal = "2026-11-30"

export const BATAS_TANGGAL = { awal: "1900-01-01", akhir: "2100-12-31" } as const

export function tanggalDalamBatas(kunci: KunciTanggal): boolean {
  return kunci >= BATAS_TANGGAL.awal && kunci <= BATAS_TANGGAL.akhir
}

export function geserMinggu(senin: KunciTanggal, jumlah: number): KunciTanggal {
  const baru = tambahHari(senin, jumlah * 7)
  return tanggalDalamBatas(baru) ? baru : senin
}

export function mingguDariParameter(teks: string): KunciTanggal | null {
  const kunci = parseTanggalInput(teks)
  return kunci && tanggalDalamBatas(kunci) ? seninPekan(kunci) : null
}

export const namaHari: readonly string[] = Array.from({ length: 7 }, (_, i) => {
  const [nama = ""] = formatHariTanggal(
    tanggalDariKunci(tambahHari(SENIN_ACUAN, i)),
  ).split(",")
  return nama
})

export const namaHariSingkat: readonly string[] = namaHari.map((nama) =>
  nama.slice(0, 3),
)

export const urutanLabel: Record<UrutanHari, string> = {
  1: "pertama",
  2: "kedua",
  3: "ketiga",
  4: "keempat",
  [-1]: "terakhir",
}

export const opsiPengingat: readonly { menit: number | null; label: string }[] = [
  { menit: null, label: "Tanpa pengingat" },
  { menit: 5, label: "5 menit sebelumnya" },
  { menit: 10, label: "10 menit sebelumnya" },
  { menit: 15, label: "15 menit sebelumnya" },
  { menit: 30, label: "30 menit sebelumnya" },
  { menit: 60, label: "1 jam sebelumnya" },
  { menit: 1440, label: "1 hari sebelumnya" },
]

export function labelPengingat(menit: number | null): string {
  return (
    opsiPengingat.find((opsi) => opsi.menit === menit)?.label ??
    `${menit} menit sebelumnya`
  )
}

export function selisihHari(dari: KunciTanggal, sampai: KunciTanggal): number {
  return Math.round(
    (tanggalDariKunci(sampai).getTime() - tanggalDariKunci(dari).getTime()) /
      HARI_MS,
  )
}

function tahunBulan(kunci: KunciTanggal): [number, number] {
  return [Number(kunci.slice(0, 4)), Number(kunci.slice(5, 7))]
}

function kunciDari(
  tahun: number,
  bulan: number,
  hari: number,
): KunciTanggal | null {
  const dua = (n: number) => String(n).padStart(2, "0")
  return parseTanggalInput(`${String(tahun).padStart(4, "0")}-${dua(bulan)}-${dua(hari)}`)
}

function tanggalMingguan(hari: number, awal: KunciTanggal, akhir: KunciTanggal) {
  const hasil: KunciTanggal[] = []
  let kunci = tambahHari(awal, (hari - hariKe(awal) + 7) % 7)
  while (kunci <= akhir) {
    hasil.push(kunci)
    kunci = tambahHari(kunci, 7)
  }
  return hasil
}

function tanggalSiklus(
  hariSiklus: number,
  mulai: KunciTanggal,
  awal: KunciTanggal,
  akhir: KunciTanggal,
) {
  const hasil: KunciTanggal[] = []
  let kunci = tambahHari(
    mulai,
    Math.ceil(selisihHari(mulai, awal) / hariSiklus) * hariSiklus,
  )
  while (kunci <= akhir) {
    hasil.push(kunci)
    kunci = tambahHari(kunci, hariSiklus)
  }
  return hasil
}

function hariKeUrutan(
  tahun: number,
  bulan: number,
  urutan: UrutanHari,
  hari: number,
): KunciTanggal | null {
  const pertama = kunciDari(tahun, bulan, 1)
  if (!pertama) return null
  const tanggalPertama = 1 + ((hari - hariKe(pertama) + 7) % 7)
  if (urutan > 0) return kunciDari(tahun, bulan, tanggalPertama + (urutan - 1) * 7)
  return (
    kunciDari(tahun, bulan, tanggalPertama + 28) ??
    kunciDari(tahun, bulan, tanggalPertama + 21)
  )
}

function tanggalBulanan(
  hitung: (tahun: number, bulan: number) => KunciTanggal | null,
  awal: KunciTanggal,
  akhir: KunciTanggal,
) {
  const hasil: KunciTanggal[] = []
  let [tahun, bulan] = tahunBulan(awal)
  const [tahunAkhir, bulanAkhir] = tahunBulan(akhir)
  while (tahun < tahunAkhir || (tahun === tahunAkhir && bulan <= bulanAkhir)) {
    const kunci = hitung(tahun, bulan)
    if (kunci && kunci >= awal && kunci <= akhir) hasil.push(kunci)
    bulan += 1
    if (bulan > 12) {
      bulan = 1
      tahun += 1
    }
  }
  return hasil
}

export function tanggalPola(
  seri: Pick<MeetingSeries, "pola" | "mulai">,
  dari: KunciTanggal,
  sampai: KunciTanggal,
): KunciTanggal[] {
  const awal = dari > seri.mulai ? dari : seri.mulai
  if (awal > sampai) return []
  const { pola } = seri
  switch (pola.tipe) {
    case "mingguan":
      return tanggalMingguan(pola.hari, awal, sampai)
    case "siklus":
      return tanggalSiklus(pola.hariSiklus, seri.mulai, awal, sampai)
    case "bulanan-tanggal":
      return tanggalBulanan(
        (tahun, bulan) => kunciDari(tahun, bulan, pola.tanggal),
        awal,
        sampai,
      )
    case "bulanan-urutan":
      return tanggalBulanan(
        (tahun, bulan) => hariKeUrutan(tahun, bulan, pola.urutan, pola.hari),
        awal,
        sampai,
      )
    case "sekali":
      return awal === seri.mulai ? [awal] : []
  }
}

export function nilaiDari(seri: NilaiSeri): NilaiSeri {
  return {
    judul: seri.judul,
    pola: seri.pola,
    mulai: seri.mulai,
    jam: seri.jam,
    durasiMenit: seri.durasiMenit,
    lokasi: seri.lokasi,
    tautan: seri.tautan,
    pengingatMenit: seri.pengingatMenit,
  }
}

export interface SegmenSeri {
  urutan: number
  nilai: NilaiSeri
  dari: KunciTanggal | null
  sampaiSebelum: KunciTanggal | null
}

export function segmenSeri(seri: SeriBerversi): SegmenSeri[] {
  const riwayat = seri.riwayat ?? []
  return [...riwayat, null].map((versi, urutan) => ({
    urutan,
    nilai: versi ?? seri,
    dari: riwayat[urutan - 1]?.sampaiSebelum ?? null,
    sampaiSebelum: versi?.sampaiSebelum ?? null,
  }))
}

export function tanggalSegmen(
  segmen: SegmenSeri,
  dari: KunciTanggal,
  sampai: KunciTanggal,
): KunciTanggal[] {
  const awal = segmen.dari !== null && segmen.dari > dari ? segmen.dari : dari
  const batas = segmen.sampaiSebelum === null ? null : tambahHari(segmen.sampaiSebelum, -1)
  const akhir = batas !== null && batas < sampai ? batas : sampai
  return awal > akhir ? [] : tanggalPola(segmen.nilai, awal, akhir)
}

export function tanggalSeri(
  seri: SeriBerversi,
  dari: KunciTanggal,
  sampai: KunciTanggal,
): KunciTanggal[] {
  return segmenSeri(seri).flatMap((segmen) => tanggalSegmen(segmen, dari, sampai))
}

export function versiPada(seri: SeriBerversi, tanggalAsli: KunciTanggal): NilaiSeri {
  return nilaiDari(
    seri.riwayat?.find((versi) => tanggalAsli < versi.sampaiSebelum) ?? seri,
  )
}

export function kejadianPertamaSegmen(segmen: SegmenSeri): KunciTanggal | null {
  const { mulai } = segmen.nilai
  const awal = segmen.dari !== null && segmen.dari > mulai ? segmen.dari : mulai
  return tanggalSegmen(segmen, awal, tambahHari(awal, 400))[0] ?? null
}

export function idKejadian(serieId: string, tanggalAsli: KunciTanggal): string {
  return `${serieId}@${tanggalAsli}`
}

function bangunKejadian(
  seri: MeetingSeries,
  tanggalAsli: KunciTanggal,
  pengecualian: PengecualianPertemuan | undefined,
): Kejadian {
  const versi = versiPada(seri, tanggalAsli)
  const ubah = pengecualian?.jenis === "ubah" ? pengecualian : undefined
  const tanggal = ubah?.tanggal ?? tanggalAsli
  const jam = ubah?.jam ?? versi.jam
  const durasiMenit = ubah?.durasiMenit ?? versi.durasiMenit
  const mulai = tanggalDariKunci(tanggal, jam)
  return {
    id: idKejadian(seri.id, tanggalAsli),
    serieId: seri.id,
    judul: versi.judul,
    jenis: seri.jenis,
    tanggalAsli,
    tanggal,
    jam,
    mulai,
    selesai: new Date(mulai.getTime() + durasiMenit * MENIT_MS),
    durasiMenit,
    lokasi: ubah ? ubah.lokasi : versi.lokasi,
    tautan: ubah ? ubah.tautan : versi.tautan,
    pengingatMenit: versi.pengingatMenit,
    status:
      pengecualian?.jenis === "batal" ? "batal" : ubah ? "diubah" : "terjadwal",
    versi,
  }
}

export function pengecualianBerlaku(
  seri: SeriBerversi & { id: string },
  pengecualian: readonly PengecualianPertemuan[],
): PengecualianPertemuan[] {
  return pengecualian.filter(
    (item) =>
      item.serieId === seri.id &&
      tanggalSeri(seri, item.tanggalAsli, item.tanggalAsli).length === 1,
  )
}

export function pisahPengecualian(
  seri: SeriBerversi & { id: string },
  pengecualian: readonly PengecualianPertemuan[],
): { sisa: PengecualianPertemuan[]; terbuang: PengecualianPertemuan[] } {
  const berlaku = new Set(pengecualianBerlaku(seri, pengecualian))
  const terbuang = pengecualian.filter(
    (item) => item.serieId === seri.id && !berlaku.has(item),
  )
  return {
    sisa: pengecualian.filter((item) => !terbuang.includes(item)),
    terbuang,
  }
}

export function perluas(
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
  dari: KunciTanggal,
  sampai: KunciTanggal,
  opsi: { sertakanBatal?: boolean } = {},
): Kejadian[] {
  const hasil: Kejadian[] = []
  for (const seri of rangkaian) {
    if (!seri.aktif) continue
    const peta = new Map(
      pengecualianBerlaku(seri, pengecualian).map((item) => [
        item.tanggalAsli,
        item,
      ]),
    )
    const tanggalAsli = new Set(tanggalSeri(seri, dari, sampai))
    for (const item of peta.values()) {
      if (item.jenis === "ubah" && item.tanggal >= dari && item.tanggal <= sampai) {
        tanggalAsli.add(item.tanggalAsli)
      }
    }
    for (const asli of [...tanggalAsli].sort()) {
      const kejadian = bangunKejadian(seri, asli, peta.get(asli))
      if (kejadian.status === "batal") {
        if (opsi.sertakanBatal && asli >= dari && asli <= sampai) {
          hasil.push(kejadian)
        }
        continue
      }
      if (kejadian.tanggal >= dari && kejadian.tanggal <= sampai) {
        hasil.push(kejadian)
      }
    }
  }
  return hasil.sort(
    (a, b) => a.mulai.getTime() - b.mulai.getTime() || a.judul.localeCompare(b.judul),
  )
}

export function pertemuanBerikutnya(
  seri: MeetingSeries,
  pengecualian: readonly PengecualianPertemuan[],
  dari: KunciTanggal,
  jumlah: number,
): Kejadian[] {
  return perluas([seri], pengecualian, dari, tambahHari(dari, 400)).slice(0, jumlah)
}

export function cariKejadian(
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
  id: string,
): Kejadian | null {
  const pemisah = id.lastIndexOf("@")
  const tanggalAsli = parseTanggalInput(id.slice(pemisah + 1))
  const seri = rangkaian.find((item) => item.id === id.slice(0, pemisah) && item.aktif)
  if (pemisah < 0 || !seri || !tanggalAsli || !tanggalDalamBatas(tanggalAsli)) return null
  const berlaku = pengecualianBerlaku(seri, pengecualian)
  if (tanggalSeri(seri, tanggalAsli, tanggalAsli).length !== 1) return null
  const kejadian = bangunKejadian(
    seri,
    tanggalAsli,
    berlaku.find((item) => item.tanggalAsli === tanggalAsli),
  )
  return kejadian.status === "batal" ? null : kejadian
}

export function keadaanKalender(
  rangkaian: readonly MeetingSeries[],
): "kosong" | "terisi" {
  return rangkaian.some((seri) => seri.aktif) ? "terisi" : "kosong"
}

export type StatusSeri = "aktif" | "belum-dikonfirmasi" | "nonaktif"

export function statusSeri(seri: MeetingSeries): StatusSeri {
  if (seri.aktif) return "aktif"
  return seri.dikonfirmasiPada === null ? "belum-dikonfirmasi" : "nonaktif"
}

export function pindahKeLampau(
  kejadian: Pick<Kejadian, "selesai">,
  perubahan: Pick<PerubahanKejadian, "tanggal" | "jam" | "durasiMenit">,
  sekarang: Date,
): boolean {
  const selesaiBaru =
    tanggalDariKunci(perubahan.tanggal, perubahan.jam).getTime() +
    perubahan.durasiMenit * MENIT_MS
  return (
    kejadian.selesai.getTime() > sekarang.getTime() &&
    selesaiBaru <= sekarang.getTime()
  )
}

export function bisaDibatalkan(kejadian: Kejadian, sekarang: Date): boolean {
  return kejadian.status !== "batal" && kejadian.selesai.getTime() > sekarang.getTime()
}

export interface Pengingat {
  kejadian: Kejadian
  waktu: Date
  menit: number
  fase: "menunggu" | "waktu-lewat"
}

export function pengingatMendatang(
  kejadian: readonly Kejadian[],
  sekarang: Date,
): Pengingat[] {
  const hasil: Pengingat[] = []
  for (const item of kejadian) {
    if (item.pengingatMenit === null) continue
    if (item.mulai.getTime() <= sekarang.getTime()) continue
    const waktu = new Date(item.mulai.getTime() - item.pengingatMenit * MENIT_MS)
    hasil.push({
      kejadian: item,
      waktu,
      menit: item.pengingatMenit,
      fase: waktu.getTime() > sekarang.getTime() ? "menunggu" : "waktu-lewat",
    })
  }
  return hasil.sort((a, b) => a.waktu.getTime() - b.waktu.getTime())
}

function pengingatTerjauh(rangkaian: readonly MeetingSeries[]): number {
  return Math.max(
    0,
    ...rangkaian.flatMap((seri) =>
      [seri, ...(seri.riwayat ?? [])].map((versi) => versi.pengingatMenit ?? 0),
    ),
  )
}

export function pengingatJendela(
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
  sekarang: Date,
  hari: number,
): Pengingat[] {
  const hariIni = kunciWib(sekarang)
  const batas = tanggalDariKunci(tambahHari(hariIni, hari), "00:00").getTime()
  const sampai = tambahHari(
    hariIni,
    hari + Math.ceil(pengingatTerjauh(rangkaian) / (24 * 60)),
  )
  return pengingatMendatang(
    perluas(rangkaian, pengecualian, hariIni, sampai),
    sekarang,
  ).filter((item) => item.waktu.getTime() < batas)
}

function waktuPengingat(mulai: Date, menit: number): Date {
  return new Date(mulai.getTime() - menit * MENIT_MS)
}

export function pengingatTercapai(
  kejadian: Pick<Kejadian, "mulai" | "pengingatMenit">,
  sekarang: Date,
): boolean {
  return (
    kejadian.pengingatMenit !== null &&
    waktuPengingat(kejadian.mulai, kejadian.pengingatMenit).getTime() <=
      sekarang.getTime()
  )
}

export function pengingatLewatSebelumMulai(
  kejadian: Pick<Kejadian, "mulai" | "pengingatMenit">,
  sekarang: Date,
): boolean {
  return (
    kejadian.mulai.getTime() > sekarang.getTime() &&
    pengingatTercapai(kejadian, sekarang)
  )
}

export function pengingatTerlewatBaru(
  lama: readonly Kejadian[],
  baru: readonly Kejadian[],
  sekarang: Date,
): Kejadian | undefined {
  return baru.find((item) => {
    const menit = item.pengingatMenit
    if (menit === null || !pengingatLewatSebelumMulai(item, sekarang)) return false
    const waktu = waktuPengingat(item.mulai, menit).getTime()
    return !lama.some(
      (awal) =>
        awal.id === item.id &&
        awal.pengingatMenit !== null &&
        waktuPengingat(awal.mulai, awal.pengingatMenit).getTime() === waktu,
    )
  })
}

export function pengingatJatuhTempo(
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
  dari: Date,
  sampai: Date,
): Pengingat[] {
  if (sampai.getTime() <= dari.getTime()) return []
  const batas = new Date(sampai.getTime() + pengingatTerjauh(rangkaian) * MENIT_MS)
  const hasil: Pengingat[] = []
  for (const kejadian of perluas(rangkaian, pengecualian, kunciWib(dari), kunciWib(batas))) {
    const menit = kejadian.pengingatMenit
    if (menit === null) continue
    const waktu = waktuPengingat(kejadian.mulai, menit)
    if (
      waktu.getTime() > dari.getTime() &&
      waktu.getTime() <= sampai.getTime() &&
      kejadian.selesai.getTime() > sampai.getTime()
    ) {
      hasil.push({ kejadian, waktu, menit, fase: "waktu-lewat" })
    }
  }
  return hasil.sort((a, b) => a.waktu.getTime() - b.waktu.getTime())
}

export interface PosisiLajur {
  lajur: number
  jumlah: number
}

export function susunLajur(kejadian: readonly Kejadian[]): Map<string, PosisiLajur> {
  const urut = [...kejadian].sort(
    (a, b) => a.mulai.getTime() - b.mulai.getTime() || a.id.localeCompare(b.id),
  )
  const hasil = new Map<string, PosisiLajur>()
  let kelompok: { id: string; lajur: number }[] = []
  let akhirLajur: number[] = []
  let akhirKelompok = Number.NEGATIVE_INFINITY

  const tutup = () => {
    for (const anggota of kelompok) {
      hasil.set(anggota.id, { lajur: anggota.lajur, jumlah: akhirLajur.length })
    }
    kelompok = []
    akhirLajur = []
  }

  for (const item of urut) {
    const mulai = item.mulai.getTime()
    if (mulai >= akhirKelompok) tutup()
    let lajur = akhirLajur.findIndex((akhir) => akhir <= mulai)
    if (lajur < 0) lajur = akhirLajur.length
    akhirLajur[lajur] = item.selesai.getTime()
    akhirKelompok = Math.max(akhirKelompok, item.selesai.getTime())
    kelompok.push({ id: item.id, lajur })
  }
  tutup()
  return hasil
}

export function menitDalamHari(jam: string): number {
  const [jamPart = "0", menitPart = "0"] = jam.split(":")
  return Number(jamPart) * 60 + Number(menitPart)
}

export function menitWib(waktu: Date): number {
  const [jam = "0", menit = "0"] = formatJam(waktu).slice(0, 5).split(".")
  return Number(jam) * 60 + Number(menit)
}

export function rentangJamGrid(
  kejadian: readonly Pick<Kejadian, "jam" | "durasiMenit">[],
  awalDasar = 8,
  akhirDasar = 18,
): { awal: number; akhir: number } {
  let awal = awalDasar
  let akhir = akhirDasar
  for (const item of kejadian) {
    const mulai = menitDalamHari(item.jam)
    awal = Math.min(awal, Math.floor(mulai / 60))
    akhir = Math.max(akhir, Math.ceil((mulai + item.durasiMenit) / 60))
  }
  return { awal, akhir: Math.min(akhir, 24) }
}

export function labelJamMulai(waktu: Date): string {
  return formatJam(waktu).replace(" WIB", "")
}

export function labelRentangJam(kejadian: Pick<Kejadian, "mulai" | "selesai">): string {
  return `${labelJamMulai(kejadian.mulai)}–${formatJam(kejadian.selesai)}`
}

export function labelJam(jam: string): string {
  return formatJam(tanggalDariKunci(SENIN_ACUAN, jam))
}

export function awalanAksesibel(kejadian: Kejadian): string {
  return `${formatHariTanggal(kejadian.mulai)}, ${labelRentangJam(kejadian)}, `
}

export function akhiranAksesibel(kejadian: Kejadian): string {
  const asal = kejadian.versi.pola.tipe === "sekali" ? "jadwal awal" : "rangkaian"
  const penanda = kejadian.status === "diubah" ? `, jadwal diubah dari ${asal}` : ""
  return `, ${kejadian.lokasi}${penanda}`
}

export function labelPola(seri: Pick<MeetingSeries, "pola" | "mulai">): string {
  const { pola } = seri
  switch (pola.tipe) {
    case "mingguan":
      return `Setiap ${namaHari[pola.hari - 1]}`
    case "siklus":
      return `Tiap ${pola.hariSiklus} hari sejak ${formatTanggal(tanggalDariKunci(seri.mulai))}`
    case "bulanan-tanggal":
      return `Tanggal ${pola.tanggal} tiap bulan`
    case "bulanan-urutan":
      return `${namaHari[pola.hari - 1]} ${urutanLabel[pola.urutan]} tiap bulan`
    case "sekali":
      return "Sekali saja"
  }
}

export function tautanDokumen(id: string): string {
  return `/dokumen?id=${encodeURIComponent(id)}`
}

export function tautanLaporan(id: string): string {
  return `/laporan?id=${encodeURIComponent(id)}`
}

export function tautanAction(id: string): string {
  return `/actions?id=${encodeURIComponent(id)}`
}

export function tautanBahan(bahan: Pick<BahanRapat, "jenis" | "id">): string {
  return bahan.jenis === "dokumen" ? tautanDokumen(bahan.id) : tautanLaporan(bahan.id)
}

export const RUJUKAN_KOSONG: RujukanRapat = { bahan: [], mom: null, actionIds: [] }

export function bisaDitautkan(kejadian: Pick<Kejadian, "status">): boolean {
  return kejadian.status !== "batal"
}

export function pasangBahan(rujukan: RujukanRapat, bahan: BahanRapat): RujukanRapat {
  const ada = rujukan.bahan.some((item) => item.jenis === bahan.jenis && item.id === bahan.id)
  return ada ? rujukan : { ...rujukan, bahan: [...rujukan.bahan, bahan] }
}

export function lepasBahan(
  rujukan: RujukanRapat,
  bahan: Pick<BahanRapat, "jenis" | "id">,
): RujukanRapat {
  return {
    ...rujukan,
    bahan: rujukan.bahan.filter(
      (item) => !(item.jenis === bahan.jenis && item.id === bahan.id),
    ),
  }
}

export function aturMom(
  rujukan: RujukanRapat,
  dokumen: { id: string; judul: string; kategori: string } | null,
): RujukanRapat {
  if (dokumen === null) return { ...rujukan, mom: null }
  if (dokumen.kategori !== "mom") return rujukan
  return { ...rujukan, mom: { id: dokumen.id, label: dokumen.judul } }
}

export function pasangAction(rujukan: RujukanRapat, id: string): RujukanRapat {
  return id === "" || rujukan.actionIds.includes(id)
    ? rujukan
    : { ...rujukan, actionIds: [...rujukan.actionIds, id] }
}

export function lepasAction(rujukan: RujukanRapat, id: string): RujukanRapat {
  return { ...rujukan, actionIds: rujukan.actionIds.filter((item) => item !== id) }
}

const sama = (
  item: PengecualianPertemuan,
  serieId: string,
  tanggalAsli: KunciTanggal,
) => item.serieId === serieId && item.tanggalAsli === tanggalAsli

export function batalkanKejadian(
  pengecualian: readonly PengecualianPertemuan[],
  kejadian: Pick<Kejadian, "serieId" | "tanggalAsli">,
): PengecualianPertemuan[] {
  return [
    ...pengecualian.filter((item) => !sama(item, kejadian.serieId, kejadian.tanggalAsli)),
    { serieId: kejadian.serieId, tanggalAsli: kejadian.tanggalAsli, jenis: "batal" },
  ]
}

export function perubahanSama(a: PerubahanKejadian, b: PerubahanKejadian): boolean {
  return (
    a.tanggal === b.tanggal &&
    a.jam === b.jam &&
    a.durasiMenit === b.durasiMenit &&
    a.lokasi === b.lokasi &&
    a.tautan === b.tautan
  )
}

export function seriTakBerubah(seri: MeetingSeries, nilai: NilaiSeri): boolean {
  const kunciPola = (pola: PolaRutin) => JSON.stringify(Object.entries(pola).sort())
  return (
    statusSeri(seri) === "aktif" &&
    kunciPola(seri.pola) === kunciPola(nilai.pola) &&
    seri.judul === nilai.judul &&
    seri.mulai === nilai.mulai &&
    seri.jam === nilai.jam &&
    seri.durasiMenit === nilai.durasiMenit &&
    seri.lokasi === nilai.lokasi &&
    seri.tautan === nilai.tautan &&
    seri.pengingatMenit === nilai.pengingatMenit
  )
}

export function ubahKejadian(
  seri: MeetingSeries,
  pengecualian: readonly PengecualianPertemuan[],
  tanggalAsli: KunciTanggal,
  perubahan: PerubahanKejadian,
): PengecualianPertemuan[] {
  const bersih = pengecualian.filter((item) => !sama(item, seri.id, tanggalAsli))
  const versi = versiPada(seri, tanggalAsli)
  if (perubahanSama(perubahan, { ...versi, tanggal: tanggalAsli })) return bersih
  return [...bersih, { serieId: seri.id, tanggalAsli, jenis: "ubah", ...perubahan }]
}

export function pulihkanKejadian(
  pengecualian: readonly PengecualianPertemuan[],
  serieId: string,
  tanggalAsli: KunciTanggal,
): PengecualianPertemuan[] {
  return pengecualian.filter((item) => !sama(item, serieId, tanggalAsli))
}

export function simpanSeri(
  rangkaian: readonly MeetingSeries[],
  seri: MeetingSeries,
): MeetingSeries[] {
  return rangkaian.map((item) => (item.id === seri.id ? seri : item))
}

export function awalBerlakuPerubahan(
  seri: MeetingSeries,
  pengecualian: readonly PengecualianPertemuan[],
  sekarang: Date,
): KunciTanggal {
  const hariIni = kunciWib(sekarang)
  const sudahMulai = perluas([{ ...seri, aktif: true }], pengecualian, hariIni, hariIni).some(
    (item) => item.tanggalAsli === hariIni && item.mulai.getTime() <= sekarang.getTime(),
  )
  return sudahMulai ? tambahHari(hariIni, 1) : hariIni
}

function potongRiwayat(seri: MeetingSeries, batas: KunciTanggal): VersiSeri[] {
  return segmenSeri(seri)
    .filter((segmen) => segmen.dari === null || segmen.dari < batas)
    .map((segmen) => ({
      ...nilaiDari(segmen.nilai),
      sampaiSebelum:
        segmen.sampaiSebelum !== null && segmen.sampaiSebelum < batas
          ? segmen.sampaiSebelum
          : batas,
    }))
}

export function terapkanSeri(
  seri: MeetingSeries,
  nilai: NilaiSeri,
  sekarang: Date,
  pengecualian: readonly PengecualianPertemuan[],
): MeetingSeries {
  const baru = {
    ...seri,
    ...nilaiDari(nilai),
    aktif: true,
    dikonfirmasiPada: sekarang.toISOString(),
  }
  if (seri.dikonfirmasiPada === null || seri.pola.tipe === "sekali") return baru
  const awal = awalBerlakuPerubahan(seri, pengecualian, sekarang)
  return {
    ...baru,
    riwayat: potongRiwayat(seri, nilai.mulai > awal ? nilai.mulai : awal),
  }
}

export interface NilaiFormSeri {
  judul: string
  jenis: string
  tipePola: string
  hariMingguan: string
  hariSiklus: string
  tanggalBulanan: string
  urutan: string
  hariUrutan: string
  mulai: string
  jam: string
  durasi: string
  lokasi: string
  tautan: string
  pengingat: string
}

export interface NilaiFormKejadian {
  tanggal: string
  jam: string
  durasi: string
  lokasi: string
  tautan: string
}

export type GalatForm<Kolom extends string> = Partial<Record<Kolom, string>>

const POLA_JAM = /^([01]\d|2[0-3]):[0-5]\d$/
const TIPE_POLA: readonly TipePola[] = [
  "mingguan",
  "siklus",
  "bulanan-tanggal",
  "bulanan-urutan",
  "sekali",
]
const JENIS_RAPAT = Object.keys(jenisRapatLabel) as JenisRapat[]
const BATAS_LOKASI = 120
const BATAS_TAUTAN = 500
const URUTAN_VALID = [1, 2, 3, 4, -1] as const
const GALAT_BATAS_TANGGAL = "Tanggal harus antara tahun 1900 dan 2100."

function bilanganBulat(teks: string): number | null {
  return /^-?\d+$/.test(teks.trim()) ? Number(teks) : null
}

function galatJamDurasi(
  jam: string,
  durasi: string,
): { jam?: string; durasi?: string; nilai: { jam: string; durasiMenit: number } | null } {
  const hasil: { jam?: string; durasi?: string } = {}
  if (!jam) hasil.jam = "Jam mulai wajib diisi."
  else if (!POLA_JAM.test(jam)) hasil.jam = "Isi jam dengan format 24 jam, mis. 14:00."
  const menit = bilanganBulat(durasi)
  if (durasi.trim() === "") hasil.durasi = "Durasi wajib diisi."
  else if (menit === null || menit < 5 || menit > 480) {
    hasil.durasi = "Durasi harus bilangan bulat antara 5 dan 480 menit."
  } else if (!hasil.jam && menitDalamHari(jam) + menit > 24 * 60) {
    hasil.durasi = "Rapat harus selesai sebelum tengah malam. Kurangi durasi atau majukan jam mulai."
  }
  const valid = !hasil.jam && !hasil.durasi && menit !== null
  return { ...hasil, nilai: valid ? { jam, durasiMenit: menit } : null }
}

function galatLokasiTautan(
  lokasi: string,
  tautan: string,
): { lokasi?: string; tautan?: string } {
  const hasil: { lokasi?: string; tautan?: string } = {}
  const teksTautan = tautan.trim()
  if (teksTautan.length > BATAS_TAUTAN) {
    hasil.tautan = `Tautan maksimal ${BATAS_TAUTAN} karakter.`
  } else if (teksTautan) {
    try {
      const alamat = new URL(teksTautan)
      if (alamat.protocol !== "https:" && alamat.protocol !== "http:") throw new Error()
    } catch {
      hasil.tautan = "Tautan harus berupa alamat web lengkap, mis. https://rapat.example/ruang."
    }
  }
  if (lokasi.trim().length > BATAS_LOKASI) {
    hasil.lokasi = `Lokasi maksimal ${BATAS_LOKASI} karakter.`
  } else if (!lokasi.trim() && !teksTautan) {
    hasil.lokasi = "Isi lokasi atau tautan rapat."
  }
  return hasil
}

export type KolomFormSeri = keyof NilaiFormSeri
export type KolomFormKejadian = keyof NilaiFormKejadian

export function validasiFormSeri(nilai: NilaiFormSeri): {
  galat: GalatForm<KolomFormSeri>
  hasil: (NilaiSeri & { jenis: JenisRapat }) | null
} {
  const galat: GalatForm<KolomFormSeri> = {}
  const judul = nilai.judul.trim()
  if (!judul) galat.judul = "Judul rapat wajib diisi."
  else if (judul.length > 80) galat.judul = "Judul maksimal 80 karakter."

  const jenis = JENIS_RAPAT.find((item) => item === nilai.jenis)
  if (!jenis) galat.jenis = "Pilih jenis rapat."

  const tipe = TIPE_POLA.find((item) => item === nilai.tipePola)
  let pola: PolaRutin | null = null
  if (tipe === "mingguan") {
    const hari = bilanganBulat(nilai.hariMingguan)
    if (hari !== null && hari >= 1 && hari <= 7) pola = { tipe, hari }
    else galat.hariMingguan = "Pilih hari."
  } else if (tipe === "siklus") {
    const hariSiklus = bilanganBulat(nilai.hariSiklus)
    if (hariSiklus !== null && hariSiklus >= 1 && hariSiklus <= 90) {
      pola = { tipe, hariSiklus }
    } else galat.hariSiklus = "Siklus harus bilangan bulat antara 1 dan 90 hari."
  } else if (tipe === "bulanan-tanggal") {
    const tanggal = bilanganBulat(nilai.tanggalBulanan)
    if (tanggal !== null && tanggal >= 1 && tanggal <= 28) {
      pola = { tipe, tanggal }
    } else {
      galat.tanggalBulanan =
        "Tanggal harus antara 1 dan 28 agar ada di setiap bulan. Untuk akhir bulan, pakai urutan hari terakhir."
    }
  } else if (tipe === "bulanan-urutan") {
    const urutan = URUTAN_VALID.find((item) => item === bilanganBulat(nilai.urutan))
    const hari = bilanganBulat(nilai.hariUrutan)
    if (urutan === undefined) galat.urutan = "Pilih urutan."
    if (hari === null || hari < 1 || hari > 7) galat.hariUrutan = "Pilih hari."
    if (urutan !== undefined && hari !== null && hari >= 1 && hari <= 7) {
      pola = { tipe, urutan, hari }
    }
  } else if (tipe === "sekali") {
    pola = { tipe }
  } else {
    galat.tipePola = "Pilih pola pengulangan."
  }

  const mulai = parseTanggalInput(nilai.mulai)
  if (!mulai) {
    galat.mulai =
      tipe === "sekali"
        ? "Tanggal wajib diisi dengan tanggal yang ada."
        : "Tanggal mulai wajib diisi dengan tanggal yang ada."
  } else if (!tanggalDalamBatas(mulai)) galat.mulai = GALAT_BATAS_TANGGAL

  const waktu = galatJamDurasi(nilai.jam, nilai.durasi)
  if (waktu.jam) galat.jam = waktu.jam
  if (waktu.durasi) galat.durasi = waktu.durasi

  const tempat = galatLokasiTautan(nilai.lokasi, nilai.tautan)
  if (tempat.lokasi) galat.lokasi = tempat.lokasi
  if (tempat.tautan) galat.tautan = tempat.tautan

  const pengingatMenit =
    nilai.pengingat === "" ? null : bilanganBulat(nilai.pengingat)
  if (
    nilai.pengingat !== "" &&
    (pengingatMenit === null ||
      !opsiPengingat.some((opsi) => opsi.menit === pengingatMenit))
  ) {
    galat.pengingat = "Pilih salah satu pilihan pengingat."
  }

  if (Object.keys(galat).length > 0 || !jenis || !pola || !mulai || !waktu.nilai) {
    return { galat, hasil: null }
  }
  return {
    galat,
    hasil: {
      judul,
      jenis,
      pola,
      mulai,
      jam: waktu.nilai.jam,
      durasiMenit: waktu.nilai.durasiMenit,
      lokasi: nilai.lokasi.trim(),
      tautan: nilai.tautan.trim() || null,
      pengingatMenit,
    },
  }
}

export function validasiFormKejadian(nilai: NilaiFormKejadian): {
  galat: GalatForm<KolomFormKejadian>
  hasil: PerubahanKejadian | null
} {
  const galat: GalatForm<KolomFormKejadian> = {}
  const tanggal = parseTanggalInput(nilai.tanggal)
  if (!tanggal) galat.tanggal = "Tanggal wajib diisi dengan tanggal yang ada."
  else if (!tanggalDalamBatas(tanggal)) galat.tanggal = GALAT_BATAS_TANGGAL
  const waktu = galatJamDurasi(nilai.jam, nilai.durasi)
  if (waktu.jam) galat.jam = waktu.jam
  if (waktu.durasi) galat.durasi = waktu.durasi
  const tempat = galatLokasiTautan(nilai.lokasi, nilai.tautan)
  if (tempat.lokasi) galat.lokasi = tempat.lokasi
  if (tempat.tautan) galat.tautan = tempat.tautan

  if (Object.keys(galat).length > 0 || !tanggal || !waktu.nilai) {
    return { galat, hasil: null }
  }
  return {
    galat,
    hasil: {
      tanggal,
      jam: waktu.nilai.jam,
      durasiMenit: waktu.nilai.durasiMenit,
      lokasi: nilai.lokasi.trim(),
      tautan: nilai.tautan.trim() || null,
    },
  }
}

export function nilaiFormSeri(seri: MeetingSeries): NilaiFormSeri {
  const { pola } = seri
  return {
    judul: seri.judul,
    jenis: seri.jenis,
    tipePola: pola.tipe,
    hariMingguan: pola.tipe === "mingguan" ? String(pola.hari) : "5",
    hariSiklus: pola.tipe === "siklus" ? String(pola.hariSiklus) : "14",
    tanggalBulanan: pola.tipe === "bulanan-tanggal" ? String(pola.tanggal) : "1",
    urutan: pola.tipe === "bulanan-urutan" ? String(pola.urutan) : "-1",
    hariUrutan: pola.tipe === "bulanan-urutan" ? String(pola.hari) : "5",
    mulai: seri.mulai,
    jam: seri.jam,
    durasi: String(seri.durasiMenit),
    lokasi: seri.lokasi,
    tautan: seri.tautan ?? "",
    pengingat: seri.pengingatMenit === null ? "" : String(seri.pengingatMenit),
  }
}

export function nilaiFormBaru(sekali: boolean, hariIni: KunciTanggal): NilaiFormSeri {
  return {
    judul: "",
    jenis: "",
    tipePola: sekali ? "sekali" : "mingguan",
    hariMingguan: "5",
    hariSiklus: "14",
    tanggalBulanan: "1",
    urutan: "-1",
    hariUrutan: "5",
    mulai: sekali ? "" : hariIni,
    jam: "",
    durasi: "60",
    lokasi: "",
    tautan: "",
    pengingat: "15",
  }
}

export function rapatSudahLewat(
  nilai: Pick<NilaiSeri, "mulai" | "jam" | "durasiMenit">,
  sekarang: Date,
): boolean {
  return (
    tanggalDariKunci(nilai.mulai, nilai.jam).getTime() + nilai.durasiMenit * MENIT_MS <=
    sekarang.getTime()
  )
}

export function idSeriDipakai(
  rangkaian: readonly MeetingSeries[],
  rujukan: Readonly<Record<string, RujukanRapat>>,
): Set<string> {
  return new Set([
    ...rangkaian.map((seri) => seri.id),
    ...Object.keys(rujukan).map((id) => id.slice(0, id.lastIndexOf("@"))),
  ])
}

export function idSeriBaru(judul: string, dipakai: ReadonlySet<string>): string {
  const slug = judul
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 40)
    .replace(/^-+|-+$/g, "")
  const dasar = `s-${slug || "rapat"}`
  const bentrok = (id: string) => dipakai.has(id) || /-v\d+$/.test(id)
  if (!bentrok(dasar)) return dasar
  for (let urutan = 2; ; urutan += 1) {
    const id = `${dasar}-${urutan}`
    if (!bentrok(id)) return id
  }
}

export function buatSeri(
  jenis: JenisRapat,
  nilai: NilaiSeri,
  sekarang: Date,
  dipakai: ReadonlySet<string>,
): MeetingSeries {
  return {
    ...nilaiDari(nilai),
    id: idSeriBaru(nilai.judul, dipakai),
    jenis,
    aktif: true,
    dikonfirmasiPada: sekarang.toISOString(),
  }
}
