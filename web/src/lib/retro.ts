import type { ActionItem } from "@/fixtures/actions"
import type { ActorId, Person, PersonId } from "@/fixtures/people"
import type { Project, ProjectId } from "@/fixtures/projects"
import type {
  Baseline,
  BlockerPekan,
  Bukti,
  FormRetro,
  JenisKontribusi,
  JenisPerubahan,
  Komitmen,
  Kontribusi,
  KpiPeran,
  PerubahanScope,
  TindakLanjutRetro,
  TransisiStatus,
  WeeklyReview,
} from "@/fixtures/retro"
import type { DataStateKind, Tone } from "@/lib/status"
import { people } from "../fixtures/people.ts"
import { formatAngka, formatTanggal, formatTanggalJam } from "./format.ts"
import { dataStateMeta } from "./status.ts"
import {
  kunciWib,
  parseTanggalInput,
  tambahHari,
  tanggalDariKunci,
  type KunciTanggal,
} from "./tanggal.ts"

export const buktiMeta: Record<Bukti, { label: string; tone: Tone }> = {
  sumber: { label: "Bukti sumber", tone: "success" },
  manual: { label: "Catatan manual", tone: "info" },
  menunggu: { label: "Menunggu konfirmasi", tone: "warning" },
}

export const urutanBukti: readonly Bukti[] = ["sumber", "manual", "menunggu"]

export const urutanJenisKontribusi: readonly JenisKontribusi[] = [
  "hasil",
  "review",
  "bantuan",
  "luar-jira",
]

export const jenisKontribusiLabel: Record<JenisKontribusi, string> = {
  hasil: "Hasil yang diselesaikan",
  review: "Review",
  bantuan: "Bantuan lintas tim",
  "luar-jira": "Pekerjaan di luar Jira",
}

export type StatusPekan = "mendatang" | "berjalan" | "selesai"

export function statusPekan(
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
  hariIni: KunciTanggal,
): StatusPekan {
  if (pekan.mulai > hariIni) return "mendatang"
  if (pekan.selesai < hariIni) return "selesai"
  return "berjalan"
}

function akhirHariKerja(selesai: KunciTanggal): Date {
  return tanggalDariKunci(tambahHari(selesai, 1), "00:00")
}

export function acuanWaktu(selesai: KunciTanggal, sekarang: Date): Date {
  const akhir = akhirHariKerja(selesai)
  return sekarang < akhir ? sekarang : akhir
}

export type Pemenuhan =
  | { ada: false }
  | { ada: true; pembilang: number; penyebut: number; persen: number }

export function selesaiDalamPekan(
  selesai: KunciTanggal,
  pada: string | null,
): boolean {
  return pada !== null && new Date(pada).getTime() < akhirHariKerja(selesai).getTime()
}

function hitungPemenuhan(
  komitmen: readonly Komitmen[],
  selesai: KunciTanggal,
): Pemenuhan {
  if (komitmen.length === 0) return { ada: false }
  const pembilang = komitmen.filter((item) =>
    selesaiDalamPekan(selesai, item.selesaiPada),
  ).length
  const penyebut = komitmen.length
  return { ada: true, pembilang, penyebut, persen: (pembilang / penyebut) * 100 }
}

export function pemenuhanKomitmen(
  pekan: Pick<WeeklyReview, "selesai" | "baseline">,
): Pemenuhan {
  return hitungPemenuhan(pekan.baseline?.komitmen ?? [], pekan.selesai)
}

export interface PemenuhanProyek {
  projectId: ProjectId | null
  pembilang: number
  penyebut: number
}

export function pemenuhanPerProyek(
  pekan: Pick<WeeklyReview, "selesai" | "baseline">,
  proyek: readonly Pick<Project, "id">[],
): PemenuhanProyek[] {
  const komitmen = pekan.baseline?.komitmen ?? []
  const hasil = (id: ProjectId | null): PemenuhanProyek => {
    const hitung = hitungPemenuhan(
      komitmen.filter((item) => item.projectId === id),
      pekan.selesai,
    )
    return hitung.ada
      ? { projectId: id, pembilang: hitung.pembilang, penyebut: hitung.penyebut }
      : { projectId: id, pembilang: 0, penyebut: 0 }
  }
  const daftar = proyek.map((item) => hasil(item.id))
  const tanpaProyek = hasil(null)
  return tanpaProyek.penyebut > 0 ? [...daftar, tanpaProyek] : daftar
}

export const TEKS_TANPA_BASELINE = "Baseline belum tersedia"
export const TEKS_TANPA_KOMITMEN_PROYEK = "Tidak ada komitmen awal untuk proyek ini"

export function teksProgresKosong(penyebutTotal: number): string {
  return penyebutTotal > 0 ? TEKS_TANPA_KOMITMEN_PROYEK : TEKS_TANPA_BASELINE
}

export function waktuPembaruanBaseline(baseline: Baseline): string {
  const waktu = [
    baseline.direkamPada,
    ...baseline.komitmen.flatMap((item) =>
      item.selesaiPada ? [item.selesaiPada] : [],
    ),
  ]
  return waktu.reduce((terbaru, nilai) =>
    new Date(nilai).getTime() > new Date(terbaru).getTime() ? nilai : terbaru,
  )
}

export type StatusKomitmen =
  | "selesai"
  | "menunggu-konfirmasi"
  | "tertunda"
  | "dijadwal-ulang"
  | "dibatalkan"
  | "belum-selesai"

