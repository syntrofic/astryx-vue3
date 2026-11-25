// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/Markdown/Markdown.public.test.ts，
// 并覆盖 parser/plugins/remark 子路径中审计器无法展开的泛型重载。

/**
 * @file Markdown.public.test.ts
 * @input Public parser, plugin, AST, helper, and Remark adapter entry points
 * @output Compile-time compatibility coverage for legacy, math, plugin, and Vue renderer types
 * @position Public API type test guarding Markdown parser and plugin contracts
 */

import {h, type VNodeChild} from 'vue';
import {describe, expectTypeOf, it} from 'vitest';
import {
  createIncrementalState,
  parseInline,
  parseInlineAst,
  parseMarkdown,
  parseMarkdownAst,
  parseMarkdownIncremental,
  type BlockNode,
  type BlockNodeWithMath,
  type InlineNode,
  type InlineNodeWithMath,
  type MarkdownAstPhrasingContent,
  type MarkdownAstRoot,
  type ParseOptions,
} from './Markdown.parserEntry';
import {
  visitMarkdownNodes,
  type MarkdownAstNodeMap,
} from './Markdown.ast';
import {
  createMarkdownFenceTransform,
  createMarkdownHeadingLinks,
  createMarkdownPlugin,
  createMarkdownSourceDecoration,
  createMarkdownTextTransform,
  isMarkdownExtensionNode,
  markdownSoftBreaksPlugin,
  markdownSourceLinesPlugin,
  type MarkdownExtensionNode,
  type MarkdownExtensionRenderer,
  type MarkdownExtensionRenderers,
  type MarkdownFenceTransformOptions,
  type MarkdownHeadingLinksOptions,
  type MarkdownPluginEntry,
  type MarkdownSyntaxPluginDefinition,
  type MarkdownTransform,
  type MarkdownTransformContext,
} from './Markdown.plugins';
import {
  createMarkdownRemarkTransform,
  type MarkdownRemarkPlugin,
} from './Markdown.remark';

function assertNever(value: never): never {
  throw new Error(`Unexpected node: ${JSON.stringify(value)}`);
}

// Legacy consumers must not gain a math case unless they opt into math parsing.
function legacyInlineText(node: InlineNode): string {
  switch (node.type) {
    case 'text':
    case 'code':
      return node.content;
    case 'bold':
    case 'italic':
    case 'strikethrough':
    case 'link':
      return node.children.map(legacyInlineText).join('');
    case 'image':
      return node.alt;
    case 'citation':
      return node.sourceId;
    case 'break':
      return '\n';
    default:
      return assertNever(node);
  }
}

function legacyBlockText(node: BlockNode): string {
  switch (node.type) {
    case 'heading':
    case 'paragraph':
      return node.children.map(legacyInlineText).join('');
    case 'codeblock':
      return node.content;
    case 'blockquote':
      return node.children.map(legacyBlockText).join('\n');
    case 'list':
      return node.items
        .flatMap(item => item.children.map(legacyBlockText))
        .join('\n');
    case 'table':
      return [...node.headers, ...node.rows.flat()]
        .flatMap(cell => cell.children.map(legacyInlineText))
        .join(' ');
    case 'image':
      return node.alt;
    case 'hr':
      return '';
    default:
      return assertNever(node);
  }
}

type PublicNode = MarkdownExtensionNode<
  'public-demo',
  'token',
  {readonly label: string},
  'inline'
>;

const publicDefinition = {
  name: 'public-demo',
  apiVersion: 1,
  parseKey: 'v1',
  syntax: {
    inline: [
      {
        startsWith: ['::'],
        maxSpan: 20,
        tokenize: () => ({status: 'no-match'}) as const,
      },
    ],
  },
  renderers: {
    token: {
      render: () => null,
      toText: node => node.data.label,
    },
  },
} satisfies MarkdownSyntaxPluginDefinition<'public-demo', PublicNode>;

