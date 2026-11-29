// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue replication of apps/docsite/src/app/playground/usePreviewFrame.tsx.

/**
 * @file usePreviewFrame.ts
 * @input A message handler for the attested preview document, plus optional
 *   lifecycle callbacks (a frame issued, a document attested, a document
 *   replaced).
 * @output `usePreviewFrame`, the playground preview channel's lifecycle for
 *   one frame.
 * @position The one embedding of the preview frame. The trust model is
 *   previewChannel.ts: a fresh frame per generation, a nonce in its URL, and
 *   a MessagePort only for the document the frame navigated to.
 *
 * Sandbox note: upstream keeps the site origin in dev (Next dev server asset
 * host rules) and drops to an opaque origin in production. Our vite dev
 * server has no such host restriction, and untrusted code meets real users
 * in every environment, so the iframe is ALWAYS `sandbox="allow-scripts"`
 * (opaque origin, no storage, no parent reach) — the production upstream
 * posture everywhere.
 */
import {onBeforeUnmount, onMounted, ref, type Ref} from 'vue';
import {createPreviewConnector, previewSrc} from './previewChannel';
import type {PreviewConnector} from './previewChannel';

/** One frame generation: a fresh iframe element (key) and its URL (src). */
export interface PreviewFrameGeneration {
  key: number;
  src: string;
}

export interface UsePreviewFrameOptions {
  /** Receives every message the attested document sends on its port. */
  onMessage: (event: MessageEvent) => void;
  /** A new frame generation was issued (the first one, or a restart). */
  onIssue?: () => void;
  /** The current frame proved it loaded the issued preview URL. */
  onAttested?: () => void;
  /**
   * The attested document is gone (previewed code navigated or reloaded its
   * frame). Its port and nonce are already discarded, and a fresh frame is
   * issued right after this returns.
   */
  onReplaced?: () => void;
}

export interface PreviewFrameHandle {
  /** The current generation; null until issued on the client. */
  frame: Ref<PreviewFrameGeneration | null>;
  /** The iframe ref callback: only the current element's window can earn a port. */
  attachFrame: (element: HTMLIFrameElement | null) => void;
  /** The iframe's `load` handler. */
  handleFrameLoad: () => void;
  /** Send to the attested document; a no-op while there is none. */
  post: (message: unknown) => void;
  /** Start a new generation in a fresh frame. */
  restart: () => void;
}

/**
 * The preview channel's lifecycle for one frame. The window listener goes up
 * before the first frame is issued, so the hello cannot arrive unheard.
 */
export function usePreviewFrame(
  options: UsePreviewFrameOptions,
): PreviewFrameHandle {
  const frame = ref<PreviewFrameGeneration | null>(null);
  let connector: PreviewConnector | null = null;
  let restartImpl: () => void = () => {};

  // Callbacks fire long after setup ran; they are read off the options object
  // at call time, so closures capturing reactive state stay live.
  onMounted(() => {
    let generation = 0;
    const issue = () => {
      generation += 1;
      const nonce = connector!.issue();
      frame.value = {key: generation, src: previewSrc(nonce)};
      options.onIssue?.();
    };
    connector = createPreviewConnector({
      onMessage: event => options.onMessage(event),
      onAttested: () => options.onAttested?.(),
      onReplaced: () => {
        options.onReplaced?.();
        issue();
      },
    });
    restartImpl = issue;
    window.addEventListener('message', onWindowMessage);
    issue();
  });

  function onWindowMessage(event: MessageEvent): void {
    connector?.handleWindowMessage(event);
  }

  onBeforeUnmount(() => {
    restartImpl = () => {};
    window.removeEventListener('message', onWindowMessage);
    connector?.stop();
    connector = null;
  });

  // Vue clears the old element's ref before attaching the new one's, and
  // the connector forgets its window on every issue() anyway, so the null on
  // unmount carries nothing it needs.
  // Vue's ref callback fires while the subtree is still detached, and an
  // iframe only gains its contentWindow on insertion — so the window is
  // attached as soon as it exists (the hello cannot arrive before the
  // document's scripts run, which is strictly later).
  const attachFrame = (element: HTMLIFrameElement | null) => {
    if (!element) {
      return;
    }
    let attempts = 0;
    const tryAttach = () => {
      if (element.contentWindow) {
        connector?.attachFrame(element.contentWindow);
      } else if (attempts++ < 120 && element.isConnected !== false) {
        setTimeout(tryAttach, 16);
      }
    };
    tryAttach();
  };
  // The first load in a generation is the document we navigated to arriving;
  // any later one is a replacement.
  const handleFrameLoad = () => {
    connector?.handleFrameLoad();
  };
  const post = (message: unknown) => {
    connector?.post(message);
  };
  const restart = () => restartImpl();

  return {frame, attachFrame, handleFrameLoad, post, restart};
}
