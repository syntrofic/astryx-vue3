// Copyright (c) Meta Platforms, Inc. and affiliates.

import type {ResolvedPoint} from '../types';

export type CurveType = 'linear' | 'monotone' | 'natural' | 'step';
interface Point {
  x: number;
  y: number;
}
const round = (value: number) => Math.round(value * 1000) / 1000;
const coordinate = (point: Point) => `${round(point.x)},${round(point.y)}`;
const sign = (value: number) => (value < 0 ? -1 : 1);

function monotoneTangent(previous: Point, point: Point, next: Point) {
  const left = point.x - previous.x;
  const right = next.x - point.x;
  const before = (point.y - previous.y) / (left || (right < 0 ? -0 : 0));
  const after = (next.y - point.y) / (right || (left < 0 ? -0 : 0));
  const blend = (before * right + after * left) / (left + right);
  return (
    (sign(before) + sign(after)) *
      Math.min(Math.abs(before), Math.abs(after), Math.abs(blend) / 2) || 0
  );
}

function endTangent(start: Point, end: Point, tangent: number) {
  const width = end.x - start.x;
  return width ? ((3 * (end.y - start.y)) / width - tangent) / 2 : tangent;
}

function bezier(start: Point, control: Point, end: Point) {
  return `C${coordinate(start)},${coordinate(control)},${coordinate(end)}`;
}

function monotone(points: Point[]) {
  const slopes = points.map((point, index) => {
    const left = points[index - 1];
    const right = points[index + 1];
    return left && right ? monotoneTangent(left, point, right) : 0;
  });
  const last = points.length - 1;
  slopes[0] = endTangent(points[0]!, points[1]!, slopes[1]!);
  slopes[last] = endTangent(points[last - 1]!, points[last]!, slopes[last - 1]!);
  return points
    .slice(1)
    .map((point, i) => {
      const previous = points[i];
      const shift = (point.x - previous!.x) / 3;
      return bezier(
        {x: previous!.x + shift, y: previous!.y + shift * slopes[i]!},
        {x: point.x - shift, y: point.y - shift * slopes[i + 1]!},
        point,
      );
    })
    .join('');
}

/** Solve the tridiagonal system for the natural cubic's Bézier handles. */
function naturalHandles(values: number[]) {
  const count = values.length - 1;
  const upper = new Array<number>(count);
  const diagonal = new Array<number>(count);
  const first = new Array<number>(count);
  upper[0] = 0;
  diagonal[0] = 2;
  first[0] = values[0]! + 2 * values[1]!;
  for (let i = 1; i < count - 1; i += 1) {
    upper[i] = 1;
    diagonal[i] = 4;
    first[i] = 4 * values[i]! + 2 * values[i + 1]!;
  }
  upper[count - 1] = 2;
  diagonal[count - 1] = 7;
  first[count - 1] = 8 * values[count - 1]! + values[count]!;
  for (let i = 1; i < count; i += 1) {
    const ratio = upper[i]! / diagonal[i - 1]!;
    diagonal[i] = diagonal[i]! - ratio;
    first[i] = first[i]! - ratio * first[i - 1]!;
  }
  first[count - 1] = first[count - 1]! / diagonal[count - 1]!;
  for (let i = count - 2; i >= 0; i -= 1) first[i] = (first[i]! - first[i + 1]!) / diagonal[i]!;
  const second = first.map((value, i) =>
    i === count - 1 ? (values[count]! + value) / 2 : 2 * values[i + 1]! - first[i + 1]!,
  );
  return [first, second] as const;
}

function natural(points: Point[]) {
  const [x1, x2] = naturalHandles(points.map((point) => point.x));
  const [y1, y2] = naturalHandles(points.map((point) => point.y));
  return points
    .slice(1)
    .map((point, i) => bezier({x: x1[i]!, y: y1[i]!}, {x: x2[i]!, y: y2[i]!}, point))
    .join('');
}

function curveSegment(input: Point[], curve: CurveType, initial: 'M' | 'L') {
  const points =
    curve === 'monotone'
      ? input.filter(
          (point, i) => i === 0 || point.x !== input[i - 1]!.x || point.y !== input[i - 1]!.y,
        )
      : input;
  const start = initial + coordinate(points[0]!);
  if (points.length === 1) return {path: start, count: 1};
  if (points.length > 2 && curve === 'monotone')
    return {path: start + monotone(points), count: points.length};
  if (points.length > 2 && curve === 'natural')
    return {path: start + natural(points), count: points.length};
  if (curve === 'step') {
    const path = points
      .slice(1)
      .map((point, index) => {
        const previous = points[index];
        const mid = previous!.x * 0.5 + point.x * 0.5;
        return `L${coordinate({x: mid, y: previous!.y})}L${coordinate({x: mid, y: point.y})}`;
      })
      .join('');
    return {path: start + path + 'L' + coordinate(points[points.length - 1]!), count: points.length};
  }
  return {
    path:
      start +
      points
        .slice(1)
        .map((point) => 'L' + coordinate(point))
        .join(''),
    count: points.length,
  };
}

function runs(points: ResolvedPoint[], defined: (point: ResolvedPoint) => boolean) {
  const output: ResolvedPoint[][] = [];
  let run: ResolvedPoint[] | undefined;
  for (const point of points) {
    if (!defined(point)) {
      run = undefined;
      continue;
    }
    if (!run) {
      run = [];
      output.push(run);
    }
    run.push(point);
  }
  return output;
}

const top = (point: ResolvedPoint) => ({x: point.px, y: point.py});

export function linePath(
  points: ResolvedPoint[],
  defined: (point: ResolvedPoint) => boolean,
  curve: CurveType,
): string {
  return runs(points, defined)
    .map((run) => {
      const line = curveSegment(run.map(top), curve, 'M');
      return line.path + (line.count === 1 ? 'Z' : '');
    })
    .join('');
}

export function areaPath(points: ResolvedPoint[], curve: CurveType): string {
  return runs(
    points,
    ({px, py, py0}) => Number.isFinite(px) && Number.isFinite(py) && Number.isFinite(py0),
  )
    .map((run) => {
      const upper = curveSegment(run.map(top), curve, 'M');
      const lower = curveSegment(
        run
          .slice()
          .reverse()
          .map((point) => ({x: point.px, y: point.py0})),
        curve,
        'L',
      );
      return upper.path + lower.path + 'Z';
    })
    .join('');
}
