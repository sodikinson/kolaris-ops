import type { ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import {
  DetailItem,
  DetailList,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { pengaturanBackupAwal, riwayatBackup } from "@/fixtures/backup"
import {
  SEKARANG,
  backupTerakhir,
  sumberSinkron,
  type SumberSinkron,
} from "@/fixtures"
import { statusBackupEksternal } from "@/lib/backup"
import { formatAngka, formatRelatif, formatTanggalJam } from "@/lib/format"
import { dataStateMeta } from "@/lib/status"

const statusBackup = statusBackupEksternal(
  riwayatBackup,
  pengaturanBackupAwal.frekuensi,
  SEKARANG,
)
const backupTertunda =
  statusBackup.percobaan !== null && statusBackup.percobaan.hasil !== "terverifikasi"

function KartuTautan({
  href,
  cta,
  index,
  title,
  description,
  children,
}: {
  href: string
  cta: string
  index: number
  title: string
  description: string
  children: ReactNode
}) {
  return (
    <a href={href} className="group/tautan block h-full rounded-xl">
      <SectionCard
        title={title}
        description={description}
        divider
        index={index}
        className="h-full transition-shadow group-hover/tautan:shadow-pop"
        footer={
          <span className="inline-flex items-center gap-1.5 text-small font-medium text-primary group-hover/tautan:underline">
            {cta}
            <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        }
      >
        {children}
      </SectionCard>
    </a>
  )
}

function BarisSumber({ sumber }: { sumber: SumberSinkron }) {
  const meta = sumber.state ? dataStateMeta[sumber.state] : undefined

  return (
    <li className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
      <div className="flex items-center justify-between gap-3">
        <p className="text-body font-semibold text-foreground">{sumber.nama}</p>
        <ToneBadge tone={meta ? meta.tone : "success"} dot>
          {meta ? meta.title : "Sukses"}
        </ToneBadge>
      </div>
      <p className="text-small text-muted-foreground">{sumber.cakupan}</p>
      {sumber.catatan ? (
        <p className="text-small text-muted-foreground">{sumber.catatan}</p>
      ) : null}
      <SourceStamp
        source={sumber.nama}
        updatedAt={sumber.berhasilPada}
        state={sumber.state ?? undefined}
        className="mt-1"
      />
    </li>
  )
}

export default function PengaturanIkhtisar() {
  return (
    <div className="grid grid-cols-1 gap-grid xl:grid-cols-2">
      <KartuTautan
        href="/pengaturan/integrasi"
        cta="Buka Integrasi"
        index={0}
        title="Integrasi"
        description="Jira dan Pumble. Aplikasi hanya membaca data dari sumber."
      >
        <ul className="flex flex-col divide-y">
          {sumberSinkron.map((sumber) => (
            <BarisSumber key={sumber.id} sumber={sumber} />
          ))}
        </ul>
      </KartuTautan>

      <KartuTautan
        href="/pengaturan/backup"
        cta="Buka Backup & Restore"
        index={1}
        title="Backup & Restore"
        description="Salinan workspace ke penyimpanan eksternal."
      >
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-body font-semibold text-foreground">
              Backup eksternal terakhir
            </p>
            <ToneBadge tone="success" dot>
              Terverifikasi
            </ToneBadge>
          </div>
          {statusBackup.percobaan && backupTertunda ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
              <ToneBadge tone="warning" dot>
                {statusBackup.jatuhTempo ? "Melewati jadwal harian" : "Percobaan tertunda"}
              </ToneBadge>
              Percobaan {formatTanggalJam(statusBackup.percobaan.waktu)} tertunda: drive tujuan tidak tersambung.
            </p>
          ) : null}
          <DetailList columns={2}>
            <DetailItem label="Selesai">
              {formatRelatif(backupTerakhir.selesaiPada, SEKARANG)}
            </DetailItem>
            <DetailItem label="Ukuran paket">
              <span className="tabular-nums">
                {formatAngka(backupTerakhir.ukuranMb)} MB
              </span>
            </DetailItem>
            <DetailItem label="Tujuan" className="col-span-2">
              {backupTerakhir.tujuan}
            </DetailItem>
          </DetailList>
          <SourceStamp
            source="Backup eksternal"
            updatedAt={backupTerakhir.selesaiPada}
          />
        </div>
      </KartuTautan>
    </div>
  )
}
