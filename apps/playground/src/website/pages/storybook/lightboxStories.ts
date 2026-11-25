// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref, type PropType, type VNode} from 'vue';
import {Lightbox, useLightbox, type LightboxMedia} from '@syntrofic/core/Lightbox';
import beach from './lightboxAssets/sample-beach-1200x800.svg?no-inline';
import city from './lightboxAssets/sample-city-1200x800.svg?no-inline';
import forest from './lightboxAssets/sample-forest-1200x800.svg?no-inline';
import lake from './lightboxAssets/sample-lake-1200x800.svg?no-inline';
import {captionCases, galleryCaptionMedia, longCaption} from './lightboxCaptionStories';
import {StoryFrame} from './storySecondDocument';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

const forestPath: LightboxMedia = {src: forest, alt: 'Forest path'};
const mountainLake: LightboxMedia = {src: lake, alt: 'Mountain lake'};
const forestWithCaption: LightboxMedia = {...forestPath, caption: 'A winding path through the forest'};
const beachSunset: LightboxMedia = {src: beach, alt: 'Beach sunset', caption: 'Golden hour at the beach'};
const citySkyline: LightboxMedia = {src: city, alt: 'City skyline'};
const galleryMedia = [forestWithCaption, mountainLake, beachSunset, citySkyline];
const captionMedia = [
  {...forestWithCaption, caption: longCaption},
  {...mountainLake, caption: 'Morning fog lifting off the lake, seen from the old stone bridge'},
  citySkyline,
  {...beachSunset, caption: 'Golden hour'},
];
const captionMediaText = JSON.stringify(captionMedia);
function parseCaptionMedia(value: unknown): LightboxMedia[] {
  if (typeof value !== 'string' || value === captionMediaText) return captionMedia;
  try {
    const media: unknown = JSON.parse(value);
    if (Array.isArray(media) && media.length && media.every(item =>
      item && typeof item.src === 'string' && typeof item.alt === 'string' &&
      (item.caption === undefined || typeof item.caption === 'string') &&
      (item.type === undefined || item.type === 'image' || item.type === 'video'),
    )) return media;
  } catch {
    return captionMedia;
  }
  return captionMedia;
}
const captionMediaArgs = {
  props: {media: captionMediaText}, fullscreenArgs: ['media'], argMappings: {media: parseCaptionMedia},
} satisfies Partial<Fixture>;

const video: LightboxMedia = {
  src: 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.webm',
  alt: 'Flower blooming',
  type: 'video',
};

const mediaProp = [Array, Object] as PropType<LightboxMedia | LightboxMedia[]>;

interface ViewerOptions {
  hasZoom?: boolean;
  isInitiallyOpen?: boolean;
  index?: 'controlled' | 'locked';
  confirmClose?: boolean;
}

function viewer(
  label: string, media: () => LightboxMedia | LightboxMedia[], options: ViewerOptions = {},
) {
  return defineComponent({
    name: 'LightboxStoryViewer',
    props: {media: mediaProp},
    setup(props) {
      const isOpen = ref(options.isInitiallyOpen ?? false);
      const index = ref(0);
      const items = media();
      return () => [
        h('button', {onClick: () => {isOpen.value = true;}}, label),
        h(Lightbox, {
          isOpen: isOpen.value,
          onOpenChange: (next: boolean) => {
            if (next || !options.confirmClose || window.confirm('Close the photo?')) isOpen.value = next;
          },
          media: props.media ?? items,
          hasZoom: options.hasZoom,
          index: options.index === undefined ? undefined : index.value,
          onIndexChange: options.index === 'controlled' ? (value: number) => {index.value = value;} : undefined,
        }),
      ];
    },
  });
}

async function openSinglePhoto(canvas: HTMLElement, signal: AbortSignal, label: string) {
  const trigger = await waitForStoryElement(canvas, signal, () =>
    Array.from(canvas.querySelectorAll('button')).find(button => button.textContent?.trim() === label),
  );
  trigger.click();
  return waitForStoryElement(canvas, signal, () => {
    const image = canvas.ownerDocument.querySelector<HTMLImageElement>('dialog[open] [data-current] img');
    return image?.naturalWidth === 1200 ? image.closest<HTMLElement>('dialog[open]') : undefined;
  });
}

const playLongCaption: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const dialog = await openSinglePhoto(canvas, signal, 'Open single photo with a long caption');
  function captionLines() {
    const body = dialog.querySelector<HTMLElement>('[data-current] [data-lightbox-caption] .astryx-text');
    if (!body) return NaN;
    const style = getComputedStyle(body);
    return Math.round((body.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) /
      parseFloat(style.lineHeight));
  }
  const toggle = (label: string, expanded: boolean) =>
    waitForStoryElement(canvas, signal, () => {
      const control = dialog.querySelector<HTMLElement>(
        `[data-current] [data-lightbox-caption] [aria-expanded="${expanded}"]:not([hidden])`,
      );
      return control?.textContent?.trim() === label ? control : undefined;
    });
  const more = await toggle('more', false);
  await waitForStoryElement(canvas, signal, () => captionLines() === 2 ? more : undefined);
  more.click();
  const less = await toggle('less', true);
  await waitForStoryElement(canvas, signal, () => captionLines() > 2 ? less : undefined);
  less.click();
  await toggle('more', false);
  await waitForStoryElement(canvas, signal, () => captionLines() === 2 ? more : undefined);
};

