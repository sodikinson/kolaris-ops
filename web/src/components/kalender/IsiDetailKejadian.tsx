import { ExternalLink } from "lucide-react"
import { DetailItem, DetailList, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { formatHariTanggal, formatJam } from "@/lib/format"
import {
  RUJUKAN_KOSONG,
  bisaDibatalkan,
  bisaDitautkan,
  jenisRapatLabel,
  labelPengingat,
  labelPola,
  labelRentangJam,
  type Kejadian,
  type RujukanRapat,
} from "@/lib/kalender"
import { tanggalDariKunci } from "@/lib/tanggal"
import TautanRapat from "./TautanRapat"
import { kelasTautan } from "./tampilan"

function fase(kejadian: Kejadian, sekarang: Date) {
  if (kejadian.status === "batal") {
    return { label: "Dibatalkan", tone: "danger" } as const
  }
  if (kejadian.selesai.getTime() <= sekarang.getTime()) {
    return { label: "Sudah selesai", tone: "neutral" } as const
  }
  if (kejadian.mulai.getTime() <= sekarang.getTime()) {
    return { label: "Sedang berlangsung", tone: "success" } as const
  }
  return { label: "Akan datang", tone: "info" } as const
}

export default function IsiDetailKejadian({
  kejadian,
  rujukan,
  sekarang,
  onEdit,
  onBatal,
  onKembalikan,
  onPulihkan,
  onUbahRujukan,
}: {
  kejadian: Kejadian
  rujukan: RujukanRapat | undefined
  sekarang: Date
  onEdit: () => void
  onBatal: () => void
  onKembalikan: () => void
  onPulihkan: () => void
  onUbahRujukan: (ubah: (rujukan: RujukanRapat) => RujukanRapat) => void
}) {
  const statusWaktu = fase(kejadian, sekarang)
  const diubah = kejadian.status === "diubah"
  const batal = kejadian.status === "batal"
  const sekali = kejadian.versi.pola.tipe === "sekali"
  const dapatDibatalkan = bisaDibatalkan(kejadian, sekarang)
  const sudahSelesai = kejadian.selesai.getTime() <= sekarang.getTime()

  return (
    <>
      <DialogHeader>
        <DialogTitle>{kejadian.judul}</DialogTitle>
        <DialogDescription>
          {jenisRapatLabel[kejadian.jenis]} · {formatHariTanggal(kejadian.mulai)}{" "}
          · {labelRentangJam(kejadian)}
        </DialogDescription>
      </DialogHeader>

      <DetailList columns={2}>
        <DetailItem label="Status">
          <span className="flex flex-wrap items-center gap-1.5">
            <ToneBadge tone={statusWaktu.tone} dot>
              {statusWaktu.label}
            </ToneBadge>
            {diubah ? <ToneBadge tone="warning">Jadwal diubah</ToneBadge> : null}
          </span>
        </DetailItem>
        <DetailItem label="Pengingat">
          {labelPengingat(kejadian.pengingatMenit)}
        </DetailItem>
        <DetailItem label="Tanggal">
          <span className="tabular-nums">{formatHariTanggal(kejadian.mulai)}</span>
        </DetailItem>
        <DetailItem label="Waktu">
          <span className="tabular-nums">
            {labelRentangJam(kejadian)} · {kejadian.durasiMenit} menit
          </span>
        </DetailItem>
        <DetailItem label="Lokasi atau tautan rapat" className="col-span-2">
          {kejadian.lokasi}
          {kejadian.tautan ? (
            <>
              {kejadian.lokasi ? " · " : ""}
              <a
                href={kejadian.tautan}
                target="_blank"
                rel="noopener noreferrer"
                className={`${kelasTautan} inline-flex items-center gap-1 break-all`}
              >
                {kejadian.tautan}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="sr-only">(buka di tab baru)</span>
              </a>
            </>
          ) : null}
        </DetailItem>
        <DetailItem label={sekali ? "Jadwal" : "Rangkaian"} className="col-span-2">
          {labelPola(kejadian.versi)}
          {diubah ? (
            <span className="text-muted-foreground">
              {" "}
              · semula{" "}
              {formatHariTanggal(tanggalDariKunci(kejadian.tanggalAsli))},{" "}
              {formatJam(tanggalDariKunci(kejadian.tanggalAsli, kejadian.versi.jam))},{" "}
              {kejadian.versi.durasiMenit} menit
            </span>
          ) : null}
        </DetailItem>
      </DetailList>

      <TautanRapat
        rujukan={rujukan ?? RUJUKAN_KOSONG}
        bisaUbah={bisaDitautkan(kejadian)}
        onUbah={onUbahRujukan}
      />

      {!batal && !dapatDibatalkan && sudahSelesai ? (
        <p className="text-caption text-muted-foreground">
          Pertemuan yang sudah selesai tidak bisa dibatalkan.
        </p>
      ) : null}

      <DialogFooter className="sm:flex-wrap">
        {batal ? (
          <Button type="button" autoFocus onClick={onPulihkan}>
            Pulihkan pembatalan
          </Button>
        ) : null}
        {dapatDibatalkan ? (
          <Button
            type="button"
            variant="outline"
            className="text-destructive"
            onClick={onBatal}
          >
            Batalkan pertemuan
          </Button>
        ) : null}
        {diubah ? (
          <Button
            type="button"
            variant="outline"
            onClick={onKembalikan}
          >
            {sekali ? "Kembalikan ke jadwal awal" : "Kembalikan ke jadwal rangkaian"}
          </Button>
        ) : null}
        {batal ? null : (
          <Button type="button" autoFocus onClick={onEdit}>
            Edit pertemuan
          </Button>
        )}
      </DialogFooter>
    </>
  )
}
