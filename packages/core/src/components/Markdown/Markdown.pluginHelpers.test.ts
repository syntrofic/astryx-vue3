// Copyright (c) Meta Platforms, Inc. and affiliates.
// 精简移植官方 textTransform / semanticFence / sourceDecoration / remark 测试中的
// parser-only 行为断言，覆盖审计器无法展开的 helper 签名对应运行时语义。

/**
 * @file Markdown.pluginHelpers.test.ts
 * @input First-party Markdown transform helpers and constrained Remark plugins
 * @output Runtime regression coverage for protected traversal, fence ownership, source decorations, and Remark round trips
 * @position Parser-level acceptance tests for optional Markdown plugin helpers
 */

import {describe, expect, it} from 'vitest';
import {
  parseMarkdown,
  parseMarkdownAst,
} from './Markdown.parserEntry';
import type {MarkdownAstRoot} from './Markdown.ast';
import {
  createMarkdownFenceTransform,
  createMarkdownPlugin,
  createMarkdownSourceDecoration,
  createMarkdownTextTransform,
  getMarkdownSourceDecorations,
  type MarkdownExtensionNode,
  type MarkdownTransform,
} from './Markdown.plugins';
import {getMarkdownFenceProposal} from './Markdown.pluginSemanticFence';
import {
  createMarkdownRemarkTransform,
  type MarkdownRemarkPlugin,
  type MarkdownRemarkRoot,
} from './Markdown.remark';

type TodoNode = MarkdownExtensionNode<
  'todo-labels',
  'todo',
  {readonly label: string},
  'inline'
>;

function todoPlugin(parents?: string[]) {
  return createMarkdownPlugin<'todo-labels', TodoNode>({
    name: 'todo-labels',
    apiVersion: 1,
    transform: createMarkdownTextTransform<TodoNode>({
      pattern: /TODO/g,
      requiredSubstrings: ['TODO'],
      replace(_match, context) {
        parents?.push(context.parentType);
        return {
          type: 'extension',
          plugin: 'todo-labels',
          name: 'todo',
          display: 'inline',
          data: {label: 'TODO'},
        };
      },
    }),
    renderers: {
      todo: {
        render: () => null,
        toText: node => node.data.label,
      },
    },
  });
}

function extensionCount(value: unknown): number {
  if (Array.isArray(value)) {
    return value.reduce<number>(
      (count, child) => count + extensionCount(child),
      0,
    );
  }
  if (value == null || typeof value !== 'object') {
    return 0;
  }
  const record = value as Record<string, unknown>;
  const own = record.type === 'extension' ? 1 : 0;
  return (
    own +
    Object.values(record).reduce<number>(
      (count, child) => count + extensionCount(child),
      0,
    )
  );
}

describe('createMarkdownTextTransform', () => {
  it('replaces eligible prose and preserves protected contexts', () => {
    const parents: string[] = [];
    const blocks = parseMarkdown(
      [
        'TODO **TODO** [TODO](/tasks) `TODO`',
        '',
        '> TODO',
        '',
        '| Item |',
        '| --- |',
        '| TODO |',
        '',
        '```text',
        'TODO',
        '```',
      ].join('\n'),
      {plugins: [todoPlugin(parents)]},
    );

    expect(extensionCount(blocks)).toBe(4);
    expect(parents).toEqual(['paragraph', 'strong', 'paragraph', 'tableCell']);
    expect(JSON.stringify(blocks)).toContain('"type":"link","href":"/tasks"');
    expect(JSON.stringify(blocks)).toContain('"type":"code","content":"TODO"');
  });

  it('runs helpers in plugin order, supports removal, and validates the pattern', () => {
    const replace = (name: string, pattern: RegExp, value: string) =>
      createMarkdownPlugin({
        name,
        apiVersion: 1,
        transform: createMarkdownTextTransform({
          pattern,
          requiredSubstrings: [pattern.source],
          replace: () => (value === '' ? [] : {type: 'text' as const, value}),
        }),
      });

    expect(
      parseMarkdown('A', {
        plugins: [replace('a-to-b', /A/g, 'B'), replace('b-to-c', /B/g, 'C')],
      }),
    ).toMatchObject([
      {type: 'paragraph', children: [{type: 'text', content: 'C'}]},
    ]);
    expect(
      parseMarkdown('Remove me', {
        plugins: [replace('remove', /Remove /g, '')],
      }),
    ).toMatchObject([
      {type: 'paragraph', children: [{type: 'text', content: 'me'}]},
    ]);
    expect(() =>
      createMarkdownTextTransform({
        pattern: /TODO/,
        replace: () => [],
      }),
    ).toThrow('global flag');
  });
});

