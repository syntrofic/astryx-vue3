// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Fixture} from './storyCatalog';
import {
  clickTablePart,
  enterTableButton,
  expectTableStory,
  expectTableText,
  findNamedTablePart,
  requireNamedTablePart,
  tableStoryWindow,
  waitForTableStory,
} from './tableStoryReplay';

const toolbarName = 'Bulk actions';
const checkboxes = 'input[type="checkbox"], [role="checkbox"]';
const buttons = 'button';

function getToolbar(canvas: HTMLElement) {
  return findNamedTablePart(canvas, '[role="toolbar"]', toolbarName);
}

function requireToolbar(canvas: HTMLElement, layout: 'fixed' | 'floating') {
  const toolbar = getToolbar(canvas);
  expectTableStory(
    toolbar,
    'Expected the Bulk actions toolbar after selecting a row',
  );
  const surface = toolbar.closest<HTMLElement>('.astryx-section');
  expectTableStory(surface, 'Expected the Bulk actions toolbar Section');
  expectTableStory(
    toolbar.dataset.layout === layout,
    `Expected the ${layout} toolbar layout`,
  );
  expectTableStory(toolbar.dataset.size === 'sm', 'Expected a small toolbar');
  expectTableStory(
    surface.dataset.variant === 'muted',
    'Expected a muted toolbar Section',
  );
  return {toolbar, surface};
}

async function selectRow(canvas: HTMLElement, label = 'Select row') {
  await clickTablePart(requireNamedTablePart(canvas, checkboxes, label));
}

async function clearSelection(canvas: HTMLElement) {
  await clickTablePart(requireNamedTablePart(canvas, buttons, 'Unselect All'));
  expectTableStory(
    !getToolbar(canvas),
    'Clearing selection should remove the Bulk actions toolbar',
  );
}

export const playBulkActions: NonNullable<Fixture['play']> = async (
  canvas,
  signal,
) => {
  if (signal.aborted) return;
  await selectRow(canvas);
  if (signal.aborted) return;
  const {toolbar} = requireToolbar(canvas, 'fixed');
  expectTableStory(
    toolbar.closest('[role="group"]') === null,
    'Fixed toolbar must be outside the scrollport',
  );
  expectTableText(canvas, '1 selected');
  await clearSelection(canvas);
  if (signal.aborted) return;
  await selectRow(canvas);
  if (!signal.aborted) expectTableText(canvas, '1 selected');
};

export const playFloatingBulkActions: NonNullable<Fixture['play']> = async (
  canvas,
  signal,
) => {
  await waitForTableStory(
    canvas,
    signal,
    () => {
      const region = findNamedTablePart(
        canvas,
        '[role="group"]',
        'Bulk actions example',
      );
      return region?.getAttribute('tabindex') === '0';
    },
    'Expected a focusable Bulk actions example scrollport',
  );
  if (signal.aborted) return;
  const scrollport = requireNamedTablePart(
    canvas,
    '[role="group"]',
    'Bulk actions example',
  );
  const table = canvas.querySelector('table, [role="table"]');
  expectTableStory(
    table,
    'Expected the table inside the bulk-actions scrollport',
  );
  const before = table.getBoundingClientRect().top;

  expectTableStory(
    scrollport.scrollHeight > scrollport.clientHeight,
    'Expected the bulk-actions scrollport to overflow',
  );
  expectTableStory(
    !findNamedTablePart(canvas, '[role="region"], section', 'Metrics'),
    'Metrics must not create a navigation region',
  );
  const view = tableStoryWindow(scrollport);
  const style = view.getComputedStyle(scrollport);
  expectTableStory(
    style.overscrollBehaviorY === 'contain',
    'Block overscroll should be contained',
  );
  expectTableStory(
    style.overscrollBehaviorX === 'auto',
    'Inline overscroll should remain automatic',
  );
  expectTableStory(
    style.isolation === 'isolate',
    'Expected an isolated sticky scrollport',
  );

  await selectRow(canvas);
  if (signal.aborted) return;
  const {toolbar, surface} = requireToolbar(canvas, 'floating');
  expectTableStory(
    toolbar.closest('[role="group"]') === scrollport,
    'Floating toolbar must be inside its own scrollport',
  );
  expectTableStory(
    Math.abs(table.getBoundingClientRect().top - before) <= 1,
    'Selecting a row moved its table',
  );

  scrollport.scrollTop = 300;
  scrollport.dispatchEvent(new view.Event('scroll'));
  try {
    await waitForTableStory(
      scrollport,
      signal,
      () =>
        Math.round(
          surface.getBoundingClientRect().top -
            scrollport.getBoundingClientRect().top,
        ) === 16,
      'Floating bulk-actions toolbar should stick 16px below its scrollport',
    );
  } finally {
    if (!signal.aborted) scrollport.scrollTop = 0;
  }
};

export const playSelectAllMatching: NonNullable<Fixture['play']> = async (
  canvas,
  signal,
) => {
  const selectAll = 'Select all 248 matching';
  const selectPage = 'Select only this page';
  const allSelected = 'All 248 matching selected';
  const pageSelected = '5 selected';
  const excludedOne = '247 of 248 matching selected';
  function focusedButton(name: string) {
    const button = requireNamedTablePart<HTMLButtonElement>(
      canvas,
      buttons,
      name,
    );
    expectTableStory(
      canvas.ownerDocument.activeElement === button,
      `Expected focus to stay on “${name}”`,
    );
    return button;
  }

  if (signal.aborted) return;
  await selectRow(canvas, 'Select all rows');
  if (signal.aborted) return;
  expectTableText(canvas, pageSelected);

  await clickTablePart(requireNamedTablePart(canvas, buttons, selectAll));
  if (signal.aborted) return;
  expectTableText(canvas, allSelected);
  await enterTableButton(focusedButton(selectPage));
  if (signal.aborted) return;
  expectTableText(canvas, pageSelected);
  await enterTableButton(focusedButton(selectAll));
  if (signal.aborted) return;
  expectTableText(canvas, allSelected);

  await selectRow(canvas, 'Select Record 2');
  if (signal.aborted) return;
  expectTableText(canvas, excludedOne);
  await clickTablePart(requireNamedTablePart(canvas, buttons, selectPage));
  if (signal.aborted) return;
  expectTableText(canvas, pageSelected);
  await enterTableButton(focusedButton(selectAll));

  if (signal.aborted) return;
  await selectRow(canvas, 'Select Record 2');
  if (signal.aborted) return;
  expectTableText(canvas, excludedOne);
  await clickTablePart(
    requireNamedTablePart(canvas, buttons, 'Go to next page'),
  );
  await waitForTableStory(
    canvas,
    signal,
    () => {
      const control = findNamedTablePart<HTMLInputElement>(
        canvas,
        checkboxes,
        'Select Record 6',
      );
      return (
        control?.checked === true ||
        control?.getAttribute('aria-checked') === 'true'
      );
    },
    'Newly loaded matching rows should already be selected',
  );
  if (!signal.aborted) await clearSelection(canvas);
};
