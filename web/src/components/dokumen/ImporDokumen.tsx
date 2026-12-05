import * as React from "react"
import { LoaderCircle } from "lucide-react"
import { DetailItem, DetailList, Field, Notice, RadioCard } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import type { Dokumen } from "@/fixtures/documents"
import {
  buatDokumen,
  formatUkuran,
  periksaImpor,
  sha256Hex,
  tambahVersi,
  validasiMetadata,
  type BerkasImpor,
  type BidangMetadata,
  type HasilPeriksaImpor,
  type MetadataMentah,
} from "@/lib/dokumen"
import { jenisDariNamaFile } from "@/lib/viewer"
import { daftarAction, setelahFokusPindah, type AksiData } from "./bersama"
import { FormMetadata, type GalatMetadata } from "./FormMetadata"

const labelJenis = {
  pdf: "PDF",
  spreadsheet: "Spreadsheet",
  presentasi: "Presentasi",
  lainnya: "Format lain",
} as const

type Tahap =
  | { jenis: "kosong" }
  | { jenis: "menghitung" }
  | { jenis: "galat"; pesan: string }
  | { jenis: "siap"; berkas: BerkasImpor; hasil: HasilPeriksaImpor }

type Pilihan = "versi-baru" | "terpisah"

export interface HasilImpor {
  jenis: "baru" | "versi"
  dokumen: Dokumen
  berkas: BerkasImpor
}

interface Props {
  daftar: readonly Dokumen[]
  hariIni: string
  sekarang: string
  action: AksiData
  saatKotor: (kotor: boolean) => void
  saatBatal: () => void
  saatBukaDokumen: (id: string) => void
  saatSelesai: (hasil: HasilImpor) => void
}

function judulDariNama(nama: string): string {
  const titik = nama.lastIndexOf(".")
  const dasar = (titik > 0 ? nama.slice(0, titik) : nama)
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
  return dasar === "" ? "" : dasar.charAt(0).toUpperCase() + dasar.slice(1)
}

