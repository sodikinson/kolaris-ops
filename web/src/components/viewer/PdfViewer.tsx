import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type SubmitEvent,
  type KeyboardEvent,
} from "react"
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  MoveHorizontal,
  Search,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  TINGKAT_ZOOM,
  cariDiHalaman,
  galatBerpassword,
  parseHalaman,
  persenLebarHalaman,
  zoomBerikutnya,
  type JenisDokumen,
  type Kecocokan,
  type KegagalanViewer,
} from "@/lib/viewer"
import { cn } from "@/lib/utils"
import { ViewerFallback, ViewerGagalMuat, ViewerMemuat } from "./KeadaanViewer"
import { KerangkaViewer } from "./KerangkaViewer"
import { muatPdfjs, type ModulPdfjs } from "./pdfjs"

const SATUAN_CSS = 96 / 72
const JARAK_AREA = 32

const kelasTombolBatas =
  "aria-disabled:cursor-not-allowed aria-disabled:bg-muted aria-disabled:text-muted-foreground aria-disabled:hover:bg-muted aria-disabled:hover:text-muted-foreground"

interface ItemPdf {
  str: string
  hasEOL: boolean
  transform: number[]
  width: number
}

type StatusMuat =
  | { tipe: "memuat" }
  | { tipe: "siap"; dokumen: PDFDocumentProxy; pdfjs: ModulPdfjs }
  | { tipe: "berpassword" }
  | { tipe: "gagal" }

type ModeZoom = { mode: "lebar" } | { mode: "tetap"; persen: number }

type StatusTeks = "menyiapkan" | "ada" | "tanpa-teks"

interface TampilanHalaman {
  lebar: number
  tinggi: number
  skala: number
  transform: number[]
  persen: number
}

interface Kotak {
  kunci: string
  kiri: number
  atas: number
  lebar: number
  tinggi: number
  aktif: boolean
}

export interface PdfViewerProps {
  sumberPdf: string
  srcAsli: string
  namaFile: string
  jenis: JenisDokumen
  pratinjau?: boolean
  className?: string
  onKegagalan?: (kegagalan: KegagalanViewer) => void
}

export function PdfViewer({
  sumberPdf,
  srcAsli,
  namaFile,
  jenis,
  pratinjau = false,
  className,
  onKegagalan,
}: PdfViewerProps) {
  const [status, setStatus] = useState<StatusMuat>({ tipe: "memuat" })
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    let aktif = true
    let tugas: PDFDocumentLoadingTask | undefined
    setStatus({ tipe: "memuat" })

    muatPdfjs()
      .then(async (pdfjs) => {
        if (!aktif) return
        tugas = pdfjs.getDocument({
          url: sumberPdf,
          verbosity: pdfjs.VerbosityLevel.ERRORS,
        })
        const dokumen = await tugas.promise
        if (aktif) setStatus({ tipe: "siap", dokumen, pdfjs })
      })
      .catch((galat: unknown) => {
        if (!aktif) return
        if (galatBerpassword(galat)) {
          setStatus({ tipe: "berpassword" })
          onKegagalan?.("berpassword")
        } else setStatus({ tipe: "gagal" })
      })

    return () => {
      aktif = false
      void tugas?.destroy()
    }
  }, [sumberPdf, percobaan])

  const kerangka = {
    namaFile,
    jenis,
    src: srcAsli,
    pratinjau,
    className,
  }

  if (status.tipe === "berpassword") {
    return (
      <KerangkaViewer {...kerangka} tinggiTetap={false} tanpaUnduh>
        <ViewerFallback alasan="berpassword" src={srcAsli} namaFile={namaFile} />
      </KerangkaViewer>
    )
  }

  if (status.tipe === "gagal") {
    return (
      <KerangkaViewer {...kerangka} tanpaUnduh>
        <ViewerGagalMuat
          src={srcAsli}
          namaFile={namaFile}
          onCobaLagi={() => setPercobaan((n) => n + 1)}
          fokus={percobaan > 0}
        />
      </KerangkaViewer>
    )
  }

  if (status.tipe === "memuat") {
    return (
      <KerangkaViewer {...kerangka}>
        <ViewerMemuat label="Memuat dokumen…" fokus={percobaan > 0} />
      </KerangkaViewer>
    )
  }

  return (
    <KerangkaViewer {...kerangka}>
      <PdfHalaman dokumen={status.dokumen} pdfjs={status.pdfjs} namaFile={namaFile} />
    </KerangkaViewer>
  )
}

