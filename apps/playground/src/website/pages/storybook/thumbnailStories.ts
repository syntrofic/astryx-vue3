// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref} from 'vue';
import {Thumbnail, type ThumbnailProps} from '@syntrofic/core/Thumbnail';
import dark from './assets/samples/sample-dark-200x200.svg';
import light from './assets/samples/sample-light-200x200.svg';
import mixed from './assets/samples/sample-mixed-200x200.svg';
import warm from './assets/samples/sample-warm-200x200.svg';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const caption = {fontSize: '12px', color: 'var(--color-text-secondary)'};
const row = {display: 'flex', gap: '8px', alignItems: 'flex-start'};
const removeOptions = {showRemoveOn: ['always', 'hover']} as const;
const ignore = () => {};

function simple(name: string, props: ThumbnailProps, title?: string) {
  const defaults = {src: '', alt: '', label: '', isDisabled: false, showRemoveOn: 'hover' as const, ...props};
  return story(name, attrs => () => {
    const args = {...defaults, ...attrs};
    return h(Thumbnail, {...args, src: args.src || undefined, label: args.label || undefined});
  }, {
    props: {...defaults}, argOptions: removeOptions, title,
    fullscreenArgs: ['src', 'alt', 'label', 'isDisabled'],
  });
}

function removed(setBack: () => void, all = false, color = caption.color) {
  return h('p', {style: {...caption, color}}, [
    all ? 'All removed. ' : 'Removed. ',
    h('button', {type: 'button', onClick: setBack}, all ? 'Reset' : 'Undo'),
  ]);
}

function undoable(name: string, props: ThumbnailProps, title?: string) {
  return story(name, () => {
    const visible = ref(true);
    return () => visible.value
      ? h(Thumbnail, {...props, showRemoveOn: 'always', onRemove: () => { visible.value = false; }})
      : removed(() => { visible.value = true; });
  }, {title});
}

interface Picture {src: string; label: string; alt: string}
function gallery(
  name: string, initial: Picture[], showRemoveOn: 'always' | 'hover',
  options?: {title: string; note: string; noteColor?: string},
) {
  return story(name, () => {
    const pictures = ref(initial);
    return () => h('div', [
      options ? h('p', {style: {...caption, color: options.noteColor ?? caption.color, marginBottom: '8px'}}, options.note) : null,
      h('div', {style: row}, pictures.value.length
        ? pictures.value.map(picture => h(Thumbnail, {
          key: picture.label, ...picture, showRemoveOn,
          onRemove: () => { pictures.value = pictures.value.filter(item => item.label !== picture.label); },
        }))
        : [removed(() => { pictures.value = initial; }, true, options?.noteColor)]),
    ]);
  }, {title: options?.title});
}

export default [
  simple('Default', {src: light, alt: 'Sample image'}),
  simple('WithLabel', {src: warm, alt: 'Vacation photo', label: 'vacation.jpg'}),
  undoable('WithRemove', {src: light, alt: 'Removable thumbnail', label: 'photo.png'}),
  gallery('RemoveOnHover', [
    {src: light, label: 'light.jpg', alt: 'Light image'},
    {src: warm, label: 'warm.jpg', alt: 'Warm tones'},
    {src: mixed, label: 'mixed.jpg', alt: 'Mixed tones'},
  ], 'hover', {
    title: 'Remove on hover',
    note: 'Remove button is hidden until you hover the thumbnail (or focus it with the keyboard).',
    noteColor: '#595959',
  }),
  undoable('WithCaption', {src: warm, alt: 'Photo with metadata', label: 'screenshot.png'}),
  simple('Clickable', {src: mixed, alt: 'Clickable thumbnail', label: 'preview.jpg', onClick: () => alert('Clicked!')}),
  simple('ClickableWithRemove', {src: dark, alt: 'Dark landscape', showRemoveOn: 'always', onClick: ignore, onRemove: ignore}),
  simple('Loading', {isLoading: true, label: 'uploading.jpg'}, 'Loading (no preview)'),
  simple('Uploading', {src: warm, alt: 'Uploading preview', isLoading: true, label: 'vacation.jpg'}, 'Uploading (with preview)'),
  undoable('Placeholder', {label: 'report.pdf'}, 'No Image (Placeholder)'),
  simple('Disabled', {src: light, alt: 'Disabled thumbnail', label: 'locked.jpg', onRemove: ignore, isDisabled: true}),
  gallery('MediaModeTest', [
    {src: dark, label: 'dark.jpg', alt: 'Dark image'},
    {src: light, label: 'light.jpg', alt: 'Light image'},
    {src: mixed, label: 'mixed.jpg', alt: 'Mixed tones'},
    {src: warm, label: 'warm.jpg', alt: 'Warm tones'},
  ], 'always', {
    title: 'Media Mode (dark vs light images)',
    note: 'Remove buttons should adapt: light icon on dark images, dark icon on light images.',
  }),
  gallery('Gallery', [
    {src: dark, label: 'dark.jpg', alt: 'dark.jpg'},
    {src: light, label: 'light.jpg', alt: 'light.jpg'},
    {src: warm, label: 'warm.jpg', alt: 'warm.jpg'},
  ], 'always'),
] satisfies readonly Fixture[];
