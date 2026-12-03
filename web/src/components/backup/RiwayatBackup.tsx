import * as React from "react"
import {
  DataState,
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
  formatUkuran,
  ringkasChecksum,
  statusMeta,
  waktuRun,
  type BackupRun,
  type StatusBackup,
} from "@/lib/backup"

const helper = createDataTableColumnHelper<BackupRun>()
const getRowId = (row: BackupRun) => row.id
const namaTujuan = (run: BackupRun) => run.tujuan || "Folder tujuan belum dipilih"

const columns = helper.columns([
  helper.accessor(waktuRun, {
    id: "waktu",
    header: "Waktu",
    meta: { width: "11.5rem" },
    cell: ({ getValue }) => (
      <span className="tabular-nums">{formatTanggalJam(getValue())}</span>
    ),
  }),
  helper.accessor((row) => `${namaTujuan(row)} ${row.alasan ?? ""}`, {
    id: "tujuan",
    header: "Tujuan dan keterangan",
    meta: { primary: true },
    cell: ({ row }) => (
      <span data-jalan-id={row.original.id} className="flex min-w-0 flex-col">
        <span className="truncate">
          {namaTujuan(row.original)}
          <span className="sr-only">, {formatTanggalJam(waktuRun(row.original))}</span>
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
  helper.accessor((row) => statusMeta[row.status].label, {
    id: "hasil",
    header: "Hasil",
    meta: { width: "8.5rem" },
    cell: ({ row }) => (
      <ToneBadge tone={statusMeta[row.original.status].tone} dot>
        {statusMeta[row.original.status].label}
      </ToneBadge>
    ),
  }),
  helper.accessor((row) => row.ukuranByte ?? 0, {
    id: "ukuran",
    header: "Ukuran",
    meta: { width: "5.5rem", align: "right" },
    cell: ({ row }) =>
      row.original.ukuranByte === null ? (
        <>
          <span aria-hidden="true">–</span>
          <span className="sr-only">Tidak tersedia</span>
        </>
      ) : (
        formatUkuran(row.original.ukuranByte)
      ),
  }),
  helper.accessor("skemaVersi", {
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
    options: (Object.keys(statusMeta) as StatusBackup[]).map((status) => ({
      value: statusMeta[status].label,
      label: statusMeta[status].label,
    })),
  },
]

const tindakLanjut: Record<Exclude<StatusBackup, "terverifikasi">, string> = {
  tertunda:
    "Tidak ada salinan baru. Sambungkan drive lalu jalankan Backup sekarang, atau pilih folder tujuan lain.",
  gagal:
    "Salinan di tujuan tidak dihitung sebagai backup. Jalankan Backup sekarang lagi; bila berulang, periksa drive dan kabelnya.",
}

export function RiwayatBackup({ runs }: { runs: BackupRun[] }) {
  const [terpilih, setTerpilih] = React.useState<BackupRun | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const judulRef = React.useRef<HTMLHeadingElement>(null)
  const percobaan = runs[0]

  const buka = React.useCallback((jalan: BackupRun) => {
    setTerpilih(jalan)
    setTerbuka(true)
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
        data={runs}
        getRowId={getRowId}
        searchableColumns={["tujuan"]}
        searchPlaceholder="Cari tujuan atau keterangan…"
        facets={facets}
        onRowOpen={buka}
        pageSize={10}
        initialSorting={[{ id: "waktu", desc: true }]}
        caption="Riwayat backup dengan waktu, tujuan, hasil, ukuran, versi skema, dan checksum"
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            title="Belum ada percobaan backup."
            description="Setiap percobaan tercatat di sini setelah Backup sekarang dijalankan."
          />
        }
      />

      <SourceStamp
        source="Riwayat backup"
        updatedAt={percobaan ? waktuRun(percobaan) : null}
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
                <DialogTitle>Backup {formatTanggalJam(waktuRun(terpilih))}</DialogTitle>
                <DialogDescription>{namaTujuan(terpilih)}</DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Hasil">
                  <ToneBadge tone={statusMeta[terpilih.status].tone} dot>
                    {statusMeta[terpilih.status].label}
                  </ToneBadge>
                </DetailItem>
                <DetailItem label="Versi skema">
                  <span className="tabular-nums">{terpilih.skemaVersi}</span>
                </DetailItem>
                <DetailItem label="Ukuran paket">
                  {terpilih.ukuranByte === null ? (
                    <span className="text-muted-foreground">Tidak tersedia</span>
                  ) : (
                    <span className="tabular-nums">{formatUkuran(terpilih.ukuranByte)}</span>
                  )}
                </DetailItem>
                <DetailItem label="ID percobaan">
                  <span className="font-mono text-small">{terpilih.id}</span>
                </DetailItem>
                <DetailItem label="Paket" className="col-span-2">
                  {terpilih.paket === null ? (
                    <span className="text-muted-foreground">
                      Tidak ada: hanya salinan terverifikasi yang meninggalkan paket.
                    </span>
                  ) : (
                    <span className="font-mono text-small break-all">{terpilih.paket}</span>
                  )}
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
              {terpilih.status === "terverifikasi" ? (
                <p className="rounded-lg bg-muted p-3 text-small text-muted-foreground">
                  Salinan di tujuan cocok dengan manifest dan dihitung sebagai backup
                  eksternal.
                </p>
              ) : (
                <div className="flex flex-col gap-1 rounded-lg bg-muted p-3 text-small">
                  <p className="text-caption text-muted-foreground">Keterangan</p>
                  <p className="text-foreground">{terpilih.alasan}</p>
                  <p className="text-muted-foreground">{tindakLanjut[terpilih.status]}</p>
                </div>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </section>
  )
}