type DiagramNode = MarkdownExtensionNode<
  'diagram-fences',
  'diagram',
  {
    readonly code: string;
    readonly language: 'diagram';
    readonly meta?: string;
  },
  'block'
>;

function diagramPlugin(decline = false) {
  return createMarkdownPlugin<'diagram-fences', DiagramNode>({
    name: 'diagram-fences',
    apiVersion: 1,
    transform: createMarkdownFenceTransform({
      languages: ['diagram'],
      createNode: context =>
        decline
          ? null
          : {
              type: 'extension',
              plugin: 'diagram-fences',
              name: 'diagram',
              display: 'block',
              data: {
                code: context.code,
                language: context.language,
                ...(context.meta == null ? {} : {meta: context.meta}),
              },
            },
    }),
    renderers: {
      diagram: {
        render: () => null,
        toText: node => node.data.code,
      },
    },
  });
}

describe('createMarkdownFenceTransform', () => {
  it('annotates a claimed canonical fence with frozen typed proposal data', () => {
    const source = '```diagram title="Flow"\nstart --> finish\n```';
    const ast = parseMarkdownAst(source, {plugins: [diagramPlugin()]});
    const code = ast.children[0];

    expect(code).toMatchObject({
      type: 'code',
      lang: 'diagram',
      meta: 'title="Flow"',
      value: 'start --> finish',
    });
    if (code?.type !== 'code') {
      throw new Error('expected a canonical code node');
    }
    const proposal = getMarkdownFenceProposal(code);
    expect(proposal?.node).toEqual({
      type: 'extension',
      plugin: 'diagram-fences',
      name: 'diagram',
      display: 'block',
      data: {
        code: 'start --> finish',
        language: 'diagram',
        meta: 'title="Flow"',
      },
    });
    expect(Object.isFrozen(code)).toBe(true);
    expect(Object.isFrozen(proposal?.node)).toBe(true);
    expect(Object.isFrozen(proposal?.node.data)).toBe(true);
  });

  it('leaves declined fences ordinary and validates declared languages', () => {
    const source = '```diagram\nstart --> finish\n```';
    const ast = parseMarkdownAst(source, {plugins: [diagramPlugin(true)]});
    const code = ast.children[0];

    expect(code?.type).toBe('code');
    if (code?.type !== 'code') {
      throw new Error('expected a canonical code node');
    }
    expect(getMarkdownFenceProposal(code)).toBeUndefined();
    expect(() =>
      createMarkdownFenceTransform({
        languages: ['diagram', 'diagram'],
        createNode: () => null,
      }),
    ).toThrow('unique');
  });
});

const DECORATION_SOURCE = [
  '# Release notes',
  '',
  'Ada shipped the parser.',
  '',
  '> Quoted detail',
].join('\n');

type SeenDecorations = Map<
  string,
  ReturnType<typeof getMarkdownSourceDecorations>
>;

function spanOf(text: string) {
  const start = DECORATION_SOURCE.indexOf(text);
  expect(start).toBeGreaterThanOrEqual(0);
  return {start, end: start + text.length};
}

function decorationPlugin(name: string, transform: MarkdownTransform<never>) {
  return createMarkdownPlugin({name, apiVersion: 1, transform});
}

function observerPlugin(name: string, seen: SeenDecorations) {
  return createMarkdownPlugin({
    name,
    apiVersion: 1,
    transform(root) {
      seen.clear();
      root.children.forEach((block, index) => {
        seen.set(`${index}:${block.type}`, getMarkdownSourceDecorations(block));
      });
      return root;
    },
  });
}

