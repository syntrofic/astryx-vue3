// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Text/TruncationTooltip.tsx（`useCutTextOnKeyboardFocus` 部分）

import {defineComponent, ref, watch, type PropType, type Ref} from 'vue';
import {useTooltipInternal} from '../components/Tooltip/useTooltip';
import {useInteractionModalityTracking} from '../utils/interactionModality';
import {isElement} from './nodeType';

/** 元素盒子被内容撑出（截断）。 */
function overflows(element: Element): boolean {
  const box =
    element.clientWidth ||
    ('offsetWidth' in element ? (element as HTMLElement).offsetWidth : 0);
  return box > 0 && element.scrollWidth > box;
}

/** 视觉隐藏（sr-only）：`position:absolute` + clip/clip-path。 */
function isVisuallyHidden(element: Element): boolean {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  return (
    style != null &&
    style.position === 'absolute' &&
    ((style.clip !== '' && style.clip !== 'auto') ||
      (style.clipPath !== '' && style.clipPath !== 'none'))
  );
}

/** 字段及其值不算组件文本。 */
const FIELD_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="combobox"], [role="listbox"], [role="searchbox"], [role="spinbutton"], [role="slider"], [role="textbox"]';

function isLeftOut(element: Element): boolean {
  return (
    element.closest(`[hidden], [aria-hidden="true"], ${FIELD_SELECTOR}`) != null ||
    isVisuallyHidden(element)
  );
}

/** 文本是否被裁剪：盒子本身或其中可见子盒溢出。 */
export function isTextCut(element: HTMLElement): boolean {
  return (
    overflows(element) ||
    [...element.querySelectorAll('*')].some(
      child => !isLeftOut(child) && overflows(child),
    )
  );
}

/** 可见文本（去掉 hidden / 视觉隐藏 / 字段值），用于 tooltip 内容。 */
export function visibleText(root: HTMLElement): string {
  let text = '';
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      text += node.textContent ?? '';
    } else if (node.nodeType === 1 && !isLeftOut(node as Element)) {
      node.childNodes.forEach(walk);
    }
  };
  walk(root);
  return text.replace(/\s+/g, ' ').trim();
}

/** `:focus-visible` 在 jsdom 不可靠：按文本判定，异常时视为可见焦点。 */
function isFocusVisible(target: Element): boolean {
  try {
    return target.matches(':focus-visible');
  } catch {
    return true;
  }
}

export interface CutTextOnKeyboardFocus {
  /** 键盘焦点在单元格内且文本被裁剪时的完整文本。 */
  readonly cutText: Ref<string | null>;
  /** 关闭 tooltip（Escape / 失焦 / 指针按下）。 */
  hide: () => void;
  onFocus: (event: FocusEvent) => void;
  onBlur: (event: FocusEvent) => void;
  onPointerDown: () => void;
}

export function useCutTextOnKeyboardFocus({
  anchorRef,
  measureRef,
  isEnabled,
  isSuppressed,
}: {
  /** 焦点落点与 tooltip 的锚点。 */
  anchorRef: Ref<HTMLElement | null>;
  measureRef?: Ref<HTMLElement | null>;
  isEnabled: () => boolean;
  /** 已有其它 tooltip 描述锚点时返回 true。 */
  isSuppressed?: (anchor: HTMLElement) => boolean;
}): CutTextOnKeyboardFocus {
  const cutText = ref<string | null>(null);
  const modality = useInteractionModalityTracking();
  watch(
    () => isEnabled() ? anchorRef.value : null,
    anchor => {
      modality.ref(anchor);
      if (anchor == null) cutText.value = null;
    },
    {immediate: true, flush: 'sync'},
  );
  const hide = () => {
    cutText.value = null;
  };
  const onFocus = (event: FocusEvent) => {
    const anchor = anchorRef.value;
    const measured = measureRef?.value ?? anchor;
    const target = event.target;
    if (
      !isEnabled() ||
      anchor == null ||
      measured == null ||
      !isElement(target) ||
      !anchor.contains(target) ||
      !isFocusVisible(target) ||
      modality.readModality() !== 'keyboard'
    ) {
      return;
    }
    const text = visibleText(measured);
    const isCut =
      text !== '' && !(isSuppressed?.(anchor) ?? false) && isTextCut(measured);
    cutText.value = isCut ? text : null;
  };
  const onBlur = (event: FocusEvent) => {
    const next = event.relatedTarget;
    if (isElement(next) && anchorRef.value?.contains(next)) {
      return;
    }
    cutText.value = null;
  };
  return {cutText, hide, onFocus, onBlur, onPointerDown: hide};
}

/** Position a visual tooltip without adding an accessible description for text already present. */
export const CutTextTooltip = defineComponent({
  name: 'AstryxCutTextTooltip',
  props: {
    anchor: {type: Object as PropType<HTMLElement>, required: true},
    content: {type: String, required: true},
  },
  emits: {hide: () => true},
  setup(props, {emit}) {
    const tooltip = useTooltipInternal({
      isOpen: true,
      describes: false,
      placement: 'above',
      onHide: () => emit('hide'),
    });
    watch(
      () => props.anchor,
      anchor => {
        tooltip.interactionRef(anchor);
        tooltip.positionRef(anchor);
      },
      {immediate: true},
    );
    return () => tooltip.renderTooltip(props.content);
  },
});
