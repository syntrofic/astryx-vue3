/** Exact lucide 1.67 glyph data used by the upstream docsite search rows. */
import {h, type FunctionalComponent} from 'vue';

type IconNode = [tag: 'path' | 'rect' | 'circle', attrs: Record<string, string | number>];

function lucide(nodes: IconNode[]): FunctionalComponent {
  return () =>
    h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        width: 24,
        height: 24,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
      },
      nodes.map(([tag, attrs]) => h(tag, attrs)),
    );
}

export const ShapesIcon = lucide([
  ['path', {d: 'M8.3 10a.7.7 0 0 1-.626-1.079L11.4 3a.7.7 0 0 1 1.198-.043L16.3 8.9a.7.7 0 0 1-.572 1.1Z'}],
  ['rect', {x: 3, y: 14, width: 7, height: 7, rx: 1}],
  ['circle', {cx: 17.5, cy: 17.5, r: 3.5}],
]);
export const WebhookIcon = lucide([
  ['path', {d: 'M18 16.98h-5.99c-1.1 0-1.95.94-2.48 1.9A4 4 0 0 1 2 17c.01-.7.2-1.4.57-2'}],
  ['path', {d: 'm6 17 3.13-5.78c.53-.97.1-2.18-.5-3.1a4 4 0 1 1 6.89-4.06'}],
  ['path', {d: 'm12 6 3.13 5.73C15.66 12.7 16.9 13 18 13a4 4 0 0 1 0 8'}],
]);
export const BookTextIcon = lucide([
  ['path', {d: 'M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20'}],
  ['path', {d: 'M8 11h8'}],
  ['path', {d: 'M8 7h6'}],
]);
export const BracesIcon = lucide([
  ['path', {d: 'M8 3H7a2 2 0 0 0-2 2v5a2 2 0 0 1-2 2 2 2 0 0 1 2 2v5c0 1.1.9 2 2 2h1'}],
  ['path', {d: 'M16 21h1a2 2 0 0 0 2-2v-5c0-1.1.9-2 2-2a2 2 0 0 1-2-2V5a2 2 0 0 0-2-2h-1'}],
]);
export const LayoutTemplateIcon = lucide([
  ['rect', {width: 18, height: 7, x: 3, y: 3, rx: 1}],
  ['rect', {width: 9, height: 7, x: 3, y: 14, rx: 1}],
  ['rect', {width: 5, height: 7, x: 16, y: 14, rx: 1}],
]);
export const PanelTopDashedIcon = lucide([
  ['rect', {width: 18, height: 18, x: 3, y: 3, rx: 2}],
  ['path', {d: 'M14 9h1'}],
  ['path', {d: 'M19 9h2'}],
  ['path', {d: 'M3 9h2'}],
  ['path', {d: 'M9 9h1'}],
]);
export const SwatchBookIcon = lucide([
  ['path', {d: 'M11 17a4 4 0 0 1-8 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2Z'}],
  ['path', {d: 'M16.7 13H19a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H7'}],
  ['path', {d: 'M 7 17h.01'}],
  ['path', {d: 'm11 8 2.3-2.3a2.4 2.4 0 0 1 3.404.004L18.6 7.6a2.4 2.4 0 0 1 .026 3.434L9.9 19.8'}],
]);
