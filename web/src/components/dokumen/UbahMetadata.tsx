import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Dokumen } from "@/fixtures/documents"
import {
  metadataSama,
  relasiActionAwal,
  validasiMetadata,
  type BidangMetadata,
  type MetadataMentah,
  type NilaiMetadata,
} from "@/lib/dokumen"
import { daftarAction, DialogBuang, setelahFokusPindah, type AksiData } from "./bersama"
import { FormMetadata, type GalatMetadata } from "./FormMetadata"

type Isian = Omit<MetadataMentah, "actionKeys"> & { actionKeys: string | null }

interface Props {
  buka: boolean
  dokumen: Dokumen
  action: AksiData
  pemicuRef: React.RefObject<HTMLElement | null>
  saatTutup: () => void
  saatSimpan: (nilai: NilaiMetadata) => void
}

function Isi({
  dokumen,
  action,
  saatKotor,
  saatBatal,
  saatSimpan,
}: Omit<Props, "buka" | "pemicuRef" | "saatTutup"> & {
  saatKotor: (kotor: boolean) => void
  saatBatal: () => void
}) {
  const [awal] = React.useState<Isian>(() => ({
    judul: dokumen.judul,
    kategori: dokumen.kategori,
    nomor: dokumen.nomor ?? "",
    tanggal: dokumen.tanggal,
    pihak: dokumen.pihak.join(", "),
    projectId: dokumen.projectId,
    picId: dokumen.picId,
    rapatId: dokumen.rapatIds[0] ?? null,
    actionKeys: null,
  }))
  const [nilai, setNilai] = React.useState(awal)
  const [dilepas, setDilepas] = React.useState<string[]>([])
  const [galat, setGalat] = React.useState<GalatMetadata>({})
  const formRef = React.useRef<HTMLFormElement>(null)
  const kirimRef = React.useRef(false)

  const daftar = daftarAction(action)
  const relasi = relasiActionAwal(dokumen.actionIds, daftar)
  const mentah: MetadataMentah = { ...nilai, actionKeys: nilai.actionKeys ?? relasi.teks }
  const tersisa = {
    actionIds: dokumen.actionIds.filter((id) => !dilepas.includes(id)),
    rapatIds: dokumen.rapatIds,
  }
  const kotor =
    (Object.keys(awal) as (keyof Isian)[]).some(
      (k) => k !== "actionKeys" && nilai[k] !== awal[k],
    ) ||
    (nilai.actionKeys !== null && nilai.actionKeys.trim() !== relasi.teks) ||
    dilepas.length > 0
  React.useEffect(() => saatKotor(kotor), [kotor, saatKotor])

  const periksaBidang = (bidang: BidangMetadata) => {
    const hasil = validasiMetadata(mentah, daftar ?? [], tersisa)
    setelahFokusPindah(() =>
      setGalat((lama) => ({ ...lama, [bidang]: hasil.ok ? undefined : hasil.galat[bidang] })),
    )
  }

  const kirim = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (kirimRef.current) return
    kirimRef.current = true
    const hasil = validasiMetadata(mentah, daftar ?? [], tersisa)
    if (!hasil.ok) {
      kirimRef.current = false
      setGalat(hasil.galat)
      requestAnimationFrame(() =>
        formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      )
      return
    }
    if (!kotor || metadataSama(dokumen, hasil.nilai)) {
      saatKotor(false)
      saatBatal()
      return
    }
    saatSimpan(hasil.nilai)
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Ubah metadata dokumen</DialogTitle>
        <DialogDescription>
          Id dokumen <span className="font-mono">{dokumen.id}</span>, path arsip,
          versi, dan checksum tidak berubah.
        </DialogDescription>
      </DialogHeader>
      <form
        ref={formRef}
        noValidate
        onSubmit={kirim}
        className="flex flex-col gap-4"
      >
        <FormMetadata
          nilai={mentah}
          galat={galat}
          action={action}
          dipertahankan={relasi.dipertahankan}
          takDikenal={relasi.takDikenal.filter((id) => !dilepas.includes(id))}
          saatLepas={(id) => setDilepas((lama) => [...lama, id])}
          saatUbah={(perubahan) => setNilai((lama) => ({ ...lama, ...perubahan }))}
          saatBlur={periksaBidang}
        />
        <DialogFooter>
          <Button type="button" variant="outline" onClick={saatBatal}>
            Batal
          </Button>
          <Button type="submit">Simpan metadata</Button>
        </DialogFooter>
      </form>
    </>
  )
}

export function UbahMetadata({ buka, dokumen, action, pemicuRef, saatTutup, saatSimpan }: Props) {
  const kotorRef = React.useRef(false)
  const fokusRef = React.useRef<HTMLElement | null>(null)
  const [buang, setBuang] = React.useState(false)

  const mintaTutup = () => {
    if (kotorRef.current) {
      fokusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
      setBuang(true)
      return
    }
    saatTutup()
  }

  return (
    <>
      <Dialog
        open={buka}
        onOpenChange={(terbuka) => {
          if (!terbuka) mintaTutup()
        }}
      >
        <DialogContent
          className="sm:max-w-2xl max-h-[calc(100dvh-3rem)] grid-cols-[minmax(0,1fr)] overflow-y-auto"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            pemicuRef.current?.focus()
          }}
        >
          <Isi
            dokumen={dokumen}
            action={action}
            saatKotor={(kotor) => {
              kotorRef.current = kotor
            }}
            saatBatal={mintaTutup}
            saatSimpan={saatSimpan}
          />
        </DialogContent>
      </Dialog>
      <DialogBuang
        buka={buang}
        deskripsi="Perubahan yang belum disimpan akan dibuang. Metadata dokumen tidak berubah."
        saatLanjut={() => setBuang(false)}
        saatBuang={() => {
          kotorRef.current = false
          setBuang(false)
          saatTutup()
        }}
        saatTutupFokus={() => {
          if (fokusRef.current?.isConnected) fokusRef.current.focus()
        }}
      />
    </>
  )
}
