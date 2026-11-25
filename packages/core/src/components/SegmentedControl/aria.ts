// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/inputAria.ts 的 joinAriaIDs

/**
 * @file aria.ts
 * @input 若干 aria-id 值（string / null / undefined / false）
 * @output joinAriaIDs
 * @position 官方内部工具（src/utils/inputAria.ts）。本仓库尚未把它放进
 *   `utils/`，本组件目录内先复制一份（TEMP-PENDING：迁移到 `utils/inputAria.ts`）。
 */

export function joinAriaIDs(
  ...values: Array<string | null | undefined | false>
): string | undefined {
  const ids = values
    .flatMap(value => (typeof value === 'string' ? value.trim().split(/\s+/) : []))
    .filter(Boolean);
  if (ids.length === 0) return undefined;
  return Array.from(new Set(ids)).join(' ');
}