const playSinglePage: NonNullable<Fixture['play']> = async (canvas, signal) => {
  const dialog = await openSinglePhoto(canvas, signal, 'Open with caption');
  const pagingButton = Array.from(dialog.querySelectorAll('button')).find(button =>
    ['Previous', 'Next'].includes(button.getAttribute('aria-label') ?? button.textContent?.trim() ?? ''),
  );
  if (pagingButton || dialog.textContent?.includes('1 / 1') ||
      dialog.querySelectorAll('[data-lightbox-page]').length !== 1) {
    throw new Error('Expected a single photo without paging controls or a page counter');
  }
};

function launchStory(
  name: string, label: string, media: LightboxMedia | LightboxMedia[], options?: ViewerOptions, play?: Fixture['play'],
): Fixture {
  return {name, view: viewer(label, () => media, options), play};
}

function thumbnails(trigger: (index: number) => Record<string, unknown>): VNode {
  return h('div', {style: {display: 'flex', gap: '8px'}}, galleryMedia.map((item, index) => h('img', {
    key: item.src,
    src: item.src,
    alt: item.alt,
    style: {width: '120px', height: '80px', objectFit: 'cover', cursor: 'pointer', borderRadius: '4px'},
    ...trigger(index),
  })));
}

const Gallery = defineComponent({
  setup() {
    const isOpen = ref(false);
    const index = ref(0);
    return () => [
      thumbnails(value => ({onClick: () => {
        index.value = value;
        isOpen.value = true;
      }})),
      h(Lightbox, {
        media: galleryMedia,
        isOpen: isOpen.value,
        index: index.value,
        onOpenChange: (value: boolean) => {isOpen.value = value;},
        onIndexChange: (value: number) => {index.value = value;},
      }),
    ];
  },
});

const HookGallery = defineComponent({
  setup() {
    const lightbox = useLightbox({media: galleryMedia});
    return () => [thumbnails(lightbox.getTriggerProps), lightbox.element.value];
  },
});

const CaptionGallery = viewer('Open gallery with captions', () => captionMedia, {hasZoom: true});
const CaptionGalleryInFrame = defineComponent({
  props: {media: mediaProp},
  setup: props => () => h('div', {class: 'lightbox-caption-story-frame'}, [
    h('style', '.lightbox-caption-story-frame > iframe { position: fixed; inset: 0; width: 100%; height: 100%; border: 0 !important; }'),
    h(StoryFrame, {title: 'Second document'}, {default: () => h(CaptionGallery, {media: props.media})}),
  ]),
});

const stories: readonly Fixture[] = [
  launchStory('Default', 'Open lightbox', forestWithCaption),
  {name: 'Gallery', view: Gallery},
  launchStory('ConfirmClose', 'Open, confirm to close', forestPath, {confirmClose: true}),
  launchStory('WithZoom', 'Open with zoom', forestPath, {hasZoom: true}),
  launchStory('ZoomWithCaption', 'Open zoom with caption', forestWithCaption, {hasZoom: true}),
  launchStory('GalleryWithZoom', 'Open gallery with zoom', galleryMedia, {hasZoom: true, index: 'controlled'}),
  {name: 'GalleryWithCaptions', view: CaptionGallery, ...captionMediaArgs},
  ...captionCases.map(entry => ({
    name: entry.name,
    view: viewer(entry.label ?? 'Open gallery with captions',
      () => galleryCaptionMedia(entry, forestWithCaption, mountainLake), {hasZoom: entry.label == null}),
  })),
  {name: 'GalleryWithCaptionsInFrameFixture', layout: 'fullscreen', view: CaptionGalleryInFrame, ...captionMediaArgs},
  launchStory('GalleryKeepsIndex', 'Open gallery that keeps its photo', galleryMedia, {hasZoom: true, index: 'locked'}),
  launchStory('SingleWithLongCaption', 'Open single photo with a long caption',
    {...forestWithCaption, caption: longCaption}, {hasZoom: true}, playLongCaption),
  launchStory('WithCaption', 'Open with caption',
    {...forestPath, caption: 'A beautiful forest path winding through tall trees on a misty morning'}, undefined, playSinglePage),
  launchStory('GalleryWithVideo', 'Open gallery with video', [forestWithCaption, video, mountainLake]),
  launchStory('Video', 'Open video', {...video, caption: 'A flower blooming in time-lapse'}),
  {name: 'WithHook', view: HookGallery},
  {
    ...launchStory('OpenViewer', 'Open viewer', galleryMedia, {hasZoom: true, isInitiallyOpen: true, index: 'controlled'}),
    title: 'Open Viewer',
  },
];

export default stories;
