// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  defineComponent,
  h,
  onUnmounted,
  shallowRef,
  type VNodeChild,
} from 'vue';
import {
  ChatLayout,
  ChatMessageList,
  ChatMessage,
  ChatToolCalls,
  ChatComposer,
  type ChatToolCallItem,
} from '@syntrofic/core/Chat';
import {Markdown as MarkdownStory} from '@syntrofic/core/Markdown';
import {Button} from '@syntrofic/core/Button';
import {Text} from '@syntrofic/core/Text';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import {Badge} from '@syntrofic/core/Badge';
import type {Fixture} from './storyCatalog';

function storyState<T>(initial: T) {
  const value = shallowRef(initial);
  const update = (next: T | ((previous: T) => T)) => {
    value.value =
      typeof next === 'function'
        ? (next as (previous: T) => T)(value.value)
        : next;
  };
  return [value, update] as const;
}

function storyTimers() {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const schedule = (callback: () => void, delay: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      callback();
    }, delay);
    timers.add(timer);
  };
  const clearScheduled = () => {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  };
  onUnmounted(clearScheduled);
  return {schedule, clearScheduled};
}

type DemoMessage = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
  toolCalls?: ChatToolCallItem[];
  customElement?: VNodeChild;
  isStreaming?: boolean;
};

const styles = {
  wrapper: {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column' as const,
  },
  controls: {
    display: 'flex',
    gap: '8px',
    padding: '12px',
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: '#e5e5e5',
    flexWrap: 'wrap' as const,
    alignItems: 'center',
  },
  statusPill: {
    marginInlineStart: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
  },
  customElement: {
    padding: '16px',
    borderRadius: '12px',
    borderWidth: '1px',
    borderStyle: 'solid',
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  customElementInner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '200px',
    borderRadius: '8px',
    backgroundColor: '#f3f4f6',
  },
};

const STREAMING_TEXT = `Let me analyze this codebase for you. I'll start by looking at the project structure and understanding the architecture.

The project uses a **monorepo** structure with the following key directories:

- \`packages/core/\` — Published core components and utilities
- \`packages/cli/\` — CLI tooling for scaffolding
- \`apps/storybook/\` — Storybook for component development
- \`apps/sandbox/\` — Sandbox testing app

Looking at the architecture more closely, the system follows a **plugin-based pattern** where components are composed through a unified swizzle system. This means any internal primitive can be overridden at any level.

The auto-scroll system uses \`useChatStreamScroll\` which provides spring-based scroll-to-bottom with lock/unlock behavior:

\`\`\`tsx
const scroll = useChatStreamScroll({scrollRef});
// scroll.isLocked — auto-following content
// scroll.scrollIfLocked() — call on resize
\`\`\`

This is paired with \`useChatNewMessages\` which observes the content element via ResizeObserver and calls \`scrollIfLocked()\` on every height change.

The key question is: **does the ResizeObserver fire reliably for all types of content additions?**`;

const TOOL_CALLS_SEQUENCE: ChatToolCallItem[][] = [
  [
    {
      key: '1',
      name: 'read',
      target: 'packages/core/src/Chat/useChatStreamScroll.ts',
      status: 'complete',
      duration: '42ms',
      node: 'astryx',
    },
  ],
  [
    {
      key: '2',
      name: 'bash',
      target: 'yarn test --filter Chat',
      status: 'complete',
      duration: '4.2s',
      node: 'astryx',
    },
  ],
  [
    {
      key: '3',
      name: 'edit',
      target: 'ChatLayout.tsx',
      status: 'complete',
      duration: '95ms',
      node: 'astryx',
      additions: 12,
      deletions: 3,
      resultDetail: h(CodeBlock, {
        code: `// Added MutationObserver supplement\nconst observer = new MutationObserver(() => {\n  scrollIfLocked();\n});\nobserver.observe(contentEl, { childList: true, subtree: true });`,
        language: 'typescript',
      }),
    },
  ],
  [
    {
      key: '4',
      name: 'bash',
      target: 'yarn test',
      status: 'complete',
      duration: '8.1s',
      node: 'astryx',
      resultDetail: h(CodeBlock, {
        code: `$ yarn test\n✓ 142 tests passed (18 suites)\n\nTest Suites: 18 passed, 18 total\nTests:       142 passed, 142 total\nTime:        8.1s`,
        language: 'bash',
      }),
    },
  ],
  [
    {
      key: '5',
      name: 'read',
      target: 'packages/core/src/Chat/useChatNewMessages.ts',
      status: 'complete',
      duration: '38ms',
      node: 'astryx',
    },
  ],
];

