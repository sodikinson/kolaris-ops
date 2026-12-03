import * as React from "react"
import { Field, Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import type { ActionItem } from "@/fixtures/actions"
import { isAktif } from "@/lib/actions"
import { formatTanggalJam } from "@/lib/format"

export function SelesaiForm({
  item,
  sekarang,
  onBatal,
  onSimpan,
}: {
  item: ActionItem
  sekarang: string
  onBatal: () => void
  onSimpan: (hasil: string) => string | null
}) {
  const [hasil, setHasil] = React.useState("")
  const [dicoba, setDicoba] = React.useState(false)
  const [pesanGagal, setPesanGagal] = React.useState<string | null>(null)
  const idHasil = React.useRef("")
  const kosong = hasil.trim() === ""

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        setDicoba(true)
        if (kosong) {
          document.getElementById(idHasil.current)?.focus()
          return
        }
        setPesanGagal(onSimpan(hasil))
      }}
    >
      <DialogHeader className="pr-6">
        <DialogTitle>Tandai selesai</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          <span className="font-mono">{item.key}</span> · {item.judul}. Tulis
          hasil akhirnya, bukan aktivitasnya. Hasil dan waktu selesai (
          {formatTanggalJam(sekarang)}) tersimpan di riwayat.
        </DialogDescription>
      </DialogHeader>

      {pesanGagal ? (
        <Notice tone="danger" title="Action belum ditandai selesai">
          {pesanGagal}
        </Notice>
      ) : null}

      <Field
        label="Hasil"
        error={dicoba && kosong ? "Hasil wajib diisi." : undefined}
      >
        {(control) => {
          idHasil.current = control.id
          return (
            <Textarea
              {...control}
              aria-required="true"
              autoFocus
              rows={4}
              value={hasil}
              placeholder="Mis. Skema 70/30 disetujui dan kontrak ditandatangani."
              onChange={(event) => setHasil(event.target.value)}
            />
          )
        }}
      </Field>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onBatal}>
          Batal
        </Button>
        <Button type="submit">Tandai selesai</Button>
      </DialogFooter>
    </form>
  )
}

export function ArsipKonfirmasi({
  item,
  onBatal,
  onArsip,
}: {
  item: ActionItem
  onBatal: () => void
  onArsip: () => void
}) {
  return (
    <>
      <DialogHeader className="pr-6">
        <DialogTitle>Arsipkan action ini?</DialogTitle>
        <DialogDescription className="wrap-break-word">
          <span className="font-mono">{item.key}</span> · {item.judul}
        </DialogDescription>
      </DialogHeader>
      {isAktif(item) ? (
        <Notice tone="warning" title="Action ini belum selesai">
          Setelah diarsipkan, action tidak muncul lagi di follow-up, keputusan
          Ari, atau item Holding.
        </Notice>
      ) : null}
      <p className="text-small text-muted-foreground">
        Action pindah ke tampilan Arsip. Riwayat, hasil, dan sumbernya tetap
        tersimpan, dan Anda bisa mengeluarkannya dari arsip kapan saja.
      </p>
      <DialogFooter>
        <Button type="button" variant="outline" autoFocus onClick={onBatal}>
          Batal
        </Button>
        <Button type="button" variant="destructive" onClick={onArsip}>
          Arsipkan
        </Button>
      </DialogFooter>
    </>
  )
}
