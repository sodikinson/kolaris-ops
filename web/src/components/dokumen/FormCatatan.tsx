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
import { Textarea } from "@/components/ui/textarea"
import { people } from "@/fixtures/people"
import {
  BATAS_CATATAN,
  catatanSama,
  FOLDER_CATATAN,
  selaraskanIsian,
  validasiCatatan,
  type BidangCatatan,
  type CatatanMentah,
  type CatatanUrai,
  type GalatCatatan,
  type HasilSimpanCatatan,
} from "@/lib/dokumen"
import { formatAngka } from "@/lib/format"
import { setelahFokusPindah } from "./bersama"
import { labelBidang } from "./KonflikCatatan"

const TANPA = "tanpa"

type Blok = Exclude<HasilSimpanCatatan, { ok: true } | { alasan: "galat" }>

interface Props {
  id: string | null
  path: string | null
  dasar: CatatanMentah
  konflik: readonly string[]
  tidakBisaDisunting: string | null
  saatKotor: (kotor: boolean) => void
  saatBatal: () => void
  saatSimpan: (
    id: string | undefined,
    catatan: CatatanUrai,
  ) => Promise<HasilSimpanCatatan>
  saatTinjauKonflik: (path: string, pemicu: HTMLElement) => void
}

function PesanBlok({
  blok,
  konflik,
  selaras,
  saatTinjau,
}: {
  blok: Blok
  konflik: readonly string[]
  selaras: BidangCatatan[] | null
  saatTinjau: (path: string, pemicu: HTMLElement) => void
}) {
  if (blok.alasan === "konflik") {
    return konflik.includes(blok.path) ? (
      <Notice
        tone="warning"
        title="File di folder sudah berubah, catatan belum disimpan"
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(e) => saatTinjau(blok.path, e.currentTarget)}
          >
            Tinjau perubahan
          </Button>
        }
      >
        <span className="font-mono">{blok.path}</span> berbeda dari versi di
        indeks. Tidak ada file yang ditimpa dan isian Anda tetap di formulir
        ini. Pilih versi yang dipakai, lalu simpan lagi.
      </Notice>
    ) : (
      <Notice tone="info" title="Konflik sudah diselesaikan, catatan belum disimpan">
        {selaras ? (
          <>
            Bidang yang tidak Anda ubah sudah memakai isi file di folder.{" "}
            {selaras.length > 0
              ? `Perubahan Anda pada ${selaras.map((b) => labelBidang[b]).join(", ")} akan menggantikan isi file di folder saat disimpan. `
              : null}
          </>
        ) : (
          "Isian Anda masih di formulir ini. "
        )}
        Periksa, lalu tekan Simpan catatan untuk menulisnya ke file.
      </Notice>
    )
  }
  if (blok.alasan === "hilang") {
    return (
      <Notice tone="warning" title="File tidak ada di folder, catatan belum disimpan">
        <span className="font-mono">{blok.path}</span> tidak ditemukan, jadi
        catatan tidak bisa disimpan dari formulir ini. Isian di sini tidak
        bisa dipertahankan: kembalikan file ke folder lewat editor lain, tutup
        formulir ini dengan Buang isian, tekan Segarkan, lalu ketik ulang
        perubahan Anda.
      </Notice>
    )
  }
  return (
    <Notice tone="danger" title="Catatan tidak bisa disunting lewat formulir">
      {blok.pesan} Tutup formulir ini, perbaiki file di folder lewat editor
      lain, lalu tekan Segarkan.
    </Notice>
  )
}

