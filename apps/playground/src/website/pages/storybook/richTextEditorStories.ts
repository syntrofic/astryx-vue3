// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, ref, shallowRef, useId, type VNodeChild} from 'vue';
import {
  RichTextEditor, RichTextEditorAutoLinkPlugin, RichTextEditorToolbar, RichTextView,
  editorStateJSONToMarkdown, markdownToEditorStateJSON,
  type RichTextEditorProps, type RichTextEditorRef,
} from '@syntrofic/richtext';
import {BOLD_STAR, ITALIC_STAR, UNORDERED_LIST} from '@lexical/markdown';
import {$getRoot, type EditorState} from 'lexical';
import {objectiveC} from '@syntrofic/core/CodeBlock/languages/objective-c';
import {thrift} from '@syntrofic/core/CodeBlock/languages/thrift';
import type {Fixture} from './storyCatalog';
import {richTextEditorPluginStories} from './richTextEditorPluginStories';
import {richTextEditorParityStories} from './richTextEditorParityStories';
import PlaygroundView from './richTextEditorPlaygroundStory.vue';

export const storyReadout = {
  background: 'var(--color-background-muted)', color: 'var(--color-text-primary)',
  padding: '12px', borderRadius: '6px', fontSize: '13px',
  whiteSpace: 'pre-wrap', wordBreak: 'break-word', margin: 0,
} as const;
const caption = {fontWeight: 600, marginBottom: '8px'};
const grid = (width = 560, gap = 16) => ({display: 'grid', gap: `${gap}px`, maxWidth: `${width}px`});

function story(name: string, setup: () => () => VNodeChild, options?: Pick<Fixture, 'layout' | 'title'>): Fixture {
  return {name, ...options, view: defineComponent({name: `RichTextEditor${name}Story`, setup})};
}
function renderEditor(props: RichTextEditorProps, toolbar = false, autolink = false) {
  return h(RichTextEditor, {...props, key: props.defaultValue}, {
    toolbar: toolbar ? () => h(RichTextEditorToolbar) : undefined,
    plugins: autolink ? () => h(RichTextEditorAutoLinkPlugin) : undefined,
  });
}
const editorControls = {
  isLabelHidden: false, description: undefined, placeholder: undefined,
  isReadOnly: false, isDisabled: false, isRequired: false, isOptional: false,
  hasMarkdownShortcuts: true, hasAutoFocus: false, maxLength: undefined,
  size: 'md', status: undefined, statusVariant: 'attached', minHeight: '4.5rem',
} satisfies Partial<RichTextEditorProps>;

function editorStory(
  name: string,
  props: RichTextEditorProps,
  {toolbar, autolink, render, title, layout}: {
    toolbar?: boolean; autolink?: boolean; render?: (editor: () => VNodeChild) => () => VNodeChild;
    title?: string; layout?: Fixture['layout'];
  } = {},
): Fixture {
  const seed = props.defaultValue;
  return {
    name, props: {...editorControls, ...props}, title, layout,
    argOptions: {size: ['sm', 'md', 'lg'], statusVariant: ['attached', 'detached', 'tooltip']},
    fullscreenArgs: ['label', ...Object.keys(editorControls), ...(seed === undefined ? [] : ['defaultValue'])],
    argMappings: {
      minHeight: value => {
        if (typeof value !== 'string') return value;
        const height = value.trim();
        if (!height) return undefined;
        return /^\d+(?:\.\d+)?$/.test(height) ? Number(height) : height;
      },
      ...(seed !== undefined && {
        defaultValue(value: unknown) {
          if (value === seed) return seed;
          if (typeof value !== 'string') return seed;
          if (!value.trim()) return undefined;
          try {
            // The seed is applied only when the editor mounts. Check the
            // serialized state before replacing the current editor instance.
            editorStateJSONToMarkdown(value);
            return value;
          } catch {
            return seed;
          }
        },
      }),
    },
    view: defineComponent({
      name: `RichTextEditor${name}Story`,
      inheritAttrs: false,
      setup(_, {attrs}) {
        const editor = () => renderEditor({...props, ...attrs}, toolbar, autolink);
        return render ? render(editor) : editor;
      },
    }),
  };
}

