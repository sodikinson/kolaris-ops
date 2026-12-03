import type { ReactNode } from "react"
import { ArrowRight } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { WorkspaceBerikutnya } from "@/components/data/WorkspaceBerikutnya"
import { useBackup } from "@/components/data/useBackup"
import { sumberSinkron, type SumberSinkron } from "@/fixtures"
import {
  formatUkuran,
  percobaanBermasalah,
  statusMeta,
  waktuRun,
} from "@/lib/backup"
import { formatRelatif, formatTanggalJam } from "@/lib/format"
import { dataStateMeta } from "@/lib/status"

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

function RingkasanBackup() {
  const { keadaan } = useBackup()

  if (keadaan.jenis === "memuat") {
    return (
      <p role="status" className="text-small text-muted-foreground">
        Memuat status backup…
      </p>
    )
  }
  if (keadaan.jenis === "gagal") {
    return (
      <DataState
        kind="gagal"
        variant="inline"
        title="Status backup belum dapat dimuat."
        description={keadaan.galat.galat}
      />
    )
  }

  const { info, meta } = keadaan
  const terakhir = info.terakhirTerverifikasi
  const bermasalah = percobaanBermasalah(info)

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-body font-semibold text-foreground">
          Backup eksternal terakhir
        </p>
        {terakhir ? (
          <ToneBadge tone={statusMeta.terverifikasi.tone} dot>
            {statusMeta.terverifikasi.label}
          </ToneBadge>
        ) : (
          <ToneBadge tone="warning" dot>
            Belum pernah
          </ToneBadge>
        )}
      </div>
      {bermasalah ? (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
          <ToneBadge tone={statusMeta[bermasalah.status].tone} dot>
            Percobaan {statusMeta[bermasalah.status].label.toLowerCase()}
          </ToneBadge>
          {formatTanggalJam(waktuRun(bermasalah))}: {bermasalah.alasan}
        </p>
      ) : null}
      {meta.workspaceBerikutnya ? (
        <WorkspaceBerikutnya workspace={meta.workspaceBerikutnya} />
      ) : null}
      {terakhir ? (
        <DetailList columns={2}>
          <DetailItem label="Selesai">
            {formatRelatif(waktuRun(terakhir), meta.sekarang)}
          </DetailItem>
          <DetailItem label="Ukuran paket">
            <span className="tabular-nums">{formatUkuran(terakhir.ukuranByte ?? 0)}</span>
          </DetailItem>
          <DetailItem label="Paket" className="col-span-2">
            <span className="font-mono text-small break-all">{terakhir.paket}</span>
          </DetailItem>
        </DetailList>
      ) : (
        <p className="text-small text-muted-foreground">
          {info.tujuan
            ? "Belum ada salinan terverifikasi di folder tujuan."
            : "Folder tujuan backup belum dipilih."}
        </p>
      )}
      <SourceStamp
        source="Backup eksternal"
        updatedAt={terakhir ? waktuRun(terakhir) : null}
        state={terakhir ? undefined : "kosong"}
      />
    </div>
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
        <RingkasanBackup />
      </KartuTautan>
    </div>
  )
}
