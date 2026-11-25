// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, Fragment} from 'vue';
import {
  ChatMessageList,
  ChatMessage,
  ChatMessageBubble,
  ChatMessageMetadata,
  ChatSystemMessage,
} from '@syntrofic/core/Chat';
import {Avatar} from '@syntrofic/core/Avatar';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Text} from '@syntrofic/core/Text';
import {Markdown} from '@syntrofic/core/Markdown';
import {Token} from '@syntrofic/core/Token';
import {HStack} from '@syntrofic/core/Stack';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Button} from '@syntrofic/core/Button';
import {Timestamp} from '@syntrofic/core/Timestamp';
import type {Fixture} from './storyCatalog';
import {HandThumbUpIcon, HandThumbDownIcon, ClipboardDocumentIcon} from './chatStoryIcons';

const renderDefault = () =>
  h('div', {style: {display: 'flex', flexDirection: 'column'}}, [
    h(ChatMessageList, null, {
      default: () => [
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:30:00', format: 'time'}),
                    status: 'read',
                  }),
                },
                {default: () => ['How should I handle state management in a React app?']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'assistant'},
          {
            default: () => [
              h(
                Markdown,
                {density: 'compact'},
                {
                  default: () => [
                    `For most cases, **React's built-in state** is sufficient:

- \`useState\` for local component state
- \`useReducer\` for complex state logic
- \`useContext\` for shared state across a subtree

For **server state**, use a library like **TanStack Query** or **SWR** — they handle caching, revalidation, and loading states out of the box.

Avoid global state managers unless you have a genuine need for cross-cutting state. Most apps are over-engineered in this area.`,
                  ],
                },
              ),
              h(ChatMessageMetadata, {
                timestamp: h(Timestamp, {value: '2026-03-15T14:30:30', format: 'time'}),
                footer: h(Fragment, null, [
                  h('span', null, ['Claude Opus 4.6']),
                  h('span', null, ['·']),
                  h(Button, {
                    label: 'Thumbs up',
                    icon: h(HandThumbUpIcon, {style: {width: '14px', height: '14px'}}),
                    variant: 'ghost',
                    size: 'sm',
                    isIconOnly: true,
                  }),
                  h(Button, {
                    label: 'Thumbs down',
                    icon: h(HandThumbDownIcon, {style: {width: '14px', height: '14px'}}),
                    variant: 'ghost',
                    size: 'sm',
                    isIconOnly: true,
                  }),
                  h(Button, {
                    label: 'Copy',
                    icon: h(ClipboardDocumentIcon, {style: {width: '14px', height: '14px'}}),
                    variant: 'ghost',
                    size: 'sm',
                    isIconOnly: true,
                  }),
                ]),
              }),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:31:00', format: 'time'}),
                    status: 'read',
                  }),
                },
                {default: () => ['Can you show me a useReducer example?']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'assistant'},
          {
            default: () => [
              h(
                Markdown,
                {density: 'compact'},
                {default: () => ["Here's a common pattern for form state:"]},
              ),
              h(CodeBlock, {
                code: `const reducer = (state, action) => {
  switch (action.type) {
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'RESET':
      return initialState;
    default:
      return state;
  }
};

const [state, dispatch] = useReducer(reducer, initialState);`,
                language: 'tsx',
              }),
              h(
                Markdown,
                {density: 'compact'},
                {
                  default: () => [
                    `This keeps all your form logic in one place. The reducer is pure and easy to test — just pass in state and action, assert on the output.

| Hook | Use case | Re-renders | Complexity | Best for |
|------|----------|------------|------------|----------|
| \`useState\` | Simple values | On every set | Low | Toggles, inputs, counters |
| \`useReducer\` | Complex state logic | On dispatch | Medium | Forms, multi-field state |
| \`useContext\` | Shared subtree state | All consumers | Low | Theme, auth, locale |
| \`useSyncExternalStore\` | External stores | On snapshot change | High | Redux, Zustand, signals |
| \`useRef\` | Mutable values | Never | Low | DOM refs, timers, previous values |`,
                  ],
                },
              ),
              h(ChatMessageMetadata, {
                timestamp: h(Timestamp, {value: '2026-03-15T14:31:30', format: 'time'}),
                footer: h(Fragment, null, [
                  h('span', null, ['Claude Opus 4.6']),
                  h('span', null, ['·']),
                  h(Button, {
                    label: 'Thumbs up',
                    icon: h(HandThumbUpIcon, {style: {width: '14px', height: '14px'}}),
                    variant: 'ghost',
                    size: 'sm',
                    isIconOnly: true,
                  }),
                  h(Button, {
                    label: 'Thumbs down',
                    icon: h(HandThumbDownIcon, {style: {width: '14px', height: '14px'}}),
                    variant: 'ghost',
                    size: 'sm',
                    isIconOnly: true,
                  }),
                  h(Button, {
                    label: 'Copy',
                    icon: h(ClipboardDocumentIcon, {style: {width: '14px', height: '14px'}}),
                    variant: 'ghost',
                    size: 'sm',
                    isIconOnly: true,
                  }),
                ]),
              }),
            ],
          },
        ),
      ],
    }),
  ]);

