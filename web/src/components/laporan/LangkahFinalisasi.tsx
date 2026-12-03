import * as React from "react"
import { Lock } from "lucide-react"
import {
  DetailItem,
  DetailList,
  Notice,
  SectionCard,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatHariTanggal } from "@/lib/format"
import {
  periksaFinalisasi,
  terpilih,
  type DrafLaporan,
  type MasalahDraf,
  type ProgresLaporan,
} from "@/lib/laporan"
import { labelRentang, tanggalDariKunci } from "@/lib/tanggal"

const NAMA_LANGKAH: Record<MasalahDraf["langkah"], string> = {
  1: "Periode",
  2: "Review data",
  3: "Narasi",
  4: "Item untuk Holding",
}

function DaftarMasalah({
  judul,
  tone,
  masalah,
  onBuka,
}: {
  judul: string
  tone: "danger" | "warning"
  masalah: readonly MasalahDraf[]
  onBuka: (langkah: number) => void
}) {
  if (masalah.length === 0) return null
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-body font-semibold text-foreground">
        {judul} ({masalah.length})
      </h4>
      <ul className="divide-y rounded-lg border">
        {masalah.map((m, i) => (
          <li key={i} className="flex items-start gap-3 px-4 py-3">
            <ToneBadge tone={tone} dot className="mt-0.5">
              {tone === "danger" ? "Perlu diperbaiki" : "Peringatan"}
            </ToneBadge>
            <p className="min-w-0 flex-1 text-small text-foreground">{m.pesan}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0"
              onClick={() => onBuka(m.langkah)}
            >
              Ke langkah {m.langkah}: {NAMA_LANGKAH[m.langkah]}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function LangkahFinalisasi({
  draf,
  progresDasar,
  onLangkah,
  onFinalkan,
}: {
  draf: DrafLaporan
  progresDasar: readonly ProgresLaporan[] | undefined
  onLangkah: (langkah: number) => void
  onFinalkan: () => void
}) {
  const [terbuka, setTerbuka] = React.useState(false)
  const pemicuRef = React.useRef<HTMLButtonElement>(null)
  const { galat, peringatan } = periksaFinalisasi(draf, progresDasar)
  const pilihan = terpilih(draf)
  const siap = galat.length === 0
  const periode = labelRentang(draf.periode.mulai, draf.periode.selesai)
  const nomorRevisi = `revisi ${draf.revisi}`

  return (
    <SectionCard
      title="5. Finalisasi"
      headingLevel={3}
      description="Periksa ringkasan di bawah, lalu kunci laporan sebagai snapshot."
      divider
    >
      <div className="flex flex-col gap-grid">
        <DaftarMasalah
          judul="Perlu diperbaiki sebelum finalisasi"
          tone="danger"
          masalah={galat}
          onBuka={onLangkah}
        />
        <DaftarMasalah
          judul="Peringatan data"
          tone="warning"
          masalah={peringatan}
          onBuka={onLangkah}
        />
        {galat.length === 0 && peringatan.length === 0 ? (
          <Notice tone="success" title="Semua pemeriksaan lolos">
            Tidak ada hal yang perlu diperbaiki sebelum finalisasi.
          </Notice>
        ) : null}

        <div className="flex flex-col gap-3">
          <h4 className="text-body font-semibold text-foreground">Isi snapshot</h4>
          <DetailList columns={3}>
            <DetailItem label="ID snapshot">
              <span className="font-mono">{draf.id}</span>
            </DetailItem>
            <DetailItem label="Revisi">
              Revisi {draf.revisi}
              {draf.dasarRevisi !== null ? ` (koreksi atas revisi ${draf.dasarRevisi})` : ""}
            </DetailItem>
            <DetailItem label="Periode (WIB)">{periode}</DetailItem>
            <DetailItem label="Item untuk Holding">
              {pilihan.aksi.length} dari {draf.aksi.length}
            </DetailItem>
            <DetailItem label="Blocker">
              {pilihan.blocker.length} dari {draf.blocker.length}
            </DetailItem>
            <DetailItem label="Keputusan yang diminta">
              {pilihan.keputusan.length} dari {draf.keputusan.length}
            </DetailItem>
            <DetailItem label="Detail coaching">
              {draf.publikasi.detailCoaching ? "Disertakan" : "Tidak disertakan"}
            </DetailItem>
            <DetailItem label="Dokumen HR">
              {draf.publikasi.dokumenHr ? "Disertakan" : "Tidak disertakan"}
            </DetailItem>
          </DetailList>
        </div>

        <Notice tone="info" title="Setelah difinalisasi, laporan terkunci">
          Perubahan berikutnya harus lewat revisi baru. Revisi sebelumnya tetap
          bisa dibaca dan angkanya tidak berubah walau data sumber berubah.
        </Notice>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            ref={pemicuRef}
            type="button"
            disabled={!siap}
            aria-describedby={siap ? undefined : "finalisasi-tertahan"}
            onClick={() => setTerbuka(true)}
          >
            <Lock />
            Finalisasi laporan…
          </Button>
          {siap ? null : (
            <p id="finalisasi-tertahan" className="text-small text-muted-foreground">
              Perbaiki {galat.length} hal di atas untuk membuka tombol ini.
            </p>
          )}
        </div>
      </div>

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent
          className="sm:max-w-xl"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            pemicuRef.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>Finalisasi laporan pekan {periode}?</DialogTitle>
            <DialogDescription>
              Isi laporan dikunci sebagai snapshot {draf.id} {nomorRevisi}.
              Setelah ini perubahan hanya lewat revisi baru; {nomorRevisi} tidak
              bisa diubah lagi.
            </DialogDescription>
          </DialogHeader>
          <DetailList columns={2}>
            <DetailItem label="ID snapshot">
              <span className="font-mono">{draf.id}</span>
            </DetailItem>
            <DetailItem label="Revisi">Revisi {draf.revisi}</DetailItem>
            <DetailItem label="Periode mulai">
              {formatHariTanggal(tanggalDariKunci(draf.periode.mulai))}
            </DetailItem>
            <DetailItem label="Periode selesai">
              {formatHariTanggal(tanggalDariKunci(draf.periode.selesai))}
            </DetailItem>
          </DetailList>
          {peringatan.length > 0 ? (
            <Notice tone="warning" title={`${peringatan.length} peringatan data ikut tercatat`}>
              <ul className="mt-1 list-disc pl-4">
                {peringatan.map((m, i) => (
                  <li key={i}>{m.pesan}</li>
                ))}
              </ul>
            </Notice>
          ) : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Batal
              </Button>
            </DialogClose>
            <Button
              type="button"
              onClick={() => {
                setTerbuka(false)
                onFinalkan()
              }}
            >
              Finalisasi sebagai {nomorRevisi}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SectionCard>
  )
}