export const statusKomitmenMeta: Record<
  StatusKomitmen,
  { label: string; tone: Tone }
> = {
  selesai: { label: "Selesai", tone: "success" },
  "menunggu-konfirmasi": { label: "Menunggu konfirmasi", tone: "warning" },
  tertunda: { label: "Tertunda", tone: "danger" },
  "dijadwal-ulang": { label: "Dijadwal ulang", tone: "info" },
  dibatalkan: { label: "Dibatalkan", tone: "neutral" },
  "belum-selesai": { label: "Belum selesai", tone: "neutral" },
}

function perubahanKomitmen(
  komitmen: Pick<Komitmen, "id">,
  perubahan: readonly PerubahanScope[],
  jenis: JenisPerubahan,
): PerubahanScope | undefined {
  return perubahan.findLast(
    (item) => item.jenis === jenis && item.komitmenId === komitmen.id,
  )
}

export function tenggatEfektif(
  komitmen: Pick<Komitmen, "id" | "tenggat">,
  perubahan: readonly PerubahanScope[],
): KunciTanggal {
  return (
    perubahanKomitmen(komitmen, perubahan, "jadwal-ulang")?.tenggat ??
    komitmen.tenggat
  )
}

export function statusKomitmen(
  komitmen: Komitmen,
  perubahan: readonly PerubahanScope[],
  hariIni: KunciTanggal,
): StatusKomitmen {
  if (komitmen.selesaiPada !== null) return "selesai"
  if (perubahanKomitmen(komitmen, perubahan, "pembatalan")) return "dibatalkan"
  if (tenggatEfektif(komitmen, perubahan) < hariIni) return "tertunda"
  if (perubahanKomitmen(komitmen, perubahan, "jadwal-ulang")) {
    return "dijadwal-ulang"
  }
  if (komitmen.bukti === "menunggu") return "menunggu-konfirmasi"
  return "belum-selesai"
}

export function tandaiSelesai(
  baseline: Baseline,
  komitmenId: string,
  pada: string,
  bukti: Bukti = "manual",
): Baseline {
  return {
    ...baseline,
    komitmen: baseline.komitmen.map((item) =>
      item.id === komitmenId && item.selesaiPada === null
        ? { ...item, selesaiPada: pada, bukti }
        : item,
    ),
  }
}

export function konfirmasiAlasan(
  perubahan: readonly PerubahanScope[],
  perubahanId: string,
  alasan: string,
  pada: string,
): PerubahanScope[] {
  return perubahan.map((item) =>
    item.id === perubahanId
      ? { ...item, alasan, dikonfirmasiPada: pada, bukti: "manual" }
      : item,
  )
}

export function kelompokPerubahan(
  perubahan: readonly PerubahanScope[],
): Record<JenisPerubahan, PerubahanScope[]> {
  return {
    tambahan: perubahan.filter((item) => item.jenis === "tambahan"),
    pembatalan: perubahan.filter((item) => item.jenis === "pembatalan"),
    "jadwal-ulang": perubahan.filter((item) => item.jenis === "jadwal-ulang"),
  }
}

export type StatusTindakLanjut = "selesai" | "terbuka" | "lewat-tenggat"

export const statusTindakLanjutMeta: Record<
  StatusTindakLanjut,
  { label: string; tone: Tone }
> = {
  selesai: { label: "Selesai", tone: "success" },
  terbuka: { label: "Masih terbuka", tone: "warning" },
  "lewat-tenggat": { label: "Lewat tenggat", tone: "danger" },
}

export function hariAcuan(
  pekan: Pick<WeeklyReview, "selesai">,
  hariIni: KunciTanggal,
): KunciTanggal {
  return hariIni < pekan.selesai ? hariIni : pekan.selesai
}

export function statusTindakLanjut(
  item: Pick<TindakLanjutRetro, "masihTerbuka" | "tenggat">,
  acuan: KunciTanggal,
): StatusTindakLanjut {
  if (!item.masihTerbuka) return "selesai"
  return item.tenggat < acuan ? "lewat-tenggat" : "terbuka"
}

export function waktuPembaruanTindakLanjut(
  daftar: readonly Pick<TindakLanjutRetro, "diperbaruiPada">[],
): string | null {
  return daftar.reduce<string | null>(
    (terbaru, item) =>
      terbaru === null ||
      new Date(item.diperbaruiPada).getTime() > new Date(terbaru).getTime()
        ? item.diperbaruiPada
        : terbaru,
    null,
  )
}

export interface TotalKontribusiTim {
  hasilUnik: number
  kontribusiLain: number
}

export function totalKontribusiTim(
  kontribusi: readonly Kontribusi[],
): TotalKontribusiTim {
  const hasil = new Set<string>()
  let kontribusiLain = 0
  for (const item of kontribusi) {
    if (item.hasilId === null) kontribusiLain += 1
    else hasil.add(item.hasilId)
  }
  return { hasilUnik: hasil.size, kontribusiLain }
}

export function kontribusiHasilDariBaseline(
  baseline: Baseline | null,
  selesai: KunciTanggal,
): Kontribusi[] {
  return (baseline?.komitmen ?? [])
    .filter((item) => selesaiDalamPekan(selesai, item.selesaiPada))
    .map((item) => ({
      id: `ctr-${item.id}`,
      picId: item.picId,
      jenis: "hasil",
      deskripsi: item.hasil,
      hasilId: item.id,
      tiket: item.tiket,
      bukti: item.bukti ?? "manual",
    }))
}

