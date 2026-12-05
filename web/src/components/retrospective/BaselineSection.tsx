import * as React from "react"
import { ClipboardCheck } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  Notice,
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
import { projects } from "@/fixtures/projects"
import type { Baseline, Komitmen, PerubahanScope, WeeklyReview } from "@/fixtures/retro"
import { formatAngka, formatPersen, formatTanggalJam } from "@/lib/format"
import {
  pemenuhanKomitmen,
  selesaiDalamPekan,
  statusKomitmen,
  statusKomitmenMeta,
  tandaiSelesai,
  tenggatEfektif,
  waktuPembaruanBaseline,
  buktiMeta,
  type StatusKomitmen,
  type StatusPekan,
} from "@/lib/retro"
import { kunciWib, type KunciTanggal } from "@/lib/tanggal"
import BuktiBadge, { BarisKedua } from "./BuktiBadge"
import RekamBaselineDialog from "./RekamBaselineDialog"
import {
  namaOrang,
  tanggalKunci,
  tanggalSingkat,
  TEKS_MODE_CONTOH,
  TiketDaftar,
  waktuSingkat,
} from "./bantu"

interface BarisKomitmen {
  komitmen: Komitmen
  nama: string
  status: StatusKomitmen
  tenggat: KunciTanggal
}

const helper = createDataTableColumnHelper<BarisKomitmen>()
const getRowId = (baris: BarisKomitmen) => baris.komitmen.id
const namaProyek = Object.fromEntries(projects.map((p) => [p.id, p.nama]))

const facets: DataTableFacet[] = [
  {
    columnId: "status",
    title: "Status",
    options: Object.values(statusKomitmenMeta).map(({ label }) => ({
      value: label,
      label,
    })),
  },
]

const jenisLabel = {
  tambahan: "Tambahan",
  pembatalan: "Pembatalan",
  "jadwal-ulang": "Penjadwalan ulang",
} as const

export interface BaselineSectionProps {
  review: WeeklyReview
  baseline: Baseline | null
  perubahan: readonly PerubahanScope[]
  status: StatusPekan
  hariIni: KunciTanggal
  sekarang: Date
  bukaId: string | null
  onBukaTerpakai: () => void
  onRekam: (baseline: Baseline) => void
  onKonfirmasiSelesai: (komitmenId: string) => void
  index?: number
}

type Pesan = { tone: "success" | "info"; judul: string; isi: string }

