import * as React from "react"
import { Link2, Link2Off } from "lucide-react"
import {
  DetailItem,
  DetailList,
  Field,
  Notice,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { channelPumble, kodeProyek } from "@/fixtures/integrations"
import { projects } from "@/fixtures/projects"
import { formatTanggal, formatTanggalJam } from "@/lib/format"
import {
  ekstrakKodeTiket,
  type Kecocokan,
  type PesanPumble,
  type TiketJira,
} from "@/lib/integrasi"
import { tanggalDariKunci } from "@/lib/tanggal"
import { Kepala, kategoriMeta } from "./bersama"
import type { Catatan } from "./state"

const projectShort = Object.fromEntries(projects.map((p) => [p.id, p.singkat]))

function TeksSorot({
  teks,
  tidakDitemukan,
}: {
  teks: string
  tidakDitemukan: readonly string[]
}) {
  const bagian = teks.split(/(\b[A-Za-z][A-Za-z0-9]*-[1-9]\d{0,5}\b)/)
  return (
    <>
      {bagian.map((isi, i) => {
        const kode = i % 2 === 1 ? ekstrakKodeTiket(isi, kodeProyek)[0] : undefined
        if (!kode) return isi
        const hilang = tidakDitemukan.includes(kode)
        return (
          <mark
            key={i}
            className={
              hilang
                ? "rounded-sm bg-tone-warning-soft px-1 font-mono text-tone-warning-fg"
                : "rounded-sm bg-tone-info-soft px-1 font-mono text-tone-info-fg"
            }
          >
            {isi}
            {hilang ? (
              <span className="sr-only"> (tidak ditemukan di data Jira)</span>
            ) : null}
          </mark>
        )
      })}
    </>
  )
}

export function KartuTiket({ tiket }: { tiket: TiketJira }) {
  const kategori = kategoriMeta[tiket.kategori]
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted p-3">
      <div className="min-w-0">
        <p className="font-mono text-caption text-muted-foreground">{tiket.key}</p>
        <p className="text-body font-medium text-foreground">{tiket.judul}</p>
      </div>
      <DetailList columns={2}>
        <DetailItem label="Proyek">{projectShort[tiket.projectId]}</DetailItem>
        <DetailItem label="Assignee">
          {tiket.assignee ?? (
            <span className="text-muted-foreground">Belum ditugaskan</span>
          )}
        </DetailItem>
        <DetailItem label="Status">{tiket.status}</DetailItem>
        <DetailItem label="Kategori status">
          <ToneBadge tone={kategori.tone} dot>
            {kategori.label}
          </ToneBadge>
        </DetailItem>
        <DetailItem label="Jatuh tempo">
          {tiket.jatuhTempo ? (
            formatTanggal(tanggalDariKunci(tiket.jatuhTempo))
          ) : (
            <span className="text-muted-foreground">Tidak ada</span>
          )}
        </DetailItem>
        <DetailItem label="Diperbarui">
          <time dateTime={tiket.diperbaruiPada}>
            {formatTanggalJam(tiket.diperbaruiPada)}
          </time>
        </DetailItem>
      </DetailList>
    </div>
  )
}

function teksThread(pesan: PesanPumble, semua: readonly PesanPumble[]): string {
  const channel = channelPumble.find((c) => c.id === pesan.channelId)
  if (pesan.threadDari) {
    const induk = semua.find((p) => p.id === pesan.threadDari)
    return induk
      ? `Reply atas pesan ${induk.pengirim} (${induk.rujukan}).`
      : `Reply atas pesan ${pesan.threadDari}, yang belum tersimpan.`
  }
  const reply = semua.filter((p) => p.threadDari === pesan.id).length
  if (reply > 0) return `Pesan induk dengan ${reply} reply yang tersimpan.`
  return channel && !channel.balasanTersedia
    ? "Tanpa reply yang terambil. Reply thread channel ini belum bisa diambil, jadi hubungan thread bisa belum lengkap."
    : "Tanpa reply."
}

