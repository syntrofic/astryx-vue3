// Copyright (c) Meta Platforms, Inc. and affiliates.
export function pointAt(cx: number, cy: number, radius: number, angle: number) {
  return {x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius};
}

export function arcPath(cx: number, cy: number, inner: number, outer: number, start: number, end: number): string {
  const sweep = end - start;
  const drawArc = (radius: number, from: number, to: number, direction: number) => {
    const finish = pointAt(cx, cy, radius, to);
    if (Math.abs(to - from) < 2 * Math.PI - 1e-9) {
      return `A ${radius} ${radius} 0 ${Math.abs(to - from) > Math.PI ? 1 : 0} ${direction} ${finish.x} ${finish.y}`;
    }
    // A full turn needs two arcs because SVG discards an arc with coincident endpoints.
    const middle = pointAt(cx, cy, radius, (from + to) / 2);
    return `A ${radius} ${radius} 0 0 ${direction} ${middle.x} ${middle.y} A ${radius} ${radius} 0 0 ${direction} ${finish.x} ${finish.y}`;
  };
  const outerStart = pointAt(cx, cy, outer, start);
  const outerArc = drawArc(outer, start, end, sweep < 0 ? 0 : 1);
  if (inner === 0) return `M ${cx} ${cy} L ${outerStart.x} ${outerStart.y} ${outerArc} Z`;
  const innerEnd = pointAt(cx, cy, inner, end);
  const innerArc = drawArc(inner, end, start, sweep < 0 ? 1 : 0);
  return `M ${outerStart.x} ${outerStart.y} ${outerArc} L ${innerEnd.x} ${innerEnd.y} ${innerArc} Z`;
}
