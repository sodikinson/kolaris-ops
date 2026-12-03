import { useEffect, useMemo, useRef, useState } from "react"
import type { CellObject, WorkBook, WorkSheet } from "xlsx"
import { TriangleAlert } from "lucide-react"
import { DataState, Notice } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { formatAngka } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  BARIS_PER_LANGKAH,
  KOLOM_MAKS,
  barisDitampilkan,
  ekstensiDariNamaFile,
  galatBerpassword,
  kuotaBerikut,
  labelKolom,
  teksSel,
  type KegagalanViewer,
} from "@/lib/viewer"
import { ViewerFallback, ViewerGagalMuat, ViewerMemuat } from "./KeadaanViewer"
import { KerangkaViewer } from "./KerangkaViewer"

type StatusBuku =
  | { tipe: "memuat" }
  | { tipe: "siap"; buku: WorkBook; decodeRange: (ref: string) => { s: Posisi; e: Posisi } }
  | { tipe: "berpassword" }
  | { tipe: "gagal" }

interface Posisi {
  r: number
  c: number
}

type BarisDense = (CellObject | undefined)[] | undefined

export interface SpreadsheetViewerProps {
  src: string
  namaFile: string
  className?: string
  onKegagalan?: (kegagalan: KegagalanViewer) => void
}

async function bacaBuku(src: string, namaFile: string, sinyal: AbortSignal) {
  const respons = await fetch(src, { signal: sinyal })
  if (!respons.ok) throw new Error(`Berkas tidak dapat diambil (${respons.status})`)
  const isi = await respons.arrayBuffer()
  const xlsx = await import("xlsx")
  const buku =
    ekstensiDariNamaFile(namaFile) === "csv"
      ? xlsx.read(new TextDecoder("utf-8").decode(isi), { type: "string", raw: true, dense: true })
      : xlsx.read(isi, {
          type: "array",
          dense: true,
          cellFormula: true,
          cellText: true,
          sheetStubs: true,
          bookVBA: false,
        })
  return { buku, decodeRange: xlsx.utils.decode_range }
}