export function gabungKontribusi(
  tersimpan: readonly Kontribusi[],
  baseline: Baseline | null,
  selesai: KunciTanggal,
): Kontribusi[] {
  const sudah = new Set(
    tersimpan
      .filter((item) => item.jenis === "hasil" && item.hasilId !== null)
      .map((item) => `${item.picId}:${item.hasilId}`),
  )
  return [
    ...tersimpan,
    ...kontribusiHasilDariBaseline(baseline, selesai).filter(
      (item) => !sudah.has(`${item.picId}:${item.hasilId}`),
    ),
  ]
}

export function hasilSelesaiUnik(
  kontribusi: readonly Kontribusi[],
  baseline: Baseline | null,
  selesai: KunciTanggal,
): number {
  const dikonfirmasi = new Set(
    (baseline?.komitmen ?? [])
      .filter((item) => selesaiDalamPekan(selesai, item.selesaiPada))
      .map((item) => item.id),
  )
  return new Set(
    kontribusi.flatMap((item) =>
      item.hasilId !== null && dikonfirmasi.has(item.hasilId) ? [item.hasilId] : [],
    ),
  ).size
}

export interface KontribusiPic {
  person: Person
  perJenis: Record<JenisKontribusi, Kontribusi[]>
  kpi: KpiPeran[]
  kosong: boolean
}

const urutNama = new Intl.Collator("id")

export function kontribusiPerPic(
  kontribusi: readonly Kontribusi[],
  kpi: readonly KpiPeran[],
  orang: readonly Person[],
): KontribusiPic[] {
  return [...orang]
    .sort((a, b) => urutNama.compare(a.nama, b.nama))
    .map((person) => {
      const milik = kontribusi.filter((item) => item.picId === person.id)
      const kpiPic = kpi.filter((item) => item.picId === person.id)
      return {
        person,
        perJenis: {
          hasil: milik.filter((item) => item.jenis === "hasil"),
          review: milik.filter((item) => item.jenis === "review"),
          bantuan: milik.filter((item) => item.jenis === "bantuan"),
          "luar-jira": milik.filter((item) => item.jenis === "luar-jira"),
        },
        kpi: kpiPic,
        kosong: milik.length === 0 && kpiPic.length === 0,
      }
    })
}

export const adaDariStandup = (perJenis: KontribusiPic["perJenis"]): boolean =>
  (["review", "bantuan", "luar-jira"] as const).some((jenis) =>
    perJenis[jenis].some((item) => item.bukti !== "manual"),
  )

export type StatusKpi = "tercapai" | "belum-tercapai" | "belum-tersedia"

export const statusKpiMeta: Record<StatusKpi, { label: string; tone: Tone }> = {
  tercapai: { label: "Target tercapai", tone: "success" },
  "belum-tercapai": { label: "Belum mencapai target", tone: "warning" },
  "belum-tersedia": { label: "Aktual belum tersedia", tone: "neutral" },
}

export function statusKpi(kpi: Pick<KpiPeran, "target" | "aktual" | "arah">): StatusKpi {
  if (kpi.aktual === null) return "belum-tersedia"
  const tercapai =
    kpi.arah === "naik" ? kpi.aktual >= kpi.target : kpi.aktual <= kpi.target
  return tercapai ? "tercapai" : "belum-tercapai"
}

export type WaktuTunggu =
  | {
      jenis: "riwayat"
      menit: number
      mulai: string
      selesai: string | null
      berlangsung: boolean
      sumber: "jira" | "dikonfirmasi"
    }
  | { jenis: "observasi"; status: BlockerPekan["statusSaatIni"]; terobservasiPada: string }

export function waktuTungguBlocker(
  blocker: BlockerPekan,
  sampai: Date,
): WaktuTunggu {
  const transisi = blocker.riwayat
    ? [...blocker.riwayat.transisi].sort(
        (a, b) => new Date(a.pada).getTime() - new Date(b.pada).getTime(),
      )
    : []
  const pertama = transisi.find((item) => item.status === "blocked")
  if (!blocker.riwayat || !pertama) {
    return {
      jenis: "observasi",
      status: blocker.statusSaatIni,
      terobservasiPada: blocker.terobservasiPada,
    }
  }

  const batas = sampai.getTime()
  let totalMs = 0
  let selesai: string | null = null
  let berlangsung = false
  for (const [index, item] of transisi.entries()) {
    if (item.status !== "blocked") continue
    const berikut = transisi[index + 1]
    const awal = new Date(item.pada).getTime()
    const akhir = berikut ? new Date(berikut.pada).getTime() : batas
    totalMs += Math.max(0, Math.min(akhir, batas) - awal)
    berlangsung = !berikut
    selesai = berikut ? berikut.pada : null
  }

  return {
    jenis: "riwayat",
    menit: Math.floor(totalMs / 60_000),
    mulai: pertama.pada,
    selesai,
    berlangsung,
    sumber: blocker.riwayat.sumber,
  }
}

export function formatDurasi(menit: number): string {
  if (menit < 60) return `${formatAngka(menit)} menit`
  const jam = Math.floor(menit / 60)
  if (jam < 24) return `${formatAngka(jam)} jam`
  const hari = Math.floor(jam / 24)
  const sisa = jam % 24
  return sisa === 0
    ? `${formatAngka(hari)} hari`
    : `${formatAngka(hari)} hari ${formatAngka(sisa)} jam`
}

