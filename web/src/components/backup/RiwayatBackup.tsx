import * as React from "react"
import {
  DetailItem,
  DetailList,
  SectionHeading,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import {
  DataTable,
  createDataTableColumnHelper,
  type DataTableFacet,
} from "@/components/data-table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatTanggalJam } from "@/lib/format"
import {
  formatUkuranMb,
  percobaanTerakhir,
  riwayatTerbaruDulu,
  type HasilBackup,
  type JalanBackup,
} from "@/lib/backup"
import { hasilMeta, ringkasChecksum } from "./meta"

const helper = createDataTableColumnHelper<JalanBackup>()
const getRowId = (row: JalanBackup) => row.id

const columns = helper.columns([
  helper.accessor("waktu", {
    id: "waktu",
    header: "Waktu",
    meta: { width: "11.5rem" },
    cell: ({ getValue }) => (
      <span className="tabular-nums">{formatTanggalJam(getValue())}</span>
    ),
  }),
  helper.accessor((row) => `${row.tujuan} ${row.alasan ?? ""}`, {
    id: "tujuan",
    header: "Tujuan dan keterangan",
    meta: { primary: true },
    cell: ({ row }) => (
      <span data-jalan-id={row.original.id} className="flex min-w-0 flex-col">
        <span className="truncate">
          {row.original.tujuan}
          <span className="sr-only">, {formatTanggalJam(row.original.waktu)}</span>
        </span>
        {row.original.checksum ? (
          <span
            title={row.original.checksum}
            className="truncate font-mono text-caption font-normal text-muted-foreground xl:hidden"
          >
            {ringkasChecksum(row.original.checksum)}
          </span>
        ) : null}
        {row.original.alasan ? (
          <span
            title={row.original.alasan}
            className="truncate text-caption font-normal text-muted-foreground"
          >
            {row.original.alasan}
          </span>
        ) : null}
      </span>
    ),
  }),
  helper.accessor((row) => hasilMeta[row.hasil].label, {
    id: "hasil",
    header: "Hasil",
    meta: { width: "8.5rem" },
    cell: ({ row }) => (
      <ToneBadge tone={hasilMeta[row.original.hasil].tone} dot>
        {hasilMeta[row.original.hasil].label}
      </ToneBadge>
    ),
  }),
  helper.accessor((row) => row.ukuranMb ?? 0, {
    id: "ukuran",
    header: "Ukuran",
    meta: { width: "5.5rem", align: "right" },
    cell: ({ row }) =>
      row.original.ukuranMb === null ? (
        <>
          <span aria-hidden="true">–</span>
          <span className="sr-only">Tidak tersedia</span>
        </>
      ) : (
        formatUkuranMb(row.original.ukuranMb)
      ),
  }),
  helper.accessor("versiSkema", {
    id: "skema",
    header: "Skema",
    meta: { width: "5rem", align: "right" },
    cell: ({ getValue }) => getValue(),
  }),
  helper.accessor((row) => row.checksum ?? "", {
    id: "checksum",
    header: "Checksum",
    meta: { width: "12rem", hideBelowXl: true },
    cell: ({ row }) =>
      row.original.checksum === null ? (
        <>
          <span aria-hidden="true">–</span>
          <span className="sr-only">Tidak tersedia</span>
        </>
      ) : (
        <span
          title={row.original.checksum}
          className="font-mono text-caption text-muted-foreground"
        >
          {ringkasChecksum(row.original.checksum)}
        </span>
      ),
  }),
])

const facets: DataTableFacet[] = [
  {
    columnId: "hasil",
    title: "Hasil",
    options: (Object.keys(hasilMeta) as HasilBackup[]).map((hasil) => ({
      value: hasilMeta[hasil].label,
      label: hasilMeta[hasil].label,
    })),
  },
]

const tindakLanjut: Record<Exclude<HasilBackup, "terverifikasi">, string> = {
  tertunda:
    "Tidak ada salinan baru. Sambungkan drive lalu jalankan Backup sekarang, atau pilih tujuan lain di Pengaturan backup.",
  gagal:
    "Salinan di tujuan tidak dihitung sebagai backup. Jalankan Backup sekarang lagi; bila berulang, periksa drive dan kabelnya.",
}

export function RiwayatBackup({ riwayat }: { riwayat: readonly JalanBackup[] }) {
  const [terpilih, setTerpilih] = React.useState<JalanBackup | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const judulRef = React.useRef<HTMLHeadingElement>(null)
  const percobaan = percobaanTerakhir(riwayat)
  const data = React.useMemo(() => riwayatTerbaruDulu(riwayat), [riwayat])

  const buka = React.useCallback((jalan: JalanBackup) => {
    setTerpilih(jalan)
    setTerbuka(true)
  }, [])

  React.useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id")
    const jalan = id ? riwayat.find((item) => item.id === id) : undefined
    if (jalan) {
      setTerpilih(jalan)
      setTerbuka(true)
    }
  }, [])

  return (
    <section aria-labelledby="judul-riwayat" className="flex flex-col gap-3">
      <SectionHeading
        id="judul-riwayat"
        title="Riwayat backup"
        description="Setiap percobaan tercatat dengan hasilnya. Klik satu baris untuk melihat rincian."
        headingRef={judulRef}
        focusable
      />

      <DataTable
        columns={columns}
        data={data}
        getRowId={getRowId}
        searchableColumns={["tujuan"]}
        searchPlaceholder="Cari tujuan atau keterangan…"
        facets={facets}
        onRowOpen={buka}
        pageSize={10}
        initialSorting={[{ id: "waktu", desc: true }]}
        caption="Riwayat backup dengan waktu, tujuan, hasil, ukuran, versi skema, dan checksum"
      />

      <SourceStamp
        source="Riwayat backup"
        updatedAt={percobaan?.waktu ?? null}
        state={percobaan ? undefined : "kosong"}
      />

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent
          className="sm:max-w-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            const tujuanFokus =
              document.querySelector(`[data-jalan-id="${terpilih?.id}"]`)?.closest("button") ??
              judulRef.current
            tujuanFokus?.focus()
          }}
        >
          {terpilih ? (
            <>
              <DialogHeader>
                <DialogTitle>Backup {formatTanggalJam(terpilih.waktu)}</DialogTitle>
                <DialogDescription>{terpilih.tujuan}</DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Hasil">
                  <ToneBadge tone={hasilMeta[terpilih.hasil].tone} dot>
                    {hasilMeta[terpilih.hasil].label}
                  </ToneBadge>
                </DetailItem>
                <DetailItem label="Versi skema">
                  <span className="tabular-nums">{terpilih.versiSkema}</span>
                </DetailItem>
                <DetailItem label="Ukuran paket">
                  {terpilih.ukuranMb === null ? (
                    <span className="text-muted-foreground">Tidak tersedia</span>
                  ) : (
                    <span className="tabular-nums">{formatUkuranMb(terpilih.ukuranMb)}</span>
                  )}
                </DetailItem>
                <DetailItem label="ID percobaan">
                  <span className="font-mono text-small">{terpilih.id}</span>
                </DetailItem>
                <DetailItem label="Checksum" className="col-span-2">
                  {terpilih.checksum === null ? (
                    <span className="text-muted-foreground">
                      Tidak dicatat: hanya salinan terverifikasi yang punya checksum.
                    </span>
                  ) : (
                    <span className="font-mono text-small break-all">{terpilih.checksum}</span>
                  )}
                </DetailItem>
              </DetailList>
              {terpilih.hasil === "terverifikasi" ? (
                <p className="rounded-lg bg-muted p-3 text-small text-muted-foreground">
                  Salinan di tujuan cocok dengan manifest dan dihitung sebagai backup
                  eksternal.
                </p>
              ) : (
                <div className="flex flex-col gap-1 rounded-lg bg-muted p-3 text-small">
                  <p className="text-caption text-muted-foreground">Keterangan</p>
                  <p className="text-foreground">{terpilih.alasan}</p>
                  <p className="text-muted-foreground">{tindakLanjut[terpilih.hasil]}</p>
                </div>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}
