// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, shallowRef, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/Layout';
import {Popover} from '@syntrofic/core/Popover';
import {Text} from '@syntrofic/core/Text';
import {CommentComposer, CommentThread, Comments, type CommentThreadData, type CommentUser, type CommentsProps} from '@syntrofic/lab';
import {setupCommentsPanel, VIEWER} from './commentsStoryData';
import type {Fixture} from './storyCatalog';

const MAYA: CommentUser = {id: 'maya', name: 'Maya Chen'};
const JORDAN: CommentUser = {id: 'jordan', name: 'Jordan Lee'};
const SAM: CommentUser = {id: 'sam', name: 'Sam Rivera'};

const COMMENTS: readonly CommentThreadData[] = [
  {
    id: 'root',
    author: MAYA,
    body: 'The rollout plan is ready for review.',
    createdAt: '2026-09-30T19:00:00Z',
    reactions: [
      {
        key: 'like',
        label: '👍',
        count: 2,
        reactedByViewer: true,
        actors: [VIEWER, MAYA],
      },
    ],
    replies: [
      {
        id: 'reply',
        author: VIEWER,
        body: 'Looks good to me.',
        createdAt: '2026-09-30T19:10:00Z',
      },
    ],
  },
  {
    id: 'second',
    author: VIEWER,
    body: 'I added the guardrail dashboard to the summary.',
    createdAt: '2026-09-30T19:20:00Z',
  },
];

const LONG_NAME: CommentUser = {
  id: 'long',
  name: 'Maximiliana Alejandra Rodríguez-Vanderberg',
};

const noop = () => {};
const text = (body: string) => h(Text, null, () => body);
function fixture(name: string, setup: () => () => VNodeChild): Fixture {
  return {name, layout: 'centered', view: defineComponent({name: `CommentsStory${name}`, setup})};
}
const fixed = (name: string, render: () => VNodeChild) => fixture(name, () => render);
function stack(width: number, height: number | undefined, render: () => VNodeChild) {
  return h(VStack, {width, height}, {default: render});
}
function panel(name: string, width: number, height: number, props: CommentsProps) {
  return fixed(name, () => stack(width, height, () => h(Comments, props)));
}
function composerDemo() {
  const draft = ref('');
  const posted = ref<string[]>([]);
  return () => h(VStack, {gap: 3, width: 420}, {default: () => [
    ...(posted.value.length ? posted.value.map((body, index) => h(Text, {key: index, type: 'body'}, () => body))
      : [h(Text, {type: 'supporting', color: 'secondary'}, () => 'Nothing posted yet.')]),
    h(CommentComposer, {
      value: draft.value, onChange: value => { draft.value = value; }, onSubmit: body => {
        posted.value.push(body);
        draft.value = '';
      },
      anchor: {quote: 'Guardrail alerts page the release oncall.'}, onAnchorDismiss: noop,
    }),
  ]});
}
function threadDemo(inPopover: boolean) {
  const open = ref(false);
  const thread = shallowRef<CommentThreadData>({
    id: inPopover ? 'passage' : 'margin', author: MAYA,
    body: 'Should this say three days? The dry run adds one.', createdAt: '2026-09-30T19:00:00Z',
    anchor: {quote: 'The final cohort completes rollout in two days.'},
    replies: inPopover ? undefined : [{id: 'margin-reply', author: VIEWER,
      body: 'Good catch, updating it.', createdAt: '2026-09-30T19:20:00Z'}],
  });
  function post(body: string) {
    thread.value = {...thread.value, replies: [...(thread.value.replies ?? []), {
      id: `reply-${Date.now()}`, author: VIEWER, body, createdAt: new Date().toISOString(),
    }]};
  }
  const renderThread = () => h(CommentThread, {
    comment: thread.value, currentUser: VIEWER, container: 'card', onSubmit: post,
    onDismiss: inPopover ? () => { open.value = false; } : undefined,
    onResolveThread: inPopover ? undefined : () => { thread.value = {...thread.value, isResolved: true}; },
    onReopenThread: inPopover ? undefined : () => { thread.value = {...thread.value, isResolved: false}; },
  });
  return () => inPopover ? h(Card, {padding: 4, width: 420}, {default: () =>
    h(VStack, {gap: 3, align: 'start'}, {default: () => [
      text('Every region moves to the new build in three cohorts. The final cohort completes rollout in two days.'),
      h(Popover, {isOpen: open.value, onOpenChange: next => { open.value = next; }, hasLightDismiss: false, hasEscapeDismiss: false,
        label: 'Comment thread', padding: 0, width: 340}, {
        default: () => {
          const count = thread.value.replies?.length ?? 0;
          return h(Button, {label: count ? `${count + 1} comments` : '1 comment', variant: 'secondary', size: 'sm'});
        },
        content: renderThread,
      }),
    ]}),
  }) : h(Card, {padding: 0, width: '100%', maxWidth: 340}, {default: renderThread});
}

