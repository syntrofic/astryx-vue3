// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, onMounted, onBeforeUnmount, ref, type VNodeChild} from 'vue';
import {HStack, VStack} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import {MediaTheme} from '@syntrofic/core/theme';
import {
  AudioPlayer, CommentThread, MediaPlaybackRate, MediaPlayer, MediaPlayerElement, MediaPlayButton,
  MediaTime, MediaTimeSlider, MediaVolume, VideoPlayer, useMediaPlaybackTime, useMediaPlayer, type VideoPlayerProps,
} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';
import './mediaPlayerStory.css';

// CC0 sample media.
const VIDEO_SRC =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm';
const AUDIO_SRC =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3';
const ARTWORK_SRC =
  'https://interactive-examples.mdn.mozilla.net/media/cc0-images/grapefruit-slice-332-332.jpg';

const CAPTIONS_VTT = `WEBVTT

00:00.000 --> 00:02.500
A bee lands on a pink flower.

00:02.500 --> 00:05.000
It gathers pollen and flies away.
`;

const CHAPTERS = [
  {start: 0, title: 'Arrival'},
  {start: 1.6, title: 'Pollen'},
  {start: 3.4, title: 'Take-off'},
];

const VIEWER = {id: 'sam', name: 'Sam Lee'};
const ANA = {id: 'ana', name: 'Ana Ruiz'};
const LIN = {id: 'lin', name: 'Lin Park'};
const MIRA = {id: 'mira', name: 'Mira Chen'};

const COMMENT_THREADS = [
  {
    time: 0.8,
    thread: {
      id: 'c1',
      author: ANA,
      body: 'Love the light here.',
      createdAt: '2026-11-04T17:02:00Z',
      replies: [
        {
          id: 'c1-r1',
          author: LIN,
          body: 'Same. Can we keep this take?',
          createdAt: '2026-11-04T17:10:00Z',
        },
      ],
    },
  },
  {
    time: 2.2,
    thread: {
      id: 'c2',
      author: LIN,
      body: 'Can we hold on this for a beat longer?',
      createdAt: '2026-11-04T17:05:00Z',
    },
  },
  {
    time: 3.9,
    thread: {
      id: 'c3',
      author: MIRA,
      body: 'Cut before the blur.',
      createdAt: '2026-11-04T17:20:00Z',
      isUnread: true,
    },
  },
];

const clips = ['Bee on a flower', 'Second clip', 'Third clip'];
const base = {src: VIDEO_SRC, label: 'Bee on a flower'};
const chapters = CHAPTERS;
const markers = COMMENT_THREADS.map(({time, thread}) => ({
  time, label: `${thread.author.name}: ${thread.body}`, content: h(CommentThread, {comment: thread, currentUser: VIEWER}),
}));
const noop = () => {};

function progressLine(fraction: number) {
  return h('div', {class: 'astryx-story-media__line'}, [
    h('div', {style: {width: `${Math.min(1, Math.max(0, fraction)) * 100}%`}}),
  ]);
}
const HoverProgress = defineComponent({
  setup() {
    const player = useMediaPlayer();
    const time = useMediaPlaybackTime();
    return () => h('div', {class: 'astryx-story-media__hover-line', 'aria-hidden': true}, [
      progressLine(player.state.duration > 0 ? time.value / player.state.duration : 0),
    ]);
  },
});
const FeedStepper = defineComponent({
  props: {index: {type: Number, required: true}},
  setup(props) {
    const player = useMediaPlayer();
    const time = useMediaPlaybackTime();
    return () => {
      const fraction = player.state.duration > 0 ? time.value / player.state.duration : 0;
      return h('div', {class: 'astryx-story-media__stepper', 'aria-hidden': true}, clips.map((title, i) =>
        h('div', {key: title}, [progressLine(i < props.index ? 1 : i === props.index ? fraction : 0)])));
    };
  },
});
const Elapsed = defineComponent({
  setup() {
    const player = useMediaPlayer();
    return () => h(Text, {type: 'supporting', color: 'secondary'}, {
      default: () => `${Math.round((player.state.duration > 0 ? player.state.currentTime / player.state.duration : 0) * 100)}%`,
    });
  },
});