const renderMixedContent = () =>
  h('div', {style: {height: '600px', display: 'flex', flexDirection: 'column'}}, [
    h(ChatMessageList, null, {
      default: () => [
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(ChatMessageBubble, null, {
                default: () => ['Show me the component files and explain the architecture'],
              }),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'assistant'},
          {
            default: () => [
              h(ChatMessageBubble, null, {
                default: () => ["Sure! Here's an overview of the component architecture."],
              }),
              h(
                ChatMessageBubble,
                {variant: 'ghost'},
                {
                  default: () => [
                    h(
                      Markdown,
                      {density: 'compact'},
                      {
                        default: () => [
                          `The system uses a **compound component** pattern with three layers:

1. **MessageList** — scrollable container with auto-scroll
2. **Message** — layout wrapper with sender context
3. **Bubble** — styled content container`,
                        ],
                      },
                    ),
                  ],
                },
              ),
              h(
                ChatMessageBubble,
                {variant: 'ghost'},
                {
                  default: () => [
                    h(Markdown, {density: 'compact'}, {default: () => ['Here are the files:']}),
                    h(
                      HStack,
                      {gap: 2, wrap: 'wrap'},
                      {
                        default: () => [
                          h(Token, {label: 'Button.tsx'}),
                          h(Token, {label: 'Card.tsx'}),
                          h(Token, {label: 'Dialog.tsx'}),
                        ],
                      },
                    ),
                    h(CodeBlock, {
                      code: "export * from './Button';\nexport * from './Card';\nexport * from './Dialog';",
                      language: 'typescript',
                    }),
                  ],
                },
              ),
              h(ChatMessageBubble, null, {
                default: () => [
                  'Let me know which one to open — I can walk through the implementation.',
                ],
              }),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {default: () => [h(ChatMessageBubble, null, {default: () => ['Open Button.tsx']})]},
        ),
        h(ChatSystemMessage, null, {default: () => ['Navi opened Button.tsx']}),
        h(
          ChatMessage,
          {sender: 'assistant'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {variant: 'ghost'},
                {
                  default: () => [
                    h(CodeBlock, {
                      code: `import * as stylex from '@stylexjs/stylex';

export function Button({ label, variant = 'primary' }) {
  return (
    <button {...stylex.props(styles.base, styles[variant])}>
      {label}
    </button>
  );
}`,
                      language: 'tsx',
                    }),
                    h(
                      Markdown,
                      {density: 'compact'},
                      {
                        default: () => [
                          `The Button uses StyleX for styles and reads variant from props.`,
                        ],
                      },
                    ),
                  ],
                },
              ),
            ],
          },
        ),
      ],
    }),
  ]);

