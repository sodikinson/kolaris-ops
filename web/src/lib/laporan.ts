import {
  formatAngka,
  formatPersen,
  formatTanggal,
  formatTanggalJam,
} from "./format.ts"
import { teksProgresKosong, TEKS_TANPA_BASELINE } from "./retro.ts"
import {
  actionStatusMeta,
  dataStateMeta,
  type ActionStatus,
  type DataStateKind,
} from "./status.ts"
import {
  labelRentang,
  parseTanggalInput,
  seninPekan,
  tambahHari,
  tanggalDariKunci,
  type KunciTanggal,
} from "./tanggal.ts"

export interface Periode {
  mulai: KunciTanggal
  selesai: KunciTanggal
}

export interface SumberLaporan {
  id: string
  nama: string
  disinkronPada: string | null
  state: DataStateKind | null
  cakupan: string
  catatan: string | null
}

export interface ProgresLaporan {
  projectId: string
  proyek: string
  pembilang: number
  penyebut: number
  narasi: string
}

export interface ItemDasar {
  id: string
  key: string
  judul: string
  proyek: string
  pic: string
  status: ActionStatus
  statusLabel: string
  tenggat: KunciTanggal
}

export interface AksiLaporan extends ItemDasar {
  pertanyaan: string | null
}

export interface BlockerLaporan extends ItemDasar {
  pihakBerikutnya: string
  dampak: string
}

export interface KeputusanLaporan extends ItemDasar {
  pertanyaan: string
  pemutus: string
}

export type KomitmenLaporan = ItemDasar

export interface CatatanCoaching {
  pic: string
  catatan: string
}

export interface DokumenHr {
  judul: string
  keterangan: string
}

export interface PilihanPublikasi {
  aksi: string[]
  blocker: string[]
  keputusan: string[]
  detailCoaching: boolean
  dokumenHr: boolean
}

export interface IsiLaporan {
  ringkasanEksekutif: string
  progres: ProgresLaporan[]
  aksi: AksiLaporan[]
  blocker: BlockerLaporan[]
  keputusan: KeputusanLaporan[]
  komitmen: KomitmenLaporan[]
  sumber: SumberLaporan[]
  coaching: CatatanCoaching[]
  dokumenHr: DokumenHr[]
  publikasi: PilihanPublikasi
}

export interface DrafLaporan extends IsiLaporan {
  id: string
  periode: Periode
  revisi: number
  dasarRevisi: number | null
  alasanKoreksi: string
  dibuatPada: string
}

export interface SnapshotLaporan extends IsiLaporan {
  id: string
  periode: Periode
  revisi: number
  dasarRevisi: number | null
  alasanKoreksi: string
  difinalkanPada: string
}

export interface Laporan {
  id: string
  revisi: SnapshotLaporan[]
  draf: DrafLaporan | null
}

export interface AksiSumber {
  id: string
  key: string
  judul: string
  projectId: string
  picId: string
  nextActorId: string
  status: ActionStatus
  deadline: KunciTanggal
  holding: boolean
  pertanyaan: string | null
}

export interface DataLive {
  seninBaseline: KunciTanggal
  aksi: readonly AksiSumber[]
  komitmenProyek: readonly {
    projectId: string
    pembilang: number
    penyebut: number
  }[]
  proyek: readonly { id: string; nama: string; singkat: string }[]
  namaOrang: Readonly<Record<string, string>>
  sumber: readonly SumberLaporan[]
  coaching: readonly CatatanCoaching[]
  dokumenHr: readonly DokumenHr[]
}

export const BATAS_TEKS = { ringkasan: 2000, narasi: 400, dampak: 400, alasan: 400 } as const
export const MAKS_ANGKA_PROGRES = 9999
export const DAMPAK_KOSONG = "Dampak belum ditulis"
export const KAPASITAS_SLIDE = { karakter: 600, baris: 10 } as const
export const KARAKTER_PER_BARIS = 80
export const MAKS_HARI_PERIODE = 7
export const ID_SUMBER_BASELINE = "retrospective"

const aktif = (a: AksiSumber) => a.status !== "selesai"

const urutTenggat = <T extends { tenggat: string; key: string }>(a: T, b: T) =>
  a.tenggat.localeCompare(b.tenggat) || a.key.localeCompare(b.key)

const panjangTeks = (teks: string) => Array.from(teks).length

function dasar(a: AksiSumber, live: DataLive): ItemDasar {
  const proyek = live.proyek.find((p) => p.id === a.projectId)
  return {
    id: a.id,
    key: a.key,
    judul: a.judul,
    proyek: proyek?.singkat ?? a.projectId,
    pic: live.namaOrang[a.picId] ?? a.picId,
    status: a.status,
    statusLabel: actionStatusMeta[a.status].label,
    tenggat: a.deadline,
  }
}

const namaPihak = (a: AksiSumber, live: DataLive) =>
  live.namaOrang[a.nextActorId] ?? a.nextActorId

export function pekanBerikut(periode: Periode): Periode {
  const mulai = tambahHari(seninPekan(periode.selesai), 7)
  return { mulai, selesai: tambahHari(mulai, 4) }
}

export function bangunKomitmen(
  periode: Periode,
  live: DataLive,
): KomitmenLaporan[] {
  const { mulai, selesai } = pekanBerikut(periode)
  return live.aksi
    .filter((a) => aktif(a) && a.deadline >= mulai && a.deadline <= selesai)
    .map((a) => dasar(a, live))
    .sort(urutTenggat)
}

export function keputusanTertunda(live: DataLive): KeputusanLaporan[] {
  return live.aksi
    .filter((a) => aktif(a) && a.pertanyaan !== null)
    .map((a) => ({
      ...dasar(a, live),
      pertanyaan: a.pertanyaan ?? "",
      pemutus: namaPihak(a, live),
    }))
    .sort(urutTenggat)
}

