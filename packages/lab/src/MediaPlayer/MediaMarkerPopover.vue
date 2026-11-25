<!-- Copyright (c) Meta Platforms, Inc. and affiliates. -->
<script lang="ts">
import {defineComponent, h, inject, onBeforeUnmount, type PropType} from 'vue';
import {Popover} from '@syntrofic/core/Popover';
import {Theme, ThemeContextKey} from '@syntrofic/core/theme';
import {focusOutlineProps} from '@syntrofic/core/utils';
import {MARKER_CONTENT_ATTRIBUTE} from './MediaPlayerContext';
import type {MediaTimelineMarker} from './types';

export default defineComponent({
  props: {
    marker: {type: Object as PropType<MediaTimelineMarker>, required: true},
    x: {type: Number, required: true},
  },
  emits: {
    press: () => true,
    openChange: (_open: boolean) => true,
  },
  setup(props, {emit}) {
    const pageTheme = inject(ThemeContextKey, null);
    const focus = focusOutlineProps.focusVisible(
      'astryx-media-time-slider__marker-button',
    );
    let open = false;

    function changeOpen(next: boolean) {
      if (open === next) return;
      open = next;
      emit('openChange', next);
    }

    onBeforeUnmount(() => changeOpen(false));

    function renderPopover() {
      const marker = props.marker;
      return h(
        Popover,
        {
          label: marker.label,
          width: 360,
          placement: 'above',
          alignment: 'center',
          padding: 0,
          onOpenChange: changeOpen,
        },
        {
          default: () =>
            h(
              'button',
              {
                ...focus,
                type: 'button',
                'data-media-marker': '',
                'aria-label': marker.label,
                onClick: () => emit('press'),
              },
              h('span', {
                class: 'astryx-media-time-slider__marker-dot',
                'aria-hidden': 'true',
              }),
            ),
          content: () =>
            h(
              'div',
              {
                [MARKER_CONTENT_ATTRIBUTE]: '',
                class: 'astryx-media-time-slider__marker-content',
              },
              [marker.content],
            ),
        },
      );
    }

    return () =>
      h(
        'div',
        {
          class: 'astryx-media-time-slider__marker',
          style: {left: `${props.x}px`},
        },
        pageTheme?.value
          ? [
              h(
                Theme,
                {theme: pageTheme.value.theme, mode: pageTheme.value.mode},
                {default: renderPopover},
              ),
            ]
          : [renderPopover()],
      );
  },
});
</script>
