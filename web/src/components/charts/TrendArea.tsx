import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartTooltip } from "@/components/ui/chart"
import {
  ChartFigure,
  DEFAULT_HEIGHT,
  buildChartConfig,
  formatNumber,
  gridProps,
  seriesVar,
  tooltipContent,
  xAxisProps,
  yAxisProps,
  yAxisWidth,
} from "./shared"
import type { ChartProps } from "./shared"

export type TrendAreaProps<T extends object> = ChartProps<T>

export function TrendArea<T extends object>({
  data,
  xKey,
  series,
  valueFormatter = formatNumber,
  height = DEFAULT_HEIGHT,
  ariaLabel,
}: TrendAreaProps<T>) {
  const gradientId = React.useId().replace(/:/g, "")
  const config = buildChartConfig(series)

  return (
    <ChartFigure
      ariaLabel={ariaLabel}
      xHeader="Periode"
      data={data}
      xKey={xKey}
      series={series}
      format={valueFormatter}
      height={height}
      config={config}
    >
      <AreaChart
        data={data}
        accessibilityLayer={false}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
      >
        <defs>
          {series.map((item, index) => (
            <linearGradient
              key={item.key}
              id={`${gradientId}-${index}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop offset="0%" stopColor={seriesVar(item.key)} stopOpacity={0.35} />
              <stop offset="100%" stopColor={seriesVar(item.key)} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        <CartesianGrid {...gridProps} />
        <XAxis
          {...xAxisProps}
          dataKey={xKey}
          padding={{ left: 16, right: 16 }}
        />
        <YAxis
          {...yAxisProps}
          width={yAxisWidth(data, series, valueFormatter)}
          tickFormatter={(value) => valueFormatter(Number(value))}
        />
        <ChartTooltip
          cursor={{ strokeDasharray: "4 4", className: "stroke-chart-grid!" }}
          content={tooltipContent(xKey, valueFormatter)}
        />
        {series.map((item, index) => (
          <Area
            key={item.key}
            type="monotone"
            dataKey={item.key}
            name={item.label}
            stroke={seriesVar(item.key)}
            strokeWidth={2}
            fill={`url(#${gradientId}-${index})`}
            fillOpacity={1}
            dot={{
              r: 4,
              fill: seriesVar(item.key),
              stroke: "var(--card)",
              strokeWidth: 2,
            }}
            activeDot={{
              r: 6,
              fill: seriesVar(item.key),
              stroke: "var(--card)",
              strokeWidth: 2,
            }}
            isAnimationActive="auto"
          />
        ))}
      </AreaChart>
    </ChartFigure>
  )
}
