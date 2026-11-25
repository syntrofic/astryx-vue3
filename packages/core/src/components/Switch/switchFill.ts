// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Switch/switchFill.ts（106 行，逐行对齐）

/**
 * @file switchFill.ts
 * @input Switch 的轨道元素 + 它在「另一状态」渲染时的 props
 * @output TrackState / sameTrackState / trackStateOf / readInState / readFillOf：
 *   就地读取元素在另一状态下的样式
 * @position Switch.tsx 与 useSwitchTouch.ts 共享；颜色交叉淡化需要轨道在
 *   另一状态下的填充色，`readFillOf` 在同一任务里换类/换属性、读色、再换回，
 *   中间不发生绘制。
 */

/** 一个轨道状态：类名 + data 属性。 */
export interface TrackState {
  readonly className: string;
  readonly attributes: Readonly<Record<string, string>>;
}

/** 两个轨道状态渲染是否相同（同类名、同属性）。 */
export function sameTrackState(
  a: TrackState | null,
  b: TrackState | null,
): boolean {
  if (a === b) return true;
  if (a == null || b == null || a.className !== b.className) return false;
  const names = Object.keys(a.attributes);
  return (
    names.length === Object.keys(b.attributes).length &&
    names.every(name => a.attributes[name] === b.attributes[name])
  );
}

/** 从渲染 props（`className` 与 `data-*` props）得到轨道状态。 */
export function trackStateOf(props: object): TrackState {
  const attributes: Record<string, string> = {};
  let className = '';
  for (const [name, value] of Object.entries(props)) {
    if (name === 'className' && typeof value === 'string') {
      className = value;
    } else if (name.startsWith('data-') && value != null) {
      // React 写 data 属性的规则：除 null/undefined 以外的值都写。
      attributes[name] = String(value);
    }
  }
  return {className, attributes};
}

/**
 * 把 `element` 当作 `state` 渲染来读（换类与 data 属性），读完后同一任务里换回。
 */
export function readInState<T>(
  element: HTMLElement,
  state: TrackState,
  read: (element: HTMLElement) => T,
): T {
  const names = new Set(Object.keys(state.attributes));
  for (const attribute of Array.from(element.attributes)) {
    if (attribute.name.startsWith('data-')) names.add(attribute.name);
  }
  const savedClass = element.className;
  const saved = new Map<string, string | null>();
  for (const name of names) saved.set(name, element.getAttribute(name));
  const apply = (
    className: string,
    valueOf: (name: string) => string | null,
  ): void => {
    element.className = className;
    for (const name of names) {
      const value = valueOf(name);
      if (value == null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
  };
  apply(state.className, name => state.attributes[name] ?? null);
  try {
    return read(element);
  } finally {
    apply(savedClass, name => saved.get(name) ?? null);
  }
}

/** 轨道在 `state` 下的计算填充色（不触发绘制）。 */
export function readFillOf(track: HTMLElement, state: TrackState): string {
  return readInState(
    track,
    state,
    element => getComputedStyle(element).backgroundColor,
  );
}
