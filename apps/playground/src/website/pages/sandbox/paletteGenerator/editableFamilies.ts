// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Sandbox 0.7.17 (MIT).

import type {PaletteAnchor, PaletteFamilyRequest} from './generator';

interface EditableAnchor extends PaletteAnchor {
  id: number;
  maxDeltaE: number;
}

export interface EditableFamily extends Omit<PaletteFamilyRequest, 'anchors'> {
  anchors: EditableAnchor[];
}

export function makeFamily(
  id: string, name: string, seed: string, kind: NonNullable<EditableFamily['kind']> = 'chromatic',
  anchors: Omit<EditableAnchor, 'id'>[] = [],
): EditableFamily {
  return {id, name, seed, kind, anchors: anchors.map((anchor, index) => ({...anchor, id: index + 1}))};
}

export function initialFamilies(): EditableFamily[] {
  return [
    makeFamily('neutral', 'Neutral', '#777777', 'neutral'),
    makeFamily('blue', 'Blue', '#0074e2', 'chromatic', [
      {mode: 'light', stop: 50, color: '#0074e2', policy: 'exact', maxDeltaE: 2},
    ]),
    makeFamily('red', 'Red', '#d62830'),
    makeFamily('orange', 'Orange', '#d57113'),
    makeFamily('yellow', 'Yellow', '#f8c723', 'chromatic', [
      {mode: 'light', stop: 80, color: '#f8c723', policy: 'preferred', maxDeltaE: 3},
    ]),
    makeFamily('green', 'Green', '#358a3a', 'chromatic', [
      {mode: 'light', stop: 50, color: '#358a3a', policy: 'preferred', maxDeltaE: 3},
    ]),
    makeFamily('teal', 'Teal', '#0c7365'),
    makeFamily('cyan', 'Cyan', '#0c6f82'),
    makeFamily('purple', 'Purple', '#980fb2', 'chromatic', [
      {mode: 'light', stop: 50, color: '#980fb2', policy: 'preferred', maxDeltaE: 3},
    ]),
    makeFamily('pink', 'Pink', '#b10e69'),
  ];
}
