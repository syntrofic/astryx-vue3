<script setup lang="ts">
import {computed, defineAsyncComponent, defineComponent, h, reactive, ref, shallowRef, watch} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {InternationalizationProvider} from '@syntrofic/core/i18n';
import {LayerProvider} from '@syntrofic/core/Layer';
import {Markdown} from '@syntrofic/core/Markdown';
import {Heading, Text} from '@syntrofic/core/Text';
import {Theme, type DefinedTheme} from '@syntrofic/core/theme';
import {SITE_THEMES} from '../../data/themes';
import ComponentPreview from '../../ComponentPreview.vue';
import {
  componentStoryGroups, fixtureLabel, fixtureRouteName, loadStoryGroup, normalizeStory, officialStoryGroups, portedStory,
  storyCanvasPath, storyComponents, storyGroups, storyLabel, storyPath, storySource, upstreamStoryUrl, type Fixture,
  type StoryArgType, type StoryControlOption,
} from './storyCatalog';
import StoryCanvas from './StoryCanvas.vue';
import StorybookBaseTokens from './StorybookBaseTokens.vue';
import {probeTheme} from './probeStoryTheme';
import {storybookUrlArgs} from './storyUrlArgs';
import {loadStoryDocs, mergeStoryDocs, storyArgOptions, storyDocChildren, type StoryDoc} from './storyDocs';

const StoryDocs = defineAsyncComponent(() => import('./StoryDocs.vue'));
const StoryHookIndex = defineAsyncComponent(() => import('./StoryHookIndex.vue'));

const props = defineProps<{docSlug?: string; standalone?: {settings?: string}; initialSettings?: string}>();
const requestedDocSlug = props.docSlug;
const settings = new URLSearchParams(props.standalone?.settings ?? props.initialSettings);
const inViewportFrame = settings.get('viewportFrame') === '1';
const query = ref('');
const upstreamQuery = ref('');
const requestedMode = settings.get('mode');
const colorMode = ref<'light' | 'dark' | 'system'>(requestedMode === 'dark' || requestedMode === 'system' ? requestedMode : 'light');
const requestedDirection = settings.get('dir');
const directionOverride = ref<'ltr' | 'rtl' | undefined>(
  requestedDirection === 'ltr' || requestedDirection === 'rtl' ? requestedDirection : undefined,
);
const themes = [
  ...SITE_THEMES,
  {name: 'probe', displayName: 'Probe'},
  {name: 'none', displayName: 'None'},
];
const chosenTheme = ref(themes.find(theme => theme.name === settings.get('theme'))?.name);
const canvasWidth = ref('100%');
const viewportChoice = ref(settings.get('viewport') ?? '');

function decode(value: string | undefined): string {
  if (!value) return '';
  try { return decodeURIComponent(value); } catch { return value; }
}
const segments = computed(() => (props.docSlug ?? '').split('/').map(decode));
const subject = computed(() => storyComponents.find(item => normalizeStory(item.name) === normalizeStory(segments.value[0] || 'Button')));
const isHookReference = computed(() => subject.value?.name === 'HookReference');
const panel = computed(() => segments.value.slice(1).join('/'));
const docsPath = computed(() => segments.value[1]?.toLowerCase() === 'docs');
const showsDocs = computed(() => isHookReference.value || docsPath.value);
const standaloneDocs = computed(() => Boolean(props.standalone && showsDocs.value));
const namedDoc = computed(() => docsPath.value ? segments.value.slice(2).join('/') || undefined : undefined);
const childDocs = computed(() => subject.value ? storyDocChildren(subject.value) : []);
const fixtureName = computed(() => showsDocs.value ? '' : panel.value);
const matchingGroups = computed(() => {
  const term = query.value.trim().toLowerCase();
  return storyGroups.map(group => ({
    ...group,
    components: group.components.filter(item =>
      `${item.name} ${item.displayName} ${group.category}`.toLowerCase().includes(term)),
  })).filter(group => group.components.length);
});
const loading = ref(false);
const loadFailed = ref(false);
const group = shallowRef<Awaited<ReturnType<typeof loadStoryGroup>>>();
const docsLoading = ref(false);
const docsLoadFailed = ref(false);
const docsSnapshot = shallowRef<StoryDoc>();
const fixtures = computed(() => group.value?.fixtures ?? []);
const componentDescription = computed(() => namedDoc.value ? undefined
  : fixtures.value.find(item => item.metadata?.componentDescription)?.metadata?.componentDescription);
const hasAutodocs = computed(() => !namedDoc.value && fixtures.value.some(item => item.metadata?.tags?.includes('autodocs')));
const docs = computed(() => mergeStoryDocs(docsSnapshot.value, namedDoc.value ? undefined : group.value?.component)
  ?? (componentDescription.value || hasAutodocs.value ? {props: [], examples: []} : undefined));
const official = computed(() => subject.value ? componentStoryGroups(subject.value.name).map(file => ({
  ...file,
  stories: file.stories.map(name => ({name, local: portedStory(fixtures.value, file.path, name)})),
})) : []);
const upstreamResults = computed(() => {
  const term = upstreamQuery.value.trim().toLowerCase();
  return term ? officialStoryGroups.filter(item => item.name.toLowerCase().includes(term) ||
    item.title?.toLowerCase().includes(term) || item.stories.some(name => storyLabel(name).toLowerCase().includes(term))) : [];
});
const fixture = computed(() => fixtures.value.find(item => normalizeStory(fixtureRouteName(item)) === normalizeStory(fixtureName.value)));
const direction = computed<'ltr' | 'rtl'>({
  get: () => directionOverride.value ?? fixture.value?.defaultDirection ?? 'ltr',
  set: next => { directionOverride.value = next; },
});
const storyMetadata = computed(() => fixture.value?.metadata);
const storyDescription = computed(() => storyMetadata.value?.description ?? storyMetadata.value?.componentDescription);
const officialDefaultArgs = computed(() => {
  const values = storyMetadata.value?.defaultArgs;
  if (!values) return;
  const redact = values.type === 'password' && Object.hasOwn(values, 'value');
  return JSON.stringify(redact ? {...values, value: '••••'} : values, null, 2);
});
const stageLayout = computed(() => fixture.value?.layout ?? storyMetadata.value?.layout);
const replayAvailability = computed(() => fixture.value?.play ? 'Available in Vue'
  : storyMetadata.value?.hasPlay ? 'Upstream interaction only' : undefined);
