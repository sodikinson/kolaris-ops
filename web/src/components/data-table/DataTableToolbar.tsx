import * as React from "react"
import { ListFilterIcon, SearchIcon, XIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

export type DataTableFacetControl = {
  columnId: string
  title: string
  options: { value: string; label: string; count: number }[]
  selected: string[]
  onChange: (selected: string[]) => void
}

type DataTableToolbarProps = {
  showFilters: boolean
  search: string
  searchPlaceholder: string
  searchRef: React.Ref<HTMLInputElement>
  onSearchChange: (search: string) => void
  facets: DataTableFacetControl[]
  isFiltered: boolean
  onReset: () => void
  actions?: React.ReactNode
}

function FacetFilter({ facet }: { facet: DataTableFacetControl }) {
  const uid = React.useId()
  const selected = new Set(facet.selected)

  const toggle = (value: string, checked: boolean) =>
    facet.onChange(
      checked
        ? [...facet.selected, value]
        : facet.selected.filter((item) => item !== value)
    )

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="bg-card">
          <ListFilterIcon />
          {facet.title}
          {facet.selected.length > 0 && (
            <Badge variant="secondary" className="px-1.5 tabular-nums">
              {facet.selected.length}
              <span className="sr-only"> dipilih</span>
            </Badge>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={facet.title}
        className="w-60 p-1"
      >
        <div className="flex max-h-72 flex-col overflow-y-auto">
          {facet.options.map((option, index) => {
            const id = `${uid}-${index}`
            return (
              <label
                key={option.value}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-body transition-colors hover:bg-accent"
              >
                <Checkbox
                  id={id}
                  checked={selected.has(option.value)}
                  onCheckedChange={(checked) =>
                    toggle(option.value, checked === true)
                  }
                />
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                <span className="text-small text-muted-foreground tabular-nums">
                  {option.count}
                </span>
              </label>
            )
          })}
        </div>
        {facet.selected.length > 0 && (
          <div className="mt-1 border-t pt-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={() => facet.onChange([])}
            >
              Hapus pilihan
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

export function DataTableToolbar({
  showFilters,
  search,
  searchPlaceholder,
  searchRef,
  onSearchChange,
  facets,
  isFiltered,
  onReset,
  actions,
}: DataTableToolbarProps) {
  if (!showFilters && !actions) return null

  return (
    <div className="flex flex-wrap items-center gap-2 px-card pt-4 pb-3">
      {showFilters && (
        <>
          <div className="relative w-64 max-w-full">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              ref={searchRef}
              type="search"
              value={search}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              onChange={(event) => onSearchChange(event.target.value)}
              className="h-8 bg-card pl-9 [&::-webkit-search-cancel-button]:appearance-none"
            />
          </div>
          {facets.map((facet) => (
            <FacetFilter key={facet.columnId} facet={facet} />
          ))}
          {isFiltered && (
            <Button type="button" variant="ghost" size="sm" onClick={onReset}>
              <XIcon />
              Reset
            </Button>
          )}
        </>
      )}
      {actions && (
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      )}
    </div>
  )
}
