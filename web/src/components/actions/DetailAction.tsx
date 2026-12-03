import {
  Archive,
  CalendarDays,
  CircleCheck,
  FileText,
  MessageSquare,
  Pencil,
  RotateCcw,
  Ticket,
  type LucideIcon,
} from "lucide-react"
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
import type { ActionItem, SumberJenis } from "@/fixtures/actions"
import { actorNames } from "@/fixtures/people"
import { projects } from "@/fixtures/projects"
import {
  hrefSumber,
  isAktif,
  isTerlambat,
  labelHariTanggal,
  riwayatLabel,
  sumberJenisLabel,
} from "@/lib/actions"
import { formatTanggalJam } from "@/lib/format"
import { cn } from "@/lib/utils"

const namaProyek = Object.fromEntries(
  projects.map((project) => [project.id, project.nama]),
)

const ikonSumber: Record<SumberJenis, LucideIcon> = {
  tiket: Ticket,
  standup: MessageSquare,
  meeting: CalendarDays,
  dokumen: FileText,
}

export type FokusDetail = "edit" | "selesai" | "buka" | "arsip"

export function DetailAction({
  item,
  hariIni,
  fokus,
  onEdit,
  onSelesai,
  onBukaKembali,
  onArsip,
}: {
  item: ActionItem
  hariIni: string
  fokus?: FokusDetail
  onEdit: () => void
  onSelesai: () => void
  onBukaKembali: () => void
  onArsip: () => void
}) {
  const diarsipkan = item.diarsipkan === true
  const terlambat = isTerlambat(item, hariIni)
  const sumber = item.daftarSumber ?? []
  const riwayat = [...(item.riwayat ?? [])].reverse()

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <DialogHeader className="shrink-0 pr-6">
        <DialogTitle className="wrap-break-word">{item.judul}</DialogTitle>
        <DialogDescription>
          <span className="font-mono">{item.key}</span> ·{" "}
          {namaProyek[item.projectId]}
        </DialogDescription>
      </DialogHeader>

      <div
        role="region"
        tabIndex={0}
        aria-label={`Rincian ${item.key}, dapat digulir`}
        className="-mx-2 flex min-h-0 flex-1 flex-col gap-4 scroll-py-6 overflow-y-auto px-2 py-1"
      >
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={item.status} />
          {terlambat ? <ToneBadge tone="danger">Terlambat</ToneBadge> : null}
          {item.holding ? (
            <ToneBadge tone="info">Untuk Holding</ToneBadge>
          ) : null}
          {diarsipkan ? <ToneBadge tone="neutral">Diarsipkan</ToneBadge> : null}
        </div>

        {item.pertanyaan ? (
          <div className="rounded-lg bg-muted p-3 text-small">
            <p className="text-caption text-muted-foreground">
              Pertanyaan atau keputusan
            </p>
            <p className="mt-0.5 text-foreground wrap-break-word">
              {item.pertanyaan}
            </p>
          </div>
        ) : null}

        <DetailList columns={2}>
          <DetailItem label="PIC">{actorNames[item.picId]}</DetailItem>
          <DetailItem label="Pihak yang bertindak berikutnya">
            {actorNames[item.nextActorId]}
          </DetailItem>
          <DetailItem label="Tanggal follow-up">
            {labelHariTanggal(item.followUp)}
          </DetailItem>
          <DetailItem label="Deadline hasil">
            {labelHariTanggal(item.deadline)}
          </DetailItem>
          {item.selesaiPada ? (
            <DetailItem label="Selesai pada" className="col-span-2">
              {formatTanggalJam(item.selesaiPada)}
            </DetailItem>
          ) : null}
          {item.hasil ? (
            <DetailItem label="Hasil" className="col-span-2">
              {item.hasil}
            </DetailItem>
          ) : null}
        </DetailList>

        <section className="flex flex-col gap-2">
          <h3 className="text-small font-semibold">Sumber</h3>
          {sumber.length > 0 ? (
            <ul className="flex flex-col gap-1.5">
              {sumber.map((entri, indeks) => {
                const Ikon = ikonSumber[entri.jenis]
                const href = hrefSumber(entri)
                return (
                  <li
                    key={indeks}
                    className="flex items-center gap-2 text-body"
                  >
                    <Ikon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground"
                    />
                    <span className="w-16 shrink-0 text-caption text-muted-foreground">
                      {sumberJenisLabel[entri.jenis]}
                    </span>
                    {href ? (
                      <a
                        href={href}
                        className="min-w-0 rounded-sm text-primary underline-offset-4 wrap-break-word hover:underline"
                      >
                        {entri.label}
                      </a>
                    ) : (
                      <span
                        className={cn(
                          "min-w-0 wrap-break-word",
                          entri.jenis === "tiket" && "font-mono",
                        )}
                      >
                        {entri.label}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="text-small text-muted-foreground wrap-break-word">
              {item.sumber}
            </p>
          )}
        </section>

        <section className="flex flex-col gap-2">
          <h3 className="text-small font-semibold">Riwayat</h3>
          {riwayat.length > 0 ? (
            <ol className="flex flex-col gap-3 border-l pl-4">
              {riwayat.map((peristiwa, indeks) => (
                <li key={indeks} className="relative text-small">
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 -left-[1.3125rem] size-2 rounded-full bg-tone-neutral-solid"
                  />
                  <p>
                    <span className="font-semibold">
                      {riwayatLabel[peristiwa.jenis]}
                    </span>
                    <span className="text-muted-foreground">
                      {" · "}
                      <time dateTime={peristiwa.pada}>
                        {formatTanggalJam(peristiwa.pada)}
                      </time>
                    </span>
                  </p>
                  {peristiwa.catatan ? (
                    <p className="text-muted-foreground wrap-break-word">
                      {peristiwa.catatan}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-small text-muted-foreground">
              Belum ada riwayat.
            </p>
          )}
        </section>
      </div>

      <DialogFooter className="shrink-0 flex-wrap">
        {!diarsipkan ? (
          <Button
            type="button"
            variant="outline"
            autoFocus={fokus === "arsip"}
            onClick={onArsip}
          >
            <Archive />
            Arsipkan
          </Button>
        ) : null}
        {!diarsipkan ? (
          <Button
            type="button"
            variant="outline"
            autoFocus={fokus === "edit"}
            onClick={onEdit}
          >
            <Pencil />
            Edit
          </Button>
        ) : null}
        {isAktif(item) ? (
          <Button
            type="button"
            autoFocus={fokus === "selesai"}
            onClick={onSelesai}
          >
            <CircleCheck />
            Tandai selesai
          </Button>
        ) : (
          <Button
            type="button"
            autoFocus={fokus === "buka"}
            onClick={onBukaKembali}
          >
            <RotateCcw />
            {diarsipkan ? "Keluarkan dari arsip" : "Buka kembali"}
          </Button>
        )}
      </DialogFooter>
    </div>
  )
}
