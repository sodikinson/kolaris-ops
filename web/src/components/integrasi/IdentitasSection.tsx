import * as React from "react"
import { Notice, SectionCard, ToneBadge } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { actorNames, people, type PersonId } from "@/fixtures/people"
import {
  jumlahMenunggu,
  namaSumber,
  type IdentitasEksternal,
} from "@/lib/integrasi"
import type { Catatan } from "./state"

const helper = createDataTableColumnHelper<IdentitasEksternal>()

const statusLabel: Record<IdentitasEksternal["status"], string> = {
  terkonfirmasi: "Terkonfirmasi",
  menunggu: "Menunggu konfirmasi",
}

const getRowId = (row: IdentitasEksternal) => row.id

const facets: DataTableFacet[] = [
  {
    columnId: "sumber",
    title: "Sumber",
    options: [
      { value: "Jira", label: "Jira" },
      { value: "Pumble", label: "Pumble" },
    ],
  },
  {
    columnId: "status",
    title: "Status",
    options: Object.values(statusLabel).map((v) => ({ value: v, label: v })),
  },
]

export default function IdentitasSection({
  identitas,
  onUbah,
  onKonfirmasi,
  index,
}: {
  identitas: readonly IdentitasEksternal[]
  onUbah: (id: string, picId: PersonId) => void
  onKonfirmasi: (id: string) => void
  index: number
}) {
  const [catatan, setCatatan] = React.useState<(Catatan & { fokusId: string }) | null>(null)
  const [fokusId, setFokusId] = React.useState<string | null>(null)
  const [siaran, setSiaran] = React.useState("")
  const bagianRef = React.useRef<HTMLElement>(null)
  const menunggu = jumlahMenunggu(identitas)

  React.useEffect(() => {
    if (!fokusId) return
    ;(document.getElementById(`pic-${fokusId}`) ?? bagianRef.current)?.focus()
    setFokusId(null)
  }, [fokusId])

  const columns = React.useMemo(
    () =>
      helper.columns([
        helper.accessor((row) => `${row.nama} ${row.handle}`, {
          id: "akun",
          header: "Akun sumber",
          meta: { primary: true },
          cell: ({ row }) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{row.original.nama}</span>
              <span className="truncate text-caption font-normal text-muted-foreground">
                {row.original.handle} · {namaSumber[row.original.sumber]}
              </span>
              {row.original.status === "menunggu" && row.original.alasan ? (
                <span className="py-1 text-caption font-normal whitespace-normal text-tone-warning-fg">
                  Ambigu: {row.original.alasan}
                </span>
              ) : null}
            </span>
          ),
        }),
        helper.accessor((row) => namaSumber[row.sumber], {
          id: "sumber",
          header: "Sumber",
          meta: { width: "5.5rem", hideBelowXl: true },
          cell: ({ getValue }) => getValue(),
        }),
        helper.accessor((row) => (row.picId ? actorNames[row.picId] : ""), {
          id: "pic",
          header: "PIC",
          meta: { width: "12.5rem" },
          cell: ({ row }) => {
            const item = row.original
            return (
              <Select
                value={item.picId ?? ""}
                onValueChange={(nilai) => {
                  onUbah(item.id, nilai as PersonId)
                  setSiaran(
                    `${item.nama} di ${namaSumber[item.sumber]} dipetakan ke ${actorNames[nilai as PersonId]}, menunggu konfirmasi.`,
                  )
                }}
              >
                <SelectTrigger
                  id={`pic-${item.id}`}
                  size="sm"
                  className="w-full"
                  aria-label={`PIC untuk ${item.nama} (${namaSumber[item.sumber]})`}
                >
                  <SelectValue placeholder="Pilih PIC" />
                </SelectTrigger>
                <SelectContent>
                  {people.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nama}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )
          },
        }),
        helper.accessor((row) => statusLabel[row.status], {
          id: "status",
          header: "Status",
          meta: { width: "12rem" },
          cell: ({ row, getValue }) => (
            <ToneBadge
              tone={row.original.status === "menunggu" ? "warning" : "success"}
              dot
            >
              {getValue()}
            </ToneBadge>
          ),
        }),
        helper.display({
          id: "aksi",
          header: () => <span className="sr-only">Aksi</span>,
          meta: { width: "8rem" },
          cell: ({ row }) => {
            const item = row.original
            if (item.status !== "menunggu") return null
            return (
              <Button
                type="button"
                size="sm"
                disabled={item.picId === null}
                aria-label={`Konfirmasi pemetaan ${item.nama} (${namaSumber[item.sumber]})`}
                onClick={() => {
                  onKonfirmasi(item.id)
                  setCatatan({
                    tone: "success",
                    judul: "Pemetaan dikonfirmasi",
                    rincian: `${item.nama} (${namaSumber[item.sumber]}, ${item.handle}) dipetakan ke ${item.picId ? actorNames[item.picId] : ""}.`,
                    fokusId: item.id,
                  })
                  setFokusId(item.id)
                }}
              >
                Konfirmasi
              </Button>
            )
          },
        }),
      ]),
    [onUbah, onKonfirmasi],
  )

  return (
    <section
      ref={bagianRef}
      tabIndex={-1}
      aria-label="Identitas akun"
      className="flex flex-col gap-grid focus-visible:outline-none!"
    >
      <SectionCard
        title="Identitas"
        description="Akun Pumble dan Jira dipetakan ke satu PIC. Identitas yang ambigu menunggu konfirmasi Ari; selama menunggu, aktivitasnya belum diatribusikan ke PIC mana pun."
        divider
        index={index}
        action={
          menunggu > 0 ? (
            <ToneBadge tone="warning" dot>
              {menunggu} menunggu konfirmasi
            </ToneBadge>
          ) : (
            <ToneBadge tone="success" dot>
              Semua terkonfirmasi
            </ToneBadge>
          )
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-small text-muted-foreground">
            Ubah PIC lewat pilihan di tabel, lalu pilih Konfirmasi. Mengubah
            pemetaan yang sudah terkonfirmasi meminta konfirmasi ulang. Pemetaan
            hanya tersimpan di aplikasi ini; akun di Pumble dan Jira tidak diubah.
          </p>
          {catatan ? (
            <Notice
              tone={catatan.tone}
              title={catatan.judul}
              onDismiss={() => {
                const id = catatan.fokusId
                setCatatan(null)
                setFokusId(id)
              }}
            >
              {catatan.rincian}
            </Notice>
          ) : null}
          <p role="status" className="sr-only">
            {siaran}
          </p>
        </div>
      </SectionCard>
      <DataTable
        columns={columns}
        data={identitas}
        getRowId={getRowId}
        searchableColumns={["akun"]}
        searchPlaceholder="Cari nama atau akun…"
        facets={facets}
        pageSize={10}
        caption="Pemetaan akun Pumble dan Jira ke PIC dengan status konfirmasi"
      />
    </section>
  )
}
