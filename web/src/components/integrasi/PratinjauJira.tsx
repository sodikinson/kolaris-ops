import { DataState, SectionHeading, ToneBadge } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { projects } from "@/fixtures/projects"
import { formatTanggal } from "@/lib/format"
import type { StateSync, TiketJira } from "@/lib/integrasi"
import { tanggalDariKunci } from "@/lib/tanggal"
import { StempelSumber, WaktuDuaBaris, kategoriMeta } from "./bersama"

const helper = createDataTableColumnHelper<TiketJira>()

const projectShort = Object.fromEntries(
  projects.map((project) => [project.id, project.singkat]),
)

const columns = helper.columns([
  helper.accessor((row) => `${row.judul} ${row.key}`, {
    id: "judul",
    header: "Tiket",
    meta: { primary: true },
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{row.original.judul}</span>
        <span className="truncate font-mono text-caption font-normal text-muted-foreground">
          {row.original.key}
          <span className="font-sans xl:hidden">
            {" · "}
            {projectShort[row.original.projectId]}
          </span>
        </span>
      </span>
    ),
  }),
  helper.accessor((row) => projectShort[row.projectId]!, {
    id: "proyek",
    header: "Proyek",
    meta: { width: "9rem", hideBelowXl: true },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor((row) => row.assignee ?? "Belum ditugaskan", {
    id: "assignee",
    header: "Assignee",
    meta: { width: "8.5rem" },
    cell: ({ row, getValue }) =>
      row.original.assignee ? (
        getValue()
      ) : (
        <span className="text-muted-foreground">{getValue()}</span>
      ),
  }),
  helper.accessor((row) => kategoriMeta[row.kategori].label, {
    id: "kategori",
    header: "Status dan kategori",
    meta: { width: "9rem" },
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col items-start gap-0.5">
        <span className="max-w-full truncate">{row.original.status}</span>
        <ToneBadge tone={kategoriMeta[row.original.kategori].tone} dot>
          {kategoriMeta[row.original.kategori].label}
        </ToneBadge>
      </span>
    ),
  }),
  helper.accessor("diperbaruiPada", {
    id: "diperbarui",
    header: "Diperbarui",
    meta: { width: "7rem" },
    cell: ({ getValue }) => <WaktuDuaBaris nilai={getValue()} />,
  }),
  helper.accessor((row) => row.jatuhTempo ?? "", {
    id: "jatuhTempo",
    header: "Jatuh tempo",
    meta: { width: "7.5rem" },
    cell: ({ getValue }) => {
      const nilai = getValue()
      return nilai ? (
        <span className="tabular-nums">{formatTanggal(tanggalDariKunci(nilai))}</span>
      ) : (
        <span className="text-muted-foreground">Tidak ada</span>
      )
    },
  }),
])

const facets: DataTableFacet[] = [
  {
    columnId: "proyek",
    title: "Proyek",
    options: projects.map((p) => ({ value: p.singkat, label: p.singkat })),
  },
  {
    columnId: "kategori",
    title: "Kategori status",
    options: Object.values(kategoriMeta).map((k) => ({
      value: k.label,
      label: k.label,
    })),
  },
]

const getRowId = (row: TiketJira) => row.key

export default function PratinjauJira({
  tiket,
  dipilih,
  sync,
  online,
  onBuka,
}: {
  tiket: readonly TiketJira[]
  dipilih: readonly string[]
  sync: StateSync
  online: boolean
  onBuka: (tiket: TiketJira) => void
}) {
  const total = sync.cakupan?.jenis === "jira" ? sync.cakupan.tiket : null
  const luar = tiket.filter((t) => !dipilih.includes(t.projectId)).length

  return (
    <div className="flex flex-col gap-3">
      <SectionHeading
        id="judul-pratinjau-jira"
        level={3}
        title="Pratinjau tiket Jira"
        description={
          <>
            {total
              ? `${tiket.length - luar} tiket terbaru dari ${total} dalam cakupan sync terakhir. `
              : `${tiket.length} tiket. `}
            {luar > 0
              ? `${luar} tiket dari proyek yang tidak dipilih saat ini tetap tersimpan dari sync sebelumnya; sync berikutnya tidak memperbaruinya. `
              : null}
            Hanya membaca: tabel ini tidak mengubah apa pun di Jira.
          </>
        }
      />
      <DataTable
        columns={columns}
        data={tiket}
        getRowId={getRowId}
        searchableColumns={["judul", "assignee"]}
        searchPlaceholder="Cari judul, kunci, atau assignee…"
        facets={facets}
        onRowOpen={onBuka}
        pageSize={5}
        initialSorting={[{ id: "diperbarui", desc: true }]}
        caption="Pratinjau tiket Jira dengan kunci, judul, proyek, assignee, status, kategori status, waktu pembaruan, dan jatuh tempo"
        emptyState={
          <DataState kind="belum-sinkron" variant="inline" className="max-w-md text-left" />
        }
      />
      <StempelSumber id="jira" sync={sync} online={online} />
    </div>
  )
}
