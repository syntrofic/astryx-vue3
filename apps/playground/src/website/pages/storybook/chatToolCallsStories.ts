// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onBeforeUnmount, shallowRef, ref, type VNodeChild} from 'vue';
import {ChatMessage, ChatToolCalls, type ChatToolCallItem} from '@syntrofic/core/Chat';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import type {Fixture} from './storyCatalog';
import {focusedGroupedDetail, narrowToolCalls} from './chatToolCallsStoryPlay';

function toolStory(name: string, setup: () => () => VNodeChild) {
  return defineComponent({
    name: `ChatToolCallsStory${name}`,
    setup() {
      const render = setup();
      return () => h('div', {style: {width: '500px', padding: '40px'}}, [render()]);
    },
  });
}
const renderSingleCall = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'git status',
        status: 'complete',
        duration: '1.2s',
      },
    ],
  });

const renderMultipleCalls = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'git diff --stat',
        status: 'complete',
        duration: '340ms',
      },
      {
        name: 'read',
        target: 'src/Button.tsx',
        status: 'complete',
        duration: '45ms',
      },
      {
        name: 'edit',
        target: 'src/Button.tsx',
        status: 'complete',
        duration: '120ms',
        additions: 12,
        deletions: 3,
      },
    ],
  });

const renderCustomLabel = () =>
  h(ChatToolCalls, {
    label: 'Repository updates',
    defaultIsExpanded: true,
    calls: [
      {name: 'read', target: 'package.json', status: 'complete'},
      {name: 'edit', target: 'package.json', status: 'complete'},
    ],
  });

const renderFocusedGroupedDetail = () =>
  h(ChatToolCalls, {
    defaultIsExpanded: true,
    calls: [
      {
        name: 'read',
        target: 'package.json',
        status: 'complete',
        resultDetail: h(CodeBlock, {code: '{"name":"astryx"}', language: 'json'}),
      },
      {name: 'edit', target: 'package.json', status: 'complete'},
    ],
  });

const renderNarrow = () => {
  const calls: ChatToolCallItem[] = [
    {
      name: 'long_running_tool_name',
      target: 'packages/core/src/Chat/ChatToolCalls.tsx',
      status: 'running',
      node: 'workspace',
    },
  ];
  return h(
    'div',
    {
      'data-chat-tool-calls-narrow': true,
      style: {boxSizing: 'border-box', width: '320px', padding: '16px'},
    },
    [
      h(ChatToolCalls, {calls: calls}),
      h(ChatMessage, {sender: 'assistant'}, {default: () => [h(ChatToolCalls, {calls: calls})]}),
    ],
  );
};

const renderWithNodes = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'yarn test',
        status: 'complete',
        duration: '4.2s',
        node: 'cli:remote-server',
      },
      {
        name: 'bash',
        target: 'yarn build',
        status: 'complete',
        duration: '12s',
        node: 'cli:remote-server',
      },
      {
        name: 'read',
        target: 'README.md',
        status: 'complete',
        duration: '30ms',
        node: 'workspace',
      },
      {
        name: 'web_search',
        target: 'CSS anchor positioning',
        status: 'complete',
        duration: '1.8s',
      },
    ],
  });

const renderWithStats = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'edit',
        target: 'Button.tsx',
        status: 'complete',
        duration: '85ms',
        node: 'cli:remote-server',
        additions: 24,
        deletions: 8,
      },
      {
        name: 'edit',
        target: 'Button.test.tsx',
        status: 'complete',
        duration: '60ms',
        node: 'cli:remote-server',
        additions: 45,
      },
      {
        name: 'bash',
        target: 'grep -r "radius"',
        status: 'complete',
        duration: '200ms',
        node: 'cli:remote-server',
        stats: '6 files · 14 matches',
      },
    ],
  });

const renderWithErrors = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'yarn build',
        status: 'complete',
        duration: '8s',
        node: 'cli:remote-server',
      },
      {
        name: 'read',
        target: 'test-output.log',
        status: 'complete',
        duration: '15ms',
        node: 'cli:remote-server',
      },
      {
        name: 'bash',
        target: 'yarn test',
        status: 'error',
        duration: '2.1s',
        node: 'cli:remote-server',
        errorMessage: 'Process exited with code 1: FAIL src/Button.test.tsx',
      },
    ],
  });

const renderRunning = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'yarn test --watch',
        status: 'running',
        node: 'cli:remote-server',
      },
      {
        name: 'read',
        target: 'vitest.config.ts',
        status: 'complete',
        duration: '20ms',
        node: 'cli:remote-server',
      },
    ],
  });