const renderCustomContent = () =>
  h('div', {style: {display: 'flex', flexDirection: 'column'}}, [
    h(
      ChatMessageList,
      {style: {maxWidth: '520px'}},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'user'},
            {
              default: () => [
                h(ChatMessageBubble, null, {default: () => ['Can you pull up the Q3 report?']}),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {name: 'Navi'},
                  {default: () => ['Sure, here is the artifact from last quarter.']},
                ),
                h(
                  ChatMessageBubble,
                  {
                    variant: 'ghost',
                    width: '100%',
                    metadata: h(ChatMessageMetadata, {
                      timestamp: h(Timestamp, {value: '2026-03-15T14:32:00', format: 'time'}),
                      footer: h('span', null, ['Claude Opus 4.6']),
                    }),
                  },
                  {
                    default: () => [
                      h(
                        ClickableCard,
                        {label: 'Open Q3 performance report', onClick: () => {}},
                        {
                          default: () => [
                            h(
                              Text,
                              {type: 'body', weight: 'semibold', display: 'block'},
                              {default: () => ['Q3 Performance Report']},
                            ),
                            h(
                              Text,
                              {type: 'supporting', color: 'secondary', display: 'block'},
                              {default: () => ['12 pages · updated 2 days ago']},
                            ),
                          ],
                        },
                      ),
                    ],
                  },
                ),
              ],
            },
          ),
        ],
      },
    ),
  ]);

const renderChatConversation = () => {
  const nameStyle = {
    fontSize: '12px',
    fontWeight: 600,
    color: 'var(--color-text-secondary)',
    lineHeight: '16px',
  };
  return h('div', {style: {height: '500px', display: 'flex', flexDirection: 'column'}}, [
    h(ChatMessageList, null, {
      default: () => [
        h(ChatSystemMessage, {variant: 'divider'}, {default: () => ['Today']}),
        h(
          ChatMessage,
          {sender: 'assistant', avatar: h(Avatar, {name: 'Navi', size: 'md'})},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  name: h('span', {style: nameStyle}, ['Navi']),
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:30:00', format: 'time'}),
                  }),
                },
                {
                  default: () => [
                    'Hey! I looked at the PR and left a few comments on the density styles.',
                  ],
                },
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user', avatar: h(Avatar, {name: 'Cindy', size: 'md'})},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {group: 'first', name: h('span', {style: nameStyle}, ['Cindy'])},
                {default: () => ["Thanks! I'll take a look."]},
              ),
              h(
                ChatMessageBubble,
                {
                  group: 'last',
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:31:00', format: 'time'}),
                    status: 'read',
                  }),
                },
                {default: () => ['Should be quick to fix.']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'assistant', avatar: h(Avatar, {name: 'Navi', size: 'md'})},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  name: h('span', {style: nameStyle}, ['Navi']),
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:32:00', format: 'time'}),
                  }),
                },
                {
                  default: () => [
                    'Sounds good. The main thing is the compact radius — it should use the container token, not the page token.',
                  ],
                },
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user', avatar: h(Avatar, {name: 'Cindy', size: 'md'})},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  name: h('span', {style: nameStyle}, ['Cindy']),
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:33:00', format: 'time'}),
                    status: 'delivered',
                  }),
                },
                {default: () => ['Good catch, fixed and pushed.']},
              ),
            ],
          },
        ),
        h(ChatSystemMessage, null, {default: () => ['Cindy liked a message']}),
      ],
    }),
  ]);
};