export function FormCatatan({
  id,
  path,
  dasar,
  konflik,
  tidakBisaDisunting,
  saatKotor,
  saatBatal,
  saatSimpan,
  saatTinjauKonflik,
}: Props) {
  const [nilai, setNilai] = React.useState(dasar)
  const [galat, setGalat] = React.useState<GalatCatatan>({})
  const [blok, setBlok] = React.useState<Blok | null>(null)
  const [selaras, setSelaras] = React.useState<BidangCatatan[] | null>(null)
  const formRef = React.useRef<HTMLFormElement>(null)
  const blokRef = React.useRef<HTMLDivElement>(null)
  const kirimRef = React.useRef(false)
  const dasarRef = React.useRef(dasar)

  const kotor = (Object.keys(dasar) as (keyof CatatanMentah)[]).some(
    (k) => nilai[k] !== dasar[k],
  )
  React.useEffect(() => saatKotor(kotor), [kotor, saatKotor])

  React.useEffect(() => {
    const lama = dasarRef.current
    if (dasar === lama) return
    dasarRef.current = dasar
    if (blok?.alasan !== "konflik") return
    const hasil = selaraskanIsian(nilai, lama, dasar)
    setNilai(hasil.nilai)
    setSelaras(hasil.menggantikan)
  }, [dasar, blok, nilai])

  const ubah = (perubahan: Partial<CatatanMentah>) =>
    setNilai((lama) => ({ ...lama, ...perubahan }))

  const periksa = (bidang: BidangCatatan) => {
    const hasil = validasiCatatan(nilai)
    setelahFokusPindah(() =>
      setGalat((lama) => ({ ...lama, [bidang]: hasil.ok ? undefined : hasil.galat[bidang] })),
    )
  }

  const fokusGalat = () =>
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
    )

  const kirim = async (event: React.SubmitEvent) => {
    event.preventDefault()
    if (kirimRef.current) return
    kirimRef.current = true
    if (id && (!kotor || catatanSama(dasar, nilai))) {
      saatKotor(false)
      saatBatal()
      return
    }
    const hasil = validasiCatatan(nilai)
    if (!hasil.ok) {
      kirimRef.current = false
      setGalat(hasil.galat)
      fokusGalat()
      return
    }
    setGalat({})
    setBlok(null)
    setSelaras(null)
    const simpan = await saatSimpan(id ?? undefined, hasil.catatan)
    if (simpan.ok) return
    kirimRef.current = false
    if (simpan.alasan === "galat") {
      setGalat(simpan.galat)
      fokusGalat()
      return
    }
    setBlok(simpan)
    requestAnimationFrame(() =>
      (blokRef.current?.querySelector<HTMLElement>("button") ?? blokRef.current)?.focus(),
    )
  }

  const blokTampil: Blok | null =
    id && path && tidakBisaDisunting
      ? { ok: false, alasan: "tidak-terbaca", path, pesan: tidakBisaDisunting }
      : blok
  const selesai = blokTampil?.alasan === "konflik" && !konflik.includes(blokTampil.path)
  const pesanBlok = blokTampil ? (
    <div
      ref={blokRef}
      tabIndex={-1}
      data-blok-catatan
      className="rounded-lg"
    >
      <PesanBlok blok={blokTampil} konflik={konflik} selaras={selaras} saatTinjau={saatTinjauKonflik} />
    </div>
  ) : null

  const picLain = nilai.pic !== "" && !people.some((p) => p.id === nilai.pic)

  return (
    <>
      <DialogHeader>
        <DialogTitle>{id ? "Sunting catatan" : "Catatan baru"}</DialogTitle>
        <DialogDescription>
          {path ? (
            <>
              File Markdown <span className="font-mono">{path}</span>. Id dan
              path tidak berubah saat menyunting.
            </>
          ) : (
            <>
              Disimpan sebagai file Markdown di{" "}
              <span className="font-mono">{FOLDER_CATATAN}/</span>, dengan nama
              dari tanggal dan judul.
            </>
          )}
        </DialogDescription>
      </DialogHeader>

      <form
        ref={formRef}
        noValidate
        onSubmit={kirim}
        className="flex flex-col gap-4"
      >
        {selesai ? null : pesanBlok}

        <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
          <Field
            label="Judul catatan"
            error={galat.judul}
            hint={`Wajib. Satu baris, maksimal ${BATAS_CATATAN.judul} karakter.`}
            className="sm:col-span-2"
          >
            {(kontrol) => (
              <Input
                {...kontrol}
                value={nilai.judul}
                autoComplete="off"
                onChange={(e) => ubah({ judul: e.target.value })}
                onBlur={() => periksa("judul")}
              />
            )}
          </Field>

          <Field label="Tanggal" error={galat.tanggal}>
            {(kontrol) => (
              <Input
                {...kontrol}
                type="date"
                value={nilai.tanggal}
                onChange={(e) => ubah({ tanggal: e.target.value })}
                onBlur={() => periksa("tanggal")}
              />
            )}
          </Field>

          <Field label="PIC" error={galat.pic} hint="Penanggung jawab keputusan. Opsional.">
            {(kontrol) => (
              <Select
                value={nilai.pic === "" ? TANPA : nilai.pic}
                onValueChange={(v) => ubah({ pic: v === TANPA ? "" : v })}
              >
                <SelectTrigger {...kontrol} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={TANPA}>Tanpa PIC</SelectItem>
                  {people.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.nama}
                    </SelectItem>
                  ))}
                  {picLain ? <SelectItem value={nilai.pic}>{nilai.pic}</SelectItem> : null}
                </SelectContent>
              </Select>
            )}
          </Field>

          <Field
            label="Keputusan"
            error={galat.keputusan}
            hint={`Wajib. Satu baris, maksimal ${BATAS_CATATAN.keputusan} karakter.`}
            className="sm:col-span-2"
          >
            {(kontrol) => (
              <Input
                {...kontrol}
                value={nilai.keputusan}
                autoComplete="off"
                onChange={(e) => ubah({ keputusan: e.target.value })}
                onBlur={() => periksa("keputusan")}
              />
            )}
          </Field>

          <Field
            label="Alasan"
            error={galat.alasan}
            hint={`Opsional. Satu baris, maksimal ${BATAS_CATATAN.alasan} karakter.`}
            className="sm:col-span-2"
          >
            {(kontrol) => (
              <Input
                {...kontrol}
                value={nilai.alasan}
                autoComplete="off"
                onChange={(e) => ubah({ alasan: e.target.value })}
                onBlur={() => periksa("alasan")}
              />
            )}
          </Field>

          <Field
            label="Sumber"
            error={galat.sumber}
            hint="Pisahkan dengan koma atau titik koma. Id dokumen (d01), action (a01), laporan (lap-2026-11-27), dan rapat (m1) menjadi tautan. Opsional."
            className="sm:col-span-2"
          >
            {(kontrol) => (
              <Input
                {...kontrol}
                value={nilai.sumber}
                autoComplete="off"
                className="font-mono"
                onChange={(e) => ubah({ sumber: e.target.value })}
                onBlur={() => periksa("sumber")}
              />
            )}
          </Field>

          <Field
            label="Isi catatan (Markdown)"
            error={galat.isi}
            hint={`Opsional. Maksimal ${formatAngka(BATAS_CATATAN.isi)} karakter.`}
            className="sm:col-span-2"
          >
            {(kontrol) => (
              <Textarea
                {...kontrol}
                value={nilai.isi}
                rows={5}
                className="max-h-72 min-h-28 font-mono"
                onChange={(e) => ubah({ isi: e.target.value })}
                onBlur={() => periksa("isi")}
              />
            )}
          </Field>
        </div>

        {selesai ? pesanBlok : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={saatBatal}>
            Batal
          </Button>
          <Button type="submit" data-simpan-catatan>
            Simpan catatan
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}
