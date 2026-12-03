import type * as React from "react"
import type { Column, RowData } from "@tanstack/react-table"
import { ArrowDownIcon, ArrowUpIcon, ChevronsUpDownIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import type { DataTableFeatures } from "./features"

type DataTableColumnHeaderProps<TData extends RowData> = {
  column: Column<DataTableFeatures, TData, unknown>
  align?: "left" | "right"
  children: React.ReactNode
}

export function DataTableColumnHeader<TData extends RowData>({
  column,
  align = "left",
  children,
}: DataTableColumnHeaderProps<TData>) {
  const sorted = column.getIsSorted()
  const Icon =
    sorted === "asc"
      ? ArrowUpIcon
      : sorted === "desc"
        ? ArrowDownIcon
        : ChevronsUpDownIcon

  return (
    <button
      type="button"
      onClick={() => column.toggleSorting()}
      className={cn(
        "-mx-2 inline-flex h-7 items-center gap-1 rounded-md px-2 text-caption transition-colors hover:bg-accent hover:text-foreground",
        align === "right" && "flex-row-reverse",
        sorted ? "text-foreground" : "text-muted-foreground"
      )}
    >
      {children}
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
    </button>
  )
}
