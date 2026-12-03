import * as React from "react"
import type { BerkasVault, CatatanTerindeks } from "@/fixtures/documents"
import {
  indeksKanBaru,
  pindaiVault,
  selesaikanKonflik,
  sha256Hex,
  type PilihanKonflik,
} from "@/lib/dokumen"

export interface HasilSegarkan {
  baru: number
  berubah: string[]
  hilang: string[]
  sama: number
}

interface Awal {
  indeks: readonly CatatanTerindeks[]
  disk: readonly BerkasVault[]
  diindeksPada: string
}

export function useVault(awal: Awal, sekarang: string) {
  const [indeks, setIndeks] = React.useState<CatatanTerindeks[]>(() => [...awal.indeks])
  const [disk, setDisk] = React.useState<BerkasVault[]>(() => [...awal.disk])
  const [dipindaiPada, setDipindaiPada] = React.useState<string | null>(null)
  const [konflik, setKonflik] = React.useState<string[]>([])
  const [hilang, setHilang] = React.useState<string[]>([])
  const [memindai, setMemindai] = React.useState(false)
  const terbaru = React.useRef({ indeks, disk })
  terbaru.current = { indeks, disk }
  const shaDisk = React.useRef(new Map<string, string>())

  const segarkan = React.useCallback(async (): Promise<HasilSegarkan> => {
    setMemindai(true)
    const { indeks: idx, disk: dsk } = terbaru.current
    const diperiksa = await Promise.all(
      dsk.map(async (b) => ({ path: b.path, isi: b.isi, sha256: await sha256Hex(b.isi) })),
    )
    const hasil = pindaiVault(idx, diperiksa)
    shaDisk.current = new Map(diperiksa.map((b) => [b.path, b.sha256]))
    const berkasBaru = diperiksa.filter((b) => hasil.baru.includes(b.path))
    if (berkasBaru.length > 0) setIndeks(indeksKanBaru(idx, berkasBaru))
    setKonflik(hasil.berubah)
    setHilang(hasil.hilang)
    setDipindaiPada(sekarang)
    setMemindai(false)
    return {
      baru: berkasBaru.length,
      berubah: hasil.berubah,
      hilang: hasil.hilang,
      sama: hasil.sama.length,
    }
  }, [sekarang])

  const selesaikan = React.useCallback((path: string, pilihan: PilihanKonflik) => {
    const { indeks: idx, disk: dsk } = terbaru.current
    const hasil = selesaikanKonflik(idx, dsk, path, pilihan, shaDisk.current.get(path) ?? "")
    setIndeks(hasil.indeks)
    setDisk(hasil.disk)
    setKonflik((lama) => lama.filter((p) => p !== path))
  }, [])

  return {
    indeks,
    disk,
    diindeksPada: dipindaiPada ?? awal.diindeksPada,
    sudahDipindai: dipindaiPada !== null,
    konflik,
    hilang,
    memindai,
    segarkan,
    selesaikan,
  }
}
