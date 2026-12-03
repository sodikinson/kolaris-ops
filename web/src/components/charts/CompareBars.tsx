import { Bar, BarChart, CartesianGrid, ReferenceArea, XAxis, YAxis } from "recharts"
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

export type CompareBarsProps<T extends object> = ChartProps<T> & {
  highlightKey?: string | number
}

export function CompareBars<T extends object>({
  data,
  xKey,
  series,
  valueFormatter = formatNumber,
  height = DEFAULT_HEIGHT,
  ariaLabel,
  highlightKey,
}: CompareBarsProps<T>) {
  const config = buildChartConfig(series)

  return (
    <ChartFigure
      ariaLabel={ariaLabel}
      xHeader="Kategori"
      data={data}
      xKey={xKey}
      series={series}
      format={valueFormatter}
      height={height}
      config={config}
    >
      <BarChart
        data={data}
        accessibilityLayer={false}
        barCategoryGap="15%"
        barGap={4}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
      >
        <CartesianGrid {...gridProps} />
        {highlightKey !== undefined && (
          <ReferenceArea
            x1={highlightKey}
            x2={highlightKey}
            fill="var(--brand-soft)"
            fillOpacity={1}
            ifOverflow="visible"
          />
        )}
        <XAxis
          {...xAxisProps}
          dataKey={xKey}
          interval={0}
        />
        <YAxis
          {...yAxisProps}
          width={yAxisWidth(data, series, valueFormatter)}
          tickFormatter={(value) => valueFormatter(Number(value))}
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", stroke: "none" }}
          content={tooltipContent(xKey, valueFormatter)}
        />
        {series.map((item) => (
          <Bar
            key={item.key}
            dataKey={item.key}
            name={item.label}
            fill={seriesVar(item.key)}
            radius={[4, 4, 0, 0]}
            maxBarSize={44}
            isAnimationActive="auto"
          />
        ))}
      </BarChart>
    </ChartFigure>
  )
}