const stories: readonly Fixture[] = [
  fixture('Panel', () => {
    const render = setupCommentsPanel();
    return () => stack(920, 640, render);
  }),
  fixed('InsideACard', () => h(Card, {padding: 0, width: 380, height: 440},
    {default: () => h(Comments, {comments: COMMENTS, currentUser: VIEWER, container: 'card', density: 'compact', onSubmit: noop})})),
  panel('ReadOnly', 560, 320, {comments: COMMENTS, mode: 'read-only', density: 'compact'}),
  panel('Loading', 560, 420, {comments: [], isLoading: true, currentUser: VIEWER, density: 'compact', onSubmit: noop}),
  panel('Empty', 560, 320, {comments: [], currentUser: VIEWER, onSubmit: noop}),
  fixture('MarginComment', () => threadDemo(false)),
  fixture('InPopover', () => threadDemo(true)),
  fixed('OpenThread', () => stack(480, undefined,
    () => h(CommentThread, {comment: COMMENTS[0], currentUser: VIEWER, isSelected: true, onSubmit: noop, onReact: noop}))),
  fixed('LiveState', () => stack(480, undefined, () => h(CommentThread, {
    comment: {...COMMENTS[0], typingUsers: [JORDAN, SAM], seenBy: [JORDAN, SAM], replies: [{
      id: 'live-reply', author: VIEWER, body: 'The review notes are incorporated.',
      createdAt: '2026-09-30T19:10:00Z', seenBy: [MAYA, JORDAN, SAM],
    }]}, currentUser: VIEWER, isSelected: true, onSubmit: noop,
  }))),
  fixture('Composer', composerDemo),
  panel('LoadError', 560, 360, {
    comments: COMMENTS, currentUser: VIEWER, loadError: 'Check your connection and try again.',
    onRetryLoad: () => new Promise<void>(resolve => setTimeout(resolve, 800)),
    hasOlderComments: true, onLoadOlder: () => Promise.reject(new Error('offline')), density: 'compact', onSubmit: noop,
  }),
  panel('LongContent', 420, 560, {
    comments: [{
      id: 'long-root', author: LONG_NAME,
      body: 'Supercalifragilisticexpialidocious-configuration-flag-name-that-never-breaks is still on in the canary. The rollout notes say the final cohort completes in two days, but the dashboard shows three, and the guardrail metrics have not settled for the last two regions, so I would hold the next step until the on-call confirms the numbers and the review queue is clear.',
      createdAt: '2026-09-30T19:00:00Z', isEdited: true,
      anchor: {quote: 'The final cohort completes rollout in two days, after the guardrail metrics settle in every region and the review queue is clear.'},
      replies: [{id: 'long-reply', author: VIEWER,
        body: 'https://example.com/a/very/long/link/that/keeps/going/and/going/without/any/spaces/at/all',
        createdAt: '2026-09-30T19:10:00Z'}],
    }], currentUser: VIEWER, density: 'compact', selectedThreadId: 'long-root', onSelectedThreadChange: noop, onSubmit: noop,
  }),
  panel('Narrow', 320, 520, {
    comments: COMMENTS, currentUser: VIEWER, density: 'compact', onSubmit: noop, onReact: noop, onResolveThread: noop, onSaveEdit: noop, onDelete: noop,
  }),
  panel('SavingAnEdit', 480, 520, {
    comments: COMMENTS, currentUser: VIEWER, onSubmit: noop, onSaveEdit: () => new Promise<void>(() => {}), onDelete: noop,
  }),
  fixed('EmbeddedInAPopover', () => h(Popover, {label: 'Comments', width: 380, padding: 0}, {
    default: () => h(Button, {label: 'Show comments'}),
    content: () => h(Comments, {comments: COMMENTS, currentUser: VIEWER, layout: 'embedded', container: 'card',
      density: 'compact', onSubmit: noop}),
  })),
];

export default stories;
