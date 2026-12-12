// Copyright (c) Meta Platforms, Inc. and affiliates.

import {existsSync, readFileSync, realpathSync, statSync} from 'node:fs';
import {dirname, isAbsolute, relative, resolve, sep} from 'node:path';

// The installed @astryxdesign/core@0.7.17 source directories enumerated by
// @astryxdesign/cli@0.7.17 foundation/fs/paths.mjs:listComponents.
const pinnedCoreFamilies = `
AlertDialog AppShell AspectRatio Avatar AvatarGroup Badge Banner Blockquote
BottomSheet Breadcrumbs Button ButtonGroup Calendar Card Carousel Center Chat
CheckboxInput CheckboxList Citation ClickableCard Code CodeBlock Collapsible
CommandPalette ComplexSelector ContextMenu DateInput DateRangeInput
DateTimeInput Dialog Divider Drawer DropdownMenu EmptyState Field FieldStatus
FileInput FormLayout Grid HStack Heading HoverCard Icon IconButton Indicator
InfoTip InputGroup InteractiveRoleContext Item Kbd Layer Layout Lightbox Link
List Markdown MetadataList MobileNav MoreMenu MultiSelector NavIcon NavItem
NavMenu NumberInput Outline OverflowList Overlay Pagination Popover
PowerSearch ProgressBar RadioList Resizable ScrollableArea Section
SegmentedControl SelectableCard Selector SideNav SizeContext Skeleton Slider
SnapPaging Spinner Stack StatusDot Stepper Swipe Switch TabList Table Text
TextArea TextInput Thumbnail TimeInput Timer Timestamp Toast ToggleButton
Token Tokenizer Toolbar Tooltip TopNav TreeList Typeahead VStack
VisuallyHidden
`.trim().split(/\s+/);

const coreSubpaths = {NavItem: 'NavItem/navItemStyles.stylex'};
// Astryx Core 0.7.23 promoted these families from Lab. Keep the Lab names
// available, but copy the implementation rather than the compatibility barrel.
const promoted = ['CommentPin', 'SelectableCardGroup', 'TransferList'];

// Components and documented family members under the integration manifests in
// Astryx 0b48882df9c0bf8e49c8f7306737b6972c8dcd15.
// These Vue packages expose the documented components from their root entry.
const labFamilies = `
ChatEmojiPicker ChatReactionBar ChatReasoning ChatTypingIndicator
ChatUnreadDivider ChatVirtualizer CircleCheckIndicator CircularProgress
CodeEditor CommentPin DialogHeroHeader DiffViewer EmojiPicker LineClamp
ListInput LogStream MediaPlayer NavigationStack PageControl Schedule
SelectableCardGroup Stat TabBar TabBarMoreList Tour TransferList
`.trim().split(/\s+/);

const labSharedFamilies = {
  Chart: [
    'ChartArea', 'ChartBar', 'ChartCandlestick', 'ChartDot', 'ChartDotGL',
    'ChartDotGLInteractive', 'ChartHeatmapGL', 'ChartLine', 'ChartStreamGL',
  ],
  Comments: ['CommentComposer', 'CommentThread', 'Comments'],
  Radial: ['RadialChart'],
  Sankey: ['SankeyChart'],
  SVGIcon: ['SVGIcon', 'WeightedSVGIcon'],
  ThreeD: ['ThreeDBar', 'ThreeDChart', 'ThreeDScatter', 'ThreeDScatterGL', 'ThreeDSurface'],
};

// The component parts share the family's Vue context and local exports.
const labFamilyMembers = {
  MediaPlayer: [
    'VideoPlayer', 'AudioPlayer', 'MediaPlayerElement', 'MediaPlayButton', 'MediaSeekButton',
    'MediaVolume', 'MediaTimeSlider', 'MediaTime', 'MediaCaptionsButton',
    'MediaFullscreenButton', 'MediaPlaybackRate',
  ],
  NavigationStack: ['NavigationScreen'],
  TabBar: ['TabBarItem'],
  Tour: ['TourStep'],
};

const pinnedIntegrations = {
  lab: [
    ...labFamilies.map(name => [name, `./src/${name}/index.ts`]),
    ...Object.entries(labSharedFamilies).flatMap(([folder, names]) =>
      names.map(name => [name, `./src/${folder}/${name}.vue`]),
    ),
    ...Object.entries(labFamilyMembers).flatMap(([folder, names]) =>
      names.map(name => [name, `./src/${folder}/index.ts`]),
    ),
  ],
  charts: ['Chart', 'ChartAxis', 'ChartGrid', 'ChartLegend', 'ChartSwatch', 'ChartTooltip']
    .map(name => [name, `./src/${name}.vue`]),
  richtext: [
    ['RichTextEditor', './src/RichTextEditor.vue'],
    ['RichTextEditorAutoLinkPlugin', './src/RichTextEditorAutoLinkPlugin.vue'],
    ['RichTextEditorToolbar', './src/RichTextEditorToolbar.vue'],
    ['RichTextView', './src/RichTextView.vue'],
  ],
  vega: [['VegaChart', './src/VegaChart.vue']],
};

