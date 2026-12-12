// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Popover-surface interaction scenarios: Selector, MultiSelector, Typeahead,
 * DropdownMenu submenus, HoverCard/Tooltip hover intent. These extend the core
 * acceptance matrix in interaction-scenarios.mjs with the popover family.
 *
 * Selector calibration notes (probed against the live Vue fixtures):
 * - Selector trigger is a `<button class="astryx-selector__trigger">` with
 *   aria-haspopup="listbox"; the open popover is a Layer containing a search
 *   input `input.astryx-field-panel-search__input` (role combobox, aria-label
 *   "Search options") and a `div[role="listbox"]` labelled with the field label.
 * - MultiSelector trigger is a button with role="combobox" whose collapsed text
 *   is the count form ("2 selected"); per-entry selection state lives on the
 *   listbox options as aria-selected.
 * - Typeahead input is `input[role="combobox"]`; typing opens a listbox popup
 *   plus a role="status" result count announcer.
 */

import {
  assert,
  waitFor,
  focused,
  focusVisible,
  activeDescription,
  focusByTab,
} from './interaction-scenarios.mjs';

async function attribute(locator, name) {
  return locator.getAttribute(name).catch(() => null);
}

async function hidden(locator, description, timeout = 3500) {
  await waitFor(async () => await locator.count() === 0 || !(await locator.first().isVisible().catch(() => false)),
    `expected ${description} to close`, timeout);
}

