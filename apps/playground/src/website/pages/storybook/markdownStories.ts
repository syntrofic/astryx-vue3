// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Astryx Storybook v0.7.17 (MIT).
import {computed, defineComponent, h, ref, watch, type CSSProperties, type VNodeChild} from 'vue';
import {Button, ChatMessage, ChatMessageBubble, ChatMessageList, Link, Text} from '@syntrofic/core';
import {Markdown, type MarkdownProps, type MarkdownInlinePlugin} from '@syntrofic/core/Markdown';
import {markdownSoftBreaksPlugin} from '@syntrofic/core/Markdown/plugins';
import type {Fixture} from './storyCatalog';
import {
  API_REFERENCE_TABLE, CONTENT_ALIGN_TEXT, EDGE_SHAPE_TABLES, FEATURE_COMPARISON_TABLE, RELEASE_STATUS_TABLE,
  SHORT_SIX_COLUMN_TABLE, SIX_PROSE_COLUMN_TABLE, STREAMING_RESPONSE, WIDE_TOKEN_TABLE, decorationSource,
  delaySource, fullStackFrontmatterSource, imageSource, inlinePluginSource, mathSource, nativeAndRemarkSource,
  remarkOutsideSource, semanticFenceSource, semanticWithCodeSource, simpleMarkdownStories, softBreaksSource, syntaxPluginSource,
} from './markdownStoryData';
import {createDelayedMarkdownDemoPlugin, createSourceDecorationDemo, markdownDemoPlugins,
  markdownFrontmatterDemo, markdownSemanticFenceDemoPlugin} from './markdownStoryPlugins';
import {remarkBreaksPlugin, remarkRawHtmlPlugin, remarkSpecLinkPlugin, remarkUnsafeLinkPlugin, specBadgePlugin} from './markdownStoryRemarkPlugins';
import {playFrontmatter, playPluginOrder, playRejectedMarkup, playSoftBreaks, playWithoutPlugins} from './markdownStoryPlay';

