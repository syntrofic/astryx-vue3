<script setup lang="ts">
// Adapted from Astryx Lab DiffViewer v0.7.23 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, Fragment, h, mergeProps, onBeforeMount, ref, shallowRef, useAttrs, useId, useSlots, watch,
  type ComponentPublicInstance, type VNodeChild} from 'vue';
import {useCollapsible} from '@syntrofic/core/Collapsible';
import {Button} from '@syntrofic/core/Button';
import {ensureHighlightStyles} from '@syntrofic/core/CodeBlock';
import {Icon} from '@syntrofic/core/Icon';
import {useTranslator} from '@syntrofic/core/i18n';
import {useScrollableArea} from '@syntrofic/core/ScrollableArea';
import {SyntaxTheme} from '@syntrofic/core/theme/syntax';
import {Token, type TokenColor} from '@syntrofic/core/Token';
import {rtlStyles, themeProps, toStyle} from '@syntrofic/core/utils';
import {VisuallyHidden} from '@syntrofic/core/VisuallyHidden';
import DiffViewerPane from './DiffViewerPane.vue';
import type {DiffViewerProps} from './DiffViewer.types';
import type {DiffViewerFileStatus, DiffViewerLineRef, DiffViewerSide} from './diffTypes';
import {renderDiffCode} from './diffViewerCode';
import {
  MAX_UNFOLDED_CHANGED_LINES, buildCells, buildSplitRows, buildUnifiedRows, inferLanguage, lineRef, widestLine,
  type LineCell,
} from './diffViewerRows';

defineOptions({inheritAttrs: false});
const props = withDefaults(defineProps<DiffViewerProps>(), {viewMode: 'unified', hasLineNumbers: true, changeIndicator: 'classic', inlineHighlight: 'word',
  hasChangeBackground: true, collapsible: true});
const attrs = useAttrs();
const slots = useSlots();
const translate = useTranslator();
const bodyId = useId();
const el = shallowRef<HTMLElement | null>(null);
defineExpose({el});
onBeforeMount(ensureHighlightStyles);

const path = computed(() => props.file.newPath ?? props.file.oldPath);
const displayedPath = computed(() => {
  const {oldPath, newPath, status} = props.file;
  return status === 'renamed' && oldPath != null && newPath != null
    ? translate('@astryx.diffViewer.renamedPath', {oldPath, newPath}) : path.value;
});
const language = computed(() => props.language ?? inferLanguage(path.value, props.codeLanguages));
const disclosure = useCollapsible({isCollapsible: () => props.collapsible});
const canCollapse = computed(() => disclosure.isEnabled && displayedPath.value != null);
const collapsed = computed(() => canCollapse.value && !disclosure.isOpen.value);
const toggleCollapsed = disclosure.toggle;

const totals = computed(() => {
  let added = 0, removed = 0, unlocked = 0, maxLine = 1, replaced = false;
  for (const hunk of props.file.hunks) {
    replaced ||= hunk.isReplacedBlock === true;
    for (const line of hunk.lines) {
      if (line.kind === 'added') added++;
      if (line.kind === 'removed') removed++;
      if (hunk.isReplacedBlock !== true && line.kind !== 'context') unlocked++;
      maxLine = Math.max(maxLine, line.oldLineNumber ?? 0, line.newLineNumber ?? 0);
    }
  }
  return {added, removed, unlocked, maxLine, replaced};
});
const large = computed(() => totals.value.unlocked > MAX_UNFOLDED_CHANGED_LINES);
const fileExpanded = ref<boolean>();
const blockToggles = shallowRef(new Map<number, boolean>());
watch(() => props.file, () => { fileExpanded.value = undefined; blockToggles.value = new Map(); });