const controlsPolicy = computed(() => storyMetadata.value?.controls);
function hasStoryControl(key: string): boolean {
  const policy = controlsPolicy.value;
  const argType = storyMetadata.value?.argTypes?.[key];
  return !policy?.disable && (!policy?.include || policy.include.includes(key)) && !policy?.exclude?.includes(key)
    && argType?.control !== false && !argType?.tableDisabled && matchesControlCondition(argType?.condition);
}
function matchesControlCondition(condition: StoryArgType['condition']): boolean {
  if (!condition) return true;
  const globals: Readonly<Record<string, unknown>> = {
    astryxTheme: themeName.value,
    colorMode: colorMode.value,
    direction: direction.value,
  };
  const value = condition.arg !== undefined ? changedArgs.value[condition.arg] : globals[condition.global];
  if (condition.eq !== undefined) return value === condition.eq;
  if (condition.neq !== undefined) return value !== condition.neq;
  if (condition.exists !== undefined) return (value !== undefined) === condition.exists;
  return Boolean(value) === (condition.truthy ?? true);
}
// The preview decorator applies its own gutter separately from the layout
// parameter, even for the fullscreen canvas. Only pageFrame opts out.
const pageFrame = computed(() => fixture.value?.pageFrame ?? false);
const rtlAudit = computed(() => JSON.stringify(fixture.value?.rtlAudit ?? {}));
const viewportOptions = computed(() => fixture.value?.viewportOptions ?? []);
const selectedViewport = computed(() => viewportOptions.value.find(option => option.id === viewportChoice.value));
const themeName = computed({
  get: () => chosenTheme.value ?? fixture.value?.defaultTheme ?? 'neutral',
  set: name => { chosenTheme.value = name; },
});
const theme = computed<DefinedTheme | null>(() => {
  if (themeName.value === 'none') return null;
  if (themeName.value === 'probe') return probeTheme;
  return {name: themeName.value, tokens: {}, __built: true};
});
const canvasScheme = computed(() => colorMode.value === 'system' ? 'light dark' : colorMode.value);
const docsCanvasSettings = computed(() => new URLSearchParams({theme: themeName.value, mode: colorMode.value, dir: direction.value}));
watch(canvasScheme, (scheme, _, onCleanup) => {
  if (!props.standalone || typeof document === 'undefined') return;
  const root = document.documentElement.style;
  const previous = root.getPropertyValue('color-scheme');
  const priority = root.getPropertyPriority('color-scheme');
  root.setProperty('color-scheme', scheme);
  onCleanup(() => {
    if (previous) root.setProperty('color-scheme', previous, priority);
    else root.removeProperty('color-scheme');
  });
}, {immediate: true});
const CanvasTheme = defineComponent({
  setup(_, {slots}) {
    return () => theme.value ? h(Theme, {theme: theme.value, mode: colorMode.value}, {
      default: () => h(LayerProvider, null, slots),
    }) : props.standalone ? slots.default?.() : h(StorybookBaseTokens, {mode: colorMode.value}, slots);
  },
});
const renderKey = ref(0);
const fixtureKey = computed(() => `${props.docSlug}-${renderKey.value}`);
const overrides = reactive<Record<string, unknown>>({});

function isJsonControlValue(value: unknown, seen = new Set<object>()): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (!value || typeof value !== 'object' || seen.has(value)) return false;
  if (!Array.isArray(value) && Object.getPrototypeOf(value) !== Object.prototype) return false;
  const nested = new Set(seen).add(value);
  return Object.entries(value).every(([key, item]) => key !== '__proto__' && isJsonControlValue(item, nested));
}

function structuredFields(current: Fixture): string[] {
  const fields = Object.entries(current.metadata?.argTypes ?? {}).flatMap(([key, type]) =>
    type?.control && type.control.type === 'object' && key !== 'status' &&
    !current.argMappings?.[key] && Object.hasOwn(current.props ?? {}, key) &&
    isJsonControlValue(current.props?.[key]) ? [key] : [],
  );
  if (hasStatusField(current)) fields.push('status');
  return fields;
}

function hasStatusField(current: Fixture): boolean {
  const status = current.props?.status;
  const control = current.metadata?.argTypes?.status?.control;
  return Object.hasOwn(current.props ?? {}, 'status') && !current.argMappings?.status &&
    !(control && control.type === 'boolean') &&
    (status === undefined || (typeof status === 'object' && isJsonControlValue(status)));
}

function structuredValue(current: Fixture, key: string, raw: string): unknown {
  const value: unknown = JSON.parse(raw);
  const initial = current.props?.[key];
  if (!isJsonControlValue(value) ||
    (Array.isArray(initial) && !Array.isArray(value)) ||
    (typeof initial === 'number' && typeof value !== 'number' &&
      (value === null || typeof value !== 'object' || Array.isArray(value)))) {
    throw new Error('Invalid JSON control value');
  }
  if (key === 'status' && value !== null) {
    const status = value as {type?: unknown; message?: unknown};
    if (!status || typeof status !== 'object' || Array.isArray(status) ||
      (status.type !== 'error' && status.type !== 'warning' && status.type !== 'success') ||
      (status.message !== undefined && typeof status.message !== 'string')) {
      throw new Error('Invalid field status');
    }
  }
  if (key === 'columns') {
    const columns = value as {minWidth?: number; max?: number; repeat?: string} | null;
    const isCount = (count: unknown) => typeof count === 'number' && Number.isInteger(count) && count > 0;
    const isResponsive = columns && typeof columns.minWidth === 'number' && columns.minWidth > 0 &&
      (columns.max === undefined || isCount(columns.max)) &&
      (columns.repeat === undefined || columns.repeat === 'fill' || columns.repeat === 'fit');
    if (!isCount(value) && !isResponsive) throw new Error('Invalid grid columns');
  }
  if (key === 'options') {
    const isOption = (item: unknown) => {
      if (!item || typeof item !== 'object') return false;
      const option = item as {value?: unknown; label?: unknown};
      return typeof option.value === 'string' && (option.label === undefined || typeof option.label === 'string');
    };
    const isEntry = (item: unknown) => {
      if (typeof item === 'string') return true;
      if (!item || typeof item !== 'object') return false;
      const option = item as {type?: unknown; title?: unknown; options?: unknown};
      if (option.type === 'divider') return true;
      if (option.type === 'section') {
        return (option.title === undefined || typeof option.title === 'string') &&
          Array.isArray(option.options) && option.options.every(isOption);
      }
      return isOption(item);
    };
    if (!Array.isArray(value) || !value.every(isEntry)) throw new Error('Invalid selector options');
  }
  return value;
}

