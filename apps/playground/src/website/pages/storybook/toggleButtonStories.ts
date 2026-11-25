// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h, markRaw, ref, type Component} from 'vue';
import {Icon, type IconProps} from '@syntrofic/core/Icon';
import {ToggleButton, type ToggleButtonProps} from '@syntrofic/core/ToggleButton';
import {LinkIcon, NotificationIcon} from '../../../templates/shared/templateIcons';
import {
  BellSlashIcon, BoldIcon, BoldIconSolid, BookmarkIcon, BookmarkIconSolid, HeartIcon, HeartIconSolid,
  ItalicIcon, ItalicIconSolid, ListBulletIcon, Squares2X2Icon, StarIcon, StarIconSolid, StrikethroughIcon,
  UnderlineIcon, UnderlineIconSolid,
} from './toggleButtonStoryIcons';
import {multipleGroup, singleGroup, toggleStory} from './toggleButtonStorySupport';
import type {Fixture} from './storyCatalog';
import {storyButton, waitForStoryElement} from './storyInteractions';

async function toggleMember(canvas: HTMLElement, signal: AbortSignal, label: string, pressed: string[]) {
  const member = await waitForStoryElement(canvas, signal, () => storyButton(canvas, label));
  member.focus();
  member.click();
  await waitForStoryElement(canvas, signal, () => {
    const actual = Array.from(canvas.querySelectorAll('button[aria-pressed="true"]'), button =>
      button.getAttribute('aria-label'),
    );
    return actual.length === pressed.length && pressed.every(name => actual.includes(name)) ? member : undefined;
  });
  if (canvas.ownerDocument.activeElement !== member) throw new Error(`Expected focus to stay on ${label}`);
}

const playSingleGroup: NonNullable<Fixture['play']> = async (canvas, signal) => {
  await toggleMember(canvas, signal, 'Grid view', ['Grid view']);
  await toggleMember(canvas, signal, 'Grid view', []);
};

const playMultipleGroup: NonNullable<Fixture['play']> = async (canvas, signal) => {
  await toggleMember(canvas, signal, 'Bold', ['Bold']);
  await toggleMember(canvas, signal, 'Bold', []);
  await toggleMember(canvas, signal, 'Italic', ['Italic']);
  await toggleMember(canvas, signal, 'Underline', ['Italic', 'Underline']);
  await toggleMember(canvas, signal, 'Italic', ['Underline']);
};

const svg = (icon: Component, size = 16) => h(icon, {style: {width: `${size}px`, height: `${size}px`}});
type SizedToggle = ToggleButtonProps & {children?: string};
type ToggleOptions = Omit<SizedToggle, 'icon' | 'pressedIcon'> & {
  image?: () => ReturnType<typeof h>;
  pressedImage?: () => ReturnType<typeof h>;
};

function toggles(name: string, entries: readonly ToggleOptions[], gap?: number, alignItems?: 'center') {
  return toggleStory(name, action => {
    const values = ref(entries.map(entry => entry.isPressed ?? false));
    return () => {
      const controls = entries.map(({children, image, pressedImage, ...entry}, index) => h(ToggleButton, {
        ...entry,
        key: index,
        icon: image?.(),
        pressedIcon: pressedImage?.(),
        isPressed: values.value[index],
        onPressedChange: (value: boolean) => { values.value[index] = value; action(entry.label, value); },
      }, children ? {default: () => children} : undefined));
      return gap === undefined ? controls[0] : h('div', {style: {display: 'flex', gap: `${gap}px`, alignItems}}, controls);
    };
  });
}

function member(value: string, label: string, icon: Component, isIconOnly = false) {
  return h(ToggleButton, {value, label, icon: svg(icon), isIconOnly});
}

const colorIcon = (icon: Component, color: IconProps['color']) => () => h(Icon, {icon, size: 'sm', color});
const stateControl = {
  argOptions: {size: ['sm', 'md', 'lg']},
  fullscreenArgs: ['label', 'isPressed', 'isDisabled', 'isLoading'],
} satisfies Partial<Fixture>;
function colored(
  label: string, icon: Component, pressedIcon: Component, pressedColor: IconProps['color'], initial = false,
): ToggleOptions {
  return {label, isIconOnly: true, isPressed: initial, image: colorIcon(icon, 'secondary'), pressedImage: colorIcon(pressedIcon, pressedColor)};
}

