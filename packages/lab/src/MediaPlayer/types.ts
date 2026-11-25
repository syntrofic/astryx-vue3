// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {CSSProperties, VNodeChild} from 'vue';
import type {IconButtonProps} from '@syntrofic/core/IconButton';
import type {XStyle} from '@syntrofic/core/utils';
import type {MediaPlayerError} from './mediaStore';

export interface MediaSurfaceProps {
  xstyle?: XStyle;
  className?: string;
  style?: CSSProperties;
}
export interface MediaPlayerProps extends MediaSurfaceProps {
  label: string;
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  onError?: (error: MediaPlayerError) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  onPointerMove?: (event: PointerEvent) => void;
  onPointerDown?: (event: PointerEvent) => void;
  onPointerLeave?: (event: PointerEvent) => void;
  onFocus?: (event: FocusEvent) => void;
  onBlur?: (event: FocusEvent) => void;
}
interface MediaElementProps extends MediaSurfaceProps {
  src?: string;
  preload?: 'none' | 'metadata' | 'auto';
  crossOrigin?: 'anonymous' | 'use-credentials';
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
}
export interface MediaPlayerVideoElementProps extends MediaElementProps {
  kind: 'video';
  poster?: string;
  playsInline?: boolean;
  width?: string | number;
  height?: string | number;
  disablePictureInPicture?: boolean;
  disableRemotePlayback?: boolean;
}
export interface MediaPlayerAudioElementProps extends MediaElementProps {kind: 'audio'}
export type MediaPlayerElementProps = MediaPlayerAudioElementProps | MediaPlayerVideoElementProps;
export type MediaControlSize = 'sm' | 'md' | 'lg';
export interface MediaButtonPartProps extends MediaSurfaceProps {
  size?: MediaControlSize;
  onClick?: (event: MouseEvent) => void;
}
export interface MediaPlayButtonProps extends MediaButtonPartProps {variant?: IconButtonProps['variant']}
export interface MediaSeekButtonProps extends MediaButtonPartProps {offset: number}
export type MediaSliderPlacement = 'start' | 'end';
export interface MediaVolumeProps extends MediaSurfaceProps {size?: MediaControlSize; hasSlider?: boolean; sliderPlacement?: MediaSliderPlacement}
export interface MediaTimelineChapter {start: number; title: string}
export interface MediaTimelineMarker {time: number; label: string; content?: VNodeChild}
export interface MediaTimeSliderProps extends MediaSurfaceProps {
  chapters?: readonly MediaTimelineChapter[];
  markers?: readonly MediaTimelineMarker[];
}
export interface MediaTimeProps extends MediaSurfaceProps {display?: 'current' | 'duration' | 'remaining' | 'current-duration'}
export interface MediaPlaybackRateProps extends MediaSurfaceProps {
  variant?: 'slider' | 'menu';
  rates?: readonly number[];
  size?: MediaControlSize;
  sliderPlacement?: MediaSliderPlacement;
}
export interface VideoPlayerCaptionTrack {
  src: string;
  label: string;
  language: string;
  kind?: 'captions' | 'subtitles';
  isDefault?: boolean;
}
export interface VideoPlayerProps extends MediaPlayerProps, MediaTimeSliderProps {
  src: string;
  poster?: string;
  captions?: readonly VideoPlayerCaptionTrack[];
  aspectRatio?: number;
  hasAutoPlay?: boolean;
  isLooping?: boolean;
  preload?: MediaElementProps['preload'];
  crossOrigin?: MediaElementProps['crossOrigin'];
}
export interface AudioPlayerProps extends Omit<MediaPlayerProps, 'label'>, MediaTimeSliderProps {
  src: string;
  title: string;
  subtitle?: string;
  artworkSrc?: string;
  artwork?: VNodeChild;
  artworkAspectRatio?: number;
  label?: string;
  skipBackSeconds?: number;
  skipForwardSeconds?: number;
  preload?: MediaElementProps['preload'];
  crossOrigin?: MediaElementProps['crossOrigin'];
  onPreviousTrack?: () => void;
  onNextTrack?: () => void;
}
