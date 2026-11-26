import {defineComponent, h, onBeforeUnmount, onMounted, onUpdated, ref, watch} from 'vue';
import {useTheme} from '../../../theme/useTheme';
import {useTableContextRef} from '../table-context';
import {panelDividerFor} from '../rowDivider';

const dividerProperties = [
  '--_table-panel-divider-width',
  '--_table-panel-divider-style',
  '--_table-panel-divider-color',
] as const;

export const TableExpansionPanelCell = defineComponent({
  name: 'TableExpansionPanelCell',
  props: {
    colSpan: {type: Number, required: true},
    muted: Boolean,
  },
  setup(props, {slots}) {
    const context = useTableContextRef();
    const theme = useTheme();
    const cell = ref<HTMLTableCellElement | null>(null);
    let frame: number | null = null;

    function cancelFrame() {
      if (frame !== null) cell.value?.ownerDocument.defaultView?.cancelAnimationFrame(frame);
      frame = null;
    }

    function update() {
      cancelFrame();
      const element = cell.value;
      if (!element) return;
      const dividers = context.value?.dividers;
      if (dividers !== 'rows' && dividers !== 'grid') {
        for (const property of dividerProperties) element.style.removeProperty(property);
        return;
      }
      let row = element.parentElement?.previousElementSibling;
      while (row && !row.hasAttribute('data-expansion-key') && !row.classList.contains('astryx-table-row')) {
        row = row.previousElementSibling;
      }
      if (!row) return;
      const view = element.ownerDocument.defaultView;
      if (!view) return;
      if (row.hasAttribute('data-astryx-row-gliding')) {
        frame = view.requestAnimationFrame(update);
        return;
      }
      const edge = panelDividerFor(row);
      for (const property of dividerProperties) element.style.removeProperty(property);
      if (!edge) return;
      const own = view.getComputedStyle(element);
      if (edge.color === own.borderBottomColor && edge.style === own.borderBottomStyle &&
        (edge.width === 'initial' || edge.width === own.borderBottomWidth)) return;
      const values: [string, string, string] = [edge.width, edge.style, edge.color];
      dividerProperties.forEach((property, index) =>
        // Both tuples are parallel triples, so the index is always in range.
        element.style.setProperty(property, values[index]!),
      );
    }

    watch([() => theme.name, () => theme.mode, () => context.value?.dividers], update, {flush: 'post'});
    onMounted(update);
    onUpdated(update);
    onBeforeUnmount(cancelFrame);
    return () => h('td', {
      ref: cell,
      colspan: props.colSpan,
      class: ['astryx-table__expansion-panel-cell', props.muted && 'astryx-table__expansion-panel-cell--muted'],
    }, slots.default?.());
  },
});
