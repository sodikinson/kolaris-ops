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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatHariTanggal, formatJam } from "@/lib/format"
import {
  BATAS_TANGGAL,
  jenisRapatLabel,
  namaHari,
  nilaiFormSeri,
  opsiPengingat,
  pertemuanBerikutnya,
  pisahPengecualian,
  statusSeri,
  terapkanSeri,
  urutanLabel,
  validasiFormSeri,
  type KolomFormSeri,
  type MeetingSeries,
  type NilaiFormSeri,
  type NilaiSeri,
  type PengecualianPertemuan,
  type UrutanHari,
} from "@/lib/kalender"
import { kunciWib, tanggalDariKunci } from "@/lib/tanggal"
import { useGalatForm } from "./useGalatForm"

const TANPA_PENGINGAT = "tanpa"

const opsiPola = [
  { nilai: "mingguan", label: "Mingguan, hari tertentu" },
  { nilai: "siklus", label: "Siklus sprint, tiap N hari" },
  { nilai: "bulanan-tanggal", label: "Bulanan, tanggal tetap" },
  { nilai: "bulanan-urutan", label: "Bulanan, urutan hari" },
]

function PilihHari({
  label,
  nilai,
  galat,
  onUbah,
}: {
  label: string
  nilai: string
  galat: string | undefined
  onUbah: (nilai: string) => void
}) {
  return (
    <Field label={label} error={galat}>
      {(control) => (
        <Select value={nilai} onValueChange={onUbah}>
          <SelectTrigger {...control} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {namaHari.map((nama, indeks) => (
              <SelectItem key={nama} value={String(indeks + 1)}>
                {nama}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Field>
  )
}

export default function IsiFormSeri({
  seri,
  pengecualian,
  sekarang,
  onSimpan,
  onBatal,
}: {
  seri: MeetingSeries
  pengecualian: readonly PengecualianPertemuan[]
  sekarang: Date
  onSimpan: (nilai: NilaiSeri) => void
  onBatal: () => void
}) {
  const status = statusSeri(seri)
  const [nilai, setNilai] = React.useState<NilaiFormSeri>(() => nilaiFormSeri(seri))
  const { galat, hasil } = validasiFormSeri(nilai)
  const form = useGalatForm<KolomFormSeri>(galat)

  const set = (kolom: KolomFormSeri, isi: string) =>
    setNilai((sebelumnya) => ({ ...sebelumnya, [kolom]: isi }))
  const input = (kolom: KolomFormSeri) => ({
    value: nilai[kolom],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      set(kolom, event.target.value),
    onBlur: () => form.sentuh(kolom),
  })
  const pilih = (kolom: KolomFormSeri) => (isi: string) => {
    set(kolom, isi)
    form.sentuh(kolom)
  }

  const terapan = hasil ? terapkanSeri(seri, hasil, sekarang, pengecualian) : null
  const { sisa, terbuang } = terapan
    ? pisahPengecualian(terapan, pengecualian)
    : { sisa: pengecualian, terbuang: [] }
  const pratinjau = terapan
    ? pertemuanBerikutnya(terapan, sisa, kunciWib(sekarang), 3)
    : []
  const judulDialog =
    status === "belum-dikonfirmasi"
      ? `Konfirmasi jadwal ${seri.judul}`
      : `Edit rangkaian ${seri.judul}`
  const uraian =
    status === "belum-dikonfirmasi"
      ? "Template ini belum aktif. Tetapkan jam dan pola; setelah dikonfirmasi, pertemuannya muncul di kalender, agenda, pengingat, dan ekspor ICS."
      : "Perubahan berlaku untuk pertemuan yang belum berlangsung. Pertemuan yang sudah berlangsung tidak berubah. Pertemuan yang diubah atau dibatalkan satu per satu tetap, kecuali tanggalnya tidak cocok lagi dengan pola baru."
  const labelSimpan =
    status === "belum-dikonfirmasi"
      ? "Konfirmasi jadwal"
      : status === "nonaktif"
        ? "Simpan dan aktifkan"
        : "Simpan perubahan rangkaian"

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
        <DialogTitle>{judulDialog}</DialogTitle>
        <DialogDescription>
          {jenisRapatLabel[seri.jenis]}. {uraian}
        </DialogDescription>
      </DialogHeader>

      <div className="grid grid-cols-2 gap-x-4 gap-y-4">
        <Field label="Judul rapat" error={form.galat("judul")} className="col-span-2">
          {(control) => <Input {...control} autoFocus {...input("judul")} />}
        </Field>

        <Field label="Pola pengulangan" error={form.galat("tipePola")}>
          {(control) => (
            <Select value={nilai.tipePola} onValueChange={pilih("tipePola")}>
              <SelectTrigger {...control} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opsiPola.map((opsi) => (
                  <SelectItem key={opsi.nilai} value={opsi.nilai}>
                    {opsi.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>

        {nilai.tipePola === "mingguan" ? (
          <PilihHari
            label="Hari"
            nilai={nilai.hariMingguan}
            galat={form.galat("hariMingguan")}
            onUbah={pilih("hariMingguan")}
          />
        ) : null}

        {nilai.tipePola === "siklus" ? (
          <Field
            label="Siklus (hari)"
            hint="Mis. 14 untuk sprint dua minggu."
            error={form.galat("hariSiklus")}
          >
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="numeric"
                min={1}
                max={90}
                {...input("hariSiklus")}
              />
            )}
          </Field>
        ) : null}

        {nilai.tipePola === "bulanan-tanggal" ? (
          <Field
            label="Tanggal tiap bulan"
            hint="1 sampai 28. Untuk akhir bulan pakai hari terakhir."
            error={form.galat("tanggalBulanan")}
          >
            {(control) => (
              <Input
                {...control}
                type="number"
                inputMode="numeric"
                min={1}
                max={28}
                {...input("tanggalBulanan")}
              />
            )}
          </Field>
        ) : null}

        {nilai.tipePola === "bulanan-urutan" ? (
          <>
            <Field label="Urutan dalam bulan" error={form.galat("urutan")}>
              {(control) => (
                <Select value={nilai.urutan} onValueChange={pilih("urutan")}>
                  <SelectTrigger {...control} className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {([1, 2, 3, 4, -1] as UrutanHari[]).map((urutan) => (
                      <SelectItem key={urutan} value={String(urutan)}>
                        {urutanLabel[urutan][0]?.toUpperCase()}
                        {urutanLabel[urutan].slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Field>
            <PilihHari
              label="Hari"
              nilai={nilai.hariUrutan}
              galat={form.galat("hariUrutan")}
              onUbah={pilih("hariUrutan")}
            />
          </>
        ) : null}

        <Field
          label={
            nilai.tipePola === "siklus"
              ? "Pertemuan pertama (awal siklus)"
              : "Berlaku mulai"
          }
          hint={
            status === "belum-dikonfirmasi"
              ? undefined
              : "Pertemuan yang sudah berlangsung tidak berubah."
          }
          error={form.galat("mulai")}
        >
          {(control) => (
            <Input
              {...control}
              type="date"
              min={BATAS_TANGGAL.awal}
              max={BATAS_TANGGAL.akhir}
              {...input("mulai")}
            />
          )}
        </Field>
        <Field
          label="Jam mulai (WIB)"
          hint="Format 24 jam."
          error={form.galat("jam")}
        >
          {(control) => <Input {...control} type="time" {...input("jam")} />}
        </Field>
        <Field label="Durasi (menit)" error={form.galat("durasi")}>
          {(control) => (
            <Input
              {...control}
              type="number"
              inputMode="numeric"
              min={5}
              max={480}
              {...input("durasi")}
            />
          )}
        </Field>
        <Field label="Pengingat" error={form.galat("pengingat")}>
          {(control) => (
            <Select
              value={nilai.pengingat === "" ? TANPA_PENGINGAT : nilai.pengingat}
              onValueChange={(isi) =>
                pilih("pengingat")(isi === TANPA_PENGINGAT ? "" : isi)
              }
            >
              <SelectTrigger {...control} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opsiPengingat.map((opsi) => (
                  <SelectItem
                    key={opsi.menit ?? TANPA_PENGINGAT}
                    value={opsi.menit === null ? TANPA_PENGINGAT : String(opsi.menit)}
                  >
                    {opsi.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        <Field label="Lokasi" error={form.galat("lokasi")}>
          {(control) => <Input {...control} {...input("lokasi")} />}
        </Field>
        <Field
          label="Tautan rapat"
          hint="Opsional bila lokasi diisi."
          error={form.galat("tautan")}
        >
          {(control) => (
            <Input
              {...control}
              type="url"
              inputMode="url"
              placeholder="https://"
              {...input("tautan")}
            />
          )}
        </Field>
      </div>

      <div className="rounded-lg bg-muted p-3">
        <p className="text-caption text-muted-foreground">
          Pratinjau tiga pertemuan berikutnya
        </p>
        {hasil ? (
          pratinjau.length > 0 ? (
            <ul className="mt-1 flex flex-col gap-0.5 text-small tabular-nums">
              {pratinjau.map((item) => (
                <li key={item.id}>
                  {formatHariTanggal(item.mulai)} · {formatJam(item.mulai)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-small text-muted-foreground">
              Belum ada pertemuan dalam 13 bulan ke depan dengan pola ini.
            </p>
          )
        ) : (
          <p className="mt-1 text-small text-muted-foreground">
            Lengkapi isian yang bertanda galat untuk melihat pratinjau.
          </p>
        )}
      </div>

      {terbuang.length > 0 ? (
        <Notice
          tone="warning"
          title={`${terbuang.length} pengecualian akan dibuang`}
        >
          Tanggalnya tidak cocok lagi dengan pola baru:{" "}
          {terbuang
            .map(
              (item) =>
                `${item.jenis === "batal" ? "dibatalkan" : "diubah"} ${formatHariTanggal(tanggalDariKunci(item.tanggalAsli))}`,
            )
            .join(", ")}
          . Pertemuan itu mengikuti pola baru. Perubahan bisa diurungkan setelah
          disimpan.
        </Notice>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onBatal}>
          Batal
        </Button>
        <Button type="submit">{labelSimpan}</Button>
      </DialogFooter>
    </form>
  )
}
