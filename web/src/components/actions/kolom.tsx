import { StatusBadge, ToneBadge } from "@/components/data"
import {
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import {
  isTerlambat,
  labelTanggal,
  namaAktor,
  namaProyek,
  namaSingkat,
  teksCari,
  type ActionItem,
  type Orang,
  type Proyek,
} from "@/lib/actions"
import { formatTanggal } from "@/lib/format"
import { actionStatusMeta, type ActionStatus } from "@/lib/status"

const helper = createDataTableColumnHelper<ActionItem>()

const statusOptions = (
  Object.entries(actionStatusMeta) as [ActionStatus, { label: string }][]
).map(([, meta]) => ({ value: meta.label, label: meta.label }))

export const buatFacets = (
  orang: readonly Orang[],
  proyek: readonly Proyek[],
): DataTableFacet[] => [
  {
    columnId: "pic",
    title: "PIC",
    options: orang.map((entri) => ({
      value: entri.nama,
      label: entri.nama,
    })),
  },
  {
    columnId: "proyek",
    title: "Proyek",
    options: proyek.map((entri) => ({
      value: entri.singkat,
      label: entri.singkat,
    })),
  },
  { columnId: "status", title: "Status", options: statusOptions },
]

function JudulSel({
  item,
  proyek,
}: {
  item: ActionItem
  proyek: readonly Proyek[]
}) {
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
          {namaProyek(proyek, item.projectId)}
          {item.holding ? " · Holding" : ""}
        </span>
        {catatan}
      </span>
    </span>
  )
}

function NamaSel({
  nama,
  tebal = false,
}: {
  nama: string
  tebal?: boolean
}) {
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

export function buatKolom(
  hariIni: string,
  orang: readonly Orang[],
  proyek: readonly Proyek[],
) {
  return helper.columns([
    helper.accessor(teksCari, {
      id: "judul",
      header: "Judul",
      meta: { primary: true },
      cell: ({ row }) => <JudulSel item={row.original} proyek={proyek} />,
    }),
    helper.accessor((row) => namaProyek(proyek, row.projectId), {
      id: "proyek",
      header: "Proyek",
      meta: { width: "8rem", hideBelowXl: true },
      cell: ({ getValue }) => getValue(),
    }),
    helper.accessor((row) => namaAktor(orang, row.picId), {
      id: "pic",
      header: "PIC",
      meta: { width: "5.5rem" },
      cell: ({ row }) => <NamaSel nama={namaAktor(orang, row.original.picId)} />,
    }),
    helper.accessor((row) => namaAktor(orang, row.nextActorId), {
      id: "berikutnya",
      header: () => (
        <span title="Pihak yang perlu bertindak berikutnya">Berikutnya</span>
      ),
      meta: { width: "6.25rem" },
      cell: ({ row }) => (
        <NamaSel
          nama={namaAktor(orang, row.original.nextActorId)}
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
