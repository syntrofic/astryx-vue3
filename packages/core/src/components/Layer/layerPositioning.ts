// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/useLayer.tsx 的
// getPositionTryFallbacks / getSelfAlignment / getAnchorGeometry 与
// src/Layer/layerSlideRules.ts

/**
 * @file layerPositioning.ts
 * @input 放置方位 / 对齐 / 锚点是否在视口内
 * @output 自行定位所需的 CSS 片段：position-try fallback 列表、self-alignment、
 *   slide/beside/fit 的 `@position-try` 规则与注入函数
 * @position Layer 运行时几何；useLayer 使用。
 *
 * 官方用 CSS Anchor Positioning + Popover API，而不是 JS 的 flip/shift 计算：
 * 层元素写 `position-anchor` + `position-try-fallbacks`，几何全部由 CSS 的
 * `anchor()` / `anchor-size()` 解析，因此 RTL 自动镜像。这里逐条保留该策略。
 *
 * `@position-try` 规则无法可靠地写进 SFC 的 `@layer` 块（官方同样在运行时把
 * 一张 style 表挂到 document.head，注明「不放在层旁边/里面」），因此保留
 * ensureSlideRules 的运行时注入。
 */

import type {LayerAlignment, LayerPlacement} from './Layer.types';

/** 官方 layerViewportInset 的 gutter / cap 常量（与 layerViewportInset.stylex.ts 一致）。 */
export const LAYER_VIEWPORT_INSET = {
  spacing: 'var(--spacing-4)',
  gutterBlockStart: `calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px))`,
  gutterBlockEnd: `calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))`,
  gutterInline: `calc(max(var(--spacing-4), env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px)) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px)))`,
  gutterBlock: `calc(max(var(--spacing-4), env(safe-area-inset-top, 0px), env(safe-area-inset-bottom, 0px)) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px)))`,
  gutterBlockFallback: `calc(var(--spacing-4) + max(var(--astryx-layer-inset-block-start, 0px), var(--astryx-layer-inset-block-end, 0px)))`,
  gutterBlockStartFallback: 'calc(var(--spacing-4) + var(--astryx-layer-inset-block-start, 0px))',
  gutterBlockEndFallback: 'calc(var(--spacing-4) + var(--astryx-layer-inset-block-end, 0px))',
  gutterInlineFallback: `calc(var(--spacing-4) + max(var(--astryx-layer-inset-inline-start, 0px), var(--astryx-layer-inset-inline-end, 0px)))`,
  maxInlineSize: `calc(100vi - ${'calc(max(var(--spacing-4), env(safe-area-inset-left, 0px)) + var(--astryx-layer-inset-inline-start, 0px))'} - ${'calc(max(var(--spacing-4), env(safe-area-inset-right, 0px)) + var(--astryx-layer-inset-inline-end, 0px))'})`,
  maxInlineSizeFallback: `calc(100vw - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-inline-start, 0px) - var(--astryx-layer-inset-inline-end, 0px))`,
  maxBlockSize: `min(calc(100dvb - ${'calc(max(var(--spacing-4), env(safe-area-inset-top, 0px)) + var(--astryx-layer-inset-block-start, 0px))'} - ${'calc(max(var(--spacing-4), env(safe-area-inset-bottom, 0px)) + var(--astryx-layer-inset-block-end, 0px))'}), var(--_layer-keyboard-max-block-size, 100dvb))`,
  maxBlockSizeFallback: `min(calc(100vh - var(--spacing-4) - var(--spacing-4) - var(--astryx-layer-inset-block-start, 0px) - var(--astryx-layer-inset-block-end, 0px)), var(--_layer-keyboard-max-block-size, 100vh))`,
} as const;

/** 层的锚点间距自定义属性（官方 LAYER_CLEARANCE_PROPERTY）。 */
export const LAYER_CLEARANCE_PROPERTY = '--_astryx-layer-clearance';
/** 层的软件键盘抬升自定义属性（官方 LAYER_LIFT_PROPERTY）。 */
export const LAYER_LIFT_PROPERTY = '--_astryx-layer-lift';
export const layerViewportBlockFit = '--astryx-layer-viewport-block-fit';

