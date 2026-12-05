import {
  jenisRapatLabel,
  kejadianPertamaSegmen,
  menitDalamHari,
  pengecualianBerlaku,
  segmenSeri,
  type MeetingSeries,
  type PengecualianPertemuan,
  type PolaRutin,
  type SegmenSeri,
} from "./kalender.ts"
import { tambahHari, tanggalDariKunci, type KunciTanggal } from "./tanggal.ts"

const ZONA = "Asia/Jakarta"
const KODE_HARI = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"] as const
const BATAS_OKTET = 75
const encoder = new TextEncoder()

export function escapeTeks(teks: string): string {
  return teks
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n")
}

export function lipatBaris(baris: string): string {
  if (encoder.encode(baris).length <= BATAS_OKTET) return baris
  const potongan: string[] = []
  let saatIni = ""
  let oktet = 0
  let batas = BATAS_OKTET
  for (const karakter of baris) {
    const ukuran = encoder.encode(karakter).length
    if (oktet + ukuran > batas) {
      potongan.push(saatIni)
      saatIni = ""
      oktet = 0
      batas = BATAS_OKTET - 1
    }
    saatIni += karakter
    oktet += ukuran
  }
  potongan.push(saatIni)
  return potongan.join("\r\n ")
}

function waktuLokal(tanggal: KunciTanggal, jam: string): string {
  return `${tanggal.replaceAll("-", "")}T${jam.replace(":", "")}00`
}

function waktuSelesai(tanggal: KunciTanggal, jam: string, durasiMenit: number): string {
  const total = menitDalamHari(jam) + durasiMenit
  const sisa = total % 1440
  const dua = (n: number) => String(n).padStart(2, "0")
  return waktuLokal(
    tambahHari(tanggal, Math.floor(total / 1440)),
    `${dua(Math.floor(sisa / 60))}:${dua(sisa % 60)}`,
  )
}

function stempelUtc(waktu: Date): string {
  return waktu.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z")
}

function aturanUlang(pola: Exclude<PolaRutin, { tipe: "sekali" }>): string {
  switch (pola.tipe) {
    case "mingguan":
      return `FREQ=WEEKLY;BYDAY=${KODE_HARI[pola.hari - 1]}`
    case "siklus":
      return `FREQ=DAILY;INTERVAL=${pola.hariSiklus}`
    case "bulanan-tanggal":
      return `FREQ=MONTHLY;BYMONTHDAY=${pola.tanggal}`
    case "bulanan-urutan":
      return `FREQ=MONTHLY;BYDAY=${pola.urutan}${KODE_HARI[pola.hari - 1]}`
  }
}

export function uidSeri(serieId: string, urutan = 0): string {
  return `${serieId}${urutan === 0 ? "" : `-v${urutan + 1}`}@kolaris-ops.local`
}

interface IsiPertemuan {
  judul: string
  tanggal: KunciTanggal
  jam: string
  durasiMenit: number
  lokasi: string
  tautan: string | null
  pengingatMenit: number | null
}