export function ImporDokumen({
  daftar,
  hariIni,
  sekarang,
  action,
  saatKotor,
  saatBatal,
  saatBukaDokumen,
  saatSelesai,
}: Props) {
  const [tahap, setTahap] = React.useState<Tahap>({ jenis: "kosong" })
  const [pilihan, setPilihan] = React.useState<Pilihan>("versi-baru")
  const [nilai, setNilai] = React.useState<MetadataMentah>({
    judul: "",
    kategori: "lainnya",
    nomor: "",
    tanggal: hariIni,
    pihak: "",
    projectId: null,
    picId: null,
    rapatId: null,
    actionKeys: "",
  })
  const [galat, setGalat] = React.useState<GalatMetadata>({})
  const formRef = React.useRef<HTMLFormElement>(null)
  const urlRef = React.useRef<string | null>(null)
  const dipakaiRef = React.useRef(false)
  const urutanRef = React.useRef(0)
  const radioId = React.useId()
  const kunciAction = daftarAction(action) ?? []

  const adaYangDibuang = tahap.jenis === "siap" && tahap.hasil.jenis !== "duplikat"
  React.useEffect(() => saatKotor(adaYangDibuang), [adaYangDibuang, saatKotor])

  React.useEffect(
    () => () => {
      urutanRef.current++
      if (urlRef.current && !dipakaiRef.current) URL.revokeObjectURL(urlRef.current)
    },
    [],
  )

  const pilihFile = async (file: File | undefined) => {
    const urutan = ++urutanRef.current
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setGalat({})
    if (!file) {
      setTahap({ jenis: "kosong" })
      return
    }
    setTahap({ jenis: "menghitung" })
    try {
      const sha256 = await sha256Hex(await file.arrayBuffer())
      if (urutan !== urutanRef.current) return
      const src = URL.createObjectURL(file)
      urlRef.current = src
      const berkas: BerkasImpor = {
        namaFile: file.name,
        ukuranByte: file.size,
        sha256,
        src,
        jenis: jenisDariNamaFile(file.name),
      }
      setNilai((lama) => ({ ...lama, judul: judulDariNama(file.name) }))
      setPilihan("versi-baru")
      setTahap({ jenis: "siap", berkas, hasil: periksaImpor(berkas, daftar) })
    } catch {
      if (urutan !== urutanRef.current) return
      setTahap({
        jenis: "galat",
        pesan:
          "File tidak bisa dibaca atau checksum gagal dihitung. Pilih file lain atau coba lagi.",
      })
    }
  }

  const periksaBidang = (bidang: BidangMetadata) => {
    const hasil = validasiMetadata(nilai, kunciAction)
    setelahFokusPindah(() =>
      setGalat((lama) => ({ ...lama, [bidang]: hasil.ok ? undefined : hasil.galat[bidang] })),
    )
  }

  const kirim = (event: React.SubmitEvent) => {
    event.preventDefault()
    if (dipakaiRef.current || tahap.jenis !== "siap" || tahap.hasil.jenis === "duplikat") return
    const { berkas, hasil } = tahap

    if (hasil.jenis === "nama-sama" && pilihan === "versi-baru") {
      dipakaiRef.current = true
      saatSelesai({
        jenis: "versi",
        dokumen: tambahVersi(hasil.dokumen, berkas, sekarang),
        berkas,
      })
      return
    }

    const periksa = validasiMetadata(nilai, kunciAction)
    if (!periksa.ok) {
      setGalat(periksa.galat)
      requestAnimationFrame(() =>
        formRef.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      )
      return
    }
    dipakaiRef.current = true
    saatSelesai({
      jenis: "baru",
      dokumen: buatDokumen(daftar, periksa.nilai, berkas, sekarang),
      berkas,
    })
  }

  const siap = tahap.jenis === "siap" ? tahap : null
  const hasil = siap?.hasil ?? null
  const perluForm =
    hasil !== null &&
    (hasil.jenis === "baru" ||
      (hasil.jenis === "nama-sama" && pilihan === "terpisah"))
  const bisaKirim =
    hasil !== null && (hasil.jenis === "baru" || hasil.jenis === "nama-sama")

  return (
    <>
      <DialogHeader>
        <DialogTitle>Impor dokumen</DialogTitle>
        <DialogDescription>
          Pilih satu file dari komputer. Checksum SHA-256 dihitung di browser
          dan isi file tidak dikirim ke mana pun.
        </DialogDescription>
      </DialogHeader>

      <form
        ref={formRef}
        onSubmit={kirim}
        noValidate
        className="flex flex-col gap-4"
      >
        <Notice tone="info" title="Impor menyalin file asli ke arsip terkelola">
          Setelah disalin, memindahkan atau menghapus file di folder asal tidak
          memengaruhi salinan di arsip. Penyalinan dilakukan server lokal pada
          tahap berikutnya; sekarang file hanya bisa dilihat selama sesi ini.
        </Notice>

        <Field label="File dokumen" hint="Format apa pun. PDF, spreadsheet, dan presentasi bisa dipratinjau.">
          {(kontrol) => (
            <Input
              {...kontrol}
              type="file"
              onChange={(e) => void pilihFile(e.target.files?.[0])}
            />
          )}
        </Field>

        {tahap.jenis === "menghitung" ? (
          <p
            role="status"
            className="flex items-center gap-2 text-small text-muted-foreground"
          >
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            Menghitung checksum SHA-256 dan memeriksa arsip…
          </p>
        ) : null}

        {tahap.jenis === "galat" ? (
          <Notice tone="danger" title="File tidak bisa diperiksa">
            {tahap.pesan}
          </Notice>
        ) : null}

        {siap ? (
          <>
            <DetailList columns={2} className="rounded-lg bg-muted p-3">
              <DetailItem label="Nama file">{siap.berkas.namaFile}</DetailItem>
              <DetailItem label="Ukuran dan jenis">
                {formatUkuran(siap.berkas.ukuranByte)} · {labelJenis[siap.berkas.jenis]}
              </DetailItem>
              <DetailItem label="Checksum SHA-256" className="col-span-2">
                <span className="font-mono text-small break-all">
                  {siap.berkas.sha256}
                </span>
              </DetailItem>
            </DetailList>

            {hasil?.jenis === "duplikat" ? (
              <Notice
                tone="warning"
                title="File ini sudah ada di arsip"
                action={
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => saatBukaDokumen(hasil.dokumen.id)}
                  >
                    Buka dokumen
                  </Button>
                }
              >
                Isinya identik dengan versi {hasil.versi.nomor} dokumen “
                {hasil.dokumen.judul}” ({hasil.versi.namaFile}). Tidak ada salinan
                baru yang dibuat.
              </Notice>
            ) : null}

            {hasil?.jenis === "nama-sama" ? (
              <>
                <Notice tone="info" title="Nama file sama, isi berbeda">
                  “{siap.berkas.namaFile}” sudah ada sebagai versi{" "}
                  {hasil.versi.nomor} dokumen “{hasil.dokumen.judul}”, tetapi
                  isinya berbeda. Pilih cara menyimpannya.
                </Notice>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-1 text-small font-medium">
                    Cara menyimpan
                  </legend>
                  {(
                    [
                      {
                        nilai: "versi-baru",
                        judul: "Simpan sebagai versi baru",
                        isi: `Menjadi versi ${Math.max(...hasil.dokumen.versi.map((v) => v.nomor)) + 1} dari “${hasil.dokumen.judul}”. Versi sebelumnya tetap ada.`,
                      },
                      {
                        nilai: "terpisah",
                        judul: "Simpan sebagai dokumen terpisah",
                        isi: "Dokumen baru dengan metadata sendiri. Dokumen yang ada tidak berubah.",
                      },
                    ] as const
                  ).map((opsi) => (
                    <RadioCard
                      key={opsi.nilai}
                      name={radioId}
                      value={opsi.nilai}
                      checked={pilihan === opsi.nilai}
                      onChange={() => setPilihan(opsi.nilai)}
                    >
                      <span className="text-body font-medium">{opsi.judul}</span>
                      <span className="text-small text-muted-foreground">
                        {opsi.isi}
                      </span>
                    </RadioCard>
                  ))}
                </fieldset>
              </>
            ) : null}

            {hasil?.jenis === "baru" ? (
              <Notice tone="success" title="File belum ada di arsip">
                Lengkapi metadata berikut agar dokumen mudah dicari.
              </Notice>
            ) : null}

            {siap.berkas.jenis === "presentasi" ? (
              <p className="text-small text-muted-foreground">
                Pratinjau presentasi dibuat lewat LibreOffice oleh server lokal
                pada tahap berikutnya. Sampai saat itu dokumen tampil dengan
                pilihan unduh file asli.
              </p>
            ) : siap.berkas.jenis === "lainnya" ? (
              <p className="text-small text-muted-foreground">
                Format ini belum didukung pratinjau. File asli tetap tersimpan
                dan bisa diunduh.
              </p>
            ) : null}

            {perluForm ? (
              <FormMetadata
                nilai={nilai}
                galat={galat}
                action={action}
                saatUbah={(p) => setNilai((lama) => ({ ...lama, ...p }))}
                saatBlur={periksaBidang}
              />
            ) : null}
          </>
        ) : null}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={saatBatal}>
            {hasil?.jenis === "duplikat" ? "Tutup" : "Batal"}
          </Button>
          {bisaKirim ? (
            <Button type="submit">
              {hasil?.jenis === "nama-sama" && pilihan === "versi-baru"
                ? "Simpan sebagai versi baru"
                : "Impor dokumen"}
            </Button>
          ) : (
            <Button type="submit" disabled>
              Impor dokumen
            </Button>
          )}
        </DialogFooter>
      </form>
    </>
  )
}
