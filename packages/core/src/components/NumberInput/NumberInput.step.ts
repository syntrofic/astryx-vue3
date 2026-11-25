// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/NumberInput/NumberInput.tsx（getSteppedValue 等纯函数）

/**
 * @file NumberInput.step.ts
 * @input 当前值 / 方向 / min / max / step / isIntegerOnly
 * @output getSteppedValue / getEffectiveStep —— 与官方逐行一致的步进计算
 * @position NumberInput 的纯函数边界（官方内联在 NumberInput.tsx；Vue 版拆出便于测试）。
 */

export type StepDirection = -1 | 1;

function getDecimalPlaces(value: number): number {
  const [coefficient, exponentText] = String(value).toLowerCase().split('e');
  const fractionLength = coefficient?.split('.')[1]?.length ?? 0;
  const exponent = exponentText == null ? 0 : Number(exponentText);
  return Math.max(0, fractionLength - exponent);
}

/** 官方 getEffectiveStep：非法/非正/整数字段的小数步长回退为 1。 */
export function getEffectiveStep(
  step: number | null | undefined,
  isIntegerOnly: boolean,
): number {
  if (
    step == null ||
    !Number.isFinite(step) ||
    step <= 0 ||
    (isIntegerOnly && !Number.isInteger(step))
  ) {
    return 1;
  }
  return step;
}

/** 官方 getSteppedValue：按网格对齐、舍入、clamp，返回 null 表示不可步进。 */
export function getSteppedValue({
  currentValue,
  direction,
  min,
  max,
  step,
  isIntegerOnly,
}: {
  currentValue: number | null;
  direction: StepDirection;
  min?: number | null;
  max?: number | null;
  step?: number | null;
  isIntegerOnly: boolean;
}): number | null {
  const effectiveStep = getEffectiveStep(step, isIntegerOnly);
  const stepBase =
    min != null && (!isIntegerOnly || Number.isInteger(min)) ? min : 0;

  let nextValue: number;
  if (currentValue == null) {
    nextValue = direction === 1 ? (min ?? 0) : (max ?? 0);
    if (isIntegerOnly) {
      nextValue = direction === 1 ? Math.ceil(nextValue) : Math.floor(nextValue);
    }
  } else {
    const stepPosition = (currentValue - stepBase) / effectiveStep;
    const tolerance = Number.EPSILON * Math.max(1, Math.abs(stepPosition)) * 4;
    const nextStepPosition =
      direction === 1
        ? Math.floor(stepPosition + tolerance) + 1
        : Math.ceil(stepPosition - tolerance) - 1;
    nextValue = stepBase + nextStepPosition * effectiveStep;
  }

  const precision = Math.min(
    12,
    Math.max(getDecimalPlaces(effectiveStep), getDecimalPlaces(stepBase)),
  );
  nextValue = Number(nextValue.toFixed(precision));

  if (min != null) nextValue = Math.max(min, nextValue);
  if (max != null) nextValue = Math.min(max, nextValue);

  if (!Number.isFinite(nextValue)) return currentValue;
  if (isIntegerOnly && !Number.isInteger(nextValue)) return currentValue;
  return Object.is(nextValue, -0) ? 0 : nextValue;
}
