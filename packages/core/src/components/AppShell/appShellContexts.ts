// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/AppShell/useAppShellMainId.ts（AppShell 内部）

/**
 * @file appShellContexts.ts
 * @output MAIN_CONTENT_ID / AppShellNestingContext / useAppShellMainId
 * @position AppShell 私有：main 区域的 id 与嵌套判定。
 *
 * 第一个挂载的最外层 shell 使用固定 id。嵌套 shell 和后续最外层 shell
 * 使用生成 id。SSR 和首次提交时，最外层 shell 使用固定 id。
 */

import {computed, inject, onBeforeUnmount, onMounted, ref, useId, type ComputedRef, type InjectionKey} from 'vue';
import {sharedKey, sharedSequence, sharedState} from '../../utils/sharedRealm';

/** 第一个挂载 shell 的 main 区域 id；消费方（skip link）链接到它。 */
export const MAIN_CONTENT_ID = 'astryx-app-shell-main';

/** 位于一个 AppShell 内部（嵌套 shell 不占用固定 id）。 */
export const AppShellNestingContext: InjectionKey<boolean> = sharedKey('app-shell/nesting-context', 1);

const mainIdClaims = sharedState('app-shell/use-app-shell-main-id/claims', 1, () => ({
  claims: [] as object[],
  listeners: new Set<() => void>(),
}));
const mountedIds = sharedState('app-shell/main-id-reservations', 1, () => new Set<string>());
const nextIdSuffix = sharedSequence('app-shell/main-id-reservation-suffix', 1);

function notifyMainIdClaims(): void {
  for (const listener of mainIdClaims.listeners) listener();
}

/** 计算当前 AppShell 的 main 区域 id。 */
export function useAppShellMainId(): ComputedRef<string> {
  const baseId = `${MAIN_CONTENT_ID}-${useId()}`;
  const generatedId = ref(baseId);
  const isNested = inject(AppShellNestingContext, false);

  const claim = {};
  const isFirst = ref(true);
  let hasReservation = false;
  const syncClaim = () => {
    isFirst.value = mainIdClaims.claims[0] === claim;
  };
  onMounted(() => {
    // Separate Vue roots can use the same idPrefix.
    while (mountedIds.has(generatedId.value)) {
      generatedId.value = `${baseId}-${nextIdSuffix()}`;
    }
    mountedIds.add(generatedId.value);
    hasReservation = true;
    if (isNested) return;

    mainIdClaims.claims.push(claim);
    mainIdClaims.listeners.add(syncClaim);
    notifyMainIdClaims();
  });
  onBeforeUnmount(() => {
    if (!hasReservation) return;
    mountedIds.delete(generatedId.value);
    if (isNested) return;

    mainIdClaims.listeners.delete(syncClaim);
    const index = mainIdClaims.claims.indexOf(claim);
    if (index < 0) return;
    mainIdClaims.claims.splice(index, 1);
    notifyMainIdClaims();
  });
  return computed(() => !isNested && isFirst.value ? MAIN_CONTENT_ID : generatedId.value);
}