function annotation(line: DiffViewerLineRef): VNodeChild {
  const note = props.renderLineAnnotation?.(line);
  return note == null || typeof note === 'boolean' || note === '' || (Array.isArray(note) && !note.length) ? null : note;
}
const annotated = computed(() => {
  const result = new Set<number>();
  if (!(large.value || totals.value.replaced) || !props.renderLineAnnotation) return result;
  props.file.hunks.forEach((hunk, index) => {
    if (hunk.lines.some(line => {
      if (hunk.isReplacedBlock && line.kind === 'context') return false;
      const anchor = lineRef(line, index);
      return anchor != null && annotation(anchor) != null;
    })) result.add(index);
  });
  return result;
});
const folded = computed(() => large.value && !(fileExpanded.value ?? annotated.value.size > 0));
const expandedBlocks = computed(() => new Set(props.file.hunks.flatMap((hunk, index) =>
  hunk.isReplacedBlock === true && (blockToggles.value.get(index) ?? annotated.value.has(index)) ? [index] : [])));
function toggleBlock(index: number): void {
  blockToggles.value = new Map(blockToggles.value).set(index, !expandedBlocks.value.has(index));
}
const cells = computed(() => folded.value ? [] : buildCells(props.file, language.value, props.inlineHighlight, expandedBlocks.value));
const unified = computed(() => buildUnifiedRows(props.file, cells.value));
const split = computed(() => buildSplitRows(props.file, cells.value));

const {viewportRef, contentRef, getViewportProps, getContentProps} = useScrollableArea({
  axis: () => props.viewMode === 'split' ? 'block' : 'both',
  keyboardAccess: () => ({owner: 'viewport', role: 'group', label: displayedPath.value ?? translate('@astryx.diffViewer.label')}),
});
const gutter = computed(() => `calc(${String(totals.value.maxLine).length}ch + 2 * var(--spacing-2))`);
const markerWidths = {classic: 'calc(1ch + var(--spacing-1) + var(--spacing-2))', bars: 'var(--spacing-3)', none: 'var(--spacing-2)'};
const markerWidth = computed(() => markerWidths[props.changeIndicator]);
const hidden = (text: string) => h(VisuallyHidden, {}, () => text);
const tint = (cell: LineCell | null) => props.hasChangeBackground && cell?.line.kind !== 'context' ? cell?.line.kind : undefined;
const pin = (offset: string) => props.isWrapped ? undefined : {insetInlineStart: offset};
type CellTag = 'td' | 'div';

function columnHeader(tag: 'th' | 'div', key: string, label: string) {
  return h(tag, {key, ...(tag === 'th' ? {scope: 'col'} : {role: 'columnheader'}), class: 'diff-viewer__column-header'}, [hidden(label)]);
}
function renderGutter(tag: CellTag, cell: LineCell | null, side: DiffViewerSide, offset: string) {
  if (!props.hasLineNumbers) return null;
  const line = side === 'old' ? cell?.line.oldLineNumber : cell?.line.newLineNumber;
  const clickable = line != null && cell?.ref.side === side && props.onLineNumberClick;
  return h(tag, {
    key: side, role: tag === 'div' ? 'cell' : undefined, 'data-tint': tint(cell), 'data-kind': cell?.line.kind,
    class: ['diff-viewer__gutter', !props.isWrapped && 'diff-viewer__pinned', !cell && 'diff-viewer__filler'], style: pin(offset),
  }, clickable && cell ? [h('button', {
    type: 'button', class: 'diff-viewer__line-button', 'data-diff-line-button': '',
    'aria-label': translate('@astryx.diffViewer.lineNumberButton', {side, line}),
    onClick: (event: MouseEvent) => props.onLineNumberClick?.(cell.ref, event),
  }, String(line))] : line == null ? '' : String(line));
}
function renderMarker(tag: CellTag, cell: LineCell | null, offset: string) {
  const kind = cell?.line.kind;
  const changed = kind === 'added' || kind === 'removed';
  return h(tag, {key: 'mark', role: tag === 'div' ? 'cell' : undefined, 'data-tint': tint(cell), 'data-kind': kind,
    class: ['diff-viewer__marker', !props.isWrapped && 'diff-viewer__pinned', !cell && 'diff-viewer__filler'], style: pin(offset)}, [
    changed && props.changeIndicator === 'classic' ? h('span', {'aria-hidden': 'true'}, kind === 'added' ? '+' : '-') : null,
    changed && (props.changeIndicator === 'bars' || (props.changeIndicator === 'none' && props.hasChangeBackground))
      ? h('span', {'aria-hidden': 'true', 'data-diff-bar': '', class: props.changeIndicator === 'none' ? 'diff-viewer__forced-bar' : null})
      : null,
    changed ? hidden(translate(kind === 'added' ? '@astryx.diffViewer.added' : '@astryx.diffViewer.removed')) : null,
  ]);
}
function renderCode(tag: CellTag, cell: LineCell | null) {
  return h(tag, {key: 'code', role: tag === 'div' ? 'cell' : undefined, 'data-tint': tint(cell),
    'data-diff': cell?.line.kind !== 'context' ? cell?.line.kind : undefined,
    class: ['diff-viewer__code', props.isWrapped && 'diff-viewer__wrap', !cell && 'diff-viewer__filler']},
  cell ? renderDiffCode(cell) as never : undefined);
}
const largeLabel = (count: number) => translate('@astryx.diffViewer.largeChange', {count});
function foldControl(count: number, expanded: boolean, toggle: () => void, sticky: boolean) {
  return h('span', {class: ['diff-viewer__fold-content', sticky && 'diff-viewer__band-sticky']}, [
    h('span', largeLabel(count)),
    h(Button, {size: 'sm', variant: 'secondary', label: translate(
      expanded ? '@astryx.diffViewer.hideFullDiff' : '@astryx.diffViewer.showFullDiff'),
    'aria-expanded': expanded, onClick: toggle}),
  ]);
}
const hunkText = (header: string) => h('span', {class: !props.isWrapped && 'diff-viewer__band-sticky'}, header);
const noteContent = (note: VNodeChild) => h('div', {class: 'diff-viewer__annotation-content'}, note as never);
const columnOldLine = () => translate('@astryx.diffViewer.columnOldLine');
const columnNewLine = () => translate('@astryx.diffViewer.columnNewLine');
const columnChange = () => translate('@astryx.diffViewer.columnChange');

