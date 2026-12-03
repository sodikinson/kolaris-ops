import {
  tentukanTampilan,
  type JenisDokumen,
  type KegagalanViewer,
} from "@/lib/viewer"
import { ViewerFallback } from "./KeadaanViewer"
import { KerangkaViewer } from "./KerangkaViewer"
import { PdfViewer } from "./PdfViewer"
import { SpreadsheetViewer } from "./SpreadsheetViewer"

export interface DocumentViewerProps {
  src: string
  namaFile: string
  jenis: JenisDokumen
  pratinjauPdfSrc?: string
  kegagalan?: KegagalanViewer
  className?: string
  onKegagalan?: (kegagalan: KegagalanViewer) => void
}

export function DocumentViewer({
  src,
  namaFile,
  jenis,
  pratinjauPdfSrc,
  kegagalan,
  className,
  onKegagalan,
}: DocumentViewerProps) {
  const rencana = tentukanTampilan({ jenis, kegagalan, pratinjauPdfSrc })

  switch (rencana.tampilan) {
    case "pdf":
      return (
        <PdfViewer
          sumberPdf={src}
          srcAsli={src}
          namaFile={namaFile}
          jenis={jenis}
          className={className}
          onKegagalan={onKegagalan}
        />
      )
    case "pdf-pratinjau":
      return (
        <PdfViewer
          sumberPdf={pratinjauPdfSrc as string}
          srcAsli={src}
          namaFile={namaFile}
          jenis={jenis}
          pratinjau
          className={className}
        />
      )
    case "spreadsheet":
      return (
        <SpreadsheetViewer
          src={src}
          namaFile={namaFile}
          className={className}
          onKegagalan={onKegagalan}
        />
      )
    case "fallback":
      return (
        <KerangkaViewer
          namaFile={namaFile}
          jenis={jenis}
          src={src}
          tinggiTetap={false}
          tanpaUnduh
          className={className}
        >
          <ViewerFallback alasan={rencana.alasan} src={src} namaFile={namaFile} />
        </KerangkaViewer>
      )
  }
}
