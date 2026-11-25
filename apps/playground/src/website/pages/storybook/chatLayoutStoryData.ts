// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {CodeBlock} from '@syntrofic/core/CodeBlock';
import type {ChatComposerToken, ChatToolCallItem} from '@syntrofic/core/Chat';

export const CONTACTS = [
  {id: 'cindy', label: 'Cindy Zhang'},
  {id: 'alex', label: 'Alex Rivera'},
  {id: 'sam', label: 'Sam Chen'},
  {id: 'navi', label: 'Navi'},
];
export const COMMANDS = [
  {id: 'summarize', label: 'summarize'},
  {id: 'search', label: 'search'},
  {id: 'explain', label: 'explain'},
];

export type Message =
  | {
      id: number;
      role: 'user';
      text: string;
      files?: string[];
      tokens?: ChatComposerToken[];
      isSending?: boolean;
      sentAt?: Date;
    }
  | {
      id: number;
      role: 'assistant';
      text: string;
      introText?: string;
      toolCalls?: ChatToolCallItem[];
      isStreaming?: boolean;
    }
  | {id: number; role: 'system'; text: string};

export function seedMessages(): Message[] {
  return [
  {id: 1, role: 'system', text: 'Today'},
  {
    id: 2,
    role: 'user',
    text: 'Can you review the Button component and fix the focus ring?',
    sentAt: new Date('2026-03-15T14:30:00'),
  },
  {
    id: 3,
    role: 'assistant',
    introText: "I'll read the Button component and check the focus styles.",
    text: "I'll read the Button component and check the focus styles.\n\nAdded a `:focus-visible` style with a 2px solid outline and 2px offset. All 24 Button tests pass.\n\n```css\n:focus-visible {\n  outline: 2px solid var(--color-ring-focus);\n  outline-offset: 2px;\n}\n```\n\nHere's the test breakdown:\n\n| Suite | Tests | Duration | Status |\n|-------|-------|----------|--------|\n| Button.test.tsx | 18 | 1.2s | ✓ Pass |\n| Button.a11y.test.tsx | 4 | 0.8s | ✓ Pass |\n| Button.snapshot.test.tsx | 2 | 0.3s | ✓ Pass |\n\nThe focus ring meets **WCAG 2.4.7** requirements and uses the theme's focus color token.",
    toolCalls: [
      {
        key: '1',
        name: 'read',
        target: 'Button.tsx',
        status: 'complete',
        duration: '45ms',
        node: 'astryx',
      },
      {
        key: '2',
        name: 'edit',
        target: 'Button.tsx',
        status: 'complete',
        duration: '120ms',
        node: 'astryx',
        additions: 8,
        deletions: 2,
        resultDetail: h(CodeBlock, {code: `:focus-visible {\n  outline: 2px solid var(--color-ring-focus);\n  outline-offset: 2px;\n}`, language: 'css'}),
      },
      {
        key: '3',
        name: 'bash',
        target: 'yarn test',
        status: 'complete',
        duration: '6.1s',
        node: 'astryx',
        resultDetail: h(CodeBlock, {code: `$ yarn test\n✓ 24 tests passed (3 suites)`, language: 'bash'}),
      },
    ],
  },
  {
    id: 4,
    role: 'user',
    text: 'Nice, can you also check the Card component?',
    sentAt: new Date('2026-03-15T14:35:00'),
  },
  ];
}

export const AFFORDANCE_TURNS = [
  'What does the scroll-to-bottom button do?',
  'It appears once you scroll away from the newest message.',
  'And when I am already at the bottom?',
  'Then it is hidden, and it must not take keyboard focus.',
  'Why does that matter?',
  'Focus landing on something invisible has no visible focus indicator.',
  'So the hidden state has to leave the tab order.',
  'Exactly — opacity alone does not do that.',
  'What removes it?',
  'visibility: hidden, carried on the same transition so the fade still plays.',
  'Does the visible button stay reachable?',
  'Yes. Hiding it from the keyboard only applies while it paints nothing.',
];
