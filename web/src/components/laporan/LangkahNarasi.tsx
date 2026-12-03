import * as React from "react"
import { Field, SectionCard } from "@/components/data"
import { Textarea } from "@/components/ui/textarea"
import { formatAngka } from "@/lib/format"
import {
  BATAS_TEKS,
  terpilih,
  type DrafLaporan,
} from "@/lib/laporan"

const hitung = (teks: string, batas: number) =>
  `${formatAngka(Array.from(teks).length)} dari ${formatAngka(batas)} karakter.`

export default function LangkahNarasi({
  draf,
  tampilkanGalat,
  onUbah,
}: {
  draf: DrafLaporan
  tampilkanGalat: boolean
  onUbah: (draf: DrafLaporan) => void
}) {
  const [tersentuh, setTersentuh] = React.useState<Record<string, boolean>>({})
  const sentuh = (kunci: string) => setTersentuh((t) => ({ ...t, [kunci]: true }))
  const terlihat = (kunci: string) => tampilkanGalat || tersentuh[kunci] === true
  const dipilih = new Set(terpilih(draf).blocker.map((b) => b.id))

  const ringkasanKosong = draf.ringkasanEksekutif.trim() === ""

  return (
    <SectionCard
      title="3. Narasi"
      headingLevel={3}
      description="Teks ini disalin ke snapshot dan menjadi isi slide. Teks panjang otomatis dibagi ke beberapa slide."
      divider
    >
      <div className="flex max-w-3xl flex-col gap-6">
        <Field
          label="Ringkasan eksekutif (wajib)"
          hint={hitung(draf.ringkasanEksekutif, BATAS_TEKS.ringkasan)}
          error={
            terlihat("ringkasan") && ringkasanKosong
              ? "Ringkasan eksekutif wajib diisi."
              : undefined
          }
        >
          {(control) => (
            <Textarea
              {...control}
              rows={8}
              maxLength={BATAS_TEKS.ringkasan}
              value={draf.ringkasanEksekutif}
              onChange={(e) => onUbah({ ...draf, ringkasanEksekutif: e.target.value })}
              onBlur={() => sentuh("ringkasan")}
            />
          )}
        </Field>

        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="mb-3 text-body font-semibold text-foreground">
            Narasi per proyek (opsional)
          </legend>
          {draf.progres.map((p) => (
            <Field
              key={p.projectId}
              label={p.proyek}
              hint={hitung(p.narasi, BATAS_TEKS.narasi)}
            >
              {(control) => (
                <Textarea
                  {...control}
                  rows={2}
                  maxLength={BATAS_TEKS.narasi}
                  value={p.narasi}
                  onChange={(e) =>
                    onUbah({
                      ...draf,
                      progres: draf.progres.map((x) =>
                        x.projectId === p.projectId ? { ...x, narasi: e.target.value } : x,
                      ),
                    })
                  }
                />
              )}
            </Field>
          ))}
        </fieldset>

        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="mb-3 text-body font-semibold text-foreground">
            Dampak blocker
          </legend>
          {draf.blocker.length === 0 ? (
            <p className="text-small text-muted-foreground">
              Tidak ada blocker aktif pada periode ini.
            </p>
          ) : null}
          {draf.blocker.map((b) => {
            const wajib = dipilih.has(b.id)
            const kosong = b.dampak.trim() === ""
            return (
              <Field
                key={b.id}
                label={`${b.key} · ${b.judul}${wajib ? " (wajib)" : ""}`}
                hint={
                  wajib
                    ? hitung(b.dampak, BATAS_TEKS.dampak)
                    : `Tidak dipilih untuk Holding, dampak opsional. ${hitung(b.dampak, BATAS_TEKS.dampak)}`
                }
                error={
                  terlihat(b.id) && wajib && kosong
                    ? `Tulis dampak ${b.key} bagi proyek atau jadwal.`
                    : undefined
                }
              >
                {(control) => (
                  <Textarea
                    {...control}
                    rows={2}
                    maxLength={BATAS_TEKS.dampak}
                    value={b.dampak}
                    onChange={(e) =>
                      onUbah({
                        ...draf,
                        blocker: draf.blocker.map((x) =>
                          x.id === b.id ? { ...x, dampak: e.target.value } : x,
                        ),
                      })
                    }
                    onBlur={() => sentuh(b.id)}
                  />
                )}
              </Field>
            )
          })}
        </fieldset>
      </div>
    </SectionCard>
  )
}