const ScrollBehaviorComparisonView = defineComponent({
  setup() {
    const {schedule, clearScheduled} = storyTimers();
    const [messages, setMessages] = storyState<DemoMessage[]>([
      {
        id: 1,
        role: 'user',
        text: 'Can you analyze the auto-scroll system and fix the issue with tool calls?',
      },
      {
        id: 2,
        role: 'assistant',
        text: "Sure, I'll look into the auto-scroll behavior. Let me start by reading the relevant files.\n\nThe scroll system uses `useChatStreamScroll` for spring-based scroll tracking and `useChatNewMessages` for content observation.",
      },
      {id: 3, role: 'user', text: 'Great, show me what you find.'},
    ]);
    const [isStreaming, setIsStreaming] = storyState(false);
    let streamRef: ReturnType<typeof setInterval> | undefined;
    onUnmounted(() => clearInterval(streamRef));
    let toolCallIndex = 0;

    // --- Stream text (should auto-scroll) ---
    const handleStreamText = () => {
      const msgId = Date.now();
      setIsStreaming(true);

      setMessages((prev) => [
        ...prev,
        {id: msgId, role: 'assistant', text: '', isStreaming: true},
      ]);

      let charIdx = 0;
      streamRef = setInterval(() => {
        charIdx += 2 + Math.floor(Math.random() * 4);
        if (charIdx >= STREAMING_TEXT.length) {
          clearInterval(streamRef);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msgId
                ? {...m, text: STREAMING_TEXT, isStreaming: false}
                : m,
            ),
          );
          setIsStreaming(false);
          return;
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId ? {...m, text: STREAMING_TEXT.slice(0, charIdx)} : m,
          ),
        );
      }, 25);
    };

    // --- Add tool calls one at a time (may fail to auto-scroll) ---
    const handleAddToolCall = () => {
      const tools =
        TOOL_CALLS_SEQUENCE[toolCallIndex % TOOL_CALLS_SEQUENCE.length];
      toolCallIndex++;

      const msgId = Date.now();
      // First add with 'running' status
      setMessages((prev) => [
        ...prev,
        {
          id: msgId,
          role: 'assistant',
          text: '',
          toolCalls: tools?.map((tc) => ({
            ...tc,
            status: 'running' as const,
            duration: undefined,
          })),
        },
      ]);

      // After a delay, mark as complete
      schedule(() => {
        setMessages((prev) =>
          prev.map((m) => (m.id === msgId ? {...m, toolCalls: tools} : m)),
        );
      }, 1200);
    };

    // --- Add batch of tool calls at once (most likely to miss scroll) ---
    const handleBatchToolCalls = () => {
      const msgId = Date.now();
      const allCalls = TOOL_CALLS_SEQUENCE.flat().map((tc, i) => ({
        ...tc,
        key: `batch-${i}`,
      }));

      setMessages((prev) => [
        ...prev,
        {
          id: msgId,
          role: 'assistant',
          text: 'Here are the results from my investigation:',
          toolCalls: allCalls,
        },
      ]);
    };

    // --- Add a large custom element (simulates embedded widget) ---
    const handleAddCustomElement = () => {
      const msgId = Date.now();
      setMessages((prev) => [
        ...prev,
        {
          id: msgId,
          role: 'assistant',
          text: '',
          customElement: h('div', {style: styles.customElement}, [
            h(
              Text,
              {type: 'label', weight: 'bold'},
              {default: () => ['Architecture Diagram']},
            ),
            h('div', {style: styles.customElementInner}, [
              h(
                Text,
                {type: 'body', color: 'secondary'},
                {
                  default: () => [
                    '📊 Embedded visualization (200px tall custom element)',
                  ],
                },
              ),
            ]),
            h(CodeBlock, {
              code: `┌─────────────────────┐\n│  useChatStream   │\n│      Scroll         │\n├─────────────────────┤\n│ ResizeObserver ──►  │──► scrollIfLocked()\n│ (content height)    │\n└─────────────────────┘\n         ▲\n         │ fires on height change\n         │\n┌─────────────────────┐\n│ useChatNew       │\n│     Messages        │\n├─────────────────────┤\n│ observeResize() ──► │──► onResize callback\n│ (shared observer)   │\n└─────────────────────┘`,
              language: 'text',
            }),
          ]),
        },
      ]);
    };

    // --- Reset ---
    const handleReset = () => {
      clearInterval(streamRef);
      clearScheduled();
      setIsStreaming(false);
      toolCallIndex = 0;
      setMessages([
        {
          id: 1,
          role: 'user',
          text: 'Can you analyze the auto-scroll system and fix the issue with tool calls?',
        },
        {
          id: 2,
          role: 'assistant',
          text: "Sure, I'll look into the auto-scroll behavior. Let me start by reading the relevant files.\n\nThe scroll system uses `useChatStreamScroll` for spring-based scroll tracking and `useChatNewMessages` for content observation.",
        },
        {id: 3, role: 'user', text: 'Great, show me what you find.'},
      ]);
    };

    return () =>
      h('div', {style: styles.wrapper}, [
        h('div', {style: styles.controls}, [
          h(Button, {
            label: 'Stream Text (works ✓)',
            variant: 'primary',
            size: 'sm',
            onClick: handleStreamText,
            isDisabled: isStreaming.value,
          }),
          h(Button, {
            label: 'Add Tool Call (may fail ✗)',
            variant: 'secondary',
            size: 'sm',
            onClick: handleAddToolCall,
          }),
          h(Button, {
            label: 'Batch Tool Calls (likely fails ✗)',
            variant: 'secondary',
            size: 'sm',
            onClick: handleBatchToolCalls,
          }),
          h(Button, {
            label: 'Add Custom Element (may fail ✗)',
            variant: 'secondary',
            size: 'sm',
            onClick: handleAddCustomElement,
          }),
          h(Button, {
            label: 'Reset',
            variant: 'ghost',
            size: 'sm',
            onClick: handleReset,
          }),
          h('div', {style: styles.statusPill}, [
            h(Badge, {
              variant: isStreaming.value ? 'green' : 'neutral',
              label: isStreaming.value ? 'Streaming' : 'Idle',
            }),
          ]),
        ]),
        h(
          ChatLayout,
          {
            composer: h(ChatComposer, {
              onSubmit: () => {},
              placeholder: 'Observe auto-scroll behavior above...',
              isStopShown: isStreaming.value,
            }),
          },
          {
            default: () => [
              h(ChatMessageList, null, {
                default: () => [
                  messages.value.map((msg) =>
                    h(
                      ChatMessage,
                      {key: msg.id, sender: msg.role},
                      {
                        default: () => [
                          msg.text &&
                            h(MarkdownStory, {
                              density: 'compact',
                              children: msg.text,
                            }),
                          msg.toolCalls &&
                            msg.toolCalls.length > 0 &&
                            h(ChatToolCalls, {calls: msg.toolCalls}),
                          msg.customElement,
                        ],
                      },
                    ),
                  ),
                ],
              }),
            ],
          },
        ),
      ]);
  },
});

