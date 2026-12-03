import type { ActionItem } from "@/fixtures/actions"
import type { Person, PersonId } from "@/fixtures/people"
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
  WeeklyReview,
} from "@/fixtures/retro"
import type { DataStateKind, Tone } from "@/lib/status"
import { formatAngka, formatTanggal } from "./format.ts"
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
  return perubahan.find(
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