export interface SumberStandup {
  state: DataStateKind | null
  berhasilPada: string | null
}

export interface KelengkapanStandup {
  lengkap: boolean
  state: DataStateKind | null
  alasan: string
}

export function kelengkapanStandup(
  sumber: SumberStandup,
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
  hariIni: KunciTanggal,
): KelengkapanStandup {
  if (pekan.mulai > hariIni) {
    return {
      lengkap: false,
      state: "kosong",
      alasan: "Minggu ini belum dimulai, jadi belum ada standup untuk ditarik.",
    }
  }
  if (sumber.berhasilPada === null) {
    return {
      lengkap: false,
      state: "belum-sinkron",
      alasan: "Standup Pumble belum pernah ditarik.",
    }
  }
  const terakhir = kunciWib(sumber.berhasilPada)
  if (terakhir < pekan.mulai) {
    return {
      lengkap: false,
      state: "belum-sinkron",
      alasan: "Standup minggu ini belum ditarik sejak minggu dimulai.",
    }
  }
  const acuan = hariAcuan(pekan, hariIni)
  if (terakhir < acuan) {
    return {
      lengkap: false,
      state: "belum-sinkron",
      alasan: `Standup terakhir ditarik ${formatTanggal(tanggalDariKunci(terakhir))}; standup sampai ${formatTanggal(tanggalDariKunci(acuan))} belum ditarik.`,
    }
  }
  if (sumber.state !== null) {
    return {
      lengkap: false,
      state: sumber.state,
      alasan: dataStateMeta[sumber.state].description,
    }
  }
  return { lengkap: true, state: null, alasan: "Standup minggu ini sudah ditarik." }
}

export interface BarisBaseline {
  uid: string
  sertakan: boolean
  picId: PersonId
  hasil: string
  tenggat: string
  tiket: string
}

export interface GalatBaris {
  hasil?: string
  tenggat?: string
  tiket?: string
}

const POLA_TIKET = /^[A-Z]{2,5}-\d{1,6}$/

export function uraiTiket(teks: string): string[] {
  const unik = new Set(
    teks
      .split(/[\s,;]+/)
      .map((bagian) => bagian.trim().toUpperCase())
      .filter(Boolean),
  )
  return [...unik]
}

export function validasiBaris(
  baris: Pick<BarisBaseline, "hasil" | "tenggat" | "tiket">,
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
): GalatBaris {
  const galat: GalatBaris = {}
  if (baris.hasil.trim() === "") {
    galat.hasil = "Tulis hasil yang dijanjikan."
  }
  const tenggat = parseTanggalInput(baris.tenggat)
  if (tenggat === null) {
    galat.tenggat = "Isi tenggat."
  } else if (tenggat < pekan.mulai || tenggat > pekan.selesai) {
    galat.tenggat = `Tenggat harus antara ${formatTanggal(tanggalDariKunci(pekan.mulai))} dan ${formatTanggal(tanggalDariKunci(pekan.selesai))}.`
  }
  const salah = uraiTiket(baris.tiket).filter((kunci) => !POLA_TIKET.test(kunci))
  if (salah.length > 0) {
    galat.tiket = `Kunci tiket tidak valid: ${salah.join(", ")}. Contoh: ATL-118, dipisah koma.`
  }
  return galat
}

export function usulanBaseline(
  daftar: readonly ActionItem[],
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
): ActionItem[] {
  return daftar.filter(
    (item) =>
      item.status !== "selesai" &&
      item.deadline >= pekan.mulai &&
      item.deadline <= pekan.selesai,
  )
}

export function proyekDariTiket(
  tiket: readonly string[],
  proyek: readonly Pick<Project, "id" | "kode">[],
): ProjectId | null {
  const awalan = tiket[0]?.split("-")[0]
  return proyek.find((item) => item.kode === awalan)?.id ?? null
}

export function rekamBaseline(
  baris: readonly BarisBaseline[],
  pekan: Pick<WeeklyReview, "mulai">,
  sekarang: Date,
  proyek: readonly Pick<Project, "id" | "kode">[],
): Baseline | null {
  const dipilih = baris.filter((item) => item.sertakan)
  if (dipilih.length === 0) return null
  return {
    direkamPada: sekarang.toISOString(),
    komitmen: dipilih.map((item, index) => {
      const tiket = uraiTiket(item.tiket)
      return {
        id: `kmt-${pekan.mulai}-${String(index + 1).padStart(2, "0")}`,
        picId: item.picId,
        projectId: proyekDariTiket(tiket, proyek),
        hasil: item.hasil.trim(),
        tenggat: item.tenggat,
        tiket,
        selesaiPada: null,
        bukti: null,
      }
    }),
  }
}

export function formSama(a: FormRetro, b: FormRetro): boolean {
  return (Object.keys(a) as (keyof FormRetro)[]).every(
    (kunci) => a[kunci].teks === b[kunci].teks && a[kunci].bukti === b[kunci].bukti,
  )
}

export const maksTeks = {
  judul: 120,
  alasan: 500,
  percobaan: 300,
  hasil: 500,
  deskripsi: 200,
  tiket: 100,
  namaKpi: 100,
  satuan: 20,
  periode: 60,
  buktiTeks: 200,
} as const

