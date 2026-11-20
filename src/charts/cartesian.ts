import type { CartesianChartProps, ChartAxis, ChartDatum, ChartMark, ChartPoint, ChartRange, ChartSeries, ChartValue } from './types'
import { clamp, cleanValue, domainFor, finite, fraction, numberAt, seriesColor } from './values'

export interface Series extends ChartSeries {
  mark: ChartMark
  axis: ChartAxis
  color: string
}
export interface Cell { raw: ChartValue; low: number; high: number }
export interface SeriesCells { series: Series; cells: (Cell | null)[] }
export interface CartesianData {
  series: SeriesCells[]
  domains: Record<ChartAxis, ChartRange>
  hasRightAxis: boolean
}

export function calculateSeries(data: readonly ChartDatum[], specs: readonly ChartSeries[], mode: ChartMark | 'mixed',
  domains: Pick<CartesianChartProps, 'domain' | 'rightDomain'>): CartesianData {
  const active = specs.map((series, index): Series => ({
    ...series, mark: mode === 'mixed' ? series.mark ?? 'line' : mode,
    axis: series.axis ?? 'left', color: series.color ?? seriesColor(index),
  }))
  const totals = new Map<string, { positive: number; negative: number }[]>()
  const raw: Record<ChartAxis, number[]> = { left: [], right: [] }
  const zero: Record<ChartAxis, boolean> = { left: false, right: false }
  const series = active.map((item): SeriesCells => {
    const stack = item.stack === undefined || item.mark === 'line' ? undefined : JSON.stringify([item.axis, item.mark, item.stack])
    if (stack !== undefined && !totals.has(stack)) totals.set(stack, [])
    const lanes = stack === undefined ? undefined : totals.get(stack)
    const cells = data.map((row, index): Cell | null => {
      const value = cleanValue(row.values[item.key])
      if (value === null || (item.mark !== 'area' && typeof value !== 'number')) return null
      if (typeof value !== 'number') {
        raw[item.axis].push(...value)
        return { raw: value, low: value[0], high: value[1] }
      }
      let base = 0
      if (lanes) {
        const lane = value < 0 ? 'negative' : 'positive'
        const group = lanes[index] ??= { positive: 0, negative: 0 }
        base = group[lane]
        const sum = base + value
        group[lane] = finite(sum) ? sum : Math.sign(value) * Number.MAX_VALUE
      }
      const end = lanes?.[index][value < 0 ? 'negative' : 'positive'] ?? value
      raw[item.axis].push(end)
      if (item.mark !== 'line') {
        raw[item.axis].push(base)
        zero[item.axis] = true
      }
      return { raw: value, low: base, high: end }
    })
    return { series: item, cells }
  })
  return {
    series, hasRightAxis: active.some(item => item.axis === 'right'),
    domains: { left: domainFor(raw.left, domains.domain, zero.left), right: domainFor(raw.right, domains.rightDomain, zero.right) },
  }
}

export interface PlotArea { left: number; right: number; top: number; bottom: number; horizontal: boolean; reverse: boolean }

export function chartArea(width: number, height: number, options: {
  axes: boolean; right: boolean; horizontal: boolean; reverse: boolean
}): PlotArea {
  const leading = !options.axes ? 10 : options.horizontal ? Math.min(86, width * .27) : width < 360 ? 39 : 51
  const trailing = options.axes && options.right && !options.horizontal ? (width < 360 ? 39 : 49) : 11
  return {
    left: options.reverse ? trailing : leading,
    right: width - (options.reverse ? leading : trailing),
    top: options.axes ? 14 : 9,
    bottom: height - (options.axes ? (options.horizontal && options.right ? 45 : 25) : 9),
    horizontal: options.horizontal, reverse: options.reverse,
  }
}

export function categoryPosition(area: PlotArea, index: number, count: number, centered: boolean) {
  const start = area.horizontal ? area.top : area.reverse ? area.right : area.left
  const end = area.horizontal ? area.bottom : area.reverse ? area.left : area.right
  const ratio = count <= 1 ? .5 : centered ? (index + .5) / count : index / (count - 1)
  return start + (end - start) * ratio
}

