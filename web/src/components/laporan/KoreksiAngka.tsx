import * as React from "react"
import { Field, SectionCard, ToneBadge } from "@/components/data"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { formatAngka } from "@/lib/format"
import {
  BATAS_TEKS,
  perubahanProgres,
  ubahProgres,
  validasiProgres,
  type DrafLaporan,
  type MasukanProgres,
  type ProgresLaporan,
  type SumberLaporan,
} from "@/lib/laporan"
import { StempelSumber } from "./DaftarSumber"

const awal = (p: ProgresLaporan): MasukanProgres => ({
  pembilang: String(p.pembilang),
  penyebut: String(p.penyebut),
})

export default function KoreksiAngka({
  draf,
  progresDasar,
  sumber,
  tampilkanGalat,
  onUbah,
}: {
  draf: DrafLaporan
  progresDasar: readonly ProgresLaporan[]
  sumber: SumberLaporan | undefined
  tampilkanGalat: boolean
  onUbah: (draf: DrafLaporan) => void
}) {
  const [masukan, setMasukan] = React.useState<Record<string, MasukanProgres>>(
    () => Object.fromEntries(draf.progres.map((p) => [p.projectId, awal(p)])),
  )
  const [alasanTersentuh, setAlasanTersentuh] = React.useState(false)
  const perubahan = perubahanProgres(progresDasar, draf.progres)
  const berubah = new Map(perubahan.map((x) => [x.projectId, x]))
  const alasanKosong = draf.alasanKoreksi.trim() === ""

  const ubah = (projectId: string, baru: MasukanProgres) => {
    setMasukan((sekarang) => ({ ...sekarang, [projectId]: baru }))
    const { nilai } = validasiProgres(baru)
    if (nilai) onUbah(ubahProgres(draf, projectId, nilai))
  }

  return (
    <SectionCard
      headingLevel={3}
      title="Koreksi angka progres"
      description={`Isi hanya bila hasil awal yang dikonfirmasi berubah sejak revisi ${draf.dasarRevisi}. Angka yang diubah di sini dicatat sebagai koreksi manual dengan alasannya.`}
      divider
      footer={<StempelSumber sumber={sumber} />}
    >
      <div className="flex max-w-3xl flex-col gap-5">
        {draf.progres.map((p) => {
          const m = masukan[p.projectId] ?? awal(p)
          const { galat } = validasiProgres(m)
          const asal = berubah.get(p.projectId)
          return (
            <fieldset key={p.projectId} className="flex min-w-0 flex-col gap-3">
              <legend className="mb-1 text-body font-semibold text-foreground">
                {p.proyek}
                {asal ? (
                  <ToneBadge tone="info" dot className="ml-2 align-middle">
                    Diubah dari {formatAngka(asal.dari.pembilang)} dari{" "}
                    {formatAngka(asal.dari.penyebut)}
                  </ToneBadge>
                ) : null}
              </legend>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Komitmen terpenuhi" error={galat.pembilang}>
                  {(control) => (
                    <Input
                      {...control}
                      inputMode="numeric"
                      autoComplete="off"
                      value={m.pembilang}
                      onChange={(e) => ubah(p.projectId, { ...m, pembilang: e.target.value })}
                    />
                  )}
                </Field>
                <Field label="Komitmen awal" error={galat.penyebut}>
                  {(control) => (
                    <Input
                      {...control}
                      inputMode="numeric"
                      autoComplete="off"
                      value={m.penyebut}
                      onChange={(e) => ubah(p.projectId, { ...m, penyebut: e.target.value })}
                    />
                  )}
                </Field>
              </div>
            </fieldset>
          )
        })}

        {perubahan.length > 0 ? (
          <Field
            label="Alasan koreksi angka (wajib)"
            hint={`${formatAngka(Array.from(draf.alasanKoreksi).length)} dari ${formatAngka(BATAS_TEKS.alasan)} karakter. Alasan ikut tersimpan di snapshot dan ekspor.`}
            error={
              (tampilkanGalat || alasanTersentuh) && alasanKosong
                ? "Tulis alasan angka progres dikoreksi."
                : undefined
            }
          >
            {(control) => (
              <Textarea
                {...control}
                rows={3}
                maxLength={BATAS_TEKS.alasan}
                value={draf.alasanKoreksi}
                onChange={(e) => onUbah({ ...draf, alasanKoreksi: e.target.value })}
                onBlur={() => setAlasanTersentuh(true)}
              />
            )}
          </Field>
        ) : (
          <p className="text-small text-muted-foreground">
            Angka progres sama dengan revisi {draf.dasarRevisi}. Kolom alasan
            muncul setelah ada angka yang diubah.
          </p>
        )}
      </div>
    </SectionCard>
  )
}
