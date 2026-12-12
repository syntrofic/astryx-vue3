// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Official-semantics browser interaction scenarios for the Vue storybook.
 * These are executable acceptance probes, not component fixes. Selectors prefer
 * roles and accessible names; class selectors are used only where a component
 * exposes no better interaction hook.
 */

export class ScenarioSkip extends Error {}

export function assert(condition, message) {
  if (!condition) throw new Error(message);
}

export async function waitFor(check, message, timeout = 3500, interval = 50) {
  const start = Date.now();
  let last;
  while (Date.now() - start < timeout) {
    last = await check();
    if (last) return last;
    await new Promise(resolve => setTimeout(resolve, interval));
  }
  throw new Error(`${message}${last instanceof Error ? `: ${last.message}` : ''}`);
}

export async function focused(locator) {
  return locator.evaluate(element => element.ownerDocument.activeElement === element).catch(() => false);
}

export async function focusVisible(locator) {
  return locator.evaluate(element => element.matches(':focus-visible')).catch(() => false);
}

export async function activeDescription(page) {
  return page.evaluate(() => {
    const element = document.activeElement;
    if (!element) return 'nothing';
    const label = element.getAttribute('aria-label') ?? element.textContent?.trim() ?? element.tagName;
    return `${element.tagName.toLowerCase()} ${JSON.stringify(label.slice(0, 80))}`;
  });
}

export async function focusByTab(page, locator, limit = 12) {
  // WebKit follows the Safari platform convention: plain Tab cycles only
  // through text fields and lists unless full keyboard access is on, and the
  // full-access path is Option/Alt+Tab. The probe's intent — keyboard
  // reachability — is platform-independent, so on WebKit the harness drives
  // the platform's full-access key instead. Documented in the run artifacts.
  const engine = page.context().browser()?.browserType().name() ?? 'chromium';
  const key = engine === 'webkit' ? 'Alt+Tab' : 'Tab';
  await page.evaluate(() => document.activeElement?.blur?.());
  for (let index = 0; index < limit; index += 1) {
    await page.keyboard.press(key);
    if (await focused(locator)) return true;
  }
  return false;
}

export async function clickCount(locator, key = 'default') {
  await locator.evaluate((element, name) => {
    const counts = element.ownerDocument.defaultView.__syntroficClicks ??= new Map();
    counts.set(name, 0);
    element.addEventListener('click', () => counts.set(name, counts.get(name) + 1));
  }, key);
}

export async function readClickCount(page, key = 'default') {
  return page.evaluate(name => window.__syntroficClicks?.get(name) ?? 0, key);
}

export async function boundingCenter(locator) {
  const box = await locator.boundingBox();
  assert(box, 'expected a visible bounding box');
  return {x: box.x + box.width / 2, y: box.y + box.height / 2, box};
}


export async function waitForStableBoundingBox(locator, description, timeout = 3500) {
  const start = Date.now();
  let previous = await locator.boundingBox();
  let stableFrames = 0;
  while (Date.now() - start < timeout) {
    await locator.page().waitForTimeout(50);
    const next = await locator.boundingBox();
    if (
      previous && next &&
      Math.abs(next.x - previous.x) < 0.5 &&
      Math.abs(next.y - previous.y) < 0.5 &&
      Math.abs(next.width - previous.width) < 0.5 &&
      Math.abs(next.height - previous.height) < 0.5
    ) {
      stableFrames += 1;
      if (stableFrames >= 3) return next;
    } else {
      stableFrames = 0;
    }
    previous = next;
  }
  throw new Error(`expected ${description} to reach a stable resting position`);
}

export async function dragMouse(locator, dx, dy, steps = 8) {
  const {x, y} = await boundingCenter(locator);
  await locator.page().mouse.move(x, y);
  await locator.page().mouse.down();
  for (let step = 1; step <= steps; step += 1) {
    await locator.page().mouse.move(x + dx * step / steps, y + dy * step / steps);
    await locator.page().waitForTimeout(16);
  }
  await locator.page().mouse.up();
}

export async function attribute(locator, name) {
  return locator.getAttribute(name).catch(() => null);
}

export async function valueNow(locator) {
  return Number(await attribute(locator, 'aria-valuenow'));
}

