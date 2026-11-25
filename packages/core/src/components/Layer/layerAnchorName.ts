// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Layer/anchorName.ts

/**
 * @file layerAnchorName.ts
 * @input 带 CSS `anchor-name` 的 HTMLElement
 * @output 逗号分隔 anchor-name 列表的读/写/增/删
 * @position Layer 内部工具；useLayer 用于多锚点支持（一个元素被多个层锚定）。
 *
 * CSS `anchor-name` 是逗号分隔列表：覆盖整条属性会破坏同级其它层的定位，
 * 因此只增删本层自己的名字。
 */

export function readAnchorNames(el: HTMLElement | SVGSVGElement): string[] {
  const value = (el.style as unknown as Record<string, string>).anchorName ?? '';
  return value
    .split(',')
    .map(name => name.trim())
    .filter(Boolean);
}

export function writeAnchorNames(el: HTMLElement | SVGSVGElement, names: string[]): void {
  (el.style as unknown as Record<string, string>).anchorName = names.join(', ');
}

export function addAnchorName(el: HTMLElement | SVGSVGElement, name: string): void {
  const names = readAnchorNames(el);
  if (!names.includes(name)) {
    names.push(name);
    writeAnchorNames(el, names);
  }
}

export function removeAnchorName(el: HTMLElement | SVGSVGElement, name: string): void {
  const names = readAnchorNames(el);
  // 相同值的写入也会让元素样式失效，因此仅在实际存在时写回。
  if (names.includes(name)) {
    writeAnchorNames(
      el,
      names.filter(existing => existing !== name),
    );
  }
}