describe('Markdown public parser types', () => {
  it('keeps default and legacy parser calls on the legacy unions', () => {
    expectTypeOf(parseInline('plain')).toEqualTypeOf<InlineNode[]>();
    expectTypeOf(parseInline('plain', new Set<string>())).toEqualTypeOf<
      InlineNode[]
    >();
    expectTypeOf(parseMarkdown('plain')).toEqualTypeOf<BlockNode[]>();
    expectTypeOf(parseMarkdown('plain', {math: false})).toEqualTypeOf<
      BlockNode[]
    >();

    const annotatedOptions: ParseOptions = {autolink: 'gfm'};
    expectTypeOf(parseInline('plain', annotatedOptions)).toEqualTypeOf<
      InlineNode[]
    >();
    expectTypeOf(parseMarkdown('plain', annotatedOptions)).toEqualTypeOf<
      BlockNode[]
    >();
    expectTypeOf(
      parseMarkdownIncremental(
        'plain',
        createIncrementalState(),
        annotatedOptions,
      ),
    ).toEqualTypeOf<BlockNode[]>();
    expectTypeOf(
      parseMarkdownIncremental('plain', createIncrementalState()),
    ).toEqualTypeOf<BlockNode[]>();
    expectTypeOf(createIncrementalState().settledBlocks).toEqualTypeOf<
      BlockNode[]
    >();
    expectTypeOf(legacyInlineText).returns.toBeString();
    expectTypeOf(legacyBlockText).returns.toBeString();
  });

  it('rejects ambiguous math options and structurally forged state', () => {
    function compileOnlyGuards() {
      const dynamicOptions: {math: boolean} = {math: true};
      // @ts-expect-error callers must narrow to ParseOptions or MathParseOptions
      parseMarkdown('$$x$$', dynamicOptions);

      const structuralState = {
        prevInput: '',
        settledText: '',
        settledBlocks: [] as BlockNode[],
        settledUpTo: 0,
      };
      // @ts-expect-error math caches must come from createIncrementalState<true>()
      parseMarkdownIncremental('$$x$$', structuralState, {math: true});
    }

    expectTypeOf(compileOnlyGuards).toBeFunction();
  });

  it('types direct and incremental math opt-ins with explicit math unions', () => {
    const inline = parseInline('$x$', {math: true});
    const direct = parseMarkdown('$$x$$', {math: true});
    const incremental = parseMarkdownIncremental(
      '$$x$$',
      createIncrementalState<true>(),
      {math: true},
    );

    // @ts-expect-error math parsing requires a math-enabled incremental state
    parseMarkdownIncremental('$$x$$', createIncrementalState(), {math: true});

    expectTypeOf(inline).toEqualTypeOf<InlineNodeWithMath[]>();
    expectTypeOf(direct).toEqualTypeOf<BlockNodeWithMath[]>();
    expectTypeOf(incremental).toEqualTypeOf<BlockNodeWithMath[]>();
    expectTypeOf(createIncrementalState<true>().settledBlocks).toEqualTypeOf<
      BlockNodeWithMath[]
    >();
    expectTypeOf<
      Extract<InlineNodeWithMath, {type: 'math'}>['value']
    >().toBeString();
    expectTypeOf<
      Extract<BlockNodeWithMath, {type: 'math'}>['value']
    >().toBeString();
  });

  it('types canonical AST parser results and plugin inference', () => {
    const plugin = createMarkdownPlugin<'public-demo', PublicNode>(
      publicDefinition,
    );
    const inlineAst = parseInlineAst('plain');
    const blockAst = parseMarkdownAst('plain');
    const pluginInlineAst = parseInlineAst('plain', {
      plugins: [plugin] as const,
    });
    const pluginBlockAst = parseMarkdownAst('plain', {
      plugins: [plugin] as const,
    });
    const pluginMathInlineAst = parseInlineAst('$x$', {
      math: true,
      plugins: [plugin] as const,
    });
    const pluginMathBlockAst = parseMarkdownAst('$$x$$', {
      math: true,
      plugins: [plugin] as const,
    });

    expectTypeOf(inlineAst).toEqualTypeOf<MarkdownAstPhrasingContent[]>();
    expectTypeOf(blockAst).toEqualTypeOf<MarkdownAstRoot>();
    expectTypeOf(pluginInlineAst).toEqualTypeOf<
      MarkdownAstPhrasingContent<PublicNode>[]
    >();
    expectTypeOf(pluginBlockAst).toEqualTypeOf<MarkdownAstRoot<PublicNode>>();
    expectTypeOf(pluginMathInlineAst).toEqualTypeOf<
      MarkdownAstPhrasingContent<PublicNode>[]
    >();
    expectTypeOf(pluginMathBlockAst).toEqualTypeOf<
      MarkdownAstRoot<PublicNode>
    >();

    visitMarkdownNodes(pluginBlockAst, 'heading', heading => {
      expectTypeOf(heading).toEqualTypeOf<
        MarkdownAstNodeMap<PublicNode>['heading']
      >();
      expectTypeOf(heading.depth).toEqualTypeOf<1 | 2 | 3 | 4 | 5 | 6>();
    });
    visitMarkdownNodes(pluginBlockAst, 'extension', extension => {
      expectTypeOf(extension).toEqualTypeOf<PublicNode>();
    });

    expectTypeOf<keyof MarkdownAstNodeMap>().toEqualTypeOf<
      | 'root'
      | 'text'
      | 'strong'
      | 'emphasis'
      | 'delete'
      | 'inlineCode'
      | 'inlineMath'
      | 'break'
      | 'link'
      | 'image'
      | 'citation'
      | 'heading'
      | 'paragraph'
      | 'code'
      | 'math'
      | 'blockquote'
      | 'list'
      | 'listItem'
      | 'table'
      | 'tableRow'
      | 'tableCell'
      | 'thematicBreak'
      | 'extension'
    >();
  });
});

