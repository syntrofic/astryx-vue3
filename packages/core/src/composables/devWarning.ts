// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/devWarning.ts

/**
 * @file devWarning.ts
 * @output formatDevMessage / devWarn / createDevWarnings / devError /
 *   devPropError / warnOnce / __resetDevWarnings
 * @position 组件/逻辑共用的开发期诊断输出（`Component: message` 格式）。
 *   useDevWarning 是它的渲染路径对应物（每个实例去重）。
 *
 * 语义差异：官方用 bundler 替换的 `process.env.NODE_ENV`；Vue 版同样读
 * `process.env.NODE_ENV`，但在 `process` 不存在（未做 define 的浏览器直跑）
 * 时视为开发环境，避免运行时 ReferenceError。
 */

// Bundler 在构建期替换该值；本地声明让没有 Node 类型的产物也能通过类型检查。
declare const process:
  | {readonly env: {readonly NODE_ENV?: string}}
  | undefined;

const isDev: boolean = (() => {
  try {
    return typeof process === 'undefined' || process?.env.NODE_ENV !== 'production';
  } catch {
    return true;
  }
})();

/** 把消息格式化为 `Component: message`。 */
export function formatDevMessage(component: string, message: string): string {
  return `${component}: ${message}`;
}

/**
 * 开发期 `console.warn`，格式统一为 `Component: message`。
 * 生产环境 no-op。额外参数（如违规值）原样转发给 console.warn。
 */
export function devWarn(
  component: string,
  message: string,
  ...args: unknown[]
): void {
  if (!isDev) {
    return;
  }
  console.warn(formatDevMessage(component, message), ...args);
}

/** 按 key 去重的 warn 函数。 */
export type DevWarnings = (
  component: string,
  message: string,
  key?: string,
) => void;

/** 每次创建一组「同一实例内按 key 只警告一次」的诊断函数。 */
export function createDevWarnings(): DevWarnings {
  const warned = new Set<string>();
  return (component: string, message: string, key: string = message): void => {
    if (!isDev || warned.has(key)) {
      return;
    }
    warned.add(key);
    devWarn(component, message);
  };
}

/**
 * `console.error`，格式同样为 `Component: message`。与 devWarn 不同，生产环境
 * 也执行：用于上报真实运行时失败（如被调用方抛错）。
 */
export function devError(
  component: string,
  message: string,
  ...args: unknown[]
): void {
  console.error(formatDevMessage(component, message), ...args);
}

/** 构造「必需 prop 缺失/形状错误」的开发期错误（消息含组件、prop 与修复方式）。 */
export function devPropError(
  component: string,
  prop: string,
  message: string,
): Error {
  return new Error(formatDevMessage(component, `\`${prop}\` ${message}`));
}

const warnedKeys = new Set<string>();

/**
 * 开发期「每个 key 在应用生命周期内最多一次」的警告。用于单例警告（缺少翻译
 * key、某主题的一次性提示等）；组件实例级警告用 useDevWarning。
 */
export function warnOnce(
  key: string,
  component: string,
  message: string,
  ...args: unknown[]
): void {
  if (!isDev || warnedKeys.has(key)) {
    return;
  }
  warnedKeys.add(key);
  console.warn(formatDevMessage(component, message), ...args);
}

/** 清空 warnOnce 去重状态。测试专用。 @internal */
export function __resetDevWarnings(): void {
  warnedKeys.clear();
}
