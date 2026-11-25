// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {HoverCard} from '@syntrofic/core/HoverCard';
import type {Fixture} from './storyCatalog';
import {overlayStory} from './overlayStoryHelpers';
import {StoryFrame, StoryPictureInPicture} from './storySecondDocument';

function card() {
  return h(HoverCard, {label: 'Profile', delay: 0, hideDelay: 0}, {
    default: () => h(Button, {label: 'Rowan'}), content: () => h(Button, {label: 'Message'}),
  });
}

const stories: readonly Fixture[] = [
  overlayStory('SecondDocument', () => () => [
    h(StoryFrame, {height: 260}, {default: card}),
    h(StoryPictureInPicture, {height: 260}, {default: card}),
  ]),
];

export default stories;