export function periodeDiBaseline(
  periode: Periode,
  live: Pick<DataLive, "seninBaseline">,
): boolean {
  return (
    seninPekan(periode.mulai) === live.seninBaseline &&
    seninPekan(periode.selesai) === live.seninBaseline
  )
}

function bangunProgres(
  periode: Periode,
  live: DataLive,
  sebelumnya: readonly ProgresLaporan[] = [],
): ProgresLaporan[] {
  const berbaseline = periodeDiBaseline(periode, live)
  return live.proyek.map((p) => {
    const komitmen = berbaseline
      ? live.komitmenProyek.find((k) => k.projectId === p.id)
      : undefined
    return {
      projectId: p.id,
      proyek: p.singkat,
      pembilang: komitmen?.pembilang ?? 0,
      penyebut: komitmen?.penyebut ?? 0,
      narasi: sebelumnya.find((x) => x.projectId === p.id)?.narasi ?? "",
    }
  })
}

function bangunSumber(periode: Periode, live: DataLive): SumberLaporan[] {
  const berbaseline = periodeDiBaseline(periode, live)
  return live.sumber.map((s) =>
    s.id === ID_SUMBER_BASELINE && !berbaseline
      ? {
          ...s,
          state: "kosong",
          cakupan: `Belum ada baseline untuk pekan ${labelRentang(periode.mulai, periode.selesai)}`,
          catatan: `Baseline komitmen yang tersedia hanya untuk pekan Senin ${formatTanggal(live.seninBaseline)}, jadi progres periode ini tampil sebagai belum tersedia.`,
        }
      : { ...s },
  )
}

export function idLaporan(periode: Periode, ada: readonly string[]): string {
  const dasar = `lap-${periode.selesai}`
  if (!ada.includes(dasar)) return dasar
  let nomor = 2
  while (ada.includes(`${dasar}-${nomor}`)) nomor++
  return `${dasar}-${nomor}`
}

export function buatDraf(
  periode: Periode,
  live: DataLive,
  now: Date,
  id: string = `lap-${periode.selesai}`,
): DrafLaporan {
  const aksi: AksiLaporan[] = live.aksi
    .filter((a) => aktif(a) && a.holding)
    .map((a) => ({ ...dasar(a, live), pertanyaan: a.pertanyaan }))
    .sort(urutTenggat)
  const blocker: BlockerLaporan[] = live.aksi
    .filter((a) => aktif(a) && a.status === "blocked")
    .map((a) => ({
      ...dasar(a, live),
      pihakBerikutnya: namaPihak(a, live),
      dampak: "",
    }))
    .sort(urutTenggat)
  const keputusan = keputusanTertunda(live)

  return structuredClone({
    id,
    periode: { mulai: periode.mulai, selesai: periode.selesai },
    revisi: 1,
    dasarRevisi: null,
    alasanKoreksi: "",
    dibuatPada: now.toISOString(),
    ringkasanEksekutif: "",
    progres: bangunProgres(periode, live),
    aksi,
    blocker,
    keputusan,
    komitmen: bangunKomitmen(periode, live),
    sumber: bangunSumber(periode, live),
    coaching: [...live.coaching],
    dokumenHr: [...live.dokumenHr],
    publikasi: {
      aksi: aksi.map((a) => a.id),
      blocker: blocker.map((b) => b.id),
      keputusan: keputusan.map((k) => k.id),
      detailCoaching: false,
      dokumenHr: false,
    },
  })
}

export function ubahPeriode(
  draf: DrafLaporan,
  periode: Periode,
  live: DataLive,
): DrafLaporan {
  if (draf.dasarRevisi !== null) {
    throw new Error("Periode laporan final tidak berubah pada revisi.")
  }
  return {
    ...draf,
    periode: { mulai: periode.mulai, selesai: periode.selesai },
    progres: bangunProgres(periode, live, draf.progres),
    komitmen: bangunKomitmen(periode, live),
    sumber: bangunSumber(periode, live),
  }
}

export interface MasukanPeriode {
  mulai: string
  selesai: string
}

export interface GalatPeriode {
  mulai?: string
  selesai?: string
}

export function validasiPeriode(
  masukan: MasukanPeriode,
  lain: readonly { id: string; periode: Periode }[],
): GalatPeriode {
  const galat: GalatPeriode = {}
  const mulai = parseTanggalInput(masukan.mulai)
  const selesai = parseTanggalInput(masukan.selesai)

  if (masukan.mulai === "") galat.mulai = "Isi tanggal mulai periode."
  else if (!mulai) galat.mulai = "Tanggal mulai tidak valid."
  if (masukan.selesai === "") galat.selesai = "Isi tanggal selesai periode."
  else if (!selesai) galat.selesai = "Tanggal selesai tidak valid."
  if (!mulai || !selesai) return galat

  if (selesai < mulai) {
    galat.selesai = "Tanggal selesai tidak boleh sebelum tanggal mulai."
    return galat
  }
  if (selesai > tambahHari(mulai, MAKS_HARI_PERIODE - 1)) {
    galat.selesai = `Periode laporan mingguan maksimal ${MAKS_HARI_PERIODE} hari.`
    return galat
  }
  const bentrok = lain.find(
    (l) => mulai <= l.periode.selesai && selesai >= l.periode.mulai,
  )
  if (bentrok) {
    galat.mulai = `Periode bertumpang tindih dengan ${bentrok.id} (${labelRentang(bentrok.periode.mulai, bentrok.periode.selesai)}).`
  }
  return galat
}

