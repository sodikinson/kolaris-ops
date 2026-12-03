import { ExternalLink } from "lucide-react"
import { DetailItem, DetailList, ToneBadge } from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  formatHariTanggal,
  formatJam,
  formatTanggal,
  formatTanggalJam,
} from "@/lib/format"
import {
  jenisRapatLabel,
  labelPengingat,
  labelPola,
  pengecualianBerlaku,
  pertemuanBerikutnya,
  statusSeri,
  type MeetingSeries,
  type PengecualianPertemuan,
} from "@/lib/kalender"
import { tanggalDariKunci, type KunciTanggal } from "@/lib/tanggal"
import { statusSeriMeta } from "./tampilan"

export default function IsiDetailSeri({
  seri,
  pengecualian,
  hariIni,
  onEdit,
  onNonaktifkan,
  onAktifkan,
}: {
  seri: MeetingSeries
  pengecualian: readonly PengecualianPertemuan[]
  hariIni: KunciTanggal
  onEdit: () => void
  onNonaktifkan: () => void
  onAktifkan: () => void
}) {
  const status = statusSeri(seri)
  const meta = statusSeriMeta[status]
  const berlaku = pengecualianBerlaku(seri, pengecualian)
  const diubah = berlaku.filter((item) => item.jenis === "ubah").length
  const dibatalkan = berlaku.filter((item) => item.jenis === "batal").length
  const berikutnya = seri.aktif
    ? pertemuanBerikutnya(seri, pengecualian, hariIni, 3)
    : []

  return (
    <>
      <DialogHeader>
        <DialogTitle>{seri.judul}</DialogTitle>
        <DialogDescription>
          {jenisRapatLabel[seri.jenis]} · {labelPola(seri)}
        </DialogDescription>
      </DialogHeader>

      <DetailList columns={2}>
        <DetailItem label="Status">
          <ToneBadge tone={meta.tone} dot>
            {meta.label}
          </ToneBadge>
        </DetailItem>
        <DetailItem label="Dikonfirmasi Ari">
          {seri.dikonfirmasiPada ? (
            <span className="tabular-nums">
              {formatTanggalJam(seri.dikonfirmasiPada)}
            </span>
          ) : (
            <span className="text-muted-foreground">
              Belum. Jadwal tidak aktif sampai dikonfirmasi.
            </span>
          )}
        </DetailItem>
        <DetailItem label="Jam">
          <span className="tabular-nums">
            {formatJam(tanggalDariKunci(seri.mulai, seri.jam))} ·{" "}
            {seri.durasiMenit} menit
          </span>
        </DetailItem>
        <DetailItem label="Berlaku mulai">
          <span className="tabular-nums">
            {formatTanggal(tanggalDariKunci(seri.mulai))}
          </span>
        </DetailItem>
        <DetailItem label="Lokasi atau tautan rapat" className="col-span-2">
          {seri.lokasi}
          {seri.tautan ? (
            <>
              {seri.lokasi ? " · " : ""}
              <a
                href={seri.tautan}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 break-all rounded-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                {seri.tautan}
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                <span className="sr-only">(buka di tab baru)</span>
              </a>
            </>
          ) : null}
        </DetailItem>
        <DetailItem label="Pengingat">{labelPengingat(seri.pengingatMenit)}</DetailItem>
        <DetailItem label="Pengecualian">
          {diubah + dibatalkan === 0
            ? "Tidak ada"
            : `${diubah} diubah, ${dibatalkan} dibatalkan`}
        </DetailItem>
        <DetailItem label="Pertemuan berikutnya" className="col-span-2">
          {berikutnya.length > 0 ? (
            <span className="tabular-nums">
              {berikutnya.map((item) => formatHariTanggal(item.mulai)).join(" · ")}
            </span>
          ) : (
            <span className="text-muted-foreground">
              {seri.aktif
                ? "Belum ada dalam 13 bulan ke depan."
                : "Tidak ada; rangkaian belum aktif."}
            </span>
          )}
        </DetailItem>
      </DetailList>

      <DialogFooter className="sm:flex-wrap">
        {status === "aktif" ? (
          <Button
            type="button"
            variant="outline"
            className="text-destructive"
            onClick={onNonaktifkan}
          >
            Nonaktifkan rangkaian
          </Button>
        ) : null}
        {status === "nonaktif" ? (
          <Button type="button" variant="outline" onClick={onAktifkan}>
            Aktifkan kembali
          </Button>
        ) : null}
        <Button type="button" autoFocus onClick={onEdit}>
          {status === "belum-dikonfirmasi" ? "Konfirmasi jadwal" : "Edit jadwal rangkaian"}
        </Button>
      </DialogFooter>
    </>
  )
}
