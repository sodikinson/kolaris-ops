import * as React from "react"
import {
  filterFn_arrHas,
  functionalUpdate,
  useTable,
  type ColumnFiltersState,
  type PaginationState,
  type RowData,
  type SortingState,
} from "@tanstack/react-table"
import { DataState } from "@/components/data"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { DataTableColumnHeader } from "./DataTableColumnHeader"
import { DataTablePagination } from "./DataTablePagination"
import { DataTableToolbar, type DataTableFacetControl } from "./DataTableToolbar"
import { dataTableFeatures, type DataTableColumnDef } from "./features"
import { columnWidth, tableMinWidths } from "./layout"

export type DataTableFacet = {
  columnId: string
  title: string
  options: { value: string; label: string }[]
}

export type DataTableProps<TData extends RowData> = {
  columns: DataTableColumnDef<TData>[]
  data: readonly TData[]
  getRowId: (row: TData) => string
  searchPlaceholder?: string
  searchableColumns?: string[]
  facets?: DataTableFacet[]
  onRowOpen?: (row: TData) => void
  pageSize?: number
  initialSorting?: SortingState
  emptyState?: React.ReactNode
  toolbarActions?: React.ReactNode
  onReset?: () => void
  caption?: string
  className?: string
}

const ROW_HEIGHT_REM = 2.75
const MIN_BODY_ROWS = 4
const BASE_PAGE_SIZES = [10, 20, 50]
const NO_FACETS: DataTableFacet[] = []
const NO_SORTING: SortingState = []

const INTERACTIVE_SELECTOR =
  'a[href],button,input,select,textarea,label,summary,[role="button"],[role="link"],[role="checkbox"],[role="switch"],[role="menuitem"],[contenteditable="true"],[data-row-ignore]'

const defaultColumn = { filterFn: filterFn_arrHas }

