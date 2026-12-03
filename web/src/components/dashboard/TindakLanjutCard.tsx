import { SectionCard, SourceStamp } from "@/components/data"
import { actions, HARI_INI, SEKARANG } from "@/fixtures"
import { daftarKpi } from "@/lib/ringkasan"
import { KelompokAction } from "./DaftarAction"
import TautanKartu from "./TautanKartu"

const daftar = daftarKpi(actions, HARI_INI)

export default function TindakLanjutCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  return (
    <SectionCard
      title="Tindak lanjut"
      description="Action aktif yang follow-up-nya sudah lewat atau jatuh tempo hari ini, dan yang menunggu orang lain."
      divider
      action={<TautanKartu href="/actions" label="Buka Action Tracker" />}
      footer={<SourceStamp source="Action Tracker" updatedAt={SEKARANG} />}
      className={className}
      index={index}
      contentClassName="flex flex-col gap-5 pt-3"
    >
      <KelompokAction
        judul="Terlambat"
        tampilan="terlambat"
        items={daftar.terlambat}
        tanggal="followUp"
      />
      <KelompokAction
        judul="Follow-up hari ini"
        tampilan="follow-up-hari-ini"
        items={daftar["follow-up-hari-ini"]}
        tanggal="deadline"
      />
      <KelompokAction
        judul="Menunggu PIC lain"
        tampilan="menunggu-pic-lain"
        items={daftar["menunggu-pic-lain"]}
        tanggal="deadline"
      />
    </SectionCard>
  )
}