function fullscreenFields(current: Fixture): Set<string> {
  const pinnedOptions = Object.entries(current.metadata?.argTypes ?? {}).flatMap(([key, type]) =>
    type?.options && Object.hasOwn(current.props ?? {}, key) ? [key] : [],
  );
  return new Set([...Object.keys(current.argOptions ?? {}), ...pinnedOptions, ...(current.fullscreenArgs ?? [])]);
}
function argOptionKey(value: StoryControlOption | undefined): string {
  return `${typeof value}:${value}`;
}
function fullscreenChoices(current: Fixture, key: string): readonly StoryControlOption[] | undefined {
  return current.argOptions?.[key] ?? current.metadata?.argTypes?.[key]?.options;
}
function isNumericFullscreenField(current: Fixture, key: string): boolean {
  const control = current.metadata?.argTypes?.[key]?.control;
  return typeof current.props?.[key] === 'number' || Boolean(control && (control.type === 'number' || control.type === 'range'));
}
function fullscreenArgumentText(current: Fixture, key: string, value: StoryControlOption | undefined): string {
  const choices = fullscreenChoices(current, key);
  if (choices?.some(option => typeof option !== 'string')) return argOptionKey(value);
  if (!choices && value == null && isNumericFullscreenField(current, key)) return value === null ? '!null' : '!undefined';
  return String(value);
}
const invalidFullscreenArgument = Symbol('invalid fullscreen argument');
function parseFullscreenArgument(current: Fixture, key: string, raw: string): StoryControlOption | undefined | typeof invalidFullscreenArgument {
  const choices = fullscreenChoices(current, key);
  if (choices) {
    const exact = choices.find(choice => fullscreenArgumentText(current, key, choice) === raw);
    if (exact !== undefined) return exact;
    const legacy = choices.find(choice => String(choice) === raw);
    return legacy === undefined ? invalidFullscreenArgument : legacy;
  }
  if (isNumericFullscreenField(current, key)) {
    if (raw === '!null') return null;
    if (raw === '!undefined') return undefined;
    return raw.trim() !== '' && Number.isFinite(Number(raw)) ? Number(raw) : invalidFullscreenArgument;
  }
  switch (typeof current.props?.[key]) {
    case 'string': return raw;
    case 'boolean': return raw === 'true' ? true : raw === 'false' ? false : invalidFullscreenArgument;
    default: {
      const control = current.metadata?.argTypes?.[key]?.control;
      return control && control.type === 'text' ? raw : invalidFullscreenArgument;
    }
  }
}

const fullscreenOverrides = computed(() => {
  const current = fixture.value;
  if (!current || props.docSlug !== requestedDocSlug) return {...overrides};
  const picked = storybookUrlArgs(settings.get('args'), current);
  for (const key of fullscreenFields(current)) {
    const raw = settings.get(`arg.${key}`);
    if (raw == null) continue;
    const value = parseFullscreenArgument(current, key, raw);
    if (value !== invalidFullscreenArgument) picked[key] = value;
  }
  for (const key of structuredFields(current)) {
    const raw = settings.get(`json.${key}`);
    if (raw != null) {
      try {
        const value = structuredValue(current, key, raw);
        picked[key] = key === 'status' ? value ?? undefined : value;
      } catch { /* Ignore an invalid URL argument. */ }
    }
  }
  return {...picked, ...overrides};
});
function canvasSettings(includeViewport: boolean) {
  const current = fixture.value;
  if (!subject.value || !current) return undefined;
  const query = new URLSearchParams();
  if (themeName.value !== 'neutral') query.set('theme', themeName.value);
  if (colorMode.value !== 'light') query.set('mode', colorMode.value);
  if (directionOverride.value !== undefined || direction.value !== 'ltr') query.set('dir', direction.value);
  if (includeViewport && selectedViewport.value) query.set('viewport', selectedViewport.value.id);
  const args = props.docSlug === requestedDocSlug ? settings.get('args') : null;
  if (args) query.set('args', args);
  for (const key of fullscreenFields(current)) {
    if (!Object.hasOwn(fullscreenOverrides.value, key)) continue;
    const value = fullscreenOverrides.value[key];
    if (value == null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      const raw = fullscreenArgumentText(current, key, value);
      if (parseFullscreenArgument(current, key, raw) === value) query.set(`arg.${key}`, raw);
    }
  }
  for (const key of structuredFields(current)) {
    if (!Object.hasOwn(fullscreenOverrides.value, key)) continue;
    const value = fullscreenOverrides.value[key];
    if (value !== undefined || key === 'status') query.set(`json.${key}`, JSON.stringify(value ?? null));
  }
  return query;
}
const fullscreenPath = computed(() => {
  const current = fixture.value;
  const params = canvasSettings(true);
  if (!subject.value || !current || !params) return undefined;
  return storyCanvasPath(subject.value.name, fixtureRouteName(current), params);
});
const viewportFrame = computed(() => {
  const current = fixture.value;
  const selected = selectedViewport.value;
  const viewport = selected ?? current?.viewport;
  if (inViewportFrame || !subject.value || !current || !viewport) return undefined;
  const params = selected || !props.standalone ? canvasSettings(false) : new URLSearchParams(settings);
  if (!params) return undefined;
  params.set('viewportFrame', '1');
  return {
    ...viewport,
    src: `#${storyCanvasPath(subject.value.name, fixtureRouteName(current), params)}`,
    title: `${fixtureLabel(current)} (${viewport.width} × ${viewport.height})`,
  };
});
const actions = ref<{id: number; label: string; value: string}[]>([]);
const argsError = ref('');
let actionId = 0;

