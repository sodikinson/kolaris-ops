import type { RefObject } from "react"
import { Field } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  labelTanggal,
  rentangHariIni,
  rentangMingguIni,
  rentangTerbalik,
  type RentangTanggal,
} from "@/lib/actions"
import { labelRentang, parseTanggalInput } from "@/lib/tanggal"

export interface NilaiTanggal {
  dari: string
  sampai: string
}

export function rentangDari({ dari, sampai }: NilaiTanggal): RentangTanggal {
  return { dari: parseTanggalInput(dari), sampai: parseTanggalInput(sampai) }
}

const tidakSah = (nilai: string) =>
  nilai !== "" && parseTanggalInput(nilai) === null

function ringkasan({ dari, sampai }: RentangTanggal) {
  if (dari && sampai) return `Follow-up ${labelRentang(dari, sampai)}`
  if (dari) return `Follow-up mulai ${labelTanggal(dari)}`
  if (sampai) return `Follow-up sampai ${labelTanggal(sampai)}`
  return null
}

export function FilterTanggal({
  nilai,
  hariIni,
  dariRef,
  onUbah,
}: {
  nilai: NilaiTanggal
  hariIni: string
  dariRef: RefObject<HTMLInputElement | null>
  onUbah: (nilai: NilaiTanggal) => void
}) {
  const rentang = rentangDari(nilai)
  const terbalik = rentangTerbalik(rentang)
  const hariIniRentang = rentangHariIni(hariIni)
  const pekanIni = rentangMingguIni(hariIni)
  const sama = (target: RentangTanggal) =>
    rentang.dari === target.dari && rentang.sampai === target.sampai
  const pilih = (target: RentangTanggal) =>
    onUbah(
      sama(target)
        ? { dari: "", sampai: "" }
        : { dari: target.dari ?? "", sampai: target.sampai ?? "" },
    )
  const teks = terbalik ? "Filter tanggal belum dipakai." : ringkasan(rentang)

  return (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-2 px-0.5">
      <Field
        label="Follow-up dari"
        className="w-40"
        error={tidakSah(nilai.dari) ? "Tanggal tidak valid." : undefined}
      >
        {(control) => (
          <Input
            {...control}
            ref={dariRef}
            type="date"
            value={nilai.dari}
            onChange={(event) => onUbah({ ...nilai, dari: event.target.value })}
            className="h-8 bg-card"
          />
        )}
      </Field>
      <Field
        label="Follow-up sampai"
        className="w-40"
        error={
          tidakSah(nilai.sampai)
            ? "Tanggal tidak valid."
            : terbalik
              ? "Lebih awal dari tanggal mulai."
              : undefined
        }
      >
        {(control) => (
          <Input
            {...control}
            type="date"
            value={nilai.sampai}
            onChange={(event) =>
              onUbah({ ...nilai, sampai: event.target.value })
            }
            className="h-8 bg-card"
          />
        )}
      </Field>
      <div className="mt-6 flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={sama(hariIniRentang)}
          className={
            sama(hariIniRentang) ? "border-brand-strong bg-accent" : undefined
          }
          onClick={() => pilih(hariIniRentang)}
        >
          Hari ini
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={sama(pekanIni)}
          className={
            sama(pekanIni) ? "border-brand-strong bg-accent" : undefined
          }
          onClick={() => pilih(pekanIni)}
        >
          Minggu ini
        </Button>
        {nilai.dari || nilai.sampai ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onUbah({ dari: "", sampai: "" })
              dariRef.current?.focus()
            }}
          >
            Hapus tanggal
          </Button>
        ) : null}
      </div>
      {teks ? (
        <p
          className="mt-6 flex h-8 items-center text-small text-muted-foreground"
          role="status"
        >
          {teks}
        </p>
      ) : null}
    </div>
  )
}