export default function BaselineSection({
  review,
  baseline,
  perubahan,
  status,
  hariIni,
  sekarang,
  bukaId,
  onBukaTerpakai,
  onRekam,
  onKonfirmasiSelesai,
  index,
}: BaselineSectionProps) {
  const [detailId, setDetailId] = React.useState<string | null>(null)
  const [detailTerbuka, setDetailTerbuka] = React.useState(false)
  const [rekamTerbuka, setRekamTerbuka] = React.useState(false)
  const [pesan, setPesan] = React.useState<Pesan | null>(null)
  const pembukaRef = React.useRef<HTMLElement | null>(null)
  const kartuRef = React.useRef<HTMLDivElement>(null)
  const lewatJumat = !selesaiDalamPekan(review.selesai, sekarang.toISOString())
  const direkamSenin = baseline ? kunciWib(baseline.direkamPada) === review.mulai : false

  const baris = React.useMemo<BarisKomitmen[]>(
    () =>
      (baseline?.komitmen ?? []).map((komitmen) => ({
        komitmen,
        nama: namaOrang(komitmen.picId),
        status: statusKomitmen(komitmen, perubahan, hariIni),
        tenggat: tenggatEfektif(komitmen, perubahan),
      })),
    [baseline, perubahan, hariIni],
  )

  React.useEffect(() => {
    if (!bukaId) return
    if (baris.some((item) => item.komitmen.id === bukaId)) {
      pembukaRef.current = null
      setDetailId(bukaId)
      setDetailTerbuka(true)
    }
    onBukaTerpakai()
  }, [bukaId, baris, onBukaTerpakai])

  const kembalikanFokus = (event: Event) => {
    event.preventDefault()
    const pembuka = pembukaRef.current
    if (pembuka?.isConnected) pembuka.focus()
    else kartuRef.current?.focus()
  }

  const ingatPembuka = () => {
    pembukaRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
  }

  const kolom = React.useMemo(
    () =>
      helper.columns([
        helper.accessor(
          (item) => `${item.komitmen.hasil} ${item.komitmen.tiket.join(" ")}`,
          {
            id: "hasil",
            header: "Hasil yang dijanjikan",
            meta: { primary: true },
            cell: ({ row }) => (
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{row.original.komitmen.hasil}</span>
                <BarisKedua bukti={row.original.komitmen.bukti}>
                  <span className="font-mono">
                    {row.original.komitmen.tiket.join(", ") || "Tanpa tiket"}
                  </span>
                </BarisKedua>
              </span>
            ),
          },
        ),
        helper.accessor((item) => item.nama, {
          id: "pic",
          header: "PIC",
          meta: { width: "9rem" },
          cell: ({ getValue }) => getValue(),
        }),
        helper.accessor((item) => item.tenggat, {
          id: "tenggat",
          header: "Tenggat",
          meta: { width: "7rem" },
          cell: ({ row, getValue }) => (
            <span className="flex flex-col tabular-nums">
              {tanggalKunci(getValue())}
              {row.original.tenggat !== row.original.komitmen.tenggat ? (
                <span className="text-caption font-normal text-muted-foreground">
                  semula {tanggalSingkat(row.original.komitmen.tenggat)}
                </span>
              ) : null}
            </span>
          ),
        }),
        helper.accessor((item) => statusKomitmenMeta[item.status].label, {
          id: "status",
          header: "Status",
          meta: { width: "10.5rem" },
          cell: ({ row }) => {
            const meta = statusKomitmenMeta[row.original.status]
            const pada = row.original.komitmen.selesaiPada
            return (
              <span className="flex flex-col items-start gap-0.5">
                <ToneBadge tone={meta.tone} dot>
                  {meta.label}
                </ToneBadge>
                {pada ? (
                  <span className="text-caption font-normal text-muted-foreground tabular-nums">
                    {waktuSingkat(pada)}
                  </span>
                ) : null}
              </span>
            )
          },
        }),
        helper.accessor(
          (item) => (item.komitmen.bukti ? buktiMeta[item.komitmen.bukti].label : ""),
          {
            id: "bukti",
            header: "Bukti",
            meta: { width: "12.5rem", hideBelowXl: true },
            cell: ({ row }) =>
              row.original.komitmen.bukti ? (
                <BuktiBadge bukti={row.original.komitmen.bukti} />
              ) : (
                <span className="text-muted-foreground">–</span>
              ),
          },
        ),
      ]),
    [],
  )

  const terpilih = baris.find((item) => item.komitmen.id === detailId) ?? null
  const bisaKonfirmasi =
    terpilih !== null &&
    status !== "mendatang" &&
    terpilih.status !== "selesai" &&
    terpilih.status !== "dibatalkan"
  const terkait = terpilih
    ? perubahan.filter((item) => item.komitmenId === terpilih.komitmen.id)
    : []

  const konfirmasi = () => {
    if (!terpilih || !baseline) return
    const pada = sekarang.toISOString()
    const sesudah = pemenuhanKomitmen({
      selesai: review.selesai,
      baseline: tandaiSelesai(baseline, terpilih.komitmen.id, pada),
    })
    const masuk = selesaiDalamPekan(review.selesai, pada)
    const catatan = `${terpilih.komitmen.hasil} (${terpilih.nama}) dicatat selesai ${formatTanggalJam(pada)}.`
    const angka = sesudah.ada
      ? `${formatAngka(sesudah.pembilang)}/${formatAngka(sesudah.penyebut)} (${formatPersen(sesudah.persen, { fractionDigits: 1 })})`
      : ""
    onKonfirmasiSelesai(terpilih.komitmen.id)
    setDetailTerbuka(false)
    setPesan(
      masuk
        ? {
            tone: "success",
            judul: "Komitmen dikonfirmasi selesai",
            isi: `${catatan} Pemenuhan komitmen sekarang ${angka}. ${TEKS_MODE_CONTOH}`,
          }
        : {
            tone: "info",
            judul: "Konfirmasi dicatat setelah Jumat",
            isi: `${catatan} Konfirmasi setelah Jumat ${tanggalKunci(review.selesai)} tidak masuk pembilang, jadi pemenuhan komitmen tetap ${angka}. ${TEKS_MODE_CONTOH}`,
          },
    )
  }

  const rekam = (baru: Baseline) => {
    onRekam(baru)
    setRekamTerbuka(false)
    setPesan({
      tone: "success",
      judul: `Baseline ${tanggalKunci(review.mulai)} direkam`,
      isi: `${formatAngka(baru.komitmen.length)} komitmen awal tercatat ${formatTanggalJam(baru.direkamPada)}. Pemenuhan komitmen kini dihitung dari baseline ini. ${TEKS_MODE_CONTOH}`,
    })
  }

  return (
    <SectionCard
      ref={kartuRef}
      tabIndex={-1}
      id="baseline"
      title="Baseline Senin"
      description={
        baseline
          ? `Direkam ${formatTanggalJam(baseline.direkamPada)}${direkamSenin ? " di Briefing Senin" : ""}. Daftar ini tetap sebagai komitmen awal walau prioritas berubah.`
          : "Komitmen awal yang dikonfirmasi tiap PIC untuk minggu ini, biasanya di Briefing Senin."
      }
      divider
      footer={
        baseline ? (
          <SourceStamp
            source={
              direkamSenin
                ? "Briefing Senin, Jira, dan konfirmasi Ari"
                : "Jira dan konfirmasi Ari"
            }
            updatedAt={waktuPembaruanBaseline(baseline)}
          />
        ) : (
          <SourceStamp source="Briefing Senin" updatedAt={null} state="kosong" />
        )
      }
      index={index}
      className="focus-visible:outline-none!"
      contentClassName={baseline ? "p-0" : undefined}
    >
      {pesan ? (
        <div className={baseline ? "px-card pt-card" : "pb-4"}>
          <Notice
            tone={pesan.tone}
            title={pesan.judul}
            onDismiss={() => {
              setPesan(null)
              kartuRef.current?.focus()
            }}
          >
            {pesan.isi}
          </Notice>
        </div>
      ) : null}
      {baseline ? (
        <div className={pesan ? "pt-card" : undefined}>
          <DataTable
            columns={kolom}
            data={baris}
            getRowId={getRowId}
            searchableColumns={["hasil", "pic"]}
            facets={facets}
            onRowOpen={(item) => {
              ingatPembuka()
              setDetailId(item.komitmen.id)
              setDetailTerbuka(true)
            }}
            pageSize={10}
            initialSorting={[
              { id: "pic", desc: false },
              { id: "tenggat", desc: false },
            ]}
            searchPlaceholder="Cari hasil, PIC, atau kunci tiket…"
            caption="Daftar komitmen awal dengan PIC, tenggat, status beserta waktu konfirmasi selesai, dan label bukti"
            className="rounded-none border-0 shadow-none"
          />
        </div>
      ) : (
        <DataState
          kind="kosong"
          variant="inline"
          title="Baseline belum tersedia."
          description="Belum ada komitmen awal untuk minggu ini. Rekam setelah tiap PIC mengonfirmasi hasil yang dijanjikan, tenggat, dan tiket terkait."
          action={
            <Button
              type="button"
              onClick={() => {
                ingatPembuka()
                setRekamTerbuka(true)
              }}
            >
              <ClipboardCheck />
              Rekam baseline
            </Button>
          }
        />
      )}

      <RekamBaselineDialog
        review={review}
        open={rekamTerbuka}
        onOpenChange={setRekamTerbuka}
        sekarang={sekarang}
        onRekam={rekam}
        onCloseAutoFocus={kembalikanFokus}
      />

      <Dialog open={detailTerbuka} onOpenChange={setDetailTerbuka}>
        <DialogContent
          className="grid-cols-[minmax(0,1fr)] sm:max-w-xl"
          onCloseAutoFocus={kembalikanFokus}
        >
          {terpilih ? (
            <>
              <DialogHeader>
                <DialogTitle className="wrap-anywhere">{terpilih.komitmen.hasil}</DialogTitle>
                <DialogDescription>
                  Komitmen awal {tanggalKunci(review.mulai)} ·{" "}
                  {terpilih.komitmen.projectId
                    ? namaProyek[terpilih.komitmen.projectId]
                    : "Tanpa proyek"}
                </DialogDescription>
              </DialogHeader>
              <DetailList columns={2}>
                <DetailItem label="Status">
                  <ToneBadge tone={statusKomitmenMeta[terpilih.status].tone} dot>
                    {statusKomitmenMeta[terpilih.status].label}
                  </ToneBadge>
                </DetailItem>
                <DetailItem label="PIC">{terpilih.nama}</DetailItem>
                <DetailItem label="Tenggat">
                  {tanggalKunci(terpilih.tenggat)}
                  {terpilih.tenggat !== terpilih.komitmen.tenggat ? (
                    <span className="block text-small text-muted-foreground">
                      semula {tanggalKunci(terpilih.komitmen.tenggat)}
                    </span>
                  ) : null}
                </DetailItem>
                <DetailItem label="Tiket terkait">
                  {terpilih.komitmen.tiket.length > 0 ? (
                    <TiketDaftar tiket={terpilih.komitmen.tiket} tautan className="text-small" />
                  ) : (
                    <span className="text-muted-foreground">Tanpa tiket</span>
                  )}
                </DetailItem>
                <DetailItem label="Dikonfirmasi selesai">
                  {terpilih.komitmen.selesaiPada ? (
                    <>
                      {formatTanggalJam(terpilih.komitmen.selesaiPada)}
                      {selesaiDalamPekan(review.selesai, terpilih.komitmen.selesaiPada) ? null : (
                        <span className="block text-small text-muted-foreground">
                          Setelah Jumat, tidak masuk pembilang.
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="text-muted-foreground">Belum dikonfirmasi</span>
                  )}
                </DetailItem>
                <DetailItem label="Label bukti">
                  {terpilih.komitmen.bukti ? (
                    <BuktiBadge bukti={terpilih.komitmen.bukti} />
                  ) : (
                    <span className="text-muted-foreground">Belum ada bukti</span>
                  )}
                </DetailItem>
              </DetailList>
              {terkait.length > 0 ? (
                <div className="flex flex-col gap-2 rounded-lg bg-muted p-3 text-small">
                  <p className="text-caption text-muted-foreground">
                    Perubahan scope setelah baseline
                  </p>
                  {terkait.map((item) => (
                    <p key={item.id} className="text-foreground wrap-anywhere">
                      <span className="font-semibold">{jenisLabel[item.jenis]}.</span>{" "}
                      {item.alasan ?? "Alasan belum dikonfirmasi."}
                    </p>
                  ))}
                </div>
              ) : null}
              {bisaKonfirmasi ? (
                <p className="text-caption text-muted-foreground">
                  Konfirmasi dicatat sebagai catatan manual dengan waktu{" "}
                  {formatTanggalJam(sekarang)}.
                  {lewatJumat
                    ? " Karena sudah lewat Jumat, konfirmasi ini tidak masuk pembilang."
                    : ""}
                </p>
              ) : null}
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button" variant="outline">
                    Tutup
                  </Button>
                </DialogClose>
                {bisaKonfirmasi ? (
                  <Button type="button" onClick={konfirmasi}>
                    Konfirmasi selesai
                  </Button>
                ) : null}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}
