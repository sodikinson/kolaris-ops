import * as React from "react"
import { SectionHeading, ToneBadge } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { formatHariTanggal, formatJam } from "@/lib/format"
import {
  jenisRapatLabel,
  labelPola,
  pertemuanBerikutnya,
  statusSeri,
  type JenisRapat,
  type MeetingSeries,
  type PengecualianPertemuan,
  type StatusSeri,
} from "@/lib/kalender"
import { tanggalDariKunci, type KunciTanggal } from "@/lib/tanggal"
import { statusSeriMeta } from "./tampilan"

const helper = createDataTableColumnHelper<MeetingSeries>()
const getRowId = (seri: MeetingSeries) => seri.id

const facets: DataTableFacet[] = [
  {
    columnId: "status",
    title: "Status",
    options: (
      Object.entries(statusSeriMeta) as [StatusSeri, { label: string }][]
    ).map(([, meta]) => ({ value: meta.label, label: meta.label })),
  },
  {
    columnId: "jenis",
    title: "Jenis",
    options: (Object.entries(jenisRapatLabel) as [JenisRapat, string][]).map(
      ([, label]) => ({ value: label, label }),
    ),
  },
]

export default function RangkaianTabel({
  rangkaian,
  pengecualian,
  hariIni,
  onBuka,
}: {
  rangkaian: readonly MeetingSeries[]
  pengecualian: readonly PengecualianPertemuan[]
  hariIni: KunciTanggal
  onBuka: (seri: MeetingSeries) => void
}) {
  const columns = helper.columns([
    helper.accessor((seri) => `${seri.judul} ${labelPola(seri)}`, {
      id: "judul",
      header: "Rangkaian",
      meta: { primary: true },
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{row.original.judul}</span>
          <span className="truncate text-caption font-normal text-muted-foreground">
            {labelPola(row.original)}
          </span>
        </span>
      ),
    }),
    helper.accessor((seri) => formatJam(tanggalDariKunci(seri.mulai, seri.jam)), {
      id: "waktu",
      header: "Jam",
      enableSorting: false,
      meta: { width: "8.5rem" },
      cell: ({ row, getValue }) => (
        <span className="flex flex-col tabular-nums">
          {getValue()}
          <span className="text-caption text-muted-foreground">
            {row.original.durasiMenit} menit
          </span>
        </span>
      ),
    }),
    helper.accessor(
      (seri) => {
        const [berikutnya] = seri.aktif
          ? pertemuanBerikutnya(seri, pengecualian, hariIni, 1)
          : []
        return berikutnya ? formatHariTanggal(berikutnya.mulai) : "Belum terjadwal"
      },
      {
        id: "berikutnya",
        header: "Berikutnya",
        enableSorting: false,
        meta: { width: "10.5rem" },
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()}</span>,
      },
    ),
    helper.accessor((seri) => jenisRapatLabel[seri.jenis], {
      id: "jenis",
      header: "Jenis",
      enableSorting: false,
      meta: { width: "9rem", hideBelowXl: true },
      cell: ({ getValue }) => getValue(),
    }),
    helper.accessor((seri) => statusSeriMeta[statusSeri(seri)].label, {
      id: "status",
      header: "Status",
      enableSorting: false,
      meta: { width: "12rem" },
      cell: ({ row, getValue }) => (
        <ToneBadge tone={statusSeriMeta[statusSeri(row.original)].tone} dot>
          {getValue()}
        </ToneBadge>
      ),
    }),
  ])

  // Salinan baru memaksa kolom "Berikutnya" dihitung ulang saat pengecualian berubah.
  const data = React.useMemo(() => [...rangkaian], [rangkaian, pengecualian])

  return (
    <section aria-labelledby="judul-rangkaian" className="flex flex-col gap-3">
      <SectionHeading
        id="judul-rangkaian"
        title="Jadwal rutin"
        description="Template rapat aktif setelah Ari mengonfirmasi jam dan polanya. Buka satu rangkaian untuk mengedit, mengonfirmasi, atau menonaktifkannya."
      />
      <DataTable
        columns={columns}
        data={data}
        getRowId={getRowId}
        onRowOpen={onBuka}
        searchableColumns={["judul"]}
        facets={facets}
        searchPlaceholder="Cari rangkaian rapat…"
        caption="Jadwal rutin dengan pola, jam WIB, pertemuan berikutnya, dan status konfirmasi"
        className="reveal"
      />
    </section>
  )
}
