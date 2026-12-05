import type { Ref } from "react"
import { Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import { formatHariTanggal, formatJam } from "@/lib/format"
import { labelPengingat, type Kejadian } from "@/lib/kalender"
import { telanKlikGanda } from "./tampilan"

export default function PengingatBunyi({
  kejadian,
  daftarRef,
  onBuka,
  onTutup,
}: {
  kejadian: readonly Kejadian[]
  daftarRef: Ref<HTMLDivElement>
  onBuka: (kejadian: Kejadian) => void
  onTutup: (kejadian: Kejadian) => void
}) {
  if (kejadian.length === 0) return null

  // Tumpukan menempel di pojok kanan bawah viewport: kemunculannya tidak menggeser isi halaman dan tidak menutupi tombol di bagian atas. max-h-64 berpasangan dengan pb-72 di akar KalenderPage (isi terakhir halaman bisa digulir keluar dari bawahnya) dan scroll-pb-72 di html (fokus keyboard tidak mendarat di bawahnya).
  return (
    <div
      ref={daftarRef}
      role="group"
      aria-label="Pengingat rapat"
      tabIndex={-1}
      className="fixed right-grid bottom-grid z-20 flex max-h-64 w-96 max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-y-auto overscroll-contain rounded-lg bg-background shadow-pop focus-visible:outline-none! [html:has(&)]:scroll-pb-72"
    >
      {kejadian.map((item) => (
        <Notice
          key={item.id}
          tone="info"
          title={`${item.judul} mulai pukul ${formatJam(item.mulai)}`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="bg-card"
                aria-label={`Buka rapat ${item.judul}`}
                onClick={() => onBuka(item)}
              >
                Buka rapat
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="bg-card"
                aria-label={`Tutup pengingat ${item.judul}`}
                onClick={() => {
                  telanKlikGanda()
                  onTutup(item)
                }}
              >
                Tutup
              </Button>
            </div>
          }
        >
          Pengingat {labelPengingat(item.pengingatMenit).toLowerCase()} ·{" "}
          {formatHariTanggal(item.mulai)} · {item.lokasi || item.tautan}
        </Notice>
      ))}
    </div>
  )
}