const idPic = new Set<string>(people.map((orang) => orang.id))
const idPemilik = new Set<string>(["ari", ...idPic])
// ponytail: batas tetap untuk tenggat dan waktu blocker; jadikan pengaturan bila PRD menetapkan angka lain
const BATAS_TENGGAT_HARI = 28
const BATAS_MUNDUR_BLOCKER_HARI = 90
const BATAS_ANGKA = 1_000_000_000
const WIB_OFFSET_MS = 7 * 3_600_000
const HARI_MS = 86_400_000
const POLA_WAKTU = /^(\d{4}-\d{2}-\d{2})T((?:[01]\d|2[0-3]):[0-5]\d)$/
const POLA_ANGKA = /^\d+(?:[.,]\d{1,2})?$/

export const adaGalat = (galat: object): boolean => Object.keys(galat).length > 0

function kumpulkan<K extends string>(
  entri: readonly (readonly [K, string | undefined])[],
): Partial<Record<K, string>> {
  return Object.fromEntries(entri.filter(([, pesan]) => pesan)) as Partial<
    Record<K, string>
  >
}

function galatTeks(nilai: string, maks: number, kosong: string): string | undefined {
  const bersih = nilai.trim()
  if (bersih === "") return kosong
  if (bersih.length > maks) {
    return `Terlalu panjang, maksimal ${formatAngka(maks)} karakter.`
  }
  return undefined
}

export function batasTenggat(
  pekan: Pick<WeeklyReview, "selesai">,
  terawal: KunciTanggal,
): { min: KunciTanggal; maks: KunciTanggal } {
  return { min: terawal, maks: tambahHari(pekan.selesai, BATAS_TENGGAT_HARI) }
}

function galatRentangTenggat(
  teks: string,
  terawal: KunciTanggal,
  pekan: Pick<WeeklyReview, "selesai">,
): string | undefined {
  const tenggat = parseTanggalInput(teks)
  if (tenggat === null) return "Isi tenggat."
  const { min, maks } = batasTenggat(pekan, terawal)
  if (tenggat < min || tenggat > maks) {
    return `Tenggat harus antara ${formatTanggal(tanggalDariKunci(min))} dan ${formatTanggal(tanggalDariKunci(maks))}.`
  }
  return undefined
}

function idBerikut(
  jenis: "tlr" | "scp" | "ctr" | "kpi",
  pekan: Pick<WeeklyReview, "mulai">,
  daftar: readonly { id: string }[],
): string {
  const awalan = `${jenis}-${pekan.mulai.slice(5, 7)}${pekan.mulai.slice(8)}-`
  const terakhir = daftar.reduce((maks, { id }) => {
    const nomor = id.startsWith(awalan) ? /^\d+$/.exec(id.slice(awalan.length)) : null
    return nomor ? Math.max(maks, Number(nomor[0])) : maks
  }, 0)
  return `${awalan}${String(terakhir + 1).padStart(2, "0")}`
}

export interface DraftTindakLanjut {
  judul: string
  pemilikId: string
  tenggat: string
  percobaan: string
}

export type GalatTindakLanjut = Partial<Record<keyof DraftTindakLanjut, string>>

export function validasiTindakLanjut(
  draft: DraftTindakLanjut,
  pekan: Pick<WeeklyReview, "selesai">,
  acuan: KunciTanggal,
): GalatTindakLanjut {
  return kumpulkan([
    ["judul", galatTeks(draft.judul, maksTeks.judul, "Tulis judul kesepakatan.")],
    ["pemilikId", idPemilik.has(draft.pemilikId) ? undefined : "Pilih pemilik."],
    ["tenggat", galatRentangTenggat(draft.tenggat, acuan, pekan)],
    [
      "percobaan",
      galatTeks(draft.percobaan, maksTeks.percobaan, "Tulis percobaan perbaikan."),
    ],
  ])
}

export function tambahTindakLanjut(
  daftar: readonly TindakLanjutRetro[],
  draft: DraftTindakLanjut,
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
  acuan: KunciTanggal,
  sekarang: Date,
): TindakLanjutRetro[] | null {
  if (adaGalat(validasiTindakLanjut(draft, pekan, acuan))) return null
  return [
    ...daftar,
    {
      id: idBerikut("tlr", pekan, daftar),
      judul: draft.judul.trim(),
      pemilikId: draft.pemilikId as ActorId,
      tenggat: draft.tenggat,
      percobaan: draft.percobaan.trim(),
      hasil: null,
      masihTerbuka: true,
      bukti: "manual",
      disepakatiPada: acuan,
      diperbaruiPada: sekarang.toISOString(),
    },
  ]
}

export function validasiHasilTindakLanjut(hasil: string): string | undefined {
  return galatTeks(hasil, maksTeks.hasil, "Tulis hasil percobaan.")
}

export function simpanHasilTindakLanjut(
  daftar: readonly TindakLanjutRetro[],
  id: string,
  hasil: string,
  sekarang: Date,
): TindakLanjutRetro[] | null {
  const lama = daftar.find((item) => item.id === id)
  if (validasiHasilTindakLanjut(hasil) || !lama) return null
  if (lama.hasil === hasil.trim()) return [...daftar]
  return daftar.map((item) =>
    item.id === id
      ? {
          ...item,
          hasil: hasil.trim(),
          bukti: "manual",
          diperbaruiPada: sekarang.toISOString(),
        }
      : item,
  )
}

