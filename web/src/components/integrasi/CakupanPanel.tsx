import * as React from "react"
import { Save } from "lucide-react"
import { Field, Notice, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { HARI_INI } from "@/fixtures/clock"
import { formatTanggal } from "@/lib/format"
import {
  namaSumber,
  validasiCakupan,
  type GalatCakupan,
  type PengaturanCakupan,
  type SumberId,
} from "@/lib/integrasi"
import { tanggalDariKunci } from "@/lib/tanggal"
import { Kepala, PesanGalat, jagaFokusField } from "./bersama"
import type { Catatan } from "./state"

export interface ItemCakupan {
  id: string
  label: string
  detail: React.ReactNode
}

const teks: Record<SumberId, { judul: string; legenda: string; satuan: string }> = {
  jira: {
    judul: "Proyek dan histori",
    legenda: "Proyek yang diambil",
    satuan: "proyek",
  },
  pumble: {
    judul: "Channel dan histori",
    legenda: "Channel standup yang diambil",
    satuan: "channel",
  },
}

export default function CakupanPanel({
  sumber,
  item,
  tersimpan,
  terkunci,
  onSimpan,
}: {
  sumber: SumberId
  item: readonly ItemCakupan[]
  tersimpan: PengaturanCakupan
  terkunci: boolean
  onSimpan: (cakupan: PengaturanCakupan) => void
}) {
  const nama = namaSumber[sumber]
  const [dipilih, setDipilih] = React.useState(tersimpan.dipilih)
  const [sejak, setSejak] = React.useState<string>(tersimpan.sejak)
  const [galat, setGalat] = React.useState<GalatCakupan>({})
  const [catatan, setCatatan] = React.useState<Catatan | null>(null)
  const kelompokRef = React.useRef<HTMLFieldSetElement>(null)
  const sejakRef = React.useRef<HTMLInputElement>(null)
  const simpanRef = React.useRef<HTMLButtonElement>(null)

  const kotor =
    sejak !== tersimpan.sejak ||
    dipilih.length !== tersimpan.dipilih.length ||
    dipilih.some((id) => !tersimpan.dipilih.includes(id))

  const ubah = (id: string, centang: boolean) => {
    const berikut = centang
      ? item.map((i) => i.id).filter((x) => x === id || dipilih.includes(x))
      : dipilih.filter((x) => x !== id)
    setDipilih(berikut)
    if (galat.pilihan && berikut.length > 0) {
      setGalat(({ pilihan: _hapus, ...sisa }) => sisa)
    }
  }

  const setGalatSejak = (pesan: string | undefined) =>
    setGalat((sebelumnya) => {
      const { sejak: _lama, ...sisa } = sebelumnya
      return pesan ? { ...sisa, sejak: pesan } : sisa
    })
  const galatSejak = (nilai: string) =>
    validasiCakupan(sumber, dipilih, nilai, HARI_INI).sejak

  const simpan = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (terkunci) return
    const hasil = validasiCakupan(sumber, dipilih, sejak, HARI_INI)
    setGalat(hasil)
    if (hasil.pilihan) return void kelompokRef.current?.querySelector<HTMLElement>("button")?.focus()
    if (hasil.sejak) return void sejakRef.current?.focus()
    onSimpan({ dipilih, sejak })
    setCatatan({
      tone: "success",
      judul: `Cakupan ${nama} disimpan`,
      rincian: `${dipilih.length} ${teks[sumber].satuan} dipilih, histori sejak ${formatTanggal(tanggalDariKunci(sejak))}. Berlaku pada sync berikutnya.`,
    })
  }

  const idGalat = `galat-pilihan-${sumber}`

  return (
    <div
      role="group"
      aria-labelledby={`cakupan-${sumber}`}
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <Kepala
        id={`cakupan-${sumber}`}
        aksi={
          kotor ? (
            <ToneBadge tone="info" dot>
              Belum disimpan
            </ToneBadge>
          ) : null
        }
      >
        {teks[sumber].judul}
      </Kepala>
      <form noValidate onSubmit={simpan} className="flex flex-col gap-3">
        <fieldset
          ref={kelompokRef}
          aria-describedby={galat.pilihan ? idGalat : undefined}
          className="flex min-w-0 flex-col gap-1"
        >
          <legend className="mb-1 text-small font-medium">
            {teks[sumber].legenda}{" "}
            <span className="font-normal text-muted-foreground">
              (hanya membaca)
            </span>
          </legend>
          {item.map((entri) => {
            const id = `cakupan-${sumber}-${entri.id}`
            return (
              <div
                key={entri.id}
                className="flex items-start gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-accent"
              >
                <Checkbox
                  id={id}
                  className="mt-0.5"
                  checked={dipilih.includes(entri.id)}
                  onCheckedChange={(c) => ubah(entri.id, c === true)}
                />
                <Label
                  htmlFor={id}
                  className="min-w-0 flex-1 cursor-pointer flex-col items-start gap-0.5 text-body leading-5 font-normal"
                >
                  <span className="text-foreground">{entri.label}</span>
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-small text-muted-foreground">
                    {entri.detail}
                  </span>
                </Label>
              </div>
            )
          })}
          {galat.pilihan ? (
            <PesanGalat id={idGalat} className="mt-1">
              {galat.pilihan}
            </PesanGalat>
          ) : null}
        </fieldset>

        <Field
          label="Tarik histori sejak"
          hint="Rentang histori awal yang dipilih saat setup. Sync berikutnya melanjutkan dari checkpoint terakhir."
          error={galat.sejak}
        >
          {(control) => (
            <Input
              {...control}
              ref={sejakRef}
              type="date"
              value={sejak}
              max={HARI_INI}
              onChange={(e) => {
                setSejak(e.target.value)
                if (galat.sejak) setGalatSejak(galatSejak(e.target.value))
              }}
              onBlur={() => {
                const pesan = galatSejak(sejak)
                if (pesan) setGalatSejak(pesan)
              }}
            />
          )}
        </Field>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            ref={simpanRef}
            type="submit"
            size="sm"
            variant="outline"
            onMouseDown={jagaFokusField}
            aria-disabled={terkunci || undefined}
            aria-describedby={terkunci ? `kunci-${sumber}` : undefined}
            className="aria-disabled:pointer-events-none aria-disabled:opacity-50"
          >
            <Save aria-hidden="true" />
            Simpan cakupan
          </Button>
          {terkunci ? (
            <span id={`kunci-${sumber}`} className="text-caption text-muted-foreground">
              Dikunci selama sync {nama} berjalan.
            </span>
          ) : null}
        </div>
      </form>

      {catatan ? (
        <Notice
          tone={catatan.tone}
          title={catatan.judul}
          onDismiss={() => {
            setCatatan(null)
            simpanRef.current?.focus()
          }}
        >
          {catatan.rincian}
        </Notice>
      ) : null}
    </div>
  )
}
