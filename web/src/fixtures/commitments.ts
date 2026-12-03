import { waktuPembaruanBaseline } from "../lib/retro.ts"
import { pekanRetro } from "./retro.ts"

export interface PekanKomitmen {
  mulai: string
  label: string
  pembilang: number
  penyebut: number
  persen: number
  actionSelesai: number
  actionDibuka: number
}

const pekan = (
  mulai: string,
  label: string,
  pembilang: number,
  penyebut: number,
  actionSelesai: number,
  actionDibuka: number,
): PekanKomitmen => ({
  mulai,
  label,
  pembilang,
  penyebut,
  persen: Math.round((pembilang / penyebut) * 1000) / 10,
  actionSelesai,
  actionDibuka,
})

export const pekanKomitmen: readonly PekanKomitmen[] = [
  pekan("2026-10-05", "5 Okt", 6, 9, 8, 9),
  pekan("2026-10-12", "12 Okt", 7, 10, 10, 11),
  pekan("2026-10-19", "19 Okt", 6, 10, 7, 8),
  pekan("2026-10-26", "26 Okt", 8, 11, 11, 12),
  pekan("2026-11-02", "2 Nov", 7, 9, 9, 10),
  pekan("2026-11-09", "9 Nov", 9, 12, 13, 12),
  pekan("2026-11-16", "16 Nov", 8, 10, 12, 13),
  pekan("2026-11-23", "23 Nov", 9, 11, 14, 13),
]

export const pekanTerakhir = pekanKomitmen[pekanKomitmen.length - 1]!

const waktuBaseline = (id: string) =>
  waktuPembaruanBaseline(pekanRetro.find((pekan) => pekan.id === id)!.baseline!)

export const retroSelesaiPada = waktuBaseline("2026-11-23")

export const retroPekanIniPada = waktuBaseline("2026-11-30")
