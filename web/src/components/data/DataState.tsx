import type { ComponentProps, ReactNode } from "react"
import { Card } from "@/components/ui/card"
import { dataStateMeta, toneClasses, type DataStateKind } from "@/lib/status"
import { cn } from "@/lib/utils"
import { DataStateIcon } from "./DataStateIcon"

export type DataStateProps = Omit<ComponentProps<"div">, "title"> & {
  kind: DataStateKind
  variant?: "full" | "inline"
  title?: ReactNode
  description?: ReactNode
  detail?: ReactNode
  action?: ReactNode
}

export function DataState({
  kind,
  variant = "full",
  title,
  description,
  detail,
  action,
  className,
  ...props
}: DataStateProps) {
  const meta = dataStateMeta[kind]
  const classes = toneClasses[meta.tone]
  const role = kind === "gagal" ? "alert" : "status"
  const judul = title ?? meta.title
  const uraian = description === undefined ? meta.description : description

  if (variant === "inline") {
    return (
      <div
        role={role}
        className={cn(
          "flex items-center gap-3 rounded-lg border bg-muted px-4 py-3",
          className,
        )}
        {...props}
      >
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-full",
            classes.soft,
            classes.fg,
          )}
        >
          <DataStateIcon kind={kind} className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-small text-muted-foreground">
            <span className="font-semibold text-foreground">{judul}</span>
            {uraian ? <> {uraian}</> : null}
          </p>
          {detail ? (
            <p className="text-caption text-muted-foreground">{detail}</p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    )
  }

  return (
    <Card
      role={role}
      className={cn("items-center gap-3 px-card py-10 text-center", className)}
      {...props}
    >
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-full",
          classes.soft,
          classes.fg,
        )}
      >
        <DataStateIcon kind={kind} className="size-5" />
      </span>
      <div className="flex max-w-md flex-col gap-1">
        <p className="text-card-title text-foreground">{judul}</p>
        {uraian ? (
          <div className="text-small text-muted-foreground">{uraian}</div>
        ) : null}
      </div>
      {detail ? (
        <p className="text-caption text-muted-foreground">{detail}</p>
      ) : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </Card>
  )
}
