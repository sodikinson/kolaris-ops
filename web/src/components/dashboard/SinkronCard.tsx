import {
  DataState,
  MetricList,
  SectionCard,
  SourceStamp,
  type MetricItem,
} from "@/components/data"
import { pengaturanBackupAwal, riwayatBackup } from "@/fixtures/backup"
import { SEKARANG, sumberSinkron, type SumberSinkron } from "@/fixtures"
import { statusBackupEksternal } from "@/lib/backup"
import { formatTanggal, formatTanggalJam } from "@/lib/format"
import { dataStateMeta } from "@/lib/status"
import TautanKartu from "./TautanKartu"

const jira = sumberSinkron.find((sumber) => sumber.id === "jira")
const pumble = sumberSinkron.find((sumber) => sumber.id === "pumble")
const backup = statusBackupEksternal(
  riwayatBackup,
  pengaturanBackupAwal.frekuensi,
  SEKARANG,
)
const backupTertunda =
  backup.percobaan !== null && backup.percobaan.hasil !== "terverifikasi"

function sumberItem(label: string, sumber?: SumberSinkron): MetricItem {
  const meta = sumber?.state ? dataStateMeta[sumber.state] : undefined
  const waktu = sumber?.berhasilPada
    ? formatTanggalJam(sumber.berhasilPada)
    : "-"
  return {
    label,
    value: `${meta ? meta.title : "Sukses"} · ${waktu}`,
    tone: meta ? meta.tone : "success",
    href: "/pengaturan/integrasi",
  }
}

function backupItem(): MetricItem {
  if (!backup.terakhir) {
    return {
      label: "Backup eksternal",
      value: "Belum pernah",
      tone: "warning",
      href: "/pengaturan/backup",
    }
  }
  return {
    label: "Backup eksternal",
    value: `Terverifikasi · ${formatTanggal(backup.terakhir.waktu)}`,
    tone: backup.jatuhTempo || backupTertunda ? "warning" : "success",
    href: "/pengaturan/backup",
  }
}

export default function SinkronCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  return (
    <SectionCard
      title="Sinkronisasi & backup"
      description="Waktu tarik data terakhir per sumber."
      divider
      action={<TautanKartu href="/pengaturan/integrasi" label="Buka Integrasi" />}
      footer={
        <SourceStamp
          source="Pumble"
          updatedAt={pumble?.berhasilPada ?? null}
          state={pumble?.state ?? undefined}
        />
      }
      className={className}
      index={index}
      contentClassName="pt-3"
    >
      <div className="flex flex-col gap-4">
        <MetricList
          items={[
            sumberItem("Jira", jira),
            sumberItem("Pumble", pumble),
            backupItem(),
          ]}
        />
        {pumble?.state ? (
          <DataState
            kind={pumble.state}
            variant="inline"
            title={`${pumble.nama}: ${dataStateMeta[pumble.state].title.toLowerCase()}.`}
            description={pumble.catatan}
            detail={pumble.cakupan}
          />
        ) : null}
        {backup.percobaan && backupTertunda ? (
          <DataState
            kind="offline"
            variant="inline"
            title="Backup tertunda: drive tidak tersambung."
            description={backup.percobaan.alasan}
            detail={`Percobaan ${formatTanggalJam(backup.percobaan.waktu)}${backup.jatuhTempo ? ". Melewati jadwal harian." : ""}`}
          />
        ) : null}
      </div>
    </SectionCard>
  )
}
