// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h as svg} from 'vue';

export const BADGE_H = 14;

const BADGE_RX = 3;

const LABEL_FONT_SIZE = 10;

const LABEL_CHAR_W = 6.5;

const LABEL_PAD = 12;

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(v, hi));

export function labelWidth(label: string | undefined): number {
  return label ? label.length * LABEL_CHAR_W + LABEL_PAD : 0;
}

export function AnnotationLabel({
  x,
  topY,
  width,
  color,
  text,
}: {
  x: number;
  topY: number;
  width: number;
  color: string;
  text: string;
}) {
  return svg('g', {transform: `translate(${x},${topY})`, 'pointer-events': 'none'}, [
    svg('rect', {
      x: 0,
      y: 0,
      width: width,
      height: BADGE_H,
      rx: BADGE_RX,
      fill: 'var(--color-background-popover)',
      'fill-opacity': 0.85,
      stroke: color,
      'stroke-width': 0.5,
    }),
    svg(
      'text',
      {
        x: width / 2,
        y: BADGE_H / 2,
        dy: '0.35em',
        'text-anchor': 'middle',
        'font-size': LABEL_FONT_SIZE,
        'font-weight': 500,
        fill: color,
      },
      [text],
    ),
  ]);
}