function renderUnified() {
  const numbered = props.hasLineNumbers;
  const colspan = numbered ? 4 : 2;
  const markOffset = numbered ? `calc(2 * ${gutter.value})` : '0px';
  const col = (width?: string) => h('col', {style: width ? {width} : undefined});
  return h('table', {class: ['diff-viewer__table', props.isWrapped ? 'diff-viewer__table--wrapped' : 'diff-viewer__table--unwrapped']}, [
    h('colgroup', [numbered ? col(gutter.value) : null, numbered ? col(gutter.value) : null, col(markerWidth.value), col()]),
    h('thead', [h('tr', [numbered ? columnHeader('th', 'old', columnOldLine()) : null,
      numbered ? columnHeader('th', 'new', columnNewLine()) : null, columnHeader('th', 'change', columnChange()),
      columnHeader('th', 'code', translate('@astryx.diffViewer.columnCode'))])]),
    h('tbody', unified.value.map(row => {
      if (row.type === 'hunk') return h('tr', {key: row.key}, [h('td', {colspan, class: 'diff-viewer__hunk'}, [hunkText(row.header)])]);
      if (row.type === 'fold') {
        const {hunkIndex, changedLines, isExpanded} = row.fold;
        return h('tr', {key: row.key}, [h('td', {colspan, class: 'diff-viewer__fold'}, [
          foldControl(changedLines, isExpanded, () => toggleBlock(hunkIndex), !props.isWrapped),
        ])]);
      }
      const note = annotation(row.cell.ref);
      return h(Fragment, {key: row.key}, [
        h('tr', [renderGutter('td', row.cell, 'old', '0px'), renderGutter('td', row.cell, 'new', gutter.value),
          renderMarker('td', row.cell, markOffset), renderCode('td', row.cell)]),
        note != null ? h('tr', [h('td', {colspan, class: 'diff-viewer__annotation'}, [noteContent(note)])]) : null,
      ]);
    })),
  ]);
}

