// Copyright (c) Meta Platforms, Inc. and affiliates.
export function sphere(n: number) {
  const phi = (1 + Math.sqrt(5)) / 2;
  return Array.from({length: n}, (_, i) => {
    const theta = Math.acos(1 - (2 * (i + 0.5)) / n);
    const p = (2 * Math.PI * i) / phi;
    return {
      x: Math.sin(theta) * Math.cos(p),
      y: Math.sin(theta) * Math.sin(p),
      z: Math.cos(theta),
    };
  });
}

export function torusKnot(n: number) {
  return Array.from({length: n}, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    const r = Math.cos(3 * t) + 2;
    return {x: r * Math.cos(2 * t), y: r * Math.sin(2 * t), z: Math.sin(3 * t)};
  });
}

export function teapot(n: number) {
  const pts: Record<string, unknown>[] = [];
  // Body — wider, less tall
  for (let i = 0; i < n * 0.45; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI;
    const profile = Math.sin(v) * (1.2 + 0.2 * Math.sin(2 * v));
    pts.push({
      x: profile * Math.cos(u),
      z: profile * Math.sin(u),
      y: Math.cos(v) * 0.7,
    });
  }
  // Spout — curved tube
  for (let i = 0; i < n * 0.18; i++) {
    const t = Math.random();
    const a = Math.random() * Math.PI * 2;
    const r = 0.09 * (1 - t * 0.4);
    pts.push({
      x: 1.1 + t * 0.6 + t * t * 0.2,
      z: r * Math.cos(a),
      y: -0.1 + t * 0.6 + t * t * 0.2,
    });
  }
  // Handle — arch
  for (let i = 0; i < n * 0.17; i++) {
    const t = Math.random() * Math.PI;
    const a = Math.random() * Math.PI * 2;
    const r = 0.07;
    pts.push({
      x: -1.1 - 0.5 * Math.sin(t),
      z: r * Math.cos(a),
      y: -0.35 + 0.7 * Math.sin(t),
    });
  }
  // Lid
  for (let i = 0; i < n * 0.15; i++) {
    const r = Math.random() * 0.6;
    const a = Math.random() * Math.PI * 2;
    pts.push({x: r * Math.cos(a), z: r * Math.sin(a), y: 0.72});
  }
  // Knob
  for (let i = 0; i < n * 0.05; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI;
    const r = 0.1;
    pts.push({
      x: r * Math.sin(v) * Math.cos(u),
      z: r * Math.sin(v) * Math.sin(u),
      y: 0.82 + r * Math.cos(v),
    });
  }
  return pts;
}

export function heart(n: number) {
  return Array.from({length: n}, () => {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI;
    const x = Math.sin(v) * (15 * Math.sin(u) - 4 * Math.sin(3 * u));
    const y = 8 * Math.cos(v);
    const z =
      Math.sin(v) *
      (15 * Math.cos(u) -
        5 * Math.cos(2 * u) -
        2 * Math.cos(3 * u) -
        Math.cos(4 * u));
    return {x: x / 16, y: y / 16, z: z / 16};
  });
}

export function seashell(n: number) {
  return Array.from({length: n}, () => {
    const u = Math.random() * 4 * Math.PI;
    const v = Math.random() * Math.PI * 2;
    const r = Math.exp(0.15 * u);
    const opening = 0.3 + 0.3 * Math.cos(v);
    const x = r * Math.cos(u) * opening;
    const z = r * Math.sin(u) * opening;
    const y = r * (0.08 * u + 0.2 * Math.sin(v));
    const s = 0.1;
    return {x: x * s, z: z * s, y: y * s - 0.5};
  });
}

export function kleinBottle(n: number) {
  return Array.from({length: n}, () => {
    const u = Math.random() * Math.PI * 2;
    const v = Math.random() * Math.PI * 2;
    const r = 4 * (1 - Math.cos(u) / 2);
    let x: number, z: number;
    if (u < Math.PI) {
      x = 6 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(u) * Math.cos(v);
      z = r * Math.sin(u) * Math.cos(v);
    } else {
      x = 6 * Math.cos(u) * (1 + Math.sin(u)) + r * Math.cos(v + Math.PI);
      z = r * Math.sin(u) * Math.cos(v);
    }
    const y = -16 * Math.sin(u) + r * Math.sin(v);
    return {x: x / 22, y: y / 22, z: z / 22};
  });
}

export function star(n: number) {
  const pts: Record<string, unknown>[] = [];
  const spikes = 5;
  for (let i = 0; i < n; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(2 * Math.random() - 1);
    const spike = 0.6 + 0.6 * Math.pow(Math.abs(Math.cos((spikes * u) / 2)), 8);
    const r = spike;
    pts.push({
      x: r * Math.sin(v) * Math.cos(u),
      y: r * Math.cos(v),
      z: r * Math.sin(v) * Math.sin(u),
    });
  }
  return pts;
}

export function tree(n: number) {
  const pts: Record<string, unknown>[] = [];
  // Trunk — tapered cylinder
  for (let i = 0; i < n * 0.15; i++) {
    const h = Math.random() * 1.0;
    const a = Math.random() * Math.PI * 2;
    const r = 0.1 * (1 - h * 0.4);
    pts.push({x: r * Math.cos(a), y: h, z: r * Math.sin(a)});
  }
  // Canopy — cone-ish layers of points
  for (let i = 0; i < n * 0.85; i++) {
    const layer = Math.random();
    const h = 0.8 + layer * 1.4;
    const maxR = 0.8 * (1 - layer * 0.7);
    const r = Math.sqrt(Math.random()) * maxR;
    const a = Math.random() * Math.PI * 2;
    pts.push({
      x: r * Math.cos(a) + (Math.random() - 0.5) * 0.05,
      y: h + (Math.random() - 0.5) * 0.15,
      z: r * Math.sin(a) + (Math.random() - 0.5) * 0.05,
    });
  }
  return pts;
}

