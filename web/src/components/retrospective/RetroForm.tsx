import * as React from "react"
import { Field, Notice, SectionCard, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import type { BagianForm, Bukti, FormRetro } from "@/fixtures/retro"
import { formatTanggalJam } from "@/lib/format"
import { buktiMeta, formSama, urutanBukti } from "@/lib/retro"
import BuktiBadge from "./BuktiBadge"
import { TEKS_MODE_CONTOH } from "./bantu"

const bagian: { kunci: BagianForm; judul: string; petunjuk: string }[] = [
  { kunci: "pencapaian", judul: "Pencapaian", petunjuk: "Hasil yang tercapai minggu ini." },
  { kunci: "kendala", judul: "Kendala", petunjuk: "Hambatan dan apa yang menahannya." },
  { kunci: "feedbackManajemen", judul: "Feedback terhadap manajemen", petunjuk: "Masukan tim untuk Ari dan manajemen." },
  { kunci: "pembelajaran", judul: "Pembelajaran", petunjuk: "Apa yang akan dilakukan berbeda." },
  { kunci: "prioritasBerikutnya", judul: "Prioritas minggu berikutnya", petunjuk: "Hal yang harus selesai lebih dulu." },
  { kunci: "bantuanDiminta", judul: "Bantuan yang diminta", petunjuk: "Keputusan atau dukungan yang dibutuhkan dari Ari." },
]

export interface RetroFormProps {
  rentang: string
  nilai: FormRetro
  tersimpan: FormRetro
  disimpanPada: string | null
  sekarang: Date
  onUbah: (nilai: FormRetro) => void
  onSimpan: () => void
  index?: number
}

export default function RetroForm({
  rentang,
  nilai,
  tersimpan,
  disimpanPada,
  sekarang,
  onUbah,
  onSimpan,
  index,
}: RetroFormProps) {
  const [pesan, setPesan] = React.useState<{
    tone: "success" | "info"
    judul: string
    isi: string
  } | null>(null)
  const simpanRef = React.useRef<HTMLButtonElement>(null)
  const berubah = !formSama(nilai, tersimpan)

  const ubahTeks = (kunci: BagianForm, teks: string) => {
    setPesan(null)
    onUbah({ ...nilai, [kunci]: { ...nilai[kunci], teks } })
  }
  const ubahBukti = (kunci: BagianForm, bukti: Bukti) => {
    setPesan(null)
    onUbah({ ...nilai, [kunci]: { ...nilai[kunci], bukti } })
  }

  const simpan = () => {
    if (!berubah) {
      setPesan((lama) =>
        lama?.tone === "success"
          ? lama
          : {
              tone: "info",
              judul: "Tidak ada perubahan",
              isi: disimpanPada
                ? `Retro ${rentang} sama dengan yang disimpan ${formatTanggalJam(disimpanPada)}.`
                : `Retro ${rentang} masih kosong, belum ada yang disimpan.`,
            },
      )
      return
    }
    onSimpan()
    setPesan({
      tone: "success",
      judul: "Retro disimpan",
      isi: `Retro ${rentang} disimpan ${formatTanggalJam(sekarang)}. ${TEKS_MODE_CONTOH}`,
    })
  }

  return (
    <SectionCard
      title="Form retro"
      description="Catat hasil diskusi bersama tim. Tiap bagian diberi label bukti: bukti sumber, catatan manual, atau menunggu konfirmasi."
      divider
      footer={
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
          {berubah ? (
            <ToneBadge tone="warning" dot>
              Belum disimpan
            </ToneBadge>
          ) : null}
          {disimpanPada
            ? `Terakhir disimpan ${formatTanggalJam(disimpanPada)}`
            : "Belum pernah disimpan"}
        </p>
      }
      index={index}
      contentClassName="flex flex-col gap-5"
    >
      {bagian.map(({ kunci, judul, petunjuk }) => (
        <fieldset
          key={kunci}
          className="grid grid-cols-1 gap-x-4 gap-y-3 border-t pt-5 first:border-t-0 first:pt-0 xl:grid-cols-[minmax(0,1fr)_13rem]"
        >
          <legend className="sr-only">{judul}</legend>
          <Field label={judul} hint={petunjuk}>
            {(control) => (
              <Textarea
                {...control}
                value={nilai[kunci].teks}
                onChange={(event) => ubahTeks(kunci, event.target.value)}
                rows={3}
              />
            )}
          </Field>
          <Field label="Label bukti">
            {(control) => (
              <Select
                value={nilai[kunci].bukti}
                onValueChange={(bukti) => ubahBukti(kunci, bukti as Bukti)}
              >
                <SelectTrigger {...control} className="w-full">
                  <SelectValue>
                    <BuktiBadge bukti={nilai[kunci].bukti} />
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {urutanBukti.map((bukti) => (
                    <SelectItem key={bukti} value={bukti}>
                      {buktiMeta[bukti].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        </fieldset>
      ))}
      <div className="flex items-start justify-end gap-4">
        {pesan ? (
          <Notice
            tone={pesan.tone}
            title={pesan.judul}
            className="flex-1"
            onDismiss={() => {
              setPesan(null)
              simpanRef.current?.focus()
            }}
          >
            {pesan.isi}
          </Notice>
        ) : null}
        <Button ref={simpanRef} type="button" onClick={simpan}>
          Simpan retro
        </Button>
      </div>
    </SectionCard>
  )
}