const setupStreaming = () => {
  const allCalls: ChatToolCallItem[] = [
    {
      key: '1',
      name: 'web_search',
      target: 'CSS anchor positioning support',
      status: 'complete',
      duration: '1.8s',
    },
    {
      key: '2',
      name: 'read',
      target: 'packages/core/src/Layer/useLayer.tsx',
      status: 'complete',
      duration: '45ms',
      node: 'cli:remote-server',
    },
    {
      key: '3',
      name: 'bash',
      target: 'npx tsc --noEmit',
      status: 'complete',
      duration: '4.2s',
      node: 'cli:remote-server',
    },
    {
      key: '4',
      name: 'edit',
      target: 'ChatComposer.tsx',
      status: 'complete',
      duration: '120ms',
      node: 'cli:remote-server',
      additions: 8,
      deletions: 2,
    },
    {
      key: '5',
      name: 'bash',
      target: 'yarn test',
      status: 'complete',
      duration: '6.1s',
      node: 'cli:remote-server',
    },
  ];

  const calls = shallowRef<ChatToolCallItem[]>([]);
  const isRunning = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  onBeforeUnmount(() => clearTimeout(timer));
  function start() {
    calls.value = [];
    isRunning.value = true;
    function add(index: number) {
      const call = allCalls[index];
      if (!call) {
        isRunning.value = false;
        return;
      }
      calls.value = [...calls.value, {...call, status: 'running', duration: undefined}];
      timer = setTimeout(
        () => {
          calls.value = calls.value.map((item, i) => (i === index ? call : item));
          timer = setTimeout(() => add(index + 1), 200);
        },
        800 + Math.random() * 1200,
      );
    }
    add(0);
  }
  return () => {
    const running = isRunning.value;
    const live = calls.value;
    return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, [
      h(
        'button',
        {
          onClick: start,
          disabled: running,
          style: {
            padding: '8px 16px',
            borderRadius: '8px',
            border: '1px solid #ccc',
            cursor: running ? 'not-allowed' : 'pointer',
            opacity: running ? 0.5 : 1,
          },
        },
        [running ? 'Running...' : 'Start streaming'],
      ),
      live.length > 0 && h(ChatToolCalls, {calls: live}),
    ]);
  };
};

const renderManyCalls = () =>
  h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'git fetch origin',
        status: 'complete',
        duration: '1.2s',
      },
      {
        name: 'bash',
        target: 'git log --oneline -5',
        status: 'complete',
        duration: '80ms',
      },
      {
        name: 'read',
        target: 'CHANGELOG.md',
        status: 'complete',
        duration: '30ms',
      },
      {
        name: 'read',
        target: 'package.json',
        status: 'complete',
        duration: '15ms',
      },
      {
        name: 'edit',
        target: 'package.json',
        status: 'complete',
        duration: '50ms',
        additions: 1,
        deletions: 1,
      },
      {
        name: 'bash',
        target: 'yarn install',
        status: 'complete',
        duration: '8.5s',
      },
      {
        name: 'bash',
        target: 'yarn build',
        status: 'complete',
        duration: '12s',
      },
      {
        name: 'bash',
        target: 'yarn test',
        status: 'complete',
        duration: '6.2s',
      },
    ],
  });

const renderInteractive = () => {
  const editDiff = `--- a/packages/core/src/Button/Button.tsx
+++ b/packages/core/src/Button/Button.tsx
@@ -55,7 +55,7 @@ const styles = stylex.create({
     gap: spacingVars['--spacing-2'],
     paddingBlock: spacingVars['--spacing-2'],
     paddingInline: spacingVars['--spacing-3'],
-    '--button-radius': radiusVars['--radius-element'],
-    borderRadius: 'var(--button-radius)',
+    borderRadius: 'var(--button-radius, var(--radius-element))',
     fontFamily: 'inherit',
     fontSize: typeScaleVars['--text-label-size'],
     lineHeight: typeScaleVars['--text-label-leading'],
@@ -93,6 +93,10 @@ const styles = stylex.create({
     '--button-icon-only-aspect': '1 / 1',
     aspectRatio: 'var(--button-icon-only-aspect)',
   },
+  // Focus ring offset for accessibility
+  focusVisible: {
+    outline: '2px solid var(--color-ring-focus)',
+    outlineOffset: '2px',
+  },
 });`;

  const testOutput = `$ yarn test
 PASS  packages/core/src/Button/Button.test.tsx
 PASS  packages/core/src/Chat/ChatToolCalls.test.tsx
 PASS  packages/core/src/Chat/ChatComposerInput.test.tsx

Test Suites: 7 passed, 7 total
Tests:       67 passed, 67 total
Time:        6.1s`;

  return h(ChatToolCalls, {
    calls: [
      {
        name: 'edit',
        target: 'Button.tsx',
        status: 'complete',
        duration: '85ms',
        node: 'cli:remote-server',
        additions: 12,
        deletions: 3,
        resultDetail: h(CodeBlock, {code: editDiff, language: 'typescript', maxHeight: '50vh'}),
      },
      {
        name: 'bash',
        target: 'yarn test',
        status: 'complete',
        duration: '6.1s',
        node: 'cli:remote-server',
        resultDetail: h(CodeBlock, {code: testOutput, language: 'bash', maxHeight: '50vh'}),
      },
      {
        name: 'web_search',
        target: 'CSS anchor positioning',
        status: 'complete',
        duration: '1.8s',
      },
    ],
  });
};

