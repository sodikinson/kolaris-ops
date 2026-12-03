import { StatusBadge, ToneBadge } from "@/components/data"
import {
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import type { ActionItem } from "@/fixtures/actions"
import { actorNames, people, type ActorId } from "@/fixtures/people"
import { projects } from "@/fixtures/projects"
import {
  isTerlambat,
  labelTanggal,
  namaSingkat,
  teksCari,
} from "@/lib/actions"
import { formatTanggal } from "@/lib/format"
import { actionStatusMeta, type ActionStatus } from "@/lib/status"

const helper = createDataTableColumnHelper<ActionItem>()

const namaProyek = Object.fromEntries(
  projects.map((project) => [project.id, project.singkat]),
)

const statusOptions = (
  Object.entries(actionStatusMeta) as [ActionStatus, { label: string }][]
).map(([, meta]) => ({ value: meta.label, label: meta.label }))

export const facets: DataTableFacet[] = [
  {
    columnId: "pic",
    title: "PIC",
    options: people.map((person) => ({
      value: person.nama,
      label: person.nama,
    })),
  },
  {
    columnId: "proyek",
    title: "Proyek",
    options: projects.map((project) => ({
      value: project.singkat,
      label: project.singkat,
    })),
  },
  { columnId: "status", title: "Status", options: statusOptions },
]

function JudulSel({ item }: { item: ActionItem }) {
  const catatan = item.diarsipkan
    ? " · Diarsipkan"
    : item.selesaiPada
      ? ` · Selesai ${formatTanggal(item.selesaiPada)}`
      : ""

  return (
    <span className="flex min-w-0 flex-col">
      <span className="truncate" data-aksi-id={item.id} title={item.judul}>
        {item.judul}
      </span>
      <span className="truncate text-caption font-normal text-muted-foreground">
        <span className="font-mono">{item.key}</span>
        <span className="xl:hidden">
          {" · "}
          {namaProyek[item.projectId]}
          {item.holding ? " · Holding" : ""}
        </span>
        {catatan}
      </span>
    </span>
  )
}

function NamaSel({ id, tebal = false }: { id: ActorId; tebal?: boolean }) {
  const nama = actorNames[id]
  return (
    <span className={tebal ? "font-semibold" : undefined}>
      <span aria-hidden="true" title={nama}>
        {namaSingkat(nama)}
      </span>
      <span className="sr-only">{nama}</span>
    </span>
  )
}

function TanggalSel({
  tanggal,
  terlambat = false,
}: {
  tanggal: string
  terlambat?: boolean
}) {
  return (
    <span className="flex flex-col items-start gap-0.5 tabular-nums">
      {labelTanggal(tanggal)}
      {terlambat ? (
        <ToneBadge tone="danger" className="py-0">
          Terlambat
        </ToneBadge>
      ) : null}
    </span>
  )
}

export function buatKolom(hariIni: string) {
  return helper.columns([
    helper.accessor(teksCari, {
      id: "judul",
      header: "Judul",
      meta: { primary: true },
      cell: ({ row }) => <JudulSel item={row.original} />,
    }),
    helper.accessor((row) => namaProyek[row.projectId]!, {
      id: "proyek",
      header: "Proyek",
      meta: { width: "8rem", hideBelowXl: true },
      cell: ({ getValue }) => getValue(),
    }),
    helper.accessor((row) => actorNames[row.picId], {
      id: "pic",
      header: "PIC",
      meta: { width: "5.5rem" },
      cell: ({ row }) => <NamaSel id={row.original.picId} />,
    }),
    helper.accessor((row) => actorNames[row.nextActorId], {
      id: "berikutnya",
      header: () => (
        <span title="Pihak yang perlu bertindak berikutnya">Berikutnya</span>
      ),
      meta: { width: "6.25rem" },
      cell: ({ row }) => (
        <NamaSel
          id={row.original.nextActorId}
          tebal={row.original.nextActorId === "ari"}
        />
      ),
    }),
    helper.accessor((row) => actionStatusMeta[row.status].label, {
      id: "status",
      header: "Status",
      meta: { width: "7.25rem" },
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    }),
    helper.accessor("followUp", {
      id: "followUp",
      header: "Follow-up",
      meta: { width: "6.625rem" },
      cell: ({ row, getValue }) => (
        <TanggalSel
          tanggal={getValue()}
          terlambat={isTerlambat(row.original, hariIni)}
        />
      ),
    }),
    helper.accessor("deadline", {
      id: "deadline",
      header: "Deadline",
      meta: { width: "6.625rem" },
      cell: ({ getValue }) => <TanggalSel tanggal={getValue()} />,
    }),
    helper.accessor((row) => (row.holding ? "Holding" : "Bukan Holding"), {
      id: "holding",
      header: "Holding",
      meta: { width: "6rem", hideBelowXl: true },
      cell: ({ row, getValue }) =>
        row.original.holding ? (
          <ToneBadge tone="info">{getValue()}</ToneBadge>
        ) : (
          <>
            <span aria-hidden="true" className="text-muted-foreground">
              –
            </span>
            <span className="sr-only">{getValue()}</span>
          </>
        ),
    }),
  ])
}
