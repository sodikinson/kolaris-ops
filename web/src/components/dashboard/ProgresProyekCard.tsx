import { ProgressRow, SectionCard, SourceStamp } from "@/components/data"
import { komitmenProyek, projects, retroPekanIniPada } from "@/fixtures"
import { teksProgresKosong } from "@/lib/retro"
import TautanKartu from "./TautanKartu"

const nama = Object.fromEntries(projects.map((p) => [p.id, p.singkat]))
const teksKosong = teksProgresKosong(
  komitmenProyek.reduce((jumlah, item) => jumlah + item.penyebut, 0),
)

export default function ProgresProyekCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  return (
    <SectionCard
      title="Progres per proyek"
      description="Komitmen awal Senin yang sudah dikonfirmasi selesai."
      divider
      action={<TautanKartu href="/retrospective" label="Buka Retrospective" />}
      footer={
        <SourceStamp source="Retrospective" updatedAt={retroPekanIniPada} />
      }
      className={className}
      index={index}
      contentClassName="pt-3"
    >
      <div className="flex flex-col gap-4">
        {komitmenProyek.map(({ projectId, pembilang, penyebut }) => (
          <ProgressRow
            key={projectId}
            label={nama[projectId] ?? projectId}
            pembilang={pembilang}
            penyebut={penyebut}
            unavailableText={teksKosong}
          />
        ))}
      </div>
    </SectionCard>
  )
}
