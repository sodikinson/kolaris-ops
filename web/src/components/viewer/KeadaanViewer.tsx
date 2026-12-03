import { useEffect, useRef, type ReactNode } from "react"
import { ExternalLink } from "lucide-react"
import { DataState, type DataStateProps } from "@/components/data"
import { Button } from "@/components/ui/button"
import { ekstensiDariNamaFile, type AlasanFallback } from "@/lib/viewer"
import { TautanUnduh } from "./KerangkaViewer"

interface SalinanFallback {
  kind: DataStateProps["kind"]
  judul: string
  uraian: (ekstensi: string) => ReactNode
}

const salinan: Record<AlasanFallback, SalinanFallback> = {
  berpassword: {
    kind: "parsial",
    judul: "Dokumen dilindungi password",
    uraian: () =>
      "Pratinjau tidak bisa dibuat karena file ini meminta password. Buka file asli dengan aplikasi yang bisa memasukkan password.",
  },
  "konversi-gagal": {
    kind: "gagal",
    judul: "Pratinjau gagal dibuat",
    uraian: () =>
      "Konversi presentasi ke PDF tidak berhasil, jadi slide belum bisa ditampilkan di sini. Unduh file asli untuk melihat isinya.",
  },
  "libreoffice-belum-terpasang": {
    kind: "parsial",
    judul: "LibreOffice belum terpasang",
    uraian: () =>
      "Pratinjau presentasi dibuat secara lokal lewat LibreOffice, yang belum terpasang di komputer ini. Pasang LibreOffice lalu buka ulang dokumen, atau unduh file asli.",
  },
  "format-belum-didukung": {
    kind: "kosong",
    judul: "Format belum didukung untuk pratinjau",
    uraian: (ekstensi) =>
      `${ekstensi ? `File .${ekstensi}` : "File ini"} belum bisa ditampilkan di aplikasi. Unduh file asli untuk membukanya di aplikasi lain.`,
  },
  "pratinjau-belum-ada": {
    kind: "kosong",
    judul: "Pratinjau belum tersedia",
    uraian: () =>
      "Pratinjau presentasi berasal dari konversi lokal ke PDF dan belum ada untuk file ini. Unduh file asli untuk melihat slide.",
  },
}

export function ViewerFallback({
  alasan,
  src,
  namaFile,
}: {
  alasan: AlasanFallback
  src: string
  namaFile: string
}) {
  const { kind, judul, uraian } = salinan[alasan]

  return (
    <div className="flex flex-1 items-center justify-center bg-muted p-card">
      <DataState
        kind={kind}
        title={judul}
        description={uraian(ekstensiDariNamaFile(namaFile))}
        detail="File asli tidak diubah."
        className="w-full max-w-xl"
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <TautanUnduh src={src} namaFile={namaFile} />
            {alasan === "berpassword" ? (
              <Button asChild variant="outline" size="sm">
                <a href={src} target="_blank" rel="noopener noreferrer">
                  <ExternalLink aria-hidden="true" />
                  Buka file asli
                  <span className="sr-only"> (tab baru)</span>
                </a>
              </Button>
            ) : null}
          </div>
        }
      />
    </div>
  )
}

export function ViewerMemuat({
  label,
  fokus = false,
}: {
  label: string
  fokus?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (fokus) ref.current?.focus()
  }, [fokus])

  return (
    <div
      ref={ref}
      role="status"
      tabIndex={-1}
      className="flex flex-1 flex-col items-center justify-center gap-4 bg-muted p-card outline-none"
    >
      <div aria-hidden="true" className="flex w-full max-w-sm animate-pulse flex-col gap-3 rounded-lg border bg-card p-card">
        <div className="h-4 w-2/5 rounded-full bg-secondary" />
        <div className="h-3 w-full rounded-full bg-secondary" />
        <div className="h-3 w-11/12 rounded-full bg-secondary" />
        <div className="h-3 w-4/5 rounded-full bg-secondary" />
        <div className="h-3 w-full rounded-full bg-secondary" />
        <div className="h-3 w-3/5 rounded-full bg-secondary" />
      </div>
      <p className="text-small text-muted-foreground">{label}</p>
    </div>
  )
}

export function ViewerGagalMuat({
  src,
  namaFile,
  onCobaLagi,
  fokus = false,
}: {
  src: string
  namaFile: string
  onCobaLagi: () => void
  fokus?: boolean
}) {
  const tombolRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (fokus) tombolRef.current?.focus()
  }, [fokus])

  return (
    <div className="flex flex-1 items-center justify-center bg-muted p-card">
      <DataState
        kind="gagal"
        title="Dokumen tidak bisa dibaca"
        description="File tidak berhasil dibuka untuk pratinjau. Coba lagi, atau unduh file asli untuk membukanya di aplikasi lain."
        detail="File asli tidak diubah."
        className="w-full max-w-xl"
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button ref={tombolRef} type="button" size="sm" onClick={onCobaLagi}>
              Coba lagi
            </Button>
            <TautanUnduh src={src} namaFile={namaFile} />
          </div>
        }
      />
    </div>
  )
}
