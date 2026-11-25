// Glyphs from the Astryx CLI 0.7.17 Lucide mappings and lucide-react 1.66.0.
// See LICENSE.lucide for the Lucide and Feather license notices.
import {defineComponent, h} from 'vue';

function glyph(name: string, nodes: [string, Record<string, string>][]) {
  return defineComponent({
    name,
    setup: () => () => h('svg', {
      viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    }, nodes.map(([tag, attrs]) => h(tag, attrs))),
  });
}

function axisGlyph(letter: string) {
  return defineComponent({
    name: `CanvasAxis${letter}`,
    setup: () => () => h('svg', {viewBox: '0 0 24 24'}, [
      h('text', {
        x: 12, y: 12, fill: 'currentColor', 'font-size': 17, 'font-weight': 500,
        'text-anchor': 'middle', 'dominant-baseline': 'central',
      }, letter),
    ]),
  });
}

export const axisIcons = {
  x: axisGlyph('X'),
  y: axisGlyph('Y'),
  width: axisGlyph('W'),
  height: axisGlyph('H'),
};

export const AddIcon = glyph('AddIcon', [
  ["path", {"d":"M5 12h14"}],
  ["path", {"d":"M12 5v14"}],
]);

export const AlignBottomIcon = glyph('AlignBottomIcon', [
  ["path", {"d":"M12 17V3"}],
  ["path", {"d":"m6 11 6 6 6-6"}],
  ["path", {"d":"M19 21H5"}],
]);

export const AlignCenterIcon = glyph('AlignCenterIcon', [
  ["path", {"d":"M21 5H3"}],
  ["path", {"d":"M17 12H7"}],
  ["path", {"d":"M19 19H5"}],
]);

export const AlignEndIcon = glyph('AlignEndIcon', [
  ["path", {"d":"M21 5H3"}],
  ["path", {"d":"M21 12H9"}],
  ["path", {"d":"M21 19H7"}],
]);

export const AlignJustifyIcon = glyph('AlignJustifyIcon', [
  ["path", {"d":"M3 5h18"}],
  ["path", {"d":"M3 12h18"}],
  ["path", {"d":"M3 19h18"}],
]);

export const AlignMiddleIcon = glyph('AlignMiddleIcon', [
  ["path", {"d":"M12 22v-6"}],
  ["path", {"d":"M12 8V2"}],
  ["path", {"d":"M4 12H2"}],
  ["path", {"d":"M10 12H8"}],
  ["path", {"d":"M16 12h-2"}],
  ["path", {"d":"M22 12h-2"}],
  ["path", {"d":"m15 19-3-3-3 3"}],
  ["path", {"d":"m15 5-3 3-3-3"}],
]);

export const AlignStartIcon = glyph('AlignStartIcon', [
  ["path", {"d":"M21 5H3"}],
  ["path", {"d":"M15 12H3"}],
  ["path", {"d":"M17 19H3"}],
]);

export const AlignTopIcon = glyph('AlignTopIcon', [
  ["path", {"d":"M5 3h14"}],
  ["path", {"d":"m18 13-6-6-6 6"}],
  ["path", {"d":"M12 7v14"}],
]);

export const AngleIcon = glyph('AngleIcon', [
  ["path", {"d":"M22 18a2 2 0 0 1-2 2H3c-1.1 0-1.3-.6-.4-1.3L20.4 4.3c.9-.7 1.6-.4 1.6.7Z"}],
]);

export const CloseIcon = glyph('CloseIcon', [
  ["path", {"d":"M18 6 6 18"}],
  ["path", {"d":"m6 6 12 12"}],
]);

export const ContrastIcon = glyph('ContrastIcon', [
  ["circle", {"cx":"12","cy":"12","r":"10"}],
  ["path", {"d":"M12 18a6 6 0 0 0 0-12v12z"}],
]);

export const CornerRadiusIcon = glyph('CornerRadiusIcon', [
  ["path", {"d":"M21 11a8 8 0 0 0-8-8"}],
  ["path", {"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"}],
]);

