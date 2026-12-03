import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatAngka } from "@/lib/format"

type DataTablePaginationProps = {
  pageIndex: number
  pageSize: number
  total: number
  pageSizeOptions: number[]
  canPreviousPage: boolean
  canNextPage: boolean
  onPreviousPage: () => void
  onNextPage: () => void
  onPageSizeChange: (pageSize: number) => void
}

export function DataTablePagination({
  pageIndex,
  pageSize,
  total,
  pageSizeOptions,
  canPreviousPage,
  canNextPage,
  onPreviousPage,
  onNextPage,
  onPageSizeChange,
}: DataTablePaginationProps) {
  const pageSizeId = React.useId()
  const previousRef = React.useRef<HTMLButtonElement>(null)
  const nextRef = React.useRef<HTMLButtonElement>(null)
  const from = total === 0 ? 0 : pageIndex * pageSize + 1
  const to = Math.min(total, (pageIndex + 1) * pageSize)
  const lastPageIndex = Math.max(Math.ceil(total / pageSize) - 1, 0)

  const handoff = React.useRef<"previous" | "next" | null>(null)

  React.useEffect(() => {
    const target =
      handoff.current === "previous"
        ? previousRef.current
        : handoff.current === "next"
          ? nextRef.current
          : null
    handoff.current = null
    target?.focus()
  }, [pageIndex])

  const goPrevious = () => {
    if (pageIndex - 1 <= 0) handoff.current = "next"
    onPreviousPage()
  }
  const goNext = () => {
    if (pageIndex + 1 >= lastPageIndex) handoff.current = "previous"
    onNextPage()
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t px-card py-3 text-small text-muted-foreground">
      <div className="flex items-center gap-2">
        <label htmlFor={pageSizeId}>Baris per halaman</label>
        <Select
          value={String(pageSize)}
          onValueChange={(value) => onPageSizeChange(Number(value))}
        >
          <SelectTrigger
            id={pageSizeId}
            size="sm"
            className="bg-card text-small text-foreground"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageSizeOptions.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-3">
        <span aria-live="polite" className="tabular-nums">
          {total === 0
            ? "0 dari 0"
            : `${formatAngka(from)}–${formatAngka(to)} dari ${formatAngka(total)}`}
        </span>
        <div className="flex items-center gap-1">
          <Button
            ref={previousRef}
            type="button"
            variant="outline"
            size="icon-sm"
            className="bg-card"
            aria-label="Halaman sebelumnya"
            disabled={!canPreviousPage}
            onClick={goPrevious}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            ref={nextRef}
            type="button"
            variant="outline"
            size="icon-sm"
            className="bg-card"
            aria-label="Halaman berikutnya"
            disabled={!canNextPage}
            onClick={goNext}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
    </div>
  )
}
