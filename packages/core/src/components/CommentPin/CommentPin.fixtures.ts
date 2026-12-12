// Copyright (c) Meta Platforms, Inc. and affiliates.
const users = ['Ada Lovelace', '林明', 'Jamal', 'Noor', 'Sam'].map((name, index) => ({id: String(index), name}));
const single = {label: 'Open discussion', participants: users.slice(0, 1)};
const group = {...single, participants: users, threadCount: 5};
export const fixtures = [
  {name: 'lead', props: single},
  {name: 'highlight', props: {...single, isHighlighted: true}},
  {name: 'disabled', props: {...single, isDisabled: true}},
  {name: 'agent', props: {...single, participants: [{id: 'bot', name: 'Helper', kind: 'agent'}]}},
  {name: 'group-two', props: {...group, participants: users.slice(0, 2), threadCount: 2}},
  {name: 'group-overflow', props: group},
  {name: 'duplicate', props: {...group, participants: [users[0], users[0], users[1]]}},
  {name: 'unread', props: {...group, unreadCount: 2, size: 'md'}},
  {name: 'large-count', props: {...group, size: 'lg', threadCount: 125, unreadCount: 125}},
];