function clearOverrides(): void {
  for (const key of Object.keys(overrides)) delete overrides[key];
}
function reset(): void {
  clearOverrides();
  actions.value = [];
  argsError.value = '';
  renderKey.value += 1;
}
watch(() => props.docSlug, () => {
  viewportChoice.value = props.standalone ? settings.get('viewport') ?? '' : '';
});
watch(fixtureName, reset);
watch(subject, async (item, _previous, onCleanup) => {
  reset();
  group.value = undefined;
  loadFailed.value = false;
  if (!item || item.name === 'HookReference') { loading.value = false; return; }
  loading.value = true;
  let active = true;
  onCleanup(() => { active = false; });
  try {
    const data = await loadStoryGroup(item.name);
    if (active) group.value = data;
  } catch {
    if (active) loadFailed.value = true;
  } finally {
    if (active) loading.value = false;
  }
}, {immediate: true});

watch([subject, namedDoc, () => !props.standalone || standaloneDocs.value], async ([item, child, needsDocs], _previous, onCleanup) => {
  docsSnapshot.value = undefined;
  docsLoadFailed.value = false;
  docsLoading.value = Boolean(item && needsDocs && (item.name !== 'HookReference' || child));
  if (!item || !needsDocs || item.name === 'HookReference' && !child) return;
  let active = true;
  onCleanup(() => { active = false; });
  try {
    const loaded = await loadStoryDocs(item, child);
    if (active) docsSnapshot.value = loaded;
  } catch {
    if (active) docsLoadFailed.value = true;
  } finally {
    if (active) docsLoading.value = false;
  }
}, {immediate: true});

function serial(value: unknown): string {
  if (value instanceof Event) return value.type;
  if (value === undefined) return '';
  try { return JSON.stringify(value) ?? ''; } catch { return String(value); }
}
function recordAction(label: string, value: unknown, field?: string): void {
  const hidden = fixture.value?.props?.type === 'password' && field === 'value';
  actions.value = [{id: ++actionId, label, value: hidden ? '••••' : serial(value)}, ...actions.value].slice(0, 20);
  if (field && !(value instanceof Event)) overrides[field] = value;
}
const changedArgs = computed(() => ({...fixture.value?.props, ...fullscreenOverrides.value}));
const argsPreview = computed(() => serial(changedArgs.value.type === 'password'
  ? {...changedArgs.value, value: '••••'} : changedArgs.value));
