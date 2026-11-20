export type ChartRange = readonly [number, number]
export type ChartValue = number | ChartRange | null
export type ChartCurve = 'linear' | 'smooth' | 'step'
export type ChartMark = 'area' | 'bar' | 'line'
export type ChartAxis = 'left' | 'right'
export type ChartIndicator = 'dot' | 'line' | 'dashed' | 'none'
export type ChartFormatter = (value: number) => string

export interface ChartDatum {
  label: string
  id?: string
  values: Readonly<Record<string, ChartValue | undefined>>
}

export interface ChartSeries {
  key: string
  label: string
  mark?: ChartMark
  axis?: ChartAxis
  stack?: string
  color?: string
  curve?: ChartCurve
  connectNulls?: boolean
  dashed?: boolean
  dots?: boolean
  gradient?: boolean
  radius?: number
  unit?: string
  format?: ChartFormatter
}

export interface ChartTooltipItem {
  key: string
  label: string
  value: ChartValue
  color?: string
  unit?: string
  format?: ChartFormatter
  indicator?: ChartIndicator
}

export interface ChartLegendItem {
  key: string
  label: string
  color: string
  indicator?: ChartIndicator
}

export interface ChartSelection {
  key: string
  label: string
  items: readonly ChartTooltipItem[]
}

export interface ChartOptions {
  label: string
  description?: string
  height?: number
  width?: number | string
  locale?: string
  direction?: 'ltr' | 'rtl'
  inspect?: boolean
  tooltipPlacement?: 'overlay' | 'below'
  showLegend?: boolean
  showData?: boolean
  animate?: boolean
  emptyText?: string
  missingText?: string
  dataLabel?: string
  legendLabel?: string
  categoryLabel?: string
}

export interface ChartReference {
  value: number
  label?: string
  axis?: ChartAxis
}

export interface CartesianChartProps extends ChartOptions {
  data: readonly ChartDatum[]
  series: readonly ChartSeries[]
  orientation?: 'vertical' | 'horizontal'
  domain?: ChartRange
  rightDomain?: ChartRange
  ticks?: number
  axisFormat?: ChartFormatter
  rightAxisFormat?: ChartFormatter
  grid?: boolean
  axes?: boolean
  references?: readonly ChartReference[]
  sparkline?: boolean
}

export interface ChartSlice {
  id: string
  label: string
  value: number | null
  color?: string
}

export interface PieRing {
  id: string
  label: string
  data: readonly ChartSlice[]
}

export interface PieChartProps extends ChartOptions {
  data: readonly ChartSlice[]
  rings?: readonly PieRing[]
  innerRadius?: number
  paddingAngle?: number
  startAngle?: number
  labels?: boolean
  centerLabel?: string
  valueLabel?: string
  format?: ChartFormatter
}

export interface RadarChartProps extends ChartOptions {
  data: readonly ChartDatum[]
  series: readonly ChartSeries[]
  domain?: ChartRange
  ticks?: number
  circles?: boolean
  dotsOnly?: boolean
  radiusAxis?: boolean
  axisFormat?: ChartFormatter
}

export interface RadialValue extends ChartSlice {
  min?: number
  max?: number
  unit?: string
  format?: ChartFormatter
}

export interface RadialChartProps extends ChartOptions {
  data: readonly RadialValue[]
  min?: number
  max?: number
  startAngle?: number
  endAngle?: number
  innerRadius?: number
  outerRadius?: number
  thickness?: number
  track?: boolean
  centerLabel?: string
  centerValue?: number | null
  valueLabel?: string
  format?: ChartFormatter
}

export interface ChartPoint { x: number; y: number }
export interface ChartHit extends ChartPoint { width: number; height: number }
export interface ChartFrameSlots {
  legend(props: { items: readonly ChartLegendItem[] }): unknown
  tooltip(props: { selection: ChartSelection; index: number }): unknown
  empty(): unknown
  data(props: { options: readonly ChartSelection[] }): unknown
}
