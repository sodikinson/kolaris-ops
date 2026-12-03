import * as React from "react"
import { Plus } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  StatusBadge,
  ToneBadge,
} from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  actions,
  actorNames,
  HARI_INI,
  people,
  projects,
  type ActionItem,
} from "@/fixtures"
import { isTerlambat } from "@/lib/actions"
import { formatTanggal } from "@/lib/format"
import { actionStatusMeta, type ActionStatus } from "@/lib/status"

const helper = createDataTableColumnHelper<ActionItem>()
const getRowId = (row: ActionItem) => row.id
const NO_ACTIONS: ActionItem[] = []

const projectNames = Object.fromEntries(
  projects.map((project) => [project.id, project.nama]),
)
const projectShortNames = Object.fromEntries(
  projects.map((project) => [project.id, project.singkat]),
)

const statusOptions = (
  Object.entries(actionStatusMeta) as [ActionStatus, { label: string }][]
).map(([value, meta]) => ({ value, label: meta.label }))

function DateCell({ item, value }: { item: ActionItem; value: string }) {
  const terlambat = value === item.followUp && isTerlambat(item, HARI_INI)
  return (
    <span className="flex flex-col items-start gap-0.5 tabular-nums">
      {formatTanggal(value)}
      {terlambat ? (
        <ToneBadge tone="danger" className="py-0">
          Terlambat
        </ToneBadge>
      ) : null}
    </span>
  )
}

const columns = helper.columns([
  // key ikut di nilai kolom agar pencarian global menemukan kunci tiket
  helper.accessor((row) => `${row.judul} ${row.key}`, {
    id: "judul",
    header: "Judul",
    meta: { primary: true },
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{row.original.judul}</span>
        <span className="truncate font-mono text-caption font-normal text-muted-foreground">
          {row.original.key}
          <span className="font-sans xl:hidden">
            {" · "}
            {projectShortNames[row.original.projectId]}
          </span>
        </span>
      </span>
    ),
  }),
  helper.accessor((row) => projectShortNames[row.projectId]!, {
    id: "proyek",
    header: "Proyek",
    meta: { width: "8rem", hideBelowXl: true },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor((row) => actorNames[row.picId], {
    id: "pic",
    header: "PIC",
    meta: { width: "9rem" },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor("status", {
    id: "status",
    header: "Status",
    meta: { width: "7.5rem" },
    cell: ({ getValue }) => <StatusBadge status={getValue()} />,
  }),
  helper.accessor("followUp", {
    id: "followUp",
    header: "Follow-up",
    meta: { width: "7rem" },
    cell: ({ row, getValue }) => (
      <DateCell item={row.original} value={getValue()} />
    ),
  }),
  helper.accessor("deadline", {
    id: "deadline",
    header: "Deadline",
    meta: { width: "8rem" },
    cell: ({ row, getValue }) => (
      <DateCell item={row.original} value={getValue()} />
    ),
  }),
])

const facets: DataTableFacet[] = [
  { columnId: "status", title: "Status", options: statusOptions },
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
]

export default function TableShowcase() {
  const [open, setOpen] = React.useState(false)
  const [selected, setSelected] = React.useState<ActionItem | null>(null)

  const openerRef = React.useRef<HTMLElement | null>(null)

  const openDetail = React.useCallback((item: ActionItem) => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSelected(item)
    setOpen(true)
  }, [])

  return (
    <div className="flex flex-col gap-grid">
      <DataTable
        columns={columns}
        data={actions}
        getRowId={getRowId}
        searchableColumns={["judul"]}
        facets={facets}
        onRowOpen={openDetail}
        pageSize={10}
        initialSorting={[{ id: "followUp", desc: false }]}
        searchPlaceholder="Cari judul atau kunci tiket…"
        caption="Daftar action dengan proyek, PIC, status, follow-up, dan deadline"
        className="reveal"
      />

      <DataTable
        columns={columns}
        data={NO_ACTIONS}
        getRowId={getRowId}
        toolbarActions={
          <Button size="sm">
            <Plus />
            Action baru
          </Button>
        }
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            description="Action yang Anda tambahkan atau impor dari Jira akan muncul di tabel ini."
          />
        }
        caption="Daftar action kosong"
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="sm:max-w-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            openerRef.current?.focus()
          }}
        >
          {selected ? (
            <>
              <DialogHeader>
                <DialogTitle>{selected.judul}</DialogTitle>
                <DialogDescription>
                  <span className="font-mono">{selected.key}</span> ·{" "}
                  {projectNames[selected.projectId]}
                </DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Status">
                  <StatusBadge status={selected.status} />
                </DetailItem>
                <DetailItem label="PIC">{actorNames[selected.picId]}</DetailItem>
                <DetailItem label="Pihak yang bertindak berikutnya">
                  {actorNames[selected.nextActorId]}
                </DetailItem>
                <DetailItem label="Penanda Holding">
                  {selected.holding ? (
                    <ToneBadge tone="info" dot>
                      Untuk Holding
                    </ToneBadge>
                  ) : (
                    <span className="text-muted-foreground">Tidak</span>
                  )}
                </DetailItem>
                <DetailItem label="Follow-up">
                  <DateCell item={selected} value={selected.followUp} />
                </DetailItem>
                <DetailItem label="Deadline hasil">
                  {formatTanggal(selected.deadline)}
                </DetailItem>
              </DetailList>
              {selected.pertanyaan ? (
                <div className="rounded-lg bg-muted p-3 text-small">
                  <p className="text-caption text-muted-foreground">
                    Pertanyaan atau keputusan
                  </p>
                  <p className="mt-0.5 text-foreground">{selected.pertanyaan}</p>
                </div>
              ) : null}
              <p className="text-caption text-muted-foreground">
                Sumber: {selected.sumber}
              </p>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
