// Glyphs from Heroicons v2.2.0 (MIT; see templates/shared/LICENSE.heroicons).
import {defineComponent, h, markRaw} from 'vue';

function glyph(name: string, nodes: [string, Record<string, string>][]) {
  return markRaw(defineComponent({name, setup: () => () => h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5,
    'aria-hidden': 'true', 'data-slot': 'icon',
  }, nodes.map(([tag, attrs]) => h(tag, attrs)))}));
}

export const CurrencyDollarIcon = glyph('CurrencyDollarIcon', [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"}],
]);

export const HashtagIcon = glyph('HashtagIcon', [
  ["path", {"stroke-linecap": "round", "stroke-linejoin": "round", "d": "M5.25 8.25h15m-16.5 7.5h15m-1.8-13.5-3.9 19.5m-2.1-19.5-3.9 19.5"}],
]);
