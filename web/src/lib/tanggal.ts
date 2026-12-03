import { formatTanggal, type DateInput } from "./format.ts"

export type KunciTanggal = string

const WIB_OFFSET_MS = 7 * 3_600_000
const HARI_MS = 86_400_000
const POLA_KUNCI = /^(\d{4})-(\d{2})-(\d{2})$/
const POLA_JAM = /^([01]\d|2[0-3]):([0-5]\d)$/

function utcMs(tahun: number, bulan: number, hari: number): number {
  const tanggal = new Date(0)
  tanggal.setUTCFullYear(tahun, bulan - 1, hari)
  return tanggal.getTime()
}

function uraiKunci(teks: string): [number, number, number] | null {
  const cocok = POLA_KUNCI.exec(teks)
  if (!cocok) return null
  const [tahun, bulan, hari] = [Number(cocok[1]), Number(cocok[2]), Number(cocok[3])]
  if (tahun < 1) return null
  const tanggal = new Date(utcMs(tahun, bulan, hari))
  const valid =
    tanggal.getUTCFullYear() === tahun &&
    tanggal.getUTCMonth() === bulan - 1 &&
    tanggal.getUTCDate() === hari
  return valid ? [tahun, bulan, hari] : null
}

function wajibUrai(kunci: KunciTanggal): [number, number, number] {
  const hasil = uraiKunci(kunci)
  if (!hasil) throw new RangeError(`Kunci tanggal tidak valid: ${kunci}`)
  return hasil
}

function kunciDariUtcMs(ms: number): KunciTanggal {
  const kunci = new Date(ms).toISOString().slice(0, 10)
  if (!POLA_KUNCI.test(kunci)) throw new RangeError(`Tanggal di luar rentang: ${kunci}`)
  return kunci
}

export function kunciWib(nilai: DateInput): KunciTanggal {
  const ms = (nilai instanceof Date ? nilai : new Date(nilai)).getTime()
  return kunciDariUtcMs(ms + WIB_OFFSET_MS)
}

export function tanggalDariKunci(kunci: KunciTanggal, jam = "12:00"): Date {
  const [tahun, bulan, hari] = wajibUrai(kunci)
  const waktu = POLA_JAM.exec(jam)
  if (!waktu) throw new RangeError(`Jam tidak valid: ${jam}`)
  const menit = Number(waktu[1]) * 60 + Number(waktu[2])
  return new Date(utcMs(tahun, bulan, hari) + menit * 60_000 - WIB_OFFSET_MS)
}

export function tambahHari(kunci: KunciTanggal, n: number): KunciTanggal {
  if (!Number.isInteger(n)) throw new RangeError(`Jumlah hari harus bilangan bulat: ${n}`)
  const [tahun, bulan, hari] = wajibUrai(kunci)
  return kunciDariUtcMs(utcMs(tahun, bulan, hari) + n * HARI_MS)
}

export function hariKe(kunci: KunciTanggal): number {
  const [tahun, bulan, hari] = wajibUrai(kunci)
  const hariUtc = new Date(utcMs(tahun, bulan, hari)).getUTCDay()
  return hariUtc === 0 ? 7 : hariUtc
}

export function seninPekan(kunci: KunciTanggal): KunciTanggal {
  return tambahHari(kunci, 1 - hariKe(kunci))
}

export function hariPekan(kunci: KunciTanggal): KunciTanggal[] {
  const senin = seninPekan(kunci)
  return Array.from({ length: 7 }, (_, i) => tambahHari(senin, i))
}

export function labelRentang(mulai: KunciTanggal, selesai: KunciTanggal): string {
  const awal = formatTanggal(tanggalDariKunci(mulai))
  const akhir = formatTanggal(tanggalDariKunci(selesai))
  if (awal === akhir) return akhir

  const [hariAwal, bulanAwal, tahunAwal] = awal.split(" ")
  const [hariAkhir, bulanAkhir, tahunAkhir] = akhir.split(" ")
  if (tahunAwal !== tahunAkhir) return `${awal} – ${akhir}`
  if (bulanAwal !== bulanAkhir) {
    return `${hariAwal} ${bulanAwal} – ${hariAkhir} ${bulanAkhir} ${tahunAkhir}`
  }
  return `${hariAwal} – ${hariAkhir} ${bulanAkhir} ${tahunAkhir}`
}

export function parseTanggalInput(teks: string): KunciTanggal | null {
  return uraiKunci(teks) ? teks : null
}