export const DownloadIcon = glyph('DownloadIcon', [
  ["path", {"d":"M12 15V3"}],
  ["path", {"d":"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],
  ["path", {"d":"m7 10 5 5 5-5"}],
]);

export const FileIcon = glyph('FileIcon', [
  ["path", {"d":"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],
  ["path", {"d":"M14 2v5a1 1 0 0 0 1 1h5"}],
]);

export const FlipHorizontalIcon = glyph('FlipHorizontalIcon', [
  ["path", {"d":"M12 14v2"}],
  ["path", {"d":"M12 20v2"}],
  ["path", {"d":"M12 2v2"}],
  ["path", {"d":"M12 8v2"}],
  ["path", {"d":"M20.288 16.703A1 1 0 0022 16V8a1 1 0 00-1.712-.703l-3.99 3.991a1 1 0 00-.001 1.424z"}],
  ["path", {"d":"M3.712 16.703A1 1 0 012 16V8a1 1 0 011.712-.703l3.99 3.991a1 1 0 01.001 1.424z"}],
]);

export const FlipVerticalIcon = glyph('FlipVerticalIcon', [
  ["path", {"d":"M10 12H8"}],
  ["path", {"d":"M16 12h-2"}],
  ["path", {"d":"M22 12h-2"}],
  ["path", {"d":"M4 12H2"}],
  ["path", {"d":"M7.298 20.288A1 1 0 008 22h8a1 1 0 00.703-1.712l-3.991-3.99a1 1 0 00-1.424-.001z"}],
  ["path", {"d":"M7.298 3.712A1 1 0 018 2h8a1 1 0 01.703 1.712l-3.991 3.99a1 1 0 01-1.424.001z"}],
]);

export const FrameIcon = glyph('FrameIcon', [
  ["line", {"x1":"22","x2":"2","y1":"6","y2":"6"}],
  ["line", {"x1":"22","x2":"2","y1":"18","y2":"18"}],
  ["line", {"x1":"6","x2":"6","y1":"2","y2":"22"}],
  ["line", {"x1":"18","x2":"18","y1":"2","y2":"22"}],
]);

export const GroupIcon = glyph('GroupIcon', [
  ["path", {"d":"M3 7V5c0-1.1.9-2 2-2h2"}],
  ["path", {"d":"M17 3h2c1.1 0 2 .9 2 2v2"}],
  ["path", {"d":"M21 17v2c0 1.1-.9 2-2 2h-2"}],
  ["path", {"d":"M7 21H5c-1.1 0-2-.9-2-2v-2"}],
  ["rect", {"width":"7","height":"5","x":"7","y":"7","rx":"1"}],
  ["rect", {"width":"7","height":"5","x":"10","y":"12","rx":"1"}],
]);

export const HalftoneIcon = glyph('HalftoneIcon', [
  ["circle", {"cx":"12","cy":"5","r":"1"}],
  ["circle", {"cx":"19","cy":"5","r":"1"}],
  ["circle", {"cx":"5","cy":"5","r":"1"}],
  ["circle", {"cx":"12","cy":"12","r":"1"}],
  ["circle", {"cx":"19","cy":"12","r":"1"}],
  ["circle", {"cx":"5","cy":"12","r":"1"}],
  ["circle", {"cx":"12","cy":"19","r":"1"}],
  ["circle", {"cx":"19","cy":"19","r":"1"}],
  ["circle", {"cx":"5","cy":"19","r":"1"}],
]);

export const ImageIcon = glyph('ImageIcon', [
  ["rect", {"width":"18","height":"18","x":"3","y":"3","rx":"2","ry":"2"}],
  ["circle", {"cx":"9","cy":"9","r":"2"}],
  ["path", {"d":"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"}],
]);

export const ItalicIcon = glyph('ItalicIcon', [
  ["line", {"x1":"19","x2":"10","y1":"4","y2":"4"}],
  ["line", {"x1":"14","x2":"5","y1":"20","y2":"20"}],
  ["line", {"x1":"15","x2":"9","y1":"4","y2":"20"}],
]);

export const LockIcon = glyph('LockIcon', [
  ["rect", {"width":"18","height":"11","x":"3","y":"11","rx":"2","ry":"2"}],
  ["path", {"d":"M7 11V7a5 5 0 0 1 10 0v4"}],
]);

export const LowercaseIcon = glyph('LowercaseIcon', [
  ["path", {"d":"M10 9v7"}],
  ["path", {"d":"M14 6v10"}],
  ["circle", {"cx":"17.5","cy":"12.5","r":"3.5"}],
  ["circle", {"cx":"6.5","cy":"12.5","r":"3.5"}],
]);

export const MenuIcon = glyph('MenuIcon', [
  ["path", {"d":"M4 5h16"}],
  ["path", {"d":"M4 12h16"}],
  ["path", {"d":"M4 19h16"}],
]);

export const PaddingHorizontalIcon = glyph('PaddingHorizontalIcon', [
  ["path", {"d":"M15 10V9"}],
  ["path", {"d":"M15 15v-1"}],
  ["path", {"d":"M15 21v-2"}],
  ["path", {"d":"M15 5V3"}],
  ["path", {"d":"M9 10V9"}],
  ["path", {"d":"M9 15v-1"}],
  ["path", {"d":"M9 21v-2"}],
  ["path", {"d":"M9 5V3"}],
  ["rect", {"x":"3","y":"3","width":"18","height":"18","rx":"2"}],
]);

export const PaddingPerSideIcon = glyph('PaddingPerSideIcon', [
  ["rect", {"x":"3","y":"3","width":"18","height":"18","rx":"2"}],
  ["rect", {"x":"8","y":"8","width":"8","height":"8","rx":"1"}],
]);

export const PaddingVerticalIcon = glyph('PaddingVerticalIcon', [
  ["path", {"d":"M14 15h1"}],
  ["path", {"d":"M14 9h1"}],
  ["path", {"d":"M19 15h2"}],
  ["path", {"d":"M19 9h2"}],
  ["path", {"d":"M3 15h2"}],
  ["path", {"d":"M3 9h2"}],
  ["path", {"d":"M9 15h1"}],
  ["path", {"d":"M9 9h1"}],
  ["rect", {"x":"3","y":"3","width":"18","height":"18","rx":"2"}],
]);

export const PanelBottomIcon = glyph('PanelBottomIcon', [
  ["rect", {"width":"18","height":"18","x":"3","y":"3","rx":"2"}],
  ["path", {"d":"M3 15h18"}],
]);

export const PanelLeftIcon = glyph('PanelLeftIcon', [
  ["rect", {"width":"18","height":"18","x":"3","y":"3","rx":"2"}],
  ["path", {"d":"M9 3v18"}],
]);

export const PanelRightIcon = glyph('PanelRightIcon', [
  ["rect", {"width":"18","height":"18","x":"3","y":"3","rx":"2"}],
  ["path", {"d":"M15 3v18"}],
]);

export const PhotoEffectIcon = glyph('PhotoEffectIcon', [
  ["circle", {"cx":"12","cy":"12","r":"10"}],
  ["path", {"d":"m14.31 8 5.74 9.94"}],
  ["path", {"d":"M9.69 8h11.48"}],
  ["path", {"d":"m7.38 12 5.74-9.94"}],
  ["path", {"d":"M9.69 16 3.95 6.06"}],
  ["path", {"d":"M14.31 16H2.83"}],
  ["path", {"d":"m16.62 12-5.74 9.94"}],
]);

export const RadiusPerCornerIcon = glyph('RadiusPerCornerIcon', [
  ["path", {"d":"M3 7V5a2 2 0 0 1 2-2h2"}],
  ["path", {"d":"M17 3h2a2 2 0 0 1 2 2v2"}],
  ["path", {"d":"M21 17v2a2 2 0 0 1-2 2h-2"}],
  ["path", {"d":"M7 21H5a2 2 0 0 1-2-2v-2"}],
]);

export const RedoIcon = glyph('RedoIcon', [
  ["path", {"d":"m15 14 5-5-5-5"}],
  ["path", {"d":"M20 9H9.5A5.5 5.5 0 0 0 4 14.5A5.5 5.5 0 0 0 9.5 20H13"}],
]);

export const RemoveIcon = glyph('RemoveIcon', [
  ["path", {"d":"M5 12h14"}],
]);

export const RotateIcon = glyph('RotateIcon', [
  ["path", {"d":"M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"}],
  ["path", {"d":"M21 3v5h-5"}],
]);

export const RotateCounterclockwiseIcon = glyph('RotateCounterclockwiseIcon', [
  ["path", {"d":"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],
  ["path", {"d":"M3 3v5h5"}],
]);

export const StrikethroughIcon = glyph('StrikethroughIcon', [
  ["path", {"d":"M16 4H9a3 3 0 0 0-2.83 4"}],
  ["path", {"d":"M14 12a4 4 0 0 1 0 8H6"}],
  ["line", {"x1":"4","x2":"20","y1":"12","y2":"12"}],
]);

export const TextIcon = glyph('TextIcon', [
  ["path", {"d":"M12 4v16"}],
  ["path", {"d":"M4 7V5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v2"}],
  ["path", {"d":"M9 20h6"}],
]);

export const TextCaseIcon = glyph('TextCaseIcon', [
  ["path", {"d":"m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"}],
  ["path", {"d":"M22 9v7"}],
  ["path", {"d":"M3.304 13h6.392"}],
  ["circle", {"cx":"18.5","cy":"12.5","r":"3.5"}],
]);

export const TextRegularIcon = glyph('TextRegularIcon', [
  ["path", {"d":"M4 20h16"}],
  ["path", {"d":"m6 16 6-12 6 12"}],
  ["path", {"d":"M8 12h8"}],
]);

export const UnderlineIcon = glyph('UnderlineIcon', [
  ["path", {"d":"M6 4v6a6 6 0 0 0 12 0V4"}],
  ["line", {"x1":"4","x2":"20","y1":"20","y2":"20"}],
]);

export const UndoIcon = glyph('UndoIcon', [
  ["path", {"d":"M9 14 4 9l5-5"}],
  ["path", {"d":"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11"}],
]);

export const UnlockIcon = glyph('UnlockIcon', [
  ["rect", {"width":"18","height":"11","x":"3","y":"11","rx":"2","ry":"2"}],
  ["path", {"d":"M7 11V7a5 5 0 0 1 9.9-1"}],
]);

export const UppercaseIcon = glyph('UppercaseIcon', [
  ["path", {"d":"M15 11h4.5a1 1 0 0 1 0 5h-4a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h3a1 1 0 0 1 0 5"}],
  ["path", {"d":"m2 16 4.039-9.69a.5.5 0 0 1 .923 0L11 16"}],
  ["path", {"d":"M3.304 13h6.392"}],
]);
