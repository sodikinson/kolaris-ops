import type { ComponentProps, ReactNode } from "react"
import {
  CircleCheck,
  CircleX,
  Info,
  TriangleAlert,
  X,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { toneClasses } from "@/lib/status"
import { cn } from "@/lib/utils"

export type NoticeTone = "success" | "info" | "warning" | "danger"

const noticeMeta: Record<NoticeTone, { icon: LucideIcon; label: string }> = {
  success: { icon: CircleCheck, label: "Berhasil" },
  info: { icon: Info, label: "Informasi" },
  warning: { icon: TriangleAlert, label: "Peringatan" },
  danger: { icon: CircleX, label: "Galat" },
}

export type NoticeProps = Omit<ComponentProps<"div">, "title"> & {
  tone: NoticeTone
  title: ReactNode
  onDismiss?: () => void
  action?: ReactNode
}

export function Notice({
  tone,
  title,
  children,
  onDismiss,
  action,
  className,
  ...props
}: NoticeProps) {
  const { icon: Icon, label } = noticeMeta[tone]
  const classes = toneClasses[tone]

  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-lg border px-4 py-3",
        classes.soft,
        classes.fg,
        className,
      )}
      {...props}
    >
      <Icon aria-hidden="true" className="mt-px size-4 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-small font-semibold">
          <span className="sr-only">{label}: </span>
          {title}
        </p>
        {children ? <div className="mt-0.5 text-small">{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
      {onDismiss ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Tutup pemberitahuan"
          className="-my-1.5 -mr-2 shrink-0 cursor-pointer"
          onClick={onDismiss}
        >
          <X />
        </Button>
      ) : null}
    </div>
  )
}
