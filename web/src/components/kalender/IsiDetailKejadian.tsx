import type { ReactNode } from "react"
import { ExternalLink } from "lucide-react"
import {
  DetailItem,
  DetailList,
  StatusBadge,
  ToneBadge,
} from "@/components/data"
import { Button } from "@/components/ui/button"
import {
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { actions } from "@/fixtures/actions"
import { actorNames } from "@/fixtures/people"
import { formatHariTanggal, formatJam } from "@/lib/format"
import {
  bisaDibatalkan,
  jenisRapatLabel,
  labelPengingat,
  labelPola,
  labelRentangJam,
  tautanAction,
  tautanBahan,
  tautanDokumen,
  type Kejadian,
  type RujukanRapat,
} from "@/lib/kalender"
import { tanggalDariKunci } from "@/lib/tanggal"

const kelasTautan =
  "rounded-sm font-medium text-primary underline-offset-4 hover:underline"

const actionPerId = new Map(actions.map((item) => [item.id, item]))

function Bagian({ judul, children }: { judul: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-caption text-muted-foreground">{judul}</h3>
      {children}
    </section>
  )
}

function fase(kejadian: Kejadian, sekarang: Date) {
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
}: {
  kejadian: Kejadian
  rujukan: RujukanRapat | undefined
  sekarang: Date
  onEdit: () => void
  onBatal: () => void
  onKembalikan: () => void
}) {
  const statusWaktu = fase(kejadian, sekarang)
  const diubah = kejadian.status === "diubah"
  const dapatDibatalkan = bisaDibatalkan(kejadian, sekarang)
  const sudahSelesai = kejadian.selesai.getTime() <= sekarang.getTime()
  const bahan = rujukan?.bahan ?? []
  const actionHasil = (rujukan?.actionIds ?? []).flatMap((id) => {
    const item = actionPerId.get(id)
    return item ? [item] : []
  })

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
        <DetailItem label="Rangkaian" className="col-span-2">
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

      <div className="flex flex-col gap-4 rounded-lg bg-muted p-4">
        <Bagian judul="Bahan persiapan">
          {bahan.length > 0 ? (
            <ul className="flex flex-col gap-1 text-small">
              {bahan.map((item) => (
                <li key={`${item.jenis}-${item.id}`} className="flex flex-wrap items-center gap-2">
                  <a href={tautanBahan(item)} className={kelasTautan}>
                    {item.label}
                  </a>
                  <span className="text-caption text-muted-foreground">
                    {item.jenis === "laporan" ? "Laporan" : "Dokumen"}
                    {item.keterangan ? ` · ${item.keterangan}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-small text-muted-foreground">
              Belum ada bahan persiapan yang dikaitkan dengan rapat ini.
            </p>
          )}
        </Bagian>

        <Bagian judul="MoM">
          {rujukan?.mom ? (
            <p className="text-small">
              <a href={tautanDokumen(rujukan.mom.id)} className={kelasTautan}>
                {rujukan.mom.label}
              </a>
            </p>
          ) : (
            <p className="text-small text-muted-foreground">
              {sudahSelesai
                ? "Belum ada MoM untuk rapat ini."
                : "MoM tersedia setelah rapat selesai."}
            </p>
          )}
        </Bagian>

        <Bagian judul="Action hasil rapat">
          {actionHasil.length > 0 ? (
            <ul className="flex flex-col gap-2 text-small">
              {actionHasil.map((item) => (
                <li key={item.id} className="flex flex-col gap-1">
                  <a href={tautanAction(item.id)} className={kelasTautan}>
                    <span className="font-mono text-caption">{item.key}</span>{" "}
                    {item.judul}
                  </a>
                  <span className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={item.status} />
                    <span className="text-caption text-muted-foreground">
                      PIC {actorNames[item.picId]}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-small text-muted-foreground">
              {sudahSelesai
                ? "Belum ada action yang tercatat dari rapat ini."
                : "Action hasil rapat tercatat setelah rapat selesai."}
            </p>
          )}
        </Bagian>
      </div>

      {!dapatDibatalkan && sudahSelesai ? (
        <p className="text-caption text-muted-foreground">
          Pertemuan yang sudah selesai tidak bisa dibatalkan.
        </p>
      ) : null}

      <DialogFooter className="sm:flex-wrap">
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
            Kembalikan ke jadwal rangkaian
          </Button>
        ) : null}
        <Button type="button" autoFocus onClick={onEdit}>
          Edit pertemuan
        </Button>
      </DialogFooter>
    </>
  )
}
