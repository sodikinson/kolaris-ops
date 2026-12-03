import { SectionCard, SourceStamp } from "@/components/data"
import { StempelMemuat } from "@/components/data/Memuat"
import { useDataAction } from "@/components/data/useDataAction"
import { daftarKpi } from "@/lib/ringkasan"
import { KelompokAction } from "./DaftarAction"
import TautanKartu from "./TautanKartu"

export default function TindakLanjutCard({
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
      title="Tindak lanjut"
      description="Action aktif yang follow-up-nya sudah lewat atau jatuh tempo hari ini, dan yang menunggu orang lain."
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
        judul="Terlambat"
        tampilan="terlambat"
        items={daftar?.terlambat ?? null}
        orang={orang}
        tanggal="followUp"
        gagal={gagal}
      />
      <KelompokAction
        judul="Follow-up hari ini"
        tampilan="follow-up-hari-ini"
        items={daftar?.["follow-up-hari-ini"] ?? null}
        orang={orang}
        tanggal="deadline"
        gagal={gagal}
      />
      <KelompokAction
        judul="Menunggu PIC lain"
        tampilan="menunggu-pic-lain"
        items={daftar?.["menunggu-pic-lain"] ?? null}
        orang={orang}
        tanggal="deadline"
        gagal={gagal}
      />
    </SectionCard>
  )
}
