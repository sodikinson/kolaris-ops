import * as React from "react"
import { Notice, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  bedaBaris,
  bidangBerubah,
  uraiCatatan,
  type BidangCatatan,
  type PilihanKonflik,
} from "@/lib/dokumen"
import { formatTanggalJam } from "@/lib/format"
import { toneClasses } from "@/lib/status"
import { cn } from "@/lib/utils"

export const labelBidang: Record<BidangCatatan, string> = {
  judul: "Judul",
  tanggal: "Tanggal",
  keputusan: "Keputusan",
  alasan: "Alasan",
  pic: "PIC",
  sumber: "Sumber",
  isi: "Isi catatan",
}

interface Props {
  path: string
  isiAplikasi: string
  isiFolder: string
  diindeksPada: string
  saatTunda: () => void
  saatPilih: (pilihan: PilihanKonflik) => void
}

function PanelBerkas({
  judul,
  baris,
  jenisBeda,
}: {
  judul: string
  baris: { teks: string; berubah: boolean }[]
  jenisBeda: "hapus" | "tambah"
}) {
  const id = React.useId()
  const kelas = jenisBeda === "hapus" ? toneClasses.danger : toneClasses.success
  return (
    <section className="flex min-w-0 flex-col gap-2" aria-labelledby={id}>
      <h3 id={id} className="text-card-title">
        {judul}
      </h3>
      <div
        role="region"
        tabIndex={0}
        aria-label={`Isi file: ${judul}`}
        className="max-h-72 overflow-y-auto rounded-lg border bg-muted py-2 font-mono text-small"
      >
        <ol>
          {baris.map((b, i) => (
            <li
              key={i}
              className={cn(
                "flex gap-2 px-2",
                b.berubah && [kelas.soft, kelas.fg],
              )}
            >
              <span aria-hidden="true" className="w-3 shrink-0 select-none">
                {b.berubah ? (jenisBeda === "hapus" ? "−" : "+") : ""}
              </span>
              {b.berubah ? (
                <span className="sr-only">
                  {jenisBeda === "hapus" ? "Baris dihapus: " : "Baris ditambah: "}
                </span>
              ) : null}
              <span className="min-w-0 whitespace-pre-wrap break-words">
                {b.teks === "" ? " " : b.teks}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function KonflikCatatan({
  path,
  isiAplikasi,
  isiFolder,
  diindeksPada,
  saatTunda,
  saatPilih,
}: Props) {
  const [timpa, setTimpa] = React.useState(false)
  const timpaRef = React.useRef<HTMLButtonElement>(null)
  const beda = bedaBaris(isiAplikasi, isiFolder)
  const kiri = beda
    .filter((b) => b.jenis !== "tambah")
    .map((b) => ({ teks: b.teks, berubah: b.jenis === "hapus" }))
  const kanan = beda
    .filter((b) => b.jenis !== "hapus")
    .map((b) => ({ teks: b.teks, berubah: b.jenis === "tambah" }))

  const lama = uraiCatatan(isiAplikasi)
  const baru = uraiCatatan(isiFolder)
  const bidang = lama.ok && baru.ok ? bidangBerubah(lama.catatan, baru.catatan) : null

  return (
    <>
      <DialogHeader>
        <DialogTitle>Catatan diubah di luar aplikasi</DialogTitle>
        <DialogDescription>
          <span className="font-mono">{path}</span> berbeda dari versi di indeks
          (diindeks {formatTanggalJam(diindeksPada)}). Belum ada yang ditimpa;
          pilih versi yang dipakai.
        </DialogDescription>
      </DialogHeader>

      {bidang ? (
        <p className="flex flex-wrap items-center gap-2 text-small">
          {bidang.length > 0
            ? "Bagian yang berubah:"
            : "Tidak ada bidang catatan yang berubah; hanya format file yang berbeda."}
          {bidang.map((b) => (
            <ToneBadge key={b} tone="warning">
              {labelBidang[b]}
            </ToneBadge>
          ))}
        </p>
      ) : (
        <Notice tone="warning" title="Front matter tidak terbaca di salah satu versi">
          {!lama.ok ? `Di aplikasi: ${lama.alasan} ` : ""}
          {!baru.ok ? `Di folder: ${baru.alasan}` : ""}
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <PanelBerkas judul="Versi di aplikasi (indeks)" baris={kiri} jenisBeda="hapus" />
        <PanelBerkas judul="Versi di folder (diubah di luar)" baris={kanan} jenisBeda="tambah" />
      </div>

      <DialogFooter className="sm:flex-wrap">
        <Button type="button" variant="outline" onClick={saatTunda}>
          Tunda keputusan
        </Button>
        <Button
          ref={timpaRef}
          type="button"
          variant="outline"
          onClick={() => setTimpa(true)}
        >
          Pertahankan versi aplikasi
        </Button>
        <Button type="button" onClick={() => saatPilih("pakai-folder")}>
          Pakai versi di folder
        </Button>
      </DialogFooter>

      <Dialog open={timpa} onOpenChange={setTimpa}>
        <DialogContent
          className="sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (timpaRef.current?.isConnected) timpaRef.current.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Timpa file di folder?</DialogTitle>
            <DialogDescription>
              File <span className="font-mono">{path}</span> diganti dengan
              versi di aplikasi, jadi perubahan dari editor lain di file itu
              hilang. Penulisan file dilakukan server lokal; di mode contoh
              hanya disimulasikan di memori.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTimpa(false)}>
              Kembali
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setTimpa(false)
                saatPilih("pakai-aplikasi")
              }}
            >
              Timpa file di folder
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
