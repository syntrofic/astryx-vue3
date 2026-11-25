// Copyright (c) Meta Platforms, Inc. and affiliates.
// 精简移植官方 src/Markdown/plugins/protocol.test.tsx 的 parser-only 行为断言；
// React 渲染/SSR 用例由 Markdown 组件测试覆盖。

/**
 * @file Markdown.pluginProtocol.test.ts
 * @input Syntax, immutable transform, parser, visitor, and incremental plugin APIs
 * @output Runtime regression coverage for ordering, opacity, fallback, identity, and traversal
 * @position Focused acceptance tests for the Vue port of the core Markdown plugin protocol
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {
  createIncrementalState,
  parseInline,
  parseMarkdown,
  parseMarkdownIncremental,
} from './Markdown.parserEntry';
import {visitMarkdownNodes} from './Markdown.ast';
import {
  createMarkdownPlugin,
  getMarkdownPluginCapabilities,
  isMarkdownExtensionNode,
  type MarkdownExtensionNode,
  type MarkdownSyntaxPluginDefinition,
  type MarkdownTransformPluginDefinition,
} from './Markdown.plugins';
import {MarkdownPluginNodeRenderer} from './MarkdownPluginNodeRenderer';

type MentionNode = MarkdownExtensionNode<
  'mentions',
  'mention',
  {readonly label: string},
  'inline'
>;

type InvalidSyntaxNode = MarkdownExtensionNode<
  'invalid-syntax',
  'mention',
  {readonly label: string},
  'inline'
>;

type BadgeNode = MarkdownExtensionNode<
  'badges',
  'badge',
  {readonly label: string},
  'inline'
>;

type CalloutNode = MarkdownExtensionNode<
  'callouts',
  'callout',
  {readonly body: string},
  'block'
>;

const mentionDefinition = {
  name: 'mentions',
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
              plugin: 'mentions',
              name: 'mention',
              display: 'inline',
              data: {label: source.slice(offset + 2, close)},
            },
          } as const;
        },
      },
    ],
  },
  renderers: {
    mention: {
      render: ({node}) =>
        h('span', {'data-testid': 'mention'}, `@${node.data.label}`),
      toText: node => `@${node.data.label}`,
    },
  },
} satisfies MarkdownSyntaxPluginDefinition<'mentions', MentionNode>;

const mentionPlugin = createMarkdownPlugin<'mentions', MentionNode>(
  mentionDefinition,
);

const calloutPlugin = createMarkdownPlugin<'callouts', CalloutNode>({
  name: 'callouts',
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
              plugin: 'callouts',
              name: 'callout',
              display: 'block',
              data: {body: source.slice(offset + 7, close).trim()},
            },
          } as const;
        },
      },
    ],
  },
  renderers: {
    callout: {
      render: () => null,
      toText: node => node.data.body,
    },
  },
} satisfies MarkdownSyntaxPluginDefinition<'callouts', CalloutNode>);

const badgePlugin = createMarkdownPlugin<'badges', BadgeNode>({
  name: 'badges',
  apiVersion: 1,
  transform(root) {
    return {
      ...root,
      children: root.children.map(block =>
        block.type === 'paragraph'
          ? {
              ...block,
              children: [
                ...block.children,
                {
                  type: 'extension' as const,
                  plugin: 'badges' as const,
                  name: 'badge' as const,
                  display: 'inline' as const,
                  data: {label: 'New'},
                },
              ],
            }
          : block,
      ),
    };
  },
  renderers: {
    badge: {
      render: () => null,
      toText: node => node.data.label,
    },
  },
} satisfies MarkdownTransformPluginDefinition<'badges', BadgeNode>);

function replaceText(value: string, replacement: string) {
  return createMarkdownPlugin({
    name: `replace-${value}-${replacement}`,
    apiVersion: 1,
    transform(root) {
      return {
        ...root,
        children: root.children.map(block =>
          block.type === 'paragraph' || block.type === 'heading'
            ? {
                ...block,
                children: block.children.map(node =>
                  node.type === 'text'
                    ? {
                        ...node,
                        value: node.value.replaceAll(value, replacement),
                      }
                    : node,
                ),
              }
            : block,
        ),
      };
    },
  });
}

describe('Markdown plugin entries', () => {
  it('reports capabilities without exposing the frozen definition', () => {
    const transformOnly = createMarkdownPlugin({
      name: 'capability-transform',
      apiVersion: 1,
      transform: root => root,
    });

    expect(getMarkdownPluginCapabilities(mentionPlugin)).toEqual({
      syntax: true,
      transform: false,
    });
    expect(getMarkdownPluginCapabilities(transformOnly)).toEqual({
      syntax: false,
      transform: true,
    });
    expect(Object.isFrozen(mentionPlugin)).toBe(true);
    expect(Reflect.ownKeys(mentionPlugin)).toHaveLength(3);
    expect(mentionPlugin).toMatchObject({name: 'mentions', apiVersion: 1});
    expect(mentionPlugin).not.toHaveProperty('syntax');
    expect(mentionPlugin).not.toHaveProperty('transform');
    expect(mentionPlugin).not.toHaveProperty('renderers');
  });

  it('refuses an entry that did not come from createMarkdownPlugin', () => {
    expect(() =>
      getMarkdownPluginCapabilities({
        name: 'forged',
        apiVersion: 1,
      } as unknown as typeof mentionPlugin),
    ).toThrow('entries must come from a compatible createMarkdownPlugin()');
  });
});

describe('Markdown plugin protocol runtime behavior', () => {
  it('parses typed inline extensions and keeps protected contexts opaque', () => {
    const nodes = parseInline('**@{Ada}** [@{Grace}](/people) `@{Linus}`', {
      plugins: [mentionPlugin] as const,
    });

    expect(nodes[0]).toMatchObject({
      type: 'bold',
      children: [{type: 'extension', data: {label: 'Ada'}}],
    });
    expect(nodes[2]).toMatchObject({
      type: 'link',
      children: [{type: 'text', content: '@{Grace}'}],
    });
    expect(nodes[4]).toEqual({type: 'code', content: '@{Linus}'});
  });

  it('renders an inline extension through the public single-node renderer', async () => {
    const [node] = parseInline('@{Ada}', {plugins: [mentionPlugin]});
    if (node?.type !== 'extension') {
      throw new Error('expected a mention extension node');
    }
    const app = createSSRApp({
      render: () =>
        h(MarkdownPluginNodeRenderer, {
          plugins: [mentionPlugin],
          node,
        }),
    });

    const html = await renderToString(app);
    expect(html).toContain('data-testid="mention"');
    expect(html).toContain('@Ada');

    const fallbackApp = createSSRApp({
      render: () =>
        h(MarkdownPluginNodeRenderer, {
          plugins: [],
          node,
        }),
    });
    const fallbackHtml = await renderToString(fallbackApp);
    expect(fallbackHtml).toContain('@{Ada}');
    expect(fallbackHtml).not.toContain('data-testid="mention"');
  });

  it('rejects duplicate entries and contains invalid tokenizer output', () => {
    expect(() =>
      parseMarkdown('plain', {plugins: [mentionPlugin, mentionPlugin]}),
    ).toThrow(/duplicate name/);

    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const invalid = createMarkdownPlugin<'invalid-syntax', InvalidSyntaxNode>({
        ...mentionDefinition,
        name: 'invalid-syntax',
        syntax: {
          inline: [
            {
              startsWith: ['@{'],
              maxSpan: 80,
              tokenize: (async () => ({status: 'no-match'})) as never,
            },
          ],
        },
        renderers: mentionDefinition.renderers,
      } as never);
      expect(parseMarkdown('Hello @{Ada}', {plugins: [invalid]})).toEqual([
        {
          type: 'paragraph',
          children: [{type: 'text', content: 'Hello @{Ada}'}],
        },
      ]);
    } finally {
      warning.mockRestore();
    }
  });

  it('runs immutable transforms in plugin order and admits owned synthetic nodes', () => {
    const first = replaceText('original', 'first');
    const second = replaceText('first', 'second');
    expect(parseMarkdown('original', {plugins: [first, second]})).toMatchObject([
      {type: 'paragraph', children: [{type: 'text', content: 'second'}]},
    ]);
    expect(parseMarkdown('original', {plugins: [second, first]})).toMatchObject([
      {type: 'paragraph', children: [{type: 'text', content: 'first'}]},
    ]);

    expect(parseMarkdown('Status: ', {plugins: [badgePlugin]})).toMatchObject([
      {
        type: 'paragraph',
        children: [
          {type: 'text', content: 'Status: '},
          {
            type: 'extension',
            plugin: 'badges',
            name: 'badge',
            data: {label: 'New'},
          },
        ],
      },
    ]);
  });

  it('does not enable block syntax inside blockquotes or list items', () => {
    const source = '> :::note\n> quoted\n> :::\n\n- :::note\n  listed\n  :::';
    const blocks = parseMarkdown(source, {plugins: [calloutPlugin]});
    expect(JSON.stringify(blocks)).not.toContain('"type":"extension"');
  });

  it('visits nodes by kind and narrows extension nodes with the public guard', () => {
    const depths: number[] = [];
    const labels: string[] = [];
    const visitor = createMarkdownPlugin({
      name: 'runtime-typed-visitor',
      apiVersion: 1,
      transform(root) {
        visitMarkdownNodes(root, 'heading', heading => {
          depths.push(heading.depth);
        });
        visitMarkdownNodes(root, 'extension', extension => {
          if (
            isMarkdownExtensionNode<MentionNode>(
              extension,
              'mentions',
              'mention',
            )
          ) {
            labels.push(extension.data.label);
          }
        });
        return root;
      },
    });

    expect(
      parseMarkdown('# Heading\n\n@{Ada}', {plugins: [mentionPlugin, visitor]}),
    ).toHaveLength(2);
    expect(depths).toEqual([1]);
    expect(labels).toEqual(['Ada']);
  });

  it('keeps syntax identity independent from live transforms', () => {
    let tokenizations = 0;
    const pluginWithTransform = (replacement: string) =>
      createMarkdownPlugin<'mentions', MentionNode>({
        ...mentionDefinition,
        transform(root) {
          return {
            ...root,
            children: root.children.map(block =>
              block.type === 'paragraph'
                ? {
                    ...block,
                    children: block.children.map(node =>
                      node.type === 'text'
                        ? {
                            ...node,
                            value: node.value.replace('Tail', replacement),
                          }
                        : node,
                    ),
                  }
                : block,
            ),
          };
        },
        syntax: {
          inline: [
            {
              ...mentionDefinition.syntax.inline[0]!,
              tokenize(input) {
                tokenizations++;
                return mentionDefinition.syntax.inline[0]!.tokenize(input);
              },
            },
          ],
        },
      });
    const state = createIncrementalState();
    parseMarkdownIncremental('@{Ada}\n\nTail', state, {
      plugins: [pluginWithTransform('First')],
    });
    const before = tokenizations;
    const updated = parseMarkdownIncremental('@{Ada}\n\nTail', state, {
      plugins: [pluginWithTransform('Second')],
    });

    expect(tokenizations).toBeGreaterThan(0);
    expect(tokenizations).toBe(before);
    expect(updated.at(-1)).toMatchObject({
      type: 'paragraph',
      children: [{type: 'text', content: 'Second'}],
    });
  });

  it('preserves settled identities when finalizing deferred syntax', () => {
    const state = createIncrementalState();
    const streaming = parseMarkdownIncremental('First\n\n@{', state, {
      plugins: [mentionPlugin],
    });
    const firstBlock = streaming[0];
    const final = parseMarkdownIncremental('First\n\n@{', state, {
      plugins: [mentionPlugin],
      isFinal: true,
    });

    expect(final[0]).toBe(firstBlock);
    expect(final[1]).toMatchObject({
      type: 'paragraph',
      children: [{type: 'text', content: '@{'}],
    });
  });
});