const documentedOptions = computed(() => new Map(docs.value?.props.map(prop => [prop.name, storyArgOptions(prop)] as const)));
interface StoryControl {
  key: string;
  value: StoryControlOption | undefined;
  description?: string;
  control?: Exclude<StoryArgType['control'], false>;
  kind: 'range' | 'radio' | 'select' | 'checkbox' | 'input';
  options?: readonly StoryControlOption[];
  optionalRange?: boolean;
}
const hasJsonStatusControl = computed(() => {
  const current = fixture.value;
  return current && hasStoryControl('status') && hasStatusField(current);
});
const objectControls = computed(() => {
  const current = fixture.value;
  return current == null ? [] : structuredFields(current).filter(key => key !== 'status' && hasStoryControl(key));
});
const controls = computed(() => {
  const values = {...changedArgs.value};
  if (fixture.value && !fixture.value.view && group.value?.component) {
    for (const prop of docs.value?.props ?? []) {
      const fallback = prop.vue?.controlDefault;
      if (fallback !== undefined && !Object.prototype.hasOwnProperty.call(values, prop.name)) {
        values[prop.name] = fallback;
      }
    }
  }
  return Object.entries(values).flatMap<StoryControl>(([key, value]) => {
    if (!hasStoryControl(key) || key === 'status' && hasJsonStatusControl.value || /^(?:on[A-Z]|\$)/.test(key)) return [];
    if (objectControls.value.includes(key)) return [];
    if (value != null && typeof value !== 'boolean' && typeof value !== 'number' && typeof value !== 'string') return [];
    const argType = storyMetadata.value?.argTypes?.[key];
    const control = argType?.control || undefined;
    const description = argType?.description;
    if (control?.type === 'range' && (typeof value === 'number' || value === undefined)) {
      return [{key, value, description, control, kind: 'range',
        optionalRange: Object.hasOwn(fixture.value?.props ?? {}, key) && fixture.value?.props?.[key] === undefined}];
    }
    const choices: readonly StoryControlOption[] | undefined = fixture.value?.argOptions?.[key] ?? argType?.options ?? documentedOptions.value.get(key);
    const options = value !== undefined && choices?.includes(value) ? choices : undefined;
    const radio = control?.type === 'radio' || control?.type === 'inline-radio';
    const explicitInput = control?.type === 'text' || control?.type === 'number' || control?.type === 'color';
    const boolean = control?.type === 'boolean' || typeof value === 'boolean';
    if (value == null && !options && !explicitInput && !boolean) return [];
    const kind = explicitInput ? 'input' : control?.type === 'boolean' ? 'checkbox'
      : options ? (radio ? 'radio' : 'select') : boolean ? 'checkbox' : 'input';
    return [{key, value, description, control, kind, options}];
  });
});
const controlGroups = computed(() => {
  const groups = new Map<string | undefined, StoryControl[]>();
  for (const control of controls.value) {
    const category = storyMetadata.value?.argTypes?.[control.key]?.category;
    const items = groups.get(category);
    if (items) items.push(control);
    else groups.set(category, [control]);
  }
  return [...groups].map(([category, items]) => ({category, items}));
});
function editChoice(key: string, options: readonly StoryControlOption[] | undefined, event: Event): void {
  const selected = (event.target as HTMLSelectElement | HTMLInputElement).value;
  const choice = options?.find(option => argOptionKey(option) === selected);
  if (choice !== undefined) overrides[key] = choice;
}
function controlInputType(key: string, value: unknown, control: StoryControl['control']): string {
  if (control?.type === 'color' || control?.type === 'number') return control.type;
  if (changedArgs.value.type === 'password' && key === 'value') return 'password';
  if (control?.type === 'text') return 'text';
  if (typeof value === 'number') return 'number';
  if (typeof value !== 'string') return 'text';
  if (/(background|color)$/i.test(key) && /^#[\da-f]{6}$/i.test(value)) return 'color';
  if (/Date$/i.test(key) && /^\d{4}-\d{2}-\d{2}$/.test(value)) return 'date';
  return 'text';
}
function followCanvasFragment(event: MouseEvent): void {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  const anchor = event.composedPath().find((node): node is HTMLAnchorElement => node instanceof HTMLAnchorElement);
  if (!anchor) return;
  const href = anchor.getAttribute('href');
  if (!href?.startsWith('#') || href.startsWith('#/') || (anchor.target && anchor.target !== '_self')) return;
  const canvas = event.currentTarget as HTMLElement;
  const target = canvas.ownerDocument.getElementById(decode(href.slice(1)));
  event.preventDefault();
  if (target && canvas.contains(target)) target.scrollIntoView();
}
function edit(key: string, event: Event, kind: string): void {
  const input = event.target as HTMLInputElement;
  if (kind === 'number') {
    if (Number.isFinite(input.valueAsNumber)) overrides[key] = input.valueAsNumber;
  } else {
    overrides[key] = kind === 'boolean' ? input.checked : input.value;
  }
}
function editStatus(event: Event): void {
  const current = fixture.value;
  if (!current) return;
  const input = event.target as HTMLTextAreaElement;
  try {
    const status = structuredValue(current, 'status', input.value);
    overrides.status = status ?? undefined;
    argsError.value = '';
  } catch {
    argsError.value = 'Enter null or a status with type error, warning, or success and an optional message.';
  }
}
function editObject(key: string, event: Event): void {
  const current = fixture.value;
  if (!current) return;
  try {
    overrides[key] = structuredValue(current, key, (event.target as HTMLTextAreaElement).value);
    argsError.value = '';
  } catch {
    argsError.value = `Enter valid JSON for ${key}.`;
  }
}
</script>

<template>
  <CanvasTheme v-if="standaloneDocs">
    <InternationalizationProvider locale="en" :dir="direction">
      <main :id="docs ? 'storybook-docs' : undefined" :dir="direction" class="storybook-fullscreen storybook-docs-canvas"
        :class="{'storybook-preview--themed': theme}" :style="{colorScheme: canvasScheme}">
        <template v-if="subject">
          <Heading :level="1">{{ docs?.vue?.exportName ?? namedDoc ?? subject.displayName }}</Heading>
          <StoryHookIndex v-if="isHookReference && !namedDoc" />
          <Text v-else-if="docsLoading || loading && !docs" role="status">Loading documentation…</Text>
          <StoryDocs v-else-if="docs" :key="namedDoc ?? subject.name" :name="namedDoc ?? subject.name"
            :docs="docs" :fixtures="namedDoc ? [] : fixtures" :component-description="componentDescription"
            :canvas-settings="docsCanvasSettings" examples-in-canvas />
          <Text v-else role="status">{{ docsLoadFailed ? 'This documentation could not be loaded.' : 'No documentation is available for this component.' }}</Text>
        </template>
        <Text v-else role="status">No documentation is available for this component.</Text>
      </main>
    </InternationalizationProvider>
  </CanvasTheme>
  <CanvasTheme v-else-if="standalone">
    <InternationalizationProvider locale="en" :dir="direction">
      <!-- The story can supply its own page landmarks. -->
      <div :id="fixture && group && !viewportFrame ? 'storybook-root' : undefined" :dir="direction" class="storybook-fullscreen"
        :class="{'storybook-padded': fixture && !pageFrame && !viewportFrame, 'storybook-preview--themed': theme}"
        :data-astryx-rtl-audit="rtlAudit"
        :data-storybook-fixture="fixture && !viewportFrame ? fixtureRouteName(fixture) : undefined"
        :style="{colorScheme: canvasScheme}"
        @click="followCanvasFragment">
        <nav v-if="!inViewportFrame" class="storybook-fullscreen__actions"
          :class="{'storybook-fullscreen__actions--viewport': viewportOptions.length}" aria-label="Canvas actions">
          <a :href="`#${storyPath(subject?.name ?? 'Button', fixture ? fixtureRouteName(fixture) : undefined)}`">
            Back to Storybook
          </a>
          <label v-if="viewportOptions.length" class="storybook-control">Viewport
            <select v-model="viewportChoice">
              <option value="">Responsive</option>
              <option v-for="option in viewportOptions" :key="option.id" :value="option.id">{{ option.label }}</option>
            </select>
          </label>
          <button v-if="fixture?.play" type="button" @click="reset">Replay interaction</button>
        </nav>
        <div v-if="viewportFrame" class="storybook-fullscreen__viewport">
          <iframe :key="fixtureKey" :src="viewportFrame.src" :title="viewportFrame.title"
            :width="viewportFrame.width" :height="viewportFrame.height" sandbox="allow-scripts allow-same-origin" />
        </div>
        <StoryCanvas v-else-if="fixture && group" :key="fixtureKey" :component="group.component"
          :fixture="fixture" :overrides="fullscreenOverrides" @action="recordAction" />
        <Text v-else role="status" class="storybook-fullscreen__status">
          {{ loading ? 'Loading story…' : loadFailed ? 'This story could not be loaded.' : 'Story not found.' }}
        </Text>
      </div>
    </InternationalizationProvider>
  </CanvasTheme>
  <div v-else class="storybook-page s-page">
    <div class="site-container storybook-layout">
      <aside class="storybook-navigation" aria-label="Vue stories">
        <label class="storybook-control">Find a component
          <input v-model="query" type="search" placeholder="Button, dialog, input…" />
        </label>
        <details v-for="category in matchingGroups" :key="`${category.category}-${subject?.name}-${!!query}`"
          :open="Boolean(query) || category.components.some(item => item.name === subject?.name)">
          <summary>{{ category.category }}</summary>
          <ul>
            <li v-for="item in category.components" :key="item.name">
              <a :href="`#${storyPath(item.name)}`" :aria-current="item.name === subject?.name ? 'page' : undefined">
                {{ item.displayName }}
              </a>
            </li>
          </ul>
        </details>
        <p v-if="!matchingGroups.length">No matching components.</p>
      </aside>

      <section class="storybook-main">
        <div class="storybook-header">
          <Heading :level="1">Vue Storybook</Heading>
          <a :href="upstreamStoryUrl" class="s-text-link">Official Astryx Storybook</a>
        </div>
        <template v-if="subject">
          <Heading :level="2">{{ isHookReference ? docs?.vue?.exportName ?? subject.displayName : subject.displayName }}</Heading>
          <Text v-if="!isHookReference || !namedDoc" type="body" color="secondary">{{ subject.description }}</Text>
          <nav v-if="!isHookReference" class="storybook-stories" :aria-label="`${subject.displayName} stories`">
            <a :href="`#${storyPath(subject.name)}`" :aria-current="!panel ? 'page' : undefined">Overview</a>
            <a :href="`#${storyPath(subject.name, 'docs')}`" :aria-current="showsDocs ? 'page' : undefined">Docs</a>
            <a v-for="item in fixtures" :key="fixtureRouteName(item)" :href="`#${storyPath(subject.name, fixtureRouteName(item))}`"
              :aria-current="fixture === item ? 'page' : undefined">
              {{ fixtureLabel(item) }}
            </a>
          </nav>

          <template v-if="showsDocs">
            <nav v-if="isHookReference && namedDoc" aria-label="Hook reference">
              <a class="s-text-link" :href="`#${storyPath(subject.name, 'docs')}`">All hooks</a>
            </nav>
            <nav v-if="childDocs.length" class="storybook-stories" :aria-label="`${subject.displayName} API pages`">
              <a :href="`#${storyPath(subject.name, 'docs')}`" :aria-current="!namedDoc ? 'page' : undefined">Overview</a>
              <a v-for="child in childDocs" :key="child" :href="`#${storyPath(subject.name, 'docs')}/${encodeURIComponent(child)}`"
                :aria-current="child === namedDoc ? 'page' : undefined">{{ storyLabel(child) }}</a>
            </nav>
            <StoryHookIndex v-if="isHookReference && !namedDoc" />
            <Text v-else-if="docsLoading" role="status">Loading documentation…</Text>
            <StoryDocs v-else-if="docs" :key="namedDoc ?? subject.name" :name="isHookReference ? docs.vue?.exportName ?? subject.name : namedDoc ?? subject.name" :docs="docs"
              :fixtures="namedDoc ? [] : fixtures" :component-description="componentDescription" :canvas-settings="docsCanvasSettings" />
            <Text v-else-if="!childDocs.length || namedDoc || docsLoadFailed" role="status">
              {{ docsLoadFailed ? 'This documentation could not be loaded.' : 'No documentation is available for this component.' }}
            </Text>
          </template>
          <template v-else-if="!subject.lab || fixtureName">
            <div class="storybook-toolbar" role="group" aria-label="Canvas settings">
              <label class="storybook-control">Theme
                <select v-model="themeName">
                  <option v-for="item in themes" :key="item.name" :value="item.name">{{ item.displayName }}</option>
                </select>
              </label>
              <label class="storybook-control">Mode
                <select v-model="colorMode">
                  <option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option>
                </select>
              </label>
              <label class="storybook-control">Direction
                <select v-model="direction"><option value="ltr">LTR</option><option value="rtl">RTL</option></select>
              </label>
              <label v-if="viewportOptions.length" class="storybook-control">Viewport
                <select v-model="viewportChoice">
                  <option value="">Responsive</option>
                  <option v-for="option in viewportOptions" :key="option.id" :value="option.id">{{ option.label }}</option>
                </select>
              </label>
              <label v-else-if="!fixture?.viewport" class="storybook-control">Width
                <select v-model="canvasWidth">
                  <option value="100%">Responsive</option><option value="375px">375 px</option>
                  <option value="768px">768 px</option><option value="1024px">1024 px</option>
                </select>
              </label>
              <Button :label="fixture?.play && (viewportFrame || (fixture.layout !== 'fullscreen' && !fixture.viewport)) ? 'Replay interaction' : 'Reset story'"
                size="sm" variant="secondary" @click="reset" />
            </div>

            <div v-if="viewportFrame" class="storybook-stage">
              <div class="storybook-fullscreen__viewport">
                <iframe :key="fixtureKey" :src="viewportFrame.src" :title="viewportFrame.title"
                  :width="viewportFrame.width" :height="viewportFrame.height" sandbox="allow-scripts allow-same-origin" />
              </div>
              <p v-if="fullscreenPath" class="storybook-frame-link">
                <a :href="`#${fullscreenPath}`" class="s-text-link">Open full-page canvas</a>
              </p>
            </div>
            <div v-else-if="(fixture?.layout === 'fullscreen' || fixture?.viewport || viewportOptions.length) && fullscreenPath"
              class="storybook-stage storybook-fullscreen-prompt"
              :class="{'storybook-viewport-link': viewportOptions.length && fixture?.layout !== 'fullscreen'}">
              <a :href="`#${fullscreenPath}`" class="s-text-link">Open full-page canvas</a>
            </div>
            <div v-if="!viewportFrame && fixture?.layout !== 'fullscreen' && !fixture?.viewport" class="storybook-stage">
              <CanvasTheme>
                <InternationalizationProvider locale="en" :dir="direction">
                  <div :dir="direction" class="storybook-canvas"
                    :class="{
                      'storybook-canvas--centered': stageLayout === 'centered',
                      'storybook-canvas--full-bleed': pageFrame,
                      'storybook-preview--themed': theme,
                      'storybook-preview--base': !theme,
                    }"
                    :data-astryx-rtl-audit="rtlAudit"
                    :style="{inlineSize: viewportOptions.length ? '100%' : canvasWidth, colorScheme: canvasScheme}" @click="followCanvasFragment">
                    <ComponentPreview v-if="!fixtureName" :key="`${subject.name}-${renderKey}`" :name="subject.name" />
                    <Text v-else-if="loading" role="status">Loading story…</Text>
                    <StoryCanvas v-else-if="fixture && group" :key="fixtureKey" :component="group.component"
                      :fixture="fixture" :overrides="fullscreenOverrides" @action="recordAction" />
                    <Text v-else role="status">{{ loadFailed ? 'This story could not be loaded.' : 'Story not found.' }}</Text>
                  </div>
                </InternationalizationProvider>
              </CanvasTheme>
            </div>

            <details v-if="fixture?.officialSource" class="storybook-upstream">
              <summary>Story metadata</summary>
              <Markdown v-if="storyDescription" :children="storyDescription" />
              <dl v-if="storyMetadata?.tags?.length || storyMetadata?.excludedTags?.length || storyMetadata?.layout || replayAvailability">
                <template v-if="storyMetadata?.tags?.length">
                  <dt>Tags</dt>
                  <dd>{{ storyMetadata.tags.join(', ') }}</dd>
                </template>
                <template v-if="storyMetadata?.excludedTags?.length">
                  <dt>Excluded tags</dt>
                  <dd>{{ storyMetadata.excludedTags.join(', ') }}</dd>
                </template>
                <template v-if="storyMetadata?.layout">
                  <dt>Canvas layout</dt>
                  <dd>{{ storyMetadata.layout }}</dd>
                </template>
                <template v-if="replayAvailability">
                  <dt>Interaction replay</dt>
                  <dd>{{ replayAvailability }}</dd>
                </template>
              </dl>
              <details v-if="officialDefaultArgs">
                <summary>Astryx default args</summary>
                <pre>{{ officialDefaultArgs }}</pre>
              </details>
              <details v-if="storyMetadata?.docsSource">
                <summary>Astryx example source</summary>
                <pre><code>{{ storyMetadata.docsSource }}</code></pre>
              </details>
              <a :href="storySource(fixture.officialSource)" class="s-text-link">Story source at v0.7.17</a>
            </details>

            <div v-if="fixture" class="storybook-inspector">
              <section v-if="!controlsPolicy?.disable" aria-label="Args">
                <Heading :level="3">Args</Heading>
                <div class="storybook-args">
                  <section v-for="group in controlGroups" :key="group.category ?? ''"
                    :aria-label="group.category" class="storybook-arg-group"
                    :class="{'storybook-arg-group--plain': !group.category}">
                    <Heading v-if="group.category" :level="4">{{ group.category }}</Heading>
                    <div v-for="{key, value, kind, options, control, description, optionalRange} in group.items" :key="key" class="storybook-arg">
                      <fieldset v-if="kind === 'radio'" class="storybook-control storybook-control--radios"
                        :class="{'storybook-control--inline': control?.type === 'inline-radio'}"
                        :aria-describedby="description ? `storybook-arg-description-${key}` : undefined">
                        <legend>{{ key }}</legend>
                        <label v-for="option in options" :key="argOptionKey(option)">
                          <input type="radio" :name="`storybook-arg-${key}`" :value="argOptionKey(option)"
                            :checked="value === option" @change="editChoice(key, options, $event)" />
                          {{ String(option) }}
                        </label>
                      </fieldset>
                      <label v-else class="storybook-control">
                        {{ key }}
                        <select v-if="kind === 'select'" :value="argOptionKey(value)" @change="editChoice(key, options, $event)"
                          :aria-describedby="description ? `storybook-arg-description-${key}` : undefined">
                          <option v-for="option in options" :key="argOptionKey(option)" :value="argOptionKey(option)">{{ String(option) }}</option>
                        </select>
                        <input v-else-if="kind === 'range'" type="range" :value="value ?? control?.min ?? 0" :min="control?.min"
                          :aria-valuetext="value === undefined ? 'Unset' : undefined"
                          :aria-describedby="description ? `storybook-arg-description-${key}` : undefined"
                          :max="control?.max" :step="control?.step" @input="edit(key, $event, 'number')" />
                        <input v-else-if="kind === 'checkbox'" type="checkbox" :checked="value === true" @change="edit(key, $event, 'boolean')"
                          :aria-describedby="description ? `storybook-arg-description-${key}` : undefined" />
                        <input v-else :type="controlInputType(key, value, control)" :value="value ?? ''"
                          :aria-describedby="description ? `storybook-arg-description-${key}` : undefined"
                          @change="edit(key, $event, controlInputType(key, value, control))" />
                      </label>
                      <Button v-if="optionalRange" size="sm" variant="ghost"
                        :label="value === undefined ? `Set ${key}` : `Clear ${key}`"
                        @click="overrides[key] = value === undefined ? control?.min ?? 0 : undefined" />
                      <small v-if="description" :id="`storybook-arg-description-${key}`">{{ description }}</small>
                    </div>
                  </section>
                  <label v-if="hasJsonStatusControl" class="storybook-control">
                    status
                    <textarea :value="serial(changedArgs.status) || 'null'" :aria-invalid="!!argsError || undefined"
                      rows="2" @change="editStatus" />
                  </label>
                  <label v-for="key in objectControls" :key="key" class="storybook-control">
                    {{ key }}
                    <textarea :value="JSON.stringify(changedArgs[key], null, 2)" rows="4" @change="editObject(key, $event)" />
                    <small v-if="storyMetadata?.argTypes?.[key]?.description">{{ storyMetadata?.argTypes?.[key]?.description }}</small>
                  </label>
                  <p v-if="argsError" role="alert">{{ argsError }}</p>
                </div>
                <details><summary>Current args</summary><pre>{{ argsPreview }}</pre></details>
              </section>
              <section aria-label="Actions">
                <Heading :level="3">Actions</Heading>
                <p v-if="!actions.length">Interact with the preview to see its events.</p>
                <ol v-else aria-live="polite" aria-relevant="additions">
                  <li v-for="action in actions" :key="action.id">
                    {{ action.label }}<template v-if="action.value"> · <code>{{ action.value }}</code></template>
                  </li>
                </ol>
              </section>
            </div>
          </template>

          <details v-for="file in official" :key="file.path" class="storybook-upstream">
            <summary>{{ file.title ?? file.name }} · official stories ({{ file.stories.length }})</summary>
            <a :href="storySource(file.path)" class="s-text-link">Source at v0.7.17</a>
            <ul>
              <li v-for="story in file.stories" :key="story.name">
                <a v-if="story.local" :href="`#${storyPath(subject.name, fixtureRouteName(story.local))}`"
                  class="s-text-link">{{ fixtureLabel(story.local) }}</a>
                <template v-else>{{ storyLabel(story.name) }}</template>
              </li>
            </ul>
          </details>
        </template>
        <p v-else>Choose a component to open its Vue stories.</p>

        <details class="storybook-upstream">
          <summary>Search the upstream catalog</summary>
          <label class="storybook-control">Official component or story
            <input v-model="upstreamQuery" type="search" />
          </label>
          <p v-if="upstreamQuery && !upstreamResults.length">No matching stories.</p>
          <ul v-else-if="upstreamResults.length">
            <li v-for="item in upstreamResults" :key="item.path">
              <a :href="storySource(item.path)" class="s-text-link">{{ item.title ?? item.name }}</a>
            </li>
          </ul>
        </details>
      </section>
    </div>
  </div>
