import * as React from "react"
import type { ActionItem, Orang, Proyek } from "@/lib/actions"
import { GalatApi, get } from "@/lib/api"

export interface DataAction {
  sekarang: string
  hariIni: string
  items: ActionItem[]
  orang: Orang[]
  proyek: Proyek[]
}

export type KeadaanData =
  | { jenis: "memuat" }
  | { jenis: "gagal"; galat: GalatApi; mencoba: boolean }
  | { jenis: "siap"; data: DataAction }

const AWAL: KeadaanData = { jenis: "memuat" }

let keadaan: KeadaanData = AWAL
let berjalan: Promise<void> | null = null
const pendengar = new Set<() => void>()

function atur(baru: KeadaanData) {
  keadaan = baru
  pendengar.forEach((beri) => beri())
}

// ponytail: data dimuat sekali per halaman; tab yang dibiarkan terbuka melewati tengah malam menahan hariIni lama sampai dimuat ulang. Upgrade: muat ulang saat visibilitychange.
function muat() {
  berjalan ??= Promise.all([
    get<{ sekarang: string; hariIni: string; items: ActionItem[] }>(
      "/api/actions",
    ),
    get<Orang[]>("/api/people"),
    get<Proyek[]>("/api/projects"),
  ])
    .then(([aksi, orang, proyek]) =>
      atur({
        jenis: "siap",
        data: {
          sekarang: aksi.sekarang,
          hariIni: aksi.hariIni,
          items: aksi.items,
          orang,
          proyek,
        },
      }),
    )
    .catch((galat: unknown) =>
      atur({
        jenis: "gagal",
        galat:
          galat instanceof GalatApi
            ? galat
            : new GalatApi(0, "Data tidak dapat dimuat."),
        mencoba: false,
      }),
    )
    .finally(() => {
      berjalan = null
    })
  return berjalan
}

function muatUlang() {
  if (keadaan.jenis === "gagal") atur({ ...keadaan, mencoba: true })
  void muat()
}

const langganan = (beri: () => void) => {
  pendengar.add(beri)
  return () => pendengar.delete(beri)
}

export function useDataAction() {
  const sekarang = React.useSyncExternalStore(
    langganan,
    () => keadaan,
    () => AWAL,
  )
  React.useEffect(() => {
    if (keadaan.jenis === "memuat") void muat()
  }, [])
  return { keadaan: sekarang, muatUlang }
}
