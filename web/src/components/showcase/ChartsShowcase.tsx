import { CompareBars, TrendArea } from "@/components/charts"
import { SectionCard, SourceStamp } from "@/components/data"
import { pekanKomitmen } from "@/fixtures"

const data = pekanKomitmen.map(({ label, actionSelesai, actionDibuka }) => ({
  label,
  selesai: actionSelesai,
  dibuka: actionDibuka,
}))

const series = [
  { key: "selesai", label: "Action selesai", color: "chart-1" },
  { key: "dibuka", label: "Action dibuka", color: "chart-2" },
] as const

function Legend() {
  return (
    <ul className="flex items-center gap-4 text-small text-muted-foreground">
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-xs bg-chart-1" />
        Action selesai
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="size-2.5 rounded-xs bg-chart-2" />
        Action dibuka
      </li>
    </ul>
  )
}

export default function ChartsShowcase() {
  const footer = (
    <SourceStamp source="Action Tracker" updatedAt="2026-11-27T10:00:00Z" />
  )

  return (
    <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
      <SectionCard
        headingLevel={3}
        title="TrendArea, dua seri"
        description="Warna seri mengikuti urutan chart-1, chart-2."
        footer={footer}
        index={0}
      >
        <div className="flex flex-col gap-3">
          <Legend />
          <TrendArea
            data={data}
            xKey="label"
            series={series}
            height={240}
            ariaLabel="Action selesai dan dibuka per minggu, dua seri"
          />
        </div>
      </SectionCard>
      <SectionCard
        headingLevel={3}
        title="CompareBars, dua seri"
        description="Batang berpasangan dengan pita sorot pada minggu terakhir."
        footer={footer}
        index={1}
      >
        <div className="flex flex-col gap-3">
          <Legend />
          <CompareBars
            data={data}
            xKey="label"
            series={series}
            highlightKey="23 Nov"
            height={240}
            ariaLabel="Action selesai dan dibuka per minggu, batang berpasangan"
          />
        </div>
      </SectionCard>
    </div>
  )
}
