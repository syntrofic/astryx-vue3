// Copyright (c) Meta Platforms, Inc. and affiliates.
// Monotone cubic interpolation, using Steffen's slope limiter.

interface Point {x: number; y: number}
const digits = (number: number) => Math.round(number * 1000) / 1000;
const sign = (value: number) => value < 0 ? -1 : 1;

function middleSlope(previous: Point, point: Point, next: Point) {
  const left = point.x - previous.x;
  const right = next.x - point.x;
  const before = (point.y - previous.y) / (left || (right < 0 ? -0 : 0));
  const after = (next.y - point.y) / (right || (left < 0 ? -0 : 0));
  const blend = (before * right + after * left) / (left + right);
  return (sign(before) + sign(after)) * Math.min(Math.abs(before), Math.abs(after), Math.abs(blend) / 2) || 0;
}

function endSlope(start: Point, end: Point, tangent: number) {
  const width = end.x - start.x;
  return width ? (3 * (end.y - start.y) / width - tangent) / 2 : tangent;
}

export function monotonePath(input: Point[]): string {
  const points = input.filter((point, index) => index === 0 || point.x !== input[index - 1]?.x || point.y !== input[index - 1]?.y);
  const first = points[0];
  if (!first) return '';
  const start = `M${digits(first.x)},${digits(first.y)}`;
  const second = points[1];
  if (!second) return start + 'Z';
  if (points.length === 2) return start + `L${digits(second.x)},${digits(second.y)}`;
  const slopes = points.map((point, index) => {
    const left = points[index - 1];
    const right = points[index + 1];
    return left && right ? middleSlope(left, point, right) : 0;
  });
  const last = points.length - 1;
  slopes[0] = endSlope(first, second, slopes[1]!);
  slopes[last] = endSlope(points[last - 1]!, points[last]!, slopes[last - 1]!);
  const path = [start];
  for (let index = 1; index <= last; index++) {
    const previous = points[index - 1]!;
    const point = points[index]!;
    const shift = (point.x - previous.x) / 3;
    path.push('C' + [
      previous.x + shift, previous.y + shift * slopes[index - 1]!,
      point.x - shift, point.y - shift * slopes[index]!, point.x, point.y,
    ].map(digits).join(','));
  }
  return path.join('');
}