export function valuePosition(area: PlotArea, domain: ChartRange, value: number) {
  const ratio = clamp(fraction(value, domain), 0, 1)
  if (!area.horizontal) return area.bottom - (area.bottom - area.top) * ratio
  return area.reverse ? area.right - (area.right - area.left) * ratio : area.left + (area.right - area.left) * ratio
}

export function chartPoint(area: PlotArea, category: number, value: number): ChartPoint {
  return area.horizontal ? { x: value, y: category } : { x: category, y: value }
}

export function pathFor(points: readonly ChartPoint[], curve: ChartSeries['curve'] = 'linear', move = 'M', horizontal = false) {
  if (!points.length) return ''
  let path = `${move}${points[0].x},${points[0].y}`
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1]
    const to = points[index]
    const middleX = (from.x + to.x) / 2
    const middleY = (from.y + to.y) / 2
    if (curve === 'step') {
      path += horizontal ? `V${middleY} H${to.x} V${to.y}` : `H${middleX} V${to.y} H${to.x}`
    } else if (curve === 'smooth') {
      path += horizontal
        ? `C${from.x},${middleY} ${to.x},${middleY} ${to.x},${to.y}`
        : `C${middleX},${from.y} ${middleX},${to.y} ${to.x},${to.y}`
    } else path += `L${to.x},${to.y}`
  }
  return path
}

export interface ChartBar { index: number; x: number; y: number; width: number; height: number; radius: number }
export interface RenderSeries {
  series: Series
  line: string
  area: string
  points: { index: number; point: ChartPoint; dot: boolean }[]
  bars: ChartBar[]
}

export function renderCartesian(data: CartesianData, area: PlotArea, count: number): RenderSeries[] {
  const bars = data.series.filter(entry => entry.series.mark === 'bar')
  const groups = [...new Set(bars.map(({ series }) => JSON.stringify([series.axis, series.stack ?? series.key, series.stack !== undefined])))]
  const band = (area.horizontal ? area.bottom - area.top : area.right - area.left) / Math.max(1, count)
  const available = Math.min(88, band * .7)
  const width = available / Math.max(1, groups.length)
  return data.series.map(({ series, cells }) => {
    const value = (raw: number) => valuePosition(area, data.domains[series.axis], raw)
    const category = (index: number) => categoryPosition(area, index, count, bars.length > 0)
    const segments: { upper: ChartPoint[]; lower: ChartPoint[] }[] = []
    const rectangles: ChartBar[] = []
    const dots: RenderSeries['points'] = []
    let segment = { upper: [] as ChartPoint[], lower: [] as ChartPoint[] }
    const barGroup = groups.indexOf(JSON.stringify([series.axis, series.stack ?? series.key, series.stack !== undefined]))
    cells.forEach((cell, index) => {
      if (!cell) {
        if (!series.connectNulls) segment = { upper: [], lower: [] }
        return
      }
      const center = category(index)
      const point = chartPoint(area, center, value(cell.high))
      if (series.mark === 'bar') {
        const from = value(cell.low)
        const to = value(cell.high)
        const shift = (barGroup + .5) * width - available / 2
        const start = center + (area.reverse && !area.horizontal ? -shift : shift)
        rectangles.push({
          index, x: area.horizontal ? Math.min(from, to) : start - width * .43,
          y: area.horizontal ? start - width * .43 : Math.min(from, to),
          width: area.horizontal ? Math.abs(to - from) : width * .86,
          height: area.horizontal ? width * .86 : Math.abs(to - from),
          radius: Math.max(0, numberAt(series.radius, series.stack === undefined ? 4 : 1)),
        })
        return
      }
      if (!segment.upper.length) segments.push(segment)
      segment.upper.push(point)
      segment.lower.push(chartPoint(area, center, value(cell.low)))
      dots.push({ index, point, dot: Boolean(series.dots) })
    })
    let at = 0
    for (const segment of segments) {
      if (segment.upper.length === 1) dots[at].dot = true
      at += segment.upper.length
    }
    return {
      series, bars: rectangles, points: dots,
      line: segments.map(part => pathFor(part.upper, series.curve, 'M', area.horizontal)).join(' '),
      area: series.mark === 'area' ? segments.filter(part => part.upper.length > 1).map(part =>
        pathFor(part.upper, series.curve, 'M', area.horizontal) + pathFor([...part.lower].reverse(), series.curve, 'L', area.horizontal) + 'Z').join(' ') : '',
    }
  })
}
