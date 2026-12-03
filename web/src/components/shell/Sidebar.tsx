import { FlaskConical } from "lucide-react"
import { isActivePath, navItems, type NavItem } from "@/lib/nav"
import { cn } from "@/lib/utils"

interface SidebarProps {
  currentPath: string
}

const mainItems = navItems.filter((item) => item.group === "main")
const bottomItems = navItems.filter((item) => item.group === "bottom")
const designSystemHref = "/design-system"

function BrandMark() {
  return (
    <svg
      viewBox="0 0 32 32"
      className="size-8 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="16" cy="10" r="5.5" className="fill-brand" />
      <path
        d="M4 20q3-4 6 0t6 0t6 0t6 0"
        className="stroke-brand-strong"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 27q3-4 6 0t6 0t6 0t6 0"
        className="stroke-brand-strong"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function NavLink({
  item,
  currentPath,
}: {
  item: NavItem
  currentPath: string
}) {
  const active = isActivePath(currentPath, item.href)
  const Icon = item.icon

  return (
    <a
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-10 items-center gap-3 rounded-md px-3 text-body font-medium transition-colors",
        active
          ? "bg-arus text-sidebar-primary-foreground shadow-nav-active"
          : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.75} />
      <span className="truncate">{item.label}</span>
    </a>
  )
}

export default function Sidebar({ currentPath }: SidebarProps) {
  const designSystemActive = isActivePath(currentPath, designSystemHref)

  return (
    <aside
      aria-label="Sidebar"
      className="sticky top-0 flex h-screen w-sidebar shrink-0 flex-col overflow-y-auto border-r border-sidebar-border bg-sidebar px-4 py-6"
    >
      <div className="flex items-center gap-3 px-3 pb-8">
        <BrandMark />
        <div className="min-w-0">
          <p className="truncate text-card-title text-sidebar-foreground">
            kolaris-ops
          </p>
          <p className="truncate text-caption text-muted-foreground">
            Operasional mingguan
          </p>
        </div>
      </div>

      <nav aria-label="Navigasi utama" className="flex flex-1 flex-col">
        <ul className="flex flex-col gap-1">
          {mainItems.map((item) => (
            <li key={item.href}>
              <NavLink item={item} currentPath={currentPath} />
            </li>
          ))}
        </ul>

        <ul className="mt-auto flex flex-col gap-1 border-t border-sidebar-border pt-4">
          {bottomItems.map((item) => (
            <li key={item.href}>
              <NavLink item={item} currentPath={currentPath} />
            </li>
          ))}
          <li>
            <a
              href={designSystemHref}
              aria-current={designSystemActive ? "page" : undefined}
              className={cn(
                "flex h-8 items-center rounded-md px-3 text-small transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                designSystemActive
                  ? "font-semibold text-sidebar-foreground"
                  : "text-muted-foreground"
              )}
            >
              Design system
            </a>
          </li>
        </ul>
      </nav>

      <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-muted px-3 py-2.5">
        <FlaskConical
          aria-hidden="true"
          className="mt-px size-4 shrink-0 text-muted-foreground"
        />
        <div className="min-w-0">
          <p className="text-caption font-semibold text-foreground">Mode contoh</p>
          <p className="text-caption font-normal text-muted-foreground">
            Action, backup dan restore, serta angka action dan status backup di
            Ringkasan tersimpan di workspace lokal. Kartu lain di Ringkasan dan
            halaman lain masih data sintetis.
          </p>
        </div>
      </div>
    </aside>
  )
}
