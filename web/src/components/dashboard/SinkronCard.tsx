import {
  DataState,
  MetricList,
  SectionCard,
  SourceStamp,
  type MetricItem,
} from "@/components/data"
import { sumberSinkron, type SumberSinkron } from "@/fixtures"
import { WorkspaceBerikutnya } from "@/components/data/WorkspaceBerikutnya"
import { useBackup, type KeadaanBackup } from "@/components/data/useBackup"
import { percobaanBermasalah, waktuRun } from "@/lib/backup"
import { formatTanggal, formatTanggalJam } from "@/lib/format"
import { dataStateMeta } from "@/lib/status"
import TautanKartu from "./TautanKartu"

const jira = sumberSinkron.find((sumber) => sumber.id === "jira")
const pumble = sumberSinkron.find((sumber) => sumber.id === "pumble")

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

function backupItem(keadaan: KeadaanBackup): MetricItem {
  const dasar = { label: "Backup eksternal", href: "/pengaturan/backup" }
  if (keadaan.jenis === "memuat") {
    return { ...dasar, value: "Memuat…", tone: "neutral" }
  }
  if (keadaan.jenis === "gagal") {
    return { ...dasar, value: "Tidak dapat dimuat", tone: "danger" }
  }
  const { terakhirTerverifikasi: terakhir } = keadaan.info
  if (!terakhir) return { ...dasar, value: "Belum pernah", tone: "warning" }
  return {
    ...dasar,
    value: `Terverifikasi · ${formatTanggal(waktuRun(terakhir))}`,
    tone: percobaanBermasalah(keadaan.info) ? "warning" : "success",
  }
}

export default function SinkronCard({
  className,
  index,
}: {
  className?: string
  index?: number
}) {
  const { keadaan } = useBackup()
  const bermasalah = keadaan.jenis === "siap" ? percobaanBermasalah(keadaan.info) : null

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
            backupItem(keadaan),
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
        {bermasalah ? (
          <DataState
            kind={bermasalah.status === "gagal" ? "gagal" : "offline"}
            variant="inline"
            title={bermasalah.status === "gagal" ? "Backup terakhir gagal." : "Backup tertunda."}
            description={bermasalah.alasan}
            detail={`Percobaan ${formatTanggalJam(waktuRun(bermasalah))}`}
          />
        ) : null}
        {keadaan.jenis === "siap" && keadaan.meta.workspaceBerikutnya ? (
          <WorkspaceBerikutnya workspace={keadaan.meta.workspaceBerikutnya} />
        ) : null}
      </div>
    </SectionCard>
  )
}