function shouldIgnoreRowEvent(event: React.SyntheticEvent<HTMLElement>) {
  const { target, currentTarget } = event
  if (!(target instanceof Element) || !currentTarget.contains(target)) {
    return true
  }
  const interactive = target.closest(INTERACTIVE_SELECTOR)
  return (
    interactive !== null &&
    currentTarget.contains(interactive) &&
    !interactive.hasAttribute("data-row-open")
  )
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  searchPlaceholder = "Cari…",
  searchableColumns,
  facets = NO_FACETS,
  onRowOpen,
  pageSize = 10,
  initialSorting = NO_SORTING,
  emptyState,
  toolbarActions,
  onReset,
  caption,
  className,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = React.useState<SortingState>(initialSorting)
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize,
  })
  const searchRef = React.useRef<HTMLInputElement>(null)

  const goToFirstPage = () =>
    setPagination((previous) =>
      previous.pageIndex === 0 ? previous : { ...previous, pageIndex: 0 }
    )

  const table = useTable({
    features: dataTableFeatures,
    columns,
    data,
    getRowId,
    defaultColumn,
    state: { sorting, columnFilters, globalFilter, pagination },
    onSortingChange: (updater) => {
      setSorting((previous) => functionalUpdate(updater, previous))
      goToFirstPage()
    },
    onColumnFiltersChange: (updater) => {
      setColumnFilters((previous) => functionalUpdate(updater, previous))
      goToFirstPage()
    },
    onGlobalFilterChange: (updater) => {
      setGlobalFilter((previous) => functionalUpdate(updater, previous))
      goToFirstPage()
    },
    onPaginationChange: (updater) =>
      setPagination((previous) => functionalUpdate(updater, previous)),
    globalFilterFn: "includesString",
    getColumnCanGlobalFilter: searchableColumns
      ? (column) => searchableColumns.includes(column.id)
      : undefined,
    sortDescFirst: false,
    autoResetPageIndex: false,
  })

  const pageCount = table.getPageCount()
  React.useEffect(() => {
    if (pageCount > 0 && pagination.pageIndex >= pageCount) {
      setPagination((previous) => ({ ...previous, pageIndex: pageCount - 1 }))
    }
  }, [pageCount, pagination.pageIndex])

  const resetFilters = () => {
    setGlobalFilter("")
    setColumnFilters([])
    goToFirstPage()
    onReset?.()
    searchRef.current?.focus()
  }

  const rows = table.getRowModel().rows
  const filteredCount = table.getRowCount()
  const leafColumns = table.getAllLeafColumns()
  const hiddenCount = leafColumns.filter(
    (column) => column.columnDef.meta?.hideBelowXl
  ).length
  const visibleCount = leafColumns.length - hiddenCount
  const layouts = leafColumns.map((column) => ({
    primary: column.columnDef.meta?.primary,
    width: column.columnDef.meta?.width,
    hideBelowXl: column.columnDef.meta?.hideBelowXl,
  }))
  const hasPrimary = layouts.some((layout) => layout.primary)
  const minWidths = tableMinWidths(layouts)
  const isFiltered = globalFilter !== "" || columnFilters.length > 0
  const reservedRows = Math.max(
    Math.min(pagination.pageSize, data.length),
    MIN_BODY_ROWS
  )
  const fillerRows = Math.max(reservedRows - rows.length, 0)

  const pageSizeOptions = Array.from(
    new Set([...BASE_PAGE_SIZES, pageSize])
  ).sort((a, b) => a - b)

  const facetControls: DataTableFacetControl[] = []
  for (const facet of facets) {
    const column = table.getColumn(facet.columnId)
    if (!column) continue
    const counts = column.getFacetedUniqueValues()
    facetControls.push({
      columnId: facet.columnId,
      title: facet.title,
      options: facet.options.map((option) => ({
        ...option,
        count: counts.get(option.value) ?? 0,
      })),
      selected: (column.getFilterValue() as string[] | undefined) ?? [],
      onChange: (selected) =>
        column.setFilterValue(selected.length > 0 ? selected : undefined),
    })
  }

  const toolbar = (
    <DataTableToolbar
      showFilters={data.length > 0}
      search={globalFilter}
      searchPlaceholder={searchPlaceholder}
      searchRef={searchRef}
      onSearchChange={(search) => {
        setGlobalFilter(search)
        goToFirstPage()
      }}
      facets={facetControls}
      isFiltered={isFiltered}
      onReset={resetFilters}
      actions={toolbarActions}
    />
  )

  if (data.length === 0) {
    return (
      <Card className={cn("overflow-hidden", className)}>
        {toolbar}
        <div className="flex min-h-56 flex-col items-center justify-center gap-2 px-card py-12 text-center">
          {emptyState ?? (
            <DataState
              kind="kosong"
              variant="inline"
              className="max-w-md text-left"
            />
          )}
        </div>
      </Card>
    )
  }

  return (
    <Card className={cn("overflow-hidden", className)}>
      {toolbar}
      <Table
        className={cn(
          "text-body",
          hasPrimary &&
            "table-fixed min-w-(--table-min) xl:min-w-(--table-min-xl)"
        )}
        style={
          hasPrimary
            ? ({
                "--table-min": minWidths.base,
                "--table-min-xl": minWidths.xl,
              } as React.CSSProperties)
            : undefined
        }
      >
        {caption && <TableCaption className="sr-only">{caption}</TableCaption>}
        {hasPrimary && (
          <colgroup>
            {layouts.map((layout, index) => (
              <col
                key={leafColumns[index]!.id}
                style={layout.primary ? undefined : { width: columnWidth(layout) }}
                className={layout.hideBelowXl ? "hidden xl:table-column" : undefined}
              />
            ))}
          </colgroup>
        )}
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow
              key={headerGroup.id}
              className="border-t hover:bg-transparent"
            >
              {headerGroup.headers.map((header) => {
                const { column } = header
                const meta = column.columnDef.meta
                const canSort = column.getCanSort()
                const sorted = column.getIsSorted()
                const alignRight = meta?.align === "right"
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      canSort
                        ? sorted === "asc"
                          ? "ascending"
                          : sorted === "desc"
                            ? "descending"
                            : "none"
                        : undefined
                    }
                    className={cn(
                      "h-10 bg-muted px-3 text-caption text-muted-foreground first:pl-card last:pr-card",
                      alignRight && "text-right",
                      meta?.hideBelowXl && "hidden xl:table-cell"
                    )}
                  >
                    {canSort ? (
                      <DataTableColumnHeader
                        column={column}
                        align={alignRight ? "right" : "left"}
                      >
                        <table.FlexRender header={header} />
                      </DataTableColumnHeader>
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                )
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {filteredCount === 0 ? (
            <TableRow className="border-0 hover:bg-transparent">
              <TableCell
                colSpan={visibleCount}
                className="p-0 whitespace-normal"
                style={{ height: `${reservedRows * ROW_HEIGHT_REM}rem` }}
              >
                <div className="flex justify-center px-card">
                  <DataState
                    kind="kosong"
                    variant="inline"
                    className="max-w-xl text-left"
                    title="Tidak ada hasil untuk filter ini."
                    description="Ubah kata kunci atau filter, atau reset untuk melihat semua baris."
                    action={
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="bg-card"
                        onClick={resetFilters}
                      >
                        Reset filter
                      </Button>
                    }
                  />
                </div>
              </TableCell>
              {hiddenCount > 0 && (
                <TableCell colSpan={hiddenCount} className="hidden p-0 xl:table-cell" />
              )}
            </TableRow>
          ) : (
            <>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  onClick={
                    onRowOpen
                      ? (event) => {
                          if (!shouldIgnoreRowEvent(event)) {
                            onRowOpen(row.original)
                          }
                        }
                      : undefined
                  }
                  className={cn(
                    "h-11 hover:bg-accent",
                    onRowOpen && "cursor-pointer"
                  )}
                >
                  {row.getAllCells().map((cell) => {
                    const meta = cell.column.columnDef.meta
                    const isPrimary = meta?.primary === true
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn(
                          "px-3 py-0 first:pl-card last:pr-card",
                          meta?.align === "right" && "text-right tabular-nums",
                          hasPrimary && "truncate",
                          meta?.hideBelowXl && "hidden xl:table-cell"
                        )}
                      >
                        {isPrimary && onRowOpen ? (
                          <button
                            type="button"
                            data-row-open=""
                            className="block w-full truncate rounded-sm text-left font-medium focus-visible:-outline-offset-2!"
                          >
                            <table.FlexRender cell={cell} />
                          </button>
                        ) : (
                          <table.FlexRender cell={cell} />
                        )}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
              {fillerRows > 0 && (
                <TableRow
                  aria-hidden="true"
                  className="border-0 hover:bg-transparent"
                >
                  <TableCell
                    colSpan={visibleCount}
                    className="p-0"
                    style={{ height: `${fillerRows * ROW_HEIGHT_REM}rem` }}
                  />
                  {hiddenCount > 0 && (
                    <TableCell
                      colSpan={hiddenCount}
                      className="hidden p-0 xl:table-cell"
                    />
                  )}
                </TableRow>
              )}
            </>
          )}
        </TableBody>
      </Table>
      <DataTablePagination
        pageIndex={pagination.pageIndex}
        pageSize={pagination.pageSize}
        total={filteredCount}
        pageSizeOptions={pageSizeOptions}
        canPreviousPage={table.getCanPreviousPage()}
        canNextPage={table.getCanNextPage()}
        onPreviousPage={() => table.previousPage()}
        onNextPage={() => table.nextPage()}
        onPageSizeChange={(size) => table.setPageSize(size)}
      />
    </Card>
  )
}
