// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNodeChild} from 'vue';
import {Code} from '@syntrofic/core/Code';
import {Text} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';
import {Link} from '@syntrofic/core/Link';
import type {Fixture} from './storyCatalog';
import {codeStoryPlays} from './codeStoryPlays';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const CodeArgs = defineComponent({
  props: {children: {type: String, default: ''}},
  setup(props) {
    return () => h(Code, null, {default: () => props.children});
  },
});

const renderColors = () =>
  h(
    Stack,
    {gap: 2},
    {
      default: () => [
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Primary:',
              ' ',
              h(
                Code,
                {color: 'primary', 'data-testid': 'code-primary'},
                {default: () => ['const primary = true']},
              ),
            ],
          },
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Secondary:',
              ' ',
              h(
                Code,
                {color: 'secondary', 'data-testid': 'code-secondary'},
                {default: () => ['const secondary = true']},
              ),
            ],
          },
        ),
        h(
          Text,
          {
            type: 'body',
            color: 'accent',
            'data-testid': 'inherited-color-parent',
          },
          {
            default: () => [
              'Inherited:',
              ' ',
              h(
                Code,
                {color: 'inherit', 'data-testid': 'code-inherit'},
                {default: () => ['const inherited = true']},
              ),
            ],
          },
        ),
      ],
    },
  );

const renderInParagraph = () =>
  h(
    Text,
    {type: 'body'},
    {
      default: () => [
        'Use ',
        h(Code, null, {default: () => ['useState']}),
        ' for local state and ',
        h(Code, null, {default: () => ['useEffect']}),
        ' for side effects. If you need shared state across components, consider',
        ' ',
        h(Code, null, {default: () => ['useContext']}),
        ' or a state management library.',
      ],
    },
  );

const renderInstructionalParagraph = () =>
  h(
    Stack,
    {gap: 3},
    {
      default: () => [
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Install the package with ',
              h(Code, null, {
                default: () => ['npm install @astryxdesign/core'],
              }),
              ', then import the component:',
            ],
          },
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Add ',
              h(Code, null, {
                default: () => ['<Button label="Save">Save</Button>'],
              }),
              ' to your JSX. The',
              ' ',
              h(Code, null, {default: () => ['label']}),
              ' prop is required for accessibility.',
            ],
          },
        ),
      ],
    },
  );

const renderMixedInline = () =>
  h(
    Text,
    {type: 'body'},
    {
      default: () => [
        'The ',
        h(Code, null, {default: () => ['ThemeProvider']}),
        ' component wraps your app and supplies design tokens. See the',
        ' ',
        h(
          Link,
          {href: '/docs/theme', isExternalLink: false},
          {default: () => ['theme docs']},
        ),
        ' ',
        'for setup. Set ',
        h(Code, null, {default: () => ['colorScheme="dark"']}),
        ' to enable dark mode.',
      ],
    },
  );

const renderVariousContent = () =>
  h(
    Stack,
    {gap: 2},
    {
      default: () => [
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Variable: ',
              h(Code, null, {default: () => ['const count = 0']}),
            ],
          },
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Terminal: ',
              h(Code, null, {default: () => ['pnpm build --watch']}),
            ],
          },
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'CSS property: ',
              h(Code, null, {default: () => ['border-radius: 8px']}),
            ],
          },
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'File path: ',
              h(Code, null, {
                default: () => ['packages/core/src/CodeBlock/Code.tsx'],
              }),
            ],
          },
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () => [
              'Keyboard shortcut: ',
              h(Code, null, {default: () => ['Ctrl+Shift+P']}),
            ],
          },
        ),
      ],
    },
  );

const renderLongInlineContent = () =>
  h(
    'div',
    {'data-testid': 'long-inline-container', style: {maxWidth: '240px'}},
    [
      h(
        Text,
        {type: 'body'},
        {
          default: () => [
            'Long token:',
            ' ',
            h(
              Code,
              {'data-testid': 'long-inline-code'},
              {
                default: () => [
                  'aVeryLongUnbrokenIdentifierThatMustWrapInsideItsProseContainer',
                ],
              },
            ),
          ],
        },
      ),
    ],
  );

const renderTextSizes = () =>
  h(
    Stack,
    {gap: 2},
    {
      default: () => [
        h(
          Text,
          {type: 'large', 'data-testid': 'text-large'},
          {
            default: () => [
              'Heading with',
              ' ',
              h(
                Code,
                {size: 'inherit', 'data-testid': 'code-large'},
                {default: () => ['inline code']},
              ),
            ],
          },
        ),
        h(
          Text,
          {type: 'body', 'data-testid': 'text-body'},
          {
            default: () => [
              'Body text with',
              ' ',
              h(
                Code,
                {size: 'inherit', 'data-testid': 'code-body'},
                {default: () => ['inline code']},
              ),
            ],
          },
        ),
        h(
          Text,
          {type: 'supporting', 'data-testid': 'text-supporting'},
          {
            default: () => [
              'Detail text with',
              ' ',
              h(
                Code,
                {size: 'inherit', 'data-testid': 'code-supporting'},
                {default: () => ['inline code']},
              ),
            ],
          },
        ),
        h(
          Text,
          {type: 'label', 'data-testid': 'text-label'},
          {
            default: () => [
              'Label text with',
              ' ',
              h(
                Code,
                {size: 'inherit', 'data-testid': 'code-label'},
                {default: () => ['inline code']},
              ),
            ],
          },
        ),
      ],
    },
  );

const stories: readonly Fixture[] = [
  {
    name: 'Default',
    props: {
      children: 'const x = 1',
    },
    view: CodeArgs,
    fullscreenArgs: ['children'],
  },
  {name: 'Colors', view: storyView(renderColors), play: codeStoryPlays.Colors},
  {
    name: 'InParagraph',
    title: 'Inline in paragraph',
    view: storyView(renderInParagraph),
  },
  {
    name: 'InstructionalParagraph',
    title: 'Instructional text',
    view: storyView(renderInstructionalParagraph),
  },
  {
    name: 'MixedInline',
    title: 'Mixed with links and emphasis',
    view: storyView(renderMixedInline),
  },
  {
    name: 'VariousContent',
    title: 'Various code content',
    view: storyView(renderVariousContent),
  },
  {
    name: 'LongInlineContent',
    view: storyView(renderLongInlineContent),
    play: codeStoryPlays.LongInlineContent,
  },
  {
    name: 'TextSizes',
    title: 'Across text sizes',
    view: storyView(renderTextSizes),
    play: codeStoryPlays.TextSizes,
  },
];
export default stories;
