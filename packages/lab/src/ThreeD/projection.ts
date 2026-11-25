// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Camera, ProjectedPoint} from './types';

export function computeDomain(
  data: Record<string, unknown>[],
  key: string,
): [number, number] {
  let min = Infinity,
    max = -Infinity;
  for (const d of data) {
    const v = d[key];
    if (typeof v === 'number') {
      if (v < min) {
        min = v;
      }
      if (v > max) {
        max = v;
      }
    }
  }
  return [min === Infinity ? 0 : min, max === -Infinity ? 1 : max];
}

export function normalize(value: number, domain: [number, number]) {
  const range = domain[1] - domain[0];
  return range === 0 ? 0.5 : (value - domain[0]) / range;
}

// Shared with ThreeDScatterGL's vertex shader.
export function createProjection(camera: Camera, width: number, height: number) {
  const azRad = (camera.azimuth * Math.PI) / 180;
  const elRad = (camera.elevation * Math.PI) / 180;
  const cosAz = Math.cos(azRad),
    sinAz = Math.sin(azRad);
  const cosEl = Math.cos(elRad),
    sinEl = Math.sin(elRad);
  const scale = Math.min(width, height) * 0.35;
  const cx = width / 2,
    cy = height / 2;

  return (nx: number, ny: number, nz: number): ProjectedPoint => {
    const x = nx - 0.5,
      y = ny - 0.5,
      z = nz - 0.5;
    const x1 = x * cosAz + z * sinAz;
    const z1 = -x * sinAz + z * cosAz;
    const y1 = y * cosEl - z1 * sinEl;
    const z2 = y * sinEl + z1 * cosEl;
    return {px: cx + x1 * scale, py: cy - y1 * scale, depth: z2};
  };
}
