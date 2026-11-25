// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type PropType} from 'vue';
import {
  useClickableContainer,
  usePressFeedback,
  Text,
  VisuallyHidden,
  VStack,
} from '@syntrofic/core';
import {
  focusOutlineStyles,
  interactionOverlayStyles,
} from '@syntrofic/core/utils';
import type {Fixture} from './storyCatalog';

const PressableQuote = defineComponent({
  props: {
    label: {type: String, required: true},
    href: String,
    onPress: Function as PropType<() => void>,
  },
  setup(props, {slots}) {
    const container = ref<HTMLElement | null>(null);
    const control = ref<HTMLElement | null>(null);
    const pressable = usePressFeedback();
    const delegated = useClickableContainer(() => ({
      containerRef: container,
      interactiveRef: control,
      href: props.href,
      onClick: props.onPress,
    }));
    return () =>
      h(
        'div',
        {
          ref: container,
          ...pressable,
          ...delegated,
          class: [
            focusOutlineStyles.focusWithin,
            interactionOverlayStyles.backgroundColor,
          ],
          style: {
            display: 'block',
            cursor: 'pointer',
            borderRadius: 'var(--radius-element)',
            borderInlineStart:
              'var(--border-width) solid var(--color-border-emphasized)',
            paddingBlock: 'var(--spacing-2)',
            paddingInline: 'var(--spacing-3)',
          },
        },
        [
          h(VisuallyHidden, null, {
            default: () =>
              props.href == null
                ? h(
                    'button',
                    {ref: control, type: 'button', onClick: props.onPress},
                    props.label,
                  )
                : h('a', {ref: control, href: props.href}, props.label),
          }),
          slots.default?.(),
        ],
      );
  },
});

function quote(hasAgenda: boolean) {
  return h(
    VStack,
    {gap: 1},
    {
      default: () => [
        h(
          Text,
          {type: 'supporting', color: 'secondary'},
          {default: () => 'Replying to Alex'},
        ),
        h(
          Text,
          {type: 'body'},
          {
            default: () =>
              hasAgenda
                ? [
                    'Can we move the review to Thursday? The ',
                    h('a', {href: '#agenda'}, 'agenda'),
                    ' is in the doc.',
                  ]
                : 'Can we move the review to Thursday?',
          },
        ),
      ],
    },
  );
}

const Surface = defineComponent({
  setup() {
    const jumps = ref(0);
    return () =>
      h(
        VStack,
        {gap: 3},
        {
          default: () => [
            h(
              PressableQuote,
              {
                label: 'Jump to the quoted message',
                onPress: () => {
                  jumps.value++;
                },
              },
              {default: () => quote(true)},
            ),
            h(
              Text,
              {type: 'supporting', color: 'secondary'},
              {
                default: () =>
                  jumps.value === 0
                    ? 'Not jumped yet'
                    : `Jumped ${jumps.value}×`,
              },
            ),
          ],
        },
      );
  },
});
const SurfaceLink = defineComponent({
  setup: () => () =>
    h(
      PressableQuote,
      {label: 'Open the quoted message', href: '#message-42'},
      {default: () => quote(false)},
    ),
});

const stories: readonly Fixture[] = [
  {
    name: 'PressableSurface',
    title: 'Pressable surface without Card chrome',
    layout: 'padded',
    view: Surface,
  },
  {
    name: 'PressableSurfaceLink',
    title: 'Pressable surface without Card chrome (link)',
    layout: 'padded',
    view: SurfaceLink,
  },
];
export default stories;
