// Shapes from the CLI's Lucide template icon mapping (Lucide, ISC).
import {defineComponent, h} from 'vue';

type Shape = [tag: string, attrs: Record<string, string>];

function outlineIcon(name: string, shapes: Shape[]) {
  return defineComponent({
    name,
    setup: () => () => h('svg', {
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': 2,
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    }, shapes.map(([tag, attrs]) => h(tag, attrs))),
  });
}

const gridCells = [['3', '3'], ['14', '3'], ['14', '14'], ['3', '14']] as const;
export const AppsIcon = outlineIcon('TemplateAppsIcon',
  gridCells.map(([x, y]) => ['rect', {width: '7', height: '7', x, y, rx: '1'}]));
