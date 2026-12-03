import { isSamePath, type SubNavItem } from "@/lib/nav"
import { cn } from "@/lib/utils"

interface SubNavProps {
  items: readonly SubNavItem[]
  currentPath: string
  ariaLabel: string
  className?: string
}

export default function SubNav({
  items,
  currentPath,
  ariaLabel,
  className,
}: SubNavProps) {
  return (
    <nav aria-label={ariaLabel} className={cn("border-b", className)}>
      <ul className="-mb-px flex gap-1">
        {items.map((item) => {
          const active = isSamePath(currentPath, item.href)

          return (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center rounded-t-md border-b-2 px-3 text-body font-medium transition-colors",
                  active
                    ? "border-brand-strong text-foreground"
                    : "border-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                {item.label}
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
