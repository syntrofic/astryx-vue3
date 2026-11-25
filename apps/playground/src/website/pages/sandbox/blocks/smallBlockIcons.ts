import {h, type FunctionalComponent} from 'vue';

function outline(paths: readonly string[]): FunctionalComponent {
  const component: FunctionalComponent = (_, {attrs}) => h('svg', {
    viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    'aria-hidden': true, ...attrs,
  }, paths.map(d => h('path', {d})));
  component.inheritAttrs = false;
  return component;
}

export const AddIcon = outline(['M12 5v14M5 12h14']);
export const ChevronDownIcon = outline(['m6 9 6 6 6-6']);
export const CopyTextIcon = outline([
  'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
  'M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1ZM8 13h8m-8 4h6',
]);
export const CutIcon = outline([
  'M6 6m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  'M8.1 8.1 12 12m0 0 8-8M12 12l-3.9 3.9M14.8 14.8 20 20',
]);
export const PasteIcon = outline([
  'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
  'M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Z',
]);
