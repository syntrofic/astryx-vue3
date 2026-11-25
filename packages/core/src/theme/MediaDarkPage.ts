// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, defineComponent, inject, provide, type PropType, type Ref} from 'vue';
import {createSharedContext} from '../utils/sharedContext';
import type {MediaSide} from './invertedSurfaceSide';

const mediaDarkPageKey = createSharedContext<Ref<MediaSide | null> | null>('MediaDarkPageContext', 1, null).key;

/** Names the side a surface draws on a dark page. */
export const MediaDarkPage = defineComponent({
  name: 'AstryxMediaDarkPage',
  inheritAttrs: false,
  props: {side: {type: String as PropType<MediaSide | null>, default: null}},
  setup(props, {slots}) {
    provide(mediaDarkPageKey, computed(() => props.side));
    return () => slots.default?.();
  },
});

export function useMediaDarkPageSide(): Ref<MediaSide | null> | null {
  return inject(mediaDarkPageKey, null);
}
