import * as React from "react"
import { Check, Circle, CircleCheck, DatabaseBackup, LoaderCircle } from "lucide-react"
import {
  DataState,
  DetailItem,
  DetailList,
  Notice,
  ProgressRow,
  SectionCard,
  SourceStamp,
  ToneBadge,
  type NoticeTone,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import { tujuanBackup, workspaceAktifAwal } from "@/fixtures/backup"
import { SEKARANG } from "@/fixtures/clock"
import {
  formatAngka,
  formatHariTanggal,
  formatJam,
  formatRelatif,
  formatTanggalJam,
} from "@/lib/format"
import {
  catatJalan,
  checksumSimulasi,
  formatUkuranMb,
  hasilLangkahSimulasi,
  kemajuanBackup,
  langkahBackup,
  majuBackup,
  mulaiBackup,
  statusBackupEksternal,
  type JalanBackup,
  type KeadaanBackup,
  type PengaturanBackup,
  type TujuanBackup,
} from "@/lib/backup"
import { cn } from "@/lib/utils"
import { enkripsiMeta, labelSambungan } from "./meta"

const LANGKAH_MS = 700
const SARAN_TERTUNDA =
  "Sambungkan drive atau pilih tujuan lain di Pengaturan backup, lalu jalankan Backup sekarang."

const isiPaket = [
  "Snapshot SQLite yang konsisten",
  "Berkas arsip dan versi yang dirujuk",
  "Markdown MoM dan keputusan",
  "Konfigurasi nonrahasia",
  "Manifest dengan versi skema dan checksum",
]

interface Jalan {
  keadaan: KeadaanBackup
  tujuan: TujuanBackup
}

interface Catatan {
  tone: NoticeTone
  title: string
  isi: string
  ulangi: boolean
}

function catatanDari(jalan: JalanBackup): Catatan {
  if (jalan.hasil === "terverifikasi") {
    return {
      tone: "success",
      title: "Backup terverifikasi",
      isi: `Salinan di ${jalan.tujuan} cocok dengan manifest (${formatUkuranMb(jalan.ukuranMb!)}). Backup eksternal terakhir kini diperbarui.`,
      ulangi: false,
    }
  }
  if (jalan.hasil === "tertunda") {
    return {
      tone: "warning",
      title: "Backup tertunda, belum ada salinan baru",
      isi: `${jalan.alasan} ${SARAN_TERTUNDA}`,
      ulangi: true,
    }
  }
  return {
    tone: "danger",
    title: "Backup gagal",
    isi: `${jalan.alasan} Backup eksternal terakhir tidak berubah.`,
    ulangi: true,
  }
}

function IkonLangkah({ status }: { status: "selesai" | "berjalan" | "menunggu" }) {
  if (status === "selesai") {
    return (
      <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-tone-success-fg" />
    )
  }
  if (status === "berjalan") {
    return (
      <LoaderCircle
        aria-hidden="true"
        className="size-4 shrink-0 animate-spin text-tone-info-fg"
      />
    )
  }
  return <Circle aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
}

const teksStatusLangkah = {
  selesai: "Selesai",
  berjalan: "Berjalan",
  menunggu: "Menunggu",
} as const

export interface BackupSekarangCardProps {
  riwayat: readonly JalanBackup[]
  pengaturan: PengaturanBackup
  onCatat: (jalan: JalanBackup) => void
}

export function BackupSekarangCard({
  riwayat,
  pengaturan,
  onCatat,
}: BackupSekarangCardProps) {
  const tujuan = tujuanBackup.find((item) => item.id === pengaturan.tujuanId)!
  const { terakhir, percobaan, jatuhTempo } = statusBackupEksternal(
    riwayat,
    pengaturan.frekuensi,
    SEKARANG,
  )

  const [jalan, setJalan] = React.useState<Jalan | null>(null)
  const [catatan, setCatatan] = React.useState<Catatan | null>(null)
  const tombolRef = React.useRef<HTMLButtonElement>(null)
  const sedangBerjalan = jalan?.keadaan.fase === "berjalan"

  React.useEffect(() => {
    if (!jalan) return
    const { keadaan } = jalan
    if (keadaan.fase === "berjalan") {
      const timer = setTimeout(() => {
        const langkah = langkahBackup[keadaan.indeks]!.id
        setJalan({
          ...jalan,
          keadaan: majuBackup(
            keadaan,
            hasilLangkahSimulasi(langkah, jalan.tujuan, workspaceAktifAwal.ukuranPaketMb),
          ),
        })
      }, LANGKAH_MS)
      return () => clearTimeout(timer)
    }

    const id = `run-sesi-${riwayat.length + 1}`
    const dicatat = catatJalan(keadaan, {
      id,
      waktu: SEKARANG.toISOString().replace(/\.\d{3}Z$/, "Z"),
      tujuan: jalan.tujuan.nama,
      ukuranMb: workspaceAktifAwal.ukuranPaketMb,
      versiSkema: workspaceAktifAwal.versiSkema,
      checksum: `sha256:${checksumSimulasi(id)}`,
    })!
    onCatat(dicatat)
    setCatatan(catatanDari(dicatat))
    setJalan(null)
  }, [jalan, riwayat.length, onCatat])

  const mulai = () => {
    if (sedangBerjalan) return
    setCatatan(null)
    setJalan({ tujuan, keadaan: mulaiBackup(tujuan) })
    tombolRef.current?.focus()
  }

  const indeks = jalan?.keadaan.fase === "berjalan" ? jalan.keadaan.indeks : 0
  const kemajuan = kemajuanBackup(indeks)
  const pesanStatus =
    jalan && jalan.keadaan.fase === "berjalan"
      ? `Backup berjalan, langkah ${indeks + 1} dari ${langkahBackup.length}: ${langkahBackup[indeks]!.label}.`
      : ""

  const catatanTurunan: Catatan | null =
    !catatan && !sedangBerjalan && percobaan && percobaan.hasil !== "terverifikasi"
      ? {
          tone: percobaan.hasil === "tertunda" ? "warning" : "danger",
          title:
            percobaan.hasil === "tertunda"
              ? "Percobaan backup terakhir tertunda"
              : "Percobaan backup terakhir gagal",
          isi: `${formatTanggalJam(percobaan.waktu)}. ${percobaan.alasan}${percobaan.hasil === "tertunda" ? ` ${SARAN_TERTUNDA}` : ""}`,
          ulangi: true,
        }
      : null
  const tampil = catatan ?? catatanTurunan

  return (
    <SectionCard
      index={0}
      title="Backup eksternal terakhir"
      description="Dihitung berhasil hanya setelah salinan di tujuan terverifikasi."
      divider
      footer={
        <SourceStamp
          source="Riwayat backup"
          updatedAt={terakhir?.waktu ?? null}
          state={terakhir ? undefined : "kosong"}
        />
      }
    >
      <div className="flex flex-col gap-4">
        {terakhir ? (
          <>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <ToneBadge tone="success" dot>
                Terverifikasi
              </ToneBadge>
              <p className="text-body font-semibold text-foreground">
                <time dateTime={new Date(terakhir.waktu).toISOString()}>
                  {formatHariTanggal(terakhir.waktu)} · {formatJam(terakhir.waktu)}
                </time>
              </p>
              <span className="text-small text-muted-foreground">
                {formatRelatif(terakhir.waktu, SEKARANG)}
              </span>
              {jatuhTempo ? (
                <ToneBadge tone="warning" dot>
                  Melewati jadwal {pengaturan.frekuensi}
                </ToneBadge>
              ) : null}
            </div>
            <DetailList columns={2}>
              <DetailItem label="Tujuan">{terakhir.tujuan}</DetailItem>
              <DetailItem label="Ukuran paket">
                <span className="tabular-nums">{formatUkuranMb(terakhir.ukuranMb!)}</span>
              </DetailItem>
              <DetailItem label="Versi skema">
                <span className="tabular-nums">{formatAngka(terakhir.versiSkema)}</span>
              </DetailItem>
              <DetailItem label="Checksum">
                <span className="font-mono text-small break-all">{terakhir.checksum}</span>
              </DetailItem>
            </DetailList>
          </>
        ) : (
          <DataState
            kind="kosong"
            variant="inline"
            title="Belum ada backup eksternal terverifikasi."
            description="Jalankan Backup sekarang ke drive eksternal."
          />
        )}

        {tampil ? (
          <Notice
            tone={tampil.tone}
            title={tampil.title}
            onDismiss={
              catatan && !catatan.ulangi
                ? () => {
                    setCatatan(null)
                    tombolRef.current?.focus()
                  }
                : undefined
            }
            action={
              tampil.ulangi ? (
                <Button type="button" variant="outline" size="sm" onClick={mulai}>
                  Coba lagi
                </Button>
              ) : undefined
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
              variant={sedangBerjalan ? "outline" : "default"}
              onClick={mulai}
              aria-disabled={sedangBerjalan || undefined}
              className={cn(sedangBerjalan && "cursor-progress")}
            >
              {sedangBerjalan ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <DatabaseBackup aria-hidden="true" />
              )}
              {sedangBerjalan ? "Backup berjalan…" : "Backup sekarang"}
            </Button>
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
              <span>
                Ke <span className="font-medium text-foreground">{tujuan.nama}</span>
              </span>
              <ToneBadge tone={tujuan.tersambung ? "success" : "warning"} dot>
                {labelSambungan(tujuan)}
              </ToneBadge>
            </p>
          </div>
          <p className="text-small text-muted-foreground">
            Enkripsi: {enkripsiMeta[pengaturan.enkripsi].label}.
            {tujuan.tersambung
              ? ""
              : " Drive tidak tersambung, jadi backup akan berstatus tertunda."}
          </p>

          {jalan && jalan.keadaan.fase === "berjalan" ? (
            <div
              aria-busy="true"
              className="flex flex-col gap-3 rounded-lg bg-muted p-4"
            >
              <ProgressRow
                label="Progres"
                percent={kemajuan.persen}
                valueLabel={`${kemajuan.selesai} dari ${kemajuan.total} selesai`}
                className="grid-cols-[7rem_minmax(0,1fr)_9rem]"
              />
              <ol aria-label="Langkah backup" className="flex flex-col gap-1.5">
                {langkahBackup.map((langkah, i) => {
                  const status =
                    i < indeks ? "selesai" : i === indeks ? "berjalan" : "menunggu"
                  return (
                    <li
                      key={langkah.id}
                      className="flex items-center gap-2 text-small"
                    >
                      <IkonLangkah status={status} />
                      <span
                        className={cn(
                          status === "menunggu"
                            ? "text-muted-foreground"
                            : "text-foreground",
                          status === "berjalan" && "font-semibold",
                        )}
                      >
                        {langkah.label}
                      </span>
                      <span className="ml-auto text-caption text-muted-foreground">
                        {teksStatusLangkah[status]}
                      </span>
                    </li>
                  )
                })}
              </ol>
            </div>
          ) : null}
          <p role="status" className="sr-only">
            {pesanStatus}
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
            Snapshot dan berkas diambil sebagai satu keadaan logis, meski sinkronisasi atau impor sedang berjalan. Cache pratinjau dan kredensial Keychain tidak ikut.
          </p>
        </div>
      </div>
    </SectionCard>
  )
}
