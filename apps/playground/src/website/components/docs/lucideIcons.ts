/**
 * 文档层需要的 lucide 图标路径（上游用 lucide-react 同名图标）。
 * 只取 path 数据，喂给我们 Icon 组件的 SVG 形式或自定义渲染。
 */
import {h, type FunctionalComponent} from 'vue';

function lucide(paths: string, viewBox = '0 0 24 24'): FunctionalComponent {
  return () =>
    h(
      'svg',
      {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox,
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': 2,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'aria-hidden': 'true',
      },
      [h('g', {innerHTML: paths})],
    );
}

export const Link2 = lucide(
  '<path d="M9 17H7A5 5 0 0 1 7 7h2"/><path d="M15 7h2a5 5 0 1 1 0 10h-2"/><line x1="8" x2="16" y1="12" y2="12"/>',
);
export const Check = lucide('<path d="M20 6 9 17l-5-5"/>');
export const FlaskConical = lucide(
  '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
);
