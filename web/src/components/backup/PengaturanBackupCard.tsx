import * as React from "react"
import { CircleAlert, Save } from "lucide-react"
import { Field, Notice, RadioCard, SectionCard, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { tujuanBackup } from "@/fixtures/backup"
import {
  formatUkuranMb,
  validasiPengaturan,
  type FrekuensiBackup,
  type PengaturanBackup,
} from "@/lib/backup"
import { enkripsiMeta, frekuensiMeta, labelSambungan } from "./meta"

const frekuensiOpsi = Object.keys(frekuensiMeta) as FrekuensiBackup[]

function samaDenganTersimpan(a: PengaturanBackup, b: PengaturanBackup) {
  return (
    a.tujuanId === b.tujuanId &&
    a.frekuensi === b.frekuensi &&
    a.enkripsi === b.enkripsi &&
    (a.enkripsi === "volume" || a.pahamKunci === b.pahamKunci)
  )
}

export interface PengaturanBackupCardProps {
  tersimpan: PengaturanBackup
  onSimpan: (pengaturan: PengaturanBackup) => void
}

export function PengaturanBackupCard({
  tersimpan,
  onSimpan,
}: PengaturanBackupCardProps) {
  const [draft, setDraft] = React.useState(tersimpan)
  const [sudahCoba, setSudahCoba] = React.useState(false)
  const [berhasil, setBerhasil] = React.useState(false)
  const formId = React.useId()
  const kunciId = React.useId()
  const kunciGalatId = `${kunciId}-galat`
  const kunciRef = React.useRef<HTMLButtonElement>(null)
  const simpanRef = React.useRef<HTMLButtonElement>(null)

  const galat = validasiPengaturan(draft, tujuanBackup)
  const galatKunci = sudahCoba ? galat.pahamKunci : undefined
  const berubah = !samaDenganTersimpan(draft, tersimpan)
  const tujuan = tujuanBackup.find((item) => item.id === draft.tujuanId)

  const ubah = (bagian: Partial<PengaturanBackup>) => {
    setBerhasil(false)
    setDraft((sebelumnya) => ({ ...sebelumnya, ...bagian }))
  }

  const simpan = (event: React.SubmitEvent) => {
    event.preventDefault()
    setSudahCoba(true)
    if (galat.tujuanId) return
    if (galat.pahamKunci) {
      kunciRef.current?.focus()
      return
    }
    onSimpan(draft)
    setSudahCoba(false)
    setBerhasil(true)
  }

  return (
    <SectionCard
      index={2}
      title="Pengaturan backup"
      description="Tujuan, jadwal, dan enkripsi dipakai untuk Backup sekarang dan backup otomatis."
      divider
      footer={
        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-2">
          <Button ref={simpanRef} type="submit" form={formId}>
            <Save aria-hidden="true" />
            Simpan pengaturan
          </Button>
          {berubah ? (
            <ToneBadge tone="warning" dot>
              Perubahan belum disimpan
            </ToneBadge>
          ) : null}
        </div>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={simpan}
        className="flex flex-col gap-5"
      >
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 xl:grid-cols-2">
          <div className="flex flex-col gap-5">
            <Field
              label="Folder tujuan"
              hint="Folder di media eksternal. Backup eksternal terakhir hanya diperbarui setelah salinan di sini terverifikasi."
              error={sudahCoba ? galat.tujuanId : undefined}
            >
              {(control) => (
                <Select
                  value={draft.tujuanId}
                  onValueChange={(tujuanId) => ubah({ tujuanId })}
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tujuanBackup.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.nama} ({labelSambungan(item).toLowerCase()})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>

            {tujuan ? (
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 rounded-lg bg-muted p-3 text-small">
                <dt className="text-muted-foreground">Path</dt>
                <dd className="font-mono break-all text-foreground">{tujuan.path}</dd>
                <dt className="text-muted-foreground">Sambungan</dt>
                <dd>
                  <ToneBadge tone={tujuan.tersambung ? "success" : "warning"} dot>
                    {labelSambungan(tujuan)}
                  </ToneBadge>
                </dd>
                <dt className="text-muted-foreground">Ruang kosong</dt>
                <dd className="text-foreground tabular-nums">
                  {tujuan.ruangBebasMb === null
                    ? "Tidak diketahui selama drive terlepas"
                    : formatUkuranMb(tujuan.ruangBebasMb)}
                </dd>
              </dl>
            ) : null}

            <Field label="Backup otomatis" hint={frekuensiMeta[draft.frekuensi].hint}>
              {(control) => (
                <Select
                  value={draft.frekuensi}
                  onValueChange={(frekuensi) =>
                    ubah({ frekuensi: frekuensi as FrekuensiBackup })
                  }
                >
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {frekuensiOpsi.map((nilai) => (
                      <SelectItem key={nilai} value={nilai}>
                        {frekuensiMeta[nilai].label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
          </div>

          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className="mb-1.5 text-small font-medium text-foreground">
              Enkripsi
            </legend>
            <RadioCard
              name="enkripsi"
              value="volume"
              checked={draft.enkripsi === "volume"}
              onChange={() => ubah({ enkripsi: "volume" })}
            >
              <span className="text-body font-semibold text-foreground">
                {enkripsiMeta.volume.label}
              </span>
              <span className="text-small text-muted-foreground">
                Drive tujuan sudah dienkripsi macOS. Paket disalin apa adanya dan
                keamanannya bergantung pada kata sandi volume.
              </span>
            </RadioCard>
            <RadioCard
              name="enkripsi"
              value="paket"
              checked={draft.enkripsi === "paket"}
              onChange={() => ubah({ enkripsi: "paket" })}
            >
              <span className="text-body font-semibold text-foreground">
                {enkripsiMeta.paket.label}
              </span>
              <span className="text-small text-muted-foreground">
                Paket dienkripsi sebelum disalin. Kunci pemulihan disimpan terpisah
                dari drive backup. Jika kunci hilang, paket tidak bisa dibuka dan
                tidak ada cara memulihkan isinya.
              </span>
            </RadioCard>

            {draft.enkripsi === "paket" ? (
              <div className="mt-1 flex flex-col gap-1.5">
                <div className="flex items-start gap-2">
                  <Checkbox
                    ref={kunciRef}
                    id={kunciId}
                    checked={draft.pahamKunci}
                    onCheckedChange={(nilai) => ubah({ pahamKunci: nilai === true })}
                    aria-describedby={galatKunci ? kunciGalatId : undefined}
                    aria-invalid={galatKunci ? true : undefined}
                    className="mt-0.5"
                  />
                  <Label htmlFor={kunciId} className="cursor-pointer text-small font-medium">
                    Saya paham: kunci pemulihan harus saya simpan terpisah dari drive
                    backup, dan tanpa kunci itu paket tidak bisa dibuka.
                  </Label>
                </div>
                {galatKunci ? (
                  <p
                    id={kunciGalatId}
                    className="flex items-start gap-1.5 text-small text-destructive"
                  >
                    <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                    {galatKunci}
                  </p>
                ) : null}
              </div>
            ) : null}
          </fieldset>
        </div>

        {berhasil ? (
          <Notice
            tone="success"
            title="Pengaturan backup disimpan"
            onDismiss={() => {
              setBerhasil(false)
              simpanRef.current?.focus()
            }}
          >
            Berlaku untuk backup berikutnya: {tujuanBackup.find((item) => item.id === tersimpan.tujuanId)?.nama},{" "}
            {frekuensiMeta[tersimpan.frekuensi].label.toLowerCase()},{" "}
            {enkripsiMeta[tersimpan.enkripsi].label.toLowerCase()}.
          </Notice>
        ) : null}
      </form>
    </SectionCard>
  )
}
