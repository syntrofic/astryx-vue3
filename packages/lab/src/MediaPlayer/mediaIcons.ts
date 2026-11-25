// Copyright (c) Meta Platforms, Inc. and affiliates.
// Glyph paths from the pinned MediaPlayer Lucide fallbacks (ISC).
import {defineComponent, h, type PropType, type VNode} from 'vue';
import {getExtendedIcon, Icon} from '@syntrofic/core/Icon';
import {useThemeName} from '@syntrofic/core/theme';

export const MEDIA_ICON_KEYS = {
  play: 'media:play',
  pause: 'media:pause',
  replay: 'media:replay',
  skipBack: 'media:skip-back',
  skipForward: 'media:skip-forward',
  volumeHigh: 'media:volume-high',
  volumeLow: 'media:volume-low',
  volumeOff: 'media:volume-off',
  fullscreenEnter: 'media:fullscreen-enter',
  fullscreenExit: 'media:fullscreen-exit',
  captions: 'media:captions',
  previousTrack: 'media:previous-track',
  nextTrack: 'media:next-track',
  audioFile: 'media:audio-file',
} as const;

export type MediaIconName = keyof typeof MEDIA_ICON_KEYS;

const glyphProps = {
  xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: '1em', height: '1em',
  fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round',
  'stroke-linejoin': 'round', 'aria-hidden': true,
};
const drawing = (children: VNode[]) => h('svg', glyphProps, children);
const drawings: Record<MediaIconName, () => VNode> = {
  play: () => drawing([
    h('path', {"d": "M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}),
  ]),
  pause: () => drawing([
    h('rect', {"x": "14", "y": "3", "width": "5", "height": "18", "rx": "1"}),
    h('rect', {"x": "5", "y": "3", "width": "5", "height": "18", "rx": "1"}),
  ]),
  replay: () => drawing([
    h('path', {"d": "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}),
    h('path', {"d": "M3 3v5h5"}),
  ]),
  skipBack: () => drawing([
    h('path', {"d": "M12 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 12 18z"}),
    h('path', {"d": "M22 6a2 2 0 0 0-3.414-1.414l-6 6a2 2 0 0 0 0 2.828l6 6A2 2 0 0 0 22 18z"}),
  ]),
  skipForward: () => drawing([
    h('path', {"d": "M12 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 12 18z"}),
    h('path', {"d": "M2 6a2 2 0 0 1 3.414-1.414l6 6a2 2 0 0 1 0 2.828l-6 6A2 2 0 0 1 2 18z"}),
  ]),
  volumeHigh: () => drawing([
    h('path', {"d": "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}),
    h('path', {"d": "M16 9a5 5 0 0 1 0 6"}),
    h('path', {"d": "M19.364 18.364a9 9 0 0 0 0-12.728"}),
  ]),
  volumeLow: () => drawing([
    h('path', {"d": "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}),
    h('path', {"d": "M16 9a5 5 0 0 1 0 6"}),
  ]),
  volumeOff: () => drawing([
    h('path', {"d": "M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"}),
    h('line', {"x1": "22", "x2": "16", "y1": "9", "y2": "15"}),
    h('line', {"x1": "16", "x2": "22", "y1": "9", "y2": "15"}),
  ]),
  fullscreenEnter: () => drawing([
    h('path', {"d": "M8 3H5a2 2 0 0 0-2 2v3"}),
    h('path', {"d": "M21 8V5a2 2 0 0 0-2-2h-3"}),
    h('path', {"d": "M3 16v3a2 2 0 0 0 2 2h3"}),
    h('path', {"d": "M16 21h3a2 2 0 0 0 2-2v-3"}),
  ]),
  fullscreenExit: () => drawing([
    h('path', {"d": "M8 3v3a2 2 0 0 1-2 2H3"}),
    h('path', {"d": "M21 8h-3a2 2 0 0 1-2-2V3"}),
    h('path', {"d": "M3 16h3a2 2 0 0 1 2 2v3"}),
    h('path', {"d": "M16 21v-3a2 2 0 0 1 2-2h3"}),
  ]),
  captions: () => drawing([
    h('rect', {"width": "18", "height": "14", "x": "3", "y": "5", "rx": "2", "ry": "2"}),
    h('path', {"d": "M7 15h4M15 15h2M7 11h2M13 11h4"}),
  ]),
  previousTrack: () => drawing([
    h('path', {"d": "M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z"}),
    h('path', {"d": "M3 20V4"}),
  ]),
  nextTrack: () => drawing([
    h('path', {"d": "M21 4v16"}),
    h('path', {"d": "M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"}),
  ]),
  audioFile: () => drawing([
    h('path', {"d": "M11.65 22H18a2 2 0 0 0 2-2V8a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 14 2H6a2 2 0 0 0-2 2v10.35"}),
    h('path', {"d": "M14 2v5a1 1 0 0 0 1 1h5"}),
    h('path', {"d": "M8 20v-7l3 1.474"}),
    h('circle', {"cx": "6", "cy": "20", "r": "2"}),
  ]),
};

const MediaGlyph = defineComponent({
  props: {name: {type: String as PropType<MediaIconName>, required: true}},
  setup(props) {
    const theme = useThemeName();
    return () => {
      const fallback = drawings[props.name]();
      const override = getExtendedIcon(MEDIA_ICON_KEYS[props.name], fallback, theme.value);
      return override === fallback ? fallback : h(Icon, {icon: MEDIA_ICON_KEYS[props.name]});
    };
  },
});

export const mediaIcon = (name: MediaIconName) => h(MediaGlyph, {name});