function aturTerbuka(
  daftar: readonly TindakLanjutRetro[],
  id: string,
  masihTerbuka: boolean,
  sekarang: Date,
): TindakLanjutRetro[] {
  return daftar.map((item) =>
    item.id === id && item.masihTerbuka !== masihTerbuka
      ? { ...item, masihTerbuka, bukti: "manual", diperbaruiPada: sekarang.toISOString() }
      : item,
  )
}

export const tutupTindakLanjut = (
  daftar: readonly TindakLanjutRetro[],
  id: string,
  sekarang: Date,
) => aturTerbuka(daftar, id, false, sekarang)

export const bukaKembaliTindakLanjut = (
  daftar: readonly TindakLanjutRetro[],
  id: string,
  sekarang: Date,
) => aturTerbuka(daftar, id, true, sekarang)

export interface DraftPerubahan {
  jenis: JenisPerubahan
  judul: string
  picId: string
  tiket: string
  komitmenId: string
  tenggat: string
  alasan: string
}

export type GalatPerubahan = Partial<Record<Exclude<keyof DraftPerubahan, "jenis">, string>>

export function komitmenBisaDiubah(
  baseline: Baseline,
  perubahan: readonly PerubahanScope[],
): Komitmen[] {
  return baseline.komitmen.filter(
    (item) =>
      item.selesaiPada === null && !perubahanKomitmen(item, perubahan, "pembatalan"),
  )
}

function galatKomitmen(
  jenis: "pembatalan" | "jadwal-ulang",
  komitmen: Komitmen | undefined,
  perubahan: readonly PerubahanScope[],
): string | undefined {
  if (!komitmen) return "Pilih komitmen dari baseline."
  const batal = jenis === "pembatalan"
  if (perubahanKomitmen(komitmen, perubahan, "pembatalan")) {
    return batal
      ? "Komitmen ini sudah dibatalkan."
      : "Komitmen yang dibatalkan tidak bisa dijadwal ulang."
  }
  if (komitmen.selesaiPada !== null) {
    return batal
      ? "Komitmen yang sudah dikonfirmasi selesai tidak bisa dibatalkan."
      : "Komitmen yang sudah dikonfirmasi selesai tidak perlu dijadwal ulang."
  }
  return undefined
}

function galatTiketTambahan(
  teks: string,
  baseline: Baseline,
  perubahan: readonly PerubahanScope[],
): string | undefined {
  if (teks.length > maksTeks.tiket) {
    return `Terlalu panjang, maksimal ${formatAngka(maksTeks.tiket)} karakter.`
  }
  const tiket = uraiTiket(teks)
  const salah = tiket.filter((kunci) => !POLA_TIKET.test(kunci))
  if (salah.length > 0) {
    return `Kunci tiket tidak valid: ${salah.join(", ")}. Contoh: ATL-118, dipisah koma.`
  }
  const sudah = new Set(baseline.komitmen.flatMap((item) => item.tiket))
  const bentrok = tiket.filter((kunci) => sudah.has(kunci))
  if (bentrok.length > 0) {
    return `${bentrok.join(", ")} sudah ada di baseline, jadi bukan tambahan.`
  }
  const tercatat = new Set(
    perubahan.flatMap((item) => (item.jenis === "tambahan" ? item.tiket : [])),
  )
  const ganda = tiket.filter((kunci) => tercatat.has(kunci))
  if (ganda.length > 0) {
    return `${ganda.join(", ")} sudah tercatat sebagai tambahan minggu ini.`
  }
  return undefined
}

export function validasiPerubahan(
  draft: DraftPerubahan,
  baseline: Baseline,
  perubahan: readonly PerubahanScope[],
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
): GalatPerubahan {
  const komitmen = baseline.komitmen.find((item) => item.id === draft.komitmenId)
  const tambahan = draft.jenis === "tambahan"
  const tenggat =
    draft.jenis === "pembatalan"
      ? undefined
      : (galatRentangTenggat(draft.tenggat, pekan.mulai, pekan) ??
        (draft.jenis === "jadwal-ulang" &&
        komitmen &&
        draft.tenggat === tenggatEfektif(komitmen, perubahan)
          ? "Tenggat baru sama dengan tenggat sekarang."
          : undefined))
  return kumpulkan([
    ["judul", tambahan ? galatTeks(draft.judul, maksTeks.judul, "Tulis judul tambahan.") : undefined],
    ["picId", tambahan && !idPic.has(draft.picId) ? "Pilih PIC." : undefined],
    ["tiket", tambahan ? galatTiketTambahan(draft.tiket, baseline, perubahan) : undefined],
    [
      "komitmenId",
      draft.jenis === "tambahan" ? undefined : galatKomitmen(draft.jenis, komitmen, perubahan),
    ],
    ["tenggat", tenggat],
    ["alasan", galatTeks(draft.alasan, maksTeks.alasan, "Tulis alasan perubahan.")],
  ])
}

