import type { ReactNode } from "react"
import { Download, File, FileSpreadsheet, FileText, Presentation } from "lucide-react"
import { ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { JenisDokumen } from "@/lib/viewer"
import { cn } from "@/lib/utils"

const metaJenis: Record<JenisDokumen, { label: string; ikon: typeof File }> = {
  pdf: { label: "Dokumen PDF", ikon: FileText },
  spreadsheet: { label: "Spreadsheet", ikon: FileSpreadsheet },
  presentasi: { label: "Presentasi", ikon: Presentation },
  lainnya: { label: "Dokumen", ikon: File },
}

export function TautanUnduh({ src, namaFile }: { src: string; namaFile: string }) {
  return (
    <Button asChild variant="outline" size="sm">
      <a href={src} download={namaFile}>
        <Download aria-hidden="true" />
        Unduh file asli
      </a>
    </Button>
  )
}

export interface KerangkaViewerProps {
  namaFile: string
  jenis: JenisDokumen
  src: string
  tinggiTetap?: boolean
  pratinjau?: boolean
  tanpaUnduh?: boolean
  className?: string
  children: ReactNode
}

export function KerangkaViewer({
  namaFile,
  jenis,
  src,
  tinggiTetap = true,
  pratinjau = false,
  tanpaUnduh = false,
  className,
  children,
}: KerangkaViewerProps) {
  const { label, ikon: Ikon } = metaJenis[jenis]

  return (
    <Card
      role="group"
      aria-label={`Pratinjau ${namaFile}`}
      className={cn(
        "gap-0 overflow-hidden",
        tinggiTetap && "h-[40rem] max-h-[80vh]",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b px-card py-3">
        <span
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-strong"
        >
          <Ikon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold" title={namaFile}>
            {namaFile}
          </p>
          <p className="flex items-center gap-2 text-small text-muted-foreground">
            {label}
            {pratinjau ? (
              <ToneBadge tone="info">Pratinjau hasil konversi</ToneBadge>
            ) : null}
          </p>
        </div>
        {tanpaUnduh ? null : <TautanUnduh src={src} namaFile={namaFile} />}
      </div>
      {children}
    </Card>
  )
}
