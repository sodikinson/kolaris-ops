import { SignalList, type SignalItem } from "@/components/data"
import { BarMemuat } from "@/components/data/Memuat"
import {
  namaAktor,
  namaSingkat,
  type ActionItem,
  type Orang,
  type Tampilan,
} from "@/lib/actions"
import { formatTanggalPendek } from "@/lib/format"
import { hrefAction, hrefTampilan } from "@/lib/ringkasan"
import { actionStatusMeta } from "@/lib/status"
import { tanggalDariKunci } from "@/lib/tanggal"

const BATAS_BARIS = 5
const TINGGI_DAFTAR = "min-h-[16.25rem]"

function baris(
  item: ActionItem,
  tanggal: "deadline" | "followUp",
  orang: readonly Orang[],
): SignalItem {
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
          {meta.label} · PIC {namaSingkat(namaAktor(orang, item.picId))} ·
          Berikutnya {namaSingkat(namaAktor(orang, item.nextActorId))} · {label}{" "}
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
  orang,
  tanggal,
  gagal = false,
}: {
  judul: string
  tampilan: Tampilan
  items: readonly ActionItem[] | null
  orang: readonly Orang[]
  tanggal: "deadline" | "followUp"
  gagal?: boolean
}) {
  const tampil = items?.slice(0, BATAS_BARIS) ?? []
  const sisa = (items?.length ?? 0) - tampil.length

  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-small font-semibold text-foreground">
          {judul}{" "}
          {items ? (
            <span className="font-normal text-muted-foreground tabular-nums">
              ({items.length})
            </span>
          ) : null}
        </h3>
        <a
          href={hrefTampilan(tampilan)}
          className="rounded-sm text-small text-primary underline-offset-4 hover:underline"
        >
          {sisa > 0 ? `Lihat semua ${items?.length}` : "Buka di Action Tracker"}
        </a>
      </div>
      <div className={TINGGI_DAFTAR}>
        {items === null ? (
          gagal ? (
            <p className="py-2 text-small text-muted-foreground">
              Data action belum dapat dimuat.
            </p>
          ) : (
            <div role="status" className="flex flex-col">
              <span className="sr-only">Memuat action…</span>
              {Array.from({ length: BATAS_BARIS }, (_, indeks) => (
                <div key={indeks} className="flex h-[3.25rem] items-center gap-3 py-2">
                  <BarMemuat className="size-2 rounded-full" />
                  <BarMemuat className="h-9 flex-1" />
                </div>
              ))}
            </div>
          )
        ) : items.length > 0 ? (
          <SignalList items={tampil.map((item) => baris(item, tanggal, orang))} />
        ) : (
          <p className="py-2 text-small text-muted-foreground">
            Tidak ada action di kelompok ini.
          </p>
        )}
      </div>
    </section>
  )
}