/** 官方 getPositionTryFallbacks：flip 后沿对齐轴滑动。 */
export function getPositionTryFallbacks(
  placement: LayerPlacement = 'above',
): string {
  return `flip-block, flip-inline, flip-block flip-inline, ${slideRuleName(placement, 'same')}, ${slideRuleName(placement, 'opposite')}`;
}

/**
 * 官方 getSelfAlignment：放置轴朝向锚点；对齐轴上 aligned 贴锚点边、居中用
 * `anchor-center`。锚点不在视口内时 aligned 用 `unsafe`，让层保持 flip 后的位置。
 */
export function getSelfAlignment(
  placement: LayerPlacement,
  alignment: LayerAlignment,
  isAnchorInView: boolean,
): Record<string, string> {
  const isBlockSide = placement === 'above' || placement === 'below';
  const towardAnchor =
    placement === 'above' || placement === 'start' ? 'self-end' : 'self-start';
  const along =
    alignment === 'center'
      ? 'anchor-center'
      : `${isAnchorInView ? '' : 'unsafe '}self-${alignment}`;
  return isBlockSide
    ? {alignSelf: towardAnchor, justifySelf: along}
    : {justifySelf: towardAnchor, alignSelf: along};
}

// =============================================================================
// 官方 layerSlideRules.ts
// =============================================================================

type SlideSide = 'same' | 'opposite';

const OPPOSITE: Record<LayerPlacement, LayerPlacement> = {
  above: 'below',
  below: 'above',
  start: 'end',
  end: 'start',
};

/** 官方 slideRuleName。 */
export function slideRuleName(
  placement: LayerPlacement,
  side: SlideSide,
): string {
  return `--astryx-layer-slide-${placement}-${side}`;
}

/** 官方 besideRuleName。 */
export function besideRuleName(side: 'start' | 'end'): string {
  return `--astryx-layer-beside-${side}`;
}

/** 官方 fitRuleName。 */
export function fitRuleName(side: 'above' | 'below'): string {
  return `--astryx-layer-fit-${side}`;
}

const CLEARANCE = `var(${LAYER_CLEARANCE_PROPERTY}, 0px)`;
const LIFT = `var(${LAYER_LIFT_PROPERTY}, 0px)`;

const pair = (property: string, fallback: string, value: string): string =>
  `${property}:${fallback};${property}:${value};`;

const blockGutter = (property: string): string =>
  pair(
    property,
    LAYER_VIEWPORT_INSET.gutterBlockFallback,
    LAYER_VIEWPORT_INSET.gutterBlock,
  );

const inlineGutter = (property: string): string =>
  pair(
    property,
    LAYER_VIEWPORT_INSET.gutterInlineFallback,
    LAYER_VIEWPORT_INSET.gutterInline,
  );

function placementGeometry(placement: LayerPlacement): string {
  switch (placement) {
    case 'above':
      return `inset-block-end:calc(anchor(outside) + ${LIFT});inset-block-start:calc(0px - ${LIFT});align-self:self-end;margin-block-end:${CLEARANCE};${blockGutter('margin-block-start')}`;
    case 'below':
      return `inset-block-start:calc(anchor(outside) - ${LIFT});inset-block-end:${LIFT};align-self:self-start;margin-block-start:${CLEARANCE};${blockGutter('margin-block-end')}`;
    case 'start':
      return `inset-inline-end:anchor(outside);inset-inline-start:0;justify-self:self-end;margin-inline-end:${CLEARANCE};${inlineGutter('margin-inline-start')}`;
    case 'end':
      return `inset-inline-start:anchor(outside);inset-inline-end:0;justify-self:self-start;margin-inline-start:${CLEARANCE};${inlineGutter('margin-inline-end')}`;
  }
}

