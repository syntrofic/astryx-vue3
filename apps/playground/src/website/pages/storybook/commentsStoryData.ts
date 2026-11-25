// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, onBeforeUnmount, ref, shallowRef} from 'vue';
import {Comments, DEFAULT_COMMENT_REACTIONS, type CommentActivityEvent, type CommentData,
  type CommentReactionOption, type CommentThreadData, type CommentUser, type CommentVersion} from '@syntrofic/lab';

export const VIEWER: CommentUser = {id: 'avery', name: 'Avery Kim'};
const MAYA: CommentUser = {id: 'maya', name: 'Maya Chen'};
const NOAH: CommentUser = {id: 'noah', name: 'Noah Williams'};
const ASSISTANT: CommentUser = {
  id: 'release-assistant',
  name: 'Release Assistant',
  kind: 'agent',
};

const EVENTS: readonly CommentActivityEvent[] = [
  {
    id: 'checklist',
    label: 'Rollout checklist attached',
    description: 'Added the launch checklist to the discussion.',
    createdAt: '2026-09-30T18:46:00Z',
    actor: MAYA,
  },
  {
    id: 'status',
    label: 'Status changed to Ready for review',
    createdAt: '2026-09-30T19:02:00Z',
  },
];

const INITIAL_COMMENTS: readonly CommentThreadData[] = [
  {
    id: 'plan',
    author: MAYA,
    body: 'The revised rollout plan is ready. **Avery**, could you check the final cohort?',
    createdAt: '2026-09-30T18:30:00Z',
    isEdited: true,
    isUnread: true,
    typingUsers: [NOAH],
    seenBy: [NOAH],
    previousVersions: [
      {
        id: 'plan-v1',
        body: 'The revised rollout plan is ready for review.',
        editedAt: '2026-09-30T18:10:00Z',
        author: MAYA,
      },
    ],
    reactions: [
      {
        key: 'like',
        label: '👍',
        description: 'Like',
        count: 2,
        reactedByViewer: true,
        actors: [VIEWER, NOAH],
      },
    ],
    replies: [
      {
        id: 'plan-reply-1',
        author: NOAH,
        body: 'I checked the cohort and the guardrail query. Both look good.',
        createdAt: '2026-09-30T18:42:00Z',
      },
      {
        id: 'plan-reply-2',
        author: ASSISTANT,
        body: '',
        createdAt: '2026-09-30T18:45:00Z',
        progress: {label: 'Checking the rollout dependencies…'},
      },
    ],
  },
  {
    id: 'inline',
    author: NOAH,
    body: 'Should this say three days? The dry run adds one.',
    createdAt: '2026-09-30T18:52:00Z',
    anchor: {quote: 'The final cohort completes rollout in two days.'},
    replies: [
      {
        id: 'inline-reply-1',
        author: MAYA,
        body: 'Yes — I updated the rollout window to three days.',
        createdAt: '2026-09-30T19:04:00Z',
        isUnread: true,
      },
    ],
  },
  {
    id: 'orphaned',
    author: MAYA,
    body: 'Typo: "Teh".',
    createdAt: '2026-09-30T18:55:00Z',
    anchor: {quote: 'Teh guardrail query runs hourly.', status: 'orphaned'},
    isResolved: true,
    resolvedBy: VIEWER,
  },
  {
    id: 'failed',
    author: VIEWER,
    body: 'Posting this update failed, but the text is kept.',
    createdAt: '2026-09-30T19:10:00Z',
    status: 'error',
    errorMessage: "Couldn't post this comment.",
  },
];

function updateComment(
  comments: readonly CommentThreadData[],
  id: string,
  update: (comment: CommentData) => CommentData,
): CommentThreadData[] {
  return comments.map(comment =>
    comment.id === id
      ? {...comment, ...update(comment)}
      : {
          ...comment,
          replies: comment.replies?.map(reply =>
            reply.id === id ? update(reply) : reply,
          ),
        },
  );
}

