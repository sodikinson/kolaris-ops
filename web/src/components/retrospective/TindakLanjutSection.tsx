import * as React from "react"
import {
  DataState,
  DetailItem,
  DetailList,
  SectionCard,
  SourceStamp,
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
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { TindakLanjutRetro, WeeklyReview } from "@/fixtures/retro"
import {
  buktiMeta,
  hariAcuan,
  statusTindakLanjut,
  statusTindakLanjutMeta,
  waktuPembaruanTindakLanjut,
  type StatusTindakLanjut,
} from "@/lib/retro"
import type { KunciTanggal } from "@/lib/tanggal"
import BuktiBadge, { BarisKedua } from "./BuktiBadge"
import { namaOrang, tanggalKunci } from "./bantu"

interface BarisTindakLanjut {
  item: TindakLanjutRetro
  pemilik: string
  status: StatusTindakLanjut
}

const helper = createDataTableColumnHelper<BarisTindakLanjut>()
const getRowId = (baris: BarisTindakLanjut) => baris.item.id

const facets: DataTableFacet[] = [
  {
    columnId: "status",
    title: "Status",
    options: Object.values(statusTindakLanjutMeta).map(({ label }) => ({
      value: label,
      label,
    })),
  },
]

export interface TindakLanjutSectionProps {
  review: WeeklyReview
  hariIni: KunciTanggal
  index?: number
}

export default function TindakLanjutSection({
  review,
  hariIni,
  index,
}: TindakLanjutSectionProps) {
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [terbuka, setTerbuka] = React.useState(false)
  const pembukaRef = React.useRef<HTMLElement | null>(null)

  const baris = React.useMemo<BarisTindakLanjut[]>(() => {
    const acuan = hariAcuan(review, hariIni)
    return review.tindakLanjut.map((item) => ({
      item,
      pemilik: namaOrang(item.pemilikId),
      status: statusTindakLanjut(item, acuan),
    }))
  }, [review, hariIni])

  const kolom = React.useMemo(
    () =>
      helper.columns([
        helper.accessor((baris) => `${baris.item.judul} ${baris.item.hasil ?? ""}`, {
          id: "judul",
          header: "Tindak lanjut",
          meta: { primary: true },
          cell: ({ row }) => (
            <span className="flex min-w-0 flex-col">
              <span className="truncate">{row.original.item.judul}</span>
              <BarisKedua bukti={row.original.item.bukti}>
                {row.original.item.hasil
                  ? `Hasil: ${row.original.item.hasil}`
                  : "Hasil percobaan belum ada"}
              </BarisKedua>
            </span>
          ),
        }),
        helper.accessor((baris) => baris.pemilik, {
          id: "pemilik",
          header: "Pemilik",
          meta: { width: "9rem" },
          cell: ({ getValue }) => getValue(),
        }),
        helper.accessor((baris) => baris.item.tenggat, {
          id: "tenggat",
          header: "Tenggat",
          meta: { width: "7rem" },
          cell: ({ getValue }) => (
            <span className="tabular-nums">{tanggalKunci(getValue())}</span>
          ),
        }),
        helper.accessor((baris) => statusTindakLanjutMeta[baris.status].label, {
          id: "status",
          header: "Status",
          meta: { width: "9.5rem" },
          cell: ({ row }) => {
            const meta = statusTindakLanjutMeta[row.original.status]
            return (
              <ToneBadge tone={meta.tone} dot>
                {meta.label}
              </ToneBadge>
            )
          },
        }),
        helper.accessor((baris) => buktiMeta[baris.item.bukti].label, {
          id: "bukti",
          header: "Bukti",
          meta: { width: "12.5rem", hideBelowXl: true },
          cell: ({ row }) => <BuktiBadge bukti={row.original.item.bukti} />,
        }),
      ]),
    [],
  )

  const terpilih = baris.find((item) => item.item.id === detailId) ?? null

  return (
    <SectionCard
      title="Tindak lanjut retro"
      description="Kesepakatan perbaikan dari retro sebelumnya: pemilik, tenggat, hasil percobaan, dan yang masih terbuka."
      divider
      footer={
        <SourceStamp
          source="MoM Retrospective dan konfirmasi Ari"
          updatedAt={waktuPembaruanTindakLanjut(review.tindakLanjut)}
          state={review.tindakLanjut.length > 0 ? undefined : "kosong"}
        />
      }
      index={index}
      contentClassName="p-0"
    >
      <DataTable
        columns={kolom}
        data={baris}
        getRowId={getRowId}
        facets={facets}
        searchableColumns={["judul"]}
        searchPlaceholder="Cari tindak lanjut atau hasil…"
        onRowOpen={(item) => {
          pembukaRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null
          setDetailId(item.item.id)
          setTerbuka(true)
        }}
        pageSize={10}
        initialSorting={[{ id: "tenggat", desc: false }]}
        caption="Daftar tindak lanjut retro dengan pemilik, tenggat, status, dan label bukti"
        className="rounded-none border-0 shadow-none"
        emptyState={
          <DataState
            kind="kosong"
            variant="inline"
            className="max-w-md text-left"
            title="Belum ada tindak lanjut."
            description="Tindak lanjut muncul setelah retro sebelumnya mencatat kesepakatan perbaikan."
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
                <DialogTitle>{terpilih.item.judul}</DialogTitle>
                <DialogDescription>
                  Disepakati di retro {tanggalKunci(terpilih.item.disepakatiPada)}
                </DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Status">
                  <ToneBadge tone={statusTindakLanjutMeta[terpilih.status].tone} dot>
                    {statusTindakLanjutMeta[terpilih.status].label}
                  </ToneBadge>
                </DetailItem>
                <DetailItem label="Pemilik">{terpilih.pemilik}</DetailItem>
                <DetailItem label="Tenggat">{tanggalKunci(terpilih.item.tenggat)}</DetailItem>
                <DetailItem label="Label bukti">
                  <BuktiBadge bukti={terpilih.item.bukti} />
                </DetailItem>
                <DetailItem label="Percobaan perbaikan" className="col-span-2">
                  {terpilih.item.percobaan}
                </DetailItem>
                <DetailItem label="Hasil percobaan" className="col-span-2">
                  {terpilih.item.hasil ?? (
                    <span className="text-muted-foreground">Belum ada hasil.</span>
                  )}
                </DetailItem>
              </DetailList>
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
