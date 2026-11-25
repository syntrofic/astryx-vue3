import type {Component} from 'vue';

type ControlValue = string | number | boolean;

interface VueStoryProp {
  type: string | undefined;
  source: 'typescript' | 'runtime';
  required: boolean | undefined;
  defaultLabel: string | undefined;
  controlDefault: ControlValue | undefined;
  options?: readonly (string | number)[];
}

type StoryPackage = 'core' | 'lab' | 'charts' | 'richtext' | 'vega';
const storyPackages: readonly StoryPackage[] = ['core', 'lab', 'charts', 'richtext', 'vega'];

interface StoryApiExport {
  package: StoryPackage;
  exportName: string;
}

export interface StoryHookGroup {
  package: StoryPackage;
  hooks: readonly string[];
}
interface StoryApiMember {
  name: string;
  type: string;
  description?: string;
}

interface ComponentApi {
  typeParameters?: string;
  importPaths?: readonly string[];
  props: readonly (StoryApiMember & {required: boolean; default?: string; options?: readonly (string | number)[]})[];
  events: readonly StoryApiMember[];
  slots: readonly StoryApiMember[];
  exposed: readonly StoryApiMember[];
}

interface CallSignature {
  type: string;
  description?: string;
}

interface HookReference {
  usage?: StoryDoc['usage'];
  params: readonly (StoryApiMember & {required?: boolean; default?: string})[];
  returns: readonly StoryApiMember[];
}

interface FunctionApi {
  callSignatures: readonly CallSignature[];
  reference?: HookReference;
}

interface StoryApiSubject {
  name: string;
  group: string;
  lab?: true;
}

export interface StoryPropDoc {
  name: string;
  type: string;
  required: boolean;
  default: string | null;
  description: string;
  slotElements?: {__element: string; props?: Record<string, unknown>}[];
  stability?: string;
  vue?: VueStoryProp;
}

export interface StoryDoc {
  usage?: {
    description?: string;
    bestPractices?: {guidance: boolean; description: string}[];
    anatomy?: {name: string; required: boolean; description: string}[];
    accessibility?: {
      name: string;
      category?: string;
      criterion?: string;
      requirement?: string;
      states?: string[];
      description: string;
    }[];
  };
  props: StoryPropDoc[];
  theming?: {
    targets?: {className: string; visualProps?: string[]; states?: string[]}[];
    vars?: {name: string; description: string; default: string; private?: boolean}[];
    derived?: {property: string; vars?: string[]; expand?: string; corners?: boolean; replaces?: boolean}[];
    componentIcons?: {
      slot: string;
      description: string;
      fallback: string;
      state: {name: string; type: string; description: string}[];
      whenNull: string;
    }[];
  };
  examples: {label: string; code: string}[];
  hookReference?: HookReference;
  vue?: {
    package: StoryPackage;
    exportName: string;
    importPaths?: readonly string[];
    typeParameters?: string;
    callSignatures?: readonly CallSignature[];
    events: readonly StoryApiMember[];
    slots: readonly StoryApiMember[];
    exposed: readonly StoryApiMember[];
  };
}

const modules = import.meta.glob<StoryDoc>('../../../../../../docs/specs/components/*.json', {import: 'default'});
const byName = new Map(Object.entries(modules).map(([path, load]) => [path.slice(path.lastIndexOf('/') + 1, -5), load]));

async function loadReferenceDocs(subject: StoryApiSubject): Promise<StoryDoc | undefined> {
  if (subject.group === 'Vega' || subject.group === 'RichText') {
    const {default: snapshot} = await import('./officialWebDocs.generated.json');
    const documents: Readonly<Partial<Record<string, StoryDoc>>> = snapshot.entries;
    return documents[subject.name];
  }
  if (!subject.lab) return byName.get(subject.name)?.();
  const snapshot = await import('./officialLabDocs.generated.json');
  const documents: Readonly<Partial<Record<string, StoryDoc>>> = snapshot.default.entries;
  return documents[subject.name];
}

const chartComponents: Readonly<Partial<Record<string, string>>> = {
  ChartsChart: 'Chart',
  ChartsChartAxis: 'ChartAxis',
  ChartsChartGrid: 'ChartGrid',
  ChartsLegend: 'ChartLegend',
  ChartsSwatch: 'ChartSwatch',
  ChartsTooltip: 'ChartTooltip',
};

