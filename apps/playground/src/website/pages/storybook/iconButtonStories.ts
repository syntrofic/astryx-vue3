// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Core/IconButton in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type Component} from 'vue';
import {IconButton, type IconButtonProps} from '@syntrofic/core';
import type {Fixture} from './storyCatalog';
import {BellIcon, Cog6ToothIcon, HeartIcon, PencilIcon, PlusIcon, TrashIcon, XMarkIcon} from './iconStoryGlyphs';

const Rocket = defineComponent({setup: () => () => h('span', '🚀')});
const iconButtonControls = {
  variant: 'secondary', size: 'md', elevation: 'none', isLoading: false, isDisabled: false,
} satisfies Partial<IconButtonProps>;

function story(name: string, icon: Component, args: Omit<IconButtonProps, 'icon'>): Fixture {
  return {
    name,
    props: {...iconButtonControls, ...args},
    fullscreenArgs: ['label', 'tooltip', ...Object.keys(iconButtonControls)],
    argOptions: {
      variant: ['primary', 'secondary', 'ghost', 'destructive'],
      size: ['sm', 'md', 'lg'],
      elevation: ['none', 'low', 'med', 'high'],
    },
    view: defineComponent({
      name: `IconButton${name}`,
      inheritAttrs: false,
      setup: (_, {attrs}) => () => h(IconButton, {...attrs, icon, label: String(attrs.label ?? args.label)}, {
        icon: () => h(icon),
      }),
    }),
  };
}

const stories: readonly Fixture[] = [
  story('Default', Cog6ToothIcon, {label: 'Settings'}),
  story('Ghost', Cog6ToothIcon, {label: 'Settings', variant: 'ghost'}),
  story('Primary', PlusIcon, {label: 'Add item', variant: 'primary'}),
  story('Destructive', TrashIcon, {label: 'Delete', variant: 'destructive'}),
  story('Small', XMarkIcon, {label: 'Close', variant: 'ghost', size: 'sm'}),
  story('Large', PencilIcon, {label: 'Edit', size: 'lg'}),
  story('WithTooltip', BellIcon, {label: 'Notifications', variant: 'ghost', tooltip: 'View notifications'}),
  story('Loading', HeartIcon, {label: 'Saving', variant: 'primary', isLoading: true}),
  story('Disabled', PencilIcon, {label: 'Edit', isDisabled: true}),
  story('EmojiIcon', Rocket, {label: 'React with rocket', variant: 'ghost', size: 'sm'}),
];
export default stories;
