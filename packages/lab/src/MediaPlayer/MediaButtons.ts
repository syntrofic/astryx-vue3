// Copyright (c) Meta Platforms, Inc. and affiliates.
import {computed, defineComponent, h, useTemplateRef, type PropType, type SetupContext} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps, type XStyle} from '@syntrofic/core/utils';
import {formatClock, useMediaPlayerContext} from './MediaPlayerContext';
import {mediaIcon} from './mediaIcons';
import type {MediaButtonPartProps, MediaControlSize, MediaPlayButtonProps, MediaTimeProps} from './types';

const buttonProps = {
  size: {type: String as PropType<MediaControlSize>, default: 'md'},
  className: String,
  style: Object as PropType<MediaButtonPartProps['style']>,
  xstyle: [Array, Object] as PropType<XStyle>,
  onClick: Function as PropType<MediaButtonPartProps['onClick']>,
};
type ButtonProps = MediaButtonPartProps & {variant?: MediaPlayButtonProps['variant']};

function exposeButton(expose: SetupContext['expose']) {
  const button = useTemplateRef<InstanceType<typeof IconButton>>('button');
  const el = computed(() => button.value?.el ?? null);
  expose({el, focus: () => el.value?.focus(), blur: () => el.value?.blur()});
  return 'button';
}

function control(target: string, props: ButtonProps, attrs: SetupContext['attrs'], label: string,
  icon: Parameters<typeof mediaIcon>[0], action: () => void, options: {pressed?: boolean; disabled?: boolean} = {}) {
  return h(IconButton, {
    ...attrs, class: [themeProps(target).class, props.className, attrs.class],
    style: [props.style, attrs.style], xstyle: props.xstyle,
    label, tooltip: label, size: props.size, variant: props.variant ?? 'ghost',
    icon: mediaIcon(icon), isDisabled: options.disabled, 'aria-pressed': options.pressed,
    onClick: (event: MouseEvent) => { props.onClick?.(event); if (!event.defaultPrevented) action(); },
  });
}
export const MediaPlayButton = defineComponent({
  name: 'MediaPlayButton', inheritAttrs: false,
  props: {...buttonProps, variant: String as PropType<MediaPlayButtonProps['variant']>},
  setup(props, {attrs, expose}) {
    const ref = exposeButton(expose);
    const {state, store} = useMediaPlayerContext('MediaPlayButton');
    const t = useTranslator();
    return () => {
      const icon = state.value.isEnded ? 'replay' : state.value.isPaused ? 'play' : 'pause';
      return control('media-play-button', props, {...attrs, ref}, t(`@astryx.mediaPlayer.${icon}`), icon, store.actions.togglePaused);
    };
  },
});
export const MediaSeekButton = defineComponent({
  name: 'MediaSeekButton', inheritAttrs: false,
  props: {...buttonProps, offset: {type: Number, required: true}},
  setup(props, {attrs, expose}) {
    const ref = exposeButton(expose);
    const {state, store} = useMediaPlayerContext('MediaSeekButton');
    const t = useTranslator();
    return () => control('media-seek-button', props, {...attrs, ref}, t(props.offset < 0 ? '@astryx.mediaPlayer.skipBack' : '@astryx.mediaPlayer.skipForward',
      {seconds: Math.abs(Math.round(props.offset))}), props.offset < 0 ? 'skipBack' : 'skipForward', () => store.actions.seekBy(props.offset),
    {disabled: !Number.isFinite(state.value.duration) || state.value.duration <= 0});
  },
});
export const MediaCaptionsButton = defineComponent({
  name: 'MediaCaptionsButton', inheritAttrs: false, props: buttonProps,
  setup(props, {attrs, expose}) {
    const ref = exposeButton(expose);
    const {state, store} = useMediaPlayerContext('MediaCaptionsButton');
    const t = useTranslator();
    return () => state.value.textTracks.length ? control('media-captions-button', props, {...attrs, ref}, t('@astryx.mediaPlayer.captions'), 'captions',
      store.actions.toggleCaptions, {pressed: state.value.activeTextTrackId != null}) : null;
  },
});
export const MediaFullscreenButton = defineComponent({
  name: 'MediaFullscreenButton', inheritAttrs: false, props: buttonProps,
  setup(props, {attrs, expose}) {
    const ref = exposeButton(expose);
    const {state, store} = useMediaPlayerContext('MediaFullscreenButton');
    const t = useTranslator();
    return () => state.value.canFullscreen ? control('media-fullscreen-button', props, {...attrs, ref},
      t(state.value.isFullscreen ? '@astryx.mediaPlayer.exitFullscreen' : '@astryx.mediaPlayer.enterFullscreen'),
      state.value.isFullscreen ? 'fullscreenExit' : 'fullscreenEnter', store.actions.toggleFullscreen) : null;
  },
});
export const MediaMuteButton = defineComponent({
  name: 'MediaMuteButton', inheritAttrs: false, props: buttonProps,
  setup(props, {attrs}) {
    const {state, store} = useMediaPlayerContext('MediaVolume');
    const t = useTranslator();
    return () => control('media-volume-button', props, attrs, t(state.value.isMuted ? '@astryx.mediaPlayer.unmute' : '@astryx.mediaPlayer.mute'),
      state.value.isMuted || state.value.volume === 0 ? 'volumeOff' : state.value.volume <= 0.5 ? 'volumeLow' : 'volumeHigh', store.actions.toggleMuted,
      {pressed: state.value.isMuted});
  },
});
export const MediaTime = defineComponent({
  name: 'MediaTime', inheritAttrs: false,
  props: {
    display: {type: String as PropType<MediaTimeProps['display']>, default: 'current-duration'},
    className: String, xstyle: [Array, Object] as PropType<XStyle>, style: Object as PropType<MediaTimeProps['style']>,
  },
  setup(props, {attrs, expose}) {
    const el = useTemplateRef<HTMLSpanElement>('el');
    expose({el});
    const {state, scrubTime} = useMediaPlayerContext('MediaTime');
    const t = useTranslator();
    return () => {
      const duration = state.value.duration;
      const current = scrubTime.value ?? state.value.currentTime;
      const hours = Number.isFinite(duration) && duration >= 3600;
      const clock = (value: number) => formatClock(value, hours);
      let text: string;
      if (duration === Infinity) text = t('@astryx.mediaPlayer.live');
      else if (props.display === 'current') text = clock(current);
      else if (props.display === 'duration') text = clock(duration);
      else if (props.display === 'remaining') {
        text = t('@astryx.mediaPlayer.timeRemaining', {remaining: clock(Math.max(duration - current, 0))});
      } else {
        text = t('@astryx.mediaPlayer.timeReadout', {current: clock(current), duration: clock(duration)});
      }
      const themed = themeProps('media-time', {display: props.display});
      return h('span', {...attrs, ...themed, ref: 'el', dir: 'ltr', class: [themed.class, props.className, attrs.class],
        style: [props.xstyle, props.style, attrs.style]}, text);
    };
  },
});
