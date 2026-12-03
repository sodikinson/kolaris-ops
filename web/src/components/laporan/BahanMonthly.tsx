import * as React from "react"
import { ArrowUpRight, FileText } from "lucide-react"
import { Field, SectionCard, SourceStamp, ToneBadge } from "@/components/data"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatAngka, formatPersen, formatTanggal, formatTanggalJam } from "@/lib/format"
import {
  bulanBahanDefault,
  daftarBulan,
  jumlahPermintaanKeputusan,
  keputusanTertunda,
  labelBulan,
  laporanDiBulan,
  periodeLaporan,
  revisiTerbaru,
  totalProgres,
  type DataLive,
  type Laporan,
} from "@/lib/laporan"
import { labelRentang } from "@/lib/tanggal"

function BarisLaporan({
  laporan,
  dipilih,
  onPilih,
  onBuka,
}: {
  laporan: Laporan
  dipilih: boolean
  onPilih: (dipilih: boolean) => void
  onBuka: (id: string) => void
}) {
  const uid = React.useId()
  const [terpasang, setTerpasang] = React.useState(false)
  // Radix Checkbox SSR-renders a hidden input whose inline style intermittently trips hydration; mount it client-side.
  React.useEffect(() => setTerpasang(true), [])
  const snapshot = revisiTerbaru(laporan)
  const periode = periodeLaporan(laporan)
  const judul = `Pekan ${labelRentang(periode.mulai, periode.selesai)}`

  let rincian: React.ReactNode
  if (snapshot) {
    const total = totalProgres(snapshot.progres)
    rincian = (
      <>
        <span className="font-mono">{snapshot.id}</span>
        <span>Revisi {snapshot.revisi}</span>
        <span>
          {total.persen === null
            ? "Baseline belum tersedia"
            : `${formatAngka(total.pembilang)} dari ${formatAngka(total.penyebut)} komitmen terpenuhi (${formatPersen(total.persen * 100, { fractionDigits: 1 })})`}
        </span>
        <span>{snapshot.publikasi.keputusan.length} keputusan diminta</span>
        <span>
          Difinalkan <span className="tabular-nums">{formatTanggalJam(snapshot.difinalkanPada)}</span>
        </span>
      </>
    )
  } else {
    rincian = (
      <>
        <span className="font-mono">{laporan.id}</span>
        <span>Belum final: finalisasi dulu agar bisa dipilih.</span>
      </>
    )
  }

  return (
    <li className="flex items-start gap-3 px-card py-3">
      {snapshot && terpasang ? (
        <Checkbox
          id={`${uid}-pilih`}
          checked={dipilih}
          onCheckedChange={(nilai) => onPilih(nilai === true)}
          className="mt-0.5"
        />
      ) : (
        <span aria-hidden="true" className="size-4 shrink-0" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          {snapshot ? (
            <Label
              htmlFor={`${uid}-pilih`}
              className="text-body font-medium leading-5"
            >
              {judul}
            </Label>
          ) : (
            <span className="text-body font-medium text-foreground">{judul}</span>
          )}
          <ToneBadge tone={snapshot ? "success" : "info"} dot>
            {snapshot ? "Final" : "Draf"}
          </ToneBadge>
        </div>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-small text-muted-foreground">
          {rincian}
        </p>
      </div>
      <a
        href={`/laporan?id=${laporan.id}`}
        onClick={(event) => {
          event.preventDefault()
          onBuka(laporan.id)
        }}
        className="shrink-0 rounded-sm text-small font-medium text-primary underline-offset-4 hover:underline"
      >
        Buka<span className="sr-only"> laporan {laporan.id}</span>
      </a>
    </li>
  )
}

export default function BahanMonthly({
  laporan,
  live,
  hariIni,
  mom,
  onBuka,
}: {
  laporan: readonly Laporan[]
  live: DataLive
  hariIni: string
  mom: { id: string; judul: string }
  onBuka: (id: string) => void
}) {
  const [bulan, setBulan] = React.useState(() => bulanBahanDefault(laporan, hariIni))
  const [dipilih, setDipilih] = React.useState<readonly string[]>([])
  const opsiBulan = daftarBulan(laporan, hariIni)
  const laporanBulan = laporanDiBulan(laporan, bulan)
  const final = laporanBulan.filter((l) => revisiTerbaru(l) !== null)
  const jumlahDipilih = final.filter((l) => dipilih.includes(l.id)).length
  const tertunda = keputusanTertunda(live)
  const actionTracker = live.sumber.find((s) => s.id === "action-tracker")

  return (
    <SectionCard
      title="Bahan Monthly Holding"
      description="Pilih laporan mingguan final pada bulan terpilih, tinjau keputusan yang masih tertunda, dan buka MoM bulan lalu."
      divider
      action={
        <Field label="Bulan" className="w-44">
          {(control) => (
            <Select value={bulan} onValueChange={setBulan}>
              <SelectTrigger {...control} size="sm" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opsiBulan.map((b) => (
                  <SelectItem key={b} value={b}>
                    {labelBulan(b)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      }
      footer={
        <a
          href={`/dokumen?id=${mom.id}`}
          className="group flex min-w-0 items-center gap-3 rounded-sm text-small"
        >
          <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0">
            <span className="font-medium text-primary underline-offset-4 group-hover:underline">
              {mom.judul}
            </span>
            <span className="text-muted-foreground"> · MoM bulan lalu, buka di Dokumen</span>
          </span>
          <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-primary" />
        </a>
      }
    >
      <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
        <SectionCard
          headingLevel={3}
          title={`Laporan mingguan ${labelBulan(bulan)}`}
          description="Hanya laporan final yang bisa dipilih."
          divider
          contentClassName="px-0 pt-0 pb-0"
          footer={
            <p role="status" className="text-small text-muted-foreground">
              {jumlahDipilih === 0
                ? "Belum ada laporan dipilih."
                : `${jumlahDipilih} laporan dipilih untuk Monthly Holding.`}
              {" "}Pilihan berlaku selama halaman terbuka.
            </p>
          }
        >
          {laporanBulan.length === 0 ? (
            <p className="px-card py-4 text-small text-muted-foreground">
              Belum ada laporan mingguan pada {labelBulan(bulan)}.
            </p>
          ) : (
            <ul className="divide-y">
              {laporanBulan.map((l) => (
                <BarisLaporan
                  key={l.id}
                  laporan={l}
                  dipilih={dipilih.includes(l.id)}
                  onPilih={(nilai) =>
                    setDipilih((sekarang) =>
                      nilai
                        ? [...sekarang.filter((x) => x !== l.id), l.id]
                        : sekarang.filter((x) => x !== l.id),
                    )
                  }
                  onBuka={onBuka}
                />
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          headingLevel={3}
          title="Keputusan tertunda"
          description="Action aktif yang masih menunggu keputusan, dari Action Tracker."
          divider
          contentClassName="px-0 pt-0 pb-0"
          footer={
            actionTracker ? (
              <SourceStamp
                source={actionTracker.nama}
                updatedAt={actionTracker.disinkronPada}
                state={actionTracker.state ?? undefined}
              />
            ) : null
          }
        >
          {tertunda.length === 0 ? (
            <p className="px-card py-4 text-small text-muted-foreground">
              Tidak ada keputusan yang tertunda.
            </p>
          ) : (
            <ul className="divide-y">
              {tertunda.map((k) => {
                const diminta = jumlahPermintaanKeputusan(laporan, k.id)
                return (
                  <li key={k.id} className="flex flex-col gap-1 px-card py-3">
                    <p className="text-small text-foreground">
                      <a
                        href={`/actions?id=${k.id}`}
                        className="rounded-sm font-mono text-caption text-primary underline-offset-4 hover:underline"
                      >
                        {k.key}
                      </a>{" "}
                      <span className="font-medium">{k.pertanyaan}</span>
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
                      <span>PIC {k.pic}</span>
                      <span>Diputuskan oleh {k.pemutus}</span>
                      <span>Tenggat {formatTanggal(k.tenggat)}</span>
                      {diminta > 0 ? (
                        <ToneBadge tone="warning" className="py-0">
                          Sudah diminta di {diminta} laporan final
                        </ToneBadge>
                      ) : null}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </SectionCard>
      </div>
    </SectionCard>
  )
}
