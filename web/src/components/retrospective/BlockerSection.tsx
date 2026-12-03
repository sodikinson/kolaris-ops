import * as React from "react"
import {
  DataState,
  DetailItem,
  DetailList,
  SectionCard,
  SourceStamp,
  StatusBadge,
} from "@/components/data"
import { DataTable, createDataTableColumnHelper } from "@/components/data-table"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { BlockerPekan, WeeklyReview } from "@/fixtures/retro"
import { formatTanggalJam } from "@/lib/format"
import {
  acuanWaktu,
  buktiMeta,
  formatDurasi,
  waktuTungguBlocker,
  type KelengkapanStandup,
  type WaktuTunggu,
} from "@/lib/retro"
import { actionStatusMeta } from "@/lib/status"
import BuktiBadge, { BarisKedua } from "./BuktiBadge"
import { namaOrang, TiketDaftar, waktuSingkat } from "./bantu"

interface BarisBlocker {
  blocker: BlockerPekan
  nama: string
  waktu: WaktuTunggu
}

const helper = createDataTableColumnHelper<BarisBlocker>()
const getRowId = (baris: BarisBlocker) => baris.blocker.id

const sumberRiwayatTeks = {
  jira: "Histori transisi dari Jira",
  dikonfirmasi: "Waktu blocker dikonfirmasi Ari",
} as const

function WaktuCell({ waktu }: { waktu: WaktuTunggu }) {
  if (waktu.jenis === "observasi") {
    return (
      <span className="flex flex-col">
        <span>{actionStatusMeta[waktu.status].label} · terobservasi</span>
        <span className="text-caption font-normal text-muted-foreground">
          pertama {waktuSingkat(waktu.terobservasiPada)}
        </span>
      </span>
    )
  }
  return (
    <span className="flex flex-col">
      <span className="tabular-nums">{formatDurasi(waktu.menit)}</span>
      <span className="text-caption font-normal text-muted-foreground">
        {waktu.berlangsung
          ? `sejak ${waktuSingkat(waktu.mulai)}`
          : `selesai ${waktuSingkat(waktu.selesai!)}`}
      </span>
    </span>
  )
}

export interface BlockerSectionProps {
  review: WeeklyReview
  sekarang: Date
  kelengkapan: KelengkapanStandup
  waktuSumber: string | null
  index?: number
}

