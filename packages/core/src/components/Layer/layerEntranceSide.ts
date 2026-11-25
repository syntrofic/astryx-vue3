// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/layerEntranceSide.ts

/**
 * @file layerEntranceSide.ts
 * @input 已显示的层与它的锚点
 * @output `layerEntranceSide`（由两个盒模型算落点侧）、`readLayerEntranceSide`、
 *   `writeLayerEntranceSide`（把落点侧写成入场动画读取的自定义属性）
 * @position Layer 运行时；在显示层的任务里、首帧之前运行。
 *   layerAnimations 读取这里写的属性。
 *
 * 裁剪（登记在 docs/parity/Layer.md）：
 * - 官方用 `settledBox` 在读取前临时写入/还原层的 transform（正在播放入场动画
 *   时也要读到稳定盒）；Vue 版直接 `getBoundingClientRect()`。展开/收起动画
 *   进行中的层，落点可能按动画中的盒计算，入场方向在极端时序下略有偏差。
 */

/** 朝锚点的水平步进：-1 左、0、1 右。 */
export const LAYER_ENTER_X_PROPERTY = '--_astryx-layer-enter-x';
/** 朝锚点的垂直步进：-1 上、0、1 下。 */
export const LAYER_ENTER_Y_PROPERTY = '--_astryx-layer-enter-y';
/** 缩放原点（相对层左上角的 px）。 */
export const LAYER_ENTER_ORIGIN_PROPERTY = '--_astryx-layer-enter-origin';
/** 层与锚点之间的余量：入场步进的上限。 */
export const LAYER_ENTER_GAP_PROPERTY = '--_astryx-layer-enter-gap';

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface LayerEntranceSide {
  readonly x: -1 | 0 | 1;
  readonly y: -1 | 0 | 1;
  readonly originX: number;
  readonly originY: number;
  readonly gap: number | null;
}

const clamp = (value: number, max: number): number =>
  Math.min(max, Math.max(0, value));

/**
 * `layer` 相对 `anchor` 落在哪一侧，以及朝锚点的步进。原点取两者相接处：
 * 层面向锚点的那条边、锚点的中线。gap 是两者在步进轴上的间隙；步进不超过它，
 * 所以入场的任何一帧都不会盖住有尺寸的锚点。点锚点（≤1px，如光标）没有 gap。
 */
export function layerEntranceSide(
  layer: Box,
  anchor: Box,
): LayerEntranceSide | null {
  if (layer.width <= 0 || layer.height <= 0) {
    return null;
  }
  const anchorX = anchor.left + anchor.width / 2;
  const anchorY = anchor.top + anchor.height / 2;
  const originX = clamp(anchorX - layer.left, layer.width);
  const originY = clamp(anchorY - layer.top, layer.height);
  const isPoint = anchor.width <= 1 && anchor.height <= 1;
  const coversAnchor =
    originX > 0 &&
    originX < layer.width &&
    originY > 0 &&
    originY < layer.height;
  if (coversAnchor) {
    return {x: 0, y: 0, originX, originY, gap: 0};
  }
  const apartX =
    (layer.left + layer.width / 2 - anchorX) /
    ((layer.width + anchor.width) / 2);
  const apartY =
    (layer.top + layer.height / 2 - anchorY) /
    ((layer.height + anchor.height) / 2);
  if (Math.abs(apartY) >= Math.abs(apartX)) {
    const below = apartY > 0;
    return {
      x: 0,
      y: below ? -1 : 1,
      originX,
      originY: below ? 0 : layer.height,
      gap: isPoint
        ? null
        : Math.max(
            0,
            below
              ? layer.top - (anchor.top + anchor.height)
              : anchor.top - (layer.top + layer.height),
          ),
    };
  }
  const right = apartX > 0;
  return {
    x: right ? -1 : 1,
    y: 0,
    originX: right ? 0 : layer.width,
    originY,
    gap: isPoint
      ? null
      : Math.max(
          0,
          right
            ? layer.left - (anchor.left + anchor.width)
            : anchor.left - (layer.left + layer.width),
        ),
  };
}

/**
 * 读取层实际落点侧。官方 reading 顺序（先锚点盒再层盒）保留；
 * 差异见文件头：不经过 settledBox。
 */
export function readLayerEntranceSide(
  layer: HTMLElement,
  anchor: Element,
): LayerEntranceSide | null {
  const anchorBox = anchor.getBoundingClientRect();
  return layerEntranceSide(layer.getBoundingClientRect(), anchorBox);
}

const px = (value: number): string => `${Math.round(value * 1000) / 1000}px`;

/**
 * 把落点侧写给层的入场动画：从该侧滑入、不超过 gap、以相接点缩放。
 * 只写不读，所以可以跟在一次读取之后。null → `initial`（保持放置侧）。
 */
export function writeLayerEntranceSide(
  layer: HTMLElement,
  side: LayerEntranceSide | null,
): void {
  layer.style.setProperty(
    LAYER_ENTER_X_PROPERTY,
    side == null ? 'initial' : String(side.x),
  );
  layer.style.setProperty(
    LAYER_ENTER_Y_PROPERTY,
    side == null ? 'initial' : String(side.y),
  );
  layer.style.setProperty(
    LAYER_ENTER_ORIGIN_PROPERTY,
    side == null ? 'initial' : `${px(side.originX)} ${px(side.originY)}`,
  );
  // 向下取整，舍入绝不让步进越过锚点边缘。
  const gap = side?.gap == null ? null : Math.floor(side.gap * 1000) / 1000;
  layer.style.setProperty(
    LAYER_ENTER_GAP_PROPERTY,
    gap == null ? 'initial' : `${gap}px`,
  );
}
