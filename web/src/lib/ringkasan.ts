import type { ActionItem } from "../fixtures/actions.ts"
import { filterTampilan, type Tampilan } from "./actions.ts"
import type { KunciTanggal } from "./tanggal.ts"

export const kartuKpi = [
  { tampilan: "menunggu-ari", label: "Keputusan menunggu Ari" },
  { tampilan: "follow-up-hari-ini", label: "Follow-up hari ini" },
  { tampilan: "terlambat", label: "Terlambat" },
  { tampilan: "menunggu-pic-lain", label: "Menunggu PIC lain" },
  { tampilan: "untuk-holding", label: "Item untuk Holding" },
] as const satisfies readonly { tampilan: Tampilan; label: string }[]

export type TampilanKpi = (typeof kartuKpi)[number]["tampilan"]

export const hrefTampilan = (tampilan: Tampilan) =>
  `/actions?tampilan=${tampilan}`

export const hrefAction = (id: string) => `/actions?id=${id}`

export const hrefRapat = (id: string) => `/kalender?id=${id}`

export const hrefRetro = (mulai: KunciTanggal) => `/retrospective?minggu=${mulai}`

const menurut = (a: ActionItem, b: ActionItem, kunci: "deadline" | "followUp") =>
  a[kunci].localeCompare(b[kunci]) ||
  a.followUp.localeCompare(b.followUp) ||
  a.id.localeCompare(b.id)

export function daftarKpi(
  items: readonly ActionItem[],
  today: KunciTanggal,
): Record<TampilanKpi, ActionItem[]> {
  const ambil = (tampilan: TampilanKpi, kunci: "deadline" | "followUp") =>
    filterTampilan(items, tampilan, today).sort((a, b) => menurut(a, b, kunci))

  return {
    "menunggu-ari": ambil("menunggu-ari", "deadline"),
    "follow-up-hari-ini": ambil("follow-up-hari-ini", "deadline"),
    terlambat: ambil("terlambat", "followUp"),
    "menunggu-pic-lain": ambil("menunggu-pic-lain", "deadline"),
    "untuk-holding": ambil("untuk-holding", "deadline"),
  }
}

export function rapatBerikutnya<T extends { mulai: string }>(
  agenda: readonly T[],
  now: Date,
): T | null {
  return agenda.find((rapat) => Date.parse(rapat.mulai) > now.getTime()) ?? null
}
