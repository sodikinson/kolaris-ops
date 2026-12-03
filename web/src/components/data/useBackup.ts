import * as React from "react"
import { get, type GalatApi } from "@/lib/api"
import type { InfoBackup, InfoMeta } from "@/lib/backup"

export type KeadaanBackup =
  | { jenis: "memuat" }
  | { jenis: "gagal"; galat: GalatApi; mencoba: boolean }
  | { jenis: "siap"; meta: InfoMeta; info: InfoBackup }

const AWAL: KeadaanBackup = { jenis: "memuat" }

let keadaan: KeadaanBackup = AWAL
let berjalan = false
let ulangi = false
const pendengar = new Set<() => void>()

function atur(baru: KeadaanBackup) {
  keadaan = baru
  pendengar.forEach((beri) => beri())
}

function muat() {
  if (berjalan) {
    ulangi = true
    return
  }
  berjalan = true
  Promise.all([get<InfoMeta>("/api/meta"), get<InfoBackup>("/api/backup")])
    .then(([meta, info]) => atur({ jenis: "siap", meta, info }))
    .catch((galat: unknown) =>
      atur({ jenis: "gagal", galat: galat as GalatApi, mencoba: false }),
    )
    .finally(() => {
      berjalan = false
      if (ulangi) {
        ulangi = false
        muat()
      }
    })
}

function muatUlang() {
  if (keadaan.jenis === "gagal") atur({ ...keadaan, mencoba: true })
  muat()
}

const langganan = (beri: () => void) => {
  pendengar.add(beri)
  return () => pendengar.delete(beri)
}

export function useBackup() {
  const sekarang = React.useSyncExternalStore(
    langganan,
    () => keadaan,
    () => AWAL,
  )
  React.useEffect(() => {
    if (keadaan.jenis === "memuat") muat()
  }, [])
  return { keadaan: sekarang, muatUlang }
}
