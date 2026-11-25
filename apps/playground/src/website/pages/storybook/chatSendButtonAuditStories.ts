// Copyright (c) Meta Platforms, Inc. and affiliates.
import {ChatSendButton} from '@syntrofic/core/Chat';
import type {Fixture} from './storyCatalog';

const stories: readonly Fixture[] = [
  {
    name: 'ChatSendSmall',
    argOptions: {size: ['sm', 'md', 'lg']},
    fullscreenArgs: ['isDisabled'],
    props: {
      isDisabled: false,
      onSend: () => {},
      size: 'sm',
    },
    view: ChatSendButton,
  },
  {
    name: 'ChatSendStopSmall',
    argOptions: {size: ['sm', 'md', 'lg']},
    fullscreenArgs: ['isStopShown'],
    props: {
      isStopShown: true,
      onStop: () => {},
      size: 'sm',
    },
    view: ChatSendButton,
  },
];
export default stories;