describe('createMarkdownSourceDecoration', () => {
  it('decorates positioned blocks without requiring legacy sourceRanges', () => {
    const paragraph = spanOf('Ada shipped the parser.');
    const seen: SeenDecorations = new Map();
    parseMarkdown(DECORATION_SOURCE, {
      plugins: [
        decorationPlugin(
          'covers-paragraph',
          createMarkdownSourceDecoration({
            name: 'review-hit',
            ranges: [{...paragraph, data: {reviewer: 'ada'}}],
          }),
        ),
        observerPlugin('covers-paragraph-observer', seen),
      ],
    });

    expect(seen.get('1:paragraph')).toEqual([
      {name: 'review-hit', data: {reviewer: 'ada'}},
    ]);
    expect(seen.get('0:heading')).toEqual([]);
    expect(seen.get('2:blockquote')).toEqual([]);
  });

  it('decorates every block a range touches, including partial overlap', () => {
    const heading = spanOf('# Release notes');
    const paragraph = spanOf('Ada shipped the parser.');
    const seen: SeenDecorations = new Map();
    parseMarkdown(DECORATION_SOURCE, {
      plugins: [
        decorationPlugin(
          'spanning-decoration',
          createMarkdownSourceDecoration({
            name: 'hit',
            ranges: [{start: heading.start, end: paragraph.end}],
          }),
        ),
        observerPlugin('spanning-observer', seen),
      ],
    });

    expect(seen.get('0:heading')).toEqual([{name: 'hit'}]);
    expect(seen.get('1:paragraph')).toEqual([{name: 'hit'}]);
    expect(seen.get('2:blockquote')).toEqual([]);
  });
});

type MutableNode = {
  type: string;
  children?: MutableNode[];
  [key: string]: unknown;
};

function visit(node: MutableNode, visitor: (node: MutableNode) => void): void {
  visitor(node);
  if (Array.isArray(node.children)) {
    for (const entry of [...node.children]) {
      visit(entry, visitor);
    }
  }
}

function asTree(tree: MarkdownRemarkRoot): MutableNode {
  return tree as unknown as MutableNode;
}

const remarkStrongTerm: MarkdownRemarkPlugin<[{term: string}]> =
  ({term}) =>
  tree => {
    visit(asTree(tree), node => {
      if (!Array.isArray(node.children) || node.type === 'strong') {
        return;
      }
      node.children = node.children.flatMap(candidate => {
        if (candidate.type !== 'text' || typeof candidate.value !== 'string') {
          return [candidate];
        }
        const parts = candidate.value.split(term);
        if (parts.length === 1) {
          return [candidate];
        }
        return parts.flatMap((part, index) =>
          index === 0
            ? part === ''
              ? []
              : [{type: 'text', value: part}]
            : [
                {type: 'strong', children: [{type: 'text', value: term}]},
                ...(part === '' ? [] : [{type: 'text', value: part}]),
              ],
        );
      });
    });
  };

describe('createMarkdownRemarkTransform', () => {
  it('applies a compatible transform and keeps protected contexts literal', () => {
    const plugin = createMarkdownPlugin({
      name: 'remark-strong-term',
      apiVersion: 1,
      transform: createMarkdownRemarkTransform(remarkStrongTerm, {
        term: 'Astryx',
      }),
    });
    const blocks = parseMarkdown(
      'Astryx ships `Astryx` and [Astryx](/astryx).',
      {plugins: [plugin]},
    );

    expect(blocks).toMatchObject([
      {
        type: 'paragraph',
        children: [
          {type: 'bold', children: [{type: 'text', content: 'Astryx'}]},
          {type: 'text', content: ' ships '},
          {type: 'code', content: 'Astryx'},
          {type: 'text', content: ' and '},
          {
            type: 'link',
            href: '/astryx',
            children: [
              {type: 'bold', children: [{type: 'text', content: 'Astryx'}]},
            ],
          },
          {type: 'text', content: '.'},
        ],
      },
    ]);
  });

  it('returns the identical document when the supported tree is untouched', () => {
    const source = '# Astryx\n\nShip it.';
    const root = parseMarkdownAst(source) as MarkdownAstRoot<
      MarkdownExtensionNode
    >;
    const transform = createMarkdownRemarkTransform(() => () => undefined);
    const reports: string[] = [];
    const result = transform(root, {
      source,
      isFinal: true,
      display: 'block',
      report: message => reports.push(message),
    });

    expect(result).toBe(root);
    expect(reports).toEqual([]);
  });
});