export function SpreadsheetViewer({
  src,
  namaFile,
  className,
  onKegagalan,
}: SpreadsheetViewerProps) {
  const [status, setStatus] = useState<StatusBuku>({ tipe: "memuat" })
  const [percobaan, setPercobaan] = useState(0)

  useEffect(() => {
    const pembatal = new AbortController()
    let aktif = true
    setStatus({ tipe: "memuat" })

    bacaBuku(src, namaFile, pembatal.signal)
      .then(({ buku, decodeRange }) => {
        if (aktif) setStatus({ tipe: "siap", buku, decodeRange })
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
      pembatal.abort()
    }
  }, [src, namaFile, percobaan])

  const kerangka = { namaFile, jenis: "spreadsheet" as const, src, className }

  if (status.tipe === "berpassword") {
    return (
      <KerangkaViewer {...kerangka} tinggiTetap={false} tanpaUnduh>
        <ViewerFallback alasan="berpassword" src={src} namaFile={namaFile} />
      </KerangkaViewer>
    )
  }
  if (status.tipe === "gagal") {
    return (
      <KerangkaViewer {...kerangka} tanpaUnduh>
        <ViewerGagalMuat
          src={src}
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
        <ViewerMemuat label="Membaca spreadsheet…" fokus={percobaan > 0} />
      </KerangkaViewer>
    )
  }

  return (
    <KerangkaViewer {...kerangka}>
      <IsiBuku buku={status.buku} decodeRange={status.decodeRange} />
    </KerangkaViewer>
  )
}

function IsiBuku({
  buku,
  decodeRange,
}: {
  buku: WorkBook
  decodeRange: (ref: string) => { s: Posisi; e: Posisi }
}) {
  const [aktif, setAktif] = useState("0")
  const banyak = buku.SheetNames.length > 1
  const namaAktif = buku.SheetNames[Number(aktif)]

  if (buku.SheetNames.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center bg-muted p-card">
        <DataState
          kind="kosong"
          title="Spreadsheet tidak berisi lembar"
          description="File ini terbaca, tetapi tidak punya lembar yang bisa ditampilkan."
          className="w-full max-w-xl"
        />
      </div>
    )
  }

  return (
    <Tabs value={aktif} onValueChange={setAktif} className="min-h-0 flex-1 gap-0">
      {banyak ? (
        <div className="overflow-x-auto border-b px-card py-2">
          <TabsList aria-label="Lembar spreadsheet">
            {buku.SheetNames.map((nama, indeks) => (
              <TabsTrigger key={indeks} value={String(indeks)} className="px-3 text-small">
                {nama}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      ) : null}
      <TabsContent value={aktif} className="flex min-h-0 flex-1 flex-col">
        <GridLembar
          key={aktif}
          nama={namaAktif}
          lembar={buku.Sheets[namaAktif]}
          decodeRange={decodeRange}
        />
      </TabsContent>
    </Tabs>
  )
}

function hitungRumusTanpaHasil(data: readonly BarisDense[]): number {
  let jumlah = 0
  for (const baris of data) {
    if (!baris) continue
    for (const sel of baris) {
      if (sel && teksSel(sel).rumusTanpaHasil) jumlah++
    }
  }
  return jumlah
}

function GridLembar({
  nama,
  lembar,
  decodeRange,
}: {
  nama: string
  lembar: WorkSheet
  decodeRange: (ref: string) => { s: Posisi; e: Posisi }
}) {
  const [kuota, setKuota] = useState(BARIS_PER_LANGKAH)
  const areaRef = useRef<HTMLDivElement>(null)
  const data = useMemo(() => (lembar["!data"] ?? []) as BarisDense[], [lembar])
  const rentang = lembar["!ref"] ? decodeRange(lembar["!ref"]) : null
  const tanpaHasil = useMemo(() => hitungRumusTanpaHasil(data), [data])

  if (!rentang) {
    return (
      <div className="flex flex-1 items-center justify-center bg-muted p-card">
        <DataState
          kind="kosong"
          title={`Lembar ${nama} kosong`}
          description="Lembar ini tidak punya sel berisi."
          className="w-full max-w-xl"
        />
      </div>
    )
  }

  const totalBaris = rentang.e.r - rentang.s.r + 1
  const totalKolom = rentang.e.c - rentang.s.c + 1
  const kolomTampil = Math.min(totalKolom, KOLOM_MAKS)
  const barisTampil = barisDitampilkan(kuota, totalBaris)
  const kolom = Array.from({ length: kolomTampil }, (_, i) => rentang.s.c + i)
  const baris = Array.from({ length: barisTampil }, (_, i) => rentang.s.r + i)
  const sisa = totalBaris - barisTampil
  const langkah = Math.min(BARIS_PER_LANGKAH, sisa)

  return (
    <>
      {tanpaHasil > 0 ? (
        <div className="border-b px-card py-2">
          <Notice tone="warning" title="Hasil formula tidak tersedia">
            {formatAngka(tanpaHasil)} sel berisi formula tanpa hasil tersimpan, jadi nilainya tidak
            bisa ditampilkan. Aplikasi tidak menghitung ulang formula; buka file asli di aplikasi
            spreadsheet untuk melihat hasilnya.
          </Notice>
        </div>
      ) : null}

      <div
        ref={areaRef}
        role="group"
        aria-label={`Isi lembar ${nama}, bisa digulir`}
        tabIndex={0}
        className="min-h-0 flex-1 overflow-auto bg-card"
      >
        <table className="w-max min-w-full border-separate border-spacing-0 text-small">
          <caption className="sr-only">
            Lembar {nama}: baris {formatAngka(rentang.s.r + 1)} sampai{" "}
            {formatAngka(rentang.s.r + barisTampil)} dari {formatAngka(totalBaris)} baris
          </caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="sticky top-0 left-0 z-20 h-8 min-w-12 border-r border-b bg-muted px-2 text-caption text-muted-foreground"
              >
                <span className="sr-only">Nomor baris</span>
              </th>
              {kolom.map((c) => (
                <th
                  key={c}
                  scope="col"
                  className="sticky top-0 z-10 h-8 min-w-24 border-r border-b bg-muted px-3 text-center text-caption text-muted-foreground"
                >
                  {labelKolom(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {baris.map((r) => (
              <tr key={r}>
                <th
                  scope="row"
                  className="sticky left-0 z-10 border-r border-b bg-muted px-2 text-right text-caption font-medium text-muted-foreground tabular-nums"
                >
                  {r + 1}
                </th>
                {kolom.map((c) => (
                  <SelGrid key={c} sel={data[r]?.[c]} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t px-card py-2.5">
        <p className="text-small text-muted-foreground tabular-nums">
          Menampilkan {formatAngka(barisTampil)} dari {formatAngka(totalBaris)} baris
          {kolomTampil < totalKolom
            ? `, ${formatAngka(kolomTampil)} dari ${formatAngka(totalKolom)} kolom`
            : `, ${formatAngka(totalKolom)} kolom`}
          .
        </p>
        {sisa > 0 ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const berikut = kuotaBerikut(kuota, totalBaris)
              setKuota(berikut)
              if (berikut >= totalBaris) areaRef.current?.focus()
            }}
          >
            Tampilkan {formatAngka(langkah)} baris lagi
          </Button>
        ) : null}
      </div>
    </>
  )
}

function SelGrid({ sel }: { sel: CellObject | undefined }) {
  const { teks, angka, rumusTanpaHasil, rumus } = teksSel(sel)

  return (
    <td
      className={cn(
        "max-w-64 truncate border-r border-b px-3 py-1.5 whitespace-nowrap",
        angka && "text-right tabular-nums",
      )}
      title={rumusTanpaHasil ? `Rumus: =${rumus}` : teks.length > 32 ? teks : undefined}
    >
      {rumusTanpaHasil ? (
        <span className="inline-flex items-center gap-1 text-muted-foreground italic">
          <TriangleAlert aria-hidden="true" className="size-3.5 shrink-0" />
          Hasil tidak tersedia
        </span>
      ) : (
        teks
      )}
    </td>
  )
}