const NOTES = {label: 'Notes', placeholder: 'Write something…'};
const LINK_HINT = 'Select text and press the Link button (or Cmd/Ctrl+K) to add a link…';
const SEED = JSON.stringify({
  root: {
    children: [{
      children: [{
        detail: 0, format: 0, mode: 'normal', style: '',
        text: 'The quick brown fox jumps over the lazy dog.', type: 'text', version: 1,
      }],
      direction: 'ltr', format: '', indent: 0, type: 'paragraph', version: 1,
    }],
    direction: 'ltr', format: '', indent: 0, type: 'root', version: 1,
  },
});

const Default = editorStory('Default', NOTES);
const WithToolbar = editorStory('WithToolbar', {label: 'Notes', placeholder: 'Format with the toolbar above…'}, {toolbar: true});
const ResponsiveToolbar = editorStory('ResponsiveToolbar', {
  label: 'Notes',
  description: 'Resize the editor to test the horizontal toolbar scroll.',
  placeholder: 'Every formatting action stays directly available…',
}, {
  title: 'Responsive toolbar',
  toolbar: true,
  render: editor => () => h('div', {
    style: {width: '420px', minWidth: '280px', maxWidth: '100%', resize: 'horizontal', overflow: 'hidden'},
  }, [editor()]),
});
const ResponsiveToolbarStressTest = editorStory('ResponsiveToolbarStressTest', {
  label: 'Responsive toolbar stress test',
  description: 'Sweep from 240px to 900px to stress the horizontal toolbar scroll.',
  placeholder: 'Scroll the toolbar and toggle several formats…',
}, {
  title: 'Responsive toolbar — stress test',
  toolbar: true,
  render(editor) {
    const width = ref(420);
    return () => h('div', {style: grid(900)}, [
      h('label', {style: {display: 'grid', gap: '8px', maxWidth: '560px', font: 'inherit'}}, [
        h('span', `Editor width: ${width.value}px`),
        h('input', {
          type: 'range', min: 240, max: 900, step: 10, value: width.value, 'aria-label': 'Editor width',
          onInput: (event: Event) => { width.value = (event.currentTarget as HTMLInputElement).valueAsNumber; },
        }),
      ]),
      h('div', {style: {width: `${width.value}px`, maxWidth: '100%'}}, [editor()]),
    ]);
  },
});
const WithLinks = editorStory('WithLinks', {label: 'Notes', placeholder: LINK_HINT}, {
  toolbar: true, render: editor => () => h('div', {style: {paddingBlockStart: '120px'}}, [editor()]),
});
const WithLinksNoRoomAbove = editorStory('WithLinksNoRoomAbove', {
  label: 'Notes', isLabelHidden: true, placeholder: LINK_HINT,
}, {toolbar: true, layout: 'fullscreen'});
const WithAutoLink = editorStory('WithAutoLink', {
  label: 'Notes', placeholder: 'Type a URL like https://astryx.dev and it auto-links…',
}, {toolbar: true, autolink: true});
const WithDescription = editorStory('WithDescription', {
  label: 'Release notes', description: 'Supports **bold**, _italic_, lists, quotes and links.',
  placeholder: 'Describe what changed…',
});
const Required = editorStory('Required', {label: 'Summary', isRequired: true, placeholder: 'Required field'});
const WithCharacterLimit = editorStory('WithCharacterLimit', {
  label: 'Bio', maxLength: 80,
  description: 'A character counter appears below the editor when maxLength is set.',
  placeholder: 'Type past 80 characters to see the counter turn red…',
});
const CustomTransformers = editorStory('CustomTransformers', {
  label: 'Comment',
  description: 'Restricted markdown: only `**bold**`, `*italic*` and `- ` unordered lists (no headings, quotes or code).',
  placeholder: 'Try typing "# " — it will not become a heading…',
  transformers: [BOLD_STAR, ITALIC_STAR, UNORDERED_LIST],
});
const ErrorStatus = editorStory('ErrorStatus', {
  ...NOTES, status: {type: 'error', message: 'This field is required.'}, statusVariant: 'attached',
});
const DetachedStatus = editorStory('DetachedStatus', {
  ...NOTES, status: {type: 'warning', message: 'Review this content before saving.'}, statusVariant: 'detached',
});
const TooltipStatus = editorStory('TooltipStatus', {
  ...NOTES, status: {type: 'error', message: 'This field is required.'}, statusVariant: 'tooltip',
});
const ReadOnly = editorStory('ReadOnly', {label: 'Notes', isReadOnly: true});
const Disabled = editorStory('Disabled', {
  label: 'Notes', isDisabled: true,
  defaultValue: markdownToEditorStateJSON('A **disabled** editor keeps its *formatted* text.\n'),
}, {toolbar: true});
const DisabledWithLink = editorStory('DisabledWithLink', {
  label: 'Notes', isDisabled: true,
  defaultValue: markdownToEditorStateJSON('Read [the guide](https://example.com/guide) before you edit.\n'),
}, {title: 'Disabled with a link'});
const WithInitialValue = editorStory('WithInitialValue', {label: 'Notes', defaultValue: SEED});
const MixedDirectionSeed = editorStory('MixedDirectionSeed', {
  label: 'Notes', defaultValue: markdownToEditorStateJSON('An English paragraph.\n\n123 — 456'),
});

