import { SectionCard, SourceStamp } from "@/components/data"
import { actions, HARI_INI, SEKARANG } from "@/fixtures"
import { daftarKpi } from "@/lib/ringkasan"
import { KelompokAction } from "./DaftarAction"
import TautanKartu from "./TautanKartu"

const daftar = daftarKpi(actions, HARI_INI)

export default function KeputusanCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  return (
    <SectionCard
      title="Keputusan dan Holding"
      description="Keputusan yang menunggu Ari dan item yang disiapkan untuk weekly Holding."
      divider
      action={<TautanKartu href="/actions" label="Buka Action Tracker" />}
      footer={<SourceStamp source="Action Tracker" updatedAt={SEKARANG} />}
      className={className}
      index={index}
      contentClassName="flex flex-col gap-5 pt-3"
    >
      <KelompokAction
        judul="Keputusan menunggu Ari"
        tampilan="menunggu-ari"
        items={daftar["menunggu-ari"]}
        tanggal="deadline"
      />
      <KelompokAction
        judul="Untuk Holding"
        tampilan="untuk-holding"
        items={daftar["untuk-holding"]}
        tanggal="deadline"
      />
    </SectionCard>
  )
}
