import {
  CircleX,
  Inbox,
  RefreshCwOff,
  TriangleAlert,
  WifiOff,
  type LucideIcon,
  type LucideProps,
} from "lucide-react"
import {
  dataStateMeta,
  type DataStateIconName,
  type DataStateKind,
} from "@/lib/status"

const icons: Record<DataStateIconName, LucideIcon> = {
  inbox: Inbox,
  "refresh-cw-off": RefreshCwOff,
  "triangle-alert": TriangleAlert,
  "wifi-off": WifiOff,
  "circle-x": CircleX,
}

export type DataStateIconProps = Omit<LucideProps, "ref"> & {
  kind: DataStateKind
}

export function DataStateIcon({ kind, ...props }: DataStateIconProps) {
  const Icon = icons[dataStateMeta[kind].icon]
  return <Icon aria-hidden="true" {...props} />
}
