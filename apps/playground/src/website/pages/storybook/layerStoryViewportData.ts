// Copyright (c) Meta Platforms, Inc. and affiliates.
import {assertAbove, assertAboveBar, assertNoShift, assertOnScreen, assertWidth, committed, fail, fmt, GUTTER, inlineCap, open, rects, scrollAndSettle, settle, storyWindow, TOLERANCE} from './layerStoryGeometry';
import type {Fixture} from './storyCatalog';

export const viewportCases = [
  {
    "name": "ContentFitsBesideTrigger",
    "title": "Viewport inset: content-sized, fits beside the trigger",
    "at": {
      "top": "120px",
      "left": "40px"
    },
    "caption": "FR2, FR4 — A content-sized layer with room beside its trigger sizes to its content and stays start-aligned to the trigger. Nothing caps it to the span; nothing moves it.",
    "content": "Four short rows",
    "noWrap": true
  },
  {
    "name": "ContentDoesNotFitBesideTrigger",
    "title": "Viewport inset: content-sized, does not fit beside the trigger",
    "at": {
      "top": "120px",
      "right": "60px"
    },
    "caption": "FR2, FR4 — The trigger sits 60px from the inline-end edge and the layer's content cannot wrap. Where the content fits the viewport (desktop), the layer keeps its size and flips to end alignment instead of being squeezed into the room beside the trigger. Where it does not fit the viewport at all (a phone), the layer is capped to the viewport minus its gutters and the content scrolls inside it.",
    "content": "Unbreakable-label-that-cannot-wrap-to-fit-beside-the-trigger",
    "noWrap": true
  },
  {
    "name": "ExplicitSizeNearEdge",
    "title": "Viewport inset: explicit size near an edge (352px)",
    "at": {
      "top": "120px",
      "left": "45px"
    },
    "caption": "FR2 — An end-aligned layer given width 352 on a trigger 45px from the inline-start edge. The room beside the trigger is 45px plus the trigger; the layer renders at 352px anyway, flipped to start alignment, never shrunk to 274px.",
    "content": "A 352px panel",
    "width": 352,
    "alignment": "end"
  },
  {
    "name": "TriggerNearEdgeFlips",
    "title": "Viewport inset: trigger near an edge flips",
    "at": {
      "top": "120px",
      "right": "80px"
    },
    "caption": "FR4 — A start-aligned 320px layer on a trigger 80px from the inline-end edge flips to end alignment: its inline-end edge meets the trigger's, and it keeps the 16px gutter from the viewport edge.",
    "content": "Flipped to the other side",
    "width": 320
  },
  {
    "name": "NeitherSideFits",
    "title": "Viewport inset: neither side fits",
    "at": {
      "top": "120px",
      "left": "calc(50% - 20px)"
    },
    "caption": "FR2, FR4 — A 1000px layer on a centred trigger fits on neither side of it. Where 1000px fits the viewport, it keeps its size and slides along the inline axis the least distance that brings it inside the gutters. Where it does not, it is capped to the viewport minus the gutters.",
    "content": "Too wide for either side; slid into view",
    "width": 1000
  },
  {
    "name": "TriggerNearTheBottomFlips",
    "title": "Viewport inset: trigger near the bottom flips above",
    "at": {
      "bottom": "60px",
      "left": "40px"
    },
    "caption": "FR4 — A 240px layer placed below a trigger 60px from the bottom edge has no room below and flips above. The block axis follows the same rule as the inline axis.",
    "content": "90px of rows",
    "width": 240,
    "height": 90
  },
  {
    "name": "WideLayerNearTheBottomFlips",
    "title": "Viewport inset: wide layer, trigger near the bottom",
    "at": {
      "bottom": "60px",
      "left": "40px"
    },
    "caption": "FR2, FR4 — A 690px layer placed below a trigger 60px from the bottom edge. On a phone the width is capped to the viewport and fits beside the trigger on neither side; the layer still flips above, because the slide option spans the whole inline axis and leaves the block axis free to choose the side with room.",
    "content": "90px of rows",
    "width": 690,
    "height": 90
  },
  {
    "name": "TallerThanTheViewport",
    "title": "Viewport inset: taller than the viewport",
    "at": {
      "top": "120px",
      "left": "40px"
    },
    "caption": "FR3 — Content 2000px tall. The layer box is capped to the viewport minus both block gutters; the surface inside scrolls.",
    "content": "2000px of rows",
    "height": 2000
  },
  {
    "name": "AnchorLeavesTheViewport",
    "title": "Viewport inset: anchor leaves the viewport",
    "at": {
      "top": "120px",
      "left": "200px"
    },
    "caption": "FR5 — Scroll the page sideways until the trigger leaves the viewport. The open layer goes with it and keeps its 320px: it does not slide toward the edge and pin itself into the strip that is left. Scroll back and it is where it was.",
    "content": "Holds position and size",
    "width": 320,
    "wide": true
  },
  {
    "name": "AnchorAlreadyOffScreen",
    "title": "Viewport inset: anchor already off-screen when the layer opens",
    "at": {
      "top": "120px",
      "left": "200px"
    },
    "caption": "FR5, FR8 — The page is scrolled so the trigger is off-screen before the layer opens. The first painted frame already holds beside the anchor; it does not open pinned to the viewport edge and then move.",
    "content": "Opened with its anchor out of view",
    "width": 320,
    "wide": true
  },
  {
    "name": "AnchorStaysInViewWhileScrolling",
    "title": "Viewport inset: anchor stays in view while the page scrolls",
    "at": {
      "top": "120px",
      "left": "400px"
    },
    "caption": "FR4 — The page is scrolled so the trigger sits inside the start gutter, and the layer opens held at the gutter. Scroll back a little: the trigger stays in view and clears the gutter. Once the scroll stops, the layer is placed again, aligned to the trigger, not where the old gutter hold left it.",
    "content": "Re-placed at each scroll stop",
    "width": 240,
    "wide": true
  },
  {
    "name": "GutterAtTheEdge",
    "title": "Viewport inset: the gutter",
    "at": {
      "top": "120px",
      "right": "0px"
    },
    "caption": "FR1 — The trigger is flush with the inline-end edge. The layer's content can wrap, so it fits beside the trigger by wrapping, and its inline-end edge stops 16px short of the viewport. (The device safe-area term of the gutter cannot be shown here: Chromium emulation does not populate env(safe-area-inset-*).)",
    "content": "Prose that wraps keeps the gutter rather than flipping or sliding, so a layer never touches the viewport edge."
  },
  {
    "name": "AnchorRunsPastTheEdge",
    "title": "Viewport inset: anchor runs past the viewport edge",
    "at": {
      "top": "120px",
      "right": "-40px"
    },
    "caption": "FR1, FR4 — The trigger runs 40px past the inline-end edge, as a control in a panel that scrolls sideways does. The start-aligned 240px layer does not fit beside it, so it flips to end alignment, and its inline-end edge stops 16px short of the viewport edge, not at the trigger's hidden edge.",
    "content": "Kept on screen",
    "width": 240
  },
  {
    "name": "SidePlacementWithAWidth",
    "title": "Viewport inset: side placement with a width",
    "at": {
      "top": "200px",
      "right": "24px"
    },
    "caption": "FR2, FR4 — A 320px layer placed to the inline END of a trigger 24px from that edge. The room on that side is 24px, so the layer flips to the trigger's other side rather than shrinking. A slide cannot rescue a side placement: the alignment axis is the block axis, so sliding along it moves the layer up or down and does nothing for an inline overflow.",
    "content": "Placed to the side",
    "width": 320,
    "placement": "end"
  },
  {
    "name": "SidePlacementNeitherSideFits",
    "title": "Viewport inset: side placement, neither side fits",
    "at": {
      "top": "200px",
      "left": "calc(50% - 20px)"
    },
    "caption": "FR2 — A 900px layer placed to the inline start of a centred trigger. Neither side of the trigger has 900px, and on a phone the viewport itself does not, so the cap is what keeps it on screen: flipping cannot help when both sides are too small, and a block-axis slide cannot change an inline overflow.",
    "content": "Too wide for either side of the trigger",
    "width": 900,
    "placement": "start"
  }
] as const;

