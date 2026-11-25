// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
export type Algorithm = 'gamma' | 'wcag' | 'apca';

export const ALGO_INFO: Record<Algorithm, {label: string; description: string}> = {
  gamma: {label: 'BT.709 Gamma', description: 'Luma on gamma-encoded sRGB, threshold 0.5. Fast but overestimates brightness of saturated colors.'},
  wcag: {label: 'WCAG 2', description: 'sRGB linearization + BT.709 coefficients, threshold 0.18. Standard web accessibility formula.'},
  apca: {label: 'APCA', description: 'sRGB linearization + perceptual power curve (Y^0.56), threshold 0.5. Best mid-tone discrimination. Targeting WCAG 3.'},
};

const ALGO_FN: Record<Algorithm, {fn: (r: number, g: number, b: number) => number; threshold: number}> = {
  gamma: {
    fn: (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255,
    threshold: 0.5,
  },
  wcag: {
    fn: (r, g, b) => {
      const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
      return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
    },
    threshold: 0.18,
  },
  apca: {
    fn: (r, g, b) => {
      const lin = (c: number) => Math.pow(c / 255, 2.4);
      return Math.pow(0.2126729 * lin(r) + 0.7151522 * lin(g) + 0.0721750 * lin(b), 0.56);
    },
    threshold: 0.5,
  },
};

// =============================================================================
// Test data
// =============================================================================

export const SOLID_COLORS: Array<{name: string; rgb: [number, number, number]}> = [
  {name: 'black', rgb: [0, 0, 0]},
  {name: 'white', rgb: [255, 255, 255]},
  {name: 'red', rgb: [255, 0, 0]},
  {name: 'green', rgb: [0, 255, 0]},
  {name: 'blue', rgb: [0, 0, 255]},
  {name: 'yellow', rgb: [255, 255, 0]},
  {name: 'cyan', rgb: [0, 255, 255]},
  {name: 'magenta', rgb: [255, 0, 255]},
  {name: 'mid-gray', rgb: [128, 128, 128]},
  {name: 'dark-gray', rgb: [64, 64, 64]},
  {name: 'light-gray', rgb: [192, 192, 192]},
  {name: 'orange', rgb: [255, 165, 0]},
  {name: 'navy', rgb: [0, 0, 128]},
  {name: 'forest', rgb: [0, 100, 0]},
  {name: 'maroon', rgb: [128, 0, 0]},
  {name: 'teal', rgb: [0, 128, 128]},
];

export const IMAGE_SWATCHES = [
  {label: 'forest', src: 'https://picsum.photos/id/10/200/200'},
  {label: 'laptop', src: 'https://picsum.photos/id/15/200/200'},
  {label: 'clouds', src: 'https://picsum.photos/id/28/200/200'},
  {label: 'water', src: 'https://picsum.photos/id/36/200/200'},
  {label: 'door', src: 'https://picsum.photos/id/96/200/200'},
  {label: 'bones', src: 'https://picsum.photos/id/106/200/200'},
  {label: 'road', src: 'https://picsum.photos/id/136/200/200'},
  {label: 'puppy', src: 'https://picsum.photos/id/237/200/200'},
];

export const BUTTON_REGION = {x: 0.5, y: 0.06, width: 0.44, height: 0.44};
export function evaluateMedia(algorithm: Algorithm, r: number, g: number, b: number) {
  const config = ALGO_FN[algorithm];
  const value = config.fn(r, g, b);
  return {value, mode: value > config.threshold ? 'light' as const : 'dark' as const};
}
