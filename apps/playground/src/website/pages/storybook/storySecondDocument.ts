import {defineComponent, h, onBeforeUnmount, shallowRef, Teleport} from 'vue';
import {Button} from '@syntrofic/core/Button';

interface PictureInPictureOptions {width: number; height: number}
interface PictureInPictureAPI {requestWindow: (options: PictureInPictureOptions) => Promise<Window>}
type PictureInPictureWindow = Window & {documentPictureInPicture?: PictureInPictureAPI};
const frameDocument = '<!doctype html><html><head></head><body></body></html>';
const scopeAttributes = ['data-astryx-theme', 'data-astryx-scheme', 'data-theme', 'dir', 'lang'];

function copyStyles(source: Document, target: Document): void {
  if (source === target || target.head.querySelector('[data-story-preview-style]')) return;
  const base = target.createElement('base');
  base.href = source.baseURI;
  target.head.append(base);
  for (const sheet of Array.from(source.styleSheets)) {
    if (sheet.href && new URL(sheet.href, source.baseURI).origin !== source.location.origin) continue;
    const style = target.createElement('style');
    style.dataset.storyPreviewStyle = '';
    style.textContent = Array.from(sheet.cssRules, rule => rule.cssText).join('\n');
    target.head.append(style);
  }
}

function mirrorContext(anchor: HTMLElement, target: Document): () => void {
  const root = target.documentElement;
  function sync() {
    const mode = anchor.closest('[data-theme]')?.getAttribute('data-theme');
    for (const attribute of scopeAttributes) {
      const value = attribute === 'data-astryx-scheme' && (mode === 'light' || mode === 'dark')
        ? mode : anchor.closest(`[${attribute}]`)?.getAttribute(attribute);
      if (value == null) root.removeAttribute(attribute);
      else if (root.getAttribute(attribute) !== value) root.setAttribute(attribute, value);
    }
  }
  sync();
  const observer = new MutationObserver(sync);
  for (let ancestor: HTMLElement | null = anchor; ancestor; ancestor = ancestor.parentElement) {
    observer.observe(ancestor, {attributes: true, attributeFilter: scopeAttributes});
  }
  return () => observer.disconnect();
}

export const canOpenStoryPictureInPicture = (ownerDocument: Document): boolean =>
  Boolean((ownerDocument.defaultView as PictureInPictureWindow | null)?.documentPictureInPicture);

export async function openStoryPictureInPicture(
  ownerDocument: Document, options: PictureInPictureOptions = {width: 420, height: 300},
): Promise<Window | null> {
  const api = (ownerDocument.defaultView as PictureInPictureWindow | null)?.documentPictureInPicture;
  if (!api) return null;
  const child = await api.requestWindow(options);
  try {
    copyStyles(ownerDocument, child.document);
    return child;
  } catch (error) {
    child.close();
    throw error;
  }
}

export const StoryFrame = defineComponent({
  name: 'StoryFrame',
  props: {
    title: {type: String, default: 'Second document'},
    width: {type: Number, default: 420},
    height: {type: Number, default: 300},
  },
  setup(props, {slots}) {
    const body = shallowRef<HTMLElement>();
    let stopMirroring: (() => void) | undefined;
    onBeforeUnmount(() => stopMirroring?.());
    return () => [
      h('iframe', {
        title: props.title, srcdoc: frameDocument, width: props.width, height: props.height,
        style: {border: '1px solid currentColor'},
        onLoad(event: Event) {
          const element = event.currentTarget as HTMLIFrameElement;
          const target = element.contentDocument;
          if (!target?.body) return;
          copyStyles(element.ownerDocument, target);
          stopMirroring?.();
          stopMirroring = mirrorContext(element, target);
          body.value = target.body;
        },
      }),
      body.value ? h(Teleport, {to: body.value}, slots.default?.()) : null,
    ];
  },
});

export const StoryPictureInPicture = defineComponent({
  name: 'StoryPictureInPicture',
  props: {
    width: {type: Number, default: 420},
    height: {type: Number, default: 300},
  },
  setup(props, {slots}) {
    const body = shallowRef<HTMLElement>();
    const error = shallowRef(false);
    const pending = shallowRef(false);
    let child: Window | null = null;
    let stopMirroring: (() => void) | undefined;
    let disposed = false;
    onBeforeUnmount(() => {
      disposed = true;
      stopMirroring?.();
      child?.close();
    });

    async function open(event: MouseEvent): Promise<void> {
      if (pending.value) return;
      const trigger = event.currentTarget as HTMLElement | null;
      const ownerDocument = trigger?.ownerDocument ?? document;
      pending.value = true;
      error.value = false;
      try {
        const current = await openStoryPictureInPicture(ownerDocument, {width: props.width, height: props.height});
        if (!current) return;
        if (disposed) { current.close(); return; }
        stopMirroring?.();
        stopMirroring = mirrorContext(trigger ?? ownerDocument.documentElement, current.document);
        child = current;
        current.addEventListener('pagehide', () => {
          if (child !== current) return;
          stopMirroring?.();
          stopMirroring = undefined;
          child = null;
          body.value = undefined;
        }, {once: true});
        body.value = current.document.body;
      } catch {
        if (!disposed) error.value = true;
      } finally {
        if (!disposed) pending.value = false;
      }
    }

    return () => [
      h(Button, {
        label: 'Pop out',
        isDisabled: typeof document === 'undefined' || !canOpenStoryPictureInPicture(document),
        onClick: open,
      }),
      error.value ? h('p', {role: 'status'}, 'The Picture-in-Picture window could not be opened.') : null,
      body.value ? h(Teleport, {to: body.value}, slots.default?.()) : null,
    ];
  },
});
