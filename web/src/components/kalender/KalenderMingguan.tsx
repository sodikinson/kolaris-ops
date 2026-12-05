import type { CSSProperties, Ref } from "react"
import { ChevronLeft, ChevronRight, Download, Undo2 } from "lucide-react"
import { DataState, SectionCard, SourceStamp, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import { formatHariTanggal, formatTanggal } from "@/lib/format"
import {
  akhiranAksesibel,
  awalanAksesibel,
  labelJamMulai,
  labelRentangJam,
  menitWib,
  namaHariSingkat,
  rentangJamGrid,
  susunLajur,
  type Kejadian,
} from "@/lib/kalender"
import {
  hariKe,
  hariPekan,
  labelRentang,
  tanggalDariKunci,
  type KunciTanggal,
} from "@/lib/tanggal"
import { toneClasses } from "@/lib/status"
import { cn } from "@/lib/utils"
import { toneJenis } from "./tampilan"

const TINGGI_JAM = 80
const TINGGI_BARIS = 16
const TEPI_BLOK = 6
const KOLOM_RINGKAS =
  "grid-cols-[3rem_repeat(5,minmax(0,1fr))_repeat(2,minmax(0,0.5fr))]"
const KOLOM_PENUH = "grid-cols-[3rem_repeat(7,minmax(0,1fr))]"

interface KalenderMingguanProps {
  minggu: KunciTanggal
  hariIni: KunciTanggal
  sekarang: Date
  kejadian: readonly Kejadian[]
  terakhirDikonfirmasi: string | null
  wilayahRef: Ref<HTMLDivElement>
  onBuka: (kejadian: Kejadian) => void
  onPulihkan: (kejadian: Kejadian) => void
  onSebelumnya: () => void
  onBerikutnya: () => void
  onHariIni: () => void
  onEkspor: () => void
}

function labelTanggalSingkat(kunci: KunciTanggal) {
  return formatTanggal(tanggalDariKunci(kunci)).split(" ").slice(0, 2).join(" ")
}

function BlokPertemuan({
  kejadian,
  awal,
  posisi,
  onBuka,
}: {
  kejadian: Kejadian
  awal: number
  posisi: { lajur: number; jumlah: number }
  onBuka: (kejadian: Kejadian) => void
}) {
  const kelas = toneClasses[toneJenis[kejadian.jenis]]
  const [jam = "0", menit = "0"] = kejadian.jam.split(":")
  const atas = ((Number(jam) * 60 + Number(menit) - awal * 60) / 60) * TINGGI_JAM
  const tinggi = Math.max((kejadian.durasiMenit / 60) * TINGGI_JAM, 22)
  const baris = Math.floor((tinggi - TEPI_BLOK) / TINGGI_BARIS)
  const tampilJam = baris >= 2
  const diubah = kejadian.status === "diubah"
  const diubahSendiri = diubah && baris >= 3
  const diubahSebaris = diubah && !diubahSendiri
  const rentangRingkas = labelRentangJam(kejadian).replace(" WIB", "")
  const sempit = posisi.jumlah > 1
  const barisJudul = Math.max(
    baris - (tampilJam ? 1 : 0) - (diubahSendiri ? 1 : 0),
    1,
  )
  const sebarisJudul = sempit || barisJudul === 1
  const lebar = 100 / posisi.jumlah

  return (
    <li
      className="@container absolute"
      style={{
        top: atas,
        height: tinggi,
        left: `calc(${posisi.lajur * lebar}% + 2px)`,
        width: `calc(${lebar}% - 4px)`,
      }}
    >
      <button
        type="button"
        data-kejadian={kejadian.id}
        onClick={() => onBuka(kejadian)}
        className={cn(
          "flex h-full w-full flex-col items-start overflow-hidden rounded-md border px-1.5 py-0.5 text-left text-caption transition-colors focus-visible:-outline-offset-2!",
          kelas.soft,
          kelas.fg,
          diubah
            ? "border-dashed border-current"
            : "border-transparent hover:border-current",
        )}
      >
        <span className="sr-only">{awalanAksesibel(kejadian)}</span>
        <span
          title={kejadian.judul}
          className={cn("w-full font-semibold", sebarisJudul && "truncate")}
          style={
            sebarisJudul
              ? undefined
              : ({
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: barisJudul,
                  overflow: "hidden",
                } as CSSProperties)
          }
        >
          {kejadian.judul}
        </span>
        <span className="sr-only">{akhiranAksesibel(kejadian)}</span>
        {tampilJam ? (
          <span
            aria-hidden="true"
            className="flex w-full min-w-0 gap-x-1 font-normal tabular-nums"
          >
            {diubahSebaris ? (
              <>
                <span className="min-w-0 truncate @min-[7.75rem]:hidden">
                  {labelJamMulai(kejadian.mulai)}
                </span>
                <span className="hidden min-w-0 truncate @min-[7.75rem]:block">
                  {rentangRingkas}
                </span>
                <span className="shrink-0 font-semibold">Diubah</span>
              </>
            ) : (
              <span title={labelRentangJam(kejadian)} className="min-w-0 truncate">
                {rentangRingkas}
              </span>
            )}
          </span>
        ) : null}
        {diubahSendiri ? (
          <span aria-hidden="true" className="w-full truncate font-semibold">
            Diubah
          </span>
        ) : null}
      </button>
    </li>
  )
}

export default function KalenderMingguan({
  minggu,
  hariIni,
  sekarang,
  kejadian,
  terakhirDikonfirmasi,
  wilayahRef,
  onBuka,
  onPulihkan,
  onSebelumnya,
  onBerikutnya,
  onHariIni,
  onEkspor,
}: KalenderMingguanProps) {
  const hari = hariPekan(minggu)
  const rentang = labelRentang(hari[0]!, hari[6]!)
  const aktif = kejadian.filter((item) => item.status !== "batal")
  const batal = kejadian.filter((item) => item.status === "batal")
  const { awal, akhir } = rentangJamGrid(aktif)
  const tinggiGrid = (akhir - awal) * TINGGI_JAM
  const lajur = susunLajur(aktif)
  const jamLabel = Array.from({ length: akhir - awal + 1 }, (_, i) => awal + i)
  const menitSekarang = menitWib(sekarang)
  const kolom = aktif.some((item) => hariKe(item.tanggal) >= 6)
    ? KOLOM_PENUH
    : KOLOM_RINGKAS
  const tampilGarisSekarang =
    hari.includes(hariIni) &&
    menitSekarang >= awal * 60 &&
    menitSekarang <= akhir * 60

  return (
    <SectionCard
      title="Kalender mingguan"
      description={`${rentang} · jam WIB`}
      divider
      index={0}
      action={
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onSebelumnya}>
            <ChevronLeft />
            Minggu sebelumnya
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onHariIni}>
            Hari ini
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onBerikutnya}>
            Minggu berikutnya
            <ChevronRight />
          </Button>
        </div>
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <SourceStamp
              source="Jadwal rutin, terakhir dikonfirmasi Ari"
              updatedAt={terakhirDikonfirmasi}
              state={terakhirDikonfirmasi ? undefined : "belum-sinkron"}
            />
            <p className="text-caption text-muted-foreground">
              Berkas ICS adalah salinan jadwal pada saat ekspor. Perubahan di
              kolaris-ops setelahnya tidak ikut ter-update di Apple Calendar.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={onEkspor}>
            <Download />
            Ekspor ICS
          </Button>
        </div>
      }
    >
      <div
        ref={wilayahRef}
        role="region"
        aria-label={`Kalender minggu ${rentang}`}
        tabIndex={-1}
        className="flex flex-col gap-3"
      >
        <p role="status" className="sr-only">
          Menampilkan minggu {rentang}. {aktif.length} pertemuan.
        </p>

        {aktif.length === 0 ? (
          <DataState
            kind="kosong"
            variant="inline"
            title={`Tidak ada rapat pada ${rentang}.`}
            description="Pertemuan dari rangkaian aktif tampil di sini."
          />
        ) : null}

        <div className="overflow-hidden rounded-lg border">
          <div className={cn("grid border-b bg-card", kolom)}>
            <div aria-hidden="true" />
            {hari.map((kunci) => {
              const adalahHariIni = kunci === hariIni
              const akhirPekan = hariKe(kunci) >= 6
              return (
                <div
                  key={kunci}
                  className={cn(
                    "flex min-w-0 flex-col items-center border-l px-1 py-2 text-caption",
                    adalahHariIni
                      ? "bg-brand-soft text-brand-strong"
                      : akhirPekan
                        ? "bg-muted text-muted-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  <span>{namaHariSingkat[hariKe(kunci) - 1]}</span>
                  <span
                    className={cn(
                      "text-body font-semibold tabular-nums",
                      !adalahHariIni && !akhirPekan && "text-foreground",
                    )}
                  >
                    {labelTanggalSingkat(kunci)}
                  </span>
                  <span className="h-4 font-semibold">
                    {adalahHariIni ? "Hari ini" : ""}
                  </span>
                </div>
              )
            })}
          </div>

          <div className="relative" style={{ height: tinggiGrid }}>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              {jamLabel.map((jam) => (
                <div
                  key={jam}
                  className="absolute inset-x-0 border-t"
                  style={{ top: (jam - awal) * TINGGI_JAM }}
                />
              ))}
            </div>
            <div className={cn("relative grid h-full", kolom)}>
              <div aria-hidden="true" className="relative text-caption text-muted-foreground">
                {jamLabel.slice(0, -1).map((jam) => (
                  <span
                    key={jam}
                    className="absolute right-2 -translate-y-1/2 tabular-nums"
                    style={{ top: Math.max((jam - awal) * TINGGI_JAM, 8) }}
                  >
                    {String(jam).padStart(2, "0")}.00
                  </span>
                ))}
              </div>
              {hari.map((kunci) => {
                const harian = aktif.filter((item) => item.tanggal === kunci)
                const akhirPekan = hariKe(kunci) >= 6
                return (
                  <div
                    key={kunci}
                    role="group"
                    aria-label={formatHariTanggal(tanggalDariKunci(kunci))}
                    className={cn(
                      "relative min-w-0 border-l",
                      akhirPekan && "bg-muted",
                    )}
                  >
                    {harian.length === 0 ? (
                      <p className="sr-only">Tidak ada rapat</p>
                    ) : (
                      <ol>
                        {harian.map((item) => (
                          <BlokPertemuan
                            key={item.id}
                            kejadian={item}
                            awal={awal}
                            posisi={lajur.get(item.id) ?? { lajur: 0, jumlah: 1 }}
                            onBuka={onBuka}
                          />
                        ))}
                      </ol>
                    )}
                    {tampilGarisSekarang && kunci === hariIni ? (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 z-10 flex items-center"
                        style={{
                          top: (menitSekarang / 60 - awal) * TINGGI_JAM,
                        }}
                      >
                        <span className="-ml-1 size-2 rounded-full bg-destructive" />
                        <span className="h-px flex-1 bg-destructive" />
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {aktif.some((item) => item.status === "diubah") ? (
          <p className="flex items-center gap-2 text-caption text-muted-foreground">
            <span
              aria-hidden="true"
              className="h-3 w-6 shrink-0 rounded-sm border border-dashed border-current"
            />
            Garis putus-putus menandai pertemuan yang jadwalnya diubah dari
            jadwal semula.
          </p>
        ) : null}

        {batal.length > 0 ? (
          <div className="flex flex-col gap-2 rounded-lg bg-muted p-3">
            <p className="text-caption text-muted-foreground">
              Dibatalkan pada {rentang}
            </p>
            <ul className="flex flex-col gap-2">
              {batal.map((item) => (
                <li key={item.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small">
                  <ToneBadge tone="danger">Dibatalkan</ToneBadge>
                  <span className="min-w-0 flex-1 text-foreground">
                    {item.judul} ·{" "}
                    <span className="text-muted-foreground">
                      {formatHariTanggal(item.mulai)}
                    </span>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="bg-card"
                    aria-label={`Lihat rincian ${item.judul}, ${formatHariTanggal(item.mulai)}`}
                    onClick={() => onBuka(item)}
                  >
                    Lihat rincian
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="bg-card"
                    aria-label={`Pulihkan ${item.judul}, ${formatHariTanggal(item.mulai)}`}
                    onClick={() => onPulihkan(item)}
                  >
                    <Undo2 />
                    Pulihkan
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </SectionCard>
  )
}

