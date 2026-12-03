import type { ComponentProps } from "react"
import { Database } from "lucide-react"
import { formatTanggalJam } from "@/lib/format"
import {
  dataStateMeta,
  teksTanpaWaktu,
  toneClasses,
  type DataStateKind,
} from "@/lib/status"
import { cn } from "@/lib/utils"
import { DataStateIcon } from "./DataStateIcon"

export type SourceStampProps = Omit<ComponentProps<"p">, "children"> & {
  source: string
  updatedAt: Date | string | null
  state?: DataStateKind
}

export function SourceStamp({
  source,
  updatedAt,
  state,
  className,
  ...props
}: SourceStampProps) {
  const meta = state ? dataStateMeta[state] : undefined
  const belumPernah = updatedAt === null
  const tanpaWaktu = belumPernah ? teksTanpaWaktu(state) : null
  const stateLabel =
    meta && !(belumPernah && state === "belum-sinkron") ? meta.title : undefined

  return (
    <p
      className={cn(
        "flex items-start gap-1.5 text-caption",
        meta ? toneClasses[meta.tone].fg : "text-muted-foreground",
        className,
      )}
      {...props}
    >
      {state ? (
        <DataStateIcon kind={state} className="mt-px size-3.5 shrink-0" />
      ) : (
        <Database aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      )}
      <span>
        Sumber: {source}
        {belumPernah ? (
          tanpaWaktu ? ` · ${tanpaWaktu}` : null
        ) : (
          <>
            {" "}
            ·{" "}
            <time
              dateTime={new Date(updatedAt).toISOString()}
              className="whitespace-nowrap"
            >
              {formatTanggalJam(updatedAt)}
            </time>
          </>
        )}
        {stateLabel ? ` · ${stateLabel}` : null}
      </span>
    </p>
  )
}