export default function PesanDialog({
  pesan,
  semuaPesan,
  kecocokan,
  semuaTiket,
  onHubungkan,
  onLepas,
  onOpenChange,
  onCloseAutoFocus,
}: {
  pesan: PesanPumble
  semuaPesan: readonly PesanPumble[]
  kecocokan: Kecocokan
  semuaTiket: readonly TiketJira[]
  onHubungkan: (key: string) => void
  onLepas: () => void
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus: (event: Event) => void
}) {
  const [pilihan, setPilihan] = React.useState("")
  const [galat, setGalat] = React.useState<string | null>(null)
  const [catatan, setCatatan] = React.useState<Catatan | null>(null)
  const [konfirmasiLepas, setKonfirmasiLepas] = React.useState(false)
  const pilihRef = React.useRef<HTMLButtonElement>(null)
  const lepasRef = React.useRef<HTMLButtonElement>(null)
  const channel = channelPumble.find((c) => c.id === pesan.channelId)
  const urut = React.useMemo(
    () => [...semuaTiket].sort((a, b) => a.key.localeCompare(b.key)),
    [semuaTiket],
  )
  const tiketCocok = kecocokan.tiketKeys
    .map((key) => semuaTiket.find((t) => t.key === key))
    .filter((t): t is TiketJira => t !== undefined)

  const labelTombol = kecocokan.jenis === "manual" ? "Ganti tautan" : "Hubungkan"

  const hubungkan = () => {
    if (!pilihan) {
      setGalat(`Pilih tiket Jira dulu, lalu pilih ${labelTombol}.`)
      pilihRef.current?.focus()
      return
    }
    setGalat(null)
    onHubungkan(pilihan)
    setCatatan({
      tone: "success",
      judul: `Pesan dihubungkan ke ${pilihan}`,
      rincian: "Tautan manual tersimpan di aplikasi. Jira dan Pumble tidak diubah.",
    })
    setPilihan("")
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-3xl"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>Pesan standup dan tiketnya</DialogTitle>
          <DialogDescription>
            Pesan asli di Pumble dan tiket di Jira, berdampingan. Keduanya hanya
            dibaca; tidak ada yang ditulis kembali ke sumber.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-4">
          <section
            aria-labelledby="dlg-pesan"
            className="flex flex-col gap-3 rounded-lg border p-4"
          >
            <Kepala id="dlg-pesan">Pesan asli di Pumble</Kepala>
            <blockquote className="rounded-lg bg-muted p-3 text-body wrap-break-word">
              <TeksSorot teks={pesan.teks} tidakDitemukan={kecocokan.kodeTakDitemukan} />
            </blockquote>
            <DetailList columns={2}>
              <DetailItem label="Pengirim">{pesan.pengirim}</DetailItem>
              <DetailItem label="Waktu">
                <time dateTime={pesan.waktu}>{formatTanggalJam(pesan.waktu)}</time>
              </DetailItem>
              <DetailItem label="Channel">
                #{channel?.nama ?? pesan.channelId}
                {channel?.privat ? " (privat)" : ""}
              </DetailItem>
              <DetailItem label="Rujukan sumber">
                <span className="font-mono text-small">{pesan.rujukan}</span>
              </DetailItem>
              <DetailItem label="Hubungan thread" className="col-span-2">
                {teksThread(pesan, semuaPesan)}
              </DetailItem>
            </DetailList>
          </section>

          <section
            aria-labelledby="dlg-tiket"
            className="flex flex-col gap-3 rounded-lg border p-4"
          >
            <Kepala
              id="dlg-tiket"
              aksi={
                <ToneBadge
                  tone={
                    kecocokan.jenis === "otomatis"
                      ? "success"
                      : kecocokan.jenis === "manual"
                        ? "info"
                        : "warning"
                  }
                  dot
                >
                  {kecocokan.jenis === "otomatis"
                    ? "Cocok dari kode"
                    : kecocokan.jenis === "manual"
                      ? "Dihubungkan manual"
                      : "Belum cocok"}
                </ToneBadge>
              }
            >
              Tiket di Jira
            </Kepala>

            {tiketCocok.map((t) => (
              <KartuTiket key={t.key} tiket={t} />
            ))}

            {kecocokan.jenis === "otomatis" ? (
              <p className="text-small text-muted-foreground">
                Dicocokkan otomatis dari kode tiket yang tertulis di pesan.
              </p>
            ) : null}

            {kecocokan.jenis === "belum" ? (
              <p className="text-small text-muted-foreground">
                {kecocokan.kodeTakDitemukan.length > 0
                  ? `Kode ${kecocokan.kodeTakDitemukan.join(", ")} ada di pesan, tetapi tiketnya tidak ada di data Jira yang tersimpan. Jalankan Sync Jira atau hubungkan manual ke tiket lain.`
                  : "Pesan ini tidak menyebut kode tiket. Hubungkan manual bila pesan ini membahas sebuah tiket."}
              </p>
            ) : null}

            {kecocokan.jenis !== "otomatis" ? (
              <div className="flex flex-col gap-2">
                <Field
                  label={
                    kecocokan.jenis === "manual"
                      ? "Ganti tiket yang dihubungkan"
                      : "Hubungkan ke tiket"
                  }
                  error={galat ?? undefined}
                >
                  {(control) => (
                    <Select
                      value={pilihan}
                      onValueChange={(nilai) => {
                        setPilihan(nilai)
                        setGalat(null)
                      }}
                    >
                      <SelectTrigger
                        {...control}
                        ref={pilihRef}
                        className="w-full"
                      >
                        <SelectValue placeholder="Pilih tiket Jira" />
                      </SelectTrigger>
                      <SelectContent>
                        {urut.map((t) => (
                          <SelectItem key={t.key} value={t.key}>
                            {t.key} · {t.judul}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </Field>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="sm" onClick={hubungkan}>
                    <Link2 aria-hidden="true" />
                    {labelTombol}
                  </Button>
                  {kecocokan.jenis === "manual" ? (
                    <Button
                      ref={lepasRef}
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setKonfirmasiLepas(true)}
                    >
                      <Link2Off aria-hidden="true" />
                      Lepas tautan
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : null}

            {catatan ? (
              <Notice
                tone={catatan.tone}
                title={catatan.judul}
                onDismiss={() => {
                  setCatatan(null)
                  pilihRef.current?.focus()
                }}
              >
                {catatan.rincian}
              </Notice>
            ) : null}
          </section>
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Tutup</Button>
          </DialogClose>
        </DialogFooter>

        <Dialog open={konfirmasiLepas} onOpenChange={setKonfirmasiLepas}>
          <DialogContent
            showCloseButton={false}
            onCloseAutoFocus={(event) => {
              event.preventDefault()
              ;(lepasRef.current ?? pilihRef.current)?.focus()
            }}
          >
            <DialogHeader>
              <DialogTitle>Lepas tautan manual?</DialogTitle>
              <DialogDescription>
                Pesan kembali berstatus Belum cocok dengan tiket{" "}
                {kecocokan.tiketKeys.join(", ")}. Pesan dan tiket di sumber tidak
                berubah; tautan bisa dibuat lagi kapan saja.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Batal</Button>
              </DialogClose>
              <Button
                variant="destructive"
                onClick={() => {
                  setKonfirmasiLepas(false)
                  onLepas()
                  setCatatan({
                    tone: "info",
                    judul: "Tautan manual dilepas",
                    rincian: "Pesan ini kembali berstatus Belum cocok.",
                  })
                }}
              >
                Lepas tautan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}