const RapidToolCallsView = defineComponent({
  setup() {
    const {schedule, clearScheduled} = storyTimers();
    const [messages, setMessages] = storyState<DemoMessage[]>([
      {
        id: 1,
        role: 'user',
        text: 'Run the full test suite across all packages.',
      },
    ]);
    const [isRunning, setIsRunning] = storyState(false);
    let intervalRef: ReturnType<typeof setInterval> | undefined;
    onUnmounted(() => clearInterval(intervalRef));
    let counterRef = 0;

    const handleStart = () => {
      setIsRunning(true);
      counterRef = 0;

      intervalRef = setInterval(() => {
        counterRef++;
        if (counterRef > 10) {
          clearInterval(intervalRef);
          setIsRunning(false);
          return;
        }

        const msgId = Date.now() + counterRef;
        const toolNames = ['read', 'bash', 'edit', 'ipython', 'show'];
        const targets = [
          'Button.test.tsx',
          'yarn test --filter=Button',
          'Button.tsx +8 -2',
          'analyze_coverage()',
          'coverage-report.html',
        ];
        const idx = (counterRef - 1) % toolNames.length;

        setMessages((prev) => [
          ...prev,
          {
            id: msgId,
            role: 'assistant',
            text: '',
            toolCalls: [
              {
                key: String(msgId),
                name: toolNames[idx] ?? 'read',
                target: targets[idx],
                status: 'running',
                node: 'astryx',
              },
            ],
          },
        ]);

        // Mark complete after 300ms
        schedule(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msgId
                ? {
                    ...m,
                    toolCalls: [
                      {
                        key: String(msgId),
                        name: toolNames[idx] ?? 'read',
                        target: targets[idx],
                        status: 'complete' as const,
                        duration: `${(Math.random() * 3 + 0.1).toFixed(1)}s`,
                        node: 'astryx',
                      },
                    ],
                  }
                : m,
            ),
          );
        }, 300);
      }, 500);
    };

    const handleStop = () => {
      clearInterval(intervalRef);
      setIsRunning(false);
    };

    const handleReset = () => {
      clearInterval(intervalRef);
      clearScheduled();
      setIsRunning(false);
      counterRef = 0;
      setMessages([
        {
          id: 1,
          role: 'user',
          text: 'Run the full test suite across all packages.',
        },
      ]);
    };

    return () =>
      h('div', {style: styles.wrapper}, [
        h('div', {style: styles.controls}, [
          h(Button, {
            label: isRunning.value ? 'Running...' : 'Start Rapid Tool Calls',
            variant: 'primary',
            size: 'sm',
            onClick: handleStart,
            isDisabled: isRunning.value,
          }),
          h(Button, {
            label: 'Stop',
            variant: 'destructive',
            size: 'sm',
            onClick: handleStop,
            isDisabled: !isRunning.value,
          }),
          h(Button, {
            label: 'Reset',
            variant: 'ghost',
            size: 'sm',
            onClick: handleReset,
          }),
          h('div', {style: styles.statusPill}, [
            h(Badge, {
              variant: isRunning.value ? 'yellow' : 'neutral',
              label: isRunning.value
                ? `Tool call ${counterRef}/10`
                : `${messages.value.length - 1} messages`,
            }),
          ]),
        ]),
        h(
          ChatLayout,
          {
            composer: h(ChatComposer, {
              onSubmit: () => {},
              placeholder: 'Watch scroll behavior...',
            }),
          },
          {
            default: () => [
              h(ChatMessageList, null, {
                default: () => [
                  messages.value.map((msg) =>
                    h(
                      ChatMessage,
                      {key: msg.id, sender: msg.role},
                      {
                        default: () => [
                          msg.text &&
                            h(MarkdownStory, {
                              density: 'compact',
                              children: msg.text,
                            }),
                          msg.toolCalls &&
                            msg.toolCalls.length > 0 &&
                            h(ChatToolCalls, {calls: msg.toolCalls}),
                        ],
                      },
                    ),
                  ),
                ],
              }),
            ],
          },
        ),
      ]);
  },
});

