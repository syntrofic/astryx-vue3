// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/utils/interactionModality.ts（最小子集）

/**
 * @file interactionModality.ts
 * @input document 级 pointerdown / keydown
 * @output useInteractionModalityTracking / readInteractionModality
 * @position 组件内工具：判断最近一次交互来自键盘还是指针。仅用于
 *   `<input>` 的焦点环收窄（官方交互模态跟踪的完整版含文本输入判定，
 *   见 docs/parity/CommandPaletteInput.md「未覆盖」）。
 *
 * 语义（与官方一致）：
 * - 无交互前默认 `keyboard`（焦点由程序/浏览器恢复，画环是安全默认）；
 * - 纯修饰键按下不算导航（按住 Shift 再点击不应变成 keyboard）；
 * - 监听挂在 document 上，多个消费者共享同一份状态；SSR 不触碰 window。
 */

import {onBeforeUnmount, onMounted} from 'vue';

export type InteractionModality = 'keyboard' | 'pointer';

interface ModalityStore {
  modality: InteractionModality;
  isListening: boolean;
}

const KEY = Symbol.for('@syntrofic/core/command-palette-interaction-modality/v1');

type DocumentWithStore = Document & {[KEY]?: ModalityStore};

const MODIFIER_KEYS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Fn']);

function getStore(doc: Document): ModalityStore {
  const holder = doc as DocumentWithStore;
  const existing = holder[KEY];
  if (existing != null) return existing;
  const store: ModalityStore = {
    modality: 'keyboard',
    isListening: false,
  };
  holder[KEY] = store;
  return store;
}

function listenIn(doc: Document): () => void {
  const store = getStore(doc);
  if (store.isListening) return () => {};
  store.isListening = true;
  const onPointerDown = () => {
    store.modality = 'pointer';
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (MODIFIER_KEYS.has(event.key)) return;
    store.modality = 'keyboard';
  };
  doc.addEventListener('pointerdown', onPointerDown, true);
  doc.addEventListener('keydown', onKeyDown, true);
  return () => {
    store.isListening = false;
    doc.removeEventListener('pointerdown', onPointerDown, true);
    doc.removeEventListener('keydown', onKeyDown, true);
  };
}

/** 读取当前文档的交互模态（服务端返回 keyboard 默认值）。 */
export function readInteractionModality(
  doc: Document | undefined = typeof document === 'undefined' ? undefined : document,
): InteractionModality {
  if (doc == null) return 'keyboard';
  return getStore(doc).modality;
}

/**
 * 为当前组件挂上 document 级模态监听，返回读取函数。
 * 与官方一致：监听在页面生命周期内保留（消费者卸载时不摘除，避免丢失
 * 消费者之间的输入）；这里为简化仍在最后一个消费者卸载时摘除。
 */
export function useInteractionModalityTracking(): {
  readModality: () => InteractionModality;
} {
  let releases: Array<() => void> = [];
  onMounted(() => {
    if (typeof document === 'undefined') return;
    releases = [listenIn(document)];
  });
  onBeforeUnmount(() => {
    for (const release of releases) release();
    releases = [];
  });
  return {readModality: () => readInteractionModality()};
}