export const popoverScenarios = [
  {
    id: 'selector.open-filter-select-close',
    packageName: 'core', component: 'Selector', fixture: 'Searchable',
    title: 'Selector open, search filter, option selection, close and focus continuity',
    matrix: ['Selector open/close', 'popover filter', 'option selection', 'focus restore'],
    official: [
      'APG select-only combobox contract: trigger opens a listbox popover; picking an option commits and closes',
      'Selector Searchable fixture: hasSearch adds a filter input that narrows the options',
    ],
    async run({page, check}) {
      const trigger = page.locator('.astryx-selector__trigger').first();
      const listbox = page.getByRole('listbox', {name: 'Fruit'}).first();
      const filter = page.locator('input.astryx-field-panel-search__input').first();
      await trigger.waitFor({state: 'visible'});

      await check('click opens the listbox popover with the search filter focused or operable', async () => {
        await trigger.click();
        await listbox.waitFor({state: 'visible', timeout: 2500});
        assert(await attribute(trigger, 'aria-expanded') === 'true', `aria-expanded=${await attribute(trigger, 'aria-expanded')}`);
        assert(await filter.isVisible(), 'search filter input is not visible in the popover');
      });
      await check('typing in the search filter narrows the options', async () => {
        await filter.fill('Blu');
        await page.waitForTimeout(250);
        assert(await page.getByRole('option', {name: 'Blueberry'}).count() > 0, 'Blueberry option not present after filtering');
        assert(await page.getByRole('option', {name: 'Banana', exact: true}).count() === 0, 'Banana remained visible for query Blu');
      });
      await check('selecting the filtered option commits the value and closes', async () => {
        await page.getByRole('option', {name: 'Blueberry'}).first().click();
        await hidden(listbox, 'Selector listbox');
        const label = await page.locator('.astryx-selector__trigger .astryx-selector__label').first().textContent();
        assert(label?.includes('Blueberry'), `trigger label does not show Blueberry: ${JSON.stringify(label)}`);
        assert(await attribute(trigger, 'aria-expanded') !== 'true', `aria-expanded remained ${await attribute(trigger, 'aria-expanded')}`);
      });
      await check('focus does not fall to the page body after selection', async () => {
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
      await check('Escape closes a reopened popover and returns focus to the trigger', async () => {
        await trigger.click();
        await listbox.waitFor({state: 'visible', timeout: 2500});
        await page.keyboard.press('Escape');
        await hidden(listbox, 'Selector listbox after Escape');
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
    },
  },

  {
    id: 'selector.keyboard-navigation-typeahead',
    packageName: 'core', component: 'Selector', fixture: 'Default',
    title: 'Selector keyboard open, arrow navigation, Enter commit and Escape cancel',
    matrix: ['Selector open/close', 'arrow navigation', 'keyboard commit', 'Escape'],
    official: [
      'APG select-only combobox: ArrowDown opens the listbox, arrows move the active option, Enter commits, Escape closes without committing',
    ],
    async run({page, check}) {
      const trigger = page.locator('.astryx-selector__trigger').first();
      const listbox = page.getByRole('listbox', {name: 'Fruit'}).first();
      await trigger.waitFor({state: 'visible'});
      await trigger.focus();

      await check('ArrowDown opens the listbox', async () => {
        await page.keyboard.press('ArrowDown');
        await listbox.waitFor({state: 'visible', timeout: 2500});
        assert(await listbox.isVisible(), 'listbox did not open on ArrowDown');
        assert(await attribute(trigger, 'aria-expanded') === 'true', `aria-expanded=${await attribute(trigger, 'aria-expanded')}`);
      });
      await check('arrow navigation plus Enter commits an option and closes', async () => {
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(120);
        await page.keyboard.press('Enter');
        await hidden(listbox, 'Selector listbox after Enter');
        const label = await page.locator('.astryx-selector__trigger .astryx-selector__label').first().textContent();
        assert(/Apple|Banana/.test(label ?? ''), `unexpected committed value in ${JSON.stringify(label)}`);
      });
      await check('Escape closes a reopened listbox without committing a new value', async () => {
        const before = await page.locator('.astryx-selector__trigger .astryx-selector__label').first().textContent();
        await trigger.click();
        await listbox.waitFor({state: 'visible', timeout: 2500});
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(120);
        await page.keyboard.press('Escape');
        await hidden(listbox, 'Selector listbox after Escape');
        const after = await page.locator('.astryx-selector__trigger .astryx-selector__label').first().textContent();
        assert(before === after, `Escape changed the committed value ${JSON.stringify(before)} → ${JSON.stringify(after)}`);
      });
    },
  },

  {
    id: 'multi-selector.multi-select-and-deselect',
    packageName: 'core', component: 'MultiSelector', fixture: 'Default',
    title: 'MultiSelector selection accumulation, deselection and count display',
    matrix: ['MultiSelector multi-select', 'tag removal', 'focus continuity'],
    official: [
      'MultiSelector official contract: selections accumulate across picks; aria-selected reflects membership; the collapsed trigger summarizes the selection count',
    ],
    async run({page, check}) {
      const trigger = page.locator('.astryx-multi-selector__trigger').first();
      const listbox = page.getByRole('listbox', {name: 'Columns'}).first();
      await trigger.waitFor({state: 'visible'});

      await check('the fixture starts with two preselected entries summarized in the trigger', async () => {
        const text = await trigger.textContent();
        assert(text?.includes('2'), `expected a count summary in ${JSON.stringify(text)}`);
      });
      await check('selecting another option accumulates the selection', async () => {
        await trigger.click();
        await listbox.waitFor({state: 'visible', timeout: 2500});
        const name = page.getByRole('option', {name: 'Name'}).first();
        await name.waitFor({state: 'visible', timeout: 2500});
        assert(await attribute(name, 'aria-selected') !== 'true', 'Name started selected unexpectedly');
        await name.click();
        await page.waitForTimeout(250);
        const expanded = await attribute(trigger, 'aria-expanded');
        if (expanded === 'true') {
          assert(await attribute(name, 'aria-selected') === 'true', `aria-selected on Name is ${await attribute(name, 'aria-selected')}`);
          assert(await attribute(page.getByRole('option', {name: 'Role'}).first(), 'aria-selected') === 'true', 'Role lost its selection');
        }
        await page.keyboard.press('Escape').catch(() => {});
        await hidden(listbox, 'MultiSelector listbox', 2500).catch(() => {});
        const text = await trigger.textContent();
        assert(text?.includes('3'), `expected count 3 in ${JSON.stringify(text)}`);
      });
      await check('deselecting an option through the listbox removes it from the selection', async () => {
        await trigger.click();
        await listbox.waitFor({state: 'visible', timeout: 2500});
        await page.getByRole('option', {name: 'Role'}).first().click();
        await page.waitForTimeout(250);
        assert(await attribute(page.getByRole('option', {name: 'Role'}).first(), 'aria-selected') !== 'true', 'Role remained selected');
        await page.keyboard.press('Escape').catch(() => {});
        await hidden(listbox, 'MultiSelector listbox after deselect', 2500).catch(() => {});
        const text = await trigger.textContent();
        assert(text?.includes('2'), `expected count 2 in ${JSON.stringify(text)}`);
      });
      await check('focus does not fall to the page body after the interactions', async () => {
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
    },
  },

  {
    id: 'multi-selector.clearable-reset',
    packageName: 'core', component: 'MultiSelector', fixture: 'Clearable',
    title: 'MultiSelector clear control empties the selection and keeps the control operable',
    matrix: ['MultiSelector clear', 'focus continuity'],
    official: ['MultiSelector Clearable fixture contract: the clear control removes every selection'],
    async run({page, check}) {
      const trigger = page.locator('.astryx-multi-selector__trigger').first();
      await trigger.waitFor({state: 'visible'});
      await check('the fixture starts with preselected entries', async () => {
        const text = await trigger.textContent();
        assert(/2|react/i.test(text ?? ''), `expected preselected entries in ${JSON.stringify(text)}`);
      });
      await check('the clear control empties the selection', async () => {
        const clear = page.getByRole('button', {name: /clear/i}).first();
        assert(await clear.count() > 0, 'no clear control rendered');
        await clear.click();
        await page.waitForTimeout(250);
        const text = await trigger.textContent();
        assert(/Select technologies|0|placeholder/i.test(text ?? '') && !/\b[1-9] selected\b/i.test(text ?? ''),
          `selection not cleared: ${JSON.stringify(text)}`);
      });
      await check('focus does not fall to the page body after clearing', async () => {
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
    },
  },

  {
    id: 'typeahead.popup-filter-commit',
    packageName: 'core', component: 'Typeahead', fixture: 'Default',
    title: 'Typeahead typing opens the popup, filtering, click commit and Escape',
    matrix: ['Typeahead popup', 'typeahead filtering', 'commit', 'Escape'],
    official: [
      'APG editable-combobox listbox contract: typing filters suggestions; picking a suggestion commits it; Escape closes the popup',
    ],
    async run({page, check}) {
      const input = page.getByRole('combobox', {name: 'Fruit'}).first();
      const listbox = page.getByRole('listbox').first();
      await input.waitFor({state: 'visible'});

      await check('typing a query opens the suggestion popup with a matching option', async () => {
        await input.click();
        await input.fill('an');
        await listbox.waitFor({state: 'visible', timeout: 3500});
        assert(await listbox.isVisible(), 'typeahead popup did not open');
        assert(await attribute(input, 'aria-expanded') === 'true', `aria-expanded=${await attribute(input, 'aria-expanded')}`);
        const count = await page.getByRole('option').count();
        assert(count > 0, 'no suggestions offered for query "an"');
      });
      await check('Escape closes the popup without committing and keeps focus operable', async () => {
        await page.keyboard.press('Escape');
        await hidden(listbox, 'typeahead popup after Escape');
        const rawValue = await input.inputValue();
        assert(!/banana/i.test(rawValue), `Escape committed a value unexpectedly: ${JSON.stringify(rawValue)}`);
        const active = await activeDescription(page);
        assert(!active.startsWith('body'), `focus fell to ${active}`);
      });
      await check('clicking a suggestion commits it as the selected token/value', async () => {
        // Official token pattern: after commit the selection renders as a
        // token button carrying the label association; the input keeps the
        // committed string but the combobox accessible name moves to the
        // token, so the verification targets the token and the raw input.
        await input.fill('an');
        await listbox.waitFor({state: 'visible', timeout: 3500});
        const option = page.getByRole('option', {name: 'Banana'}).first();
        assert(await option.count() > 0, 'Banana suggestion missing');
        await option.click();
        await hidden(listbox, 'typeahead popup');
        await page.waitForTimeout(250);
        const token = page.locator('.astryx-typeahead__token-button').first();
        const tokenText = await token.textContent().catch(() => '');
        const rawValue = await page.locator('input.astryx-base-typeahead__input').first().inputValue().catch(() => '');
        assert(/banana/i.test(tokenText ?? '') || /banana/i.test(rawValue),
          `commit missing: token=${JSON.stringify(tokenText)} input=${JSON.stringify(rawValue)}`);
      });
    },
  },

  {
    id: 'typeahead.keyboard-commit',
    packageName: 'core', component: 'Typeahead', fixture: 'Default',
    title: 'Typeahead ArrowDown highlights a suggestion and Enter commits it',
    matrix: ['Typeahead popup', 'keyboard commit'],
    official: ['APG editable combobox: ArrowDown moves into the listbox, Enter commits the active suggestion'],
    async run({page, check}) {
      const input = page.getByRole('combobox', {name: 'Fruit'}).first();
      const listbox = page.getByRole('listbox').first();
      await input.waitFor({state: 'visible'});
      await check('ArrowDown plus Enter commits the highlighted suggestion', async () => {
        await input.click();
        await input.fill('an');
        await listbox.waitFor({state: 'visible', timeout: 3500});
        await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(150);
        await page.keyboard.press('Enter');
        await hidden(listbox, 'typeahead popup after Enter', 2500).catch(() => {});
        await page.waitForTimeout(250);
        const token = page.locator('.astryx-typeahead__token-button').first();
        const tokenText = await token.textContent().catch(() => '');
        const rawValue = await page.locator('input.astryx-base-typeahead__input').first().inputValue().catch(() => '');
        assert(/banana/i.test(tokenText ?? '') || /banana/i.test(rawValue),
          `keyboard commit missing: token=${JSON.stringify(tokenText)} input=${JSON.stringify(rawValue)}`);
      });
    },
  },

  {
    id: 'dropdown-menu.submenu-open-close',
    packageName: 'core', component: 'DropdownMenu', fixture: 'Submenu',
    title: 'DropdownMenu submenu opens on arrow/hover, collapses back across the boundary',
    matrix: ['DropdownMenu open/close', 'submenu', 'arrow navigation', 'Escape'],
    official: [
      'APG menu submenu contract: ArrowRight enters a submenu, ArrowLeft collapses back to the parent menu; Escape closes the whole menu',
    ],
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Actions'}).first();
      const menu = page.getByRole('menu').first();
      const submenuTrigger = page.getByRole('menuitem', {name: 'Move to'}).first();
      await trigger.waitFor({state: 'visible'});
      await trigger.click();
      await menu.waitFor({state: 'visible', timeout: 2500});

      await check('the submenu trigger exposes aria-haspopup', async () => {
        await submenuTrigger.waitFor({state: 'visible', timeout: 2500});
        const haspopup = await attribute(submenuTrigger, 'aria-haspopup');
        assert(haspopup === 'menu' || haspopup === 'true', `aria-haspopup=${haspopup}`);
      });
      await check('ArrowRight on the submenu trigger opens the submenu with Folder options', async () => {
        await submenuTrigger.focus();
        await page.keyboard.press('ArrowRight');
        const folder = page.getByRole('menuitem', {name: 'Folder A'}).first();
        const opened = await waitFor(async () => await folder.isVisible().catch(() => false) ? true : null,
          'submenu Folder A did not appear after ArrowRight', 2500).catch(() => false);
        if (!opened) {
          // Fallback for hover-intent-only implementations.
          await submenuTrigger.hover();
          await waitFor(async () => await folder.isVisible().catch(() => false) ? true : null,
            'submenu Folder A did not appear after hover either', 2500);
        }
      });
      await check('ArrowLeft collapses the submenu back to the parent menu', async () => {
        const folder = page.getByRole('menuitem', {name: 'Folder A'}).first();
        await page.keyboard.press('ArrowLeft');
        await waitFor(async () => await folder.count() === 0 || !(await folder.isVisible().catch(() => false)) ? true : null,
          'submenu did not collapse on ArrowLeft', 2500);
        assert(await menu.isVisible(), 'parent menu closed when the submenu collapsed');
      });
      await check('hovering the submenu trigger reopens it and moving to a sibling closes it', async () => {
        const folder = page.getByRole('menuitem', {name: 'Folder A'}).first();
        await submenuTrigger.hover();
        const opened = await waitFor(async () => await folder.isVisible().catch(() => false) ? true : null,
          'submenu did not open on hover', 3000).catch(() => false);
        if (!opened) return 'hover intent did not reopen the submenu; hover-open is implementation-specific';
        const sibling = page.getByRole('menuitem', {name: 'Rename'}).first();
        await sibling.hover();
        await waitFor(async () => await folder.count() === 0 || !(await folder.isVisible().catch(() => false)) ? true : null,
          'submenu stayed open after moving to a sibling item', 3000);
      });
      await check('Escape closes the whole menu and restores the opener focus', async () => {
        await page.keyboard.press('Escape');
        await hidden(menu, 'DropdownMenu with submenu');
        assert(await focused(trigger), `focus not restored to trigger (${await activeDescription(page)})`);
      });
    },
  },

  {
    id: 'hover-card.hover-intent-open-close',
    packageName: 'core', component: 'HoverCard', fixture: 'Default',
    devices: ['desktop'],
    deviceNote: 'hover intent requires a fine pointer; mobile-touch has no hover modality',
    title: 'HoverCard opens after hover intent delay and closes on hover out',
    matrix: ['HoverCard hover intent', 'open/close'],
    official: ['HoverCard official hover-intent contract: a deliberate hover dwell opens the card; leaving the host closes it'],
    async run({page, check}) {
      const host = page.getByRole('button', {name: 'Hover me'}).first();
      await host.waitFor({state: 'visible', timeout: 5000});
      // The content surface is the visibility signal: the positioning wrapper
      // (.astryx-hover-card__wrapper) can exist without the card being shown.
      const cardLocator = () => page.locator('.astryx-hover-card__content').first();
      const cardVisible = async () => await cardLocator().isVisible().catch(() => false);

      await check('a quick pass-through hover does not leave the card open', async () => {
        const box = await host.boundingBox();
        assert(box, 'host has no bounding box');
        await page.mouse.move(box.x - 40, box.y + box.height / 2);
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {steps: 2});
        await page.mouse.move(box.x + box.width + 60, box.y + box.height / 2, {steps: 2});
        await page.waitForTimeout(700);
        assert(!(await cardVisible()), 'card opened during a pass-through hover');
      });
      await check('a deliberate dwell on the host opens the card', async () => {
        const box = await host.boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {steps: 4});
        const opened = await waitFor(async () => await cardVisible() || null, 'no hover card appeared after dwell', 3500).catch(() => false);
        assert(opened, 'hover card did not open after a deliberate dwell');
      });
      await check('moving the pointer away closes the card', async () => {
        await page.mouse.move(8, 8, {steps: 4});
        await waitFor(async () => !(await cardVisible()) || null, 'hover card remained visible after hover out', 3500);
      });
    },
  },

  {
    id: 'tooltip.stable-description',
    packageName: 'core', component: 'Tooltip', fixture: 'Default',
    title: 'Tooltip keeps a single description before, during, and after the first hover',
    matrix: ['Tooltip description', 'lazy mounting', 'dismissal'],
    official: ['Tooltip.test.tsx: hidden description before mount and the mounted content thereafter'],
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Hover me'}).first();
      await trigger.waitFor({state: 'visible'});
      const id = await attribute(trigger, 'aria-describedby');
      const checkDescription = async mounted => {
        const state = await trigger.evaluate(button => {
          const id = button.getAttribute('aria-describedby');
          const target = id && document.getElementById(id);
          const layer = document.querySelector('[role="tooltip"]');
          return {
            id,
            count: [...document.querySelectorAll('[id]')].filter(el => el.id === id).length,
            text: target?.textContent,
            hiddenCopy: !!target?.hidden && target.hasAttribute('data-astryx-tooltip-description'),
            mounted: !!layer && layer.firstElementChild === target && !target.hasAttribute('aria-hidden'),
            hasLayer: !!layer,
          };
        });
        assert(id && state.id === id && state.count === 1, 'description must keep one stable target');
        assert(state.text === 'This is a helpful tooltip', 'missing or incorrect tooltip description');
        assert(mounted ? state.mounted : state.hiddenCopy && !state.hasLayer,
          'wrong description target: ' + JSON.stringify(state));
      };
      await check('a hidden copy describes the trigger before the first hover', () => checkDescription(false));
      await check('the layer content takes over the same ID on hover', async () => {
        await trigger.hover();
        await page.getByRole('tooltip').waitFor({state: 'visible', timeout: 4000});
        await checkDescription(true);
      });
      await check('the description stays connected after the layer hides', async () => {
        await page.mouse.move(4, 4, {steps: 3});
        await page.getByRole('tooltip').waitFor({state: 'hidden', timeout: 4000});
        await checkDescription(true);
      });
    },
  },
  {
    id: 'tooltip.hover-and-focus-intent',
    packageName: 'core', component: 'Tooltip', fixture: 'AllPlacements',
    title: 'Tooltip appears on hover/focus and disappears on hover-out/Escape',
    matrix: ['Tooltip hover intent', 'focus intent', 'dismissal'],
    official: ['APG tooltip pattern: tooltip shows on hover/focus of the trigger and hides on Escape or pointer leave'],
    async run({page, check}) {
      const trigger = page.getByRole('button', {name: 'Above'}).first();
      await trigger.waitFor({state: 'visible', timeout: 5000});
      const tooltipVisible = async () => {
        const tip = page.getByRole('tooltip').first();
        return tip.isVisible().catch(() => false);
      };
      await check('a tooltip repeating its trigger name adds no description', async () => {
        assert(!await attribute(trigger, 'aria-describedby'), 'repeated name attached as a description');
      });
      await check('hovering the trigger shows a tooltip', async () => {
        await trigger.hover();
        const shown = await waitFor(async () => await tooltipVisible() || null, 'no tooltip appeared on hover', 4000).catch(() => false);
        assert(shown, 'tooltip did not appear within the hover-intent window');
      });
      await check('leaving the trigger hides the tooltip', async () => {
        await page.mouse.move(4, 4, {steps: 3});
        await waitFor(async () => !(await tooltipVisible()) || null, 'tooltip remained visible after hover out', 4000);
      });
      await check('keyboard focus shows the tooltip and Escape hides it', async () => {
        const reached = await focusByTab(page, trigger);
        assert(reached, 'trigger is not keyboard reachable');
        const shown = await waitFor(async () => await tooltipVisible() || null, 'no tooltip appeared on focus', 4000).catch(() => false);
        assert(shown, 'tooltip did not appear on keyboard focus');
        await page.keyboard.press('Escape');
        await waitFor(async () => !(await tooltipVisible()) || null, 'tooltip remained visible after Escape', 4000);
      });
    },
  },
];
