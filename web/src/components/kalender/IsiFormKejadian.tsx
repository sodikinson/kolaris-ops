import * as React from "react"
import { Field, Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { formatHariTanggal } from "@/lib/format"
import {
  BATAS_TANGGAL,
  labelPengingat,
  pengingatLewatSebelumMulai,
  pindahKeLampau,
  validasiFormKejadian,
  type Kejadian,
  type NilaiFormKejadian,
  type PerubahanKejadian,
} from "@/lib/kalender"
import { tanggalDariKunci } from "@/lib/tanggal"
import { useGalatForm } from "./useGalatForm"

export default function IsiFormKejadian({
  kejadian,
  sekarang,
  onSimpan,
  onBatal,
}: {
  kejadian: Kejadian
  sekarang: Date
  onSimpan: (perubahan: PerubahanKejadian) => void
  onBatal: () => void
}) {
  const [nilai, setNilai] = React.useState<NilaiFormKejadian>({
    tanggal: kejadian.tanggal,
    jam: kejadian.jam,
    durasi: String(kejadian.durasiMenit),
    lokasi: kejadian.lokasi,
    tautan: kejadian.tautan ?? "",
  })
  const { galat, hasil } = validasiFormKejadian(nilai)
  const form = useGalatForm(galat)

  const ubah = (kolom: keyof NilaiFormKejadian) => ({
    value: nilai[kolom],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setNilai((sebelumnya) => ({ ...sebelumnya, [kolom]: event.target.value })),
    onBlur: () => form.sentuh(kolom),
  })

  return (
    <form
      ref={form.formRef}
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        form.kirim(hasil !== null)
        if (hasil) onSimpan(hasil)
      }}
    >
      <DialogHeader>
        <DialogTitle>Edit pertemuan ini</DialogTitle>
        <DialogDescription>
          {kejadian.judul}, semula{" "}
          {formatHariTanggal(tanggalDariKunci(kejadian.tanggalAsli, kejadian.jam))}.{" "}
          {kejadian.versi.pola.tipe === "sekali"
            ? "Rapat lain tidak berubah. Judul, jenis, dan pengingat tidak bisa diubah di sini; untuk mengoreksinya, batalkan rapat ini lalu tambahkan lagi."
            : "Hanya pertemuan ini yang berubah; rangkaian dan pertemuan lain tetap."}
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Field label="Tanggal" error={form.galat("tanggal")}>
          {(control) => (
            <Input
              {...control}
              type="date"
              min={BATAS_TANGGAL.awal}
              max={BATAS_TANGGAL.akhir}
              autoFocus
              {...ubah("tanggal")}
            />
          )}
        </Field>
        <Field
          label="Jam mulai (WIB)"
          hint="Format 24 jam."
          error={form.galat("jam")}
        >
          {(control) => <Input {...control} type="time" {...ubah("jam")} />}
        </Field>
        <Field label="Durasi (menit)" error={form.galat("durasi")}>
          {(control) => (
            <Input
              {...control}
              type="number"
              inputMode="numeric"
              min={5}
              max={480}
              {...ubah("durasi")}
            />
          )}
        </Field>
        <Field label="Lokasi" error={form.galat("lokasi")}>
          {(control) => <Input {...control} {...ubah("lokasi")} />}
        </Field>
        <Field
          label="Tautan rapat"
          hint="Opsional bila lokasi diisi."
          error={form.galat("tautan")}
          className="col-span-2"
        >
          {(control) => (
            <Input
              {...control}
              type="url"
              inputMode="url"
              placeholder="https://"
              {...ubah("tautan")}
            />
          )}
        </Field>
      </div>

      {hasil && pindahKeLampau(kejadian, hasil, sekarang) ? (
        <Notice tone="warning" title="Waktu baru sudah lewat">
          Pertemuan ini langsung tercatat sudah selesai dan tidak bisa
          dibatalkan lagi. Pilih waktu yang belum lewat bila rapatnya masih
          akan berlangsung.
        </Notice>
      ) : null}

      {hasil &&
      pengingatLewatSebelumMulai(
        { mulai: tanggalDariKunci(hasil.tanggal, hasil.jam), pengingatMenit: kejadian.pengingatMenit },
        sekarang,
      ) ? (
        <Notice tone="warning" title="Waktu pengingat sudah lewat">
          Pengingat {labelPengingat(kejadian.pengingatMenit).toLowerCase()} untuk waktu baru
          sudah lewat, jadi tidak akan berbunyi.
        </Notice>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onBatal}>
          Batal
        </Button>
        <Button type="submit">Simpan perubahan</Button>
      </DialogFooter>
    </form>
  )
}
