import { ToneBadge } from "@/components/data"
import {
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import type { Dokumen } from "@/fixtures/documents"
import {
  kunciKategori,
  kunciProyek,
  namaPic,
  namaProyek,
  opsiKategori,
  opsiProyek,
  teksCari,
} from "@/lib/dokumen"
import { formatTanggal } from "@/lib/format"
import { tanggalDariKunci } from "@/lib/tanggal"

const helper = createDataTableColumnHelper<Dokumen>()

export const facets: DataTableFacet[] = [
  {
    columnId: "kategori",
    title: "Kategori",
    options: opsiKategori.map((nilai) => ({ value: nilai, label: nilai })),
  },
  {
    columnId: "proyek",
    title: "Proyek",
    options: opsiProyek.map((nilai) => ({ value: nilai, label: nilai })),
  },
]

function JudulSel({ dokumen }: { dokumen: Dokumen }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate" data-dokumen-id={dokumen.id} title={dokumen.judul}>
        {dokumen.judul}
      </span>
      <span className="truncate text-caption font-normal text-muted-foreground">
        {dokumen.nomor ? <span className="font-mono">{dokumen.nomor}</span> : "Tanpa nomor"}
        <span className="xl:hidden"> · {namaProyek(dokumen.projectId)}</span>
      </span>
    </span>
  )
}

export const kolom = helper.columns([
  helper.accessor(teksCari, {
    id: "judul",
    header: "Dokumen",
    meta: { primary: true },
    cell: ({ row }) => <JudulSel dokumen={row.original} />,
  }),
  helper.accessor(kunciKategori, {
    id: "kategori",
    header: "Kategori",
    meta: { width: "7.5rem" },
    cell: ({ getValue }) => <ToneBadge tone="neutral">{getValue()}</ToneBadge>,
  }),
  helper.accessor((d) => d.nomor ?? "", {
    id: "nomor",
    header: "Nomor",
    meta: { width: "9.5rem", hideBelowXl: true },
    cell: ({ getValue }) =>
      getValue() ? (
        <span className="font-mono text-small">{getValue()}</span>
      ) : (
        <span className="text-muted-foreground">
          <span aria-hidden="true">–</span>
          <span className="sr-only">Tanpa nomor</span>
        </span>
      ),
  }),
  helper.accessor((d) => d.tanggal, {
    id: "tanggal",
    header: "Tanggal",
    meta: { width: "6.75rem" },
    cell: ({ getValue }) => (
      <span className="tabular-nums">{formatTanggal(tanggalDariKunci(getValue()))}</span>
    ),
  }),
  helper.accessor(kunciProyek, {
    id: "proyek",
    header: "Proyek",
    meta: { width: "8rem", hideBelowXl: true },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor((d) => (d.picId ? namaPic(d.picId) : "Tanpa PIC"), {
    id: "pic",
    header: "PIC",
    meta: { width: "8.5rem" },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor((d) => d.versi.length, {
    id: "versi",
    header: "Versi",
    meta: { width: "4.5rem", align: "right" },
    cell: ({ getValue }) => getValue(),
  }),
])
