import * as React from "react"
import { LoaderCircle, RefreshCw } from "lucide-react"
import { Notice, SectionCard } from "@/components/data"
import { Button } from "@/components/ui/button"
import { namaSumber, type StateSync, type SumberId } from "@/lib/integrasi"
import StatusSumber from "./StatusSumber"
import type { Catatan } from "./state"

export default function SumberSection({
  id,
  deskripsi,
  sync,
  online,
  catatan,
  syncRef,
  onSync,
  onTutupCatatan,
  onPerbaruiToken,
  panelKiri,
  panelKanan,
  pratinjau,
  index,
}: {
  id: SumberId
  deskripsi: string
  sync: StateSync
  online: boolean
  catatan: Catatan | null
  syncRef: React.RefObject<HTMLButtonElement | null>
  onSync: () => void
  onTutupCatatan: () => void
  onPerbaruiToken: () => void
  panelKiri: React.ReactNode
  panelKanan: React.ReactNode
  pratinjau: React.ReactNode
  index: number
}) {
  const nama = namaSumber[id]
  const berjalan = sync.status === "running"
  const alasan = berjalan
    ? `Sync ${nama} sedang berjalan. Sync kedua untuk sumber yang sama baru bisa dimulai setelah ini selesai.`
    : !online
      ? `Offline: sync ${nama} tidak bisa dijalankan sampai koneksi kembali. Data terakhir tetap ditampilkan.`
      : null

  return (
    <section aria-label={`Integrasi ${nama}`} className="flex flex-col gap-grid">
      <SectionCard
        title={nama}
        description={deskripsi}
        divider
        index={index}
        action={
          <Button
            ref={syncRef}
            size="sm"
            aria-disabled={alasan ? true : undefined}
            aria-describedby={alasan ? `alasan-sync-${id}` : undefined}
            aria-busy={berjalan || undefined}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
            onClick={() => {
              if (!alasan) onSync()
            }}
          >
            {berjalan ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <RefreshCw aria-hidden="true" />
            )}
            {berjalan ? "Menyinkronkan…" : "Sync sekarang"}
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          {alasan ? (
            <p
              id={`alasan-sync-${id}`}
              className="text-small text-muted-foreground"
            >
              {alasan}
            </p>
          ) : null}
          {catatan ? (
            <Notice
              tone={catatan.tone}
              title={catatan.judul}
              action={
                catatan.pemulihan ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={onPerbaruiToken}
                  >
                    Perbarui token
                  </Button>
                ) : undefined
              }
              onDismiss={onTutupCatatan}
            >
              {catatan.rincian}
            </Notice>
          ) : null}
          <StatusSumber id={id} sync={sync} online={online} />
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4">
            {panelKiri}
            {panelKanan}
          </div>
        </div>
      </SectionCard>
      {pratinjau}
    </section>
  )
}
