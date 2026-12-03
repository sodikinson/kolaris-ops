import { DataState, SectionHeading, ToneBadge } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { formatHariTanggal } from "@/lib/format"
import {
  jenisRapatLabel,
  labelRentangJam,
  type JenisRapat,
  type Kejadian,
} from "@/lib/kalender"
import type { KunciTanggal } from "@/lib/tanggal"

const helper = createDataTableColumnHelper<Kejadian>()
const getRowId = (kejadian: Kejadian) => kejadian.id

const facetJenis: DataTableFacet = {
  columnId: "jenis",
  title: "Jenis",
  options: (Object.entries(jenisRapatLabel) as [JenisRapat, string][]).map(
    ([, label]) => ({ value: label, label }),
  ),
}

export default function AgendaTabel({
  kejadian,
  hariIni,
  onBuka,
}: {
  kejadian: readonly Kejadian[]
  hariIni: KunciTanggal
  onBuka: (kejadian: Kejadian) => void
}) {
  const columns = helper.columns([
    helper.accessor((baris) => `${baris.judul} ${baris.lokasi}`, {
      id: "judul",
      header: "Rapat",
      meta: { primary: true },
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">
            <span className="sr-only">
              {formatHariTanggal(row.original.mulai)},{" "}
              {labelRentangJam(row.original)}:{" "}
            </span>
            {row.original.judul}
          </span>
          <span className="truncate text-caption font-normal text-muted-foreground">
            {jenisRapatLabel[row.original.jenis]} · {row.original.lokasi}
          </span>
        </span>
      ),
    }),
    helper.accessor((baris) => formatHariTanggal(baris.mulai), {
      id: "tanggal",
      header: "Tanggal",
      enableSorting: false,
      meta: { width: "10.5rem" },
      cell: ({ row, getValue }) => (
        <span className="flex flex-col items-start gap-0.5 tabular-nums">
          {getValue()}
          {row.original.tanggal === hariIni ? (
            <ToneBadge tone="info" dot className="py-0">
              Hari ini
            </ToneBadge>
          ) : null}
        </span>
      ),
    }),
    helper.accessor((baris) => labelRentangJam(baris), {
      id: "waktu",
      header: "Waktu",
      enableSorting: false,
      meta: { width: "9.5rem" },
      cell: ({ row, getValue }) => (
        <span className="flex flex-col tabular-nums">
          {getValue()}
          <span className="text-caption text-muted-foreground">
            {row.original.durasiMenit} menit
          </span>
        </span>
      ),
    }),
    helper.accessor((baris) => jenisRapatLabel[baris.jenis], {
      id: "jenis",
      header: "Jenis",
      enableSorting: false,
      meta: { width: "9rem", hideBelowXl: true },
      cell: ({ getValue }) => getValue(),
    }),
    helper.accessor(
      (baris) => (baris.status === "diubah" ? "Diubah" : "Terjadwal"),
      {
        id: "status",
        header: "Status",
        enableSorting: false,
        meta: { width: "7.5rem" },
        cell: ({ row, getValue }) => (
          <ToneBadge tone={row.original.status === "diubah" ? "warning" : "neutral"}>
            {getValue()}
          </ToneBadge>
        ),
      },
    ),
  ])

  return (
    <section aria-labelledby="judul-agenda" className="flex flex-col gap-3">
      <SectionHeading
        id="judul-agenda"
        title="Agenda tujuh hari"
        description="Mulai hari ini, jam WIB. Buka satu rapat untuk bahan persiapan, MoM, dan action hasilnya."
      />
      <DataTable
        columns={columns}
        data={kejadian}
        getRowId={getRowId}
        onRowOpen={onBuka}
        searchableColumns={["judul"]}
        facets={[facetJenis]}
        searchPlaceholder="Cari rapat atau lokasi…"
        caption="Agenda tujuh hari dengan tanggal, waktu WIB, durasi, dan lokasi"
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            title="Tidak ada rapat dalam tujuh hari ke depan."
            description="Pertemuan dari rangkaian aktif tampil di sini."
          />
        }
        className="reveal"
      />
    </section>
  )
}