export function catatPerubahan(
  perubahan: readonly PerubahanScope[],
  draft: DraftPerubahan,
  baseline: Baseline | null,
  pekan: Pick<WeeklyReview, "mulai" | "selesai">,
  sekarang: Date,
): PerubahanScope[] | null {
  if (!baseline || adaGalat(validasiPerubahan(draft, baseline, perubahan, pekan))) {
    return null
  }
  const dasar = {
    id: idBerikut("scp", pekan, perubahan),
    alasan: draft.alasan.trim(),
    dikonfirmasiPada: sekarang.toISOString(),
    bukti: "manual",
  } as const
  if (draft.jenis === "tambahan") {
    return [
      ...perubahan,
      {
        ...dasar,
        jenis: "tambahan",
        picId: draft.picId as PersonId,
        judul: draft.judul.trim(),
        tiket: uraiTiket(draft.tiket),
        komitmenId: null,
        tenggatLama: null,
        tenggat: draft.tenggat,
      },
    ]
  }
  const komitmen = baseline.komitmen.find((item) => item.id === draft.komitmenId)!
  return [
    ...perubahan,
    {
      ...dasar,
      jenis: draft.jenis,
      picId: komitmen.picId,
      judul: komitmen.hasil,
      tiket: komitmen.tiket,
      komitmenId: komitmen.id,
      tenggatLama: tenggatEfektif(komitmen, perubahan),
      tenggat: draft.jenis === "jadwal-ulang" ? draft.tenggat : null,
    },
  ]
}

export interface DraftWaktuBlocker {
  mulai: string
  selesai: string
}

export type GalatWaktuBlocker = Partial<Record<keyof DraftWaktuBlocker, string>>

function waktuDariInput(teks: string): Date | null {
  const cocok = POLA_WAKTU.exec(teks)
  const kunci = cocok ? parseTanggalInput(cocok[1]!) : null
  return cocok && kunci ? tanggalDariKunci(kunci, cocok[2]!) : null
}

export function waktuInputWib(waktu: Date): string {
  const jam = new Date(waktu.getTime() + WIB_OFFSET_MS).toISOString().slice(11, 16)
  return `${kunciWib(waktu)}T${jam}`
}

function galatWaktu(
  waktu: Date | null,
  lantai: Date,
  sekarang: Date,
  label: string,
): string | undefined {
  if (waktu === null) return `Waktu ${label} tidak valid.`
  if (waktu > sekarang) {
    return `Waktu ${label} tidak boleh setelah sekarang (${formatTanggalJam(sekarang)}).`
  }
  if (waktu < lantai) {
    return `Waktu ${label} paling awal ${formatTanggalJam(lantai)}.`
  }
  return undefined
}

export function batasMulaiBlocker(
  blocker: Pick<BlockerPekan, "statusSaatIni" | "terobservasiPada">,
  sekarang: Date,
): Date {
  const observasi = new Date(blocker.terobservasiPada)
  return blocker.statusSaatIni === "blocked" && observasi < sekarang ? observasi : sekarang
}

export function validasiWaktuBlocker(
  draft: DraftWaktuBlocker,
  blocker: Pick<BlockerPekan, "statusSaatIni" | "terobservasiPada">,
  sekarang: Date,
): GalatWaktuBlocker {
  const lantai = new Date(sekarang.getTime() - BATAS_MUNDUR_BLOCKER_HARI * HARI_MS)
  const batasMulai = batasMulaiBlocker(blocker, sekarang)
  const mulai = waktuDariInput(draft.mulai)
  const selesai = waktuDariInput(draft.selesai)
  const galatMulai =
    draft.mulai === ""
      ? "Isi kapan blocker mulai."
      : (galatWaktu(mulai, lantai, sekarang, "mulai") ??
        (mulai && mulai > batasMulai
          ? `Waktu mulai tidak boleh setelah ${formatTanggalJam(batasMulai)}, saat blocker pertama terobservasi dengan status Blocked.`
          : undefined))
  const galatSelesai =
    draft.selesai === ""
      ? blocker.statusSaatIni === "blocked"
        ? undefined
        : "Status kini bukan Blocked, jadi isi kapan blocker berhenti."
      : (galatWaktu(selesai, lantai, sekarang, "selesai") ??
        (mulai && selesai && selesai < mulai
          ? "Waktu selesai tidak boleh sebelum waktu mulai."
          : undefined))
  return kumpulkan([
    ["mulai", galatMulai],
    ["selesai", galatSelesai],
  ])
}

export const hanyaStatusSaatIni = (blocker: Pick<BlockerPekan, "riwayat">): boolean =>
  !blocker.riwayat?.transisi.some((item) => item.status === "blocked")

export function draftWaktuDariRiwayat(
  blocker: Pick<BlockerPekan, "riwayat">,
): DraftWaktuBlocker | null {
  if (blocker.riwayat?.sumber !== "dikonfirmasi") return null
  const [awal, akhir, sisa] = blocker.riwayat.transisi
  if (awal?.status !== "blocked" || sisa || (akhir && akhir.status !== "berjalan")) {
    return null
  }
  return {
    mulai: waktuInputWib(new Date(awal.pada)),
    selesai: akhir ? waktuInputWib(new Date(akhir.pada)) : "",
  }
}

