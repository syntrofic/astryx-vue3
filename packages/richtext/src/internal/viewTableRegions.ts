// Copyright (c) Meta Platforms, Inc. and affiliates.
import {$isTableCellNode, $isTableNode, $isTableRowNode, TableNode} from '@lexical/table';
import {$getRoot, type LexicalEditor} from 'lexical';
import {observeResize} from '@syntrofic/core/utils';

export function tableColumnFloors(rows: ReadonlyArray<ReadonlyArray<number>>): number[] {
  const [header, ...body] = rows;
  return header?.map((headerLength, index) => {
    const longest = Math.max(headerLength, ...body.map(row => row[index] ?? 0));
    return Math.min(24, Math.max(4, Math.ceil(longest / 2), Math.min(headerLength, 20)));
  }) ?? [];
}

export function registerTableColumnFloors(editor: LexicalEditor) {
  let frame = 0;
  function apply() {
    frame = 0;
    editor.getEditorState().read(() => {
      for (const table of $getRoot().getChildren().filter($isTableNode)) {
        const rows = table.getChildren().filter($isTableRowNode)
          .map(row => row.getChildren().filter($isTableCellNode));
        const floors = tableColumnFloors(rows.map(row => row.map(cell => cell.getTextContentSize())));
        rows[0]?.forEach((cell, index) => {
          const element = editor.getElementByKey(cell.getKey());
          const floor = `${floors[index]}ch`;
          if (element && element.style.minWidth !== floor) element.style.minWidth = floor;
        });
      }
    });
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(apply);
  }
  const unregister = editor.registerUpdateListener(schedule);
  schedule();
  return () => {
    cancelAnimationFrame(frame);
    unregister();
  };
}

export function registerViewTableRegions(editor: LexicalEditor, label: string) {
  const regions = new Map<string, {wrapper: HTMLDivElement; release: () => void}>();
  function release(key: string) {
    regions.get(key)?.release();
    regions.delete(key);
  }
  function syncTabStop(wrapper: HTMLDivElement) {
    if (wrapper.scrollWidth > wrapper.clientWidth) wrapper.tabIndex = 0;
    else wrapper.removeAttribute('tabindex');
  }
  function track(key: string) {
    const wrapper = editor.getElementByKey(key);
    if (!(wrapper instanceof HTMLDivElement)) {
      release(key);
      return;
    }
    if (regions.get(key)?.wrapper === wrapper) {
      syncTabStop(wrapper);
      return;
    }
    release(key);
    wrapper.setAttribute('role', 'group');
    wrapper.setAttribute('aria-label', label);
    const sync = () => syncTabStop(wrapper);
    const stopWrapper = observeResize(wrapper, sync);
    const table = wrapper.querySelector(':scope > table');
    const stopTable = table ? observeResize(table, sync) : undefined;
    regions.set(key, {wrapper, release() { stopWrapper(); stopTable?.(); }});
  }
  const unregister = editor.registerMutationListener(TableNode, mutations => {
    for (const [key, mutation] of mutations) {
      if (mutation === 'destroyed') release(key);
      else track(key);
    }
  }, {skipInitialization: false});

  return () => {
    unregister();
    for (const key of regions.keys()) release(key);
  };
}
