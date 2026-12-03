import {
  DetailItem,
  DetailList,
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
import { projects } from "@/fixtures/projects"
import { formatTanggal, formatTanggalJam } from "@/lib/format"
import type { JenisTautan, PesanPumble, TiketJira } from "@/lib/integrasi"
import { tanggalDariKunci } from "@/lib/tanggal"
import { jenisMeta, kategoriMeta } from "./bersama"

const projectNama = Object.fromEntries(projects.map((p) => [p.id, p.nama]))

export default function TiketDialog({
  tiket,
  pesanTerkait,
  onOpenChange,
  onCloseAutoFocus,
}: {
  tiket: TiketJira
  pesanTerkait: readonly { pesan: PesanPumble; jenis: JenisTautan }[]
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus: (event: Event) => void
}) {
  const kategori = kategoriMeta[tiket.kategori]

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>{tiket.judul}</DialogTitle>
          <DialogDescription>
            <span className="font-mono">{tiket.key}</span> ·{" "}
            {projectNama[tiket.projectId]} · hanya membaca dari Jira
          </DialogDescription>
        </DialogHeader>
        <DetailList columns={2}>
          <DetailItem label="Status">{tiket.status}</DetailItem>
          <DetailItem label="Kategori status">
            <ToneBadge tone={kategori.tone} dot>
              {kategori.label}
            </ToneBadge>
          </DetailItem>
          <DetailItem label="Assignee">
            {tiket.assignee ?? (
              <span className="text-muted-foreground">Belum ditugaskan</span>
            )}
          </DetailItem>
          <DetailItem label="Jatuh tempo">
            {tiket.jatuhTempo ? (
              formatTanggal(tanggalDariKunci(tiket.jatuhTempo))
            ) : (
              <span className="text-muted-foreground">Tidak ada</span>
            )}
          </DetailItem>
          <DetailItem label="Diperbarui di Jira">
            <time dateTime={tiket.diperbaruiPada}>
              {formatTanggalJam(tiket.diperbaruiPada)}
            </time>
          </DetailItem>
          <DetailItem label="ID sumber">
            <span className="font-mono text-small">{tiket.id}</span>
          </DetailItem>
        </DetailList>
        <section aria-labelledby="dlg-tiket-pesan" className="flex flex-col gap-2">
          <h3 id="dlg-tiket-pesan" className="text-body font-semibold">
            Pesan standup yang terhubung ke tiket ini
          </h3>
          {pesanTerkait.length === 0 ? (
            <p className="rounded-lg bg-muted p-3 text-small text-muted-foreground">
              Belum ada pesan standup yang cocok dengan {tiket.key}, dari kode di
              teks maupun tautan manual.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {pesanTerkait.map(({ pesan: p, jenis }) => (
                <li key={p.id} className="rounded-lg bg-muted p-3 text-small">
                  <p className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                    <span>
                      {p.pengirim} ·{" "}
                      <time dateTime={p.waktu}>{formatTanggalJam(p.waktu)}</time>
                    </span>
                    <ToneBadge tone={jenisMeta[jenis].tone} dot>
                      {jenisMeta[jenis].label}
                    </ToneBadge>
                  </p>
                  <p className="mt-0.5 text-foreground">{p.teks}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Tutup</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
