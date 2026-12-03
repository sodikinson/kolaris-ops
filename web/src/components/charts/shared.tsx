import * as React from "react"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import type { ChartConfig } from "@/components/ui/chart"
import { formatAngka } from "@/lib/format"

const CHART_TOKENS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const

export type ChartColor = (typeof CHART_TOKENS)[number] | `var(--${string})`

export type ValueFormatter = (value: number) => string

export type ChartSeries<T> = {
  key: Extract<keyof T, string>
  label: string
  color?: ChartColor
}

export type ChartProps<T extends object> = {
  data: readonly T[]
  xKey: Extract<keyof T, string>
  series: readonly ChartSeries<T>[]
  valueFormatter?: ValueFormatter
  height?: number
  ariaLabel: string
}

export const DEFAULT_HEIGHT = 280

const EMPTY_CELL = "Tidak ada data"
const INITIAL_WIDTH = 320
const TICK_FONT_SIZE = 12
const TICK_CHAR_WIDTH = 8
const TICK_GUTTER = 16

export const formatNumber: ValueFormatter = (value) => formatAngka(value, 3)

export const gridProps = {
  vertical: false,
  strokeDasharray: "4 4",
  stroke: "var(--chart-grid)",
} as const

export const xAxisProps = {
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
  tick: { fontSize: TICK_FONT_SIZE },
} as const

export const yAxisProps = {
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
  tickCount: 5,
  tick: { fontSize: TICK_FONT_SIZE },
} as const

// width="auto" under-measured and clipped tick labels in Recharts 3.8.0, so size from the formatted peak instead
export function yAxisWidth<T extends object>(
  data: readonly T[],
  series: readonly ChartSeries<T>[],
  format: ValueFormatter
) {
  let peak = 0
  for (const row of data) {
    for (const item of series) {
      const value = toNumber(row[item.key])
      if (value !== null) peak = Math.max(peak, Math.abs(value))
    }
  }
  const longest = Math.max(format(peak).length, format(peak * 1.2).length)
  return Math.ceil(longest * TICK_CHAR_WIDTH) + TICK_GUTTER
}

export const seriesVar = (key: string) => `var(--color-${key})`

function resolveColor(color: ChartColor | undefined, index: number) {
  const token = color ?? CHART_TOKENS[index % CHART_TOKENS.length]!
  return token.startsWith("var(") ? token : `var(--${token})`
}

export function buildChartConfig<T>(series: readonly ChartSeries<T>[]) {
  const config: ChartConfig = {}
  series.forEach((item, index) => {
    config[item.key] = {
      label: item.label,
      color: resolveColor(item.color, index),
    }
  })
  return config
}

function toNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null
}

export function tooltipContent(xKey: string, format: ValueFormatter) {
  return (
    <ChartTooltipContent
      className="min-w-40 gap-2 px-3 py-2 text-small"
      labelFormatter={(_, payload) => String(payload[0]?.payload?.[xKey] ?? "")}
      formatter={(value, name, item) => {
        const numeric = toNumber(value)
        return (
          <>
            <span
              className="size-2.5 shrink-0 rounded-xs bg-(--swatch)"
              style={{ "--swatch": item.color } as React.CSSProperties}
            />
            <span className="flex flex-1 items-center justify-between gap-4 leading-none">
              <span className="text-muted-foreground">{name}</span>
              <span className="font-semibold text-foreground tabular-nums">
                {numeric === null ? EMPTY_CELL : format(numeric)}
              </span>
            </span>
          </>
        )
      }}
    />
  )
}

type ChartFigureProps<T extends object> = Omit<ChartProps<T>, "valueFormatter" | "height"> & {
  xHeader: string
  format: ValueFormatter
  height: number
  config: ChartConfig
  children: React.ComponentProps<typeof ChartContainer>["children"]
}

export function ChartFigure<T extends object>({
  ariaLabel,
  xHeader,
  data,
  xKey,
  series,
  format,
  height,
  config,
  children,
}: ChartFigureProps<T>) {
  return (
    <figure aria-label={ariaLabel} className="relative w-full">
      <ChartContainer
        config={config}
        aria-hidden="true"
        className="aspect-auto w-full overflow-hidden text-caption"
        style={{ height }}
        initialDimension={{ width: INITIAL_WIDTH, height }}
      >
        {children}
      </ChartContainer>
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead>
          <tr>
            <th scope="col">{xHeader}</th>
            {series.map((item) => (
              <th key={item.key} scope="col">
                {item.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index}>
              <th scope="row">{String(row[xKey])}</th>
              {series.map((item) => {
                const value = toNumber(row[item.key])
                return (
                  <td key={item.key}>
                    {value === null ? EMPTY_CELL : format(value)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