const controls = {density: ['default', 'compact'], headingLevelStart: [1, 2, 3, 4, 5, 6], display: ['block', 'inline']} as const;
const simple = simpleMarkdownStories.map((story): Fixture => ({
  name: story.name, title: 'title' in story ? story.title : undefined,
  view: Markdown, props: {density: 'default', display: 'block', headingLevelStart: 1, isStreaming: false, ...story.args},
  argOptions: controls, fullscreenArgs: ['children', 'isStreaming'],
}));
const markdown = (children: string, props?: Omit<MarkdownProps, 'children'>) => h(Markdown, {children, ...props});
const column = (contents: VNodeChild, style: CSSProperties = {maxWidth: '680px'}) => h('div', {style}, [contents]);
const panelStyle: CSSProperties = {display: 'grid', gap: '24px', maxWidth: '680px'};
function story(name: string, title: string, render: () => VNodeChild, play?: Fixture['play']): Fixture {
  return {name, title, view: defineComponent({name, setup: () => render}), play};
}
function tableStory(name: string, title: string, content: string, chat = false): Fixture {
  return {
    name, title, props: {width: '390'}, argOptions: {width: ['320', '390', '528', '1024']},
    view: defineComponent({
      name, props: {width: {type: String, default: '390'}},
      setup: props => () => column(chat ? h(ChatMessageList, null, {default: () => [
        h(ChatMessage, {sender: 'user'}, {default: () => h(ChatMessageBubble, null, {default: () => 'Which services are still rolling out?'})}),
        h(ChatMessage, {sender: 'assistant'}, {default: () => h(ChatMessageBubble, null, {default: () => markdown(content, {density: 'compact'})})}),
      ]}) : markdown(content), {width: props.width + 'px', maxWidth: '100%', padding: '12px', outline: '1px dashed #c33'}),
    }),
  };
}
const Streaming = defineComponent({
  setup() {
    const index = ref(0);
    const streaming = ref(true);
    const run = ref(0);
    watch(index, (_, __, onCleanup) => {
      if (index.value >= STREAMING_RESPONSE.length) {
        streaming.value = false;
        return;
      }
      const chunk = Math.floor(Math.random() * 8) + 2;
      const timer = setTimeout(() => {index.value = Math.min(index.value + chunk, STREAMING_RESPONSE.length);}, 30 + Math.random() * 60);
      onCleanup(() => clearTimeout(timer));
    }, {immediate: true});
    function replay() {
      index.value = 0;
      streaming.value = true;
      run.value++;
    }
    return () => h('div', [
      h('div', {style: {marginBlockEnd: '12px', display: 'flex', gap: '8px', alignItems: 'center'}}, [
        h(Button, {label: 'Replay', variant: 'secondary', size: 'sm', isDisabled: streaming.value, onClick: replay}),
        h('span', {style: {fontSize: '12px', color: 'var(--color-text-secondary)'}},
          streaming.value ? `Streaming... ${index.value}/${STREAMING_RESPONSE.length}` : 'Complete'),
      ]),
      h(Markdown, {key: run.value, children: STREAMING_RESPONSE.slice(0, index.value), isStreaming: streaming.value, density: 'compact', headingLevelStart: 3}),
    ]);
  },
});
const ticketPlugins: MarkdownInlinePlugin[] = [
  {pattern: /\b([A-Z][A-Z0-9]+-\d+)\b/g, render: (match, key) => h(Link, {
    key, href: `https://issues.example.com/browse/${match[1]}`, isExternalLink: true, weight: 'semibold',
  }, {default: () => match[0]})},
  {pattern: /#(\d+)/g, render: (match, key) => h(Link, {
    key, href: `https://github.com/org/repo/issues/${match[1]}`, isExternalLink: true, weight: 'semibold',
  }, {default: () => match[0]})},
];
const MathRenderer = defineComponent({
  props: {value: {type: String, required: true}, display: String},
  setup: props => () => {
    const block = props.display === 'block';
    return h(block ? 'div' : 'span', {
      role: 'math', 'aria-label': `Formula: ${props.value}`,
      style: {display: block ? 'block' : 'inline', padding: block ? '12px 16px' : '1px 4px', marginBlock: block ? '12px' : undefined,
        border: '1px solid var(--color-border)', borderRadius: '6px', fontFamily: 'serif', fontStyle: 'italic', textAlign: block ? 'center' : undefined},
    }, props.value);
  },
});
const HostCode = defineComponent({
  props: {code: {type: String, required: true}, language: String},
  setup: props => () => h('figure', {
    'aria-label': `Host code renderer: ${props.language ?? 'plaintext'}`,
    style: {margin: '12px 0', padding: '12px', border: '1px dashed currentColor', borderRadius: '8px'},
  }, [
    h('figcaption', {style: {fontSize: '12px', marginBottom: '8px'}}, `Host code renderer · ${props.language ?? 'plaintext'}`),
    h('pre', {style: {margin: 0}}, props.code),
  ]),
});
const Delayed = defineComponent({
  setup() {
    const run = ref(0);
    const plugin = computed(() => {
      void run.value;
      return createDelayedMarkdownDemoPlugin();
    });
    return () => column([
      h('div', {style: {marginBlockEnd: '12px'}}, [
        h(Button, {label: 'Replay delayed renderer', variant: 'secondary', size: 'sm', onClick: () => {run.value++;}}),
      ]),
      h(Markdown, {key: run.value, plugins: [plugin.value], children: delaySource}),
    ]);
  },
});
const SourceDecoration = defineComponent({
  setup() {
    const {plugins, readout} = createSourceDecorationDemo(decorationSource, 'The parser now streams incrementally.');
    return () => column([
      markdown(decorationSource, {plugins}),
      h(Text, null, {default: () => `Decorations recorded while rendering: ${readout.value.join(', ') || 'none'}. The document above is identical with and without them because the helper records metadata rather than visual presentation.`}),
    ]);
  },
});
const nativeFirst = [...markdownDemoPlugins, specBadgePlugin, remarkSpecLinkPlugin];
const remarkFirst = [...markdownDemoPlugins, remarkSpecLinkPlugin, specBadgePlugin];
const frontmatter = markdownFrontmatterDemo.parse(fullStackFrontmatterSource);
const decoration = createSourceDecorationDemo(fullStackFrontmatterSource, 'Plugin rollout');
const frontmatterPlugins = [markdownFrontmatterDemo.plugin, ...markdownDemoPlugins, markdownSemanticFenceDemoPlugin, remarkSpecLinkPlugin, ...decoration.plugins];
const text = (str: VNodeChild, props = {}) => h(Text, props, {default: () => str});
const fence = [markdownSemanticFenceDemoPlugin];

