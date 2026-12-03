import { Upload } from "lucide-react"
import { DataState } from "@/components/data"
import { DataTable } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import type { Dokumen } from "@/fixtures/documents"
import { facets, kolom } from "./kolom"

const getRowId = (dokumen: Dokumen) => dokumen.id

interface Props {
  dokumen: readonly Dokumen[]
  saatBuka: (dokumen: Dokumen) => void
  saatImpor: (pemicu: HTMLElement) => void
}

export function TabDokumen({ dokumen, saatBuka, saatImpor }: Props) {
  return (
    <DataTable
      columns={kolom}
      data={dokumen}
      getRowId={getRowId}
      searchableColumns={["judul"]}
      searchPlaceholder="Cari judul, nomor, pihak…"
      facets={facets}
      onRowOpen={saatBuka}
      pageSize={10}
      initialSorting={[{ id: "tanggal", desc: true }]}
      caption="Daftar dokumen dengan kategori, nomor, tanggal, proyek, PIC, dan jumlah versi"
      toolbarActions={
        <Button size="sm" onClick={(e) => saatImpor(e.currentTarget)}>
          <Upload aria-hidden="true" />
          Impor dokumen
        </Button>
      }
      emptyState={
        <DataState
          kind="kosong"
          variant="inline"
          className="max-w-md text-left"
          title="Belum ada dokumen"
          description="Impor file pertama untuk membangun arsip. Setiap file disalin ke arsip terkelola dan punya riwayat versi."
        />
      }
    />
  )
}
