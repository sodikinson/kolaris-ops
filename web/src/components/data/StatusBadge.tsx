import { actionStatusMeta, type ActionStatus } from "@/lib/status"
import { ToneBadge, type ToneBadgeProps } from "./ToneBadge"

export type StatusBadgeProps = Omit<
  ToneBadgeProps,
  "tone" | "dot" | "children"
> & {
  status: ActionStatus
}

export function StatusBadge({ status, ...props }: StatusBadgeProps) {
  const { label, tone } = actionStatusMeta[status]

  return (
    <ToneBadge tone={tone} dot {...props}>
      {label}
    </ToneBadge>
  )
}
