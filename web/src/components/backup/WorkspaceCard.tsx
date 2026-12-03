import {
  DetailItem,
  DetailList,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import type { InfoMeta } from "@/lib/backup"

const bagianWorkspace = [
  {
    path: "db/kolaris-ops.sqlite",
    deskripsi: "Database utama: action dan riwayatnya, proyek, orang, dan catatan backup.",
    ikutBackup: true,
  },
  {
    path: "documents/",
    deskripsi: "Arsip dokumen asli beserta semua versinya.",
    ikutBackup: true,
  },
  {
    path: "knowledge/",
    deskripsi: "MoM dan keputusan dalam Markdown, bisa dibuka sebagai vault Obsidian.",
    ikutBackup: true,
  },
  {
    path: "cache/previews/",
    deskripsi: "Cache pratinjau dokumen. Dibuat ulang saat dibutuhkan, jadi tidak ikut backup.",
    ikutBackup: false,
  },
]

export function WorkspaceCard({ meta }: { meta: InfoMeta }) {
  return (
    <SectionCard
      index={1}
      title="Workspace aktif"
      description="Data kolaris-ops disimpan di folder lokal di luar repo."
      divider
      footer={<SourceStamp source="Workspace aktif" updatedAt={meta.sekarang} />}
    >
      <div className="flex flex-col gap-4">
        <DetailList columns={2}>
          <DetailItem label="Lokasi" className="col-span-2">
            <span className="font-mono text-small break-all">{meta.workspace}</span>
          </DetailItem>
          <DetailItem label="Versi skema">
            <span className="tabular-nums">{meta.skemaVersi}</span>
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
          Penyimpanan token di Keychain macOS menyusul di tahap integrasi.
        </Notice>
      </div>
    </SectionCard>
  )
}
