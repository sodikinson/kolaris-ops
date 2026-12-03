import { CompareBars } from "@/components/charts"
import { SectionCard, SourceStamp } from "@/components/data"
import { pekanKomitmen, pekanTerakhir, retroSelesaiPada } from "@/fixtures"
import { hrefTampilan } from "@/lib/ringkasan"
import TautanKartu from "./TautanKartu"

const data = pekanKomitmen.map(({ label, actionSelesai }) => ({
  label,
  selesai: actionSelesai,
}))

export default function ActionSelesaiCard({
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
      title="Action selesai per minggu"
      description="Delapan minggu terakhir (data contoh, belum dihitung dari workspace)."
      action={
        <TautanKartu
          href={hrefTampilan("selesai")}
          label="Buka action selesai di Action Tracker"
        />
      }
      footer={
        <SourceStamp source="Retrospective mingguan" updatedAt={retroSelesaiPada} />
      }
      className={className}
      index={index}
      headingLevel={headingLevel}
    >
      <CompareBars
        data={data}
        xKey="label"
        series={[{ key: "selesai", label: "Action selesai" }]}
        highlightKey={pekanTerakhir.label}
        ariaLabel="Jumlah action selesai per minggu"
      />
    </SectionCard>
  )
}