function barisPertemuan(
  seri: MeetingSeries,
  uid: string,
  isi: IsiPertemuan,
  stempel: string,
  tambahan: string[],
): string[] {
  const baris = [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${stempel}`,
    ...tambahan,
    `DTSTART;TZID=${ZONA}:${waktuLokal(isi.tanggal, isi.jam)}`,
    `DTEND;TZID=${ZONA}:${waktuSelesai(isi.tanggal, isi.jam, isi.durasiMenit)}`,
  ]
  return [
    ...baris,
    `SUMMARY:${escapeTeks(isi.judul)}`,
    ...(isi.lokasi ? [`LOCATION:${escapeTeks(isi.lokasi)}`] : []),
    ...(isi.tautan ? [`URL:${isi.tautan}`] : []),
    `DESCRIPTION:${escapeTeks(`${jenisRapatLabel[seri.jenis]}. Salinan jadwal dari kolaris-ops saat ekspor.`)}`,
    ...(isi.pengingatMenit === null
      ? []
      : [
          "BEGIN:VALARM",
          "ACTION:DISPLAY",
          `TRIGGER:-PT${isi.pengingatMenit}M`,
          `DESCRIPTION:${escapeTeks(isi.judul)}`,
          "END:VALARM",
        ]),
    "END:VEVENT",
  ]
}

function batasUtc(sampaiSebelum: KunciTanggal): string {
  return stempelUtc(new Date(tanggalDariKunci(sampaiSebelum, "00:00").getTime() - 1000))
}

function barisSegmen(
  seri: MeetingSeries,
  segmen: SegmenSeri,
  berlaku: readonly PengecualianPertemuan[],
  stempel: string,
): string[] {
  const pertama = kejadianPertamaSegmen(segmen)
  if (!pertama) return []
  const { nilai } = segmen
  const uid = uidSeri(seri.id, segmen.urutan)
  const milikSegmen = berlaku.filter(
    (item) =>
      (segmen.dari === null || item.tanggalAsli >= segmen.dari) &&
      (segmen.sampaiSebelum === null || item.tanggalAsli < segmen.sampaiSebelum),
  )
  if (nilai.pola.tipe === "sekali") {
    const [pengecualianSatu] = milikSegmen
    if (pengecualianSatu?.jenis === "batal") return []
    return barisPertemuan(
      seri,
      uid,
      pengecualianSatu ? { ...nilai, ...pengecualianSatu } : { ...nilai, tanggal: pertama },
      stempel,
      [],
    )
  }
  const dibatalkan = milikSegmen
    .filter((item) => item.jenis === "batal")
    .map((item) => waktuLokal(item.tanggalAsli, nilai.jam))
    .sort()

  const induk = barisPertemuan(
    seri,
    uid,
    { ...nilai, tanggal: pertama },
    stempel,
    [],
  )
  const aturan = aturanUlang(nilai.pola)
  const sisipan = [
    `RRULE:${segmen.sampaiSebelum ? `${aturan};UNTIL=${batasUtc(segmen.sampaiSebelum)}` : aturan}`,
    ...(dibatalkan.length > 0 ? [`EXDATE;TZID=${ZONA}:${dibatalkan.join(",")}`] : []),
  ]
  const awalDtend = induk.findIndex((baris) => baris.startsWith("DTEND"))
  induk.splice(awalDtend + 1, 0, ...sisipan)

  const diubah = milikSegmen
    .sort((a, b) => a.tanggalAsli.localeCompare(b.tanggalAsli))
    .flatMap((item) =>
      item.jenis === "ubah"
        ? barisPertemuan(
            seri,
            uid,
            {
              ...item,
              judul: nilai.judul,
              pengingatMenit: nilai.pengingatMenit,
            },
            stempel,
            [`RECURRENCE-ID;TZID=${ZONA}:${waktuLokal(item.tanggalAsli, nilai.jam)}`],
          )
        : [],
    )
  return [...induk, ...diubah]
}

function barisSeri(
  seri: MeetingSeries,
  pengecualian: readonly PengecualianPertemuan[],
  stempel: string,
): string[] {
  const berlaku = pengecualianBerlaku(seri, pengecualian)
  return segmenSeri(seri).flatMap((segmen) =>
    barisSegmen(seri, segmen, berlaku, stempel),
  )
}

const ZONA_WAKTU = [
  "BEGIN:VTIMEZONE",
  `TZID:${ZONA}`,
  "BEGIN:STANDARD",
  "DTSTART:19700101T000000",
  "TZOFFSETFROM:+0700",
  "TZOFFSETTO:+0700",
  "TZNAME:WIB",
  "END:STANDARD",
  "END:VTIMEZONE",
]

export function ringkasIcs(
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
): { rangkaian: number; sekali: number; pengecualian: number } {
  const aktif = rangkaian.filter((seri) => seri.aktif)
  const berulang = aktif.filter((seri) => seri.pola.tipe !== "sekali")
  return {
    rangkaian: berulang.length,
    sekali: aktif.filter(
      (seri) =>
        seri.pola.tipe === "sekali" &&
        !pengecualianBerlaku(seri, pengecualian).some((item) => item.jenis === "batal"),
    ).length,
    pengecualian: berulang.reduce(
      (total, seri) => total + pengecualianBerlaku(seri, pengecualian).length,
      0,
    ),
  }
}

export function bangunIcs(
  rangkaian: readonly MeetingSeries[],
  pengecualian: readonly PengecualianPertemuan[],
  sekarang: Date,
): string {
  const stempel = stempelUtc(sekarang)
  const baris = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//kolaris-ops//Kalender//ID",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:kolaris-ops",
    `X-WR-TIMEZONE:${ZONA}`,
    ...ZONA_WAKTU,
    ...rangkaian
      .filter((seri) => seri.aktif)
      .flatMap((seri) => barisSeri(seri, pengecualian, stempel)),
    "END:VCALENDAR",
  ]
  return `${baris.map(lipatBaris).join("\r\n")}\r\n`
}
