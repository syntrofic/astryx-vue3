// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, type PropType, type StyleValue} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {useTranslator} from '@syntrofic/core/i18n';
import {Icon} from '@syntrofic/core/Icon';
import {List, ListItem} from '@syntrofic/core/List';
import {rtlStyles, type XStyle} from '@syntrofic/core/utils';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import {badgedName, hasBadge, isDisabledItem, overflowItems, readItems} from '../TabBar/items';

export interface TabBarMoreListProps {
  value?: string;
  onChange: (value: string) => void;
  xstyle?: XStyle;
  className?: string;
  style?: StyleValue;
}

export const TabBarMoreList = defineComponent({
  name: 'TabBarMoreList',
  inheritAttrs: false,
  props: {
    value: String,
    onChange: {type: Function as PropType<TabBarMoreListProps['onChange']>, required: true},
    xstyle: Object as PropType<XStyle>,
    className: String,
    style: [String, Object, Array] as PropType<StyleValue>,
  },
  setup(props, {slots, attrs}) {
    const t = useTranslator();
    return () => h(List, {'aria-label': t('@astryx.tabBar.more'), hasDividers: true, ...attrs,
      class: [props.className, attrs.class], style: [props.style, attrs.style], xstyle: props.xstyle},
    {default: () => overflowItems(readItems(slots.default?.())).map(item => {
      const name = badgedName(item, t);
      return h(ListItem, {key: item.value, label: item.label, isSelected: item.value === props.value,
        isDisabled: isDisabledItem(item), onClick: () => props.onChange(item.value)}, {
        ...(name ? {label: () => [h('span', {'aria-hidden': true}, item.label), h(VisuallyHidden, null, () => name)]} : {}),
        start: () => item.icon,
        end: () => [
          hasBadge(item.badge) ? h(Badge, {variant: 'error', label: item.badge, 'aria-hidden': true}) : null,
          h(Icon, {icon: 'chevronRight', class: rtlStyles.mirror}),
        ],
      });
    })});
  },
});
