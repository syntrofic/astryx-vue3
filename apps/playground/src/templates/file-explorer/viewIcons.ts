// Copyright (c) Lucide Contributors. Licensed under ISC.
import {defineComponent, h, type Component} from 'vue';

const shapes: Record<string, [string, Record<string, string>][]> = {
  GridViewIcon: [["rect",{"width":"7","height":"7","x":"3","y":"3","rx":"1"}],["rect",{"width":"7","height":"7","x":"14","y":"3","rx":"1"}],["rect",{"width":"7","height":"7","x":"14","y":"14","rx":"1"}],["rect",{"width":"7","height":"7","x":"3","y":"14","rx":"1"}]],
  ListViewIcon: [["path",{"d":"M3 5h.01"}],["path",{"d":"M3 12h.01"}],["path",{"d":"M3 19h.01"}],["path",{"d":"M8 5h13"}],["path",{"d":"M8 12h13"}],["path",{"d":"M8 19h13"}]],
  TableIcon: [["path",{"d":"M12 3v18"}],["rect",{"width":"18","height":"18","x":"3","y":"3","rx":"2"}],["path",{"d":"M3 9h18"}],["path",{"d":"M3 15h18"}]],
};
export const viewIcons: Partial<Record<string, Component>> = Object.fromEntries(
  Object.entries(shapes).map(([name, nodes]) => [
    name,
    defineComponent({
      name,
      setup: () => () => h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }, nodes.map(([tag, attrs]) => h(tag, attrs))),
    }),
  ]),
);
