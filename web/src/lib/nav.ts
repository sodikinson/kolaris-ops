import {
  CalendarDays,
  FileChartColumn,
  FolderOpen,
  History,
  LayoutDashboard,
  ListChecks,
  Settings,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  group: "main" | "bottom"
}

export interface SubNavItem {
  href: string
  label: string
}

export const navItems: readonly NavItem[] = [
  { href: "/", label: "Ringkasan", icon: LayoutDashboard, group: "main" },
  { href: "/actions", label: "Action Tracker", icon: ListChecks, group: "main" },
  { href: "/kalender", label: "Kalender", icon: CalendarDays, group: "main" },
  { href: "/retrospective", label: "Retrospective", icon: History, group: "main" },
  { href: "/laporan", label: "Laporan", icon: FileChartColumn, group: "main" },
  { href: "/dokumen", label: "Dokumen", icon: FolderOpen, group: "main" },
  { href: "/pengaturan", label: "Pengaturan", icon: Settings, group: "bottom" },
]

export const pengaturanNav: readonly SubNavItem[] = [
  { href: "/pengaturan", label: "Ikhtisar" },
  { href: "/pengaturan/integrasi", label: "Integrasi" },
  { href: "/pengaturan/backup", label: "Backup & Restore" },
]

const stripTrailingSlash = (path: string) => path.replace(/\/+$/, "") || "/"

export function isActivePath(currentPath: string, href: string) {
  const current = stripTrailingSlash(currentPath)
  const target = stripTrailingSlash(href)
  if (target === "/") return current === "/"
  return current === target || current.startsWith(`${target}/`)
}

export function isSamePath(currentPath: string, href: string) {
  return stripTrailingSlash(currentPath) === stripTrailingSlash(href)
}
