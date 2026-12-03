import type { MouseEvent, ReactNode } from "react"
import { CircleAlert } from "lucide-react"
import { SourceStamp } from "@/components/data"
import { formatJam, formatTanggal } from "@/lib/format"
import {
  keadaanDariStatus,
  namaSumber,
  type JenisTautan,
  type KategoriStatus,
  type StateSync,
  type SumberId,
} from "@/lib/integrasi"
import type { Tone } from "@/lib/status"
import { cn } from "@/lib/utils"

export const jagaFokusField = (event: MouseEvent) => event.preventDefault()

export const kategoriMeta: Record<KategoriStatus, { label: string; tone: Tone }> = {
  "to-do": { label: "To Do", tone: "neutral" },
  "in-progress": { label: "In Progress", tone: "info" },
  done: { label: "Done", tone: "success" },
}

export const jenisMeta: Record<JenisTautan, { label: string; tone: Tone }> = {
  otomatis: { label: "Cocok dari kode", tone: "success" },
  manual: { label: "Manual", tone: "info" },
  belum: { label: "Belum cocok", tone: "warning" },
}

export function WaktuDuaBaris({ nilai }: { nilai: string }) {
  return (
    <time dateTime={new Date(nilai).toISOString()} className="flex flex-col tabular-nums">
      <span>{formatTanggal(nilai)}</span>
      <span className="text-caption font-normal text-muted-foreground">
        {formatJam(nilai)}
      </span>
    </time>
  )
}

export function StempelSumber({
  id,
  sync,
  online,
  className,
}: {
  id: SumberId
  sync: StateSync
  online: boolean
  className?: string
}) {
  const state = !online ? "offline" : (keadaanDariStatus(sync) ?? undefined)
  const lama = state === "gagal" || state === "offline"
  return (
    <SourceStamp
      source={lama ? `${namaSumber[id]}, data terakhir yang berhasil ditarik` : namaSumber[id]}
      updatedAt={sync.berhasilPada}
      state={state}
      className={className}
    />
  )
}

export function PesanGalat({
  id,
  children,
  className,
}: {
  id: string
  children: ReactNode
  className?: string
}) {
  return (
    <p
      id={id}
      className={cn(
        "flex items-start gap-1.5 text-small text-destructive",
        className,
      )}
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

export function Kepala({
  id,
  children,
  aksi,
}: {
  id?: string
  children: ReactNode
  aksi?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 id={id} className="text-body font-semibold text-foreground">
        {children}
      </h3>
      {aksi}
    </div>
  )
}