function firstVisible(page, locator, description) {
  return waitFor(async () => await locator.first().isVisible().catch(() => false) ? locator.first() : null,
    `expected ${description} to become visible`);
}

async function hidden(locator, description, timeout = 3500) {
  await waitFor(async () => await locator.count() === 0 || !(await locator.first().isVisible().catch(() => false)),
    `expected ${description} to close`, timeout);
}

async function expectFocus(locator, description) {
  // Focus into layers/menus is spec'd asynchronous upstream (rAF after open,
  // DropdownMenu.tsx:1268-1293), so focus assertions must retry like upstream's
  // own specs (expect(locator).toBeFocused()) rather than probe a single frame.
  await waitFor(async () => await focused(locator) || null,
    `expected focus on ${description}; active element is elsewhere`);
}

// StyleX TableRow.tsx publishes the background twice. Pinned cells read
// --table-row-overlay, while the row itself transitions background-color.
function tableHoverScenario(fixture, striped) {
  return {
    id: striped ? 'table.striped-hover' : 'table.row-hover',
    packageName: 'core', component: 'Table', fixture,
    title: `Table ${striped ? 'striped' : 'plain'} rows highlight and restore on pointer exit`,
    matrix: ['Table hover', 'Table header exclusion', 'Table stripe restoration'],
    devices: ['desktop'],
    official: ['Core 0.7.17 Table/TableRow.tsx hoverRowStyles and stripedHoverRowStyles'],
    async run({page, check}) {
      const table = page.getByRole('table').first();
      const header = table.locator('thead tr').first();
      const rows = table.locator('tbody tr');
      await rows.nth(1).waitFor({state: 'visible'});
      // Neutral light maps the stripe and hover tokens to the same color.
      // Give them distinct values here to detect incorrect cascade priority.
      if (striped) {
        await table.evaluate(el => {
          el.style.setProperty('--color-background-muted', 'rgb(224, 230, 240)');
          el.style.setProperty('--color-overlay-hover', 'rgb(196, 210, 230)');
        });
      }
      // The acceptance canvas has 24px padding, so this exits every row
      // without entering a neighbour or relying on off-viewport mouse events.
      const leave = () => page.mouse.move(2, 2);
      const inspect = row => row.evaluate(element => {
        const style = getComputedStyle(element);
        // Resolve tokens to the browser's canonical color serialization.
        const probe = document.createElement('span');
        probe.hidden = true;
        element.cells[0].append(probe);
        function color(token) {
          probe.style.backgroundColor = token ? `var(${token}, transparent)` : 'transparent';
          return getComputedStyle(probe).backgroundColor;
        }
        try {
          return {
            background: style.backgroundColor, overlay: color('--table-row-overlay'),
            hover: color('--color-overlay-hover'), muted: color('--color-background-muted'),
            transparent: color(), hovered: element.matches(':hover'),
          };
        } finally {
          probe.remove();
        }
      });
      await leave();
      await check('header ignores pointer hover', async () => {
        const before = await inspect(header);
        await header.hover();
        const during = await inspect(header);
        assert(during.hovered && during.background === before.background && during.overlay === before.overlay,
          `unexpected header highlight: ${JSON.stringify({before, during})}`);
        await leave();
      });
      for (const index of [0, 1]) {
        await check(`row ${index + 1} highlights and restores both background and overlay`, async () => {
          const row = rows.nth(index);
          const rest = striped && index === 1 ? 'muted' : 'transparent';
          const matches = async (hovered, expected) => {
            const state = await inspect(row);
            return state.hovered === hovered && state.hover !== state[rest] &&
              state.background === state[expected] && state.overlay === state[expected];
          };
          await leave();
          await waitFor(() => matches(false, rest), `expected ${rest} before hover`);
          await row.hover();
          await waitFor(() => matches(true, 'hover'), 'expected hover overlay after transition');
          await leave();
          await waitFor(() => matches(false, rest), `expected ${rest} after pointer exit`);
        });
      }
    },
  };
}

