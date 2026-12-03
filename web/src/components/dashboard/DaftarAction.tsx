import { SignalList, type SignalItem } from "@/components/data"
import { actorNames, type ActionItem } from "@/fixtures"
import { namaSingkat, type Tampilan } from "@/lib/actions"
import { formatTanggalPendek } from "@/lib/format"
import { hrefAction, hrefTampilan } from "@/lib/ringkasan"
import { actionStatusMeta } from "@/lib/status"
import { tanggalDariKunci } from "@/lib/tanggal"

const BATAS_BARIS = 5

function baris(item: ActionItem, tanggal: "deadline" | "followUp"): SignalItem {
  const meta = actionStatusMeta[item.status]
  const label = tanggal === "deadline" ? "Deadline" : "Follow-up"
  return {
    id: item.id,
    tone: meta.tone,
    href: hrefAction(item.id),
    text: (
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span className="shrink-0 font-mono text-caption text-muted-foreground">
            {item.key}
          </span>
          <span className="min-w-0 truncate" title={item.judul}>
            {item.judul}
          </span>
        </span>
        <span className="text-caption text-muted-foreground">
          {meta.label} · PIC {namaSingkat(actorNames[item.picId])} · Berikutnya{" "}
          {namaSingkat(actorNames[item.nextActorId])} · {label}{" "}
          {formatTanggalPendek(tanggalDariKunci(item[tanggal]))}
        </span>
      </span>
    ),
  }
}

export function KelompokAction({
  judul,
  tampilan,
  items,
  tanggal,
}: {
  judul: string
  tampilan: Tampilan
  items: readonly ActionItem[]
  tanggal: "deadline" | "followUp"
}) {
  const tampil = items.slice(0, BATAS_BARIS)
  const sisa = items.length - tampil.length

  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-small font-semibold text-foreground">
          {judul}{" "}
          <span className="font-normal text-muted-foreground tabular-nums">
            ({items.length})
          </span>
        </h3>
        <a
          href={hrefTampilan(tampilan)}
          className="rounded-sm text-small text-primary underline-offset-4 hover:underline"
        >
          {sisa > 0 ? `Lihat semua ${items.length}` : "Buka di Action Tracker"}
        </a>
      </div>
      {items.length > 0 ? (
        <SignalList items={tampil.map((item) => baris(item, tanggal))} />
      ) : (
        <p className="py-2 text-small text-muted-foreground">
          Tidak ada action di kelompok ini.
        </p>
      )}
    </section>
  )
}

