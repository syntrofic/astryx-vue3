// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, onBeforeUnmount, onMounted, ref, shallowRef, Teleport} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {VStack} from '@syntrofic/core/Layout';
import type {Fixture} from './storyCatalog';
import {item, menu, noop} from './dropdownMenuSatelliteHelpers';

const frameDocument = '<!doctype html><html><head></head><body></body></html>';

interface DocumentPictureInPicture {
  requestWindow(options: {width: number; height: number}): Promise<Window>;
}

type PreviewWindow = Window & {documentPictureInPicture?: DocumentPictureInPicture};

function adoptPageStyles(source: HTMLElement, target: Document) {
  for (const previous of target.querySelectorAll('[data-dropdown-story-style]')) previous.remove();
  for (const sheet of Array.from(source.ownerDocument.styleSheets)) {
    if (sheet.href && new URL(sheet.href).origin !== source.ownerDocument.location.origin) continue;
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    const style = target.createElement('style');
    style.setAttribute('data-dropdown-story-style', '');
    style.textContent = Array.from(rules, rule => rule.cssText).join('\n');
    target.head.append(style);
  }
  for (const attribute of ['data-astryx-theme', 'data-theme', 'dir']) {
    const value = source.closest(`[${attribute}]`)?.getAttribute(attribute);
    if (value != null) target.documentElement.setAttribute(attribute, value);
  }
}

const CrossDocumentMenu = defineComponent({
  setup() {
    const clicks = ref(0);
    return () => h(VStack, {gap: 2, align: 'start'}, {default: () => [
      menu('Actions', () => [
        item('Rename', {onClick: noop}),
        item('Delete', {onClick: noop}),
      ], {onClick: () => { clicks.value++; }}),
      h('output', {'data-testid': 'clicks'}, String(clicks.value)),
    ]});
  },
});

const SecondDocuments = defineComponent({
  setup() {
    const source = ref<HTMLElement | null>(null);
    const frameBody = shallowRef<HTMLElement | null>(null);
    const pipBody = shallowRef<HTMLElement | null>(null);
    const popupBody = shallowRef<HTMLElement | null>(null);
    const supportsPip = ref(false);
    let pipWindow: Window | null = null;
    let popupWindow: Window | null = null;
    let disposed = false;

    function owner() {
      return source.value?.ownerDocument.defaultView as PreviewWindow | null | undefined;
    }

    onMounted(() => { supportsPip.value = owner()?.documentPictureInPicture != null; });
    onBeforeUnmount(() => {
      disposed = true;
      pipWindow?.close();
      popupWindow?.close();
    });

    function onFrameLoad(event: Event) {
      const frame = event.currentTarget as HTMLIFrameElement;
      if (!frame.contentDocument || !source.value) return;
      adoptPageStyles(source.value, frame.contentDocument);
      frameBody.value = frame.contentDocument.body;
    }

    async function popOut() {
      const api = owner()?.documentPictureInPicture;
      if (!api) return;
      let opened: Window;
      try {
        opened = await api.requestWindow({width: 420, height: 320});
      } catch {
        return;
      }
      if (disposed || !source.value) {
        opened.close();
        return;
      }
      pipWindow = opened;
      adoptPageStyles(source.value, opened.document);
      opened.addEventListener('pagehide', () => {
        if (pipWindow !== opened) return;
        pipWindow = null;
        pipBody.value = null;
      }, {once: true});
      pipBody.value = opened.document.body;
    }

    function openWindow() {
      const opened = owner()?.open('', 'dropdown-menu-window', 'popup');
      if (!opened || !source.value || opened === popupWindow) return;
      popupWindow = opened;
      adoptPageStyles(source.value, opened.document);
      opened.addEventListener('pagehide', () => {
        if (popupWindow !== opened) return;
        popupWindow = null;
        popupBody.value = null;
      }, {once: true});
      popupBody.value = opened.document.body;
    }

    return () => h('div', {ref: source}, [
      h(VStack, {gap: 6, align: 'start'}, {default: () => [
        h('iframe', {
          title: 'Second document',
          srcdoc: frameDocument,
          onLoad: onFrameLoad,
          style: {width: '420px', height: '300px', border: '1px solid currentColor'},
        }),
        frameBody.value ? h(Teleport, {to: frameBody.value}, [h(CrossDocumentMenu)]) : null,
        h(Button, {label: 'Pop out', isDisabled: !supportsPip.value, onClick: popOut}),
        pipBody.value ? h(Teleport, {to: pipBody.value}, [h(CrossDocumentMenu)]) : null,
        h(Button, {label: 'Open window', onClick: openWindow}),
        popupBody.value ? h(Teleport, {to: popupBody.value}, [h(CrossDocumentMenu)]) : null,
      ]}),
    ]);
  },
});

const fixtures: readonly Fixture[] = [{
  name: 'SecondDocuments',
  title: 'in an iframe, a Picture-in-Picture window and an opened window',
  view: SecondDocuments,
}];

export default fixtures;
