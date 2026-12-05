import * as React from "react"
import { Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatAngka } from "@/lib/format"

export interface DialogFormProps<G extends object> {
  open: boolean
  onOpenChange: (open: boolean) => void
  judul: string
  deskripsi: React.ReactNode
  kotor: boolean
  galat: G
  simpan: string
  onSimpan: () => void
  onCloseAutoFocus: (event: Event) => void
  children: (tampil: (bidang: keyof G) => string | undefined) => React.ReactNode
}

type IsiProps<G extends object> = Pick<
  DialogFormProps<G>,
  "judul" | "deskripsi" | "galat" | "simpan" | "onSimpan" | "children"
>

function Isi<G extends object>({
  judul,
  deskripsi,
  galat,
  simpan,
  onSimpan,
  children,
}: IsiProps<G>) {
  const [dicoba, setDicoba] = React.useState(false)
  const [fokusGalat, setFokusGalat] = React.useState(0)
  const terkirimRef = React.useRef(false)
  const formRef = React.useRef<HTMLFormElement>(null)
  const jumlahGalat = Object.keys(galat).length

  React.useEffect(() => {
    if (fokusGalat === 0) return
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [fokusGalat])

  const kirim = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (terkirimRef.current) return
    setDicoba(true)
    if (jumlahGalat > 0) {
      setFokusGalat((nilai) => nilai + 1)
      return
    }
    terkirimRef.current = true
    onSimpan()
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={kirim}
      className="flex min-h-0 flex-1 flex-col gap-4"
    >
      <DialogHeader className="shrink-0 pr-6 wrap-anywhere">
        <DialogTitle>{judul}</DialogTitle>
        <DialogDescription>{deskripsi}</DialogDescription>
      </DialogHeader>
      <div className="-mx-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-2 py-1">
        {dicoba && jumlahGalat > 0 ? (
          <Notice tone="danger" title="Isian belum bisa disimpan">
            Perbaiki {formatAngka(jumlahGalat)} isian yang ditandai.
          </Notice>
        ) : null}
        {children((bidang) => (dicoba ? (galat[bidang] as string | undefined) : undefined))}
      </div>
      <DialogFooter className="shrink-0">
        <DialogClose asChild>
          <Button type="button" variant="outline">
            Batal
          </Button>
        </DialogClose>
        <Button type="submit">{simpan}</Button>
      </DialogFooter>
    </form>
  )
}

export default function DialogForm<G extends object>({
  open,
  onOpenChange,
  kotor,
  onCloseAutoFocus,
  ...isi
}: DialogFormProps<G>) {
  const [konfirmasiBuang, setKonfirmasiBuang] = React.useState(false)
  const terakhirRef = React.useRef<HTMLElement | null>(null)

  const ubahTerbuka = (terbuka: boolean) => {
    if (!terbuka && kotor) {
      terakhirRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setKonfirmasiBuang(true)
      return
    }
    onOpenChange(terbuka)
  }

  return (
    <Dialog open={open} onOpenChange={ubahTerbuka}>
      <DialogContent
        className="flex max-h-[calc(100dvh-2rem)] flex-col overflow-hidden sm:max-w-xl"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <Isi {...isi} />
      </DialogContent>
      <Dialog open={konfirmasiBuang} onOpenChange={setKonfirmasiBuang}>
        <DialogContent
          showCloseButton={false}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (terakhirRef.current?.isConnected) terakhirRef.current.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Buang isian?</DialogTitle>
            <DialogDescription>
              Isian yang sudah diketik belum disimpan dan akan hilang.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              autoFocus
              onClick={() => setKonfirmasiBuang(false)}
            >
              Lanjut mengisi
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setKonfirmasiBuang(false)
                onOpenChange(false)
              }}
            >
              Buang isian
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Dialog>
  )
}
