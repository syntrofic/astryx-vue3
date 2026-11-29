<script lang="ts">
import {
  defineComponent, h, onBeforeUnmount, onErrorCaptured, onMounted, ref,
  type Component, type PropType, type VNodeChild,
} from 'vue';
import {Button} from '@syntrofic/core/Button';
import type {Fixture, FixtureNode} from './storyCatalog';

function renderNodes(node: FixtureNode): VNodeChild {
  if (node == null || typeof node === 'boolean') return null;
  if (typeof node === 'string' || typeof node === 'number') return node;
  if (!('tag' in node)) return Array.isArray(node) ? node.map(renderNodes) : null;
  if (!node.tag) return null;
  const children = renderNodes(node.slots?.default ?? node.children);
  return h(node.tag, node.attrs ?? {}, [children]);
}

export default defineComponent({
  props: {
    component: [Object, Function] as PropType<Component>,
    fixture: {type: Object as PropType<Fixture>, required: true},
    overrides: {type: Object as PropType<Record<string, unknown>>, required: true},
  },
  emits: {
    action: (_name: string, _value: unknown, _field?: string) => true,
  },
  setup(props, {emit}) {
    const failed = ref(false);
    const playState = ref<'pending' | 'ready' | 'error'>('pending');
    const playSurface = ref<HTMLElement>();
    const play = props.fixture.play;
    if (play) {
      const controller = new AbortController();
      onBeforeUnmount(() => controller.abort());
      onMounted(async () => {
        if (!playSurface.value || failed.value) return;
        // Start the replay one frame after mount. The story's listeners are
        // attached during this same flush, and a Vue event invoker silently
        // skips a click first stamped in the millisecond it was attached
        // (`e._vts <= invoker.attached`); interactions the replay dispatches
        // before that millisecond passes would do nothing. Real input always
        // arrives later, so the replay waits one frame before acting — plays
        // that poll through waitForStoryElement are likewise covered for any
        // element that appears mid-interaction.
        const view = playSurface.value.ownerDocument.defaultView;
        if (view) {
          await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
        }
        if (!playSurface.value || failed.value || controller.signal.aborted) return;
        try {
          await play(playSurface.value, controller.signal);
          if (!controller.signal.aborted) playState.value = 'ready';
        } catch (error) {
          if (!controller.signal.aborted) {
            playState.value = 'error';
            console.error(`Story ${props.fixture.name} failed to replay`, error);
          }
        }
      });
    }
    function withPlaySurface(content: VNodeChild): VNodeChild {
      if (!play) return content;
      return h('div', {ref: playSurface, 'data-storybook-play-state': playState.value}, [
        content,
        playState.value === 'error' ? h('p', {role: 'alert'}, 'This story’s interaction could not be replayed.') : null,
      ]);
    }
    const usesLaunchButton = props.fixture.props?.isOpen === true &&
      !props.fixture.props?.isInline;
    const launched = ref(false);

    onErrorCaptured(error => {
      failed.value = true;
      console.error(`Story ${props.fixture.name} failed to render`, error);
      return false;
    });
    const slots = Object.fromEntries(Object.entries(props.fixture.slots ?? {}).map(([name, node]) =>
      [name, () => renderNodes(node)]));

    return () => {
      if (failed.value) return h('p', {role: 'alert', 'data-storybook-render-error': ''}, 'This fixture requires its original rendering context.');
      const args: Record<string, unknown> = {...props.fixture.props, ...props.overrides};
      for (const [name, mapValue] of Object.entries(props.fixture.argMappings ?? {})) {
        if (Object.hasOwn(args, name)) args[name] = mapValue(args[name]);
      }
      if (props.fixture.view) {
        return withPlaySurface(h(props.fixture.view, {
          ...args,
          onAction: (label: string, value: unknown, field?: string) => emit('action', label, value, field),
        }, slots));
      }
      const component = props.component;
      if (!component) return h('p', {role: 'status', 'data-storybook-render-error': ''}, 'This component could not be loaded.');
      const diagnostics = [
        ['onClick', 'Click'],
        ['onChange', 'Change', 'value'],
        ['onUpdate:value', 'Value changed', 'value'],
        ['onEntryErrorChange', 'Entry error changed'],
        ['onOpenChange', 'Open changed', 'isOpen'],
        ['onPageSizeChange', 'Page size changed'],
        ['onPress', 'Press'],
        ['onAction', 'Action'],
        ['onDismiss', 'Dismiss'],
        ['onSelectionChange', 'Selection changed', 'selectedValue'],
      ] as const;

      // Only install listeners the component declares, avoiding accidental DOM fallthrough.
      const options = component as {props?: object; emits?: Record<string, unknown> | readonly string[]};
      for (const [listener, message, defaultField] of diagnostics) {
        const field = props.fixture.controlled?.[listener] ?? defaultField;
        if (listener === 'onUpdate:value' && !props.fixture.controlled?.[listener] &&
          props.fixture.controlled?.onChange === field && typeof args.onChange === 'function') continue;
        const event = listener.slice(2, 3).toLowerCase() + listener.slice(3);
        const eventNames = [event, event.replace(/[A-Z]/g, char => `-${char.toLowerCase()}`)];
        const declared = options.props && Object.hasOwn(options.props, listener) || eventNames.some(name =>
          Array.isArray(options.emits) ? options.emits.includes(name) : options.emits && Object.hasOwn(options.emits, name));
        if (!declared) continue;
        args[listener] = (value: unknown) => {
          if (listener === 'onOpenChange' && usesLaunchButton) launched.value = value === true;
          emit('action', message, value, field && (Object.hasOwn(args, field) ||
            !!(options.props && Object.hasOwn(options.props, field))) ? field : undefined);
        };
      }
      if (usesLaunchButton) args.isOpen = launched.value && args.isOpen === true;
      if ('className' in args) {
        args.class = args.className;
        delete args.className;
      }
      return withPlaySurface([
        usesLaunchButton ? h(Button, {
          label: 'Open story', variant: 'secondary',
          onClick: () => {
            launched.value = true;
            emit('action', 'Open changed', true, 'isOpen');
          },
        }) : null,
        h(component, args, slots),
      ]);
    };
  },
});
</script>
