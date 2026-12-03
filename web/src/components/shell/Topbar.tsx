import type { ReactNode } from "react"

import { Avatar, AvatarFallback } from "@/components/ui/avatar"

interface TopbarProps {
  title: string
  subtitle?: string
  actions?: ReactNode
}

export default function Topbar({ title, subtitle, actions }: TopbarProps) {
  return (
    <header className="flex items-start justify-between gap-6 px-page pt-page pb-5">
      <div className="min-w-0">
        <h1 className="truncate text-page-title text-foreground">{title}</h1>
        {subtitle ? (
          <p className="mt-0.5 text-small text-muted-foreground">{subtitle}</p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-4">
        {actions ? (
          <div className="flex items-center gap-2">{actions}</div>
        ) : null}
        <div className="flex items-center gap-3">
          <Avatar className="size-9">
            <AvatarFallback className="bg-brand-soft text-small font-semibold text-brand-strong">
              AR
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-small font-semibold text-foreground">
              Ari Rudiana
            </p>
            <p className="text-caption text-muted-foreground">CEO</p>
          </div>
        </div>
      </div>
    </header>
  )
}