const renderDensityComparison = () => {
  const avatarSize = {
    compact: 'sm' as const,
    balanced: 'md' as const,
    spacious: 'md' as const,
  };
  const messages = (density: 'compact' | 'balanced' | 'spacious') =>
    h(
      'div',
      {
        style: {
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          minWidth: 0,
          border: '1px solid var(--color-border-primary)',
          borderRadius: '8px',
        },
      },
      [
        h(
          'div',
          {
            style: {
              padding: '8px 12px',
              borderBottom: '1px solid var(--color-border-primary)',
              fontSize: '12px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            },
          },
          [density],
        ),
        h('div', {style: {flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0}}, [
          h(
            ChatMessageList,
            {density: density},
            {
              default: () => [
                h(
                  ChatMessage,
                  {sender: 'user'},
                  {
                    default: () => [
                      h(ChatMessageBubble, null, {
                        default: () => ['How does the density system work?'],
                      }),
                    ],
                  },
                ),
                h(
                  ChatMessage,
                  {
                    sender: 'assistant',
                    avatar: h(Avatar, {name: 'Navi', size: avatarSize[density]}),
                  },
                  {
                    default: () => [
                      h(
                        Markdown,
                        {density: 'compact'},
                        {
                          default: () => [
                            `Density controls **spacing** at every level:

- **Default gap** between messages
- **Padding** inside bubbles
- **Gap** between child elements

Use gap when top-level rows need different spacing from density.

This is the **${density}** density. ${density === 'compact' ? 'Great for sidebars and panels where space is limited.' : density === 'spacious' ? 'Ideal for long-form reading where breathing room helps comprehension.' : 'The default — works well for most full-page chat interfaces.'}`,
                          ],
                        },
                      ),
                    ],
                  },
                ),
                h(
                  ChatMessage,
                  {sender: 'user'},
                  {
                    default: () => [
                      h(ChatMessageBubble, null, {default: () => ['Makes sense, thanks!']}),
                    ],
                  },
                ),
              ],
            },
          ),
        ]),
      ],
    );

  return h('div', {style: {display: 'flex', gap: '16px', height: '500px'}}, [
    messages('compact'),
    messages('balanced'),
    messages('spacious'),
  ]);
};

const renderGapOverride = () =>
  h('div', {style: {height: '420px', display: 'flex', flexDirection: 'column'}}, [
    h(
      ChatMessageList,
      {density: 'compact', gap: 5},
      {
        default: () => [
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {name: 'Clio'},
                  {default: () => ['Starting the requested change.']},
                ),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {variant: 'ghost'},
                  {default: () => ['Reading repository context and relevant files...']},
                ),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {variant: 'ghost'},
                  {default: () => ['Running tests for the updated package.']},
                ),
              ],
            },
          ),
          h(
            ChatMessage,
            {sender: 'assistant'},
            {
              default: () => [
                h(
                  ChatMessageBubble,
                  {metadata: h(ChatMessageMetadata, {footer: 'Done'})},
                  {default: () => ['The patch is ready for review.']},
                ),
              ],
            },
          ),
        ],
      },
    ),
  ]);

const renderSystemMessages = () =>
  h('div', {style: {height: '400px', display: 'flex', flexDirection: 'column'}}, [
    h(ChatMessageList, null, {
      default: () => [
        h(ChatSystemMessage, {variant: 'divider'}, {default: () => ['March 15, 2026']}),
        h(
          ChatMessage,
          {sender: 'assistant', avatar: h(Avatar, {name: 'Navi', size: 'md'})},
          {default: () => [h(Markdown, {density: 'compact'}, {default: () => ['Good morning!']})]},
        ),
        h(ChatSystemMessage, null, {default: () => ['Conversation started']}),
        h(
          ChatMessage,
          {sender: 'user'},
          {default: () => [h(ChatMessageBubble, null, {default: () => ['Hey Navi']})]},
        ),
        h(ChatSystemMessage, {variant: 'divider'}, {default: () => ['Today']}),
        h(ChatSystemMessage, null, {default: () => ['Cindy shared a file']}),
      ],
    }),
  ]);

const renderMessageStatus = () =>
  h('div', {style: {height: '400px', display: 'flex', flexDirection: 'column'}}, [
    h(ChatMessageList, null, {
      default: () => [
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {metadata: h(ChatMessageMetadata, {status: 'sending'})},
                {default: () => ['Sending...']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {metadata: h(ChatMessageMetadata, {status: 'sent'})},
                {default: () => ['Sent']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {metadata: h(ChatMessageMetadata, {status: 'delivered'})},
                {default: () => ['Delivered']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {metadata: h(ChatMessageMetadata, {status: 'read'})},
                {default: () => ['Read']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {metadata: h(ChatMessageMetadata, {status: 'error'})},
                {default: () => ['Failed to send']},
              ),
            ],
          },
        ),
      ],
    }),
  ]);

const renderMultiBubble = () =>
  h('div', {style: {height: '500px', display: 'flex', flexDirection: 'column'}}, [
    h(ChatMessageList, null, {
      default: () => [
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {group: 'first'},
                {default: () => ['Hey, can you review my PR?']},
              ),
              h(
                ChatMessageBubble,
                {group: 'middle'},
                {default: () => ["It's the one for the chat components"]},
              ),
              h(
                ChatMessageBubble,
                {
                  group: 'last',
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:31:00', format: 'time'}),
                    status: 'delivered',
                  }),
                },
                {default: () => ['Link: github.com/meta/astryx/pull/1180']},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'assistant', avatar: h(Avatar, {name: 'Navi', size: 'md'})},
          {
            default: () => [
              h(ChatMessageBubble, {group: 'first'}, {default: () => ['Sure, looking at it now!']}),
              h(
                ChatMessageBubble,
                {group: 'middle'},
                {
                  default: () => [
                    'The compound pattern looks solid. A few minor comments on the density styles.',
                  ],
                },
              ),
              h(
                ChatMessageBubble,
                {
                  group: 'last',
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:33:00', format: 'time'}),
                  }),
                },
                {default: () => ["I'll leave them as review comments."]},
              ),
            ],
          },
        ),
        h(
          ChatMessage,
          {sender: 'user'},
          {
            default: () => [
              h(
                ChatMessageBubble,
                {
                  metadata: h(ChatMessageMetadata, {
                    timestamp: h(Timestamp, {value: '2026-03-15T14:34:00', format: 'time'}),
                    status: 'sending',
                  }),
                },
                {default: () => ['Thanks, will address those']},
              ),
            ],
          },
        ),
      ],
    }),
  ]);