const renderErrorWithDetail = () => {
  const errorOutput = `$ yarn test
 PASS  packages/core/src/Chat/ChatReasoning.test.tsx (7 tests)
 FAIL  packages/core/src/Chat/ChatToolCalls.test.tsx

  ● ChatToolCalls > renders group header for multiple calls

    ReferenceError: hasError is not defined

Test Suites: 1 failed, 6 passed, 7 total
Tests:       4 failed, 63 passed, 67 total
Time:        6.84s`;

  return h(ChatToolCalls, {
    calls: [
      {
        name: 'bash',
        target: 'yarn build',
        status: 'complete',
        duration: '8s',
        node: 'cli:remote-server',
      },
      {
        name: 'read',
        target: 'ChatToolCalls.tsx',
        status: 'complete',
        duration: '15ms',
        node: 'cli:remote-server',
      },
      {
        name: 'bash',
        target: 'yarn test',
        status: 'error',
        duration: '6.8s',
        node: 'cli:remote-server',
        errorMessage: '4 tests failed',
        resultDetail: h(CodeBlock, {code: errorOutput, language: 'bash', maxHeight: '50vh'}),
      },
    ],
  });
};

const renderAllStatuses = () =>
  h(ChatToolCalls, {
    calls: [
      {key: 'pending', name: 'bash', target: 'yarn build', status: 'pending'},
      {key: 'running', name: 'bash', target: 'yarn test', status: 'running'},
      {
        key: 'complete',
        name: 'edit',
        target: 'Button.tsx',
        status: 'complete',
        duration: '120ms',
        additions: 8,
        deletions: 2,
      },
      {
        key: 'error',
        name: 'bash',
        target: 'yarn lint',
        status: 'error',
        duration: '0.8s',
        errorMessage: '3 lint errors found',
      },
    ],
  });

const stories: readonly Fixture[] = [
  {name: 'SingleCall', layout: 'centered', view: toolStory('SingleCall', () => renderSingleCall)},
  {
    name: 'MultipleCalls',
    layout: 'centered',
    view: toolStory('MultipleCalls', () => renderMultipleCalls),
  },
  {
    name: 'CustomLabel',
    layout: 'centered',
    view: toolStory('CustomLabel', () => renderCustomLabel),
  },
  {
    name: 'FocusedGroupedDetail',
    layout: 'centered',
    play: focusedGroupedDetail,
    view: toolStory('FocusedGroupedDetail', () => renderFocusedGroupedDetail),
  },
  {
    name: 'Narrow',
    layout: 'centered',
    play: narrowToolCalls,
    view: toolStory('Narrow', () => renderNarrow),
  },
  {name: 'WithNodes', layout: 'centered', view: toolStory('WithNodes', () => renderWithNodes)},
  {name: 'WithStats', layout: 'centered', view: toolStory('WithStats', () => renderWithStats)},
  {name: 'WithErrors', layout: 'centered', view: toolStory('WithErrors', () => renderWithErrors)},
  {name: 'Running', layout: 'centered', view: toolStory('Running', () => renderRunning)},
  {name: 'Streaming', layout: 'centered', view: toolStory('Streaming', setupStreaming)},
  {name: 'ManyCalls', layout: 'centered', view: toolStory('ManyCalls', () => renderManyCalls)},
  {
    name: 'Interactive',
    layout: 'centered',
    view: toolStory('Interactive', () => renderInteractive),
  },
  {
    name: 'ErrorWithDetail',
    layout: 'centered',
    view: toolStory('ErrorWithDetail', () => renderErrorWithDetail),
  },
  {
    name: 'AllStatuses',
    layout: 'centered',
    view: toolStory('AllStatuses', () => renderAllStatuses),
  },
];
export default stories;