const panes: Record<DiffViewerSide, InstanceType<typeof DiffViewerPane> | null> = {old: null, new: null};
const capture = {
  old: (node: Element | ComponentPublicInstance | null) => { panes.old = node as InstanceType<typeof DiffViewerPane> | null; },
  new: (node: Element | ComponentPublicInstance | null) => { panes.new = node as InstanceType<typeof DiffViewerPane> | null; },
};
let echo: {side: DiffViewerSide; left: number} | undefined;
watch([() => props.file, () => props.viewMode, () => props.isWrapped], () => { echo = undefined; });
function sync(side: DiffViewerSide, event: Event): void {
  const element = event.currentTarget as HTMLElement;
  const left = element.scrollLeft;
  if (echo?.side === side) {
    const expected = echo.left;
    echo = undefined;
    if (Math.abs(expected - left) < 1) return;
  }
  const opposite = side === 'old' ? 'new' : 'old';
  const other = panes[opposite]?.el;
  if (other && Math.abs(other.scrollLeft - left) >= 1) {
    other.scrollLeft = left;
    echo = {side: opposite, left: other.scrollLeft};
  }
}
const sizerText = computed(() => widestLine(cells.value.flatMap(hunk => hunk.cells.map(cell => cell.line.content))));
function renderSplit() {
  const items = split.value.map(row => ({
    row,
    oldNote: row.type === 'pair' && row.old && row.old.line.kind !== 'context' ? annotation(row.old.ref) : null,
    newNote: row.type === 'pair' && row.new ? annotation(row.new.ref) : null,
  }));
  const hasSizer = !props.isWrapped;
  const rowCount = 1 + Number(hasSizer) + items.reduce(
    (count, item) => count + 1 + Number(item.oldNote != null || item.newNote != null), 0);
  const columns = `${props.hasLineNumbers ? gutter.value + ' ' : ''}${markerWidth.value} ${props.isWrapped ? 'minmax(0, 1fr)' : '1fr'}`;
  function renderSide(side: DiffViewerSide) {
    const old = side === 'old';
    const label = translate(old ? '@astryx.diffViewer.columnOldCode' : '@astryx.diffViewer.columnNewCode');
    const paneRow = (key: string, children: VNodeChild[], isHidden = false) =>
      h('div', {key, role: 'row', 'aria-hidden': isHidden || undefined, class: 'diff-viewer__pane-row'}, children);
    const rows = [paneRow('head', [
      props.hasLineNumbers ? columnHeader('div', 'num', old ? columnOldLine() : columnNewLine()) : null,
      columnHeader('div', 'mark', columnChange()), columnHeader('div', 'code', label),
    ])];
    for (const {row, oldNote, newNote} of items) {
      if (row.type === 'hunk') {
        rows.push(paneRow(row.key, [h('div', {role: 'cell', class: ['diff-viewer__hunk', 'diff-viewer__pane-span', props.isWrapped && 'diff-viewer__wrap']},
          old ? [hunkText(row.header)] : [h('span', {class: 'diff-viewer__invisible', 'aria-hidden': 'true'}, row.header), hidden(row.header)])]));
      } else if (row.type === 'fold') {
        const {hunkIndex, changedLines, isExpanded} = row.fold;
        const control = foldControl(changedLines, isExpanded, () => toggleBlock(hunkIndex), !props.isWrapped);
        rows.push(paneRow(row.key, [h('div', {role: 'cell', class: ['diff-viewer__fold', 'diff-viewer__pane-span', props.isWrapped && 'diff-viewer__wrap']},
          old ? [control] : [h('span', {class: 'diff-viewer__invisible', inert: true, 'aria-hidden': 'true'}, [control]), hidden(largeLabel(changedLines))])]));
      } else {
        const cell = old ? row.old : row.new;
        rows.push(paneRow(row.key, [renderGutter('div', cell, side, '0px'),
          renderMarker('div', cell, props.hasLineNumbers ? gutter.value : '0px'), renderCode('div', cell)], !cell));
        if (oldNote != null || newNote != null) {
          const note = old ? oldNote : newNote;
          rows.push(paneRow(row.key + 'n', [h('div', {role: 'cell', class: 'diff-viewer__annotation diff-viewer__pane-span'},
            note != null ? [noteContent(note)] : undefined)], note == null));
        }
      }
    }
    if (hasSizer) rows.push(h('div', {key: 'sizer', 'data-diff-sizer': '', 'aria-hidden': 'true', class: 'diff-viewer__pane-row'}, [
      h('div', {class: 'diff-viewer__code diff-viewer__sizer'}, sizerText.value),
    ]));
    return h(DiffViewerPane, {key: side, ref: capture[side], side, label, columns, isWrapped: props.isWrapped,
      onScroll: hasSizer ? (event: Event) => sync(side, event) : undefined}, () => rows);
  }
  return h('div', {'data-diff-split': '', class: 'diff-viewer__split', style: {gridTemplateRows: `repeat(${rowCount}, auto)`}},
    [renderSide('old'), renderSide('new')]);
}

