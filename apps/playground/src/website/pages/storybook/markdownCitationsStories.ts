// Copyright (c) Meta Platforms, Inc. and affiliates.
import {
  defineComponent,
  h,
  onMounted,
  onUnmounted,
  ref,
} from 'vue';
import {Markdown} from '@syntrofic/core/Markdown';
import type {MarkdownSource} from '@syntrofic/core/Markdown';
import {Button} from '@syntrofic/core/Button';
import type {Fixture} from './storyCatalog';

const SEARCH_SOURCES: Record<string, MarkdownSource> = {
  abc1: {
    title: 'Tokyo - Wikipedia',
    url: 'https://en.wikipedia.org/wiki/Tokyo',
    icon: 'https://en.wikipedia.org/favicon.ico',
  },
  def2: {
    title: 'Japan Statistics Bureau - Population',
    url: 'https://www.stat.go.jp/english/',
  },
  ghi3: {
    title: 'World Population Review',
    url: 'https://worldpopulationreview.com/world-cities/tokyo-population',
  },
  jkl4: {
    title: 'Reuters — Tokyo GDP',
    url: 'https://www.reuters.com/markets/',
    icon: 'https://www.reuters.com/favicon.ico',
  },
  mno5: {
    title: 'UN Urbanization Prospects',
    url: 'https://population.un.org/wup/',
  },
};

const BRACKET_MD = [
  '## Tokyo Overview',
  '',
  'Tokyo is the capital of Japan with a population of over 14 million[abc1].',
  "It's the most populous metropolitan area in the world[def2][ghi3].",
  '',
  '### Economy',
  '',
  "Tokyo's GDP exceeds $1.9 trillion, making it the largest city economy globally[jkl4].",
  'The metropolitan area is expected to remain the most populous urban agglomeration through 2035[mno5].',
  '',
  '### Key Facts',
  '',
  '- Population: 13.96 million (city proper)[abc1]',
  '- Metro area: 37.4 million[def2]',
  '- GDP: $1.93 trillion[jkl4]',
  '',
  'For more details, see the [full Wikipedia article](https://en.wikipedia.org/wiki/Tokyo).',
].join('\n');

const FULLWIDTH_MD = [
  '## Search Results',
  '',
  'Tokyo has a population of over 14 million\u3010abc1\u3011.',
  'The greater Tokyo area houses 37 million people\u3010def2\u3011\u3010ghi3\u3011.',
  '',
  "The city's economy is the largest in the world\u3010jkl4\u3011,",
  'and urbanization trends suggest continued growth\u3010mno5\u3011.',
].join('\n');

const STREAMING_CITATION_MD = [
  '## AI Research Summary',
  '',
  'Large language models have shown remarkable capabilities in recent years[abc1].',
  'Scaling laws suggest continued improvement with more compute[def2].',
  '',
  '### Key Findings',
  '',
  '- Models above 100B parameters show emergent abilities[ghi3]',
  '- Fine-tuning remains critical for task-specific performance[jkl4]',
  '- Safety alignment is an active area of research[mno5]',
  '',
  'These results have broad implications for the field.',
].join('\n');

const StreamingView = defineComponent({
  setup() {
    const text = STREAMING_CITATION_MD;
    const charIndex = ref(0);
    const isStreaming = ref(true);
    const key = ref(0);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const advance = () => {
      if (charIndex.value >= text.length) {
        isStreaming.value = false;
        return;
      }
      const count = Math.floor(Math.random() * 8) + 2;
      timer = setTimeout(
        () => {
          charIndex.value = Math.min(charIndex.value + count, text.length);
          advance();
        },
        30 + Math.random() * 60,
      );
    };
    const replay = () => {
      clearTimeout(timer);
      charIndex.value = 0;
      isStreaming.value = true;
      key.value++;
      advance();
    };
    onMounted(advance);
    onUnmounted(() => clearTimeout(timer));
    return () => {
      return h('div', null, [
        h(
          'div',
          {
            style: {
              marginBlockEnd: '12px',
              display: 'flex',
              gap: '8px',
              alignItems: 'center',
            },
          },
          [
            h(Button, {
              label: 'Replay',
              variant: 'secondary',
              size: 'sm',
              onClick: replay,
              isDisabled: isStreaming.value,
            }),
            h(
              'span',
              {style: {fontSize: '12px', color: 'var(--color-text-secondary)'}},
              [
                isStreaming.value
                  ? `Streaming... ${charIndex.value}/${text.length}`
                  : 'Complete',
              ],
            ),
          ],
        ),
        h(Markdown, {
          key: key.value,
          isStreaming: isStreaming.value,
          density: 'compact',
          headingLevelStart: 3,
          sources: SEARCH_SOURCES,
          children: text.slice(0, charIndex.value),
        }),
      ]);
    };
  },
});

const citationControls = {
  argOptions: {density: ['default', 'compact'], headingLevelStart: [1, 2, 3, 4, 5, 6]},
  fullscreenArgs: ['children'],
} satisfies Partial<Fixture>;

const stories: readonly Fixture[] = [
  {
    name: 'BracketNotation',
    ...citationControls,
    title: 'Bracket [id]',
    props: {
      children: BRACKET_MD,
      sources: SEARCH_SOURCES,
      density: 'compact',
      headingLevelStart: 3,
    },
    view: Markdown,
  },
  {
    name: 'FullwidthNotation',
    ...citationControls,
    title: 'Fullwidth \u3010id\u3011',
    props: {
      children: FULLWIDTH_MD,
      sources: SEARCH_SOURCES,
      density: 'compact',
      headingLevelStart: 3,
    },
    view: Markdown,
  },
  {
    name: 'NoCitations',
    ...citationControls,
    title: 'No Sources (passthrough)',
    props: {
      children:
        'Text with [abc1] bracket markers but no sources prop.\n\nThey render as plain text.',
      density: 'default',
      headingLevelStart: 1,
    },
    view: Markdown,
  },
  {name: 'StreamingWithCitations', title: 'Streaming', view: StreamingView},
];
export default stories;