export interface NilaiProgres {
  pembilang: number
  penyebut: number
}

export interface MasukanProgres {
  pembilang: string
  penyebut: string
}

export interface GalatProgres {
  pembilang?: string
  penyebut?: string
}

export function validasiProgres(masukan: MasukanProgres): {
  nilai: NilaiProgres | null
  galat: GalatProgres
} {
  const galat: GalatProgres = {}
  const baca = (teks: string) => {
    const bersih = teks.trim()
    if (!/^\d+$/.test(bersih)) return null
    const nilai = Number(bersih)
    return nilai <= MAKS_ANGKA_PROGRES ? nilai : null
  }
  const pembilang = baca(masukan.pembilang)
  const penyebut = baca(masukan.penyebut)
  const pesan = `Isi bilangan bulat 0 sampai ${formatAngka(MAKS_ANGKA_PROGRES)}.`
  if (pembilang === null) galat.pembilang = pesan
  if (penyebut === null) galat.penyebut = pesan
  if (pembilang === null || penyebut === null) return { nilai: null, galat }
  if (pembilang > penyebut) {
    galat.pembilang = "Komitmen terpenuhi tidak boleh melebihi komitmen awal."
    return { nilai: null, galat }
  }
  return { nilai: { pembilang, penyebut }, galat }
}

export function ubahProgres(
  draf: DrafLaporan,
  projectId: string,
  nilai: NilaiProgres,
): DrafLaporan {
  if (draf.dasarRevisi === null) {
    throw new Error("Angka progres hanya bisa dikoreksi pada draf revisi.")
  }
  if (!draf.progres.some((p) => p.projectId === projectId)) {
    throw new Error(`Proyek ${projectId} tidak ada di draf ${draf.id}.`)
  }
  const { galat } = validasiProgres({
    pembilang: String(nilai.pembilang),
    penyebut: String(nilai.penyebut),
  })
  if (galat.pembilang || galat.penyebut) {
    throw new RangeError(galat.pembilang ?? galat.penyebut)
  }
  return {
    ...draf,
    progres: draf.progres.map((p) =>
      p.projectId === projectId
        ? { ...p, pembilang: nilai.pembilang, penyebut: nilai.penyebut }
        : p,
    ),
  }
}

export interface PerubahanProgres {
  projectId: string
  proyek: string
  dari: NilaiProgres
  ke: NilaiProgres
}

export function perubahanProgres(
  dasar: readonly ProgresLaporan[],
  sekarang: readonly ProgresLaporan[],
): PerubahanProgres[] {
  return sekarang.flatMap((p) => {
    const lama = dasar.find((x) => x.projectId === p.projectId)
    if (!lama) return []
    if (lama.pembilang === p.pembilang && lama.penyebut === p.penyebut) return []
    return [
      {
        projectId: p.projectId,
        proyek: p.proyek,
        dari: { pembilang: lama.pembilang, penyebut: lama.penyebut },
        ke: { pembilang: p.pembilang, penyebut: p.penyebut },
      },
    ]
  })
}

export interface MasalahDraf {
  langkah: 1 | 2 | 3 | 4
  pesan: string
}

export interface HasilPeriksa {
  galat: MasalahDraf[]
  peringatan: MasalahDraf[]
}

export function terpilih(isi: IsiLaporan) {
  const pilih = <T extends { id: string }>(
    daftar: readonly T[],
    ids: readonly string[],
  ) => daftar.filter((item) => ids.includes(item.id))
  return {
    aksi: pilih(isi.aksi, isi.publikasi.aksi),
    blocker: pilih(isi.blocker, isi.publikasi.blocker),
    keputusan: pilih(isi.keputusan, isi.publikasi.keputusan),
  }
}

export type StatusLangkahDraf = "sekarang" | "selesai" | "perlu-diperbaiki" | "berikutnya"

export function statusLangkahDraf(
  nomor: number,
  langkahAktif: number,
  dikunjungi: ReadonlySet<number>,
  galat: readonly Pick<MasalahDraf, "langkah">[],
): StatusLangkahDraf {
  if (nomor === langkahAktif) return "sekarang"
  if (nomor >= 5 || !dikunjungi.has(nomor)) return "berikutnya"
  return galat.some((g) => g.langkah === nomor) ? "perlu-diperbaiki" : "selesai"
}

export function periksaFinalisasi(
  draf: DrafLaporan,
  progresDasar?: readonly ProgresLaporan[],
): HasilPeriksa {
  const galat: MasalahDraf[] = []
  const peringatan: MasalahDraf[] = []

  if (
    progresDasar &&
    perubahanProgres(progresDasar, draf.progres).length > 0 &&
    draf.alasanKoreksi.trim() === ""
  ) {
    galat.push({ langkah: 2, pesan: "Alasan koreksi angka belum ditulis." })
  }
  if (draf.ringkasanEksekutif.trim() === "") {
    galat.push({ langkah: 3, pesan: "Ringkasan eksekutif belum ditulis." })
  }
  for (const b of terpilih(draf).blocker) {
    if (b.dampak.trim() === "") {
      galat.push({
        langkah: 3,
        pesan: `Dampak blocker ${b.key} belum ditulis.`,
      })
    }
  }
  for (const s of draf.sumber) {
    if (s.state) {
      peringatan.push({
        langkah: 2,
        pesan: `${s.nama}: ${dataStateMeta[s.state].title.toLowerCase()} (${s.cakupan}). Angka yang bersumber dari sini bisa belum lengkap.`,
      })
    } else if (s.disinkronPada === null) {
      peringatan.push({
        langkah: 2,
        pesan: `${s.nama}: belum pernah disinkronkan. Angka yang bersumber dari sini belum tersedia.`,
      })
    }
  }
  for (const p of draf.progres) {
    if (p.penyebut === 0) {
      peringatan.push({
        langkah: 2,
        pesan: `${p.proyek}: baseline belum tersedia, progres tidak dihitung.`,
      })
    }
  }
  return { galat, peringatan }
}