const stories: readonly Fixture[] = [
  toggles('Standalone', [{label: 'Bold', image: () => svg(BoldIcon), isIconOnly: true}]),
  toggles('IconSwap', [
    {label: 'Favorite', image: () => svg(StarIcon), pressedImage: () => svg(StarIconSolid), isIconOnly: true},
    {label: 'Bookmark', image: () => svg(BookmarkIcon), pressedImage: () => svg(BookmarkIconSolid), isIconOnly: true, isPressed: true},
  ], 8),
  toggles('WithLabel', [{label: 'Active', children: 'Active'}]),
  {name: 'Disabled', ...stateControl, props: {
    label: 'Disabled toggle', size: 'md', isPressed: false, isDisabled: true, isLoading: false, icon: markRaw(svg(BoldIcon)),
  }},
  {name: 'Loading', ...stateControl, props: {
    label: 'Loading toggle', size: 'md', isPressed: true, isLoading: true, isDisabled: false, icon: markRaw(svg(StarIcon)),
  }},
  toggles('WithElevation', [{label: 'Filter', image: () => svg(StarIcon), isIconOnly: true, elevation: 'med'}]),
  toggles('Sizes', [
    {label: 'Small', size: 'sm', image: () => svg(BoldIcon), isIconOnly: true},
    {label: 'Medium', size: 'md', image: () => svg(BoldIcon), isIconOnly: true},
    {label: 'Large', size: 'lg', image: () => svg(BoldIcon, 20), isIconOnly: true},
  ], 8, 'center'),
  toggleStory('GroupSingle', action => singleGroup({label: 'View mode'}, 'list', action, () => [
    member('list', 'List view', ListBulletIcon, true),
    member('grid', 'Grid view', Squares2X2Icon, true),
  ]), {play: playSingleGroup}),
  toggleStory('GroupMultiple', action => multipleGroup({label: 'Text formatting'}, [], action, () => [
    member('bold', 'Bold', BoldIcon, true),
    member('italic', 'Italic', ItalicIcon, true),
    member('underline', 'Underline', UnderlineIcon, true),
  ]), {play: playMultipleGroup}),
  toggleStory('GroupNarrow', action => singleGroup({label: 'Category', size: 'lg'}, 'writing', action, () => [
    member('writing', 'Writing', StarIcon), member('coding', 'Coding', LinkIcon), member('research', 'Research', BookmarkIcon),
    member('creative', 'Creative', HeartIcon), member('planning', 'Planning', ListBulletIcon), member('data', 'Data', Squares2X2Icon),
  ]), {layout: 'fullscreen'}),
  toggleStory('GroupNarrowLongLabel', action => singleGroup({label: 'Report type', size: 'lg'}, 'weekly', action, () => [
    member('weekly', 'Weekly revenue and retention summary for every region', ListBulletIcon),
    member('daily', 'Daily', StarIcon),
  ]), {layout: 'fullscreen'}),
  toggleStory('NotificationToggle', action => {
    const muted = ref(false);
    return () => h(ToggleButton, {
      label: muted.value ? 'Unmute notifications' : 'Mute notifications', icon: svg(NotificationIcon),
      pressedIcon: svg(BellSlashIcon), isPressed: muted.value, isIconOnly: true,
      onPressedChange: (value: boolean) => { muted.value = value; action('Mute notifications', value); },
    });
  }),
  toggles('ColoredIconToolbar', [
    colored('Bold', BoldIcon, BoldIconSolid, 'accent', true),
    colored('Italic', ItalicIcon, ItalicIconSolid, 'accent'),
    colored('Underline', UnderlineIcon, UnderlineIconSolid, 'accent', true),
    colored('Strikethrough', StrikethroughIcon, StrikethroughIcon, 'accent'),
    colored('Link', LinkIcon, LinkIcon, 'success'),
  ], 4),
  toggles('ColoredIconReactions', [
    colored('Star', StarIcon, StarIconSolid, 'yellow'), colored('Like', HeartIcon, HeartIconSolid, 'red'),
    colored('Save', BookmarkIcon, BookmarkIconSolid, 'blue', true),
    colored('Follow', NotificationIcon, NotificationIcon, 'accent'),
  ], 8),
];

export default stories;