const stories: readonly Fixture[] = [
  ...simple.filter(fixture => fixture.name !== 'TableFocused'),
  story('InlineDisplay', 'Inline Display', () => column([
    text(markdown('Use `value` with **controlled state** and [read the docs](https://example.com) without creating block wrappers.', {display: 'inline'}), {type: 'large', display: 'block'}),
    column([
      text('Prop description', {type: 'body', weight: 'bold', display: 'block'}),
      text(markdown('Accepts an action item `{label, onClick?, icon?}`, a divider `{type: "divider"}`, or a section `{type: "section", items: [...]}`.', {display: 'inline'}), {type: 'body', color: 'secondary', display: 'block'}),
    ], {border: '1px solid #ddd', borderRadius: '8px', padding: '12px', display: 'grid', gap: '6px'}),
  ], {maxWidth: '680px', display: 'grid', gap: '16px'})),
  ...simple.filter(fixture => fixture.name === 'TableFocused'),
  tableStory('TableNarrowShortColumns', 'Table — six short columns', SHORT_SIX_COLUMN_TABLE),
  tableStory('TableNarrowProseColumns', 'Table — six prose columns', SIX_PROSE_COLUMN_TABLE),
  tableStory('TableNarrowEdgeShapes', 'Table — edge shapes', EDGE_SHAPE_TABLES),
  tableStory('TableRealisticApiReference', 'Table — API reference', API_REFERENCE_TABLE),
  tableStory('TableRealisticReleaseStatus', 'Table — release status', RELEASE_STATUS_TABLE),
  tableStory('TableRealisticComparison', 'Table — feature comparison', FEATURE_COMPARISON_TABLE),
  tableStory('TableNarrowWideContent', 'Table — wide, token-heavy content', WIDE_TOKEN_TABLE),
  tableStory('TableInChatMessage', 'Table — in a chat message', RELEASE_STATUS_TABLE, true),
  {name: 'Streaming', view: Streaming},
  story('WithImages', 'With Images', () => column(markdown(imageSource), {maxWidth: '800px'})),
  story('ContentAlignStart', 'Content Align: Start', () => column(markdown(CONTENT_ALIGN_TEXT, {contentWidth: 580, contentAlign: 'start'}),
    {maxWidth: '900px', border: '1px dashed #ccc', padding: '16px'})),
  story('ContentAlignCenter', 'Content Align: Center', () => column(markdown(CONTENT_ALIGN_TEXT, {contentWidth: 580, contentAlign: 'center'}),
    {maxWidth: '900px', border: '1px dashed #ccc', padding: '16px'})),
  story('InlinePlugins', 'Inline Plugins', () => column(markdown(inlinePluginSource, {inlinePlugins: ticketPlugins, density: 'compact', headingLevelStart: 2}))),
  story('CustomMath', 'Custom Math Renderer', () => column(markdown(mathSource, {components: {math: MathRenderer}}))),
  story('SoftBreaks', 'First-party soft breaks', () => column([
    h('section', {'data-soft-breaks': 'native'}, [text('Native first-party plugin'), markdown(softBreaksSource, {plugins: [markdownSoftBreaksPlugin]})]),
    h('section', {'data-soft-breaks': 'remark'}, [text('Adapted remark-breaks'), markdown(softBreaksSource, {plugins: [remarkBreaksPlugin]})]),
  ], panelStyle), playSoftBreaks),
  story('SyntaxPlugins', 'Syntax Plugins', () => column(markdown(syntaxPluginSource, {plugins: markdownDemoPlugins}))),
  {name: 'SuspenseRenderer', title: 'Plugin renderer with Suspense', view: Delayed},
  story('SemanticFence', 'Semantic Fence', () => column(markdown(semanticFenceSource, {plugins: fence}))),
  story('SemanticFenceWithCodeRenderer', 'Semantic Fence With Code Renderer', () => column(markdown(semanticWithCodeSource, {plugins: fence, components: {code: HostCode}}))),
  {name: 'SourceDecoration', title: 'Source Decoration Metadata', view: SourceDecoration},
  story('NativeAndRemarkPlugins', 'Native and Remark plugins', () => column([
    h('section', {'data-order': 'native-first'}, [text('Native badge plugin first'), markdown(nativeAndRemarkSource, {plugins: nativeFirst})]),
    h('section', {'data-order': 'remark-first'}, [text('Adapted Remark plugin first'), markdown(nativeAndRemarkSource, {plugins: remarkFirst})]),
  ], panelStyle), playPluginOrder),
  story('NativeFrontmatterWithFullStack', 'Native frontmatter with full plugin stack', () => column([
    text('Document metadata: ' + (frontmatter.status === 'match' ? `${frontmatter.metadata.title} — ${frontmatter.metadata.status}` : 'No document metadata')),
    markdown(fullStackFrontmatterSource, {plugins: frontmatterPlugins}),
  ]), playFrontmatter),
  story('RemarkOutsideTheProfile', 'Remark outside the profile', () =>
    column(markdown(remarkOutsideSource, {plugins: [remarkRawHtmlPlugin, remarkUnsafeLinkPlugin]})), playRejectedMarkup),
  story('PluginsOmittedBaseline', 'Plugins omitted baseline', () => column(markdown(nativeAndRemarkSource)), playWithoutPlugins),
];
export default stories;