function isWithin(directory, file) {
  const path = relative(directory, file);
  return (
    path !== '' && path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path)
  );
}

function sourceFile(packageRoot, realPackageRoot, target) {
  if (
    typeof target !== 'string' ||
    !target.startsWith('./') ||
    !/\.(ts|vue)$/.test(target) ||
    target.endsWith('.d.ts')
  ) {
    return null;
  }

  const path = resolve(packageRoot, target);
  if (!isWithin(packageRoot, path)) return null;
  try {
    const source = realpathSync(path);
    return isWithin(realPackageRoot, source) && statSync(source).isFile() ? path : null;
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  }
}

function packageSources(root, directory) {
  const manifestPath = resolve(root, 'packages', directory, 'package.json');
  const packageRoot = dirname(manifestPath);
  const realPackageRoot = realpathSync(packageRoot);
  if (
    !isWithin(realpathSync(resolve(root)), realPackageRoot) ||
    !isWithin(realPackageRoot, realpathSync(manifestPath))
  ) {
    throw new Error(`Vue package is outside workspace: ${manifestPath}`);
  }
  const {name: packageName, exports: exportsMap} = JSON.parse(
    readFileSync(manifestPath, 'utf8'),
  );
  if (packageName !== `@syntrofic/${directory}` || !exportsMap || typeof exportsMap !== 'object') {
    throw new Error(`Invalid Vue package exports in ${manifestPath}`);
  }
  return {packageName, exportsMap, packageRoot, realPackageRoot};
}

function sourceExport(entry) {
  // Production exports may point to dist/*.js. Swizzling always needs the
  // original Vue/TypeScript entry, including when the package was just built.
  const candidates = typeof entry === 'string' ? [entry] :
    [entry?.source, entry?.development, entry?.import, entry?.default, entry?.types];
  return candidates.find(path => typeof path === 'string' &&
    path.startsWith('./src/') && /\.(ts|vue)$/u.test(path) && !path.endsWith('.d.ts'));
}

/**
 * Resolve the Vue package source entries for the pinned Core and integration
 * components. Core's explicit exports override its component wildcard.
 * @param {string} root Workspace directory containing packages/core.
 * @returns {{packageName: string, component: string, exportPath: string, source: string, sourcePackageName?: string}[]}
 */
export function listVueSwizzleTargets(root) {
  const {packageName, exportsMap, packageRoot, realPackageRoot} = packageSources(root, 'core');
  const targets = [];
  for (const component of [...pinnedCoreFamilies, ...promoted]) {
    const exportName = coreSubpaths[component] ?? component;
    const subpath = `./${exportName}`;
    const direct = Object.hasOwn(exportsMap, subpath);
    const entry = direct ? exportsMap[subpath] : exportsMap['./*'];
    const target = sourceExport(entry);
    const source = sourceFile(
      packageRoot,
      realPackageRoot,
      direct || typeof target !== 'string' ? target : target.replaceAll('*', exportName),
    );
    if (!source) throw new Error(`Missing Swizzle source for ${packageName}/${exportName}.`);
    targets.push({packageName, component, exportPath: `${packageName}/${exportName}`, source});
  }
  for (const [directory, entries] of Object.entries(pinnedIntegrations)) {
    const manifestPath = resolve(root, 'packages', directory, 'package.json');
    if (!existsSync(manifestPath)) continue;
    const owner = packageSources(root, directory);
    const resolveSource = path => sourceFile(owner.packageRoot, owner.realPackageRoot, path);
    if (!resolveSource(sourceExport(owner.exportsMap['.']))) {
      throw new Error(`Missing Swizzle source entry for ${owner.packageName}.`);
    }

    for (const [component, path] of entries.slice().sort(([a], [b]) => a.localeCompare(b))) {
      if (directory === 'lab' && promoted.includes(component)) {
        const core = targets.find(item => item.packageName === packageName && item.component === component);
        targets.push({...core, packageName: owner.packageName, exportPath: owner.packageName, sourcePackageName: packageName});
        continue;
      }
      const source = resolveSource(path);
      if (!source) throw new Error(`Missing Swizzle source for ${owner.packageName}/${component}.`);
      targets.push({packageName: owner.packageName, component, exportPath: owner.packageName, source});
    }
  }
  return targets;
}
