// Vue rendering of the fixed Astryx Theme Editor catalog's element trees.
import {defineComponent, h, nextTick, onBeforeUnmount, onErrorCaptured, ref, type Component, type PropType, type VNodeChild} from 'vue';
import * as Core from '@syntrofic/core';
import Dashboard from '../../apps/playground/src/templates/dashboard/DashboardTemplate.vue';
import ContactForm from '../../apps/playground/src/templates/contact-form/ContactFormTemplate.vue';
import Settings from '../../apps/playground/src/templates/settings/SettingsTemplate.vue';
import catalog from './sheet.generated.json';

type Tree = {__element: string; props?: Record<string, unknown>; children?: unknown};
type SheetTemplate = 'dashboard' | 'contact-form' | 'settings';
export interface SheetFixture {
  name: string;
  label: string;
  tree?: Tree;
  openTree?: Tree;
  template?: SheetTemplate;
  open?: boolean;
  openable?: boolean;
  onlyOpen?: boolean;
}

const templates: Record<SheetTemplate, Component> = {dashboard: Dashboard, 'contact-form': ContactForm, settings: Settings};
const components = Core as unknown as Readonly<Record<string, Component | undefined>>;
const nativeElements = new Set(['div', 'input']);
const modalElements = new Set(['AlertDialog', 'BottomSheet', 'CommandPalette', 'Dialog', 'Drawer', 'Lightbox', 'MobileNav']);
const controlledLayers = new Set(['HoverCard', 'Overlay', 'Popover', 'Tooltip']);
const valueControls = new Set(['TabList', 'SegmentedControl', 'RadioList', 'Switch', 'CheckboxInput', 'Selector', 'TextInput', 'TextArea', 'NumberInput']);
const sampleSource = Core.createStaticSource(catalog.sampleItems);
const noop = () => {};

function isTree(value: unknown): value is Tree {
  return Boolean(value && typeof value === 'object' && '__element' in value && typeof value.__element === 'string');
}

function valueOf(value: unknown): unknown {
  if (isTree(value)) return renderTree(value);
  if (Array.isArray(value)) return value.map(valueOf);
  if (value && typeof value === 'object') {
    if ('__code' in value) {
      if (value.__code === 'SAMPLE_SOURCE') return sampleSource;
      if (value.__code === '() => {}') return noop;
    }
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, valueOf(item)]));
  }
  return value;
}

function renderTree({__element, props, children}: Tree, overrides?: Record<string, unknown>): VNodeChild {
  const {children: propChildren, ...input} = props ?? {};
  const args = valueOf(input) as Record<string, unknown>;
  if (valueControls.has(__element) && 'value' in args && args.onChange === undefined) args.onChange = noop;
  const content = valueOf(children ?? propChildren) as VNodeChild;
  if (nativeElements.has(__element)) return h(__element, {...args, ...overrides}, Array.isArray(content) ? content : [content]);
  const component = components[__element];
  if (!component) return h('span', `${__element} is unavailable in this preview.`);
  if (modalElements.has(__element) && !args.isInline && args.isOpen === true) args.isOpen = false;
  const declared = (component as {props?: Record<string, unknown> | string[]}).props;
  const acceptsChildren = Array.isArray(declared) ? declared.includes('children') : declared && Object.hasOwn(declared, 'children');
  if (acceptsChildren && content !== undefined) args.children = content;
  return h(component, {...args, ...overrides}, acceptsChildren || content === undefined ? undefined : {default: () => content});
}

function planPlugins(tree: Tree | undefined) {
  const props = tree?.props;
  if (tree?.__element !== 'Table' || !props?.plugins || typeof props.plugins !== 'object') return;
  const idKey = typeof props.idKey === 'string' ? props.idKey : 'id';
  return Object.fromEntries(Object.entries(props.plugins).map(([key, spec]) => {
    if (spec?.__plugin === 'useTableSelection') {
      const selected = new Set<string>(spec.selected ?? []);
      return [key, Core.useTableSelection({
        getIsItemSelected: row => selected.has(String(row[idKey])), onSelectItem: noop,
        onSelectAll: noop, getIsAllSelected: () => false, getIsIndeterminate: () => selected.size > 0,
      })];
    }
    if (spec?.__plugin === 'useTableSortable') {
      return [key, Core.useTableSortable({sort: spec.sort ?? [], onSortChange: noop})];
    }
    return [key, spec];
  }));
}

