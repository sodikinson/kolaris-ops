import * as React from "react"
import {
  DetailItem,
  DetailList,
  Field,
  Notice,
  SectionCard,
} from "@/components/data"
import { Input } from "@/components/ui/input"
import { formatHariTanggal } from "@/lib/format"
import {
  pekanBerikut,
  type DrafLaporan,
  type GalatPeriode,
  type MasukanPeriode,
} from "@/lib/laporan"
import { labelRentang, tanggalDariKunci } from "@/lib/tanggal"

export default function LangkahPeriode({
  draf,
  masukan,
  galat,
  sinyalFokus,
  onMasukan,
}: {
  draf: DrafLaporan
  masukan: MasukanPeriode
  galat: GalatPeriode
  sinyalFokus: number
  onMasukan: (masukan: MasukanPeriode) => void
}) {
  const koreksi = draf.dasarRevisi !== null
  const wadahRef = React.useRef<HTMLDivElement>(null)
  const tidakValid = Boolean(galat.mulai || galat.selesai)

  React.useEffect(() => {
    if (sinyalFokus === 0) return
    wadahRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [sinyalFokus])

  const periode = draf.periode
  const berikut = pekanBerikut(periode)

  return (
    <SectionCard
      title="1. Periode laporan"
      headingLevel={3}
      description="Periode dihitung dalam zona waktu WIB (Asia/Jakarta)."
      divider
    >
      <div className="flex flex-col gap-5">
        {koreksi ? (
          <p className="text-small text-muted-foreground">
            Periode laporan final tidak berubah pada revisi. Untuk periode lain,
            buat laporan baru.
          </p>
        ) : (
          <div ref={wadahRef} className="flex flex-col gap-4">
            <div className="grid max-w-xl grid-cols-2 gap-4">
              <Field label="Tanggal mulai" error={galat.mulai}>
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    value={masukan.mulai}
                    onChange={(e) => onMasukan({ ...masukan, mulai: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Tanggal selesai" error={galat.selesai}>
                {(control) => (
                  <Input
                    {...control}
                    type="date"
                    value={masukan.selesai}
                    onChange={(e) => onMasukan({ ...masukan, selesai: e.target.value })}
                  />
                )}
              </Field>
            </div>
            {tidakValid ? (
              <Notice tone="warning" title="Periode belum diubah">
                Laporan masih memakai {labelRentang(periode.mulai, periode.selesai)}.
                Perbaiki tanggal di atas sebelum pindah ke langkah lain.
              </Notice>
            ) : null}
          </div>
        )}
        <DetailList columns={3}>
          <DetailItem label="Rentang">{labelRentang(periode.mulai, periode.selesai)}</DetailItem>
          <DetailItem label="Mulai">{formatHariTanggal(tanggalDariKunci(periode.mulai))}</DetailItem>
          <DetailItem label="Selesai">{formatHariTanggal(tanggalDariKunci(periode.selesai))}</DetailItem>
          <DetailItem label="ID snapshot">
            <span className="font-mono">{draf.id}</span>
            {koreksi ? null : (
              <span className="block text-small text-muted-foreground">
                ID tetap sama walau periode digeser.
              </span>
            )}
          </DetailItem>
          <DetailItem label="Revisi yang akan dibuat">
            Revisi {draf.revisi}
            {draf.dasarRevisi !== null ? ` (koreksi atas revisi ${draf.dasarRevisi})` : ""}
          </DetailItem>
          <DetailItem label="Komitmen minggu depan">
            {labelRentang(berikut.mulai, berikut.selesai)}
          </DetailItem>
        </DetailList>
      </div>
    </SectionCard>
  )
}