function PdfHalaman({
  dokumen,
  pdfjs,
  namaFile,
}: {
  dokumen: PDFDocumentProxy
  pdfjs: ModulPdfjs
  namaFile: string
}) {
  const idHalaman = useId()
  const idGalat = useId()
  const total = dokumen.numPages

  const [halaman, setHalaman] = useState(1)
  const [draft, setDraft] = useState("1")
  const [galatInput, setGalatInput] = useState<string | null>(null)
  const [zoom, setZoom] = useState<ModeZoom>({ mode: "lebar" })
  const [lebarArea, setLebarArea] = useState(0)
  const [tampilan, setTampilan] = useState<TampilanHalaman | null>(null)
  const [galatRender, setGalatRender] = useState(false)

  const [statusTeks, setStatusTeks] = useState<StatusTeks>("menyiapkan")
  const [kueri, setKueri] = useState("")
  const [hasil, setHasil] = useState<Kecocokan[] | null>(null)
  const [kueriHasil, setKueriHasil] = useState("")
  const [indeksAktif, setIndeksAktif] = useState(0)
  const [mencari, setMencari] = useState(false)

  const areaRef = useRef<HTMLDivElement>(null)
  const pemegangKanvasRef = useRef<HTMLDivElement>(null)
  const kotakAktifRef = useRef<HTMLDivElement>(null)
  const teksRef = useRef<Map<number, ItemPdf[]>>(new Map())
  const indeksTeksRef = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    const area = areaRef.current
    if (!area) return
    const baca = () => setLebarArea(Math.floor(area.clientWidth))
    baca()
    const pengamat = new ResizeObserver(baca)
    pengamat.observe(area)
    return () => pengamat.disconnect()
  }, [])

  useEffect(() => {
    setDraft(String(halaman))
    setGalatInput(null)
  }, [halaman])

  useEffect(() => {
    let aktif = true
    const peta = teksRef.current
    setStatusTeks("menyiapkan")

    indeksTeksRef.current = (async () => {
      let adaTeks = false
      for (let nomor = 1; nomor <= dokumen.numPages; nomor++) {
        const page = await dokumen.getPage(nomor)
        const isi = await page.getTextContent()
        if (!aktif) return
        const items: ItemPdf[] = []
        for (const item of isi.items) {
          if (!("str" in item)) continue
          items.push({
            str: item.str,
            hasEOL: item.hasEOL,
            transform: item.transform,
            width: item.width,
          })
          if (item.str.trim() !== "") adaTeks = true
        }
        peta.set(nomor, items)
      }
      setStatusTeks(adaTeks ? "ada" : "tanpa-teks")
    })().catch(() => {
      if (aktif) setStatusTeks("tanpa-teks")
    })

    return () => {
      aktif = false
    }
  }, [dokumen])

  const lebarDipakai = zoom.mode === "lebar" ? lebarArea : 0
  const persenTetap = zoom.mode === "tetap" ? zoom.persen : 0

  useEffect(() => {
    const pemegang = pemegangKanvasRef.current
    if (!pemegang || (zoom.mode === "lebar" && lebarDipakai === 0)) return
    let aktif = true
    let tugas: RenderTask | undefined

    ;(async () => {
      const page = await dokumen.getPage(halaman)
      if (!aktif) return
      const dasar = page.getViewport({ scale: 1 })
      const persen =
        zoom.mode === "lebar"
          ? Math.min(400, Math.max(25, persenLebarHalaman(lebarDipakai - JARAK_AREA, dasar.width)))
          : persenTetap
      const skala = (persen / 100) * SATUAN_CSS
      const rapat = window.devicePixelRatio || 1
      const viewportCss = page.getViewport({ scale: skala })
      const viewportKanvas = page.getViewport({ scale: skala * rapat })

      const kanvas = document.createElement("canvas")
      kanvas.width = Math.floor(viewportKanvas.width)
      kanvas.height = Math.floor(viewportKanvas.height)
      const lebar = Math.floor(viewportCss.width)
      const tinggi = Math.floor(viewportCss.height)
      kanvas.style.width = `${lebar}px`
      kanvas.style.height = `${tinggi}px`
      kanvas.setAttribute("role", "img")
      kanvas.setAttribute("aria-label", `Halaman ${halaman} dari ${total}, ${namaFile}`)

      tugas = page.render({ canvas: kanvas, viewport: viewportKanvas })
      await tugas.promise
      if (!aktif) return
      pemegang.replaceChildren(kanvas)
      setGalatRender(false)
      setTampilan({ lebar, tinggi, skala, transform: viewportCss.transform, persen })
    })().catch((galat: unknown) => {
      const nama = (galat as { name?: string } | null)?.name
      if (aktif && nama !== "RenderingCancelledException") setGalatRender(true)
    })

    return () => {
      aktif = false
      tugas?.cancel()
    }
  }, [dokumen, halaman, total, namaFile, zoom.mode, persenTetap, lebarDipakai])

  const kotak = useMemo<Kotak[]>(() => {
    if (!hasil || !tampilan) return []
    const items = teksRef.current.get(halaman)
    if (!items) return []
    const daftar: Kotak[] = []
    const pengukur = document.createElement("canvas").getContext("2d")
    hasil.forEach((kecocokan, indeks) => {
      if (kecocokan.halaman !== halaman) return
      kecocokan.potongan.forEach((potongan, urutan) => {
        const item = items[potongan.item]
        if (!item || item.str.length === 0) return
        const m = pdfjs.Util.transform(tampilan.transform, item.transform)
        const tinggiHuruf = Math.hypot(m[2], m[3])
        const lebarItem = item.width * tampilan.skala
        let dari = potongan.mulai / item.str.length
        let sampai = potongan.akhir / item.str.length
        if (pengukur) {
          pengukur.font = `${tinggiHuruf}px Helvetica, Arial, sans-serif`
          const penuh = pengukur.measureText(item.str).width
          if (penuh > 0) {
            dari = pengukur.measureText(item.str.slice(0, potongan.mulai)).width / penuh
            sampai = pengukur.measureText(item.str.slice(0, potongan.akhir)).width / penuh
          }
        }
        daftar.push({
          kunci: `${indeks}-${urutan}`,
          kiri: m[4] + lebarItem * dari,
          atas: m[5] - tinggiHuruf * 0.85,
          lebar: lebarItem * (sampai - dari),
          tinggi: tinggiHuruf * 1.05,
          aktif: indeks === indeksAktif,
        })
      })
    })
    return daftar
  }, [hasil, tampilan, halaman, indeksAktif, pdfjs])

  useEffect(() => {
    const area = areaRef.current
    const sorotan = kotakAktifRef.current
    if (!area || !sorotan) return
    const a = area.getBoundingClientRect()
    const s = sorotan.getBoundingClientRect()
    area.scrollTo({
      top: area.scrollTop + (s.top - a.top) - (a.height - s.height) / 2,
      left: area.scrollLeft + (s.left - a.left) - (a.width - s.width) / 2,
    })
  }, [kotak])

  const pindahHalaman = (nomor: number) => {
    if (nomor < 1 || nomor > total) return
    setHalaman(nomor)
    areaRef.current?.scrollTo({ top: 0 })
  }

  const terapkanDraft = () => {
    const nomor = parseHalaman(draft, total)
    if (nomor === null) {
      setGalatInput(`Isi nomor halaman antara 1 dan ${total}.`)
      return
    }
    setGalatInput(null)
    if (nomor !== halaman) pindahHalaman(nomor)
    else setDraft(String(nomor))
  }

  const persenAktif = zoom.mode === "tetap" ? zoom.persen : (tampilan?.persen ?? 100)
  const zoomMin = persenAktif <= TINGKAT_ZOOM[0]
  const zoomMaks = persenAktif >= TINGKAT_ZOOM[TINGKAT_ZOOM.length - 1]
  const ubahZoom = (arah: 1 | -1) => {
    if (arah === 1 ? zoomMaks : zoomMin) return
    setZoom({ mode: "tetap", persen: zoomBerikutnya(persenAktif, arah) })
  }

  const kosongkanHasil = () => {
    setHasil(null)
    setKueriHasil("")
    setIndeksAktif(0)
  }

  const pergiKeHasil = (daftar: Kecocokan[], indeks: number) => {
    const ke = (indeks + daftar.length) % daftar.length
    setIndeksAktif(ke)
    pindahHalaman(daftar[ke].halaman)
  }

  const jalankanPencarian = async () => {
    const teksCari = kueri.trim()
    if (!teksCari) {
      kosongkanHasil()
      return
    }
    if (hasil && teksCari === kueriHasil && hasil.length > 0) {
      pergiKeHasil(hasil, indeksAktif + 1)
      return
    }
    setMencari(true)
    await indeksTeksRef.current
    const temuan: Kecocokan[] = []
    for (let nomor = 1; nomor <= total; nomor++) {
      temuan.push(...cariDiHalaman(teksRef.current.get(nomor) ?? [], teksCari, nomor))
    }
    setMencari(false)
    setHasil(temuan)
    setKueriHasil(teksCari)
    setIndeksAktif(0)
    if (temuan.length > 0) pindahHalaman(temuan[0].halaman)
  }

  const kirimPencarian = (event: SubmitEvent) => {
    event.preventDefault()
    void jalankanPencarian()
  }

  const tekanKunciCari = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || !event.shiftKey) return
    event.preventDefault()
    if (hasil && hasil.length > 0) pergiKeHasil(hasil, indeksAktif - 1)
  }

  const tanpaTeks = statusTeks === "tanpa-teks"
  const adaHasil = !!hasil && hasil.length > 0
  const teksFooter = tanpaTeks
    ? "Pencarian tidak tersedia: dokumen ini tidak punya lapisan teks (mungkin hasil pindai)."
    : mencari
      ? "Mencari…"
      : hasil === null
        ? "Ketik kata lalu tekan Enter untuk mencari. Enter dan Shift+Enter berpindah antar hasil."
        : hasil.length === 0
          ? `Tidak ada hasil untuk “${kueriHasil}”.`
          : `Hasil ${indeksAktif + 1} dari ${hasil.length}, halaman ${hasil[indeksAktif].halaman}.`

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-card py-2">
        <div role="group" aria-label="Navigasi halaman" className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Halaman sebelumnya"
            aria-disabled={halaman <= 1 || undefined}
            onClick={() => pindahHalaman(halaman - 1)}
            className={kelasTombolBatas}
          >
            <ChevronLeft />
          </Button>
          <label htmlFor={idHalaman} className="text-small text-muted-foreground">
            Halaman
          </label>
          <Input
            id={idHalaman}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={draft}
            aria-invalid={galatInput ? true : undefined}
            aria-describedby={galatInput ? idGalat : undefined}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={terapkanDraft}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                terapkanDraft()
              }
            }}
            className="h-8 w-14 px-2 text-center text-small tabular-nums md:text-small"
          />
          <span className="text-small whitespace-nowrap text-muted-foreground tabular-nums">
            dari {total}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Halaman berikutnya"
            aria-disabled={halaman >= total || undefined}
            onClick={() => pindahHalaman(halaman + 1)}
            className={kelasTombolBatas}
          >
            <ChevronRight />
          </Button>
        </div>

        <div role="group" aria-label="Zoom" className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Perkecil"
            aria-disabled={zoomMin || undefined}
            onClick={() => ubahZoom(-1)}
            className={kelasTombolBatas}
          >
            <ZoomOut />
          </Button>
          <span className="min-w-12 text-center text-small tabular-nums">
            <span className="sr-only">Zoom </span>
            {persenAktif}%
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Perbesar"
            aria-disabled={zoomMaks || undefined}
            onClick={() => ubahZoom(1)}
            className={kelasTombolBatas}
          >
            <ZoomIn />
          </Button>
          <Button
            type="button"
            variant={zoom.mode === "lebar" ? "secondary" : "outline"}
            size="sm"
            aria-pressed={zoom.mode === "lebar"}
            onClick={() => setZoom({ mode: "lebar" })}
          >
            {zoom.mode === "lebar" ? <Check /> : <MoveHorizontal />}
            Lebar halaman
          </Button>
        </div>

        <form onSubmit={kirimPencarian} className="flex items-center gap-1.5">
          <div className="relative w-52">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              value={kueri}
              disabled={tanpaTeks}
              placeholder={tanpaTeks ? "Pencarian tidak tersedia" : "Cari teks di dokumen"}
              aria-label="Cari teks di dokumen"
              autoComplete="off"
              onChange={(event) => {
                setKueri(event.target.value)
                if (event.target.value.trim() === "") kosongkanHasil()
              }}
              onKeyDown={tekanKunciCari}
              className="h-8 bg-card pl-9 text-small md:text-small [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            disabled={tanpaTeks || mencari}
          >
            Cari
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Hasil sebelumnya"
            disabled={!adaHasil}
            onClick={() => hasil && pergiKeHasil(hasil, indeksAktif - 1)}
          >
            <ChevronUp />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            aria-label="Hasil berikutnya"
            disabled={!adaHasil}
            onClick={() => hasil && pergiKeHasil(hasil, indeksAktif + 1)}
          >
            <ChevronDown />
          </Button>
        </form>
        {galatInput ? (
          <p id={idGalat} role="alert" className="basis-full text-small text-destructive">
            {galatInput}
          </p>
        ) : null}
      </div>

      <div
        ref={areaRef}
        role="group"
        aria-label="Isi halaman PDF, bisa digulir"
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto bg-muted p-4 [scrollbar-gutter:stable]"
      >
        {galatRender ? (
          <Notice tone="danger" title="Halaman tidak bisa ditampilkan">
            Halaman {halaman} gagal dirender. Coba pindah halaman atau ubah zoom; file asli tidak diubah.
          </Notice>
        ) : null}
        <div
          className={cn("relative mx-auto bg-card shadow-card", galatRender && "mt-4")}
          style={tampilan ? { width: tampilan.lebar, height: tampilan.tinggi } : undefined}
        >
          <div ref={pemegangKanvasRef} className="[&>canvas]:block" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {kotak.map((k) => (
              <div
                key={k.kunci}
                ref={k.aktif ? kotakAktifRef : undefined}
                className={cn(
                  "absolute rounded-sm bg-tone-warning-solid mix-blend-multiply",
                  k.aktif && "outline-2 outline-offset-1 outline-ring",
                )}
                style={{ left: k.kiri, top: k.atas, width: k.lebar, height: k.tinggi }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="border-t px-card py-2.5">
        <p
          role="status"
          className="flex items-center gap-2 text-small text-muted-foreground tabular-nums"
        >
          {tanpaTeks ? <Info aria-hidden="true" className="size-4 shrink-0" /> : null}
          {teksFooter}
        </p>
      </div>
    </div>
  )
}
