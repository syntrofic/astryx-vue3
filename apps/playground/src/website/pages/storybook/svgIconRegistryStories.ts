// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/SVGIconRegistry in Astryx Storybook v0.7.17 (MIT).
import {h} from 'vue';
import {defaultIconGlyphs, Text, VStack, type IconGlyph} from '@syntrofic/core';
import {SVGIcon, type SVGIconDef, type IconShape, type IconShapeRole} from '@syntrofic/lab';
import {iconVariations, svgIconStory} from './svgIconStories';
import type {Fixture} from './storyCatalog';

interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Rough bounding box from path d attribute (looks at M/L/C coordinate values) */
function estimateBBox(attrs: Record<string, string>, type: string): BBox {
  if (type === 'circle') {
    const cx = Number(attrs.cx || 0),
      cy = Number(attrs.cy || 0),
      r = Number(attrs.r || 0);
    return {x: cx - r, y: cy - r, width: r * 2, height: r * 2};
  }
  if (type === 'rect') {
    return {
      x: Number(attrs.x || 0),
      y: Number(attrs.y || 0),
      width: Number(attrs.width || 0),
      height: Number(attrs.height || 0),
    };
  }
  // For paths/lines, extract all numbers and find bounds
  const d =
    attrs.d ||
    `${attrs.x1 || 0} ${attrs.y1 || 0} ${attrs.x2 || 0} ${attrs.y2 || 0}`;
  const nums = d.match(/-?[\d.]+/g)?.map(Number) || [];
  if (nums.length < 2) {
    return {x: 0, y: 0, width: 24, height: 24};
  }

  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (let i = 0; i < nums.length - 1; i += 2) {
    const x = nums[i],
      y = nums[i + 1];
    if (x < 100 && y < 100) {
      // filter out large numbers that aren't coords
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
  }
  if (!isFinite(minX)) {
    return {x: 0, y: 0, width: 24, height: 24};
  }
  return {x: minX, y: minY, width: maxX - minX, height: maxY - minY};
}

/** Check if box A fully contains box B */
function contains(a: BBox, b: BBox): boolean {
  return (
    a.x <= b.x &&
    a.y <= b.y &&
    a.x + a.width >= b.x + b.width &&
    a.y + a.height >= b.y + b.height
  );
}

function bboxArea(b: BBox): number {
  return b.width * b.height;
}

// =============================================================================
// Auto-converter: Core glyph data → SVGIconDef
// =============================================================================

function glyphToIconDef(name: string, glyph: IconGlyph): SVGIconDef | null {
  const isSolid = glyph.attrs.fill === 'currentColor' && !glyph.attrs.stroke;
  const shapes: Array<IconShape & {bbox: BBox}> = [];

  for (const {tag: type, attrs: rawAttrs} of glyph.nodes) {
    if (!['path', 'circle', 'rect', 'line', 'polyline', 'polygon'].includes(type)) {
      continue;
    }

    // Clean attrs
    const attrs: Record<string, string> = {};
    const geoAttrs = [
      'd',
      'cx',
      'cy',
      'r',
      'x',
      'y',
      'width',
      'height',
      'rx',
      'ry',
      'x1',
      'y1',
      'x2',
      'y2',
      'points',
      'fill-rule',
      'clip-rule',
    ];
    for (const [k, v] of Object.entries(rawAttrs)) {
      if (geoAttrs.includes(k) && v != null) {
        attrs[k] = v;
      }
    }

    // Role heuristic
    let role: IconShapeRole = 'stroke';
    if (isSolid) {
      role = 'fill';
    } else if (type === 'circle' && rawAttrs.fill === 'currentColor') {
      role = 'fill';
    } else if (type === 'rect' && Number(attrs.width || 0) > 6) {
      // Large rects are fill-role containers; small rects are decorative
      role = 'fill';
    } else if (type === 'path') {
      const d = attrs.d || '';
      if (/[Zz]\s*$/.test(d) && d.length > 30) {
        role = 'fill';
      }
    }

    const bbox = estimateBBox(attrs, type);
    shapes.push({type: type as IconShape['type'], attrs, role, bbox});
  }

  if (shapes.length === 0) {
    return null;
  }

  // Layer classification: CONTAINMENT-BASED
  // Only classify as secondary if geometrically contained within a larger shape
  const primary: IconShape[] = [];
  const secondary: IconShape[] = [];

  if (shapes.length === 1) {
    primary.push(shapes[0]);
  } else {
    // Find the largest shape by bbox area
    let largestIdx = 0;
    let largestArea = 0;
    shapes.forEach((s, i) => {
      const area = bboxArea(s.bbox);
      if (area > largestArea) {
        largestArea = area;
        largestIdx = i;
      }
    });

    const largestBBox = shapes[largestIdx].bbox;

    shapes.forEach((s, i) => {
      if (i === largestIdx) {
        // Largest is always primary
        primary.push({type: s.type, attrs: s.attrs, role: s.role});
      } else if (
        contains(largestBBox, s.bbox) &&
        bboxArea(s.bbox) < largestArea * 0.5
      ) {
        // Contained within the largest AND significantly smaller → secondary
        secondary.push({type: s.type, attrs: s.attrs, role: s.role});
      } else {
        // Not contained or similar size → primary (peer element)
        primary.push({type: s.type, attrs: s.attrs, role: s.role});
      }
    });
  }

  return {
    name,
    primary,
    secondary: secondary.length > 0 ? secondary : undefined,
  };
}


const converted = Object.entries(defaultIconGlyphs).flatMap(([name, glyph]) => {
  const icon = glyphToIconDef(name, glyph);
  return icon ? [icon] : [];
});
const stories: readonly Fixture[] = [
  svgIconStory('DefaultRegistryIcons', () => () => h(VStack, {gap: 3}, {default: () => [
    h(Text, {type: 'large'}, {default: () => 'Default Registry Icons → SVGIcon System'}),
    h(Text, {type: 'supporting'}, {default: () =>
      `${converted.length} icons auto-converted. Heuristic: containment-based layer classification (only elements fully contained within a larger shape become secondary). Peer elements (same size, not contained) stay primary.`,
    }),
    h('div', {style: {display: 'grid', gridTemplateColumns: `130px repeat(${iconVariations.length}, 1fr)`, gap: '8px 4px', alignItems: 'center'}}, [
      h('div'),
      ...iconVariations.map(variation => h(Text, {key: variation, type: 'label', style: {fontSize: '10px', textAlign: 'center'}}, {default: () => variation})),
      ...converted.flatMap(icon => [
        h(Text, {key: icon.name, type: 'label', style: {fontSize: '11px'}}, {default: () => icon.name}),
        ...iconVariations.map(variation => h('div', {key: `${icon.name}-${variation}`, style: {display: 'flex', justifyContent: 'center'}}, [
          h(SVGIcon, {icon, variation, size: 'lg'}),
        ])),
      ]),
    ]),
  ]})),
];

export default stories;