export function konfirmasiWaktuBlocker(
  daftar: readonly BlockerPekan[],
  blockerId: string,
  draft: DraftWaktuBlocker,
  sekarang: Date,
): BlockerPekan[] | null {
  const blocker = daftar.find((item) => item.id === blockerId)
  const awal = blocker ? draftWaktuDariRiwayat(blocker) : null
  const bisaDiubah = awal !== null
  if (
    !blocker ||
    !(hanyaStatusSaatIni(blocker) || bisaDiubah) ||
    adaGalat(validasiWaktuBlocker(draft, blocker, sekarang))
  ) {
    return null
  }
  if (awal && awal.mulai === draft.mulai && awal.selesai === draft.selesai) return [...daftar]
  const baru: TransisiStatus[] = [
    { status: "blocked", pada: waktuDariInput(draft.mulai)!.toISOString() },
  ]
  if (draft.selesai !== "") {
    baru.push({ status: "berjalan", pada: waktuDariInput(draft.selesai)!.toISOString() })
  }
  const lama = blocker.riwayat && !bisaDiubah ? blocker.riwayat.transisi : []
  const transisi = [...lama, ...baru].sort(
    (a, b) => new Date(a.pada).getTime() - new Date(b.pada).getTime(),
  )
  return daftar.map((item) =>
    item.id === blockerId
      ? { ...item, riwayat: { sumber: "dikonfirmasi", transisi }, bukti: "manual" }
      : item,
  )
}

export interface DraftKontribusi {
  deskripsi: string
  hasilId: string
}

export type GalatKontribusi = Partial<Record<keyof DraftKontribusi, string>>

export function validasiKontribusi(
  draft: DraftKontribusi,
  baseline: Baseline | null,
): GalatKontribusi {
  const terkait =
    draft.hasilId === "" ||
    (baseline?.komitmen.some((item) => item.id === draft.hasilId) ?? false)
  return kumpulkan([
    [
      "deskripsi",
      galatTeks(draft.deskripsi, maksTeks.deskripsi, "Tulis pekerjaan yang dikonfirmasi."),
    ],
    ["hasilId", terkait ? undefined : "Pilih hasil dari baseline atau kosongkan."],
  ])
}

export function tambahKontribusi(
  daftar: readonly Kontribusi[],
  picId: string,
  draft: DraftKontribusi,
  baseline: Baseline | null,
  pekan: Pick<WeeklyReview, "mulai">,
): Kontribusi[] | null {
  if (!idPic.has(picId) || adaGalat(validasiKontribusi(draft, baseline))) return null
  const hasil = baseline?.komitmen.find((item) => item.id === draft.hasilId)
  return [
    ...daftar,
    {
      id: idBerikut("ctr", pekan, daftar),
      picId: picId as PersonId,
      jenis: "luar-jira",
      deskripsi: draft.deskripsi.trim(),
      hasilId: hasil?.id ?? null,
      tiket: hasil?.tiket ?? [],
      bukti: "manual",
    },
  ]
}

export interface DraftKpi {
  nama: string
  target: string
  aktual: string
  satuan: string
  arah: string
  periode: string
  buktiTeks: string
}

export type GalatKpi = Partial<Record<keyof DraftKpi, string>>

export function angkaDariTeks(teks: string): number | null {
  const bersih = teks.trim()
  if (!POLA_ANGKA.test(bersih)) return null
  const angka = Number(bersih.replace(",", "."))
  return Number.isFinite(angka) && angka <= BATAS_ANGKA ? angka : null
}

export const teksDariAngka = (angka: number | null): string =>
  angka === null ? "" : String(angka).replace(".", ",")

export function validasiKpi(draft: DraftKpi): GalatKpi {
  const aktualKosong = draft.aktual.trim() === ""
  return kumpulkan([
    ["nama", galatTeks(draft.nama, maksTeks.namaKpi, "Tulis nama KPI.")],
    [
      "target",
      angkaDariTeks(draft.target) === null
        ? "Isi target berupa angka tanpa tanda ribuan, maksimal dua desimal, mis. 90 atau 97,5."
        : undefined,
    ],
    [
      "aktual",
      aktualKosong || angkaDariTeks(draft.aktual) !== null
        ? undefined
        : "Isi angka aktual (maksimal dua desimal), atau kosongkan bila belum tersedia.",
    ],
    ["satuan", galatTeks(draft.satuan, maksTeks.satuan, "Tulis satuan, mis. %, jam, atau temuan.")],
    ["arah", draft.arah === "naik" || draft.arah === "turun" ? undefined : "Pilih arah target."],
    ["periode", galatTeks(draft.periode, maksTeks.periode, "Tulis periode KPI.")],
    ["buktiTeks", galatTeks(draft.buktiTeks, maksTeks.buktiTeks, "Tulis bukti angka ini.")],
  ])
}

export function simpanKpi(
  daftar: readonly KpiPeran[],
  picId: string,
  kpiId: string | null,
  draft: DraftKpi,
  pekan: Pick<WeeklyReview, "mulai">,
): KpiPeran[] | null {
  if (!idPic.has(picId) || adaGalat(validasiKpi(draft))) return null
  const isi = {
    nama: draft.nama.trim(),
    target: angkaDariTeks(draft.target)!,
    aktual: draft.aktual.trim() === "" ? null : angkaDariTeks(draft.aktual),
    satuan: draft.satuan.trim(),
    arah: draft.arah as KpiPeran["arah"],
    periode: draft.periode.trim(),
    buktiTeks: draft.buktiTeks.trim(),
  }
  if (kpiId === null) {
    return [
      ...daftar,
      { id: idBerikut("kpi", pekan, daftar), picId: picId as PersonId, ...isi, bukti: "manual" },
    ]
  }
  const lama = daftar.find((item) => item.id === kpiId && item.picId === picId)
  if (!lama) return null
  if ((Object.keys(isi) as (keyof typeof isi)[]).every((kunci) => lama[kunci] === isi[kunci])) {
    return [...daftar]
  }
  return daftar.map((item) => (item.id === kpiId ? { ...item, ...isi, bukti: "manual" } : item))
}
