import type { ReactNode } from "react"
import { ToneBadge } from "@/components/data"
import type { Bukti } from "@/fixtures/retro"
import { buktiMeta } from "@/lib/retro"

export default function BuktiBadge({ bukti }: { bukti: Bukti }) {
  const { label, tone } = buktiMeta[bukti]
  return (
    <ToneBadge tone={tone} dot>
      {label}
    </ToneBadge>
  )
}

export function BarisKedua({
  bukti,
  children,
}: {
  bukti?: Bukti | null
  children: ReactNode
}) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-caption font-normal text-muted-foreground">
      <span className="truncate">{children}</span>
      {bukti ? (
        <span className="shrink-0 xl:hidden">
          <BuktiBadge bukti={bukti} />
        </span>
      ) : null}
    </span>
  )
}
