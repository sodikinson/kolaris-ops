const LOCALE = "id-ID"
const TIME_ZONE = "Asia/Jakarta"
const WIB_OFFSET_MS = 7 * 3_600_000
const HARI_MS = 86_400_000

export type DateInput = Date | string | number

const tanggalFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  year: "numeric",
})

const tanggalPendekFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
})

const hariTanggalFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
})

const jamFormat = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
})

const SATUAN_RELATIF = [
  { nama: "menit", detik: 60, batas: 3600 },
  { nama: "jam", detik: 3600, batas: 86400 },
  { nama: "hari", detik: 86400, batas: 30 * 86400 },
] as const

function toDate(nilai: DateInput): Date {
  return nilai instanceof Date ? nilai : new Date(nilai)
}

export function formatTanggal(nilai: DateInput): string {
  return tanggalFormat.format(toDate(nilai))
}

export function formatTanggalPendek(nilai: DateInput): string {
  return tanggalPendekFormat.format(toDate(nilai))
}

export function formatHariTanggal(nilai: DateInput): string {
  return hariTanggalFormat.format(toDate(nilai))
}

export function formatJam(nilai: DateInput): string {
  return `${jamFormat.format(toDate(nilai))} WIB`
}

export function formatTanggalJam(nilai: DateInput): string {
  return `${formatTanggal(nilai)} ${formatJam(nilai)}`
}

export function formatAngka(nilai: number, fractionDigits = 0): string {
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
  }).format(nilai)
}

export type FormatPersenOptions = {
  fractionDigits?: number
  signed?: boolean
}

export function formatPersen(
  persen: number,
  { fractionDigits = 0, signed = false }: FormatPersenOptions = {},
): string {
  const angka = new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: fractionDigits,
    signDisplay: signed ? "exceptZero" : "auto",
  }).format(persen)
  return `${angka}%`
}

function selisihHariWib(a: DateInput, b: DateInput): number {
  const hariKe = (nilai: DateInput) =>
    Math.floor((toDate(nilai).getTime() + WIB_OFFSET_MS) / HARI_MS)
  return Math.abs(hariKe(a) - hariKe(b))
}

export function formatRelatif(nilai: DateInput, now: DateInput): string {
  const selisih = toDate(nilai).getTime() - toDate(now).getTime()
  const detik = Math.abs(selisih) / 1000

  if (detik < 60) return "baru saja"

  for (const satuan of SATUAN_RELATIF) {
    if (detik < satuan.batas) {
      const jumlah = formatAngka(
        satuan.nama === "hari"
          ? selisihHariWib(nilai, now)
          : Math.floor(detik / satuan.detik),
      )
      return selisih < 0
        ? `${jumlah} ${satuan.nama} lalu`
        : `dalam ${jumlah} ${satuan.nama}`
    }
  }

  return formatTanggal(nilai)
}
