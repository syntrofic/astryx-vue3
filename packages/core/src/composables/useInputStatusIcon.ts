// Copyright (c) Meta Platforms, Inc. and affiliates.
import {withTextDirection} from '../utils/textDirection';
import {computed, defineComponent, Fragment, h, ref, shallowRef, toValue, useId, watch, type ComputedRef, type MaybeRefOrGetter, type VNode} from 'vue';
import type {FieldStatusType} from '../components/Field/Field.types';
import type {FieldStatusPlacement} from '../components/Field/fieldStatusPlacement';
import Icon from '../components/Icon/Icon.vue';
import type {IconSize} from '../components/Icon/Icon.types';
import Tooltip from '../components/Tooltip/Tooltip.vue';
import english from '../i18n/generated-english/hooks/useInputStatusIcon.generated';
import {registerEnglishFallback, useComponentTranslator} from '../i18n/useComponentTranslator';
import {themeProps} from '../utils/themeProps';

import './inputStatusIcon.css';

registerEnglishFallback(english);

export interface UseInputStatusIconOptions {
  status?: {type: FieldStatusType; message?: string};
  statusVariant?: FieldStatusPlacement;
  isInGroup?: boolean;
  size?: IconSize;
}

export interface UseInputStatusIconReturn {
  statusIcon: ComputedRef<VNode | null>;
  describedBy: ComputedRef<string | undefined>;
}

export function useInputStatusTooltipPress(enabled: MaybeRefOrGetter<boolean>) {
  const open = ref<boolean>();
  const triggerDocument = shallowRef<Document>();
  const reset = () => { open.value = undefined; };

  watch(() => toValue(enabled), isEnabled => {
    if (!isEnabled) reset();
  });
  watch([open, triggerDocument], ([isOpen, ownerDocument], _, onCleanup) => {
    if (isOpen !== true || !ownerDocument) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') reset();
    };
    ownerDocument.addEventListener('keydown', onKeyDown);
    onCleanup(() => ownerDocument.removeEventListener('keydown', onKeyDown));
  });

  const onClick = (event: MouseEvent) => {
    const target = event.currentTarget as HTMLElement | null;
    const ownerDocument = target?.ownerDocument;
    if (!toValue(enabled) || !ownerDocument?.defaultView?.matchMedia?.('(hover: none)').matches) return;
    triggerDocument.value = ownerDocument;
    open.value = open.value !== true;
  };

  return {open, onClick, onBlur: reset};
}

export function useInputStatusIcon(
  options: MaybeRefOrGetter<UseInputStatusIconOptions>,
): UseInputStatusIconReturn {
  const t = useComponentTranslator();
  const id = useId() + '-description';
  const anchor = shallowRef<HTMLElement | null>(null);
  const status = computed(() => {
    const current = toValue(options);
    return current.isInGroup || current.statusVariant === 'detached' ? undefined : current.status;
  });
  const describedBy = computed(() =>
    toValue(options).statusVariant === 'tooltip' && status.value?.message ? id : undefined,
  );

  const press = useInputStatusTooltipPress(() => describedBy.value !== undefined);
  // Give the trigger ref a render owner even when callers read statusIcon in setup.
  const StatusIcon = defineComponent(() => () => {
    const current = status.value;
    if (!current) return null;
    const {size = 'md'} = toValue(options);
    const icon = h(Icon, {
      icon: current.type,
      color: current.type,
      size,
      ...themeProps('input-status-icon', {size, status: current.type}),
    });
    if (!describedBy.value) return icon;

    return h(Fragment, [
      h('button', {
        type: 'button',
        ref: (element: unknown) => { anchor.value = element as HTMLElement | null; },
        class: 'astryx-input-status-icon__button',
        onClick: press.onClick,
        onBlur: press.onBlur,
        'aria-label': t(`@astryx.input.statusButton.${current.type}`),
        'aria-describedby': describedBy.value,
      }, [icon]),
      h(Tooltip, {
        id: describedBy.value,
        anchor: anchor.value,
        content: withTextDirection(current.message),
        placement: 'above',
        isOpen: press.open.value,
      }),
    ]);
  });
  const statusIcon = computed(() => status.value ? h(StatusIcon) : null);

  return {statusIcon, describedBy};
}