function findComment(
  comments: readonly CommentThreadData[],
  id: string,
): CommentData | undefined {
  for (const comment of comments) {
    if (comment.id === id) {
      return comment;
    }
    const reply = comment.replies?.find(candidate => candidate.id === id);
    if (reply != null) {
      return reply;
    }
  }
  return undefined;
}


export function setupCommentsPanel() {
  const comments = shallowRef([...INITIAL_COMMENTS]);
  const selected = ref<string | null>('plan');
  const hasOlder = ref(true);
  const uploadUrls = new Set<string>();
  let nextId = 1;
  onBeforeUnmount(() => { for (const url of uploadUrls) URL.revokeObjectURL(url); });

  function update(id: string, change: (comment: CommentData) => CommentData) {
    comments.value = updateComment(comments.value, id, change);
  }
  function post(body: string, parent?: string) {
    const comment = {id: `demo-${nextId++}`, author: VIEWER, body, createdAt: new Date().toISOString()};
    comments.value = parent == null ? [...comments.value, comment] :
      comments.value.map(root => root.id === parent ? {...root, replies: [...(root.replies ?? []), comment]} : root);
  }
  function saveEdit(id: string, body: string) {
    update(id, comment => ({...comment, body, isEdited: true, previousVersions: [{
      id: `${comment.id}-${Date.now()}`, body: comment.body, editedAt: new Date().toISOString(), author: comment.author,
    }, ...(comment.previousVersions ?? [])]}));
  }
  function remove(id: string) {
    comments.value = comments.value.filter(comment => comment.id !== id)
      .map(comment => ({...comment, replies: comment.replies?.filter(reply => reply.id !== id)}));
  }
  function react(id: string, key: string, picked?: CommentReactionOption) {
    const option = picked ?? DEFAULT_COMMENT_REACTIONS.find(item => item.key === key);
    if (!option) return;
    update(id, comment => {
      const reactions = comment.reactions ?? [];
      const existing = reactions.find(item => item.key === key);
      return {...comment, reactions: existing ? reactions.map(item => item.key === key ? {
        ...item, count: item.count + (item.reactedByViewer ? -1 : 1), reactedByViewer: !item.reactedByViewer,
      } : item).filter(item => item.count > 0) : [...reactions, {...option, count: 1, reactedByViewer: true, actors: [VIEWER]}]};
    });
  }
  function resolve(id: string, isResolved: boolean) {
    comments.value = comments.value.map(comment => comment.id === id
      ? {...comment, isResolved, resolvedBy: isResolved ? VIEWER : undefined} : comment);
  }
  async function loadVersions(id: string): Promise<readonly CommentVersion[]> {
    const comment = findComment(comments.value, id);
    return comment ? [{
      id: `${id}-current`, body: comment.body, editedAt: comment.updatedAt ?? comment.createdAt, author: comment.author, isCurrent: true,
    }, ...(comment.previousVersions ?? [])] : [];
  }

  return () => h(Comments, {
    comments: comments.value, events: EVENTS, currentUser: VIEWER, density: 'compact',
    selectedThreadId: selected.value, onSelectedThreadChange: id => { selected.value = id; },
    hasOlderComments: hasOlder.value, onLoadOlder: () => {
      comments.value = [{id: 'older', author: NOAH, body: 'Earlier context loads above the threads.',
        createdAt: '2026-09-30T17:45:00Z'}, ...comments.value];
      hasOlder.value = false;
    },
    agentCommands: [{command: 'ask', name: 'Release Assistant', description: 'Ask about the rollout'}],
    onUploadImages: async files => files.map(file => {
      const url = URL.createObjectURL(file);
      uploadUrls.add(url);
      return {url, alt: file.name};
    }),
    onSubmit: post, onSaveEdit: saveEdit, onDelete: remove, onReact: react, onResolveThread: id => resolve(id, true),
    onReopenThread: id => resolve(id, false), onRetryComment: id => update(id, comment => ({
      ...comment, status: 'sent', errorMessage: undefined,
    })), loadVersions,
  });
}