function fixture(name: string, setup: (args: Record<string, unknown>) => () => VNodeChild, props?: Record<string, unknown>): Fixture {
  const controls = props ? {
    props: {hasAutoPlay: false, isLooping: false, preload: 'metadata', ...props},
    argOptions: {preload: ['none', 'metadata', 'auto']},
    fullscreenArgs: ['src', 'label', 'hasAutoPlay', 'isLooping'],
  } : {};
  return {name, layout: 'centered', ...controls, view: defineComponent({
    name: `MediaPlayerStory${name}`, inheritAttrs: false,
    setup(_, {attrs}) {
      const render = setup(attrs);
      return () => h('div', {style: {width: '720px', maxWidth: '100%'}}, [render()]);
    },
  })};
}
function video(name: string, props: Partial<VideoPlayerProps> = {}) {
  return fixture(name, args => () => h(VideoPlayer, {...base, ...props, ...args}), {...base, ...props});
}
function captions(name: string, small = false) {
  return fixture(name, args => {
    const url = ref<string | null>(null);
    onMounted(() => { url.value = URL.createObjectURL(new Blob([CAPTIONS_VTT], {type: 'text/vtt'})); });
    onBeforeUnmount(() => { if (url.value) URL.revokeObjectURL(url.value); });
    return () => {
      if (!url.value) return h('div');
      const player = h(VideoPlayer, {...base, ...args, captions: [
        {src: url.value, label: 'English', language: 'en', isDefault: !small},
      ]});
      return small ? h('div', {style: {width: '240px', maxWidth: '100%'}}, [player]) : player;
    };
  }, base);
}
function audio(name: string, artwork = false, wide = false) {
  return fixture(name, () => () => h(AudioPlayer, {
    src: AUDIO_SRC, title: 'Designing for every screen', subtitle: 'The Interface Show · Episode 12',
    artworkSrc: artwork ? ARTWORK_SRC : undefined, artworkAspectRatio: wide ? 16 / 9 : 1,
    onPreviousTrack: wide ? undefined : noop, onNextTrack: wide ? undefined : noop,
  }));
}
const stories: readonly Fixture[] = [
  video('Video'),
  captions('SmallPlayer', true),
  captions('VideoWithCaptions'),
  video('MutedAutoplayLoop', {hasAutoPlay: true, isLooping: true}),
  fixture('RightToLeft', args => () => h('div', {dir: 'rtl'}, [
    h(VStack, {gap: 2}, {default: () => [
      h(Text, {type: 'supporting', color: 'secondary'}, () => 'The page reads right to left; the timeline still runs left to right'),
      h(VideoPlayer, {...base, ...args}),
    ]}),
  ]), base),
  audio('Audio'),
  audio('AudioWithArtwork', true),
  audio('AudioWithWideArtwork', true, true),
  fixture('CustomLayout', () => () => h(MediaPlayer, {label: 'Voice memo'}, {default: () => [
    h(MediaPlayerElement, {kind: 'audio', src: AUDIO_SRC}),
    h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
      h(MediaPlayButton), h(MediaTimeSlider), h(MediaTime, {display: 'remaining'}), h(Elapsed),
      h(MediaPlaybackRate, {variant: 'menu'}), h(MediaVolume),
    ]}),
  ]})),
  video('Chapters', {chapters}),
  fixture('CommentMarkers', args => () => h(VideoPlayer, {...base, ...args, markers}), base),
  video('BufferedRange', {preload: 'auto'}),
  fixture('ProgressTicker', () => () => h(MediaPlayer, {label: 'Bee on a flower', class: 'astryx-story-media__ticker'}, {
    default: () => [
      h(MediaPlayerElement, {kind: 'video', src: VIDEO_SRC, autoPlay: true, muted: true, loop: true, playsInline: true}),
      h(HoverProgress),
    ],
  })),
  fixture('FeedClip', () => {
    const index = ref(0);
    return () => h(MediaPlayer, {
      key: index.value, label: clips[index.value], class: 'astryx-story-media__feed',
      onEnded: () => { index.value = (index.value + 1) % clips.length; },
    }, {default: () => [
      h(MediaPlayerElement, {kind: 'video', src: VIDEO_SRC, autoPlay: true, muted: true, playsInline: true}),
      h(FeedStepper, {index: index.value}),
      h(MediaTheme, {mode: 'dark'}, {default: () => h(MediaVolume, {hasSlider: false, class: 'astryx-story-media__mute'})}),
    ]});
  }),
];
export default stories;
