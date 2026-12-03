import { SourceStamp } from "@/components/data"
import type { SumberLaporan } from "@/lib/laporan"

export function StempelSumber({ sumber }: { sumber: SumberLaporan | undefined }) {
  if (!sumber) return null
  return (
    <SourceStamp
      source={sumber.nama}
      updatedAt={sumber.disinkronPada}
      state={sumber.state ?? undefined}
    />
  )
}

export default function DaftarSumber({
  sumber,
}: {
  sumber: readonly SumberLaporan[]
}) {
  return (
    <ul className="flex flex-col gap-3">
      {sumber.map((s) => (
        <li
          key={s.id}
          className="grid grid-cols-[8.5rem_minmax(0,1fr)] items-start gap-x-4"
        >
          <span className="text-small font-medium text-foreground">{s.nama}</span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <StempelSumber sumber={s} />
            <span className="text-caption text-muted-foreground">
              {s.cakupan}
              {s.catatan ? ` · ${s.catatan}` : ""}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}