const MixedStreamAndToolsView = defineComponent({
  setup() {
    const {schedule, clearScheduled} = storyTimers();
    const [messages, setMessages] = storyState<DemoMessage[]>([
      {id: 1, role: 'user', text: 'Fix the focus ring and run the tests.'},
    ]);
    const [phase, setPhase] = storyState<
      'idle' | 'streaming' | 'tools' | 'done'
    >('idle');
    let streamRef: ReturnType<typeof setInterval> | undefined;
    onUnmounted(() => clearInterval(streamRef));

    const handleRun = () => {
      setPhase('streaming');
      const msgId = Date.now();
      const introText =
        "Let me look at the Button component's focus styles and fix the ring.\n\nI can see the issue — the focus ring uses a hardcoded color instead of the theme token. Let me fix that and run the tests.";

      setMessages((prev) => [
        ...prev,
        {id: msgId, role: 'assistant', text: '', isStreaming: true},
      ]);

      let i = 0;
      streamRef = setInterval(() => {
        i += 3 + Math.floor(Math.random() * 4);
        if (i >= introText.length) {
          clearInterval(streamRef);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === msgId ? {...m, text: introText, isStreaming: false} : m,
            ),
          );

          // Transition to tool calls
          setPhase('tools');
          schedule(() => {
            const toolMsgId = Date.now();
            setMessages((prev) => [
              ...prev,
              {
                id: toolMsgId,
                role: 'assistant',
                text: '',
                toolCalls: [
                  {
                    key: '1',
                    name: 'edit',
                    target: 'Button.tsx',
                    status: 'running',
                    node: 'astryx',
                  },
                ],
              },
            ]);

            schedule(() => {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === toolMsgId
                    ? {
                        ...m,
                        toolCalls: [
                          {
                            key: '1',
                            name: 'edit',
                            target: 'Button.tsx',
                            status: 'complete',
                            duration: '92ms',
                            node: 'astryx',
                            additions: 4,
                            deletions: 2,
                            resultDetail: h(CodeBlock, {
                              code: `- outline: 2px solid blue;\n+ outline: 2px solid var(--color-ring-focus);\n+ outline-offset: 2px;`,
                              language: 'diff',
                            }),
                          },
                        ],
                      }
                    : m,
                ),
              );

              // Second tool call
              schedule(() => {
                const testMsgId = Date.now();
                setMessages((prev) => [
                  ...prev,
                  {
                    id: testMsgId,
                    role: 'assistant',
                    text: '',
                    toolCalls: [
                      {
                        key: '2',
                        name: 'bash',
                        target: 'yarn test --filter Button',
                        status: 'running',
                        node: 'astryx',
                      },
                    ],
                  },
                ]);

                schedule(() => {
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === testMsgId
                        ? {
                            ...m,
                            toolCalls: [
                              {
                                key: '2',
                                name: 'bash',
                                target: 'yarn test --filter Button',
                                status: 'complete',
                                duration: '3.8s',
                                node: 'astryx',
                                resultDetail: h(CodeBlock, {
                                  code: `✓ 24 tests passed\n\nTest Suites: 3 passed, 3 total\nTests:       24 passed, 24 total`,
                                  language: 'bash',
                                }),
                              },
                            ],
                          }
                        : m,
                    ),
                  );

                  // Final streaming summary
                  schedule(() => {
                    const summaryId = Date.now();
                    const summaryText =
                      'Done! The focus ring now uses the theme token `var(--color-ring-focus)` with a 2px offset. All 24 tests pass.\n\nThe fix ensures the ring adapts to different themes automatically — no more hardcoded blue.';
                    setMessages((prev) => [
                      ...prev,
                      {
                        id: summaryId,
                        role: 'assistant',
                        text: '',
                        isStreaming: true,
                      },
                    ]);

                    let j = 0;
                    streamRef = setInterval(() => {
                      j += 3 + Math.floor(Math.random() * 4);
                      if (j >= summaryText.length) {
                        clearInterval(streamRef);
                        setMessages((prev) =>
                          prev.map((m) =>
                            m.id === summaryId
                              ? {...m, text: summaryText, isStreaming: false}
                              : m,
                          ),
                        );
                        setPhase('done');
                        return;
                      }
                      setMessages((prev) =>
                        prev.map((m) =>
                          m.id === summaryId
                            ? {...m, text: summaryText.slice(0, j)}
                            : m,
                        ),
                      );
                    }, 25);
                  }, 600);
                }, 2000);
              }, 800);
            }, 1500);
          }, 500);

          return;
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId ? {...m, text: introText.slice(0, i)} : m,
          ),
        );
      }, 25);
    };

    const handleReset = () => {
      clearInterval(streamRef);
      clearScheduled();
      setPhase('idle');
      setMessages([
        {id: 1, role: 'user', text: 'Fix the focus ring and run the tests.'},
      ]);
    };

    return () =>
      h('div', {style: styles.wrapper}, [
        h('div', {style: styles.controls}, [
          h(Button, {
            label: 'Run Full Sequence',
            variant: 'primary',
            size: 'sm',
            onClick: handleRun,
            isDisabled: phase.value !== 'idle' && phase.value !== 'done',
          }),
          h(Button, {
            label: 'Reset',
            variant: 'ghost',
            size: 'sm',
            onClick: handleReset,
          }),
          h('div', {style: styles.statusPill}, [
            h(Badge, {
              variant:
                phase.value === 'streaming'
                  ? 'green'
                  : phase.value === 'tools'
                    ? 'yellow'
                    : 'neutral',
              label:
                phase.value === 'idle'
                  ? 'Ready'
                  : phase.value === 'streaming'
                    ? 'Streaming text...'
                    : phase.value === 'tools'
                      ? 'Adding tool calls...'
                      : 'Complete',
            }),
          ]),
        ]),
        h(
          ChatLayout,
          {
            composer: h(ChatComposer, {
              onSubmit: () => {},
              placeholder:
                'Watch the transition from streaming → tool calls...',
            }),
          },
          {
            default: () => [
              h(ChatMessageList, null, {
                default: () => [
                  messages.value.map((msg) =>
                    h(
                      ChatMessage,
                      {key: msg.id, sender: msg.role},
                      {
                        default: () => [
                          msg.text &&
                            h(MarkdownStory, {
                              density: 'compact',
                              children: msg.text,
                            }),
                          msg.toolCalls &&
                            msg.toolCalls.length > 0 &&
                            h(ChatToolCalls, {calls: msg.toolCalls}),
                        ],
                      },
                    ),
                  ),
                ],
              }),
            ],
          },
        ),
      ]);
  },
});

const stories: readonly Fixture[] = [
  {
    name: 'ScrollBehaviorComparison',
    title: 'Scroll Behavior Comparison',
    layout: 'fullscreen',
    view: ScrollBehaviorComparisonView,
  },
  {
    name: 'RapidToolCalls',
    title: 'Rapid Tool Calls',
    layout: 'fullscreen',
    view: RapidToolCallsView,
  },
  {
    name: 'MixedStreamAndTools',
    title: 'Mixed Stream + Tools',
    layout: 'fullscreen',
    view: MixedStreamAndToolsView,
  },
];
export default stories;
