import {collapsedBottom, type BottomEdge} from '../rowDivider';

interface DividerSnapshot {
  row: HTMLElement;
  edge: BottomEdge;
  offset: number;
}

const marks = new WeakMap<HTMLElement, {token: object; restore: () => void}>();

type BorderColor = 'border-top-color' | 'border-bottom-color';
const borderHolds = new WeakMap<HTMLElement, Map<BorderColor, {holders: number; color: string; priority: string}>>();

function borrowBorder(element: HTMLElement, property: BorderColor): () => void {
  let holds = borderHolds.get(element);
  if (!holds) {
    holds = new Map();
    borderHolds.set(element, holds);
  }
  let entry = holds.get(property);
  if (!entry) {
    entry = {holders: 0, color: element.style.getPropertyValue(property), priority: element.style.getPropertyPriority(property)};
    holds.set(property, entry);
    element.style.setProperty(property, 'transparent');
  }
  const own = entry;
  const registry = holds;
  own.holders++;
  return () => {
    if (--own.holders > 0) return;
    registry.delete(property);
    if (own.color) element.style.setProperty(property, own.color, own.priority);
    else element.style.removeProperty(property);
  };
}

function holdEdges(row: HTMLElement): (() => void)[] {
  const group = row.parentElement;
  const next = row.nextElementSibling ?? group?.nextElementSibling?.firstElementChild;
  const releases = [borrowBorder(row, 'border-bottom-color')];
  if (next && next.nodeType === 1) {
    for (const source of [next, ...next.children]) {
      releases.push(borrowBorder(source as HTMLElement, 'border-top-color'));
    }
  }
  if (!row.nextElementSibling && group) {
    releases.push(borrowBorder(group, 'border-bottom-color'));
    if (group.nextElementSibling) {
      releases.push(borrowBorder(group.nextElementSibling as HTMLElement, 'border-top-color'));
    }
  }
  return releases;
}

export function measureGlidingDivider(row: HTMLElement): DividerSnapshot | undefined {
  if (marks.has(row)) return;
  const cell = row.lastElementChild as HTMLTableCellElement | null;
  if (cell?.tagName !== 'TD') return;
  const edge = collapsedBottom(cell);
  if (edge.width <= 0 || edge.style === 'none') return;
  const cellEdge = cell.getBoundingClientRect().top + cell.clientTop + cell.clientHeight;
  const rowEdge = row.getBoundingClientRect().top + row.clientTop + row.clientHeight;
  return {row, edge, offset: Math.floor(cellEdge) + edge.width - rowEdge};
}

export function markGlidingDivider(row: HTMLElement, snapshot?: DividerSnapshot): () => void {
  const token = {};
  let mark = marks.get(row);
  if (mark) {
    mark.token = token;
  } else if (snapshot) {
    const {edge, offset} = snapshot;
    const properties = {
      '--_table-row-glide-width': `${edge.width}px`,
      '--_table-row-glide-style': edge.style,
      '--_table-row-glide-color': edge.color,
      '--_table-row-glide-offset': `${offset}px`,
      'z-index': row.nextElementSibling ? '1' : '0',
    };
    const oldRowStyles = Object.entries(properties).map(([name, value]) => {
      const previous = row.style.getPropertyValue(name);
      const priority = row.style.getPropertyPriority(name);
      row.style.setProperty(name, value);
      return {name, previous, priority};
    });
    const releaseEdges = holdEdges(row);
    let hasLine = false;
    const cells = [...row.children].flatMap(child => {
      if (child.tagName !== 'TD') return [];
      const cell = child as HTMLTableCellElement;
      const draw = !hasLine && !cell.hasAttribute('data-astryx-table-pinned');
      hasLine ||= draw;
      releaseEdges.push(borrowBorder(cell, 'border-bottom-color'));
      cell.setAttribute('data-astryx-cell-gliding', draw ? 'line' : '');
      return [cell];
    });
    row.setAttribute('data-astryx-row-gliding', '');
    mark = {
      token,
      restore() {
        row.removeAttribute('data-astryx-row-gliding');
        for (const {name, previous, priority} of oldRowStyles) {
          if (previous) row.style.setProperty(name, previous, priority);
          else row.style.removeProperty(name);
        }
        for (const cell of cells) cell.removeAttribute('data-astryx-cell-gliding');
        for (const release of releaseEdges) release();
      },
    };
    marks.set(row, mark);
  }
  return () => {
    const current = marks.get(row);
    if (current?.token !== token) return;
    marks.delete(row);
    current.restore();
  };
}
