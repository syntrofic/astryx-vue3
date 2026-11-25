// Copyright (c) Lucide Contributors. Licensed under ISC.
// Glyphs from the installed Lucide package, as selected by pinned template-icons.
import {defineComponent, h} from 'vue';

function glyph(
  name: string,
  nodes: [string, Record<string, string | number>][],
  filled = false,
) {
  return defineComponent({
    name,
    setup: () => () =>
      h(
        'svg',
        {
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': 'true',
        },
        nodes.map(([tag, attrs]) =>
          h(
            tag,
            filled && tag === 'path' ? {...attrs, fill: 'currentColor'} : attrs,
          ),
        ),
      ),
  });
}

export const AdjustmentsIcon = glyph('AdjustmentsIcon', [
  ['path', {d: 'M10 5H3'}],
  ['path', {d: 'M12 19H3'}],
  ['path', {d: 'M14 3v4'}],
  ['path', {d: 'M16 17v4'}],
  ['path', {d: 'M21 12h-9'}],
  ['path', {d: 'M21 19h-5'}],
  ['path', {d: 'M21 5h-7'}],
  ['path', {d: 'M8 10v4'}],
  ['path', {d: 'M8 12H3'}],
]);
export const BookmarkIcon = glyph('BookmarkIcon', [
  [
    'path',
    {
      d: 'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z',
    },
  ],
]);
export const BookmarkFilled = glyph(
  'BookmarkFilled',
  [
    [
      'path',
      {
        d: 'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z',
      },
    ],
  ],
  true,
);
export const BookmarkAddIcon = glyph('BookmarkAddIcon', [
  ['path', {d: 'M12 7v6'}],
  ['path', {d: 'M15 10H9'}],
  [
    'path',
    {
      d: 'M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z',
    },
  ],
]);
export const AddIcon = glyph('AddIcon', [
  ['path', {d: 'M5 12h14'}],
  ['path', {d: 'M12 5v14'}],
]);
export const CloseIcon = glyph('CloseIcon', [
  ['path', {d: 'M18 6 6 18'}],
  ['path', {d: 'm6 6 12 12'}],
]);
export const CalendarIcon = glyph('CalendarIcon', [
  ['path', {d: 'M8 2v3'}],
  ['path', {d: 'M16 2v3'}],
  ['rect', {x: '3', y: '3', width: '18', height: '18', rx: '2'}],
  ['path', {d: 'M3 9h18'}],
]);
export const ChevronDownIcon = glyph('ChevronDownIcon', [
  ['path', {d: 'm6 9 6 6 6-6'}],
]);
export const EditIcon = glyph('EditIcon', [
  [
    'path',
    {
      d: 'M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z',
    },
  ],
  ['path', {d: 'm15 5 4 4'}],
]);
export const DragIcon = glyph('DragIcon', [
  ['circle', {cx: '9', cy: '12', r: '1'}],
  ['circle', {cx: '9', cy: '5', r: '1'}],
  ['circle', {cx: '9', cy: '19', r: '1'}],
  ['circle', {cx: '15', cy: '12', r: '1'}],
  ['circle', {cx: '15', cy: '5', r: '1'}],
  ['circle', {cx: '15', cy: '19', r: '1'}],
]);
export const ErrorIcon = glyph('ErrorIcon', [
  ['circle', {cx: '12', cy: '12', r: '10'}],
  ['path', {d: 'm15 9-6 6'}],
  ['path', {d: 'm9 9 6 6'}],
]);
export const GroupRowsIcon = glyph('GroupRowsIcon', [
  ['path', {d: 'M3 9h18'}],
  ['path', {d: 'M9 3v18'}],
  ['rect', {x: '3', y: '3', width: '18', height: '18', rx: '2'}],
]);
export const PinIcon = glyph('PinIcon', [
  ['path', {d: 'M12 17v5'}],
  [
    'path',
    {
      d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z',
    },
  ],
]);
export const SearchIcon = glyph('SearchIcon', [
  ['path', {d: 'm21 21-4.34-4.34'}],
  ['circle', {cx: '11', cy: '11', r: '8'}],
]);
export const TableIcon = glyph('TableIcon', [
  ['path', {d: 'M12 3v18'}],
  ['rect', {width: '18', height: '18', x: '3', y: '3', rx: '2'}],
  ['path', {d: 'M3 9h18'}],
  ['path', {d: 'M3 15h18'}],
]);
export const UserAddIcon = glyph('UserAddIcon', [
  ['path', {d: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'}],
  ['circle', {cx: '9', cy: '7', r: '4'}],
  ['line', {x1: '19', x2: '19', y1: '8', y2: '14'}],
  ['line', {x1: '22', x2: '16', y1: '11', y2: '11'}],
]);
export const ViewColumnsIcon = glyph('ViewColumnsIcon', [
  ['rect', {width: '18', height: '18', x: '3', y: '3', rx: '2'}],
  ['path', {d: 'M9 3v18'}],
  ['path', {d: 'M15 3v18'}],
]);
