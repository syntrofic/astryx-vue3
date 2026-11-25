// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {VStack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import {dialogLayout, dialogState, dialogStory, dialogText} from './dialogStorySupport';
import {StoryFrame, StoryPictureInPicture} from './storySecondDocument';
import type {Fixture} from './storyCatalog';

const DialogDemo = defineComponent({
  name: 'SecondDocumentDialogDemo',
  setup() {
    const state = dialogState(() => {});
    const query = ref('');
    return () => [
      state.opener('Open dialog'),
      h(TextInput, {
        label: 'Search', value: query.value,
        onChange: (next: string) => { query.value = next; },
        onEnter: () => state.set(true),
      }),
      state.render(() => dialogLayout({title: 'Review changes'}, () =>
        h(VStack, {gap: 3, hAlign: 'start'}, {default: () => [
          dialogText('Close this dialog with Escape or the button.'),
          h(Button, {label: 'Close dialog', onClick: state.close}),
        ]}),
      )),
    ];
  },
});

const stories: readonly Fixture[] = [
  dialogStory('SecondDocuments', action => {
    const framed = dialogState(action);
    return () => h(VStack, {gap: 6, hAlign: 'start'}, {default: () => [
      h(DialogDemo),
      h(StoryFrame, {title: 'Second document', width: 480, height: 360}, {default: () => [
        h(DialogDemo),
        framed.render(() => dialogLayout({title: 'Opened from the page'}, () =>
          dialogText('A control in the page opened this dialog.'))),
      ]}),
      framed.opener('Open dialog in the frame'),
      h(StoryPictureInPicture, {width: 480, height: 360}, {default: () => h(DialogDemo)}),
    ]});
  }, 'in the page, an iframe and a Picture-in-Picture window'),
];

export default stories;
