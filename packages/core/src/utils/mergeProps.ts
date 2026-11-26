// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/mergeProps.ts 的 Vue 等价物。

/**
 * @file mergeProps.ts
 * @output mergeProps / cx / toStyle —— Vue 版类名与内联样式合并工具
 * @position 组件内部统一使用；替代官方的 stylex.props + mergeProps 组合。
 *
 * 官方 mergeProps 合并 xds-* 稳定类、stylex.props() 产物（{className, style}）
 * 与调用方的 className/style：类名依次拼接，后者覆盖前者；style 浅合并，
 * 后者覆盖前者。
 *
 * Vue ↔ React 适配：
 * - 官方输出 React JSX 的 `className`；Vue 的 `v-bind` 需要 `class`（`className`
 *   会落成原样 `classname` 属性）。本函数把合并结果写到 `class`，并清掉输入
 *   对象上残留的 `className` 键。入参仍同时接受 `class` 与 `className`。
 * - 声明形参与返回形状与官方一致（`{className?, style?, [k: string]: unknown}`），
 *   `class` 经索引签名通过；运行时写出的 `class` 键同理。
 * - 官方字符串形参形式把第三参无条件当 className（传对象会得到
 *   "[object Object]"，是其边界怪癖）；本函数把对象实参按 style 合并，
 *   语义更严格且不产出坏类名。
 */

import type {CSSProperties} from 'vue';

export type ClassInput =
  | string
  | number
  | false
  | null
  | undefined
  | ClassInput[]
  | Record<string, unknown>;

/** 类名合并（等价 clsx）：接受字符串/数组/对象条件形式。 */
export function cx(...inputs: ClassInput[]): string {
  const out: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === 'string' || typeof input === 'number') {
      out.push(String(input));
    } else if (Array.isArray(input)) {
      const inner = cx(...input);
      if (inner) out.push(inner);
    } else if (typeof input === 'object') {
      for (const [key, value] of Object.entries(input)) if (value) out.push(key);
    }
  }
  return out.join(' ');
}

/** `xstyle` 接受的形式：普通 CSS 属性对象，或其数组。 */
export type XStyle = CSSProperties | CSSProperties[] | null | undefined;

/**
 * 把官方 `xstyle`（StyleX 编译产物）语义映射为普通内联样式。
 * 后者覆盖前者；返回 undefined 表示无需输出 style。
 */
export function toStyle(
  ...inputs: (XStyle | undefined)[]
): CSSProperties | undefined {
  const merged: Record<string, unknown> = {};
  let has = false;
  for (const input of inputs) {
    if (!input) continue;
    const list = Array.isArray(input) ? input : [input];
    for (const item of list) {
      if (!item) continue;
      Object.assign(merged, item);
      has = true;
    }
  }
  return has ? (merged as CSSProperties) : undefined;
}

// 与官方 PropsObject 同形：声明只列 className/style，其余属性（包括运行时
// 读写的 `class`）经索引签名通过。
interface PropsObject {
  className?: string;
  style?: CSSProperties;
  [key: string]: unknown;
}

/** 读取 props 对象上的 Vue `class` 输入（经索引签名存在）。 */
function readClass(props: PropsObject): ClassInput {
  return props['class'] as ClassInput;
}

/** 把合并结果落到 Vue attrs：`class` 承载类名，`className` 不进 DOM。 */
function emitClass(merged: PropsObject, cls: string): void {
  delete merged.className;
  if (cls) {
    merged['class'] = cls;
  } else {
    delete merged['class'];
  }
}

function mergeTwoProps(base: PropsObject, overrides: PropsObject): PropsObject {
  const merged: PropsObject = {...base, ...overrides};

  const cls = cx(
    readClass(base),
    base.className,
    readClass(overrides),
    overrides.className,
  );
  emitClass(merged, cls);

  const mergedStyle =
    overrides.style && base.style
      ? ({...base.style, ...overrides.style} as CSSProperties)
      : overrides.style || base.style;
  if (mergedStyle) {
    merged.style = mergedStyle;
  } else {
    delete merged.style;
  }

  return merged;
}

/**
 * 合并稳定类/themeProps、样式属性对象与调用方 class/style，供 `v-bind` 展开。
 * 调用形与官方一致：
 * - `mergeProps(xdsClass, propsObject, className?, style?)`
 * - `mergeProps(propsObject, propsObject | className?, className | style?, style?)`
 */
export function mergeProps(
  xdsClassOrStylexResult: string | PropsObject,
  stylexResultOrClassName?: PropsObject | string,
  classNameOrStyle?: string | CSSProperties,
  style?: CSSProperties,
): PropsObject {
  // 区分两种调用形：首参是字符串 → (xdsClass, props, className?, style?)；
  // 首参是对象 → 合并任意属性对象（themeProps + data-* 也走这里）。
  if (typeof xdsClassOrStylexResult === 'string') {
    const xdsClass = xdsClassOrStylexResult;
    const stylexResult =
      (stylexResultOrClassName as PropsObject | undefined) ?? {className: ''};
    // 对象实参按 style 合并（官方此处无条件当 className，见文件头说明）。
    const customClass =
      typeof classNameOrStyle === 'string' ? classNameOrStyle : undefined;
    const customStyle =
      typeof classNameOrStyle === 'object' ? classNameOrStyle : undefined;

    const cls = cx(
      xdsClass,
      readClass(stylexResult),
      stylexResult.className,
      customClass,
    );
    const merged: PropsObject = {...stylexResult};
    emitClass(merged, cls);
    const nextStyle = toStyle(stylexResult.style, customStyle, style);
    if (nextStyle) {
      merged.style = nextStyle;
    } else {
      delete merged.style;
    }
    return merged;
  }

  const first = xdsClassOrStylexResult;
  const second =
    typeof stylexResultOrClassName === 'string'
      ? ({className: stylexResultOrClassName} as PropsObject)
      : (stylexResultOrClassName ?? {});
  let merged = mergeTwoProps(first, second);

  if (typeof classNameOrStyle === 'string') {
    merged = mergeTwoProps(merged, {className: classNameOrStyle});
  } else if (classNameOrStyle != null) {
    merged = mergeTwoProps(merged, {style: classNameOrStyle});
  }

  if (style != null) {
    merged = mergeTwoProps(merged, {style});
  }

  return merged;
}
