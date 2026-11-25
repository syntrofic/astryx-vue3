// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Popover} from '@syntrofic/core/Popover';
import {HStack, VStack} from '@syntrofic/core/Stack';
import type {Fixture} from './storyCatalog';
import {overlayStory} from './overlayStoryHelpers';
import {StoryFrame, StoryPictureInPicture} from './storySecondDocument';

const labels = Array.from({length: 10}, (_, index) => `Row ${index + 1}`);

function controls() {
  return h(HStack, {gap: 2}, {default: () => [h(Button, {label: 'First'}), h(Button, {label: 'Last'})]});
}

const Popovers = defineComponent({
  name: 'SecondDocumentPopovers',
  setup: () => () => h(VStack, {gap: 4, hAlign: 'start'}, {default: () => [
    h(Popover, {label: 'Settings'}, {default: () => h(Button, {label: 'Settings'}), content: controls}),
    h(Popover, {label: 'Pinned settings', hasLightDismiss: false}, {
      default: () => h(Button, {label: 'Pinned settings'}), content: controls,
    }),
    h(Popover, {label: 'Long list'}, {
      default: () => h(Button, {label: 'Long list'}),
      content: () => h(VStack, {gap: 1}, {default: () => labels.map(label => h('span', {key: label}, label))}),
    }),
    h('p', {style: {marginBlockStart: '96px'}}, 'Outside'),
  ]}),
});

const stories: readonly Fixture[] = [
  overlayStory('SecondDocuments', () => () => h(VStack, {gap: 6, hAlign: 'start'}, {default: () => [
    h(Popovers),
    h(StoryFrame, {}, {default: () => h(Popovers)}),
    h(StoryPictureInPicture, {}, {default: () => h(Popovers)}),
  ]}), {title: 'in the page, an iframe and a Picture-in-Picture window'}),
];

export default stories;
