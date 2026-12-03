import { TrendArea } from "@/components/charts"
import { SectionCard, SourceStamp } from "@/components/data"
import { pekanKomitmen, pekanTerakhir, retroSelesaiPada } from "@/fixtures"
import { formatPersen } from "@/lib/format"
import { hrefRetro } from "@/lib/ringkasan"
import TautanKartu from "./TautanKartu"

const data = pekanKomitmen.map(({ label, persen }) => ({ label, persen }))

const formatPersenSatuDesimal = (value: number) =>
  formatPersen(value, { fractionDigits: 1 })

export default function KomitmenTrendCard({
  className,
  index,
  headingLevel,
}: {
  className?: string
  index?: number
  headingLevel?: 2 | 3
}) {
  return (
    <SectionCard
      title="Pemenuhan komitmen mingguan"
      description="Hasil awal yang dikonfirmasi selesai per Jumat dibagi komitmen awal Senin."
      action={
        <span className="flex items-center gap-2">
          <span className="text-small text-muted-foreground tabular-nums">
            Minggu {pekanTerakhir.label}: {pekanTerakhir.pembilang}/
            {pekanTerakhir.penyebut} ({formatPersen(pekanTerakhir.persen, { fractionDigits: 1 })})
          </span>
          <TautanKartu
            href={hrefRetro(pekanTerakhir.mulai)}
            label={`Buka Retrospective minggu ${pekanTerakhir.label}`}
          />
        </span>
      }
      footer={
        <SourceStamp
          source="Retrospective mingguan"
          updatedAt={retroSelesaiPada}
        />
      }
      className={className}
      index={index}
      headingLevel={headingLevel}
    >
      <TrendArea
        data={data}
        xKey="label"
        series={[{ key: "persen", label: "Pemenuhan komitmen" }]}
        valueFormatter={formatPersenSatuDesimal}
        ariaLabel="Pemenuhan komitmen mingguan dalam persen"
      />
    </SectionCard>
  )
}
