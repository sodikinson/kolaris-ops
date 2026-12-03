import { ClipboardList } from "lucide-react"
import { ProgressRow, SectionCard, SourceStamp, ToneBadge } from "@/components/data"
import { Progress } from "@/components/ui/progress"
import { projects } from "@/fixtures/projects"
import type { Baseline, PerubahanScope, WeeklyReview } from "@/fixtures/retro"
import { formatAngka, formatPersen } from "@/lib/format"
import {
  kelompokPerubahan,
  pemenuhanKomitmen,
  pemenuhanPerProyek,
  waktuPembaruanBaseline,
  type StatusPekan,
} from "@/lib/retro"
import { tanggalKunci } from "./bantu"

export interface PemenuhanCardProps {
  review: WeeklyReview
  baseline: Baseline | null
  perubahan: readonly PerubahanScope[]
  status: StatusPekan
  index?: number
}

const namaProyek = Object.fromEntries(projects.map((p) => [p.id, p.singkat]))

export default function PemenuhanCard({
  review,
  baseline,
  perubahan,
  status,
  index,
}: PemenuhanCardProps) {
  const hasil = pemenuhanKomitmen({ selesai: review.selesai, baseline })
  const sumber = "Baseline Senin dan konfirmasi Ari"

  if (!hasil.ada || !baseline) {
    return (
      <SectionCard
        title="Pemenuhan komitmen"
        description="Hasil awal yang dikonfirmasi selesai per Jumat dibagi jumlah komitmen awal Senin."
        divider
        footer={<SourceStamp source={sumber} updatedAt={null} state="kosong" />}
        index={index}
      >
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
            <ClipboardList aria-hidden="true" className="size-5" />
          </span>
          <div className="flex flex-col gap-1">
            <p className="text-kpi text-foreground">Baseline belum tersedia</p>
            <p className="text-small text-muted-foreground">
              Persentase tidak dihitung tanpa komitmen awal. Rekam baseline
              Senin di bagian Baseline Senin di bawah; setelah itu pembilang
              dan penyebut muncul di sini.
            </p>
          </div>
        </div>
      </SectionCard>
    )
  }

  const { pembilang, penyebut, persen } = hasil
  const rincian = pemenuhanPerProyek(
    { selesai: review.selesai, baseline },
    projects,
  )
  const kelompok = kelompokPerubahan(perubahan)
  const statusTeks =
    status === "selesai"
      ? `Final per Jumat ${tanggalKunci(review.selesai)}`
      : status === "berjalan"
        ? `Sementara, final per Jumat ${tanggalKunci(review.selesai)}`
        : "Minggu belum dimulai"

  return (
    <SectionCard
      title="Pemenuhan komitmen"
      description="Hasil awal yang dikonfirmasi selesai per Jumat dibagi jumlah komitmen awal Senin."
      divider
      footer={
        <SourceStamp source={sumber} updatedAt={waktuPembaruanBaseline(baseline)} />
      }
      index={index}
    >
      <div className="grid grid-cols-1 gap-x-10 gap-y-5 xl:grid-cols-[minmax(0,17rem)_minmax(0,1fr)]">
        <div className="flex flex-col gap-3">
          <div>
            <p className="flex items-baseline gap-2 tabular-nums">
              <span className="text-kpi text-foreground">
                {formatAngka(pembilang)}/{formatAngka(penyebut)}
              </span>
              <span className="text-card-title text-muted-foreground">
                ({formatPersen(persen, { fractionDigits: 1 })})
              </span>
            </p>
            <p className="text-small text-muted-foreground">
              komitmen awal dikonfirmasi selesai
            </p>
          </div>
          <Progress
            value={persen}
            aria-label="Pemenuhan komitmen"
            aria-valuetext={`${formatAngka(pembilang)} dari ${formatAngka(penyebut)} (${formatPersen(persen, { fractionDigits: 1 })})`}
            className="h-2.5 bg-border [&_[data-slot=progress-indicator]]:rounded-full [&_[data-slot=progress-indicator]]:bg-brand"
          />
          <div>
            <ToneBadge tone={status === "selesai" ? "success" : "info"} dot>
              {statusTeks}
            </ToneBadge>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <p className="text-caption text-muted-foreground">Per proyek</p>
          {rincian.map((item) => (
            <ProgressRow
              key={item.projectId ?? "tanpa-proyek"}
              label={item.projectId ? namaProyek[item.projectId]! : "Tanpa proyek"}
              pembilang={item.pembilang}
              penyebut={item.penyebut}
              unavailableText="Tidak ada komitmen awal untuk proyek ini"
            />
          ))}
        </div>
      </div>
      <p className="mt-5 rounded-lg bg-muted px-4 py-3 text-small text-muted-foreground">
        Penyebut tetap {formatAngka(penyebut)} komitmen awal.{" "}
        {formatAngka(kelompok.tambahan.length)} tambahan,{" "}
        {formatAngka(kelompok.pembatalan.length)} pembatalan, dan{" "}
        {formatAngka(kelompok["jadwal-ulang"].length)} penjadwalan ulang
        setelah baseline dicatat terpisah di Perubahan scope. Hasil yang
        dikonfirmasi setelah Jumat tidak masuk pembilang.
      </p>
    </SectionCard>
  )
}
