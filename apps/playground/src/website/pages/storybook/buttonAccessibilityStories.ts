// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue compositions adapted from the pinned a11y/Button pattern stories.

import {computed, defineComponent, h, provide, ref, type VNode} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {ChatSendButton} from '@syntrofic/core/Chat';
import {ClickableCard, type ClickableCardProps} from '@syntrofic/core/ClickableCard';
import {IconButton, type IconButtonProps} from '@syntrofic/core/IconButton';
import {SideNavCollapseButton, SideNavCollapseContext} from '@syntrofic/core/SideNav';
import type {Fixture} from './storyCatalog';

const saveLabel = 'Save changes';
const deleteLabel = 'Delete conversation';
type Activate = () => void;

function trashIcon() {
  // Heroicons v2.2.0, MIT (templates/shared/LICENSE.heroicons).
  return h('svg', {
    xmlns: 'http://www.w3.org/2000/svg',
    fill: 'none',
    viewBox: '0 0 24 24',
    'stroke-width': 1.5,
    stroke: 'currentColor',
    'aria-hidden': true,
    'data-slot': 'icon',
  }, [
    h('path', {
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      d: 'm14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0',
    }),
  ]);
}

const CollapseHarness = defineComponent({
  props: {label: String},
  emits: ['activate'],
  setup(props, {emit}) {
    const isCollapsed = ref(false);
    provide(SideNavCollapseContext, computed(() => ({
      isCollapsed: isCollapsed.value,
      isCollapsible: true,
      toggle() {
        isCollapsed.value = !isCollapsed.value;
        emit('activate');
      },
    })));
    return () => h(SideNavCollapseButton, {label: props.label});
  },
});

function story(name: string, render: (activate: Activate) => VNode): Fixture {
  return {
    name,
    view: defineComponent({
      name,
      emits: ['action'],
      setup(_props, {emit}) {
        const count = ref(0);
        function activate() {
          count.value += 1;
          emit('action', 'Activations', count.value);
        }
        return () => h('div', {'data-a11y-activations': count.value}, [
          render(activate),
          h('p', ['activations: ', h('output', String(count.value))]),
        ]);
      },
    }),
  };
}

function iconButton(activate: Activate, props: Partial<IconButtonProps> = {}) {
  return h(IconButton, {...props, label: deleteLabel, icon: trashIcon(), onClick: activate});
}

function billingCard(
  activate: Activate,
  props: Partial<ClickableCardProps> & {'data-a11y-pointer-target'?: boolean; role?: 'group'; 'aria-disabled'?: boolean},
) {
  return h(ClickableCard, {...props, label: 'Open billing settings', onClick: activate}, {
    default: () => h('div', 'Billing'),
  });
}

const fixtures: readonly Fixture[] = [
  story('ButtonText', activate => h(Button, {label: saveLabel, onClick: activate})),
  story('ButtonIconOnly', activate => h(Button, {
    label: deleteLabel, isIconOnly: true, icon: trashIcon(), onClick: activate,
  })),
  story('ButtonComposedLabel', activate => h(Button, {
    label: saveLabel, onClick: activate,
  }, {default: () => saveLabel})),
  story('ButtonDisabled', activate => h(Button, {
    label: saveLabel, isDisabled: true, onClick: activate,
  })),
  story('ButtonDisabledWithTooltip', activate => h(Button, {
    label: saveLabel,
    isDisabled: true,
    tooltip: 'Fill in every required field first',
    onClick: activate,
  })),
  story('ButtonLoading', activate => h(Button, {
    label: saveLabel, isLoading: true, onClick: activate,
  })),
  story('IconButtonDefault', activate => iconButton(activate)),
  story('IconButtonDisabled', activate => iconButton(activate, {isDisabled: true})),
  story('IconButtonLoading', activate => iconButton(activate, {isLoading: true})),
  story('ClickableCardDefault', activate => billingCard(activate, {
    'data-a11y-pointer-target': true,
  })),
  story('ClickableCardDisabled', activate => billingCard(activate, {
    'data-a11y-pointer-target': true, isDisabled: true, role: 'group', 'aria-disabled': true,
  })),
  story('SidenavCollapseIcon', activate => h(CollapseHarness, {onActivate: activate})),
  story('SidenavCollapseLabelled', activate => h(CollapseHarness, {
    label: 'Collapse sidebar', onActivate: activate,
  })),
  story('ChatSend', activate => h(ChatSendButton, {isDisabled: false, onSend: activate})),
  story('ChatSendDisabled', activate => h(ChatSendButton, {isDisabled: true, onSend: activate})),
  story('ChatSendStop', activate => h(ChatSendButton, {isStopShown: true, onStop: activate})),
  story('ButtonAsLink', activate => h(Button, {
    label: 'Read the guide', href: '#guide', onClick: activate,
  })),
  story('ClickableCardAsLink', activate => billingCard(activate, {href: '#billing'})),
];

export default fixtures;