function salinIsi(isi: IsiLaporan): IsiLaporan {
  return structuredClone({
    ringkasanEksekutif: isi.ringkasanEksekutif,
    progres: isi.progres,
    aksi: isi.aksi,
    blocker: isi.blocker,
    keputusan: isi.keputusan,
    komitmen: isi.komitmen,
    sumber: isi.sumber,
    coaching: isi.coaching,
    dokumenHr: isi.dokumenHr,
    publikasi: isi.publikasi,
  })
}

export function finalkan(
  draf: DrafLaporan,
  now: Date,
  progresDasar?: readonly ProgresLaporan[],
): SnapshotLaporan {
  const { galat } = periksaFinalisasi(draf, progresDasar)
  if (galat.length > 0) {
    throw new Error(
      `Draf belum siap difinalisasi: ${galat.map((g) => g.pesan).join(" ")}`,
    )
  }
  const berubah =
    !progresDasar || perubahanProgres(progresDasar, draf.progres).length > 0
  return {
    id: draf.id,
    periode: { mulai: draf.periode.mulai, selesai: draf.periode.selesai },
    revisi: draf.revisi,
    dasarRevisi: draf.dasarRevisi,
    alasanKoreksi: berubah ? draf.alasanKoreksi.trim() : "",
    difinalkanPada: now.toISOString(),
    ...salinIsi(draf),
  }
}

export function buatKoreksi(snapshot: SnapshotLaporan, now: Date): DrafLaporan {
  return {
    id: snapshot.id,
    periode: { mulai: snapshot.periode.mulai, selesai: snapshot.periode.selesai },
    revisi: snapshot.revisi + 1,
    dasarRevisi: snapshot.revisi,
    alasanKoreksi: "",
    dibuatPada: now.toISOString(),
    ...salinIsi(snapshot),
  }
}

export function revisiTerbaru(laporan: Laporan): SnapshotLaporan | null {
  return laporan.revisi[laporan.revisi.length - 1] ?? null
}

export function periodeLaporan(laporan: Laporan): Periode {
  const sumber = revisiTerbaru(laporan) ?? laporan.draf
  if (!sumber) throw new Error(`Laporan ${laporan.id} tidak punya isi.`)
  return sumber.periode
}

export function progresDasarDraf(
  laporan: Laporan,
): readonly ProgresLaporan[] | undefined {
  const dasarRevisi = laporan.draf?.dasarRevisi
  if (dasarRevisi === null || dasarRevisi === undefined) return undefined
  return laporan.revisi.find((r) => r.revisi === dasarRevisi)?.progres
}

export function finalkanLaporan(laporan: Laporan, now: Date): Laporan {
  if (!laporan.draf) throw new Error("Laporan tidak punya draf untuk difinalisasi.")
  const terakhir = revisiTerbaru(laporan)
  if (
    terakhir &&
    now.getTime() < new Date(terakhir.difinalkanPada).getTime()
  ) {
    throw new RangeError("Waktu finalisasi lebih awal dari revisi sebelumnya.")
  }
  return {
    id: laporan.id,
    revisi: [
      ...laporan.revisi,
      finalkan(laporan.draf, now, progresDasarDraf(laporan)),
    ],
    draf: null,
  }
}

export function mulaiKoreksi(laporan: Laporan, now: Date): Laporan {
  const terakhir = revisiTerbaru(laporan)
  if (!terakhir) throw new Error("Belum ada revisi final untuk dikoreksi.")
  if (laporan.draf) throw new Error("Draf revisi sudah ada.")
  return { ...laporan, draf: buatKoreksi(terakhir, now) }
}

export function buangDraf(laporan: Laporan): Laporan | null {
  if (!laporan.draf) throw new Error("Laporan tidak punya draf untuk dibuang.")
  return laporan.revisi.length === 0 ? null : { ...laporan, draf: null }
}

export function periodeBerikut(
  laporan: readonly Laporan[],
  hariIni: KunciTanggal,
): Periode {
  const terakhir = laporan
    .map((l) => periodeLaporan(l).selesai)
    .reduce<KunciTanggal | null>(
      (maks, selesai) => (maks === null || selesai > maks ? selesai : maks),
      null,
    )
  const mulai =
    terakhir === null
      ? seninPekan(hariIni)
      : tambahHari(seninPekan(terakhir), 7)
  return { mulai, selesai: tambahHari(mulai, 4) }
}

export function laporanBaru(
  laporan: readonly Laporan[],
  live: DataLive,
  now: Date,
  hariIni: KunciTanggal,
): Laporan {
  const periode = periodeBerikut(laporan, hariIni)
  const draf = buatDraf(
    periode,
    live,
    now,
    idLaporan(
      periode,
      laporan.map((l) => l.id),
    ),
  )
  return { id: draf.id, revisi: [], draf }
}

export interface RingkasanLaporan {
  id: string
  mulai: KunciTanggal
  periode: string
  status: "draf" | "final"
  revisi: number | null
  revisiDraf: number | null
  difinalkanPada: string | null
}

export function ringkasLaporan(laporan: Laporan): RingkasanLaporan {
  const { mulai, selesai } = periodeLaporan(laporan)
  const terakhir = revisiTerbaru(laporan)
  return {
    id: laporan.id,
    mulai,
    periode: labelRentang(mulai, selesai),
    status: terakhir ? "final" : "draf",
    revisi: terakhir?.revisi ?? null,
    revisiDraf: terakhir && laporan.draf ? laporan.draf.revisi : null,
    difinalkanPada: terakhir?.difinalkanPada ?? null,
  }
}

