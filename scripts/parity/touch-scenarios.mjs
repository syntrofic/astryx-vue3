// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Touch-emulation interaction scenarios. These probes only run on the
 * mobile-touch device profile. They use Playwright synthetic touch events
 * (page.touchscreen / touchscreen taps and swipes dispatched through the
 * engine input pipeline), which approximate — but do not equal — physical
 * device touch behavior. Each scenario documents its approximation level.
 */

import {
  assert,
  waitFor,
  focused,
  activeDescription,
  boundingCenter,
  waitForStableBoundingBox,
} from './interaction-scenarios.mjs';

async function hidden(locator, description, timeout = 3500) {
  await waitFor(async () => await locator.count() === 0 || !(await locator.first().isVisible().catch(() => false)),
    `expected ${description} to close`, timeout);
}

/**
 * Synthetic touch swipe with the strongest approximation each engine offers:
 *
 * - Chromium: CDP `Input.dispatchTouchEvent` — trusted engine-level touch
 *   input. The browser input pipeline generates the real pointer event
 *   sequence (pointerdown/move/up with pointerType "touch"), so gesture
 *   handlers observe the same event family as a physical drag. Still an
 *   approximation: no OS-level momentum, rubber-banding, or gesture
 *   disambiguation, and the time profile is synthetic.
 * - Other engines: in-page PointerEvent sequence with pointerType "touch".
 *   WebKit neither implements the Touch constructor nor exposes a raw touch
 *   input channel through Playwright, so this is a strictly weaker
 *   approximation that only reaches component-owned pointer-event handlers
 *   (it bypasses browser-native gesture behavior such as touch-action
 *   scrolling). Documented in the run artifact as such.
 */
async function touchSwipe(page, start, dx, dy, steps = 6, stepDelay = 16) {
  const engine = page.context().browser()?.browserType().name() ?? 'chromium';
  if (engine === 'chromium') {
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{x: start.x, y: start.y, radiusX: 4, radiusY: 4, force: 1, id: 1}],
    });
    for (let step = 1; step <= steps; step += 1) {
      await page.waitForTimeout(stepDelay);
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{x: start.x + dx * step / steps, y: start.y + dy * step / steps, radiusX: 4, radiusY: 4, force: 1, id: 1}],
      });
    }
    await page.waitForTimeout(stepDelay);
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    return 'cdp-trusted-touch';
  }
  await page.evaluate(async ({start: origin, dx: deltaX, dy: deltaY, steps: count, stepDelay: delay}) => {
    const target = document.elementFromPoint(origin.x, origin.y) ?? document.body;
    const dispatch = (type, x, y, up = false) => {
      const event = new PointerEvent(type, {
        cancelable: true,
        bubbles: true,
        composed: true,
        pointerId: 9901,
        pointerType: 'touch',
        isPrimary: true,
        clientX: x,
        clientY: y,
        pressure: up ? 0 : 0.5,
      });
      target.dispatchEvent(event);
    };
    dispatch('pointerdown', origin.x, origin.y);
    for (let step = 1; step <= count; step += 1) {
      await new Promise(resolve => setTimeout(resolve, delay));
      dispatch('pointermove', origin.x + deltaX * step / count, origin.y + deltaY * step / count);
    }
    await new Promise(resolve => setTimeout(resolve, delay));
    dispatch('pointerup', origin.x + deltaX, origin.y + deltaY, true);
  }, {start, dx, dy, steps, stepDelay});
  return 'in-page-pointer-events';
}