const labDocChildren: Readonly<Partial<Record<string, readonly string[]>>> = {
  Chart: ['ChartArea', 'ChartBar', 'ChartBrush', 'ChartCandlestick', 'ChartDot', 'ChartDotGL', 'ChartDotGLInteractive',
    'ChartHeatmapGL', 'ChartLine', 'ChartReferenceLine', 'ChartSelect', 'ChartStreamGL', 'ChartZoom', 'useChartRange'],
  ChatAdditions: ['ChatEmojiPicker', 'ChatReactionBar', 'ChatTypingIndicator', 'ChatUnreadDivider'],
  Comments: ['CommentComposer', 'CommentThread'],
  MediaPlayer: ['MediaPlayButton', 'MediaSeekButton', 'MediaCaptionsButton', 'MediaFullscreenButton', 'MediaTime'],
  SVGIcon: ['WeightedSVGIcon'],
  TabBar: ['TabBarItem'],
  ThreeDChart: ['ThreeDBar', 'ThreeDScatter', 'ThreeDScatterGL', 'ThreeDSurface'],
};
const coreDocChildren: Readonly<Partial<Record<string, readonly string[]>>> = {
  AlertDialog: ['useImperativeAlertDialog'],
  AppShell: ['useAppShellMobile'],
  Calendar: ['useCalendarConstraints', 'useCalendarDays', 'useCalendarNavigation'],
  ControlSizeComparison: ['SizeProvider'],
  Dialog: ['useImperativeDialog'],
  HoverCard: ['useHoverCard'],
  Icon: ['ComponentIcon', 'IconDefaultSizeProvider'],
  Item: ['SwipeActionsLayer'],
  Layer: ['LayerDepthProvider'],
  Layout: ['LayoutAreaProvider'],
  List: ['ListEdgeScope', 'ListMarkerScope'],
  Markdown: ['MarkdownPluginBoundary', 'MarkdownPluginNodeRenderer'],
  MultiSelector: ['useMultiCombobox'],
  Overlay: ['useOverlay'],
  Popover: ['usePopover'],
  PowerSearch: ['usePowerSearchConfig'],
  Resizable: ['ResizeHandle', 'useResizable'],
  Selector: ['useCombobox'],
  Text: ['useTruncation'],
  Toast: ['useToast'],
  Tooltip: ['useTooltip'],
  TreeList: ['useTreeFocus'],
};
const richTextDocChildren = ['RichTextEditorToolbar', 'RichTextEditorAutoLinkPlugin', 'RichTextView'] as const;

export function storyDocChildren(subject: StoryApiSubject): readonly string[] {
  if (subject.lab) return labDocChildren[subject.name] ?? [];
  if (subject.name === 'RichTextEditor') return richTextDocChildren;
  return coreDocChildren[subject.name] ?? [];
}

function publicApi(subject: StoryApiSubject): StoryApiExport {
  if (subject.lab) return {package: 'lab', exportName: subject.name};
  if (subject.group === 'Charts') return {package: 'charts', exportName: chartComponents[subject.name] ?? subject.name};
  if (subject.name === 'VegaChart') return {package: 'vega', exportName: subject.name};
  if (subject.group === 'RichText') return {package: 'richtext', exportName: subject.name};
  if (subject.name === 'AnimatedLayout') return {package: 'core', exportName: 'useAnimatedLayout'};
  if (/^Use[A-Z]/.test(subject.name)) {
    return {package: 'core', exportName: `use${subject.name.slice(3)}`};
  }
  return {package: 'core', exportName: subject.name};
}

export async function loadStoryHookGroups(): Promise<readonly StoryHookGroup[]> {
  const {default: snapshot} = await import('./vueStoryFunctionApi.generated.json');
  return storyPackages.flatMap(packageName => {
    const hooks = Object.keys(snapshot[packageName]);
    return hooks.length ? [{package: packageName, hooks}] : [];
  });
}

async function loadStoryFunction(source: StoryApiExport): Promise<StoryDoc | undefined> {
  const {default: snapshot} = await import('./vueStoryFunctionApi.generated.json');
  const functions: Readonly<Partial<Record<string, FunctionApi>>> = snapshot[source.package];
  if (!Object.hasOwn(functions, source.exportName)) return undefined;
  const api = functions[source.exportName];
  if (!api) return undefined;
  return {props: [], examples: [], usage: api.reference?.usage, hookReference: api.reference,
    vue: {...source, callSignatures: api.callSignatures, events: [], slots: [], exposed: []}};
}

export async function loadStoryDocs(subject: StoryApiSubject, child?: string): Promise<StoryDoc | undefined> {
  if (subject.name === 'HookReference') {
    const [requestedPackage, exportName, ...extra] = child?.split('/') ?? [];
    const packageName = storyPackages.find(name => name === requestedPackage);
    return packageName && exportName && !extra.length ? loadStoryFunction({package: packageName, exportName}) : undefined;
  }
  if (child && !storyDocChildren(subject).includes(child)) return undefined;
  const entry = child ? {...subject, name: child} : subject;
  const source = publicApi(entry);
  if (/^use[A-Z]/.test(source.exportName)) return loadStoryFunction(source);
  const [reference, {default: snapshot}] = await Promise.all([
    loadReferenceDocs(entry),
    import('./vueStoryApi.generated.json'),
  ]);
  const exports: Readonly<Partial<Record<string, ComponentApi>>> = snapshot[source.package];
  const api = exports[source.exportName];
  if (!api) return reference;
  const local = new Map(api.props.map(prop => [prop.name, prop]));
  const props = (reference?.props ?? []).map(prop => {
    const declaration = local.get(prop.name);
    local.delete(prop.name);
    return declaration ? {
      ...prop, description: prop.description || declaration.description || '', vue: declaredProp(declaration),
    } : prop;
  });
  for (const prop of local.values()) {
    props.push({name: prop.name, type: '', required: false, default: null,
      description: prop.description ?? '', vue: declaredProp(prop)});
  }
  return {examples: [], ...reference, props, vue: {
    ...source, typeParameters: api.typeParameters, importPaths: api.importPaths,
    events: api.events, slots: api.slots, exposed: api.exposed,
  }};
}