export const ThemeSheetFixture = defineComponent({
  props: {
    item: {type: Object as PropType<SheetFixture>, required: true},
    active: Boolean,
  },
  emits: {activate: (_open: boolean) => true},
  setup(props, {emit}) {
    const surface = ref<HTMLElement>();
    const failure = ref(false);
    const tree = props.item.tree;
    const name = tree?.__element;
    const openable = Boolean(name && !tree?.props?.isInline && (props.item.open || props.item.onlyOpen ||
      modalElements.has(name) && tree?.props?.isOpen === true));
    const plugins = planPlugins(tree);
    let submenuFrame = 0;
    onBeforeUnmount(() => cancelAnimationFrame(submenuFrame));
    onErrorCaptured(() => {
      failure.value = true;
      return false;
    });

    function openSubmenu() {
      const deadline = performance.now() + 2000;
      function findItem() {
        if (!props.active || performance.now() > deadline) return;
        const trigger = surface.value?.querySelector('[aria-controls][aria-haspopup="menu"]');
        const id = trigger?.getAttribute('aria-controls');
        const menu = id ? trigger?.ownerDocument.getElementById(id) : undefined;
        const row = Array.from(menu?.querySelectorAll<HTMLElement>('[role="menuitem"][aria-haspopup="menu"]') ?? [])
          .find(item => item.textContent?.trim() === 'Move to');
        if (!row || row.getClientRects().length === 0) {
          submenuFrame = requestAnimationFrame(findItem);
          return;
        }
        row.focus({preventScroll: true});
        const key = getComputedStyle(row).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
        row.dispatchEvent(new KeyboardEvent('keydown', {key, bubbles: true, cancelable: true}));
      }
      cancelAnimationFrame(submenuFrame);
      findItem();
    }

    async function show() {
      const open = !props.active;
      emit('activate', open);
      if (!open || !tree || !name) return;
      await nextTick();
      if (name === 'DropdownMenu' && props.item.label === 'submenu') {
        openSubmenu();
      } else if (name === 'DateTimeInput' && props.item.label === 'time list') {
        const input = surface.value?.querySelector<HTMLInputElement>('input[role="combobox"][aria-autocomplete="list"]');
        input?.focus({preventScroll: true});
        input?.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true}));
      } else if (name !== 'DropdownMenu' && !modalElements.has(name) && !controlledLayers.has(name)) {
        const trigger = surface.value?.querySelector<HTMLElement>('[aria-haspopup][aria-expanded="false"], [role="combobox"]');
        if (trigger) trigger.click();
        else if (name === 'ContextMenu') surface.value?.querySelector<HTMLElement>('button, [tabindex]')
          ?.dispatchEvent(new MouseEvent('contextmenu', {button: 2, clientX: 40, clientY: 40, bubbles: true, cancelable: true}));
      }
    }

    return () => {
      if (failure.value) return h('p', {role: 'status'}, 'This sample needs its original rendering context.');
      if (props.item.template) return h(templates[props.item.template]);
      if (!tree || !name) return null;
      const options: Record<string, unknown> = {};
      if (plugins) options.plugins = plugins;
      if (openable) {
        if (modalElements.has(name) || controlledLayers.has(name)) options.isOpen = props.active;
        if (name === 'DropdownMenu') options.isMenuOpen = props.active;
        options.onOpenChange = (open: boolean) => emit('activate', open);
      }
      return h('div', {
        'data-theme-preview-layer-sample': openable || props.item.openable ? props.item.name : undefined,
        'data-theme-preview-layer-only-open': props.item.onlyOpen ? '' : undefined,
        'data-theme-preview-layer-authored-open': props.item.open ? '' : undefined,
        'data-theme-preview-layer-state': props.item.label,
      }, [
        openable ? h(Core.Button, {
          label: props.active ? 'Close sample' : 'Open sample', variant: 'secondary', size: 'sm',
          'data-theme-preview-layer-opener': '', onClick: show,
        }) : null,
        h('div', {ref: surface, 'data-theme-preview-layer-content': ''}, [
          renderTree(props.active && props.item.openTree ? props.item.openTree : tree, options),
        ]),
      ]);
    };
  },
});