describe('Markdown public plugin protocol types', () => {
  it('exports typed plugin construction and first-party plugin entries', () => {
    const plugin = createMarkdownPlugin<'public-demo', PublicNode>(
      publicDefinition,
    );
    const transformOnly = createMarkdownPlugin({
      name: 'public-transform-only',
      apiVersion: 1,
      transform: root => root,
    });
    const nodes = parseInline('plain', {plugins: [plugin] as const});
    const blockNodes = parseMarkdown('plain', {plugins: [plugin] as const});
    const mathNodes = parseInline('$x$', {
      math: true,
      plugins: [plugin] as const,
    });
    const mathBlockNodes = parseMarkdown('$$x$$', {
      math: true,
      plugins: [plugin] as const,
    });
    const incrementalNodes = parseMarkdownIncremental(
      'plain',
      createIncrementalState(),
      {plugins: [plugin] as const},
    );
    const incrementalMathNodes = parseMarkdownIncremental(
      '$$x$$',
      createIncrementalState<true>(),
      {math: true, plugins: [plugin] as const},
    );
    const headingLinksOptions: MarkdownHeadingLinksOptions = {
      headingIdPrefix: 'article',
    };

    expectTypeOf(plugin).toEqualTypeOf<MarkdownPluginEntry<PublicNode>>();
    expectTypeOf(transformOnly).toEqualTypeOf<MarkdownPluginEntry<never>>();
    expectTypeOf(nodes).toEqualTypeOf<InlineNode<PublicNode>[]>();
    expectTypeOf(blockNodes).toEqualTypeOf<BlockNode<PublicNode>[]>();
    expectTypeOf(mathNodes).toEqualTypeOf<InlineNodeWithMath<PublicNode>[]>();
    expectTypeOf(mathBlockNodes).toEqualTypeOf<
      BlockNodeWithMath<PublicNode>[]
    >();
    expectTypeOf(incrementalNodes).toEqualTypeOf<BlockNode<PublicNode>[]>();
    expectTypeOf(incrementalMathNodes).toEqualTypeOf<
      BlockNodeWithMath<PublicNode>[]
    >();
    expectTypeOf(createMarkdownHeadingLinks(headingLinksOptions)).toEqualTypeOf<
      MarkdownPluginEntry<never>
    >();
    expectTypeOf(createMarkdownHeadingLinks)
      .parameter(0)
      .toEqualTypeOf<MarkdownHeadingLinksOptions | undefined>();
    expectTypeOf(markdownSoftBreaksPlugin).toEqualTypeOf<
      MarkdownPluginEntry<never>
    >();
    expectTypeOf(markdownSourceLinesPlugin).toEqualTypeOf<
      MarkdownPluginEntry<never>
    >();
    expectTypeOf(isMarkdownExtensionNode).toBeFunction();

    function compileOnlyPluginGuards() {
      // @ts-expect-error transforms that own extension nodes require renderers
      createMarkdownPlugin<'public-demo', PublicNode>({
        name: 'public-demo',
        apiVersion: 1,
        transform: root => root,
      });

      const forged = {name: 'public-demo', apiVersion: 1} as const;
      // @ts-expect-error opaque entries must come from createMarkdownPlugin
      const forgedEntry: MarkdownPluginEntry<PublicNode> = forged;
      void forgedEntry;
    }
    expectTypeOf(compileOnlyPluginGuards).toBeFunction();
  });

  it('types Vue renderer output as VNodeChild rather than unknown', () => {
    const renderer: MarkdownExtensionRenderer<PublicNode> = {
      render: ({node}) => h('span', node.data.label),
      toText: node => node.data.label,
    };

    expectTypeOf(renderer.render).returns.toEqualTypeOf<VNodeChild>();

    function compileOnlyRendererGuards() {
      const invalid: MarkdownExtensionRenderer<PublicNode> = {
        // @ts-expect-error a plugin renderer must return renderable Vue children
        render: () => Symbol('not-renderable'),
        toText: node => node.data.label,
      };
      void invalid;
    }
    expectTypeOf(compileOnlyRendererGuards).toBeFunction();
  });

  it('maps renderer names to their exact extension-node member type', () => {
    type PublicBlockNode = MarkdownExtensionNode<
      'public-demo',
      'panel',
      {readonly title: string},
      'block'
    >;
    type Renderers = MarkdownExtensionRenderers<PublicNode | PublicBlockNode>;

    expectTypeOf<keyof Renderers>().toEqualTypeOf<'token' | 'panel'>();
    expectTypeOf<Renderers['token']>().toEqualTypeOf<
      MarkdownExtensionRenderer<PublicNode>
    >();
    expectTypeOf<Renderers['panel']>().toEqualTypeOf<
      MarkdownExtensionRenderer<PublicBlockNode>
    >();
  });

  it('preserves owned node types through the text transform overloads', () => {
    const unowned = createMarkdownTextTransform({
      pattern: /x/g,
      replace: () => ({type: 'text', value: 'x'}),
    });
    const owned = createMarkdownTextTransform<PublicNode>({
      pattern: /x/g,
      replace: () => ({type: 'text', value: 'x'}),
    });

    expectTypeOf(unowned).toEqualTypeOf<MarkdownTransform<never>>();
    expectTypeOf(owned).toEqualTypeOf<MarkdownTransform<PublicNode>>();
    expectTypeOf(owned).parameter(0).toEqualTypeOf<
      MarkdownAstRoot<MarkdownExtensionNode>
    >();
    expectTypeOf(owned).parameter(1).toEqualTypeOf<MarkdownTransformContext>();
    expectTypeOf(owned).returns.toEqualTypeOf<
      MarkdownAstRoot<MarkdownExtensionNode>
    >();

    function compileOnlyTransformGuards(transform: MarkdownTransform<PublicNode>) {
      const output = transform(
        {type: 'root', children: []},
        {
          source: '',
          isFinal: true,
          display: 'block',
          report() {},
        },
      );
      // @ts-expect-error canonical AST children are immutable
      output.children.push({type: 'thematicBreak'});
      expectTypeOf(
        transform['@astryxdesign/core/markdown-transform-node/v1'],
      ).toEqualTypeOf<PublicNode | undefined>();
    }
    expectTypeOf(compileOnlyTransformGuards).toBeFunction();
  });

  it('exports a language-narrowed semantic fence transform helper', () => {
    type PublicFenceNode = MarkdownExtensionNode<
      'public-semantic-fences',
      'diagram',
      {
        readonly code: string;
        readonly language: 'mermaid' | 'dot';
        readonly meta?: string;
      },
      'block'
    >;
    const options = {
      languages: ['mermaid', 'dot'] as const,
      createNode: ({language, code, meta}) => {
        expectTypeOf(language).toEqualTypeOf<'mermaid' | 'dot'>();
        expectTypeOf(code).toBeString();
        expectTypeOf(meta).toEqualTypeOf<string | undefined>();
        return {
          type: 'extension',
          plugin: 'public-semantic-fences',
          name: 'diagram',
          display: 'block',
          data: {
            code,
            language,
            ...(meta == null ? {} : {meta}),
          },
        } as const;
      },
    } satisfies MarkdownFenceTransformOptions<
      readonly ['mermaid', 'dot'],
      PublicFenceNode
    >;
    const transform = createMarkdownFenceTransform(options);
    const plugin = createMarkdownPlugin<
      'public-semantic-fences',
      PublicFenceNode
    >({
      name: 'public-semantic-fences',
      apiVersion: 1,
      transform,
      renderers: {
        diagram: {
          render: () => null,
          toText: node => node.data.code,
        },
      },
    });
    const typedTransform: MarkdownTransform<PublicFenceNode> = transform;

    expectTypeOf(typedTransform).toBeFunction();
    expectTypeOf(plugin).toEqualTypeOf<MarkdownPluginEntry<PublicFenceNode>>();

    function compileOnlyFenceGuards() {
      createMarkdownFenceTransform({
        languages: ['mermaid'],
        // @ts-expect-error fence helpers create data nodes; render belongs in renderers
        render: () => null,
      });
    }
    expectTypeOf(compileOnlyFenceGuards).toBeFunction();
  });

  it('exports source decoration and Remark adapter transforms with exact owners', () => {
    expectTypeOf(
      createMarkdownSourceDecoration({name: 'hit', ranges: []}),
    ).toEqualTypeOf<MarkdownTransform<never>>();

    const remarkPlugin: MarkdownRemarkPlugin<
      readonly [{readonly loud: boolean}]
    > = () => tree => tree;
    const transform = createMarkdownRemarkTransform(remarkPlugin, {loud: true});
    expectTypeOf(transform).toEqualTypeOf<MarkdownTransform<never>>();

    const compatiblePlugin = (options: {readonly loud: boolean}) => {
      void options;
      return () => undefined;
    };
    expectTypeOf(
      createMarkdownRemarkTransform(compatiblePlugin, {loud: true}),
    ).toEqualTypeOf<MarkdownTransform<never>>();

    function compileOnlyRemarkGuards() {
      // @ts-expect-error typed plugin settings are required at the adapter call
      createMarkdownRemarkTransform(remarkPlugin);
      // @ts-expect-error typed plugin settings keep their object shape
      createMarkdownRemarkTransform(remarkPlugin, {loud: 'yes'});
    }
    expectTypeOf(compileOnlyRemarkGuards).toBeFunction();
  });
});