function declaredProp(prop: ComponentApi['props'][number]): VueStoryProp {
  let controlDefault: ControlValue | undefined;
  if (prop.default !== undefined) {
    const simpleString = /^'([^'\\]*)'$/.exec(prop.default)?.[1];
    if (simpleString !== undefined) controlDefault = simpleString;
    else {
      try {
        const value: unknown = JSON.parse(prop.default);
        if (typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number' && Number.isFinite(value)) {
          controlDefault = value;
        }
      } catch {
        // Expressions remain visible in documentation without evaluating them.
      }
    }
  }
  return {type: prop.type, source: 'typescript', required: prop.required,
    defaultLabel: prop.default, controlDefault, options: prop.options};
}

const runtimeTypes = new Map<unknown, string>([
  [String, 'string'], [Number, 'number'], [Boolean, 'boolean'],
  [Object, 'object'], [Array, 'Array'], [Function, 'Function'],
  [Date, 'Date'], [Symbol, 'symbol'], [BigInt, 'bigint'],
]);

function readVueProp(declaration: unknown): VueStoryProp {
  const options = declaration && typeof declaration === 'object' && !Array.isArray(declaration)
    ? declaration as {type?: unknown; required?: boolean; default?: unknown; skipFactory?: boolean} : undefined;
  const constructors = options ? options.type : declaration;
  const types = Array.isArray(constructors) ? constructors : [constructors];
  const labels = types.map(type => runtimeTypes.get(type) ?? (type === null ? 'null' : undefined));
  const type = constructors != null && labels.every(Boolean) ? [...new Set(labels)].join(' | ') : undefined;
  const explicit = options != null && Object.prototype.hasOwnProperty.call(options, 'default');
  const value = explicit ? options.default : types.includes(Boolean) ? false : undefined;
  const controlDefault = typeof value === 'string' || typeof value === 'boolean' ||
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  let defaultLabel: string | undefined;
  if (controlDefault !== undefined) defaultLabel = JSON.stringify(controlDefault);
  else if (value === null) defaultLabel = 'null';
  else if (typeof value === 'function') defaultLabel = constructors === Function || options?.skipFactory
    ? 'Function' : 'Factory';
  else if (value !== undefined) defaultLabel = 'Configured value';
  else if (explicit) defaultLabel = 'undefined';
  return {type, source: 'runtime', required: options?.required, defaultLabel, controlDefault};
}

export function mergeStoryDocs(snapshot: StoryDoc | undefined, component: Component | undefined): StoryDoc | undefined {
  if (snapshot?.vue?.callSignatures?.length) return snapshot;
  const declarations = component && 'props' in component ? component.props : undefined;
  if (!declarations || typeof declarations !== 'object') return snapshot;
  const entries = Array.isArray(declarations)
    ? declarations.map((name): [string, unknown] => [name, undefined])
    : Object.entries(declarations);
  const runtime = new Map(entries.map(([name, declaration]) => [name, readVueProp(declaration)]));
  if (!runtime.size) return snapshot;
  const props = (snapshot?.props ?? []).map(prop => {
    const vue = runtime.get(prop.name);
    runtime.delete(prop.name);
    if (!vue) return prop;
    if (!prop.vue) return {...prop, vue};
    return {...prop, vue: {...prop.vue,
      defaultLabel: prop.vue.defaultLabel ?? vue.defaultLabel,
      controlDefault: vue.controlDefault ?? prop.vue.controlDefault,
    }};
  });
  for (const [name, vue] of runtime) {
    props.push({name, type: '', description: '', required: false, default: null, vue});
  }
  return {examples: [], ...snapshot, props};
}

export function storyArgOptions(prop: StoryPropDoc | undefined): readonly (string | number)[] | undefined {
  if (!prop) return undefined;
  if (prop.vue?.source === 'typescript') return prop.vue.options;
  const parts = prop.type.split('|');
  if (parts.length < 2) return undefined;
  const values = parts.map(part => /^(['"])([^'"]+)\1$/.exec(part.trim())?.[2])
    .filter(value => value !== undefined);
  return values.length === parts.length ? values : undefined;
}
