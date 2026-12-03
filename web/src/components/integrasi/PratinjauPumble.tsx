import * as React from "react"
import { DataState, SectionHeading } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { channelPumble } from "@/fixtures/integrations"
import type { PesanPumble, StateSync } from "@/lib/integrasi"
import { WaktuDuaBaris, StempelSumber } from "./bersama"

interface BarisPesan extends PesanPumble {
  channelNama: string
  balasan: number
  tanpaAksesBalasan: boolean
}

const helper = createDataTableColumnHelper<BarisPesan>()

function Dua({
  utama,
  kedua,
  peringatan = false,
}: {
  utama: string
  kedua?: string
  peringatan?: boolean
}) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className={peringatan ? "truncate text-tone-warning-fg" : "truncate"}>
        {utama}
      </span>
      {kedua ? (
        <span
          className={
            peringatan
              ? "truncate text-caption font-normal text-tone-warning-fg"
              : "truncate text-caption font-normal text-muted-foreground"
          }
        >
          {kedua}
        </span>
      ) : null}
    </span>
  )
}

function teksThread(baris: BarisPesan): [string, string | undefined] {
  if (baris.threadDari) return ["Reply", `dari ${baris.threadDari}`]
  if (baris.balasan > 0) return ["Induk", `${baris.balasan} reply`]
  if (baris.tanpaAksesBalasan) return ["Belum lengkap", "reply tak terambil"]
  return ["Tanpa reply", undefined]
}

function bagianRujukan(baris: BarisPesan) {
  return {
    id: baris.id,
    sumber: baris.rujukan.slice(0, baris.rujukan.length - baris.id.length - 1),
  }
}

const columns = helper.columns([
  helper.accessor((row) => `${row.teks} ${row.pengirim}`, {
    id: "pesan",
    header: "Pesan",
    meta: { primary: true },
    cell: ({ row }) => {
      const { id, sumber } = bagianRujukan(row.original)
      return (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{row.original.teks}</span>
          <span className="truncate font-mono text-caption font-normal text-muted-foreground xl:hidden">
            {id} · {sumber}
          </span>
        </span>
      )
    },
  }),
  helper.accessor("pengirim", {
    id: "pengirim",
    header: "Pengirim",
    meta: { width: "9rem" },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor("waktu", {
    id: "waktu",
    header: "Waktu",
    meta: { width: "7rem" },
    cell: ({ getValue }) => <WaktuDuaBaris nilai={getValue()} />,
  }),
  helper.accessor((row) => teksThread(row)[0], {
    id: "thread",
    header: "Thread",
    meta: { width: "9rem" },
    cell: ({ row }) => {
      const [utama, kedua] = teksThread(row.original)
      return (
        <Dua
          utama={utama}
          kedua={kedua}
          peringatan={row.original.tanpaAksesBalasan && !row.original.threadDari && row.original.balasan === 0}
        />
      )
    },
  }),
  helper.accessor((row) => `#${row.channelNama}`, {
    id: "channel",
    header: "Channel dan rujukan",
    meta: { width: "10.5rem", hideBelowXl: true },
    cell: ({ row, getValue }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{getValue()}</span>
        <span className="truncate font-mono text-caption font-normal text-muted-foreground">
          {row.original.id}
        </span>
      </span>
    ),
  }),
])

const facets: DataTableFacet[] = [
  {
    columnId: "channel",
    title: "Channel",
    options: channelPumble
      .filter((c) => c.nama.startsWith("standup"))
      .map((c) => ({ value: `#${c.nama}`, label: `#${c.nama}` })),
  },
]

const getRowId = (row: BarisPesan) => row.id

export default function PratinjauPumble({
  pesan,
  dipilih,
  sync,
  online,
  onBuka,
}: {
  pesan: readonly PesanPumble[]
  dipilih: readonly string[]
  sync: StateSync
  online: boolean
  onBuka: (pesan: PesanPumble) => void
}) {
  const luar = pesan.filter((p) => !dipilih.includes(p.channelId)).length
  const baris = React.useMemo<BarisPesan[]>(() => {
    const jumlahBalasan = new Map<string, number>()
    for (const p of pesan) {
      if (p.threadDari) {
        jumlahBalasan.set(p.threadDari, (jumlahBalasan.get(p.threadDari) ?? 0) + 1)
      }
    }
    return pesan.map((p) => {
      const channel = channelPumble.find((c) => c.id === p.channelId)
      return {
        ...p,
        channelNama: channel?.nama ?? p.channelId,
        balasan: jumlahBalasan.get(p.id) ?? 0,
        tanpaAksesBalasan: channel ? !channel.balasanTersedia : false,
      }
    })
  }, [pesan])

  const bukaBaris = React.useCallback(
    (row: BarisPesan) => {
      const asli = pesan.find((p) => p.id === row.id)
      if (asli) onBuka(asli)
    },
    [pesan, onBuka],
  )

  return (
    <div className="flex flex-col gap-3">
      <SectionHeading
        id="judul-pratinjau-pumble"
        level={3}
        title="Pratinjau pesan Pumble"
        description={
          <>
            {pesan.length - luar} pesan dari channel standup yang dipilih.{" "}
            {luar > 0
              ? `${luar} pesan dari channel yang tidak dipilih saat ini tetap tersimpan dari sync sebelumnya; sync berikutnya tidak memperbaruinya. `
              : null}
            Hanya membaca; reply thread hanya tampil untuk channel yang aksesnya
            sudah terbukti.
          </>
        }
      />
      <DataTable
        columns={columns}
        data={baris}
        getRowId={getRowId}
        searchableColumns={["pesan"]}
        searchPlaceholder="Cari isi pesan atau pengirim…"
        facets={facets}
        onRowOpen={bukaBaris}
        pageSize={5}
        initialSorting={[{ id: "waktu", desc: true }]}
        caption="Pratinjau pesan standup Pumble dengan pengirim, waktu, isi, hubungan thread, channel, dan rujukan sumber"
        emptyState={
          <DataState kind="belum-sinkron" variant="inline" className="max-w-md text-left" />
        }
      />
      <StempelSumber id="pumble" sync={sync} online={online} />
    </div>
  )
}