export default function BlockerSection({
  review,
  sekarang,
  kelengkapan,
  waktuSumber,
  index,
}: BlockerSectionProps) {
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const pembukaRef = React.useRef<HTMLElement | null>(null)

  const baris = React.useMemo<BarisBlocker[]>(() => {
    const sampai = acuanWaktu(review.selesai, sekarang)
    return review.blocker.map((blocker) => ({
      blocker,
      nama: namaOrang(blocker.picId),
      waktu: waktuTungguBlocker(blocker, sampai),
    }))
  }, [review, sekarang])

  const kolom = React.useMemo(
    () =>
      helper.columns([
        helper.accessor((item) => `${item.blocker.judul} ${item.blocker.tiket}`, {
          id: "blocker",
          header: "Blocker",
          meta: { primary: true },
          cell: ({ row }) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{row.original.blocker.judul}</span>
              <BarisKedua bukti={row.original.blocker.bukti}>
                <span className="font-mono">{row.original.blocker.tiket}</span> ·
                giliran {namaOrang(row.original.blocker.pihakBerikutnyaId)}
              </BarisKedua>
            </span>
          ),
        }),
        helper.accessor((item) => item.nama, {
          id: "pic",
          header: "PIC",
          meta: { width: "9rem" },
          cell: ({ getValue }) => getValue(),
        }),
        helper.accessor((item) => actionStatusMeta[item.blocker.statusSaatIni].label, {
          id: "status",
          header: "Status kini",
          meta: { width: "8.5rem" },
          cell: ({ row }) => <StatusBadge status={row.original.blocker.statusSaatIni} />,
        }),
        helper.accessor((item) => (item.waktu.jenis === "riwayat" ? item.waktu.menit : -1), {
          id: "waktu",
          header: "Waktu tunggu",
          meta: { width: "11rem" },
          cell: ({ row }) => <WaktuCell waktu={row.original.waktu} />,
        }),
        helper.accessor((item) => buktiMeta[item.blocker.bukti].label, {
          id: "bukti",
          header: "Bukti",
          meta: { width: "12.5rem", hideBelowXl: true },
          cell: ({ row }) => <BuktiBadge bukti={row.original.blocker.bukti} />,
        }),
      ]),
    [],
  )

  const terpilih = baris.find((item) => item.blocker.id === detailId) ?? null

  return (
    <SectionCard
      title="Blocker dan waktu tunggu"
      description="Waktu kalender, termasuk akhir pekan. Dihitung dari histori transisi atau waktu blocker yang dikonfirmasi; bila hanya ada status saat ini, yang tampil status dan waktu observasi pertama."
      divider
      footer={
        <SourceStamp
          source="Jira, Pumble, dan konfirmasi Ari"
          updatedAt={waktuSumber}
          state={kelengkapan.state ?? undefined}
        />
      }
      index={index}
      contentClassName="p-0"
    >
      <DataTable
        columns={kolom}
        data={baris}
        getRowId={getRowId}
        onRowOpen={(item) => {
          pembukaRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null
          setDetailId(item.blocker.id)
          setTerbuka(true)
        }}
        pageSize={10}
        initialSorting={[{ id: "waktu", desc: true }]}
        caption="Daftar blocker minggu ini dengan PIC, status, waktu tunggu, dan label bukti"
        className="rounded-none border-0 shadow-none"
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            title="Belum ada blocker tercatat."
            description="Blocker muncul dari status Jira dan standup selama minggu berjalan."
          />
        }
      />

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent
          className="sm:max-w-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            pembukaRef.current?.focus()
          }}
        >
          {terpilih ? (
            <>
              <DialogHeader>
                <DialogTitle>{terpilih.blocker.judul}</DialogTitle>
                <DialogDescription>
                  <TiketDaftar tiket={[terpilih.blocker.tiket]} tautan className="text-small" />
                  {terpilih.blocker.catatan ? ` · ${terpilih.blocker.catatan}` : null}
                </DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Status kini">
                  <StatusBadge status={terpilih.blocker.statusSaatIni} />
                </DetailItem>
                <DetailItem label="PIC">{terpilih.nama}</DetailItem>
                <DetailItem label="Tindakan berikutnya">
                  {namaOrang(terpilih.blocker.pihakBerikutnyaId)}
                </DetailItem>
                <DetailItem label="Label bukti">
                  <BuktiBadge bukti={terpilih.blocker.bukti} />
                </DetailItem>
                <DetailItem label="Waktu tunggu" className="col-span-2">
                  {terpilih.waktu.jenis === "riwayat" ? (
                    <>
                      {formatDurasi(terpilih.waktu.menit)}
                      <span className="block text-small text-muted-foreground">
                        {sumberRiwayatTeks[terpilih.waktu.sumber]}
                        {terpilih.waktu.berlangsung ? ", masih berlangsung" : ""}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-muted-foreground">
                        Histori transisi belum tersedia, jadi lama tunggu tidak
                        dihitung.
                      </span>
                      <span className="block text-small">
                        {actionStatusMeta[terpilih.waktu.status].label}, pertama
                        terobservasi {formatTanggalJam(terpilih.waktu.terobservasiPada)}
                      </span>
                    </>
                  )}
                </DetailItem>
              </DetailList>
              {terpilih.blocker.riwayat ? (
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-caption text-muted-foreground">
                    Transisi status
                  </p>
                  <ol className="mt-2 flex flex-col gap-1.5">
                    {terpilih.blocker.riwayat.transisi.map((transisi) => (
                      <li
                        key={transisi.pada}
                        className="flex items-center justify-between gap-3 text-small"
                      >
                        <StatusBadge status={transisi.status} />
                        <time dateTime={transisi.pada} className="tabular-nums text-foreground">
                          {formatTanggalJam(transisi.pada)}
                        </time>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Tutup
                  </Button>
                </DialogClose>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}
