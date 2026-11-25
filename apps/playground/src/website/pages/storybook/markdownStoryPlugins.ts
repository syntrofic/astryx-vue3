// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Markdown.demoPlugins.tsx
 * @input Bounded mention and callout syntax definitions
 * @output Reusable Storybook-only Markdown demo plugins
 * @position Documentation fixtures for the core Markdown plugin protocol
 */

import {defineAsyncComponent, h, shallowRef} from 'vue';
import {
  createMarkdownFrontmatter,
  createMarkdownPlugin,
  createMarkdownFenceTransform,
  createMarkdownSourceDecoration,
  createMarkdownTextTransform,
  getMarkdownSourceDecorations,
  type MarkdownExtensionNode,
  type MarkdownSyntaxPluginDefinition,
} from '@syntrofic/core/Markdown/plugins';

type MentionNode = MarkdownExtensionNode<
  'demo-mentions',
  'mention',
  {readonly label: string},
  'inline'
>;

type TodoNode = MarkdownExtensionNode<
  'demo-todos',
  'todo',
  {readonly label: string},
  'inline'
>;

type CalloutNode = MarkdownExtensionNode<
  'demo-callouts',
  'callout',
  {readonly body: string},
  'block'
>;

const mentionDefinition = {
  name: 'demo-mentions',
  apiVersion: 1,
  parseKey: 'v1',
  syntax: {
    inline: [
      {
        startsWith: ['@{'],
        maxSpan: 80,
        tokenize({source, offset, end, isFinal}) {
          const close = source.indexOf('}', offset + 2);
          if (close < 0 || close >= end) {
            return isFinal ? {status: 'no-match'} : {status: 'defer'};
          }
          return {
            status: 'match',
            end: close + 1,
            node: {
              type: 'extension',
              plugin: 'demo-mentions',
              name: 'mention',
              display: 'inline',
              data: {label: source.slice(offset + 2, close)},
            },
          };
        },
      },
    ],
  },
  renderers: {
    mention: {
      render: ({node}) => h('mark', '@' + node.data.label),
      toText: node => `@${node.data.label}`,
    },
  },
} satisfies MarkdownSyntaxPluginDefinition<'demo-mentions', MentionNode>;

const calloutDefinition = {
  name: 'demo-callouts',
  apiVersion: 1,
  parseKey: 'v1',
  syntax: {
    block: [
      {
        startsWith: [':::note'],
        maxSpan: 500,
        tokenize({source, offset, end, isFinal}) {
          const close = source.indexOf('\n:::', offset + 7);
          if (close < 0 || close + 4 > end) {
            return isFinal ? {status: 'no-match'} : {status: 'defer'};
          }
          return {
            status: 'match',
            end: close + 4,
            node: {
              type: 'extension',
              plugin: 'demo-callouts',
              name: 'callout',
              display: 'block',
              data: {body: source.slice(offset + 7, close).trim()},
            },
          };
        },
      },
    ],
  },
  renderers: {
    callout: {
      render: ({node}) => h('aside', {role: 'note', 'aria-label': 'Note'}, node.data.body),
      toText: node => node.data.body,
    },
  },
} satisfies MarkdownSyntaxPluginDefinition<'demo-callouts', CalloutNode>;

const todoPlugin = createMarkdownPlugin<'demo-todos', TodoNode>({
  name: 'demo-todos',
  apiVersion: 1,
  transform: createMarkdownTextTransform<TodoNode>({
    pattern: /\bTODO\b/g,
    requiredSubstrings: ['TODO'],
    replace: () => ({
      type: 'extension',
      plugin: 'demo-todos',
      name: 'todo',
      display: 'inline',
      data: {label: 'TODO'},
    }),
  }),
  renderers: {
    todo: {
      render: ({node}) => h('mark', node.data.label),
      toText: node => node.data.label,
    },
  },
});

type DiagramNode = MarkdownExtensionNode<
  'demo-semantic-fences',
  'diagram',
  {readonly code: string; readonly label?: string},
  'block'
>;

const semanticFencePlugin = createMarkdownPlugin<
  'demo-semantic-fences',
  DiagramNode
>({
  name: 'demo-semantic-fences',
  apiVersion: 1,
  transform: createMarkdownFenceTransform({
    languages: ['diagram'],
    createNode: ({code, meta}) => ({
      type: 'extension',
      plugin: 'demo-semantic-fences',
      name: 'diagram',
      display: 'block',
      data: {code, ...(meta == null ? {} : {label: meta})},
    }),
  }),
  renderers: {
    diagram: {
      render: ({node}) => h('figure', {'aria-label': node.data.label ?? 'Workflow diagram'}, [
        h('figcaption', node.data.label ?? 'Workflow diagram'), h('pre', node.data.code),
      ]),
      toText: node => node.data.code,
    },
  },
});

export const markdownSemanticFenceDemoPlugin = semanticFencePlugin;

export const markdownFrontmatterDemo = createMarkdownFrontmatter({
  name: 'demo-document-metadata',
  parse: fields => ({
    title: fields.title ?? 'Untitled',
    status: fields.status ?? 'unknown',
  }),
});

export const markdownDemoPlugins = [
  createMarkdownPlugin<'demo-mentions', MentionNode>(mentionDefinition),
  createMarkdownPlugin<'demo-callouts', CalloutNode>(calloutDefinition),
  todoPlugin,
] as const;

/** Creates a fresh plugin with per-label Vue async components. */
export function createDelayedMarkdownDemoPlugin(delayMs = 3_000) {
  const labels = new Map<string, ReturnType<typeof defineAsyncComponent>>();
  return createMarkdownPlugin<'demo-mentions', MentionNode>({
    ...mentionDefinition,
    renderers: {mention: {
      render: ({node}) => {
        const label = node.data.label;
        let component = labels.get(label);
        if (!component) {
          component = defineAsyncComponent(async () => {
            await new Promise(resolve => setTimeout(resolve, delayMs));
            return () => h('mark', '@' + label);
          });
          labels.set(label, component);
        }
        return h(component);
      },
      toText: node => `@${node.data.label}`,
    }},
  });
}

/** Metadata-only source-range demo; rendering remains unchanged. */
export function createSourceDecorationDemo(source: string, query: string) {
  const start = source.indexOf(query);
  const readout = shallowRef<readonly string[]>([]);
  const plugins = [
    createMarkdownPlugin({
      name: 'demo-search-hits',
      apiVersion: 1,
      transform: createMarkdownSourceDecoration({
        name: 'search-hit',
        ranges:
          start < 0 ? [] : [{start, end: start + query.length, data: {query}}],
      }),
    }),
    createMarkdownPlugin({
      name: 'demo-decoration-readout',
      apiVersion: 1,
      transform(root) {
        const next: string[] = [];
        root.children.forEach((block, index) => {
          for (const decoration of getMarkdownSourceDecorations(block)) {
            next.push(`block ${index} (${block.type}) — ${decoration.name}`);
          }
        });
        queueMicrotask(() => {
          if (next.length !== readout.value.length || next.some((line, index) => line !== readout.value[index])) {
            readout.value = next;
          }
        });
        return root;
      },
    }),
  ];
  return {plugins, readout};
}