const renderAlignment = () => {
  const shortConversation = (align: 'top' | 'bottom') =>
    h(
      'div',
      {
        style: {
          flex: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          border: '1px solid var(--color-border-primary)',
          borderRadius: '8px',
          overflow: 'hidden',
        },
      },
      [
        h(
          'div',
          {
            style: {
              padding: '8px 12px',
              borderBottom: '1px solid var(--color-border-primary)',
              fontSize: '12px',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            },
          },
          ['align="', align, '"'],
        ),
        h('div', {style: {flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0}}, [
          h(
            ChatMessageList,
            {align: align},
            {
              default: () => [
                h(
                  ChatMessage,
                  {sender: 'user'},
                  {
                    default: () => [
                      h(ChatMessageBubble, null, {default: () => ['Just one short message.']}),
                    ],
                  },
                ),
                h(
                  ChatMessage,
                  {sender: 'assistant', avatar: h(Avatar, {name: 'Navi', size: 'sm'})},
                  {
                    default: () => [
                      h(ChatMessageBubble, null, {
                        default: () => [
                          align === 'top'
                            ? 'Top alignment keeps messages at the top — good for logs and document-style lists.'
                            : 'Bottom alignment keeps a short thread just above the composer — the familiar messaging layout.',
                        ],
                      }),
                    ],
                  },
                ),
              ],
            },
          ),
        ]),
      ],
    );

  return h('div', {style: {display: 'flex', gap: '16px', height: '420px'}}, [
    shortConversation('bottom'),
    shortConversation('top'),
  ]);
};

const stories: readonly Fixture[] = [
  {
    name: 'Default',
    title: 'Default',
    view: defineComponent({name: 'ChatStoryDefault', setup: () => renderDefault}),
  },
  {
    name: 'MixedContent',
    title: 'Mixed Content',
    view: defineComponent({name: 'ChatStoryMixedContent', setup: () => renderMixedContent}),
  },
  {
    name: 'CustomContent',
    title: 'Custom Content',
    view: defineComponent({name: 'ChatStoryCustomContent', setup: () => renderCustomContent}),
  },
  {
    name: 'ChatConversation',
    title: 'Chat Conversation',
    view: defineComponent({name: 'ChatStoryChatConversation', setup: () => renderChatConversation}),
  },
  {
    name: 'DensityComparison',
    title: 'Density Comparison',
    view: defineComponent({
      name: 'ChatStoryDensityComparison',
      setup: () => renderDensityComparison,
    }),
  },
  {
    name: 'GapOverride',
    title: 'Message Gap Override',
    view: defineComponent({name: 'ChatStoryGapOverride', setup: () => renderGapOverride}),
  },
  {
    name: 'SystemMessages',
    title: 'System Messages',
    view: defineComponent({name: 'ChatStorySystemMessages', setup: () => renderSystemMessages}),
  },
  {
    name: 'MessageStatus',
    title: 'Message Status',
    view: defineComponent({name: 'ChatStoryMessageStatus', setup: () => renderMessageStatus}),
  },
  {
    name: 'MultiBubble',
    title: 'Multi-Bubble Grouping',
    view: defineComponent({name: 'ChatStoryMultiBubble', setup: () => renderMultiBubble}),
  },
  {
    name: 'Alignment',
    title: 'Alignment',
    view: defineComponent({name: 'ChatStoryAlignment', setup: () => renderAlignment}),
  },
];
export default stories;
