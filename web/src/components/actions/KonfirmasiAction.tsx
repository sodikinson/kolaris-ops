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
import { isAktif, type ActionItem, type GagalAksi } from "@/lib/actions"

export function SelesaiForm({
  item,
  onBatal,
  onSimpan,
}: {
  item: ActionItem
  onBatal: () => void
  onSimpan: (hasil: string) => Promise<GagalAksi | null>
}) {
  const [hasil, setHasil] = React.useState("")
  const [dicoba, setDicoba] = React.useState(false)
  const [pesanGagal, setPesanGagal] = React.useState<string | null>(null)
  const [mengirim, setMengirim] = React.useState(false)
  const mengirimRef = React.useRef(false)
  const idHasil = React.useRef("")
  const kosong = hasil.trim() === ""

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault()
        if (mengirimRef.current) return
        setDicoba(true)
        if (kosong) {
          document.getElementById(idHasil.current)?.focus()
          return
        }
        mengirimRef.current = true
        setMengirim(true)
        const gagal = await onSimpan(hasil)
        mengirimRef.current = false
        setMengirim(false)
        setPesanGagal(gagal?.pesan ?? null)
      }}
    >
      <DialogHeader className="pr-6">
        <DialogTitle>Tandai selesai</DialogTitle>
        <DialogDescription className="wrap-anywhere">
          <span className="font-mono">{item.key}</span> · {item.judul}. Tulis
          hasil akhirnya, bukan aktivitasnya. Hasil dan waktu selesai tersimpan
          di riwayat.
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
        <Button type="submit" aria-busy={mengirim}>
          {mengirim ? "Menyimpan…" : "Tandai selesai"}
        </Button>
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
  onArsip: () => Promise<GagalAksi | null>
}) {
  const [pesanGagal, setPesanGagal] = React.useState<string | null>(null)
  const [mengirim, setMengirim] = React.useState(false)
  const mengirimRef = React.useRef(false)

  return (
    <>
      <DialogHeader className="pr-6">
        <DialogTitle>Arsipkan action ini?</DialogTitle>
        <DialogDescription className="wrap-break-word">
          <span className="font-mono">{item.key}</span> · {item.judul}
        </DialogDescription>
      </DialogHeader>
      {pesanGagal ? (
        <Notice tone="danger" title="Action belum diarsipkan">
          {pesanGagal}
        </Notice>
      ) : null}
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
        <Button
          type="button"
          variant="destructive"
          aria-busy={mengirim}
          onClick={async () => {
            if (mengirimRef.current) return
            mengirimRef.current = true
            setMengirim(true)
            const gagal = await onArsip()
            mengirimRef.current = false
            setMengirim(false)
            setPesanGagal(gagal?.pesan ?? null)
          }}
        >
          {mengirim ? "Mengarsipkan…" : "Arsipkan"}
        </Button>
      </DialogFooter>
    </>
  )
}