export function persenProgres(
  progres: Pick<ProgresLaporan, "pembilang" | "penyebut">,
): number | null {
  return progres.penyebut > 0 ? progres.pembilang / progres.penyebut : null
}

export function totalProgres(progres: readonly ProgresLaporan[]) {
  const berbaseline = progres.filter((p) => p.penyebut > 0)
  const pembilang = berbaseline.reduce((jumlah, p) => jumlah + p.pembilang, 0)
  const penyebut = berbaseline.reduce((jumlah, p) => jumlah + p.penyebut, 0)
  return { pembilang, penyebut, persen: persenProgres({ pembilang, penyebut }) }
}

const NAMA_BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
]

export const bulanDari = (kunci: KunciTanggal) => kunci.slice(0, 7)

export function labelBulan(bulan: string): string {
  const [tahun, nomor] = bulan.split("-")
  return `${NAMA_BULAN[Number(nomor) - 1]} ${tahun}`
}

export function daftarBulan(
  laporan: readonly Laporan[],
  hariIni: KunciTanggal,
): string[] {
  const bulan = new Set([
    bulanDari(hariIni),
    ...laporan.map((l) => bulanDari(periodeLaporan(l).selesai)),
  ])
  return [...bulan].sort().reverse()
}

export function laporanDiBulan(
  laporan: readonly Laporan[],
  bulan: string,
): Laporan[] {
  return laporan
    .filter((l) => bulanDari(periodeLaporan(l).selesai) === bulan)
    .sort((a, b) => periodeLaporan(a).selesai.localeCompare(periodeLaporan(b).selesai))
}

export function bulanBahanDefault(
  laporan: readonly Laporan[],
  hariIni: KunciTanggal,
): string {
  const bulanFinal = laporan
    .filter((l) => revisiTerbaru(l) !== null)
    .map((l) => bulanDari(periodeLaporan(l).selesai))
    .sort()
  return bulanFinal[bulanFinal.length - 1] ?? bulanDari(hariIni)
}

export function jumlahPermintaanKeputusan(
  laporan: readonly Laporan[],
  actionId: string,
): number {
  return laporan.filter((l) =>
    revisiTerbaru(l)?.publikasi.keputusan.includes(actionId),
  ).length
}

export function paginasi<T>(
  items: readonly T[],
  kapasitas: number,
  bobot: (item: T) => number = () => 1,
): T[][] {
  if (!(kapasitas > 0) || !Number.isFinite(kapasitas)) {
    throw new RangeError(`Kapasitas harus bilangan positif: ${kapasitas}`)
  }
  const halaman: T[][] = []
  let isi: T[] = []
  let beban = 0
  for (const item of items) {
    const berat = bobot(item)
    if (!(berat > 0) || !Number.isFinite(berat)) {
      throw new RangeError(`Bobot harus bilangan positif: ${berat}`)
    }
    if (isi.length > 0 && beban + berat > kapasitas) {
      halaman.push(isi)
      isi = []
      beban = 0
    }
    isi.push(item)
    beban += berat
  }
  if (isi.length > 0) halaman.push(isi)
  return halaman
}

const SPASI = /\s/

function panjangHalaman(
  karakter: string[],
  awal: number,
  kapasitas: number,
  maksBaris: number,
): number {
  let selesai = 0
  let kolom = 0
  let panjang = 0
  while (awal + panjang < karakter.length && panjang < kapasitas) {
    if (karakter[awal + panjang] === "\n") {
      const baru = selesai + Math.max(1, Math.ceil(kolom / KARAKTER_PER_BARIS))
      if (baru > maksBaris) break
      selesai = baru
      kolom = 0
    } else {
      if (selesai + Math.ceil((kolom + 1) / KARAKTER_PER_BARIS) > maksBaris) break
      kolom++
    }
    panjang++
  }
  return panjang
}

function titikPotong(karakter: string[], awal: number, ukuran: number): number {
  const batas = awal + ukuran
  if (batas >= karakter.length) return karakter.length
  if (SPASI.test(karakter[batas]!)) return batas
  const minimal = awal + Math.ceil(ukuran / 2)
  for (let i = batas - 1; i >= minimal; i--) {
    if (karakter[i] === "\n") return i + 1
  }
  for (let i = batas - 1; i >= minimal; i--) {
    if (SPASI.test(karakter[i]!)) return i + 1
  }
  return batas
}

export function paginasiTeks(
  teks: string,
  kapasitas: number,
  maksBaris: number = Number.POSITIVE_INFINITY,
): string[] {
  if (!Number.isInteger(kapasitas) || kapasitas < 1) {
    throw new RangeError(`Kapasitas harus bilangan bulat positif: ${kapasitas}`)
  }
  if (!(maksBaris >= 1)) {
    throw new RangeError(`Batas baris harus minimal 1: ${maksBaris}`)
  }
  const karakter = Array.from(teks)
  const halaman: string[] = []
  let awal = 0
  while (awal < karakter.length) {
    const akhir = titikPotong(
      karakter,
      awal,
      panjangHalaman(karakter, awal, kapasitas, maksBaris),
    )
    halaman.push(karakter.slice(awal, akhir).join(""))
    awal = akhir
  }
  return halaman
}

export function hitungBaris(teks: string): number {
  const garis = teks.split("\n")
  if (garis.length > 1 && garis[garis.length - 1] === "") garis.pop()
  return garis.reduce(
    (jumlah, baris) =>
      jumlah + Math.max(1, Math.ceil(panjangTeks(baris) / KARAKTER_PER_BARIS)),
    0,
  )
}

