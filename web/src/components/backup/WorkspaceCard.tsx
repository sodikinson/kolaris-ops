import {
  DetailItem,
  DetailList,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { bagianWorkspace, workspaceAktifAwal } from "@/fixtures/backup"
import { SEKARANG } from "@/fixtures/clock"

export function WorkspaceCard({ path }: { path: string }) {
  return (
    <SectionCard
      index={1}
      title="Workspace aktif"
      description="Data kolaris-ops disimpan di folder lokal di luar repo."
      divider
      footer={<SourceStamp source="Workspace aktif" updatedAt={SEKARANG} />}
    >
      <div className="flex flex-col gap-4">
        <DetailList columns={2}>
          <DetailItem label="Lokasi" className="col-span-2">
            <span className="font-mono text-small break-all">{path}</span>
          </DetailItem>
          <DetailItem label="Versi skema">
            <span className="tabular-nums">{workspaceAktifAwal.versiSkema}</span>
          </DetailItem>
        </DetailList>

        <ul aria-label="Isi workspace" className="flex flex-col divide-y rounded-lg border bg-card px-4">
          {bagianWorkspace.map((bagian) => (
            <li key={bagian.path} className="flex flex-col gap-1 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-small font-medium text-foreground">
                  {bagian.path}
                </span>
                <ToneBadge tone={bagian.ikutBackup ? "success" : "neutral"} dot>
                  {bagian.ikutBackup ? "Ikut backup" : "Tidak ikut backup"}
                </ToneBadge>
              </div>
              <p className="text-small text-muted-foreground">{bagian.deskripsi}</p>
            </li>
          ))}
        </ul>

        <Notice tone="info" title="Kredensial integrasi tidak ikut backup">
          Token Jira dan Pumble tersimpan di Keychain macOS. Setelah pindah ke
          laptop lain, hubungkan kembali di{" "}
          <a
            href="/pengaturan/integrasi"
            className="font-medium underline underline-offset-2"
          >
            Integrasi
          </a>
          .
        </Notice>
      </div>
    </SectionCard>
  )
}
