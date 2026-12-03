import * as React from "react"
import { Check, DatabaseBackup, LoaderCircle } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  Notice,
  SectionCard,
  SourceStamp,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import { send, type GalatApi } from "@/lib/api"
import {
  catatanBackup,
  formatUkuran,
  percobaanBermasalah,
  statusMeta,
  waktuRun,
  type BackupRun,
  type CatatanBackup,
  type InfoBackup,
} from "@/lib/backup"
import { formatAngka, formatHariTanggal, formatJam, formatRelatif } from "@/lib/format"
import { cn } from "@/lib/utils"

const isiPaket = [
  "Snapshot SQLite yang konsisten",
  "Arsip dokumen (documents/)",
  "Catatan Markdown (knowledge/)",
  "Manifest dengan versi skema, ukuran, dan SHA-256 tiap berkas",
]

export function BackupSekarangCard({
  info,
  sekarang,
  onSelesai,
}: {
  info: InfoBackup
  sekarang: string
  onSelesai: () => void
}) {
  const { terakhirTerverifikasi: terakhir, tujuan } = info
  const bermasalah = percobaanBermasalah(info)
  const [sibuk, setSibuk] = React.useState(false)
  const [catatan, setCatatan] = React.useState<CatatanBackup | null>(null)
  const sibukRef = React.useRef(false)
  const tombolRef = React.useRef<HTMLButtonElement>(null)

  const mulai = async () => {
    if (sibukRef.current) return
    sibukRef.current = true
    setSibuk(true)
    setCatatan(null)
    try {
      const run = await send<BackupRun>("POST", "/api/backup")
      setCatatan(catatanBackup(run, false))
      onSelesai()
    } catch (galat) {
      setCatatan({
        tone: "danger",
        title: "Backup tidak dapat dijalankan",
        isi: (galat as GalatApi).galat,
      })
    } finally {
      sibukRef.current = false
      setSibuk(false)
      tombolRef.current?.focus()
    }
  }

  const tampil = catatan ?? (bermasalah && !sibuk ? catatanBackup(bermasalah, true) : null)

  return (
    <SectionCard
      index={0}
      title="Backup eksternal terakhir"
      description="Dihitung berhasil hanya setelah salinan di tujuan dibaca ulang dan terverifikasi."
      divider
      footer={
        <SourceStamp
          source="Riwayat backup"
          updatedAt={terakhir ? waktuRun(terakhir) : null}
          state={terakhir ? undefined : "kosong"}
        />
      }
    >
      <div className="flex flex-col gap-4">
        {terakhir ? (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <ToneBadge tone={statusMeta.terverifikasi.tone} dot>
                {statusMeta.terverifikasi.label}
              </ToneBadge>
              <p className="text-body font-semibold text-foreground">
                <time dateTime={waktuRun(terakhir)}>
                  {formatHariTanggal(waktuRun(terakhir))} · {formatJam(waktuRun(terakhir))}
                </time>
              </p>
              <span className="text-small text-muted-foreground">
                {formatRelatif(waktuRun(terakhir), sekarang)}
              </span>
            </div>
            <DetailList columns={2}>
              <DetailItem label="Paket" className="col-span-2">
                <span className="font-mono text-small break-all">{terakhir.paket}</span>
              </DetailItem>
              <DetailItem label="Ukuran paket">
                <span className="tabular-nums">{formatUkuran(terakhir.ukuranByte ?? 0)}</span>
              </DetailItem>
              <DetailItem label="Versi skema">
                <span className="tabular-nums">{formatAngka(terakhir.skemaVersi)}</span>
              </DetailItem>
              <DetailItem label="Checksum manifest" className="col-span-2">
                <span className="font-mono text-small break-all">{terakhir.checksum}</span>
              </DetailItem>
            </DetailList>
          </>
        ) : (
          <DataState
            kind="kosong"
            variant="inline"
            title="Belum ada backup eksternal terverifikasi."
            description={
              tujuan
                ? "Jalankan Backup sekarang untuk membuat salinan pertama."
                : "Pilih folder tujuan di drive eksternal, lalu jalankan Backup sekarang."
            }
          />
        )}

        {tampil ? (
          <Notice
            tone={tampil.tone}
            title={tampil.title}
            onDismiss={
              catatan
                ? () => {
                    setCatatan(null)
                    tombolRef.current?.focus()
                  }
                : undefined
            }
          >
            {tampil.isi}
          </Notice>
        ) : null}

        <div className="flex flex-col gap-3 border-t pt-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button
              ref={tombolRef}
              type="button"
              variant={sibuk ? "outline" : "default"}
              onClick={mulai}
              aria-disabled={sibuk || undefined}
              className={cn(sibuk && "cursor-progress")}
            >
              {sibuk ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <DatabaseBackup aria-hidden="true" />
              )}
              {sibuk ? "Backup berjalan…" : "Backup sekarang"}
            </Button>
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
              {tujuan ? (
                <>
                  Ke <span className="font-mono font-medium break-all text-foreground">{tujuan}</span>
                </>
              ) : (
                <ToneBadge tone="warning" dot>
                  Folder tujuan belum dipilih
                </ToneBadge>
              )}
            </p>
          </div>
          <p role="status" className="sr-only">
            {sibuk ? "Backup berjalan." : ""}
          </p>
        </div>

        <div className="flex flex-col gap-2 rounded-lg bg-muted p-4">
          <p className="text-small font-medium text-foreground">Isi setiap paket backup</p>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-1 text-small text-muted-foreground wide:grid-cols-2">
            {isiPaket.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-tone-success-fg" />
                {item}
              </li>
            ))}
          </ul>
          <p className="text-caption text-muted-foreground">
            Cache pratinjau tidak ikut. Paket tidak
            dienkripsi: simpan di volume eksternal terenkripsi (APFS terenkripsi).
          </p>
        </div>
      </div>
    </SectionCard>
  )
}