function spanGeometry(placement: LayerPlacement): string {
  return placement === 'above' || placement === 'below'
    ? `inset-inline-start:0;inset-inline-end:0;justify-self:anchor-center;${inlineGutter('margin-inline-start')}${inlineGutter('margin-inline-end')}`
    : `inset-block-start:calc(0px - ${LIFT});inset-block-end:${LIFT};align-self:anchor-center;${blockGutter('margin-block-start')}${blockGutter('margin-block-end')}`;
}

/** 官方 anchorClearAlignment：朝锚点方向 `unsafe`，溢出时远离锚点。 */
export function anchorClearAlignment(side: LayerPlacement): string {
  return side === 'above' || side === 'start'
    ? 'unsafe self-end'
    : 'unsafe self-start';
}

function rule(placement: LayerPlacement, side: SlideSide): string {
  const landing = side === 'same' ? placement : OPPOSITE[placement];
  return `@position-try ${slideRuleName(placement, side)}{${placementGeometry(landing)}${spanGeometry(landing)}}`;
}

function besideRule(side: 'start' | 'end'): string {
  return `@position-try ${besideRuleName(side)}{${placementGeometry(side)}${spanGeometry(side)}inline-size:max-content;justify-self:${anchorClearAlignment(side)};}`;
}

function halfRoom(viewport: string, gutter: string): string {
  return `calc((${viewport} - anchor-size(block)) / 2 - ${CLEARANCE} - ${gutter} - 1px)`;
}

function fitRule(side: 'above' | 'below'): string {
  const minBlockSize = pair(
    'min-block-size',
    halfRoom('100vh', LAYER_VIEWPORT_INSET.gutterBlockFallback),
    halfRoom('100dvb', LAYER_VIEWPORT_INSET.gutterBlock),
  );
  return `@position-try ${fitRuleName(side)}{${placementGeometry(side)}${spanGeometry(side)}block-size:-webkit-fill-available;block-size:stretch;${minBlockSize}align-self:${anchorClearAlignment(side)};}`;
}

/** 官方 getAnchorClearFallbacks：工具提示等「绝不压住锚点」的组合列表。 */
export function getAnchorClearFallbacks(placement: LayerPlacement): string {
  if (placement !== 'above' && placement !== 'below') {
    return '';
  }
  const opposite = placement === 'above' ? 'below' : 'above';
  return `flip-block, ${besideRuleName('end')}, ${besideRuleName('start')}, ${fitRuleName(placement)}, ${fitRuleName(opposite)}`;
}

/** 官方 slideRulesCss：全部 slide / beside / fit 规则。 */
export function slideRulesCss(): string {
  const placements: ReadonlyArray<LayerPlacement> = [
    'above',
    'below',
    'start',
    'end',
  ];
  return [
    ...placements.flatMap(placement => [
      rule(placement, 'same'),
      rule(placement, 'opposite'),
    ]),
    besideRule('end'),
    besideRule('start'),
    fitRule('above'),
    fitRule('below'),
    `@position-try ${layerViewportBlockFit}{` +
      `inset-block-start:calc(${LAYER_VIEWPORT_INSET.gutterBlockStart} - ${LIFT});` +
      `inset-block-end:calc(${LAYER_VIEWPORT_INSET.gutterBlockEnd} + ${LIFT});` +
      `margin-block-start:0;margin-block-end:0;align-self:start;${spanGeometry('below')}}`,
  ].join('');
}

export const SLIDE_RULES_ID = 'astryx-layer-slide-rules';

/** 官方 ensureSlideRules：每个 document 注入一次（幂等）。 */
export function ensureSlideRules(doc: Document): void {
  if (doc.getElementById(SLIDE_RULES_ID)) {
    return;
  }
  const style = doc.createElement('style');
  style.id = SLIDE_RULES_ID;
  style.textContent = slideRulesCss();
  doc.head.appendChild(style);
}

/** 数字 → px；字符串原样（官方 toCssLength）。 */
export function toCssLength(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value;
}