export const touchScenarios = [
  {
    id: 'touch.button-tap-target-press',
    packageName: 'core', component: 'Button', fixture: 'Primary',
    devices: ['mobile-touch'],
    title: 'Button tap target size and touch activation',
    matrix: ['touch tap target', 'touch press'],
    official: [
      'APG/WCAG 2.5.8 target size guidance: pointer inputs need at least a 24px hit area (Astryx targets are larger)',
      'Button press contract: touch tap activates exactly once',
    ],
    async run({page, check}) {
      const button = page.getByRole('button', {name: 'Primary Button'}).first();
      await button.waitFor({state: 'visible'});
      await check('the tap target is at least 24px in both dimensions', async () => {
        const box = await button.boundingBox();
        assert(box, 'no bounding box');
        assert(box.height >= 24 && box.width >= 24, `tap target is ${box.width}x${box.height}`);
        return `tap target ${Math.round(box.width)}x${Math.round(box.height)} css px`;
      });
      await check('a synthetic touchscreen tap activates the button exactly once', async () => {
        // Synthetic-touch approximation: page.touchscreen.tap dispatches real
        // engine-level touch input (touchstart/touchend + compatibility mouse
        // events), but no OS gesture layer.
        const {x, y} = await boundingCenter(button);
        let clicks = 0;
        await button.evaluate(element => {
          element.ownerDocument.defaultView.__tapCount = 0;
          element.addEventListener('click', () => {
            element.ownerDocument.defaultView.__tapCount += 1;
          });
        });
        await page.touchscreen.tap(x, y);
        await page.waitForTimeout(250);
        clicks = await page.evaluate(() => window.__tapCount ?? 0);
        assert(clicks === 1, `tap produced ${clicks} clicks`);
      });
    },
  },

  {
    id: 'touch.selector-tap-open-option-pick',
    packageName: 'core', component: 'Selector', fixture: 'Default',
    devices: ['mobile-touch'],
    title: 'Selector tap-to-open and touch option pick',
    matrix: ['touch tap target', 'Selector open/close', 'touch selection'],
    official: ['Selector touch contract: tapping the trigger opens the popover; tapping an option commits it'],
    async run({page, check}) {
      const trigger = page.getByRole('combobox', {name: 'Fruit'}).first();
      await trigger.waitFor({state: 'visible'});
      await check('tapping the trigger opens the listbox', async () => {
        const {x, y} = await boundingCenter(trigger);
        await page.touchscreen.tap(x, y);
        const listbox = page.getByRole('listbox').first();
        await listbox.waitFor({state: 'visible', timeout: 3000});
        assert(await listbox.isVisible(), 'listbox did not open on touch tap');
      });
      await check('tapping an option commits it and closes the popover', async () => {
        const option = page.getByRole('option', {name: 'Banana'}).first();
        await option.waitFor({state: 'visible', timeout: 2500});
        const {x, y} = await boundingCenter(option);
        await page.touchscreen.tap(x, y);
        await hidden(page.getByRole('listbox').first(), 'Selector listbox after touch pick');
        const text = await trigger.textContent();
        assert(text?.includes('Banana'), `trigger does not show Banana: ${JSON.stringify(text)}`);
      });
    },
  },

  {
    id: 'touch.bottom-sheet-drag-dismiss',
    packageName: 'core', component: 'BottomSheet', fixture: 'HugHeight',
    devices: ['mobile-touch'],
    engines: ['chromium'],
    engineNote: 'WebKit cannot synthesize this input at all: el.setPointerCapture(9901) throws NotFoundError for the harness fake pointer id (no active pointer exists), and upstream calls the same API unguarded before assigning drag state, so upstream React throws identically; additionally WebKit never focuses tapped buttons (activeElement stays BODY), so the opener-focus assertion is platform-unfulfillable for touch even on real hardware — upstream focusReturn.ts documents the same. Chromium CDP touch input is the correct-input proof.',
    title: 'BottomSheet touch drag-to-dismiss',
    matrix: ['swipe/drag dismissal', 'focus restore'],
    official: ['BottomSheetDetent.interaction.browser.spec.ts: a fast downward flick dismisses the sheet'],
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Share page'}).first();
      await trigger.waitFor({state: 'visible'});
      const {x, y} = await boundingCenter(trigger);
      await page.touchscreen.tap(x, y);
      const dialog = page.getByRole('dialog').first();
      await dialog.waitFor({state: 'visible', timeout: 3000});

      await check('a fast downward touch swipe on the grab handle dismisses the sheet', async () => {
        const handle = page.locator('dialog[open] .astryx-bottom-sheet-handle').first();
        await handle.waitFor({state: 'visible'});
        const box = await waitForStableBoundingBox(handle, 'BottomSheet grab handle');
        assert(box, 'grab handle has no bounding box');
        const start = {x: box.x + box.width / 2, y: box.y + box.height / 2};
        const inputPath = await touchSwipe(page, start, 0, 380, 5, 14);
        const dismissed = await waitFor(
          async () => await dialog.count() === 0 || !(await dialog.isVisible().catch(() => false)) ? true : null,
          'sheet did not dismiss after the synthetic touch swipe', 4000,
        ).catch(() => false);
        if (!dismissed) {
          throw new Error(`synthetic touch swipe did not dismiss the sheet (input path: ${inputPath})`);
        }
        await waitFor(async () => await focused(trigger) || null, 'opener focus was not restored after touch dismissal', 3000);
        return `input path: ${inputPath}`;
      });
    },
  },

  {
    id: 'touch.lightbox-horizontal-swipe-paging',
    packageName: 'core', component: 'Lightbox', fixture: 'GalleryWithZoom',
    devices: ['mobile-touch'],
    engines: ['chromium'],
    engineNote: 'WebKit cannot synthesize the required input by any means: gestures are owned by TouchEvents in mobile emulation (upstream GestureHost.ts:4379-4396 and the port agree), touch-type pointer events are inert pairing-only input in both implementations, and new Touch()/TouchEvent() constructors throw in WebKit while Playwright exposes no raw touch channel for it. Chromium CDP Input.dispatchTouchEvent produces real trusted touch events — the correct-input proof.',
    title: 'Lightbox horizontal touch swipe paging',
    matrix: ['Lightbox touch paging', 'swipe gestures'],
    official: ['LightboxZoom.interaction browser specs: horizontal swipe pages between photos on touch input'],
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Open gallery with zoom'}).first();
      await trigger.waitFor({state: 'visible'});
      const {x, y} = await boundingCenter(trigger);
      await page.touchscreen.tap(x, y);
      const dialog = page.getByRole('dialog').first();
      await dialog.waitFor({state: 'visible', timeout: 3000});

      await check('gallery opens with a page counter', async () => {
        assert((await dialog.textContent())?.includes('1 / 4'), `counter missing in ${JSON.stringify(await dialog.textContent())}`);
      });
      await check('a horizontal left swipe pages to the next photo', async () => {
        // Synthetic-touch approximation (see touchSwipe docs); the probe
        // asserts the component-level gesture wiring, not the physical flick
        // feel. Physical-device verification lives in the manual checklist.
        const box = await dialog.boundingBox();
        assert(box, 'dialog has no bounding box');
        const start = {x: box.x + box.width * 0.7, y: box.y + box.height / 2};
        const inputPath = await touchSwipe(page, start, -box.width * 0.45, 0, 6, 16);
        const paged = await waitFor(async () => (await dialog.textContent())?.includes('2 / 4') || null,
          'counter did not reach 2 / 4 after a horizontal touch swipe', 4000).catch(() => false);
        assert(paged, `horizontal swipe did not page the gallery (input path: ${inputPath}; synthetic touch approximation — verify on a physical device)`);
        return `input path: ${inputPath}`;
      });
    },
  },
];