export function teksSumber(sumber: readonly SumberLaporan[]): string {
  return sumber
    .map((s) => {
      const waktu = s.disinkronPada
        ? formatTanggalJam(s.disinkronPada)
        : "belum pernah disinkronkan"
      const state = s.state ? ` (${dataStateMeta[s.state].title})` : ""
      return `${s.nama} ${waktu}${state}`
    })
    .join("; ")
}

export interface BarisProgres {
  proyek: string
  pembilang: number
  penyebut: number
  persen: number | null
  narasi: string
  catatan: string | null
  lanjutan: boolean
}

export interface BarisBlocker extends BlockerLaporan {
  lanjutan: boolean
}

export type IsiSlide =
  | { jenis: "teks"; teks: string }
  | { jenis: "progres"; baris: BarisProgres[] }
  | { jenis: "blocker"; baris: BarisBlocker[] }
  | { jenis: "keputusan"; baris: KeputusanLaporan[] }
  | { jenis: "komitmen"; baris: KomitmenLaporan[] }
  | { jenis: "coaching"; baris: CatatanCoaching[] }
  | { jenis: "hr"; baris: DokumenHr[] }
  | { jenis: "kosong"; pesan: string }

export type BagianSlide = IsiSlide["jenis"] | "ringkasan"

export interface Slide {
  nomor: number
  bagian: Exclude<BagianSlide, "teks" | "kosong">
  judul: string
  halaman: number
  dariHalaman: number
  isi: IsiSlide
  sumber: string | null
  footer: string
}

export function footerSnapshot(
  s: Pick<SnapshotLaporan, "id" | "revisi" | "periode">,
): string {
  return `${s.id} · Revisi ${s.revisi} · ${labelRentang(s.periode.mulai, s.periode.selesai)}`
}

const baris = (teks: string) => (teks === "" ? 0 : hitungBaris(teks))

const potongTeks = (teks: string, maksBaris: number): string[] => {
  const bagian = paginasiTeks(teks, KAPASITAS_SLIDE.karakter, maksBaris)
  return bagian.length > 0 ? bagian : [""]
}

export function bangunSlide(snapshot: SnapshotLaporan): Slide[] {
  const pilihan = terpilih(snapshot)
  const footer = footerSnapshot(snapshot)
  const sumber = teksSumber(snapshot.sumber)
  const kapasitas = KAPASITAS_SLIDE.baris

  const teksKosong = teksProgresKosong(totalProgres(snapshot.progres).penyebut)
  const progres: BarisProgres[] = snapshot.progres.flatMap((p) =>
    potongTeks(p.narasi, kapasitas - 1).map((narasi, i) => ({
      proyek: p.proyek,
      pembilang: p.pembilang,
      penyebut: p.penyebut,
      persen: persenProgres(p),
      narasi,
      catatan: p.penyebut === 0 ? teksKosong : null,
      lanjutan: i > 0,
    })),
  )
  const blocker: BarisBlocker[] = pilihan.blocker.flatMap((b) =>
    potongTeks(b.dampak, kapasitas - 2).map((dampak, i) => ({
      ...b,
      dampak,
      lanjutan: i > 0,
    })),
  )

  const bagian: {
    bagian: Slide["bagian"]
    judul: string
    sumber: boolean
    halaman: IsiSlide[]
    kosong: string
  }[] = [
    {
      bagian: "ringkasan",
      judul: "Ringkasan eksekutif",
      sumber: false,
      halaman: paginasiTeks(
        snapshot.ringkasanEksekutif,
        KAPASITAS_SLIDE.karakter,
        kapasitas,
      ).map((teks) => ({ jenis: "teks", teks })),
      kosong: "Ringkasan eksekutif belum ditulis.",
    },
    {
      bagian: "progres",
      judul: "Progres per proyek",
      sumber: true,
      halaman: paginasi(progres, kapasitas, (b) => 1 + baris(b.narasi)).map(
        (isi) => ({ jenis: "progres", baris: isi }),
      ),
      kosong: "Belum ada proyek.",
    },
    {
      bagian: "blocker",
      judul: "Blocker dan dampaknya",
      sumber: true,
      halaman: paginasi(blocker, kapasitas, (b) => 2 + baris(b.dampak)).map(
        (isi) => ({ jenis: "blocker", baris: isi }),
      ),
      kosong: "Tidak ada blocker yang dipilih untuk Holding.",
    },
    {
      bagian: "keputusan",
      judul: "Keputusan yang diminta",
      sumber: true,
      halaman: paginasi(
        pilihan.keputusan,
        kapasitas,
        (k) => 2 + baris(k.pertanyaan),
      ).map((isi) => ({ jenis: "keputusan", baris: isi })),
      kosong: "Tidak ada keputusan yang diminta.",
    },
    {
      bagian: "komitmen",
      judul: "Komitmen minggu depan",
      sumber: true,
      halaman: paginasi(snapshot.komitmen, kapasitas, () => 2).map((isi) => ({
        jenis: "komitmen",
        baris: isi,
      })),
      kosong: "Belum ada komitmen untuk minggu depan.",
    },
  ]

  if (snapshot.publikasi.detailCoaching) {
    bagian.push({
      bagian: "coaching",
      judul: "Lampiran: detail coaching",
      sumber: false,
      halaman: paginasi(
        snapshot.coaching,
        kapasitas,
        (c) => 1 + baris(c.catatan),
      ).map((isi) => ({ jenis: "coaching", baris: isi })),
      kosong: "Tidak ada catatan coaching.",
    })
  }
  if (snapshot.publikasi.dokumenHr) {
    bagian.push({
      bagian: "hr",
      judul: "Lampiran: dokumen HR",
      sumber: false,
      halaman: paginasi(
        snapshot.dokumenHr,
        kapasitas,
        (d) => 1 + baris(d.keterangan),
      ).map((isi) => ({ jenis: "hr", baris: isi })),
      kosong: "Tidak ada dokumen HR.",
    })
  }

  let nomor = 0
  return bagian.flatMap((b) => {
    const halaman: IsiSlide[] =
      b.halaman.length > 0 ? b.halaman : [{ jenis: "kosong", pesan: b.kosong }]
    return halaman.map((isi, i) => ({
      nomor: ++nomor,
      bagian: b.bagian,
      judul: b.judul,
      halaman: i + 1,
      dariHalaman: halaman.length,
      isi,
      sumber: b.sumber ? sumber : null,
      footer,
    }))
  })
}

