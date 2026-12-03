import * as React from "react"
import { DataState, SectionCard, ToneBadge } from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import { channelPumble } from "@/fixtures/integrations"
import {
  cakupanLengkap,
  catatanCakupan,
  namaSumber,
  ringkasPencocokan,
  type JenisTautan,
  type Kecocokan,
  type PesanPumble,
  type SemuaSync,
  type SumberId,
  type TiketJira,
} from "@/lib/integrasi"
import { StempelSumber, WaktuDuaBaris, jenisMeta } from "./bersama"

interface BarisPencocokan {
  pesan: PesanPumble
  jenis: JenisTautan
  channelNama: string
  tiketKey: string
  tiketJudul: string
  petunjuk: string
}

const urutanJenis: Record<JenisTautan, number> = { belum: 0, manual: 1, otomatis: 2 }

const sumberPencocokan: readonly SumberId[] = ["pumble", "jira"]

const helper = createDataTableColumnHelper<BarisPencocokan>()

const columns = helper.columns([
  helper.accessor((row) => `${row.pesan.teks} ${row.pesan.pengirim}`, {
    id: "pesan",
    header: "Pesan standup asli",
    meta: { primary: true },
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{row.original.pesan.teks}</span>
        <span className="truncate text-caption font-normal text-muted-foreground">
          {row.original.pesan.pengirim} · #{row.original.channelNama}
        </span>
      </span>
    ),
  }),
  helper.accessor((row) => `${row.tiketKey} ${row.tiketJudul}`.trim(), {
    id: "tiket",
    header: "Tiket Jira",
    meta: { width: "15rem" },
    cell: ({ row }) =>
      row.original.tiketKey ? (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{row.original.tiketJudul}</span>
          <span className="truncate font-mono text-caption font-normal text-muted-foreground">
            {row.original.tiketKey}
          </span>
        </span>
      ) : (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-muted-foreground">Belum ada tiket</span>
          <span className="truncate text-caption font-normal text-muted-foreground">
            {row.original.petunjuk}
          </span>
        </span>
      ),
  }),
  helper.accessor((row) => jenisMeta[row.jenis].label, {
    id: "pencocokan",
    header: "Pencocokan",
    meta: { width: "9.5rem" },
    cell: ({ row, getValue }) => (
      <ToneBadge tone={jenisMeta[row.original.jenis].tone} dot>
        {getValue()}
      </ToneBadge>
    ),
  }),
  helper.accessor((row) => row.pesan.waktu, {
    id: "waktu",
    header: "Waktu pesan",
    meta: { width: "7rem" },
    cell: ({ getValue }) => <WaktuDuaBaris nilai={getValue()} />,
  }),
])

const facets: DataTableFacet[] = [
  {
    columnId: "pencocokan",
    title: "Pencocokan",
    options: Object.values(jenisMeta).map((m) => ({ value: m.label, label: m.label })),
  },
]

const getRowId = (row: BarisPencocokan) => row.pesan.id

export default function PencocokanSection({
  pesan,
  tiket,
  kecocokan,
  sync,
  online,
  onBuka,
  index,
}: {
  pesan: readonly PesanPumble[]
  tiket: readonly TiketJira[]
  kecocokan: readonly Kecocokan[]
  sync: SemuaSync
  online: boolean
  onBuka: (pesan: PesanPumble) => void
  index: number
}) {
  const ringkas = ringkasPencocokan(kecocokan)
  const parsial = sumberPencocokan.flatMap((id) => {
    const cakupan = sync[id].cakupan
    return cakupan && !cakupanLengkap(cakupan)
      ? [{ id, catatan: catatanCakupan(cakupan)! }]
      : []
  })
  const baris = React.useMemo<BarisPencocokan[]>(() => {
    const perPesan = new Map(kecocokan.map((k) => [k.pesanId, k]))
    const hasil = pesan.map((p) => {
      const k = perPesan.get(p.id)
      const pertama = k?.tiketKeys[0]
      const t = pertama ? tiket.find((x) => x.key === pertama) : undefined
      const ekstra = (k?.tiketKeys.length ?? 0) - 1
      return {
        pesan: p,
        jenis: k?.jenis ?? "belum",
        channelNama: channelPumble.find((c) => c.id === p.channelId)?.nama ?? p.channelId,
        tiketKey: k?.tiketKeys.join(", ") ?? "",
        tiketJudul: t ? `${t.judul}${ekstra > 0 ? ` (+${ekstra} tiket)` : ""}` : "",
        petunjuk:
          k && k.kodeTakDitemukan.length > 0
            ? `${k.kodeTakDitemukan.join(", ")} tidak ada di data Jira`
            : "Tidak ada kode tiket di pesan",
      }
    })
    return hasil.sort(
      (a, b) =>
        urutanJenis[a.jenis] - urutanJenis[b.jenis] ||
        b.pesan.waktu.localeCompare(a.pesan.waktu),
    )
  }, [pesan, tiket, kecocokan])

  const bukaBaris = React.useCallback(
    (row: BarisPencocokan) => onBuka(row.pesan),
    [onBuka],
  )

  return (
    <section aria-label="Pencocokan pesan dan tiket" className="flex flex-col gap-grid">
      <SectionCard
        title="Pencocokan"
        description="Pesan standup dicocokkan ke tiket lewat kode tiket yang tertulis di teksnya (ATL, LNT, SNJ, BNT). Pesan tanpa kode tetap bisa dihubungkan manual; yang belum cocok tetap tampil sebagai belum cocok."
        divider
        index={index}
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <ToneBadge tone="success" dot>
              {ringkas.otomatis} cocok dari kode
            </ToneBadge>
            <ToneBadge tone="info" dot>
              {ringkas.manual} manual
            </ToneBadge>
            <ToneBadge tone="warning" dot>
              {ringkas.belum} belum cocok
            </ToneBadge>
          </div>
        }
      >
        <p className="text-small text-muted-foreground">
          Buka sebuah pesan untuk melihatnya berdampingan dengan tiketnya. Tautan
          manual tersimpan di aplikasi ini saja; Pumble dan Jira tidak diubah.
        </p>
        <div className="mt-3 flex flex-col gap-2">
          {sumberPencocokan.map((id) => (
            <StempelSumber key={id} id={id} sync={sync[id]} online={online} />
          ))}
          {parsial.map(({ id, catatan }) => (
            <DataState
              key={id}
              kind="parsial"
              variant="inline"
              title={`Data ${namaSumber[id]} parsial.`}
              description={`${catatan} Angka cocok dan belum cocok di atas bisa belum lengkap, karena data yang belum terambil tidak ikut dicocokkan.`}
            />
          ))}
        </div>
      </SectionCard>
      <DataTable
        columns={columns}
        data={baris}
        getRowId={getRowId}
        searchableColumns={["pesan", "tiket"]}
        searchPlaceholder="Cari pesan, pengirim, atau tiket…"
        facets={facets}
        onRowOpen={bukaBaris}
        pageSize={5}
        caption="Pencocokan pesan standup Pumble dengan tiket Jira"
      />
    </section>
  )
}