function renderBody(): VNodeChild {
  if (props.file.isBinary || !props.file.hunks.length) {
    return h('div', {class: 'diff-viewer__message'}, translate(props.file.isBinary ? '@astryx.diffViewer.binary' : '@astryx.diffViewer.noChanges'));
  }
  const maxHeight = typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight;
  const view = getViewportProps({class: 'diff-viewer__viewport', style: maxHeight ? {maxHeight} : undefined});
  if (view['data-scrollable-inline'] === 'true') view.style = {...view.style, overscrollBehaviorX: 'none'};
  return [
    large.value ? h('div', {'data-diff-fold': '', class: 'diff-viewer__fold'},
      [foldControl(totals.value.unlocked, !folded.value, () => { fileExpanded.value = folded.value; }, false)]) : null,
    !folded.value ? h('div', {...view, ref: viewportRef}, [h('div', {...getContentProps(), ref: contentRef},
      [props.viewMode === 'split' ? renderSplit() : renderUnified()])]) : null,
  ];
}

const statusColors: Partial<Record<DiffViewerFileStatus, TokenColor>> = {added: 'green', deleted: 'red', renamed: 'blue'};
function renderHeader() {
  const end = slots['header-end']?.() ?? props.headerEnd;
  if (displayedPath.value == null && end == null) return null;
  const pathNode = h('span', {...themeProps('diff-viewer-path'), class: 'astryx-diff-viewer-path diff-viewer__path'}, displayedPath.value ?? undefined);
  const color = statusColors[props.file.status];
  const status = props.file.status === 'added' ? '@astryx.diffViewer.statusAdded' :
    props.file.status === 'deleted' ? '@astryx.diffViewer.statusDeleted' : '@astryx.diffViewer.statusRenamed';
  const {added, removed} = totals.value;
  return h('div', mergeProps(themeProps('diff-viewer-header'), {
    class: ['diff-viewer__header', !collapsed.value && 'diff-viewer__header--divider'],
  }), [
    canCollapse.value ? h('button', {type: 'button', class: 'diff-viewer__toggle', 'aria-expanded': !collapsed.value,
      'aria-controls': bodyId, onClick: toggleCollapsed}, [
      h('span', {class: ['diff-viewer__chevron', rtlStyles.mirror]},
        [h(Icon, {icon: 'chevronRight', size: 'xsm', color: 'inherit',
          class: ['diff-viewer__chevron-icon', !collapsed.value && 'diff-viewer__chevron--expanded']})]),
      pathNode,
    ]) : pathNode,
    color ? h(Token, {size: 'sm', color, label: translate(status)}) : null,
    added || removed ? h('span', {class: 'diff-viewer__stats'}, [
      h('span', {class: 'diff-viewer__stat-added', 'aria-hidden': 'true'}, translate('@astryx.diffViewer.addedCount', {count: added})),
      h('span', {class: 'diff-viewer__stat-removed', 'aria-hidden': 'true'}, translate('@astryx.diffViewer.removedCount', {count: removed})),
      hidden(translate('@astryx.diffViewer.stats', {added, removed})),
    ]) : null,
    end != null ? h('div', {class: 'diff-viewer__header-end'}, end as never) : null,
  ]);
}

function renderViewer() {
  const content = () => h('div', mergeProps(themeProps('diff-viewer', {viewMode: props.viewMode}),
    {class: ['diff-viewer', props.className], style: [toStyle(props.xstyle), props.style], ref: el}, attrs), [
    renderHeader(),
    h('div', {id: bodyId, hidden: collapsed.value}, collapsed.value ? undefined : renderBody() as never),
  ]);
  return props.syntaxTheme ? h(SyntaxTheme, {theme: props.syntaxTheme}, {default: content}) : content();
}
</script>

<template>
  <component :is="renderViewer" />
</template>

<style src="./diffViewer.css"></style>
