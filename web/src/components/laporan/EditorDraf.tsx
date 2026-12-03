import * as React from "react"
import { ArrowLeft, ArrowRight, Trash2 } from "lucide-react"
import { DetailItem, DetailList, Stepper, ToneBadge } from "@/components/data"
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
import {
  periodeLaporan,
  periksaFinalisasi,
  progresDasarDraf,
  statusLangkahDraf,
  ubahPeriode,
  validasiPeriode,
  type DataLive,
  type DrafLaporan,
  type Laporan,
  type MasukanPeriode,
} from "@/lib/laporan"
import { labelRentang } from "@/lib/tanggal"
import KepalaLaporan from "./KepalaLaporan"
import LangkahFinalisasi from "./LangkahFinalisasi"
import LangkahItem from "./LangkahItem"
import LangkahNarasi from "./LangkahNarasi"
import LangkahPeriode from "./LangkahPeriode"
import LangkahReview from "./LangkahReview"

const JUDUL_LANGKAH = [
  "Periode",
  "Review data",
  "Narasi",
  "Item untuk Holding",
  "Finalisasi",
] as const

export default function EditorDraf({
  laporan,
  semua,
  live,
  langkah,
  onLangkah,
  onUbah,
  onFinalkan,
  onBuang,
  onKembali,
  headingRef,
}: {
  laporan: Laporan
  semua: readonly Laporan[]
  live: DataLive
  langkah: number
  onLangkah: (langkah: number) => void
  onUbah: (draf: DrafLaporan) => void
  onFinalkan: () => void
  onBuang: () => void
  onKembali: () => void
  headingRef: React.Ref<HTMLHeadingElement>
}) {
  const draf = laporan.draf as DrafLaporan
  const [dikunjungi, setDikunjungi] = React.useState<ReadonlySet<number>>(
    () => new Set([langkah]),
  )
  React.useEffect(() => {
    setDikunjungi((sebelumnya) =>
      sebelumnya.has(langkah) ? sebelumnya : new Set([...sebelumnya, langkah]),
    )
  }, [langkah])

  const [masukan, setMasukan] = React.useState<MasukanPeriode>(() => ({
    mulai: draf.periode.mulai,
    selesai: draf.periode.selesai,
  }))
  const [sinyalFokusPeriode, setSinyalFokusPeriode] = React.useState(0)
  const [tampilGalat, setTampilGalat] = React.useState(false)
  const [dialogBuang, setDialogBuang] = React.useState(false)
  const pemicuBuangRef = React.useRef<HTMLButtonElement>(null)

  const lain = semua
    .filter((l) => l.id !== draf.id)
    .map((l) => ({ id: l.id, periode: periodeLaporan(l) }))
  const galatPeriode = validasiPeriode(masukan, lain)
  const periodeValid = !galatPeriode.mulai && !galatPeriode.selesai

  const ubahMasukan = (baru: MasukanPeriode) => {
    setMasukan(baru)
    const hasil = validasiPeriode(baru, lain)
    if (!hasil.mulai && !hasil.selesai) onUbah(ubahPeriode(draf, baru, live))
  }

  const panelRef = React.useRef<HTMLElement>(null)
  const fokusPanel = React.useRef(false)
  const fokusMasalah = React.useRef(false)
  const pindah = (nomor: number) => {
    if (langkah === 1 && nomor !== 1 && !periodeValid) {
      setSinyalFokusPeriode((n) => n + 1)
      return
    }
    fokusPanel.current = true
    onLangkah(nomor)
  }
  const bukaMasalah = (nomor: number) => {
    setTampilGalat(true)
    fokusMasalah.current = true
    pindah(nomor)
  }
  React.useEffect(() => {
    if (!fokusPanel.current) return
    fokusPanel.current = false
    const panel = panelRef.current
    const salah = fokusMasalah.current
      ? panel?.querySelector<HTMLElement>('[aria-invalid="true"]')
      : null
    fokusMasalah.current = false
    if (salah) {
      salah.focus()
    } else {
      panel?.focus({ preventScroll: true })
      panel?.scrollIntoView({ block: "start" })
    }
  }, [langkah])

  const progresDasar = progresDasarDraf(laporan)
  const { galat } = periksaFinalisasi(draf, progresDasar)
  const statusLangkah = (nomor: number) =>
    statusLangkahDraf(nomor, langkah, dikunjungi, galat)

  const koreksi = draf.dasarRevisi !== null

  return (
    <div className="flex flex-col gap-grid">
      <KepalaLaporan
        judul={`${koreksi ? "Draf revisi" : "Draf laporan"} pekan ${labelRentang(draf.periode.mulai, draf.periode.selesai)}`}
        headingRef={headingRef}
        onKembali={onKembali}
        actions={
          <Button
            ref={pemicuBuangRef}
            type="button"
            variant="outline"
            onClick={() => setDialogBuang(true)}
          >
            <Trash2 />
            Buang draf
          </Button>
        }
        meta={
          <>
            <span className="font-mono">{draf.id}</span>
            <ToneBadge tone="info" dot>
              Draf
            </ToneBadge>
            <span>
              Revisi {draf.revisi}
              {koreksi ? ` · koreksi atas revisi ${draf.dasarRevisi}` : ""}
            </span>
            <span>Perubahan tersimpan otomatis selama halaman terbuka.</span>
          </>
        }
      />

      <Stepper
        ariaLabel="Langkah penyusunan laporan"
        onSelect={(index) => pindah(index + 1)}
        items={JUDUL_LANGKAH.map((judul, i) => ({
          id: judul,
          label: judul,
          status: statusLangkah(i + 1),
          caption: statusLangkah(i + 1) === "selesai" ? "Sudah dilihat" : undefined,
        }))}
      />

      <section
        ref={panelRef}
        tabIndex={-1}
        aria-label={`Langkah ${langkah}: ${JUDUL_LANGKAH[langkah - 1]}`}
        className="scroll-mt-20 focus-visible:outline-none!"
      >
        {langkah === 1 ? (
          <LangkahPeriode
            draf={draf}
            masukan={masukan}
            galat={galatPeriode}
            sinyalFokus={sinyalFokusPeriode}
            onMasukan={ubahMasukan}
          />
        ) : null}
        {langkah === 2 ? (
          <LangkahReview
            draf={draf}
            progresDasar={progresDasar}
            tampilkanGalat={tampilGalat}
            onUbah={onUbah}
          />
        ) : null}
        {langkah === 3 ? (
          <LangkahNarasi draf={draf} tampilkanGalat={tampilGalat} onUbah={onUbah} />
        ) : null}
        {langkah === 4 ? <LangkahItem draf={draf} onUbah={onUbah} /> : null}
        {langkah === 5 ? (
          <LangkahFinalisasi
            draf={draf}
            progresDasar={progresDasar}
            onLangkah={bukaMasalah}
            onFinalkan={onFinalkan}
          />
        ) : null}
      </section>

      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="outline"
          disabled={langkah === 1}
          onClick={() => pindah(langkah - 1)}
        >
          <ArrowLeft />
          Sebelumnya
        </Button>
        {langkah < 5 ? (
          <Button type="button" onClick={() => pindah(langkah + 1)}>
            Berikutnya: {JUDUL_LANGKAH[langkah]}
            <ArrowRight />
          </Button>
        ) : null}
      </div>

      <Dialog open={dialogBuang} onOpenChange={setDialogBuang}>
        <DialogContent
          className="sm:max-w-lg"
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            pemicuBuangRef.current?.focus()
          }}
        >
          <DialogHeader>
            <DialogTitle>
              Buang {koreksi ? `draf revisi ${draf.revisi}` : "draf laporan"}?
            </DialogTitle>
            <DialogDescription>
              {koreksi
                ? `Isian di draf revisi ${draf.revisi} hilang. Revisi ${draf.dasarRevisi} tidak berubah dan tetap bisa dibaca.`
                : "Isian di draf ini hilang dan laporan dihapus dari daftar. Belum ada snapshot yang terbentuk."}
            </DialogDescription>
          </DialogHeader>
          <DetailList columns={2}>
            <DetailItem label="ID laporan">
              <span className="font-mono">{draf.id}</span>
            </DetailItem>
            <DetailItem label="Periode (WIB)">
              {labelRentang(draf.periode.mulai, draf.periode.selesai)}
            </DetailItem>
          </DetailList>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                Batal
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setDialogBuang(false)
                onBuang()
              }}
            >
              Buang draf
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
