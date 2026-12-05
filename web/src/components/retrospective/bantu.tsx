import * as React from "react"
import { actions } from "@/fixtures/actions"
import { actorNames, people, type ActorId } from "@/fixtures/people"
import { formatAngka, formatJam, formatTanggal, formatTanggalPendek } from "@/lib/format"
import { tanggalDariKunci, type KunciTanggal } from "@/lib/tanggal"
import { cn } from "@/lib/utils"

const idPerKunci = new Map(actions.map((item) => [item.key, item.id]))

export const namaOrang = (id: ActorId) => actorNames[id]

const urutNama = new Intl.Collator("id")
export const orangUrut = [...people].sort((a, b) => urutNama.compare(a.nama, b.nama))

export const TEKS_MODE_CONTOH =
  "Mode contoh: perubahan hanya tersimpan selama halaman ini terbuka."

export const berubah = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b)

export const petunjukPanjang = (maks: number) => `Maksimal ${formatAngka(maks)} karakter.`

export function usePembuka(cadangan: React.RefObject<HTMLElement | null>) {
  const pembukaRef = React.useRef<HTMLElement | null>(null)
  const dilepasRef = React.useRef(false)
  const ingat = React.useCallback(() => {
    dilepasRef.current = false
    pembukaRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
  }, [])
  const lepas = React.useCallback(() => {
    dilepasRef.current = true
  }, [])
  const kembalikan = React.useCallback(
    (event: Event) => {
      event.preventDefault()
      if (dilepasRef.current) return
      const pembuka = pembukaRef.current
      if (pembuka?.isConnected) pembuka.focus()
      else cadangan.current?.focus()
    },
    [cadangan],
  )
  return { ingat, lepas, kembalikan }
}

export const tanggalKunci = (kunci: KunciTanggal) =>
  formatTanggal(tanggalDariKunci(kunci))

export const tanggalSingkat = (kunci: KunciTanggal) =>
  formatTanggalPendek(tanggalDariKunci(kunci))

export const waktuSingkat = (iso: string) =>
  `${formatTanggalPendek(iso)} ${formatJam(iso)}`

export function inisial(nama: string) {
  return nama
    .split(" ")
    .slice(0, 2)
    .map((kata) => kata[0])
    .join("")
}

export function TiketDaftar({
  tiket,
  tautan = false,
  className,
}: {
  tiket: readonly string[]
  tautan?: boolean
  className?: string
}) {
  if (tiket.length === 0) return null
  return (
    <span className={cn("font-mono text-caption", className)}>
      {tiket.map((kunci, index) => {
        const id = idPerKunci.get(kunci)
        return (
          <span key={kunci}>
            {index > 0 ? ", " : null}
            {tautan && id ? (
              <a
                href={`/actions?id=${id}`}
                className="rounded-sm text-primary underline-offset-4 hover:underline"
              >
                {kunci}
              </a>
            ) : (
              kunci
            )}
          </span>
        )
      })}
    </span>
  )
}
