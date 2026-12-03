import { Plus } from "lucide-react"
import { ToneBadge } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { Button } from "@/components/ui/button"
import { formatTanggalJam } from "@/lib/format"
import type { RingkasanLaporan } from "@/lib/laporan"

const helper = createDataTableColumnHelper<RingkasanLaporan>()
const getRowId = (row: RingkasanLaporan) => row.id

const columns = helper.columns([
  helper.accessor((row) => `Pekan ${row.periode} ${row.id}`, {
    id: "periode",
    header: "Periode (WIB)",
    meta: { primary: true },
    sortFn: (a, b) => a.original.mulai.localeCompare(b.original.mulai),
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">Pekan {row.original.periode}</span>
        <span className="truncate font-mono text-caption font-normal text-muted-foreground">
          {row.original.id}
        </span>
      </span>
    ),
  }),
  helper.accessor((row) => (row.status === "final" ? "Final" : "Draf"), {
    id: "status",
    header: "Status",
    meta: { width: "10rem" },
    cell: ({ row, getValue }) => (
      <span className="flex flex-col items-start gap-0.5">
        <ToneBadge tone={row.original.status === "final" ? "success" : "info"} dot>
          {getValue()}
        </ToneBadge>
        {row.original.revisiDraf !== null ? (
          <span className="text-caption text-muted-foreground">
            Revisi {row.original.revisiDraf} dalam draf
          </span>
        ) : null}
      </span>
    ),
  }),
  helper.accessor((row) => (row.revisi === null ? "-" : String(row.revisi)), {
    id: "revisi",
    header: "Revisi final",
    meta: { width: "7.5rem", align: "right" },
    cell: ({ row }) =>
      row.original.revisi === null ? (
        <>
          <span aria-hidden="true" className="text-muted-foreground">
            –
          </span>
          <span className="sr-only">Belum ada revisi final</span>
        </>
      ) : (
        row.original.revisi
      ),
  }),
  helper.accessor((row) => row.difinalkanPada ?? "", {
    id: "difinalkan",
    header: "Difinalkan",
    meta: { width: "12.5rem" },
    cell: ({ row }) =>
      row.original.difinalkanPada ? (
        <span className="tabular-nums">
          {formatTanggalJam(row.original.difinalkanPada)}
        </span>
      ) : (
        <span className="text-muted-foreground">Belum difinalkan</span>
      ),
  }),
])

const facets: DataTableFacet[] = [
  {
    columnId: "status",
    title: "Status",
    options: [
      { value: "Draf", label: "Draf" },
      { value: "Final", label: "Final" },
    ],
  },
]

export default function DaftarLaporan({
  data,
  onBuka,
  onDrafBaru,
}: {
  data: readonly RingkasanLaporan[]
  onBuka: (id: string) => void
  onDrafBaru: () => void
}) {
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowId={getRowId}
      searchableColumns={["periode"]}
      searchPlaceholder="Cari periode atau ID laporan…"
      facets={facets}
      onRowOpen={(row) => onBuka(row.id)}
      pageSize={10}
      initialSorting={[{ id: "periode", desc: true }]}
      caption="Daftar laporan mingguan dengan periode, status, revisi final, dan waktu finalisasi"
      toolbarActions={
        <Button type="button" size="sm" onClick={onDrafBaru}>
          <Plus />
          Draf baru
        </Button>
      }
    />
  )
}