const ControlledPersistence = story('ControlledPersistence', () => {
  const json = ref(SEED);
  return () => h('div', {style: grid(560, 24)}, [
    h(RichTextEditor, {
      label: 'Editor', defaultValue: SEED, placeholder: 'Type here…',
      onChange: (state: EditorState) => { json.value = JSON.stringify(state.toJSON()); },
    }),
    h('div', [
      h('div', {style: caption}, 'RichTextView (read-only render of the same content)'),
      h(RichTextView, {value: json.value}),
    ]),
  ]);
});
const IMAGE_SOURCE_MARKDOWN = [
  'Chart: ![](https://example.com/chart.png) and ![Weekly chart](https://example.com/weekly.png "Week 44") above.',
  '',
  '![Diagram](<https://example.com/system diagram.png>)',
  '',
  'Type in this paragraph.',
  '',
].join('\n');

const ImageSourceThroughEdits = story('ImageSourceThroughEdits', () => {
  const editor = shallowRef<RichTextEditorRef>();
  const seed = markdownToEditorStateJSON(IMAGE_SOURCE_MARKDOWN);
  const markdown = ref(IMAGE_SOURCE_MARKDOWN);
  return () => h('div', {style: grid(640)}, [
    h(RichTextEditor, {
      ref: editor, label: 'Notes with images', defaultValue: seed,
      onChange: () => { markdown.value = editor.value?.getMarkdown() ?? ''; },
    }, {plugins: () => h(RichTextEditorAutoLinkPlugin)}),
    h('pre', {'data-image-source-readout': '', style: storyReadout}, markdown.value),
  ]);
});

const ImperativeRef = story('ImperativeRef', () => {
  const editor = shallowRef<RichTextEditorRef>();
  const readout = ref('(nothing read yet)');
  const button = (label: string, onClick: () => void) => h('button', {type: 'button', onClick}, label);
  return () => h('div', {style: grid()}, [
    h(RichTextEditor, {
      ref: editor, label: 'Editor with imperative ref', defaultValue: SEED,
      placeholder: 'Type here, then use the buttons below…',
    }),
    h('div', {style: {display: 'flex', gap: '8px', flexWrap: 'wrap'}}, [
      button('focus()', () => editor.value?.focus()),
      button('clear()', () => editor.value?.clear()),
      button('getEditorState()', () => {
        const text = editor.value?.getEditorState().read(() => $getRoot().getTextContent());
        readout.value = `getEditorState() text content: ${JSON.stringify(text)}`;
      }),
      button('getMarkdown()', () => { readout.value = `getMarkdown():\n${editor.value?.getMarkdown()}`; }),
      button('getHTML()', () => { readout.value = `getHTML():\n${editor.value?.getHTML()}`; }),
      button('getEditor()', () => {
        readout.value = `getEditor() -> ${editor.value?.getEditor() ? 'LexicalEditor instance ✓' : 'null'}`;
      }),
    ]),
    h('pre', {style: storyReadout}, readout.value),
  ]);
});

