// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref} from 'vue';
import {useLinkify} from '@syntrofic/core/Link';
import {Text} from '@syntrofic/core/Text';
import {Stack} from '@syntrofic/core/Stack';
import {TextInput} from '@syntrofic/core/TextInput';
import type {Fixture} from './storyCatalog';
const patterns = [
  {
    pattern: /\bT(\d+)\b/g,
    href: (m: RegExpMatchArray) => `https://tasks.example.com/${m[1]}`,
    isExternal: true,
  },
  {
    pattern: /\bD(\d+)\b/g,
    href: (m: RegExpMatchArray) => `https://phabricator.example.com/${m[0]}`,
    isExternal: true,
  },
];

function preview(nodes: ReturnType<typeof useLinkify>) {
  return h(
    'div',
    {
      style: {
        padding: '16px',
        borderRadius: '8px',
        background: 'var(--color-background-muted, #f5f5f5)',
        minHeight: '40px',
      },
    },
    [h(Text, {type: 'body'}, {default: () => nodes})],
  );
}

const LinkifyDemo = defineComponent({
  props: {
    text: {type: String, default: ''},
    hasBuiltins: Boolean,
    hasTaskPattern: Boolean,
    hasDiffPattern: Boolean,
  },
  setup(props) {
    return () => {
      const nodes = useLinkify(props.text, {
        patterns: patterns.filter((_, i) =>
          i === 0 ? props.hasTaskPattern : props.hasDiffPattern,
        ),
        hasBuiltins: props.hasBuiltins,
      });
      return h(
        Stack,
        {gap: 4},
        {
          default: () => [
            preview(nodes),
            h(
              Text,
              {type: 'supporting', color: 'secondary'},
              {
                default: () =>
                  `${nodes.length} node${nodes.length !== 1 ? 's' : ''} rendered`,
              },
            ),
          ],
        },
      );
    };
  },
});

const Interactive = defineComponent({
  setup() {
    const text = ref(
      'Check T12345, visit https://react.dev, or email hi@example.com',
    );
    return () =>
      h(
        Stack,
        {gap: 4},
        {
          default: () => [
            h(TextInput, {
              label: 'Enter text to linkify',
              value: text.value,
              onChange: (value) => {
                text.value = value;
              },
            }),
            preview(useLinkify(text.value, {patterns})),
          ],
        },
      );
  },
});

const stories: readonly Fixture[] = [
  {
    name: 'URLs',
    props: {
      text: 'Check out https://react.dev and also https://github.com/facebook/react for the source.',
      hasBuiltins: true,
      hasTaskPattern: false,
      hasDiffPattern: false,
    },
    view: LinkifyDemo,
  },
  {
    name: 'Emails',
    props: {
      text: 'Contact us at support@example.com or sales@example.com for help.',
      hasBuiltins: true,
      hasTaskPattern: false,
      hasDiffPattern: false,
    },
    view: LinkifyDemo,
  },
  {
    name: 'CustomPatterns',
    title: 'Custom patterns (T/D numbers)',
    props: {
      text: 'Fixed in T123456 and D789012. Also see T999.',
      hasBuiltins: true,
      hasTaskPattern: true,
      hasDiffPattern: true,
    },
    view: LinkifyDemo,
  },
  {
    name: 'MixedContent',
    props: {
      text: 'See T123456 for the task. The fix is in D789012. Docs at https://example.com/docs. Questions? Email team@example.com.',
      hasBuiltins: true,
      hasTaskPattern: true,
      hasDiffPattern: true,
    },
    view: LinkifyDemo,
  },
  {
    name: 'PlainText',
    title: 'Plain text (no links)',
    props: {
      text: 'This is just regular text with no links, emails, or patterns to match.',
      hasBuiltins: true,
      hasTaskPattern: false,
      hasDiffPattern: false,
    },
    view: LinkifyDemo,
  },
  {
    name: 'BuiltinsDisabled',
    title: 'Builtins disabled (custom only)',
    props: {
      text: 'T123 is a task. https://example.com is a URL that should NOT become a link.',
      hasBuiltins: false,
      hasTaskPattern: true,
      hasDiffPattern: false,
    },
    view: LinkifyDemo,
  },
  {name: 'Interactive', view: Interactive},
];
const fullscreenArgs = ['text', 'hasBuiltins', 'hasTaskPattern', 'hasDiffPattern'] as const;
export default stories.map(story => story.view === LinkifyDemo ? {...story, fullscreenArgs} : story);
