import * as React from "react"
import type { ComponentProps } from "react"
import { LoaderCircle } from "lucide-react"
import { GagalMuat } from "@/components/data/GagalMuat"
import type { useDataAction } from "@/components/data/useDataAction"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

export const kelasTautan =
  "rounded-sm text-primary underline underline-offset-2 hover:text-brand-strong"

export function Tautan({ className, ...props }: ComponentProps<"a">) {
  return <a className={cn(kelasTautan, className)} {...props} />
}

export function idDokumenDariTautan(href: string): string | null {
  if (!href.startsWith("/dokumen?")) return null
  return new URL(href, "http://lokal").searchParams.get("id")
}

export const labelKegagalan = {
  berpassword: "Berpassword",
  "konversi-gagal": "Konversi gagal",
  "libreoffice-belum-terpasang": "LibreOffice belum terpasang",
  "format-belum-didukung": "Format belum didukung",
} as const

export const KETERANGAN_CATATAN =
  "Penulisan file dilakukan server lokal pada tahap berikutnya; di mode contoh hanya disimulasikan di memori selama sesi ini."

export const KETERANGAN_METADATA =
  "Server lokal menyimpan perubahan metadata pada tahap berikutnya; sekarang hanya berlaku selama sesi ini."

export type AksiData = ReturnType<typeof useDataAction>

const JEDA_KLIK_GANDA_MS = 500
const POLA_DIALOG_TUTUP =
  '[role="dialog"][data-state="closed"], [data-slot="dialog-overlay"][data-state="closed"]'

export function useRedamKlikGanda() {
  React.useEffect(() => {
    let klikTerakhir = -Infinity
    const redam = (event: Event) => {
      const { target } = event
      if (!(target instanceof Element)) return
      const diDialogTutup = target.closest(POLA_DIALOG_TUTUP) !== null
      const diLapisanBaru =
        event.type === "pointerdown" &&
        target.matches('[data-slot="dialog-overlay"]') &&
        event.timeStamp - klikTerakhir < JEDA_KLIK_GANDA_MS
      if (diDialogTutup || diLapisanBaru) {
        event.preventDefault()
        event.stopPropagation()
      } else if (event.type === "click") klikTerakhir = event.timeStamp
    }
    document.addEventListener("pointerdown", redam, true)
    document.addEventListener("click", redam, true)
    return () => {
      document.removeEventListener("pointerdown", redam, true)
      document.removeEventListener("click", redam, true)
    }
  }, [])
}

export const setelahFokusPindah = (kerja: () => void) => void window.setTimeout(kerja, 0)

export const daftarAction = ({ keadaan }: AksiData) =>
  keadaan.jenis === "siap" ? keadaan.data.items : null

export function StatusAction({ action }: { action: AksiData }) {
  const { keadaan } = action
  if (keadaan.jenis === "memuat") {
    return (
      <p
        role="status"
        className="flex items-center gap-2 text-small text-muted-foreground"
      >
        <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        Memuat daftar action…
      </p>
    )
  }
  if (keadaan.jenis === "gagal") {
    return (
      <GagalMuat
        variant="inline"
        judul="Daftar action belum dapat dimuat."
        galat={keadaan.galat}
        mencoba={keadaan.mencoba}
        onCobaLagi={action.muatUlang}
      />
    )
  }
  return null
}

export function DialogBuang({
  buka,
  deskripsi,
  saatLanjut,
  saatBuang,
  saatTutupFokus,
}: {
  buka: boolean
  deskripsi: string
  saatLanjut: () => void
  saatBuang: () => void
  saatTutupFokus: () => void
}) {
  return (
    <Dialog
      open={buka}
      onOpenChange={(terbuka) => {
        if (!terbuka) saatLanjut()
      }}
    >
      <DialogContent
        className="sm:max-w-md"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          saatTutupFokus()
        }}
      >
        <DialogHeader>
          <DialogTitle>Buang isian?</DialogTitle>
          <DialogDescription>{deskripsi}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={saatLanjut}>
            Lanjut mengisi
          </Button>
          <Button type="button" variant="destructive" onClick={saatBuang}>
            Buang isian
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