const SAMPLE_MARKDOWN = `# Release notes

Supports **bold**, _italic_, and lists:

- First item
- Second item

> A blockquote for good measure.`;

const MarkdownSerializers = story('MarkdownSerializers', () => {
  const markdown = ref(SAMPLE_MARKDOWN);
  const inputLabel = useId();
  const json = computed(() => markdownToEditorStateJSON(markdown.value));
  const roundTrip = computed(() => editorStateJSONToMarkdown(json.value));
  const section = (label: string, child: VNodeChild, id?: string) => h('div', [h('div', {id, style: caption}, label), child]);
  return () => h('div', {style: grid(720, 24)}, [
    section('1. Input Markdown (edit me)', h('textarea', {
      'aria-labelledby': inputLabel, value: markdown.value, rows: 10,
      onInput: (event: Event) => { markdown.value = (event.currentTarget as HTMLTextAreaElement).value; },
      style: {width: '100%', fontFamily: 'monospace', fontSize: '13px', padding: '12px',
        borderRadius: '6px', border: '1px solid var(--color-border)', boxSizing: 'border-box'},
    }), inputLabel),
    section('2. markdownToEditorStateJSON(...) -> live RichTextEditor', h(RichTextEditor, {
      key: json.value, label: 'Editor seeded from Markdown', defaultValue: json.value,
      placeholder: '(serialized Markdown renders here)',
    })),
    section('3. Same JSON rendered read-only via RichTextView', h(RichTextView, {value: json.value})),
    section('4. editorStateJSONToMarkdown(json) -> round-tripped Markdown', h('pre', {style: storyReadout}, roundTrip.value)),
    h('details', [
      h('summary', {style: {cursor: 'pointer', fontWeight: 600}}, 'Serialized EditorState JSON (markdownToEditorStateJSON output)'),
      h('pre', {style: {...storyReadout, marginTop: '8px'}}, json.value),
    ]),
  ]);
});

const CodeLanguageModules = story('CodeLanguageModules', () => {
  const objectiveCState = markdownToEditorStateJSON('```objc\n@interface Greeter : NSObject\n@end\n```');
  const thriftState = markdownToEditorStateJSON('```thrift\n# A user record\nstruct User {\n  1: required string name;\n}\n```');
  return () => h('div', {style: grid(520)}, [
    h('div', {'data-testid': 'listed'}, [h(RichTextView, {value: thriftState, codeLanguages: [thrift]})]),
    h('div', {'data-testid': 'listed-renamed'}, [h(RichTextView, {value: objectiveCState, codeLanguages: [objectiveC]})]),
    h('div', {'data-testid': 'unlisted'}, [h(RichTextView, {value: thriftState})]),
  ]);
});

const Playground: Fixture = {name: 'Playground', view: PlaygroundView};

const parityStories = richTextEditorParityStories.map((fixture): Fixture =>
  fixture.argOptions ? {
    ...fixture,
    fullscreenArgs: ['isLongDocument', 'hasPlugins'],
  } : fixture,
);

export default [
  Playground, Default, WithToolbar, ResponsiveToolbar, ResponsiveToolbarStressTest,
  WithLinks, WithLinksNoRoomAbove, WithAutoLink, WithDescription, Required,
  WithCharacterLimit, CustomTransformers, ErrorStatus, DetachedStatus, TooltipStatus,
  ReadOnly, Disabled, DisabledWithLink, WithInitialValue, MixedDirectionSeed,
  ControlledPersistence, ImageSourceThroughEdits, ImperativeRef, ...richTextEditorPluginStories,
  MarkdownSerializers, ...parityStories, CodeLanguageModules,
] satisfies readonly Fixture[];
