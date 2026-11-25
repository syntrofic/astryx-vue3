<script lang="ts">
import {
  defineComponent, h, onBeforeUnmount, onErrorCaptured, onMounted, ref, shallowRef, useId,
  type Component, type PropType, type VNodeChild,
} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {previewLoaders, previewSpecs} from './data/previews.generated';
import {astryxTheme} from './theme';

type PreviewNode = string | PreviewElement | readonly PreviewNode[];

interface PreviewElement {
  tag?: string;
  component?: string;
  props?: Record<string, unknown>;
  attrs?: Record<string, unknown>;
  children?: PreviewNode;
  slots?: Record<string, PreviewNode>;
}

interface PreviewTrigger {
  $trigger: string;
  node: PreviewElement;
}

const specs: Readonly<Partial<Record<string, PreviewNode | PreviewTrigger>>> = previewSpecs;
const modules = new Map<string, Promise<Component>>();
const customLink = defineComponent({
  name: 'WebsitePreviewLink',
  setup(_props, {slots}) {
    return () => h('a', {class: 's-text-link'}, slots.default?.());
  },
});

function loadComponent(name: string): Promise<Component> {
  const cached = modules.get(name);
  if (cached != null) return cached;
  const loader = previewLoaders[name];
  if (loader == null) return Promise.reject(new Error(`Missing preview component: ${name}`));
  const loaded = loader();
  modules.set(name, loaded);
  return loaded;
}

function isList(node: PreviewNode): node is readonly PreviewNode[] {
  return Array.isArray(node);
}

function collectComponents(node: PreviewNode): string[] {
  if (typeof node === 'string') return [];
  if (isList(node)) return node.flatMap(collectComponents);
  return [
    ...(node.component == null ? [] : [node.component]),
    ...Object.values(node.slots ?? {}).flatMap(collectComponents),
  ];
}

function searchOptions(labels: string[]) {
  const items = labels.map(label => ({id: label.toLowerCase(), label}));
  return {
    bootstrap: () => items,
    search: (query: string) => items.filter(item => item.label.toLowerCase().includes(query.toLowerCase())),
  };
}

export default defineComponent({
  name: 'WebsiteFixturePreview',
  props: {
    name: {type: String as PropType<string>, required: true},
  },
  setup(props) {
    const id = useId();
    const host = ref<HTMLElement | null>(null);
    const components = shallowRef<ReadonlyMap<string, Component>>();
    const isOpen = ref(false);
    const failed = ref(false);
    const spec = specs[props.name];
    const trigger = typeof spec === 'object' && '$trigger' in spec ? spec : undefined;
    const root = trigger?.node ?? (spec as PreviewNode | undefined);
    const state = ref(new WeakMap<PreviewElement, Record<string, unknown>>());
    const listening = ref(false);
    let observer: IntersectionObserver | undefined;
    let alive = true;

    async function load() {
      if (root == null) {
        failed.value = true;
        return;
      }
      try {
        const names = [...new Set(collectComponents(root))];
        const loaded = await Promise.all(names.map(async name => [name, await loadComponent(name)] as const));
        if (alive) components.value = new Map(loaded);
      } catch {
        if (alive) failed.value = true;
      }
    }

    onErrorCaptured(() => {
      failed.value = true;
      return false;
    });

    onMounted(() => {
      if (typeof IntersectionObserver === 'undefined' || host.value == null) {
        void load();
        return;
      }
      observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer?.disconnect();
        void load();
      }, {rootMargin: '300px'});
      observer.observe(host.value);
    });
    onBeforeUnmount(() => {
      alive = false;
      observer?.disconnect();
    });

    function nodeValue(value: unknown): unknown {
      if (value === '$noop') return () => {};
      if (value === '$close') return () => { isOpen.value = false; };
      if (value === '$id') return id;
      if (value == null || typeof value !== 'object' || Array.isArray(value)) return value;
      const config = value as Record<string, unknown>;
      if (Array.isArray(config.$search)) return searchOptions(config.$search as string[]);
      if (Array.isArray(config.$choices)) {
        const choices = config.$choices as string[];
        return (selected: string, select: (value: string) => void, close: () => void) =>
          h('div', {class: 's-preview-options'}, choices.map(label => h(Button, {
            label, size: 'sm', variant: selected === label ? 'primary' : 'ghost',
            onClick: () => { select(label); close(); },
          })));
      }
      if (config.$theme === true) return astryxTheme;
      if (config.$link === true) return customLink;
      if (config.$dictation === true) {
        return {
          isSupported: true, isListening: listening.value, isSpeaking: false, volume: 0,
          bands: [0, 0, 0, 0, 0], rawBands: [0, 0, 0, 0, 0],
          start: () => { listening.value = true; },
          stop: () => { listening.value = false; },
          toggle: () => { listening.value = !listening.value; },
        };
      }
      return value;
    }

    function setValue(node: PreviewElement, key: string, value: unknown): void {
      state.value.set(node, {...state.value.get(node), [key]: value});
    }

    function render(node: PreviewNode): VNodeChild {
      if (typeof node === 'string') return node;
      if (isList(node)) return node.map(render);

      const input = node.props ?? node.attrs ?? {};
      const props = Object.fromEntries(Object.entries(input)
        .filter(([key]) => !key.startsWith('$'))
        .map(([key, value]) => [key, nodeValue(value)]));
      Object.assign(props, state.value.get(node));
      if (node.component != null) {
        const component = components.value?.get(node.component);
        if (component == null) return null;
        if (Object.hasOwn(props, 'value')) {
          props['onUpdate:value'] = (value: unknown) => setValue(node, 'value', value);
          props.onValueChange ??= (value: unknown) => setValue(node, 'value', value);
        }
        const bindings = input.$bind as Record<string, string> | undefined;
        for (const [event, key] of Object.entries(bindings ?? {})) {
          props[event] = (value: unknown) => setValue(node, key, value);
        }
        if (node === trigger?.node) {
          if (input.$openProp === 'activeSheet') {
            props.activeSheet = isOpen.value ? input.activeSheet : null;
            props.onActiveSheetChange = (value: unknown) => { isOpen.value = value != null; };
          } else {
            props.isOpen = isOpen.value;
            props.onOpenChange = (value: boolean) => { isOpen.value = value; };
          }
        }
        const slots = Object.fromEntries(Object.entries(node.slots ?? {})
          .map(([name, children]) => [name, () => render(children)]));
        return h(component, props, slots);
      }
      if (node.tag == null) return null;
      const children = node.slots?.default ?? node.children;
      return children == null ? h(node.tag, props) : h(node.tag, props, [render(children)]);
    }

    return () => h('div', {ref: host, class: 's-fixture-preview'}, [
      failed.value ? h('span', {class: 's-component-tile__fallback'}, 'Preview unavailable') : null,
      failed.value || components.value == null || root == null ? null : [
        trigger == null ? null : h(Button, {
          label: trigger.$trigger, size: 'sm', variant: 'secondary',
          onClick: () => { isOpen.value = true; },
        }),
        render(root),
      ],
    ]);
  },
});
</script>