export type Sel =
  | { tipe: "teks"; nilai: string }
  | { tipe: "angka"; nilai: number }
  | { tipe: "persen"; nilai: number }
  | { tipe: "tanggal"; nilai: Date }
  | { tipe: "waktu"; nilai: Date }
  | { tipe: "kosong" }

export interface SheetKolom {
  judul: string
  lebar: number
}

export interface Sheet {
  nama: string
  kolom: SheetKolom[]
  baris: Sel[][]
}

export type ModeEkspor = "holding" | "internal"

const KOSONG: Sel = { tipe: "kosong" }
const teks = (nilai: string): Sel => ({ tipe: "teks", nilai })
const angka = (nilai: number): Sel => ({ tipe: "angka", nilai })
const persen = (nilai: number | null): Sel =>
  nilai === null ? KOSONG : { tipe: "persen", nilai }
const tanggal = (kunci: KunciTanggal): Sel => ({
  tipe: "tanggal",
  nilai: tanggalDariKunci(kunci),
})
const waktu = (iso: string | null): Sel =>
  iso === null ? KOSONG : { tipe: "waktu", nilai: new Date(iso) }
const yaTidak = (nilai: boolean) => teks(nilai ? "Ya" : "Tidak")

export function formatSel(sel: Sel): string {
  switch (sel.tipe) {
    case "teks":
      return sel.nilai
    case "angka":
      return formatAngka(sel.nilai)
    case "persen":
      return formatPersen(sel.nilai * 100)
    case "tanggal":
      return formatTanggal(sel.nilai)
    case "waktu":
      return formatTanggalJam(sel.nilai)
    case "kosong":
      return ""
  }
}

function keteranganSumber(s: SumberLaporan): string {
  const state = s.state ? `${dataStateMeta[s.state].title} · ` : ""
  return `${state}${s.cakupan}${s.catatan ? ` · ${s.catatan}` : ""}`
}

