// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type PropType} from 'vue';
import {IconButton} from '@syntrofic/core/IconButton';
import {useTranslator} from '@syntrofic/core/i18n';
import {themeProps} from '@syntrofic/core/utils';
import {useMediaPlayerContext} from './MediaPlayerContext';
import {mediaIcon} from './mediaIcons';
import type {MediaControlSize} from './types';

/** Internal volume control button used by MediaVolume. */
export const MediaMuteButton = defineComponent({
  name: 'MediaMuteButton',
  inheritAttrs: false,
  props: {
    size: {type: String as PropType<MediaControlSize>, default: 'md'},
  },
  setup(props, {attrs}) {
    const {state, store} = useMediaPlayerContext('MediaVolume');
    const t = useTranslator();
    return () => {
      const isSilent = state.value.isMuted || state.value.volume === 0;
      const label = t(isSilent ? '@astryx.mediaPlayer.unmute' : '@astryx.mediaPlayer.mute');
      const icon = isSilent ? 'volumeOff' : state.value.volume < 0.5 ? 'volumeLow' : 'volumeHigh';
      return h(IconButton, {
        ...attrs,
        ...themeProps('media-volume-button'),
        class: [themeProps('media-volume-button').class, attrs.class],
        label,
        tooltip: label,
        icon: mediaIcon(icon),
        variant: 'ghost',
        size: props.size,
        onClick: () => store.actions.toggleMuted(),
      });
    };
  },
});