export const viewportPlay: Record<string, NonNullable<Fixture['play']>> = {
  ContentFitsBesideTrigger: async canvasElement => {
    const r = await open(canvasElement);
    if (Math.abs(r.layer.left - r.trigger.left) > TOLERANCE) {
      throw new Error(
        `Expected the layer to stay start-aligned to the trigger (${r.trigger.left}), got ${r.layer.left}`,
      );
    }
    if (r.layer.width < 120) {
      throw new Error(`Layer shrank to ${r.layer.width}px`);
    }
    assertOnScreen(r, 'fits beside');
  },
  ContentDoesNotFitBesideTrigger: async canvasElement => {
    const r = await open(canvasElement);
    const cap = inlineCap(r);
    if (r.layer.width < Math.min(300, cap) - TOLERANCE) {
      throw new Error(`Layer was squeezed to ${r.layer.width}px`);
    }
    if (r.layer.width > cap + TOLERANCE) {
      throw new Error(`Layer ${r.layer.width}px exceeds the cap ${cap}px`);
    }
    if (
      r.layer.width < cap - TOLERANCE &&
      Math.abs(r.layer.right - r.trigger.right) > TOLERANCE
    ) {
      throw new Error(
        `Expected a flip to end alignment (right ${r.trigger.right}), got right ${r.layer.right}`,
      );
    }
    assertOnScreen(r, 'does not fit beside');
  },
  ExplicitSizeNearEdge: async canvasElement => {
    const r = await open(canvasElement);
    assertWidth(r, 352, 'explicit size');
    assertOnScreen(r, 'explicit size');
  },
  TriggerNearEdgeFlips: async canvasElement => {
    const r = await open(canvasElement);
    assertWidth(r, 320, 'flip');
    // A flip is the answer where the end side has room for 320px (desktop);
    // on a phone neither side does and the layer slides instead (FR4).
    const roomOnEndSide = r.trigger.right - GUTTER;
    if (
      roomOnEndSide >= 320 &&
      Math.abs(r.layer.right - r.trigger.right) > TOLERANCE
    ) {
      throw new Error(
        `Expected the flipped layer's end edge at ${r.trigger.right}, got ${r.layer.right}`,
      );
    }
    assertOnScreen(r, 'flip');
  },
  NeitherSideFits: async canvasElement => {
    const r = await open(canvasElement);
    assertWidth(r, 1000, 'neither side fits');
    assertOnScreen(r, 'neither side fits');
  },
  TriggerNearTheBottomFlips: async canvasElement => {
    const r = await open(canvasElement);
    assertAbove(r, 'near the bottom');
    assertOnScreen(r, 'near the bottom');
  },
  WideLayerNearTheBottomFlips: async canvasElement => {
    const r = await open(canvasElement);
    assertWidth(r, 690, 'wide near the bottom');
    assertAbove(r, 'wide near the bottom');
    assertOnScreen(r, 'wide near the bottom');
  },
  TallerThanTheViewport: async canvasElement => {
    const r = await open(canvasElement);
    if (r.layer.height > r.vh - 2 * GUTTER + TOLERANCE) {
      fail(
        `Layer block size ${r.layer.height}px exceeds the viewport minus gutters (${r.vh - 2 * GUTTER}px)`,
      );
    }
    // Taller than either side can hold: capped and shifted into the viewport,
    // keeping its anchor clearance rather than the gutter on the edge it
    // meets (FR4). Inside the viewport on the block axis; gutters inline.
    if (r.layer.top < -TOLERANCE || r.layer.bottom > r.vh + TOLERANCE) {
      fail(`Layer ${fmt(r.layer)} leaves the viewport`);
    }
    if (
      r.layer.left < GUTTER - TOLERANCE ||
      r.layer.right > r.vw - GUTTER + TOLERANCE
    ) {
      fail(`Layer ${fmt(r.layer)} leaves the inline gutter`);
    }
  },
  AnchorLeavesTheViewport: async (canvasElement, signal) => {
    const before = await open(canvasElement);
    await scrollAndSettle(canvasElement, before.trigger.right + 400, signal);
    const away = rects(canvasElement);
    if (away.trigger.right > 0) {
      throw new Error(
        `Fixture: trigger still in view at ${away.trigger.left}..${away.trigger.right}`,
      );
    }
    if (Math.abs(away.layer.width - before.layer.width) > TOLERANCE) {
      throw new Error(
        `Layer changed size with its anchor off-screen: ${before.layer.width} → ${away.layer.width}`,
      );
    }
    if (away.layer.left >= 0) {
      throw new Error(
        `Layer slid toward the viewport edge (left ${away.layer.left}) while its anchor is at ${away.trigger.left}`,
      );
    }
    await scrollAndSettle(canvasElement, 0, signal);
    const back = rects(canvasElement);
    if (Math.abs(back.layer.width - before.layer.width) > TOLERANCE) {
      fail(
        `Layer changed size after its anchor returned: ${before.layer.width} → ${back.layer.width}`,
      );
    }
    // Where the layer fit beside its trigger it comes back to the same
    // place. A layer that had to slide (a phone) is a recorded verification
    // gap (spec:AST-059 VG1): Chromium does not re-run the slide when the pin
    // is withdrawn, so the layer can return start-aligned to its anchor and
    // off-screen until its next layout. Asserted here only where it fit.
    const fitBeside = before.layer.left >= before.trigger.left - TOLERANCE;
    if (fitBeside) {
      assertOnScreen(back, 'after the anchor returned');
      if (Math.abs(back.layer.left - before.layer.left) > TOLERANCE) {
        fail(
          `Layer did not return with its anchor: ${before.layer.left} → ${back.layer.left}`,
        );
      }
    }
  },
  AnchorAlreadyOffScreen: async (canvasElement, signal) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      '[data-testid="trigger"]',
    );
    if (!trigger) {
      throw new Error('No trigger');
    }
    await scrollAndSettle(canvasElement, trigger.getBoundingClientRect().right + 400, signal);
    if (trigger.getBoundingClientRect().right > 0) {
      throw new Error('Fixture: trigger still in view');
    }
    const r = await open(canvasElement);
    if (r.layer.left >= 0) {
      throw new Error(
        `First frame pinned the layer to the viewport (left ${r.layer.left}) while its anchor is at ${r.trigger.left}`,
      );
    }
    await scrollAndSettle(canvasElement, 0, signal);
    // Once the anchor is back in view, the layer is back beside it and on
    // screen (FR4, FR5): aligned to it where it fits, slid where it does not.
    const back = rects(canvasElement);
    if (
      back.layer.left > back.trigger.right + TOLERANCE ||
      back.layer.right < back.trigger.left - TOLERANCE
    ) {
      fail(
        `The layer ${fmt(back.layer)} did not return to its trigger ${fmt(back.trigger)} once the trigger was back in view`,
      );
    }
    assertOnScreen(back, 'anchor back in view');
  },
  AnchorStaysInViewWhileScrolling: async (canvasElement, signal) => {
    const trigger = canvasElement.querySelector<HTMLElement>(
      '[data-testid="trigger"]',
    );
    if (!trigger) {
      throw new Error('No trigger');
    }
    // Put the trigger 6px from the start edge, inside the 16px gutter.
    const view = storyWindow(canvasElement);
    const start = view.scrollX + trigger.getBoundingClientRect().left - 6;
    await scrollAndSettle(canvasElement, start, signal);
    const held = await open(canvasElement);
    if (held.layer.left < held.trigger.left + 4) {
      throw new Error(
        `Fixture: the layer ${fmt(held.layer)} is not held at the gutter past its trigger ${fmt(held.trigger)}`,
      );
    }
    // Scroll back 50px: the trigger clears the gutter and stays in view.
    await scrollAndSettle(canvasElement, start - 50, signal);
    const after = rects(canvasElement);
    if (after.trigger.left < 16 || after.trigger.right > view.innerWidth) {
      throw new Error(
        `Fixture: trigger at ${after.trigger.left}..${after.trigger.right} is not clear of the gutter and in view`,
      );
    }
    assertOnScreen(after, 'after a scroll with the anchor in view');
    if (Math.abs(after.layer.left - after.trigger.left) > TOLERANCE) {
      fail(
        `The layer ${fmt(after.layer)} kept the old gutter hold instead of aligning to its trigger ${fmt(after.trigger)} once the scroll stopped`,
      );
    }
  },
  AppDeclaredInset: async canvasElement => {
    const r = await open(canvasElement);
    assertAboveBar(r, 160, 'declared 160px');
    if (r.layer.bottom > r.trigger.top) {
      throw new Error('Expected the layer to flip above the trigger');
    }
  },
  InsetChangesWhileOpen: async canvasElement => {
    const at80 = await open(canvasElement);
    // With an 80px bar the 90px layer fits below its trigger.
    if (at80.layer.top < at80.trigger.bottom) {
      throw new Error('Fixture: expected the layer below its trigger at 80px');
    }
    const changeInset = canvasElement.querySelector<HTMLElement>('[data-testid="inset-160"]');
    if (!changeInset) throw new Error('Fixture: the app-declared inset control is missing');
    changeInset.click();
    await committed();
    const first = rects(canvasElement);
    assertAboveBar(first, 160, 'first frame after the inset changed');
    await settle(canvasElement);
    assertNoShift(first, rects(canvasElement), 'after the inset changed');
  },
  LayerOpensAsInsetArrives: async canvasElement => {
    // The provider mounts with its inset and the layer opens in the same
    // commit; the first frame is already above the bar.
    await committed();
    const first = rects(canvasElement);
    assertAboveBar(first, 160, 'first frame');
    await settle(canvasElement);
    assertNoShift(first, rects(canvasElement), 'after mounting open');
  },
  MeasuredInset: async canvasElement => {
    const r = await open(canvasElement);
    assertAboveBar(r, 80, 'measured 80px');
    const resizeBar = canvasElement.querySelector<HTMLElement>('[data-testid="toggle-bar"]');
    if (!resizeBar) throw new Error('Fixture: the measured inset control is missing');
    resizeBar.click();
    await committed();
    // The app's layout effect re-measured and re-declared before this paint.
    const first = rects(canvasElement);
    assertAboveBar(first, 160, 'first frame after the bar grew');
    await settle(canvasElement);
    assertNoShift(first, rects(canvasElement), 'after the bar grew');
  },
  PortaledOutsideTheProviderSubtree: async canvasElement => {
    const r = await open(canvasElement);
    if (r.layerHost.closest('p')) {
      throw new Error('Fixture: the layer did not portal out of the paragraph');
    }
    assertAboveBar(r, 160, 'portaled layer');
  },
  GutterAtTheEdge: async canvasElement => {
    const r = await open(canvasElement);
    if (r.layer.right > r.vw - GUTTER + TOLERANCE) {
      throw new Error(
        `Layer end edge ${r.layer.right} is inside the ${GUTTER}px gutter (viewport ${r.vw})`,
      );
    }
  },
  AnchorRunsPastTheEdge: async canvasElement => {
    const r = await open(canvasElement);
    if (r.trigger.right <= r.vw) {
      throw new Error(
        `The trigger must run past the edge: its end edge is ${r.trigger.right} in a ${r.vw}px viewport`,
      );
    }
    assertWidth(r, 240, 'anchor past the edge');
    assertOnScreen(r, 'anchor past the edge');
  },
  SidePlacementWithAWidth: async canvasElement => {
    const r = await open(canvasElement);
    assertWidth(r, 320, 'side placement with a width');
    assertOnScreen(r, 'side placement with a width');
  },
  SidePlacementNeitherSideFits: async canvasElement => {
    const r = await open(canvasElement);
    assertWidth(r, 900, 'side placement, neither side fits');
    assertOnScreen(r, 'side placement, neither side fits');
  },
};