export function bangunWorkbook(
  snapshot: SnapshotLaporan,
  mode: ModeEkspor,
): Sheet[] {
  const internal = mode === "internal"
  const pilihan = terpilih(snapshot)
  const total = totalProgres(snapshot.progres)
  const termasuk = (daftar: readonly string[], id: string) => daftar.includes(id)

  const ringkasan: Sheet = {
    nama: "Ringkasan",
    kolom: [
      { judul: "Butir", lebar: 30 },
      { judul: "Nilai", lebar: 60 },
      { judul: "Keterangan", lebar: 56 },
    ],
    baris: [
      [teks("Jenis ekspor"), teks(internal ? "Ekspor internal rinci" : "Materi Holding"), KOSONG],
      [teks("ID snapshot"), teks(snapshot.id), KOSONG],
      [
        teks("Revisi"),
        angka(snapshot.revisi),
        teks(
          snapshot.dasarRevisi === null
            ? "Revisi pertama"
            : `Koreksi atas revisi ${snapshot.dasarRevisi}${snapshot.alasanKoreksi ? `. Alasan koreksi angka: ${snapshot.alasanKoreksi}` : ""}`,
        ),
      ],
      [teks("Periode mulai (WIB)"), tanggal(snapshot.periode.mulai), KOSONG],
      [teks("Periode selesai (WIB)"), tanggal(snapshot.periode.selesai), KOSONG],
      [teks("Difinalkan (WIB)"), waktu(snapshot.difinalkanPada), KOSONG],
      [teks("Ringkasan eksekutif"), teks(snapshot.ringkasanEksekutif), KOSONG],
      [
        teks("Komitmen terpenuhi"),
        total.persen === null ? KOSONG : angka(total.pembilang),
        teks(
          total.persen === null
            ? TEKS_TANPA_BASELINE
            : "Proyek tanpa komitmen awal tidak dihitung",
        ),
      ],
      [
        teks("Komitmen awal"),
        total.persen === null ? KOSONG : angka(total.penyebut),
        KOSONG,
      ],
      [teks("Persentase terpenuhi"), persen(total.persen), KOSONG],
      [teks("Item untuk Holding"), angka(pilihan.aksi.length), KOSONG],
      [teks("Blocker"), angka(pilihan.blocker.length), KOSONG],
      [teks("Keputusan yang diminta"), angka(pilihan.keputusan.length), KOSONG],
      [teks("Komitmen minggu depan"), angka(snapshot.komitmen.length), KOSONG],
      ...snapshot.sumber.map((s) => [
        teks(`Sumber: ${s.nama}`),
        waktu(s.disinkronPada),
        teks(keteranganSumber(s)),
      ]),
    ],
  }

  const progres: Sheet = {
    nama: "Progres proyek",
    kolom: [
      { judul: "Proyek", lebar: 24 },
      { judul: "Komitmen terpenuhi", lebar: 20 },
      { judul: "Komitmen awal", lebar: 16 },
      { judul: "Persentase", lebar: 14 },
      { judul: "Narasi", lebar: 60 },
      { judul: "Catatan data", lebar: 28 },
    ],
    baris: snapshot.progres.map((p) => [
      teks(p.proyek),
      p.penyebut === 0 ? KOSONG : angka(p.pembilang),
      p.penyebut === 0 ? KOSONG : angka(p.penyebut),
      persen(persenProgres(p)),
      teks(p.narasi),
      teks(p.penyebut === 0 ? teksProgresKosong(total.penyebut) : ""),
    ]),
  }

  const aksiBaris = new Map<
    string,
    { item: ItemDasar; pertanyaan: string | null; kelompok: string[] }
  >()
  const daftarAksi = internal ? snapshot.aksi : pilihan.aksi
  for (const a of daftarAksi) {
    aksiBaris.set(a.id, {
      item: a,
      pertanyaan: a.pertanyaan,
      kelompok: ["Item Holding"],
    })
  }
  for (const k of snapshot.komitmen) {
    const ada = aksiBaris.get(k.id)
    if (ada) ada.kelompok.push("Komitmen minggu depan")
    else
      aksiBaris.set(k.id, {
        item: k,
        pertanyaan: null,
        kelompok: ["Komitmen minggu depan"],
      })
  }
  const aksi: Sheet = {
    nama: "Action items",
    kolom: [
      { judul: "Kunci tiket", lebar: 14 },
      { judul: "Judul", lebar: 52 },
      { judul: "Proyek", lebar: 20 },
      { judul: "PIC", lebar: 22 },
      { judul: "Status", lebar: 14 },
      { judul: "Tenggat", lebar: 14 },
      { judul: "Kelompok", lebar: 40 },
      { judul: "Pertanyaan atau keputusan", lebar: 52 },
      ...(internal ? [{ judul: "Masuk materi Holding", lebar: 20 }] : []),
    ],
    baris: [...aksiBaris.values()].map(({ item, pertanyaan, kelompok }) => [
      teks(item.key),
      teks(item.judul),
      teks(item.proyek),
      teks(item.pic),
      teks(item.statusLabel),
      tanggal(item.tenggat),
      teks(kelompok.join("; ")),
      teks(pertanyaan ?? ""),
      ...(internal
        ? [yaTidak(termasuk(snapshot.publikasi.aksi, item.id))]
        : []),
    ]),
  }

  const daftarBlocker = internal ? snapshot.blocker : pilihan.blocker
  const daftarKeputusan = internal ? snapshot.keputusan : pilihan.keputusan
  const blockerKeputusan: Sheet = {
    nama: "Blocker dan keputusan",
    kolom: [
      { judul: "Jenis", lebar: 12 },
      { judul: "Kunci tiket", lebar: 14 },
      { judul: "Judul", lebar: 52 },
      { judul: "Proyek", lebar: 20 },
      { judul: "PIC", lebar: 22 },
      { judul: "Dampak atau pertanyaan", lebar: 60 },
      { judul: "Pihak yang bertindak berikutnya", lebar: 30 },
      { judul: "Tenggat", lebar: 14 },
      ...(internal ? [{ judul: "Masuk materi Holding", lebar: 20 }] : []),
    ],
    baris: [
      ...daftarBlocker.map((b) => [
        teks("Blocker"),
        teks(b.key),
        teks(b.judul),
        teks(b.proyek),
        teks(b.pic),
        teks(b.dampak.trim() === "" ? DAMPAK_KOSONG : b.dampak),
        teks(b.pihakBerikutnya),
        tanggal(b.tenggat),
        ...(internal
          ? [yaTidak(termasuk(snapshot.publikasi.blocker, b.id))]
          : []),
      ]),
      ...daftarKeputusan.map((k) => [
        teks("Keputusan"),
        teks(k.key),
        teks(k.judul),
        teks(k.proyek),
        teks(k.pic),
        teks(k.pertanyaan),
        teks(k.pemutus),
        tanggal(k.tenggat),
        ...(internal
          ? [yaTidak(termasuk(snapshot.publikasi.keputusan, k.id))]
          : []),
      ]),
    ],
  }

  const sheets = [ringkasan, progres, aksi, blockerKeputusan]

  if (internal) {
    sheets.push({
      nama: "Sumber data",
      kolom: [
        { judul: "Sumber", lebar: 20 },
        { judul: "Disinkronkan (WIB)", lebar: 26 },
        { judul: "Keadaan data", lebar: 20 },
        { judul: "Cakupan", lebar: 36 },
        { judul: "Catatan", lebar: 56 },
      ],
      baris: snapshot.sumber.map((s) => [
        teks(s.nama),
        waktu(s.disinkronPada),
        teks(s.state ? dataStateMeta[s.state].title : "Lengkap"),
        teks(s.cakupan),
        teks(s.catatan ?? ""),
      ]),
    })
  }
  if (snapshot.publikasi.detailCoaching) {
    sheets.push({
      nama: "Detail coaching",
      kolom: [
        { judul: "PIC", lebar: 24 },
        { judul: "Catatan coaching", lebar: 80 },
      ],
      baris: snapshot.coaching.map((c) => [teks(c.pic), teks(c.catatan)]),
    })
  }
  if (snapshot.publikasi.dokumenHr) {
    sheets.push({
      nama: "Dokumen HR",
      kolom: [
        { judul: "Judul dokumen", lebar: 44 },
        { judul: "Keterangan", lebar: 60 },
      ],
      baris: snapshot.dokumenHr.map((d) => [teks(d.judul), teks(d.keterangan)]),
    })
  }
  return sheets
}
