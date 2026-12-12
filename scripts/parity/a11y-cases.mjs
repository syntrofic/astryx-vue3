// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Shared case definitions for the accessibility-tree comparison. Each case
 * pairs a Vue storybook fixture with an upstream React oracle renderer
 * (a11y-oracle-cases.jsx) and — where the compared state is interactive — one
 * interaction script written against role/name/class selectors that are valid
 * on both implementations. The same script drives both sides into an
 * equivalent state before the tree capture.
 */

export const a11yCases = [
  {
    id: 'button-primary',
    title: 'Button primary at rest',
    vue: {component: 'Button', fixture: 'Primary'},
    react: 'button-primary',
  },
  {
    id: 'dialog-open',
    title: 'Dialog open with title and content',
    vue: {component: 'Dialog', fixture: 'Default'},
    react: 'dialog-open',
    interact: async page => {
      await page.getByRole('button', {name: 'Open Modal'}).first().click();
      await page.getByRole('dialog').first().waitFor({state: 'visible', timeout: 4000});
    },
  },
  {
    id: 'alert-dialog-open',
    title: 'AlertDialog open',
    vue: {component: 'AlertDialog', fixture: 'Delete'},
    react: 'alert-dialog-open',
    interact: async page => {
      await page.getByRole('button', {name: 'Delete item'}).first().click();
      await page.locator('[role="alertdialog"], [role="dialog"]').first().waitFor({state: 'visible', timeout: 4000});
    },
  },
  {
    id: 'dropdown-menu-open',
    title: 'DropdownMenu open with three items',
    vue: {component: 'DropdownMenu', fixture: 'Default'},
    react: 'dropdown-menu-open',
    interact: async page => {
      await page.getByRole('button', {name: 'Actions'}).first().click();
      await page.getByRole('menu').first().waitFor({state: 'visible', timeout: 4000});
    },
  },
  {
    id: 'selector-open',
    title: 'Selector open with five fruit options',
    vue: {component: 'Selector', fixture: 'Default'},
    react: 'selector-open',
    interact: async page => {
      await page.locator('button[aria-haspopup="listbox"]').first().click();
      await page.getByRole('listbox').first().waitFor({state: 'visible', timeout: 4000});
    },
  },
  {
    id: 'multi-selector-selected',
    title: 'MultiSelector with two selections at rest',
    vue: {component: 'MultiSelector', fixture: 'Default'},
    react: 'multi-selector-selected',
  },
  {
    id: 'text-input-error',
    title: 'TextInput with error status message',
    vue: {component: 'TextInput', fixture: 'ErrorStatus'},
    react: 'text-input-error',
  },
  {
    id: 'checkbox-states',
    title: 'CheckboxInput unchecked at rest',
    vue: {component: 'CheckboxInput', fixture: 'Default'},
    react: 'checkbox-states',
  },
  {
    id: 'radio-states',
    title: 'RadioList with no selection',
    vue: {component: 'RadioList', fixture: 'Default'},
    react: 'radio-states',
  },
  {
    id: 'switch-states',
    title: 'Switch on after story replay',
    vue: {component: 'Switch', fixture: 'Default'},
    react: 'switch-states',
  },
  {
    id: 'tabs-default',
    title: 'TabList with Home selected',
    vue: {component: 'TabList', fixture: 'Default'},
    react: 'tabs-default',
  },
  {
    id: 'collapsible-group',
    title: 'CollapsibleGroup single mode with General open',
    vue: {component: 'Collapsible', fixture: 'SingleMode'},
    react: 'collapsible-group',
  },
  {
    id: 'table-sortable',
    title: 'Table with sortable columns, sorted by Name',
    vue: {component: 'Table', fixture: 'SingleSort', module: 'tableSortableStories.ts'},
    react: 'table-sortable',
    interact: async page => {
      // Both sides start sorted by Name ascending; no interaction needed to
      // reach the compared state, but settle briefly for virtualization.
      await page.waitForTimeout(200);
    },
  },
  {
    id: 'tooltip-visible',
    title: 'Tooltip visible above the Above trigger',
    vue: {component: 'Tooltip', fixture: 'AllPlacements'},
    react: 'tooltip-visible',
    interact: async page => {
      await page.getByRole('button', {name: 'Above'}).first().hover();
      await page.getByRole('tooltip').first().waitFor({state: 'visible', timeout: 4000});
    },
  },
  {
    id: 'bottom-sheet-open',
    title: 'BottomSheet open at hug height',
    vue: {component: 'BottomSheet', fixture: 'HugHeight'},
    react: 'bottom-sheet-open',
    interact: async page => {
      await page.getByRole('button', {name: 'Share page'}).first().click();
      await page.getByRole('dialog').first().waitFor({state: 'visible', timeout: 4000});
    },
    settle: 900,
  },
  {
    id: 'date-input-calendar-open',
    title: 'DateInput with the calendar surface open',
    vue: {component: 'DateInput', fixture: 'Clearable'},
    react: 'date-input-calendar-open',
    interact: async page => {
      const toggle = page.getByRole('button', {name: /calendar/i}).first();
      await toggle.click();
      await page.locator('[role="dialog"], [role="grid"], table').first().waitFor({state: 'visible', timeout: 4000});
    },
  },
];