</template>

<style scoped>
.storybook-layout {
  display: grid;
  grid-template-columns: minmax(180px, 240px) minmax(0, 1fr);
  align-items: start;
  gap: var(--spacing-6);
  padding-block: var(--spacing-5) var(--spacing-10);
}
.storybook-navigation {
  position: sticky;
  inset-block-start: 64px;
  max-block-size: calc(100dvh - 78px);
  overflow: auto;
}
.storybook-navigation details { padding-block-start: var(--spacing-1); }
.storybook-navigation ul, .storybook-stories {
  margin: 0;
  padding: 0;
  list-style: none;
}
.storybook-navigation li a, .storybook-stories a { display: inline-block; padding: var(--spacing-1); }
.storybook-navigation [aria-current], .storybook-stories [aria-current] {
  background: var(--color-background-muted);
  border-radius: var(--radius-element);
  font-weight: 600;
}
.storybook-main, .storybook-navigation { min-inline-size: 0; }
.storybook-main { display: grid; gap: var(--spacing-3); }
.storybook-header, .storybook-toolbar, .storybook-stories, .storybook-args {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
}
.storybook-header { justify-content: space-between; }
.storybook-toolbar { align-items: end; }
.storybook-control {
  display: grid;
  gap: var(--spacing-0-5, 4px);
  font-size: var(--text-label-size);
}
.storybook-arg-group {
  display: grid;
  align-content: start;
  gap: var(--spacing-2);
}
.storybook-arg-group--plain { display: contents; }
.storybook-control input:not([type='checkbox'], [type='radio'], [type='range']), .storybook-control select, .storybook-control textarea {
  min-inline-size: 0;
  max-inline-size: 100%;
  min-block-size: var(--size-element-sm);
  padding-inline: var(--spacing-1);
  color: var(--color-text-primary);
  background: var(--color-background-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-element);
}
.storybook-control input[type='checkbox'] { justify-self: start; }
.storybook-control--radios { margin: 0; padding: 0; border: 0; }
.storybook-control--radios label { display: flex; align-items: center; gap: var(--spacing-1); }
.storybook-control--inline { display: flex; flex-wrap: wrap; align-items: center; }
.storybook-stage {
  overflow: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-container);
  background: var(--color-background-muted);
}
.storybook-canvas {
  box-sizing: border-box;
  min-block-size: 220px;
  padding: 16px;
  color: var(--color-text-primary);
}
.storybook-canvas--full-bleed { padding: 0; }
.storybook-canvas--centered { display: grid; place-items: center; }
.storybook-fullscreen {
  min-block-size: 100dvh;
  color: var(--color-text-primary);
  font-family: var(--font-family-body);
}
.storybook-preview--themed { background: var(--color-background-surface); }
.storybook-preview--base { background: Canvas; }
.storybook-padded { box-sizing: border-box; padding: 16px; }
.storybook-docs-canvas { box-sizing: border-box; padding: var(--spacing-5); }
.storybook-fullscreen-prompt, .storybook-fullscreen__status { padding: var(--spacing-5); }
.storybook-fullscreen__viewport { overflow: auto; }
.storybook-fullscreen__viewport iframe { display: block; margin-inline: auto; max-inline-size: none; border: 0; }
.storybook-fullscreen__actions {
  position: absolute;
  inset-block-start: var(--spacing-1);
  inset-inline-start: var(--spacing-1);
  z-index: 1;
  display: flex;
  gap: var(--spacing-2);
  padding: var(--spacing-1);
  background: var(--color-background-surface);
  color: var(--color-text-primary);
}
.storybook-fullscreen__actions:not(.storybook-fullscreen__actions--viewport):not(:focus-within) { clip-path: inset(50%); }
.storybook-fullscreen__actions--viewport {
  position: relative;
  inset: auto;
  flex-wrap: wrap;
  align-items: end;
  padding: var(--spacing-2);
}
.storybook-frame-link { padding: var(--spacing-2); margin: 0; }
.storybook-viewport-link { padding: var(--spacing-2); }
.storybook-inspector {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
  gap: var(--spacing-4);
}
.storybook-inspector pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.storybook-inspector section { min-inline-size: 0; }
.storybook-arg { display: grid; align-content: start; min-inline-size: 0; }
.storybook-arg small { max-inline-size: 28ch; color: var(--color-text-secondary); }
.storybook-upstream { border-block-start: 1px solid var(--color-border); padding-block: var(--spacing-2); }
.storybook-upstream pre { overflow: auto; }
@media (max-width: 760px) {
  .storybook-layout { grid-template-columns: minmax(0, 1fr); }
  .storybook-navigation { position: static; max-block-size: 36dvh; }
}
</style>
