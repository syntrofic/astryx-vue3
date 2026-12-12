export {
  adaptReorderable, attachReorderable, createReorderable, optionsForReorderable, reorderableOptions,
  type Reorderable, type ReorderableOptions, type ReorderHandleOptions, type ReorderKey, type ReorderMove,
} from '../reorderable/createReorderable';
export {
  ListReorderScope, useListReorderScope,
  type ListReorderContextValue, type ListReorderHandleProps,
} from '../components/List/ListReorderScope';

/** Match the handle itself, never a grip or an enclosing row. */
export function isReorderHandle(element: Element): boolean {
  return element.hasAttribute('data-astryx-list-reorder');
}