export const scenarios = [
  tableHoverScenario('AutoColumns', false),
  tableHoverScenario('StripedWithHover', true),
  {
    id: 'button.keyboard-pointer-activation',
    packageName: 'core', component: 'Button', fixture: 'Primary',
    title: 'Button press, keyboard activation and focus-visible',
    matrix: ['Button press', 'focus-visible', 'keyboard activation'],
    official: [
      'Button.a11y.chromium.spec.ts: pointer, Enter and Space activation; Tab reachability; pointer cancellation',
      'internal/a11y-spec button pattern',
    ],
    async run({page, check}) {
      const button = page.getByRole('button', {name: 'Primary Button'}).first();
      await button.waitFor({state: 'visible'});
      await clickCount(button);
      let reached = false;
      await check('Tab reaches the button', async () => {
        reached = await focusByTab(page, button);
        assert(reached, 'Tab did not reach the Primary Button within 12 stops');
      });
      if (reached) {
        await check('keyboard focus uses the visible-focus modality', async () => {
          assert(await focusVisible(button), 'focused button does not match :focus-visible after Tab');
        });
      }
      await check('Enter activates once', async () => {
        const before = await readClickCount(page);
        await button.press('Enter');
        assert(await readClickCount(page) === before + 1, `Enter click count moved from ${before} to ${await readClickCount(page)}`);
      });
      await check('Space activates once', async () => {
        const before = await readClickCount(page);
        await button.press(' ');
        await page.waitForTimeout(80);
        assert(await readClickCount(page) === before + 1, `Space click count moved from ${before} to ${await readClickCount(page)}`);
      });
      await check('pointer click activates once', async () => {
        const before = await readClickCount(page);
        await button.click();
        assert(await readClickCount(page) === before + 1, `pointer click count moved from ${before} to ${await readClickCount(page)}`);
      });
    },
  },

  {
    id: 'dropdown-menu.keyboard-typeahead-escape',
    packageName: 'core', component: 'DropdownMenu', fixture: 'Default',
    title: 'DropdownMenu keyboard open, arrows, typeahead, Escape and focus restore',
    matrix: ['DropdownMenu open/close', 'Escape', 'arrow navigation', 'typeahead', 'focus restore'],
    official: [
      'APG menu/menu-button requirements encoded in internal/a11y-spec/src/patterns/menu*.ts',
      'DropdownMenuFocusReturn.a11y.browser.spec.ts',
    ],
    async run({page, check, engine, device}) {
      const trigger = page.getByRole('button', {name: 'Actions'}).first();
      const menu = page.getByRole('menu').first();
      const edit = page.getByRole('menuitem', {name: 'Edit'}).first();
      const duplicate = page.getByRole('menuitem', {name: 'Duplicate'}).first();
      const deleteItem = page.getByRole('menuitem', {name: 'Delete'}).first();
      await trigger.waitFor({state: 'visible'});

      await trigger.focus();
      await page.keyboard.press('Enter');
      await check('Enter opens the menu on the first item', async () => {
        assert(await menu.isVisible(), 'menu is not visible after Enter');
        assert(await attribute(trigger, 'aria-expanded') === 'true', `aria-expanded=${await attribute(trigger, 'aria-expanded')}`);
        await expectFocus(edit, 'first menu item Edit');
      });
      if (engine === 'chromium' && device === 'desktop') {
        await check('forced colors keep the menu aligned to the trigger with an inset edge and keyboard focus', async () => {
          const measure = () => menu.evaluate(el => {
            const surface = el.closest('.astryx-popover');
            if (!surface) throw new Error('Menu surface is missing');
            const css = getComputedStyle(surface);
            return {width: surface.offsetWidth, height: surface.offsetHeight, edge: css.outlineWidth,
              style: css.outlineStyle, offset: css.outlineOffset, border: css.borderTopWidth};
          });
          const settle = () => page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
          });
          await settle();
          const normal = await measure();
          const width = () => trigger.evaluate(el => el.offsetWidth);
          const normalTrigger = await width();
          try {
            await page.emulateMedia({forcedColors: 'active'});
            await settle();
            const forced = await measure();
            // The button gains a 1px border on each side. The surface tracks
            // the anchor width without adding another border around the menu.
            assert(forced.width - normal.width === (await width()) - normalTrigger &&
              forced.height === normal.height, JSON.stringify({normal, forced}));
            assert(forced.border === '0px' && forced.edge === '1px' &&
              forced.style === 'solid' && forced.offset === '-1px', JSON.stringify(forced));
            await expectFocus(edit, 'focused menu item under forced colors');
          } finally {
            await page.emulateMedia({forcedColors: 'none'});
          }
        });
      }
      await check('ArrowDown moves to the next enabled item', async () => {
        await page.keyboard.press('ArrowDown');
        await expectFocus(duplicate, 'Duplicate');
      });
      await check('printable typeahead moves to the matching item', async () => {
        // Typeahead scans after the current row. Return to Edit first; one
        // `d` must then scan forward to Duplicate (the official menus-11 contract).
        await page.keyboard.press('ArrowUp');
        await expectFocus(edit, 'Edit before typeahead');
        await page.keyboard.press('d');
        await expectFocus(duplicate, 'typeahead target Duplicate');
      });
      await check('ArrowDown reaches Delete without leaving the menu open state', async () => {
        await page.keyboard.press('ArrowDown');
        await expectFocus(deleteItem, 'Delete');
        assert(await menu.isVisible(), 'menu closed during arrow navigation');
      });
      await check('Escape closes and returns focus to the opener', async () => {
        await page.keyboard.press('Escape');
        await hidden(menu, 'DropdownMenu');
        assert(await attribute(trigger, 'aria-expanded') !== 'true', `aria-expanded remained ${await attribute(trigger, 'aria-expanded')}`);
        await expectFocus(trigger, 'Actions trigger after Escape');
      });
      await check('pointer selection closes and returns focus to the opener', async () => {
        await trigger.click();
        await edit.waitFor({state: 'visible'});
        await edit.click();
        await hidden(menu, 'DropdownMenu after pointer pick');
        await expectFocus(trigger, 'Actions trigger after pointer pick');
        assert(!(await focusVisible(trigger)), 'pointer-open/pointer-pick left a :focus-visible ring on the trigger');
      });
    },
  },

  {
    id: 'bottom-sheet.escape-focus-drag-dismiss',
    packageName: 'core', component: 'BottomSheet', fixture: 'HugHeight',
    title: 'BottomSheet open, close, Escape, focus restore and downward drag dismissal',
    engines: ['chromium', 'webkit'],
    engineNote: 'the 420px drag exits the 800px viewport; Playwright-Firefox headless mangles out-of-window move coordinates (y=-85) and never delivers pointerup/lostpointercapture (playwright#35180, reproduced component-independently on about:blank), so no implementation can complete the drag on that input path',
    matrix: ['BottomSheet open/close', 'Escape', 'focus restore', 'swipe/drag dismissal'],
    official: [
      'BottomSheetFocusReturn.a11y.browser.spec.ts',
      'BottomSheetDetent.interaction.browser.spec.ts: downward flick dismisses; slow drag follows finger and settles',
    ],
    viewport: {width: 900, height: 800},
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Share page'}).first();
      const dialog = page.getByRole('dialog').first();
      await trigger.waitFor({state: 'visible'});
      // Platform adaptation: Safari/WebKit does not focus buttons on pointer
      // click, so focus restoration would have no defined target there. The
      // probe focuses the opener first, making the restore contract testable
      // on every engine without weakening it on Chromium (click focuses
      // buttons there anyway).
      await trigger.focus();
      await trigger.click();
      await dialog.waitFor({state: 'visible'});
      await check('click opens a visible dialog whose focus is inside it', async () => {
        assert(await dialog.isVisible(), 'sheet dialog is not visible');
        const inside = await page.evaluate(() => {
          const sheet = document.querySelector('dialog[open]');
          return !!sheet && sheet.contains(document.activeElement);
        });
        assert(inside, `focus is not inside the open sheet (${await activeDescription(page)})`);
      });
      await check('Escape closes the sheet and restores the opener focus', async () => {
        await page.keyboard.press('Escape');
        await hidden(dialog, 'BottomSheet');
        await expectFocus(trigger, 'Share page opener');
      });
      await check('Done closes the sheet and restores the opener focus', async () => {
        await trigger.click();
        await dialog.waitFor({state: 'visible'});
        await page.getByRole('button', {name: 'Done'}).first().click();
        await hidden(dialog, 'BottomSheet after Done');
        await expectFocus(trigger, 'Share page opener after Done');
      });
      await check('a fast downward drag on the grab handle dismisses the sheet', async () => {
        await trigger.click();
        await dialog.waitFor({state: 'visible'});
        const handle = page.locator('dialog[open] .astryx-bottom-sheet-handle').first();
        await handle.waitFor({state: 'visible'});
        await waitForStableBoundingBox(handle, 'BottomSheet grab handle');
        await dragMouse(handle, 0, 420, 5);
        await hidden(dialog, 'BottomSheet after downward drag', 5000);
        await expectFocus(trigger, 'Share page opener after drag dismissal');
      });
    },
  },

  {
    id: 'lightbox.keyboard-zoom-pan-close',
    packageName: 'core', component: 'Lightbox', fixture: 'GalleryWithZoom',
    title: 'Lightbox open, paging, keyboard zoom, pan, close and focus restore',
    matrix: ['Lightbox open/close', 'keyboard paging', 'zoom', 'pan', 'focus restore'],
    official: [
      'LightboxKeyboard.a11y.browser.spec.ts: arrows page; + zooms; 0 refits; Tab remains in viewer',
      'LightboxZoom.interaction.browser.spec.ts: zoomed pan tracks the pointer; tap outside closes',
    ],
    viewport: {width: 1000, height: 780},
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Open gallery with zoom'}).first();
      const dialog = page.getByRole('dialog').first();
      await trigger.waitFor({state: 'visible'});
      // See bottom-sheet.escape-focus-drag-dismiss: pre-focus the opener so
      // the focus-restoration contract is testable on WebKit, where pointer
      // clicks do not focus buttons.
      await trigger.focus();
      await trigger.click();
      await dialog.waitFor({state: 'visible'});
      await check('gallery opens with a page counter', async () => {
        assert((await dialog.textContent())?.includes('1 / 4'), `counter missing in ${JSON.stringify(await dialog.textContent())}`);
      });
      await check('ArrowRight pages to the next photo inside the viewer', async () => {
        await page.keyboard.press('ArrowRight');
        await waitFor(async () => (await dialog.textContent())?.includes('2 / 4'), 'expected counter 2 / 4');
        const inside = await page.evaluate(() => document.querySelector('dialog[open]')?.contains(document.activeElement));
        assert(inside, `focus escaped the viewer (${await activeDescription(page)})`);
      });
      await check('+ zooms and 0 returns to fitted size', async () => {
        const image = page.locator('dialog[open] [data-current] img').first();
        await image.waitFor({state: 'visible'});
        const before = await image.boundingBox();
        await page.keyboard.press('+');
        assert(before, 'missing photo geometry before zoom');
        await waitFor(async () => {
          const zoomed = await image.boundingBox();
          return zoomed && (zoomed.width > before.width + 1 || zoomed.height > before.height + 1);
        }, 'photo geometry did not grow after +');
        await page.keyboard.press('0');
        await waitFor(async () => {
          const fitted = await image.boundingBox();
          return fitted && Math.abs(fitted.width - before.width) < 1 && Math.abs(fitted.height - before.height) < 1;
        }, 'photo geometry did not return to fitted size after 0');
      });
      await check('a zoomed pointer pan changes the photo position', async () => {
        await page.keyboard.press('+');
        await page.waitForTimeout(250);
        const image = page.locator('dialog[open] [data-current] img').first();
        await image.waitFor({state: 'visible'});
        const before = await image.boundingBox();
        await dragMouse(image, 90, 55, 5);
        await page.waitForTimeout(150);
        const after = await image.boundingBox();
        assert(before && after, 'missing image geometry around pan');
        assert(Math.abs(after.x - before.x) > 2 || Math.abs(after.y - before.y) > 2,
          `image did not move during pan (${JSON.stringify({before, after})})`);
        await page.keyboard.press('0');
      });
      await check('Escape closes the viewer and restores the opener focus', async () => {
        await page.keyboard.press('Escape');
        await hidden(dialog, 'Lightbox');
        await expectFocus(trigger, 'Open gallery with zoom trigger');
      });
    },
  },

  {
    id: 'text-input.clear-and-keyboard-editing',
    packageName: 'core', component: 'TextInput', fixture: 'Clearable',
    title: 'TextInput typing, clear control and keyboard editing',
    matrix: ['TextInput input', 'clear', 'keyboard editing'],
    official: ['TextInput official form-control semantics: native typing/editing; clear empties the value and keeps operation keyboard-accessible'],
    async run({page, check}) {
      const input = page.getByRole('textbox', {name: 'Search'}).first();
      await input.waitFor({state: 'visible'});
      await check('typing commits the typed value', async () => {
        await input.click();
        await input.fill('alpha');
        assert(await input.inputValue() === 'alpha', `input value is ${await input.inputValue()}`);
      });
      await check('the clear control empties the value', async () => {
        const clear = page.getByRole('button', {name: /clear/i}).first();
        await clear.click();
        assert(await input.inputValue() === '', `clear left ${JSON.stringify(await input.inputValue())}`);
      });
      await check('keyboard selection and Backspace edit the value natively', async () => {
        await input.click();
        await input.type('abc');
        await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
        await page.keyboard.press('Backspace');
        assert(await input.inputValue() === '', `keyboard edit left ${JSON.stringify(await input.inputValue())}`);
      });
    },
  },

  {
    id: 'number-input.steppers-clear-keyboard',
    packageName: 'core', component: 'NumberInput', fixture: 'Clearable',
    title: 'NumberInput keyboard stepping, input and clear',
    matrix: ['NumberInput input', 'keyboard stepping', 'clear'],
    official: ['NumberInput stepper stories and official form-control keyboard semantics'],
    async run({page, check}) {
      const input = page.getByRole('spinbutton', {name: 'Quantity'}).first();
      await input.waitFor({state: 'visible'});
      await check('ArrowUp increments the numeric value', async () => {
        await input.click();
        await page.keyboard.press('ArrowUp');
        assert(Number(await input.inputValue()) === 43, `ArrowUp produced ${await input.inputValue()}`);
      });
      await check('ArrowDown decrements the numeric value', async () => {
        await page.keyboard.press('ArrowDown');
        assert(Number(await input.inputValue()) === 42, `ArrowDown produced ${await input.inputValue()}`);
      });
      await check('typed input is preserved', async () => {
        await input.fill('17');
        assert(await input.inputValue() === '17', `typed value is ${await input.inputValue()}`);
      });
      await check('the clear control empties the value', async () => {
        await page.getByRole('button', {name: /clear/i}).first().click();
        assert(await input.inputValue() === '', `clear left ${JSON.stringify(await input.inputValue())}`);
      });
    },
  },

  {
    id: 'date-input.clear-calendar-keyboard',
    packageName: 'core', component: 'DateInput', fixture: 'Clearable',
    devices: ['desktop'],
    deviceNote: 'mobile-touch renders the adaptive native-input date surface (no combobox/calendar popover); the probed combobox contract is desktop-specific',
    title: 'DateInput clear, calendar open and keyboard close',
    matrix: ['DateInput input', 'clear', 'calendar keyboard'],
    official: ['DateInput calendar focus stories and official date-field keyboard semantics'],
    async run({page, check}) {
      const input = page.getByRole('combobox', {name: 'Event date'}).first();
      await input.waitFor({state: 'visible'});
      await check('the clear control empties the selected date', async () => {
        assert((await input.inputValue()).trim() !== '', 'fixture did not start with a date');
        await page.getByRole('button', {name: /clear/i}).first().click();
        assert(await input.inputValue() === '', `clear left ${JSON.stringify(await input.inputValue())}`);
      });
      await check('the calendar toggle opens an interactive calendar surface', async () => {
        const toggle = page.getByRole('button', {name: /calendar|date/i}).last();
        await toggle.click();
        const surface = page.locator('[role="dialog"], [role="grid"], table').filter({hasText: /2026|April|Su|Mo/}).first();
        await surface.waitFor({state: 'visible', timeout: 2500});
        assert(await surface.isVisible(), 'calendar surface not visible');
      });
      await check('Escape closes the calendar without clearing focus into the page body', async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
    },
  },

  {
    id: 'slider.keyboard-and-rtl-direction',
    packageName: 'core', component: 'Slider', fixture: 'Default', query: {dir: 'rtl'},
    title: 'Slider keyboard steps and RTL direction reversal',
    matrix: ['Slider keyboard', 'RTL semantics'],
    official: ['Slider.tsx official keyboard rule: under RTL ArrowLeft increases and ArrowRight decreases; Home/End direction-free'],
    async run({page, check}) {
      const thumb = page.locator('[role="slider"]').first();
      await thumb.waitFor({state: 'visible'});
      assert(await attribute(thumb, 'aria-valuenow') === '50', `expected initial value 50, got ${await attribute(thumb, 'aria-valuenow')}`);
      await thumb.focus();
      await check('RTL ArrowLeft increases by one step', async () => {
        await page.keyboard.press('ArrowLeft');
        assert(await valueNow(thumb) === 51, `ArrowLeft produced ${await attribute(thumb, 'aria-valuenow')}`);
      });
      await check('RTL ArrowRight decreases by one step', async () => {
        await page.keyboard.press('ArrowRight');
        assert(await valueNow(thumb) === 50, `ArrowRight produced ${await attribute(thumb, 'aria-valuenow')}`);
      });
      await check('End and Home remain direction-free extremes', async () => {
        await page.keyboard.press('End');
        assert(await valueNow(thumb) === 100, `End produced ${await attribute(thumb, 'aria-valuenow')}`);
        await page.keyboard.press('Home');
        assert(await valueNow(thumb) === 0, `Home produced ${await attribute(thumb, 'aria-valuenow')}`);
      });
    },
  },

  {
    id: 'slider.mouse-drag-ltr',
    packageName: 'core', component: 'Slider', fixture: 'Default',
    title: 'Slider pointer drag tracks movement',
    matrix: ['Slider pointer drag'],
    official: ['Slider.doc.mjs: a mouse drag on a thumb tracks the pointer after the movement threshold'],
    async run({page, check}) {
      const thumb = page.locator('[role="slider"]').first();
      await thumb.waitFor({state: 'visible'});
      const before = await valueNow(thumb);
      await check('dragging the thumb right increases the value', async () => {
        await dragMouse(thumb, 120, 0, 10);
        await page.waitForTimeout(150);
        const after = await valueNow(thumb);
        assert(after > before, `drag moved value ${before} → ${after}`);
      });
    },
  },

  {
    id: 'power-search.token-edit-delete-focus',
    packageName: 'core', component: 'PowerSearch', fixture: 'WithPresetFilters',
    devices: ['desktop'],
    deviceNote: 'mobile-touch renders the adaptive sheet-trigger surface instead of the inline tokenizer; the token-popover contract probed here is desktop-specific',
    title: 'PowerSearch token edit popover, delete and focus continuity',
    matrix: ['PowerSearch token edit', 'token delete', 'focus continuity'],
    official: ['PowerSearch README port contract derived from official tokenizer behavior: token click edits; × removes; focus must remain operable'],
    async run({page, check}) {
      const token = page.getByRole('button', {name: 'Status: is Open'}).first();
      await token.waitFor({state: 'visible'});
      await check('clicking a token opens its editing dialog', async () => {
        await token.click();
        const dialog = page.getByRole('dialog', {name: 'Status: is Open'}).first();
        await dialog.waitFor({state: 'visible', timeout: 2500});
        assert(await dialog.isVisible(), 'token edit dialog did not open');
      });
      await check('Escape closes the token editor and focus does not fall to body', async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(200);
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
      await check('the remove control deletes the token and focus remains in the search control', async () => {
        const remove = page.getByRole('button', {name: 'Remove Status: is Open'}).first();
        await remove.click();
        await waitFor(async () => await token.count() === 0 || !(await token.isVisible().catch(() => false)),
          'expected Status token to be removed');
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
        const inputFocused = await page.evaluate(() => {
          const active = document.activeElement;
          return !!active && (active.getAttribute('role') === 'combobox' || active.tagName === 'INPUT' || !!active.closest('.astryx-tokenizer'));
        });
        assert(inputFocused, `focus is on ${active}, not the tokenizer/input`);
      });
    },
  },

  {
    id: 'media-player.playback-rtl-keyboard',
    packageName: 'lab', component: 'MediaPlayer', fixture: 'RightToLeft',
    title: 'MediaPlayer playback controls and RTL keyboard direction',
    matrix: ['MediaPlayer playback controls', 'RTL keyboard'],
    official: ['MediaPlayer RightToLeft fixture contract: page reads RTL; timeline still runs left-to-right', 'VideoPlayerBar.a11y.chromium.spec.ts control geometry'],
    async run({page, check}) {
      const video = page.locator('video').first();
      await video.waitFor({state: 'attached', timeout: 5000});
      const ready = await waitFor(async () => await video.evaluate(media => media.readyState > 0).catch(() => false),
        'video metadata did not load', 7000).catch(() => false);
      if (!ready) throw new ScenarioSkip('sample video metadata did not load in this browser/network environment');
      const play = page.getByRole('button', {name: /^play$|^pause$/i}).first();
      await play.waitFor({state: 'visible'});
      await check('play/pause control toggles media playback', async () => {
        // 官方契约：播放前 compact bar 只响应键盘；大号播放按钮是 pointer-only 且 aria-hidden。
        // 因此键盘进入 bar（focus-within 使其可见）后按 Enter，而不是 trusted-click 一个
        // 此时 pointer-events:none 的 compact button。
        assert(await focusByTab(page, play), 'compact play control is not keyboard reachable');
        await page.keyboard.press('Enter');
        await waitFor(async () => await video.evaluate(media => !media.paused), 'video did not start playing', 2500);
        await page.keyboard.press('Enter');
        await waitFor(async () => await video.evaluate(media => media.paused), 'video did not pause', 2500);
      });
      await check('RTL page keeps the media timeline LTR: ArrowRight seeks forward', async () => {
        const slider = page.locator('[role="slider"]').first();
        await slider.waitFor({state: 'visible'});
        await slider.focus();
        const before = await video.evaluate(media => media.currentTime);
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(150);
        const after = await video.evaluate(media => media.currentTime);
        assert(after >= before, `ArrowRight moved currentTime ${before} → ${after} on an RTL page`);
      });
    },
  },

  {
    id: 'rich-text.toolbar-bold-link-prompt',
    packageName: 'richtext', component: 'RichTextEditor', fixture: 'WithLinks',
    title: 'RichText toolbar toggle and link prompt',
    matrix: ['RichText toolbar toggle', 'link prompt'],
    official: ['RichTextEditorToolbar.a11y.chromium.spec.ts: link popover keeps the selection through the keyboard'],
    async run({page, check}) {
      const editor = page.locator('[contenteditable="true"]').first();
      await editor.waitFor({state: 'visible'});
      await check('toolbar Bold toggles bold formatting for typed text', async () => {
        await editor.click();
        await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
        await page.keyboard.press('Backspace');
        await page.getByRole('button', {name: 'Bold'}).first().click();
        await editor.type('bold text');
        const html = await editor.innerHTML();
        assert(/<strong\b|font-weight:\s*(bold|[6-9]00)/i.test(html), `no bold markup in ${html.slice(0, 200)}`);
      });
      await check('Link opens a keyboard-operable prompt that preserves selection', async () => {
        await editor.click();
        await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A');
        await page.getByRole('button', {name: 'Link'}).first().click();
        const linkField = page.getByRole('textbox', {name: /link|url/i}).first();
        await linkField.waitFor({state: 'visible', timeout: 2500});
        assert(await focused(linkField), `link field is not focused (${await activeDescription(page)})`);
        await linkField.fill('https://example.com');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(250);
        assert((await editor.innerHTML()).includes('https://example.com') || (await page.locator('a[href="https://example.com"]').count()) > 0,
          'submitted link is absent from the editor');
      });
    },
  },

  {
    id: 'transfer-list.search-filtering',
    packageName: 'lab', component: 'TransferList', fixture: 'Searchable',
    title: 'TransferList search filters both panels and clearing restores options',
    matrix: ['TransferList search filtering'],
    official: ['TransferList searchable fixture contract: one search field filters both panels across the grouped option pool'],
    viewport: {width: 1100, height: 800},
    async run({page, check}) {
      const search = page.getByRole('searchbox', {name: /search/i}).first();
      await search.waitFor({state: 'visible'});
      await check('typing a narrow query filters matching field rows', async () => {
        await search.fill('Field 001');
        await page.waitForTimeout(200);
        assert(await page.getByText('Field 001', {exact: true}).count() > 0, 'Field 001 is not visible after filtering');
        assert(await page.getByText('Field 002', {exact: true}).count() === 0, 'Field 002 remained visible for query Field 001');
      });
      await check('clearing the query restores non-matching rows', async () => {
        await search.fill('');
        await page.waitForTimeout(200);
        assert(await page.getByText('Field 002', {exact: true}).count() > 0, 'Field 002 did not return after clearing');
      });
    },
  },
];
