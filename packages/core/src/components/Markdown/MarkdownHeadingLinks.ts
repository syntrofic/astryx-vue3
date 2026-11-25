// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of @astryxdesign/core@0.7.17 Markdown/plugins/HeadingLinksRenderer.tsx.

import {computed, defineComponent, h} from 'vue';
import {useClipboardCopy} from '../../composables';
import {registerEnglishFallback, useComponentTranslator} from '../../i18n';
import english from '../../i18n/generated-english/Markdown/plugins/HeadingLinksRenderer.generated';
import {Button} from '../Button';
import {Icon} from '../Icon';

registerEnglishFallback(english);

export const MarkdownHeadingLinks = defineComponent({
  name: 'MarkdownHeadingLinks',
  props: {
    headingId: {type: String, required: true},
    headingLabel: {type: String, required: true},
    permalinkUrl: {type: String, required: true},
  },
  setup(props, {slots}) {
    const t = useComponentTranslator();
    const copiedLabel = computed(() => t('@astryx.markdownHeadingLinks.copied'));
    const failedLabel = computed(() => t('@astryx.markdownHeadingLinks.copyFailed'));
    const {copy, isCopied, isFailed} = useClipboardCopy({
      announce: copiedLabel,
      announceFailure: failedLabel,
      resetAfterMs: 1500,
    });

    function handleClick(event: MouseEvent): void {
      if (
        event.button === 0 &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.shiftKey
      ) {
        void copy(new URL(props.permalinkUrl, window.location.href).href);
      }
    }

    return () => {
      const copyLabel = t('@astryx.markdownHeadingLinks.copy', {
        heading: props.headingLabel || props.headingId,
      });
      return h('div', {class: 'astryx-markdown__heading-links-row'}, [
        ...(slots.default?.() ?? []),
        h('span', {class: 'astryx-markdown__heading-links-control-slot'}, [
          h('span', {'aria-hidden': 'true', class: 'astryx-markdown__heading-links-baseline-probe'}, '#'),
          h(Button, {
            type: 'button',
            variant: 'ghost',
            size: 'sm',
            isIconOnly: true,
            class: 'astryx-markdown__heading-links-copy-button',
            label: isFailed.value ? failedLabel.value : isCopied.value ? copiedLabel.value : copyLabel,
            onClick: handleClick,
            icon: h('span', {'aria-hidden': 'true', class: 'astryx-markdown__heading-links-glyph'}, [
              isFailed.value || isCopied.value
                ? h(Icon, {icon: isFailed.value ? 'close' : 'check', size: 'sm', color: 'inherit'})
                : '#',
            ]),
          }),
        ]),
      ]);
    };
  },
});
