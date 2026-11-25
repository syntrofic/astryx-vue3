// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type PropType, type VNodeChild} from 'vue';
import {Citation, type CitationProps} from '@syntrofic/core/Citation';
import {Icon} from '@syntrofic/core/Icon';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const renderInASentence = () =>
  h('p', {style: {maxWidth: '520px', margin: 0}}, [
    'Hooks let a function component hold state',
    ' ',
    h(Citation, {
      source: {title: 'React Documentation', url: 'https://react.dev'},
      number: 1,
    }),
    ' ',
    'and subscribe to outside data',
    ' ',
    h(Citation, {
      source: {
        title: 'Documentation',
        url: 'https://example.com',
        icon: h(Icon, {icon: 'externalLink', size: 'sm'}),
      },
      number: 2,
    }),
    ', as the guide explains',
    h(Citation, {
      source: {
        title: 'TypeScript Handbook',
        url: 'https://typescriptlang.org',
      },
      number: 3,
      variant: 'number',
    }),
    '.',
  ]);

const renderVariants = () =>
  h(
    'div',
    {
      style: {
        display: 'flex',
        gap: '12px',
        alignItems: 'center',
        flexWrap: 'wrap',
      },
    },
    [
      h(Citation, {
        source: {title: 'React Docs', url: 'https://react.dev'},
        number: 1,
        variant: 'label',
      }),
      h(Citation, {
        source: {title: 'TypeScript', url: 'https://typescriptlang.org'},
        number: 2,
        variant: 'number',
      }),
      h(Citation, {
        source: {
          title: 'GitHub',
          url: 'https://github.com',
          icon: 'https://github.githubassets.com/favicons/favicon.svg',
        },
        number: 3,
        variant: 'label',
      }),
      h(Citation, {
        source: {
          title:
            'A very long source title that should be truncated with ellipsis',
        },
        number: 4,
        variant: 'label',
      }),
    ],
  );

const CitationWithNodeIcon = defineComponent({
  props: {
    source: {type: Object as PropType<CitationProps['source']>, required: true},
    number: {type: Number, required: true},
    variant: {
      type: String as PropType<CitationProps['variant']>,
      default: 'label',
    },
  },
  setup(props) {
    return () =>
      h(Citation, {
        ...props,
        source: {
          ...props.source,
          icon: h(Icon, {icon: 'externalLink', size: 'sm'}),
        },
      });
  },
});

const citationControls = {
  argOptions: {variant: ['label', 'number']},
  fullscreenArgs: ['number'],
} satisfies Partial<Fixture>;

const stories: readonly Fixture[] = [
  {
    name: 'Label',
    props: {
      source: {title: 'React Documentation', url: 'https://react.dev'},
      number: 1,
      variant: 'label',
    },
    view: Citation,
    ...citationControls,
  },
  {
    name: 'Number',
    props: {
      source: {title: 'TypeScript Handbook', url: 'https://typescriptlang.org'},
      number: 2,
      variant: 'number',
    },
    view: Citation,
    ...citationControls,
  },
  {
    name: 'WithIcon',
    props: {
      source: {
        title: 'GitHub',
        url: 'https://github.com',
        icon: 'https://github.githubassets.com/favicons/favicon.svg',
      },
      number: 3,
      variant: 'label',
    },
    view: Citation,
    ...citationControls,
  },
  {
    name: 'WithImageSrc',
    props: {
      source: {
        title: 'GitHub',
        url: 'https://github.com',
        src: 'https://github.githubassets.com/favicons/favicon.svg',
      },
      number: 3,
      variant: 'label',
    },
    view: Citation,
    ...citationControls,
  },
  {
    name: 'WithNodeIcon',
    props: {
      source: {
        title: 'Documentation',
        url: 'https://example.com',
      },
      number: 3,
      variant: 'label',
    },
    view: CitationWithNodeIcon,
    ...citationControls,
  },
  {
    name: 'NoLink',
    props: {
      source: {title: 'Internal reference'},
      number: 4,
      variant: 'label',
    },
    view: Citation,
    ...citationControls,
  },
  {name: 'InASentence', view: storyView(renderInASentence)},
  {name: 'Variants', view: storyView(renderVariants)},
];
export default stories;
