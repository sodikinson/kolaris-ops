export const DEFAULT_COLUMN_WIDTH = "8rem"
export const PRIMARY_MIN_WIDTH = "14rem"

export type ColumnLayout = {
  primary?: boolean
  width?: string
  hideBelowXl?: boolean
}

export function columnWidth({ width }: ColumnLayout) {
  return width ?? DEFAULT_COLUMN_WIDTH
}

function minWidth(columns: readonly ColumnLayout[], includeHidden: boolean) {
  const parts = columns
    .filter(
      (column) =>
        !column.primary && (includeHidden || !column.hideBelowXl),
    )
    .map(columnWidth)
  return `calc(${[PRIMARY_MIN_WIDTH, ...parts].join(" + ")})`
}

export function tableMinWidths(columns: readonly ColumnLayout[]) {
  return {
    base: minWidth(columns, false),
    xl: minWidth(columns, true),
  }
}
