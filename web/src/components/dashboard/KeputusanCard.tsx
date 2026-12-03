import { SectionCard, SourceStamp } from "@/components/data"
import { StempelMemuat } from "@/components/data/Memuat"
import { useDataAction } from "@/components/data/useDataAction"
import { daftarKpi } from "@/lib/ringkasan"
import { KelompokAction } from "./DaftarAction"
import TautanKartu from "./TautanKartu"

export default function KeputusanCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  const { keadaan } = useDataAction()
  const siap = keadaan.jenis === "siap" ? keadaan.data : null
  const daftar = siap ? daftarKpi(siap.items, siap.hariIni) : null
  const gagal = keadaan.jenis === "gagal"
  const orang = siap?.orang ?? []

  return (
    <SectionCard
      title="Keputusan dan Holding"
      description="Keputusan yang menunggu Ari dan item yang disiapkan untuk weekly Holding."
      divider
      action={<TautanKartu href="/actions" label="Buka Action Tracker" />}
      footer={
        siap ? (
          <SourceStamp source="Action Tracker" updatedAt={siap.sekarang} />
        ) : gagal ? (
          <SourceStamp source="Action Tracker" updatedAt={null} />
        ) : (
          <StempelMemuat source="Action Tracker" />
        )
      }
      className={className}
      index={index}
      contentClassName="flex flex-col gap-5 pt-3"
    >
      <KelompokAction
        judul="Keputusan menunggu Ari"
        tampilan="menunggu-ari"
        items={daftar?.["menunggu-ari"] ?? null}
        orang={orang}
        tanggal="deadline"
        gagal={gagal}
      />
      <KelompokAction
        judul="Untuk Holding"
        tampilan="untuk-holding"
        items={daftar?.["untuk-holding"] ?? null}
        orang={orang}
        tanggal="deadline"
        gagal={gagal}
      />
    </SectionCard>
  )
}
