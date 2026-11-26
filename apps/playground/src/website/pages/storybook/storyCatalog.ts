import type {Component} from 'vue';
import {COMPONENTS, type ComponentEntry} from '../../data/components';
import upstream from './officialStories.generated.json';
import {storyGroupId, storyId} from './storyIdentity.mjs';

export type StoryArgOption = string | number;
export type StoryControlOption = StoryArgOption | boolean | null;
type StoryDefaultArg = StoryControlOption | readonly StoryDefaultArg[] | {readonly [key: string]: StoryDefaultArg};

export interface StoryArgType {
  readonly control?: false | {
    readonly type: 'range' | 'color' | 'select' | 'inline-radio' | 'radio' | 'boolean' | 'text' | 'number' | 'object';
    readonly min?: number;
    readonly max?: number;
    readonly step?: number;
  };
  readonly options?: readonly StoryControlOption[];
  readonly tableDisabled?: true;
  readonly category?: string;
  readonly hasMapping?: true;
  readonly description?: string;
  readonly condition?: ({readonly arg: string; readonly global?: never} | {readonly global: string; readonly arg?: never}) & {
    readonly exists?: boolean;
    readonly eq?: StoryControlOption;
    readonly neq?: StoryControlOption;
    readonly truthy?: boolean;
  };
}

export interface StoryViewport {
  readonly width: number;
  readonly height: number;
}

export interface StoryViewportOption extends StoryViewport {
  readonly id: string;
  readonly label: string;
}

export interface StoryMetadata {
  readonly tags?: readonly string[];
  readonly excludedTags?: readonly string[];
  readonly description?: string;
  readonly displayName?: string;
  readonly componentDescription?: string;
  readonly layout?: 'fullscreen' | 'centered' | 'padded';
  readonly pageFrame?: boolean;
  readonly direction?: 'ltr' | 'rtl';
  readonly rtlAudit?: Readonly<Record<string, unknown>>;
  readonly viewport?: {readonly name: 'mobile1' | 'mobile2'; readonly rotated?: boolean};
  readonly viewportOptions?: readonly StoryViewportOption[];
  readonly hasPlay?: boolean;
  readonly docsDisabled?: true;
  readonly docsFrame?: number;
  readonly docsSource?: string;
  readonly argTypes?: Readonly<Partial<Record<string, StoryArgType>>>;
  readonly defaultArgs?: Readonly<Record<string, StoryDefaultArg>>;
  readonly controls?: {
    readonly disable?: boolean;
    readonly include?: readonly string[];
    readonly exclude?: readonly string[];
  };
}

type StoredStoryMetadata = Omit<StoryMetadata, 'argTypes'> & {
  readonly argTypes?: Readonly<Partial<Record<string, Omit<StoryArgType, 'description'> & {readonly descriptionIndex?: number}>>>;
};

function storyMetadataFromSnapshot(entry: StoredStoryMetadata | undefined, descriptions: readonly string[]): StoryMetadata | undefined {
  if (!entry?.argTypes) return entry;
  const argTypes = Object.fromEntries(Object.entries(entry.argTypes).flatMap<readonly [string, StoryArgType]>(([key, argType]) => {
    if (!argType) return [];
    const {descriptionIndex, ...fields} = argType;
    return [[key, {...fields, description: descriptionIndex === undefined ? undefined : descriptions[descriptionIndex]}]];
  }));
  return {...entry, argTypes};
}

export interface Fixture {
  name: string;
  metadata?: StoryMetadata;
  routeName?: string;
  title?: string;
  layout?: 'fullscreen' | 'centered' | 'padded';
  pageFrame?: boolean;
  rtlAudit?: Readonly<Record<string, unknown>>;
  defaultTheme?: 'none';
  defaultDirection?: 'ltr' | 'rtl';
  viewport?: StoryViewport;
  viewportOptions?: readonly StoryViewportOption[];
  play?: (canvas: HTMLElement, signal: AbortSignal) => void | Promise<void>;
  argOptions?: Readonly<Record<string, readonly StoryArgOption[]>>;
  argMappings?: Readonly<Record<string, (value: unknown) => unknown>>;
  fullscreenArgs?: readonly string[];
  props?: Record<string, unknown>;
  slots?: Record<string, FixtureNode>;
  controlled?: Readonly<Record<string, string>>;
  view?: Component;
  officialSource?: string;
  localSource?: string;
}

export type FixtureNode = string | number | boolean | null | undefined | readonly FixtureNode[] | {
  tag?: string;
  attrs?: Record<string, unknown>;
  children?: FixtureNode;
  slots?: {default?: FixtureNode};
};

const fixtureModules = import.meta.glob<{fixtures?: readonly Fixture[]}>(
  '../../../../../../packages/core/src/components/*/*.fixtures.ts',
);
const vueModules = import.meta.glob<Component>(
  '../../../../../../packages/core/src/components/*/*.vue', {import: 'default'},
);
const compositionModules = import.meta.glob<readonly Fixture[]>(
  './*Stories.ts', {import: 'default'},
);
const compositions: Readonly<Partial<Record<string, readonly [string, string][]>>> = {
  AnimatedLayout: [['AnimatedLayout', './animatedLayoutStories.ts']],
  AppShell: [['AppShell', './appShellStories.ts']],
  AspectRatio: [['AspectRatio', './aspectRatioStories.ts']],
  Button: [['Button', './buttonStories.ts'], ['ButtonA11y', './buttonAccessibilityStories.ts']],
  ButtonGroup: [['ButtonGroup', './buttonGroupStories.ts'], ['ButtonGroupCornersA11y', './buttonGroupCornersAccessibilityStories.ts']],
  Avatar: [['Avatar', './avatarStories.ts']],
  AvatarGroup: [['AvatarGroup', './avatarGroupStories.ts']],
  AvatarGroupOverflow: [['AvatarGroupOverflow', './avatarGroupOverflowStories.ts']],
  AvatarStatusDot: [['AvatarStatusDot', './avatarStatusDotStories.ts']],
  Badge: [['Badge', './badgeStories.ts']],
  Banner: [['Banner', './bannerStories.ts'], ['AlertA11y', './alertAccessibilityStories.ts']],
  BaseTypeahead: [['BaseTypeahead', './baseTypeaheadStories.ts']],
  BoxHold: [['BoxHoldA11y', './boxHoldAccessibilityStories.ts']],
  Blockquote: [['Blockquote', './blockquoteStories.ts']],
  Card: [['Card', './cardStories.ts']],
  Carousel: [['Carousel', './carouselStories.ts'], ['CarouselA11y', './carouselAccessibilityStories.ts']],
  Center: [['Center', './centerStories.ts']],
  Chart: [
    ['Chart', './chartStories.ts'], ['ChartAdvanced', './chartAdvancedStories.ts'],
    ['ChartInteractions', './chartInteractionsStories.ts'], ['ChartCoordinated', './chartCoordinatedStories.ts'],
    ['ChartDotGL', './chartDotGLStories.ts'], ['ChartDotGLInteractive', './chartDotGLInteractiveStories.ts'],
    ['ChartHeatmapGL', './chartHeatmapGLStories.ts'], ['ChartStreamGL', './chartStreamGLStories.ts'],
    ['ChartStreamPerf', './chartStreamPerfStories.ts'],
    ['ChartThemingCanvas', './chartThemingCanvasStories.ts'], ['ChartThemingColorPicker', './chartThemingColorPickerStories.ts'],
    ['ChartThemingVega', './chartThemingVegaStories.ts'], ['ChartThemingRecharts', './chartThemingRechartsStories.ts'],
    ['useChartRange', './useChartRangeStories.ts'],
  ],
  ThreeDChart: [
    ['ThreeDChart', './threeDChartStories.ts'],
    ['ThreeD-Backdrop', './threeDBackdropStories.ts'],
    ['ThreeD-Showcase', './threeDShowcaseStories.ts'],
  ],
  ChatAdditions: [['ChatAdditions', './chatAdditionsStories.ts']],
  Chat: [['Chat', './chatStories.ts'], ['ChatMessage', './chatMessageStories.ts']],
  ChatComposer: [
    ['ChatComposer', './chatComposerStories.ts'], ['ChatComposerCustomInput', './chatComposerCustomInputStories.ts'],
  ],
  ChatComposerDrawer: [['ChatComposerDrawer', './chatComposerDrawerStories.ts']],
  ChatComposerInput: [
    ['ChatComposerInput', './chatComposerInputStories.ts'], ['ChatComposerTokenElement', './chatComposerTokenElementStories.ts'],
  ],
  ChatDictationButton: [['ChatDictation', './chatDictationStories.ts']],
  ChatLayout: [['ChatLayout', './chatLayoutStories.ts'], ['ChatAutoScroll', './chatAutoScrollStories.ts']],
  ChatMessageBubble: [['ChatMessageBubble', './chatMessageBubbleStories.ts']],
  ChatMessageList: [['ChatMessageList', './chatMessageListStories.ts']],
  ChatMessageMetadata: [['ChatMessageMetadata', './chatMessageMetadataStories.ts']],
  ChatReasoning: [['ChatReasoning', './chatReasoningStories.ts']],
  ChatSendButton: [['ChatSendButtonAudit', './chatSendButtonAuditStories.ts']],
  ChatSystemMessage: [
    ['ChatSystemMessage', './chatSystemMessageStories.ts'], ['ChatSystemMessageAudit', './chatSystemMessageAuditStories.ts'],
  ],
  ChatTokenizedText: [['ChatTokenizedText', './chatTokenizedTextStories.ts']],
  ChatToolCalls: [['ChatToolCalls', './chatToolCallsStories.ts']],
  ChatVirtualizer: [['ChatVirtualizer', './chatVirtualizerStories.ts']],
  CircleCheckIndicator: [['CircleCheckIndicator', './circleCheckIndicatorStories.ts']],
  Citation: [['Citation', './citationStories.ts']],
  CircularProgress: [['CircularProgress', './circularProgressStories.ts']],
  ClickableCard: [['ClickableCard', './clickableCardStories.ts']],
  Code: [['Code', './codeStories.ts']],
  CodeBlock: [['CodeBlock', './codeBlockStories.ts'], ['CodeTheme', './codeThemeStories.ts']],
  CodeEditor: [
    ['CodeEditor', './codeEditorStories.ts'], ['CodeEditorTheme', './codeEditorThemeStories.ts'],
    ['CodeEditorPerf', './codeEditorPerfStories.ts'],
  ],
  DialogHeroHeader: [['DialogHeroHeader', './dialogHeroHeaderStories.ts']],
  Collapsible: [['Collapsible', './collapsibleStories.ts'], ['CollapsibleA11y', './collapsibleAccessibilityStories.ts']],
  CollapsibleGroup: [['CollapsibleGroup', './collapsibleGroupStories.ts'], ['CollapsibleGroupA11y', './collapsibleGroupAccessibilityStories.ts']],
  CommentPin: [['CommentPin', './commentPinStories.ts']],
  Comments: [['Comments', './commentsStories.ts']],
  CommandPalette: [['CommandPalette', './commandPaletteStories.ts']],
  CommandPaletteEmpty: [['CommandPaletteEmpty', './commandPaletteEmptyStories.ts']],
  CommandPaletteFooter: [['CommandPaletteFooter', './commandPaletteFooterStories.ts']],
  CommandPaletteGroup: [['CommandPaletteGroup', './commandPaletteGroupStories.ts']],
  CommandPaletteInput: [['CommandPaletteInput', './commandPaletteInputStories.ts']],
  CommandPaletteItem: [['CommandPaletteItem', './commandPaletteItemStories.ts']],
  CommandPaletteList: [['CommandPaletteList', './commandPaletteListStories.ts']],
  ContainerCorners: [['ContainerCorners', './containerCornersStories.ts']],
  ContainerBlockBleed: [['ContainerBlockBleed', './containerBlockBleedStories.ts']],
  ControlSizeComparison: [['ControlSizeComparison', './controlSizeComparisonStories.ts']],
  DiffViewer: [['DiffViewer', './diffViewerStories.ts']],
  Divider: [['Divider', './dividerStories.ts']],
  EmojiPicker: [['EmojiPicker', './emojiPickerStories.ts']],
  EmptyState: [['EmptyState', './emptyStateStories.ts']],
  Field: [['Field', './fieldStories.ts']],
  FieldLabel: [['FieldLabel', './fieldLabelStories.ts']],
  FieldStatus: [['FieldStatus', './fieldStatusStories.ts']],
  Grid: [['Grid', './gridStories.ts'], ['GridMasonry', './gridMasonryStories.ts']],
  GridSpan: [['GridSpan', './gridSpanStories.ts']],
  Heading: [['Heading', './headingStories.ts']],
  HStack: [['HStack', './hStackStories.ts']],
  Icon: [['Icon', './iconStories.ts'], ['IconSizeTheming', './iconSizeThemingStories.ts']],
  Indicator: [['Indicator', './indicatorStories.ts']],
  IconButton: [['IconButton', './iconButtonStories.ts']],
  InfoTip: [['InfoTip', './infoTipStories.ts']],
  Item: [['Item', './itemStories.ts']],
  Kbd: [['Kbd', './kbdStories.ts']],
  Layer: [
    ['Layer', './layerStories.ts'], ['LayerBoundaryProbe', './layerBoundaryProbeStories.ts'],
    ['BackdropPressA11y', './backdropPressAccessibilityStories.ts'], ['LayerFocusReturn', './layerFocusReturnStories.ts'],
    ['LayerSamePress', './layerSamePressStories.ts'], ['PresentedHitTestingLab', './presentedHitTestingLabStories.ts'],
  ],
  LayerDismissal: [['LayerDismissal', './layerDismissalStories.ts']],
  Layout: [['Layout', './layoutStories.ts'], ['LayoutLandmarkA11y', './layoutLandmarkAccessibilityStories.ts']],
  Lightbox: [['Lightbox', './lightboxStories.ts']],
  LineClamp: [['LineClamp', './lineClampStories.ts']],
  List: [['List', './listStories.ts']],
  ListInput: [['ListInput', './listInputStories.ts'], ['ListInputA11y', './listInputAccessibilityStories.ts']],
  LogStream: [['LogStream', './logStreamStories.ts']],
  MediaPlayer: [['MediaPlayer', './mediaPlayerStories.ts']],
  MediaTheme: [['MediaTheme', './mediaThemeStories.ts'], ['MediaThemeAuto', './mediaThemeAutoStories.ts']],
  MetadataList: [['MetadataList', './metadataListStories.ts'], ['MetadataListReflowA11y', './metadataListReflowAccessibilityStories.ts']],
  MobileNav: [['MobileNav', './mobileNavStories.ts']],
  Markdown: [
    ['Markdown', './markdownStories.ts'], ['MarkdownCitations', './markdownCitationsStories.ts'],
    ['MarkdownHeadingLinks', './markdownHeadingLinksStories.ts'],
  ],
  NavMenu: [['NavMenu', './navMenuStories.ts']],
  NavigationStack: [['NavigationStack', './navigationStackStories.ts']],
  Outline: [['Outline', './outlineStories.ts']],
  Overlay: [['Overlay', './overlayStories.ts']],
  PageControl: [['PageControl', './pageControlStories.ts']],
  PowerSearch: [['PowerSearch', './powerSearchStories.ts'], ['PowerSearchWithTable', './powerSearchWithTableStories.ts']],
  PressFeedback: [['PressFeedback', './pressFeedbackStories.ts']],
  ProgressBar: [
    ['ProgressBar', './progressBarStories.ts'], ['ProgressbarA11y', './progressBarAccessibilityStories.ts'],
    ['ProgressbarA11y', './circularProgressAccessibilityStories.ts'],
  ],
  PullToRefresh: [['PullToRefresh', './pullToRefreshStories.ts']],
  RadialChart: [['RadialChart', './radialChartStories.ts']],
  Resizable: [
    ['Resizable', './resizableStories.ts'], ['WindowSplitterA11y', './windowSplitterAccessibilityStories.ts'],
    ['useResizable', './useResizableStories.ts'],
  ],
  SankeyChart: [['SankeyChart', './sankeyChartStories.ts']],
  Schedule: [['Schedule', './scheduleStories.ts']],
  ScrollableArea: [['ScrollableArea', './scrollableAreaStories.ts'], ['ScrollRegionA11y', './scrollRegionAccessibilityStories.ts']],
  Section: [['Section', './sectionStories.ts']],
  SideNav: [
    ['SideNav', './sideNavStories.ts'],
    ['SideNavInlineRef', './sideNavInlineRefStories.ts'],
    ['SideNavCollapseOwnership', './sideNavCollapseOwnershipStories.ts'],
  ],
  SelectableCard: [['SelectableCard', './selectableCardStories.ts']],
  SelectableCardGroup: [['SelectableCardGroup', './selectableCardGroupStories.ts']],
  Skeleton: [['Skeleton', './skeletonStories.ts']],
  Spinner: [['Spinner', './spinnerStories.ts']],
  Stack: [['Stack', './stackStories.ts']],
  Stat: [['Stat', './labStatStories.ts']],
  Stepper: [['Stepper', './stepperStories.ts']],
  StatusDot: [['StatusDot', './statusDotStories.ts']],
  SVGIcon: [
    ['SVGIcon', './svgIconStories.ts'], ['SVGIconRegistry', './svgIconRegistryStories.ts'],
    ['WeightedSVGIcon', './weightedSvgIconStories.ts'], ['XIFSpec', './xifSpecStories.ts'],
  ],
  TabBar: [['TabBar', './tabBarStories.ts']],
  TabBarMoreList: [['TabBarMoreList', './tabBarMoreListStories.ts']],
  Toast: [
    ['Toast', './toastStories.ts'], ['StatusMessageA11y', './statusMessageAccessibilityStories.ts'],
    ['StatusMessageA11y', './chatTypingIndicatorAccessibilityStories.ts'],
  ],
  TreeList: [
    ['TreeList', './treeListStories.ts'], ['TreeListA11y', './treeListAccessibilityStories.ts'],
    ['TreeListTreeViewA11y', './treeListTreeViewAccessibilityStories.ts'],
  ],
  Text: [
    ['Text', './textStories.ts'], ['TextReflowA11y', './textReflowAccessibilityStories.ts'],
    ['FocusRingTextTriggersA11y', './focusRingTextTriggersAccessibilityStories.ts'],
  ],
  TextInput: [
    ['TextInput', './textInputStories.ts'], ['TextInput', './textInputMobileStories.ts'],
    ['TextInputA11y', './textInputAccessibilityStories.ts'],
  ],
  TextArea: [['TextArea', './textAreaStories.ts']],
  Thumbnail: [['Thumbnail', './thumbnailStories.ts']],
  Token: [['Token', './tokenStories.ts']],
  Tokenizer: [['Tokenizer', './tokenizerStories.ts']],
  Tour: [['Tour', './tourStories.ts']],
  FileInput: [['FileInput', './fileInputStories.ts']],
  FormLayout: [['FormLayout', './formLayoutStories.ts']],
  InputGroup: [['InputGroup', './inputGroupStories.ts']],
  NumberInput: [['NumberInput', './numberInputStories.ts'], ['NumberInputA11y', './numberInputAccessibilityStories.ts']],
  CheckboxInput: [['CheckboxInput', './checkboxInputStories.ts'], ['CheckboxA11y', './checkboxAccessibilityStories.ts']],
  CheckboxList: [['CheckboxList', './checkboxListStories.ts']],
  RadioList: [['RadioList', './radioListStories.ts'], ['RadioGroupA11y', './radioGroupAccessibilityStories.ts']],
  SegmentedControl: [['SegmentedControl', './segmentedControlStories.ts']],
  ToggleButton: [['ToggleButton', './toggleButtonStories.ts'], ['ToggleButtonPatternA11y', './toggleButtonAccessibilityStories.ts']],
  Switch: [['Switch', './switchStories.ts']],
  Slider: [['Slider', './sliderStories.ts'], ['SliderA11y', './sliderAccessibilityStories.ts']],
  Table: [
    ['Table', './tableStories.ts'],
    ['TableA11y', './tableAccessibilityStories.ts'],
    ['TableColumnResize', './tableColumnResizeStories.ts'],
    ['TableColumnSettings', './tableColumnSettingsStories.ts'],
    ['TableFiltering', './tableFilteringStories.ts'],
    ['TableGroupedRows', './tableGroupedRowsStories.ts'],
    ['TableInfiniteScroll', './tableInfiniteScrollStories.ts'],
    ['TablePagination', './tablePaginationStories.ts'],
    ['TableRowExpansion', './tableRowExpansionStories.ts'],
    ['TableRowIndex', './tableRowIndexStories.ts'],
    ['TableRowStatus', './tableRowStatusStories.ts'],
    ['TableSelection', './tableSelectionStories.ts'],
    ['TableSortable', './tableSortableStories.ts'],
    ['TableStickyColumns', './tableStickyColumnsStories.ts'],
    ['TableTree', './tableTreeStories.ts'],
    ['TableVirtualization', './tableVirtualizationStories.ts'],
  ],
  Pagination: [['Pagination', './paginationStories.ts']],
  Breadcrumbs: [['Breadcrumbs', './breadcrumbStories.ts'], ['BreadcrumbsA11y', './breadcrumbAccessibilityStories.ts']],
  BreadcrumbItem: [['BreadcrumbItem', './breadcrumbItemStories.ts']],
  Link: [['Link', './linkStories.ts'], ['LinkA11y', './linkAccessibilityStories.ts'], ['LinkNavigation', './linkNavigationStories.ts']],
  NavIcon: [['NavIcon', './navIconStories.ts']],
  TabList: [['TabList', './tabListStories.ts'], ['TabsA11y', './tabsAccessibilityStories.ts']],
  TopNav: [['TopNav', './topNavStories.ts']],
  TopNavMenu: [['TopNavMenu', './topNavMenuStories.ts']],
  Toolbar: [
    ['Toolbar', './toolbarStories.ts'], ['ToolbarA11y', './toolbarAccessibilityStories.ts'],
    ['ToolbarEdgeCompensation', './toolbarEdgeCompensationStories.ts'],
  ],
  Calendar: [
    ['Calendar', './calendarStories.ts'],
    ['CalendarSystems', './calendarSystemStories.ts'],
    ['CalendarGridA11y', './calendarAccessibilityStories.ts'],
    ['CalendarTodayHydration', './calendarHydrationStories.ts'],
  ],
  DateInput: [['DateInput', './dateInputStories.ts'], ['DateLocaleConsistency', './dateLocaleConsistencyStories.ts']],
  DateRangeInput: [['DateRangeInput', './dateRangeInputStories.ts']],
  DateTimeInput: [['DateTimeInput', './dateTimeInputStories.ts']],
  TimeInput: [['TimeInput', './timeInputStories.ts']],
  Timer: [['Timer', './timerStories.ts']],
  Timestamp: [['Timestamp', './timestampStories.ts']],
  AlertDialog: [['AlertDialog', './alertDialogStories.ts'], ['AlertDialogA11y', './alertDialogAccessibilityStories.ts']],
  BottomSheet: [
    ['BottomSheet', './bottomSheetStories.ts'], ['BottomSheetA11y', './bottomSheetAccessibilityStories.ts'],
    ['BottomSheetReplace', './bottomSheetReplaceStories.ts'], ['BottomSheetStacking', './bottomSheetStackingStories.ts'],
  ],
  BottomSheetSwitcher: [['BottomSheetSwitcher', './bottomSheetSwitcherStories.ts']],
  ContextMenu: [
    ['ContextMenu', './contextMenuStories.ts'], ['ContextMenuItem', './contextMenuItemStories.ts'],
    ['MenuPressShadowRootA11y', './menuPressShadowRootAccessibilityStories.ts'],
  ],
  Dialog: [
    ['Dialog', './dialogStories.ts'], ['DialogA11y', './dialogAccessibilityStories.ts'],
    ['DialogHeroHeader', './dialogHeroHeaderStories.ts'], ['DialogSecondDocumentA11y', './dialogSecondDocumentStories.ts'],
  ],
  Drawer: [['Drawer', './drawerStories.ts']],
  DrawerHeader: [['DrawerHeader', './drawerHeaderStories.ts']],
  DropdownMenu: [
    ['DropdownMenu', './dropdownMenuStories.ts'], ['MenuA11y', './menuAccessibilityStories.ts'],
    ['MenuButtonA11y', './menuButtonAccessibilityStories.ts'],
    ['DropdownMenuSecondDocumentA11y', './dropdownMenuSecondDocumentAccessibilityStories.ts'],
  ],
  DropdownMenuDivider: [['DropdownMenuDivider', './dropdownMenuDividerStories.ts']],
  DropdownMenuGroup: [['DropdownMenuGroup', './dropdownMenuGroupStories.ts']],
  DropdownMenuItem: [['DropdownMenuItem', './dropdownMenuItemStories.ts']],
  DropdownMenuRadioGroup: [['DropdownMenuRadioGroup', './dropdownMenuRadioGroupStories.ts']],
  DropdownMenuRadioItem: [['DropdownMenuRadioItem', './dropdownMenuRadioItemStories.ts']],
  DropdownMenuSubMenu: [['DropdownMenuSubMenu', './dropdownMenuSubMenuStories.ts']],
  HoverCard: [['HoverCard', './hoverCardStories.ts'], ['HoverCardSecondDocumentA11y', './hoverCardSecondDocumentStories.ts']],
  MoreMenu: [['MoreMenu', './moreMenuStories.ts']],
  Popover: [
    ['Popover', './popoverStories.ts'], ['PopoverAnchorRef', './popoverAnchorRefStories.ts'],
    ['PopoverSecondDocumentA11y', './popoverSecondDocumentStories.ts'],
  ],
  Tooltip: [
    ['Tooltip', './tooltipStories.ts'], ['TooltipA11y', './tooltipAccessibilityStories.ts'],
    ['TooltipDecorator', './tooltipDecoratorStories.ts'], ['TooltipFocusReturnA11y', './tooltipFocusReturnStories.ts'],
    ['TooltipToggleBehaviorA11y', './tooltipToggleBehaviorStories.ts'],
  ],
  ComplexSelector: [['ComplexSelector', './complexSelectorStories.ts']],
  MultiSelector: [['MultiSelector', './multiSelectorStories.ts']],
  Selector: [
    ['Selector', './selectorStories.ts'], ['SelectorEmptyStateA11y', './selectorEmptyStateAccessibilityStories.ts'],
    ['ListboxA11y', './listboxAccessibilityStories.ts'], ['DisabledTriggerFocusA11y', './disabledTriggerFocusAccessibilityStories.ts'],
  ],
  OverflowList: [['OverflowList', './overflowListStories.ts']],
  TransferList: [['TransferList', './transferListStories.ts'], ['TransferListA11y', './transferListAccessibilityStories.ts']],
  TransferListSelector: [['TransferListSelector', './transferListSelectorStories.ts']],
  Theme: [
    ['Theme', './themeStories.ts'], ['ThemeColorModeBlocks', './themeColorModeBlocksStories.ts'],
    ['ThemeColorScheme', './themeColorSchemeStories.ts'], ['ThemeDynamicType', './themeDynamicTypeStories.ts'],
    ['ThemeMotionTempo', './themeMotionTempoStories.ts'], ['ProbeTheme', './probeThemeStories.ts'],
  ],
  Typeahead: [['Typeahead', './typeaheadStories.ts'], ['ComboboxA11y', './comboboxAccessibilityStories.ts']],
  UseClickableContainer: [['PressableSurfaceRecipe', './pressableSurfaceRecipeStories.ts']],
  UseClipboard: [['useClipboard', './useClipboardStories.ts']],
  UseCombobox: [['useCombobox', './useComboboxStories.ts']],
  UseContainerReveal: [['UseContainerReveal', './useContainerRevealStories.ts']],
  UseKeyboardHint: [['useKeyboardHint', './useKeyboardHintStories.ts']],
  UseLinkify: [['useLinkify', './useLinkifyStories.ts']],
  UseStreamingText: [['useStreamingText', './useStreamingTextStories.ts']],
  VisuallyHidden: [['VisuallyHidden', './visuallyHiddenStories.ts']],
  WheelProofs: [['WheelProofs', './wheelProofsStories.ts']],
  VegaChart: [['VegaChart', './vegaChartStories.ts'], ['VegaLiteRanges', './vegaLiteRangesStories.ts']],
  RichTextEditor: [['RichTextEditor', './richTextEditorStories.ts']],
  ChartsChart: [['charts/Chart', './chartsChartStories.ts']],
  ChartsChartAxis: [['charts/ChartAxis', './chartsChartAxisStories.ts']],
  ChartsChartGrid: [['charts/ChartGrid', './chartsChartGridStories.ts']],
  ChartsLegend: [['charts/Legend', './chartsLegendStories.ts']],
  ChartsSwatch: [['charts/Swatch', './chartsSwatchStories.ts']],
  ChartsAnnotations: [['charts/Annotations', './chartsAnnotationsStories.ts']],
  ChartsArea: [['charts/Area', './chartsAreaStories.ts']],
  ChartsBar: [['charts/Bar', './chartsBarStories.ts']],
  ChartsCandlestick: [['charts/Candlestick', './chartsCandlestickStories.ts']],
  ChartsCombo: [['charts/Combo', './chartsComboStories.ts']],
  ChartsDot: [['charts/Dot', './chartsDotStories.ts']],
  ChartsLine: [['charts/Line', './chartsLineStories.ts']],
  ChartsColor: [['charts/Color', './chartsColorStories.ts']],
  ChartsTooltip: [['charts/Tooltip', './chartsTooltipStories.ts']],
  ChartsWebGL: [['charts/WebGL', './chartsWebGLStories.ts']],
};
const officialPath = (name: string) => `apps/storybook/stories/${name}.stories.tsx`;
// The two standard Storybook viewports authored by the pinned stories.
const defaultViewports = {
  mobile1: {width: 320, height: 568},
  mobile2: {width: 414, height: 896},
} as const;
function viewportFromMetadata(viewport: StoryMetadata['viewport']): StoryViewport | undefined {
  if (!viewport) return undefined;
  const {width, height} = defaultViewports[viewport.name];
  return viewport.rotated ? {width: height, height: width} : {width, height};
}
const paddedStoryFiles = new Set(['GridSpan', 'Toolbar', 'ToolbarA11y', 'ToolbarEdgeCompensation']);

function withOfficialSource(story: Fixture, file: string, localSource: string): Fixture {
  const isPadded = paddedStoryFiles.has(file) || (file === 'Grid' && story.name === 'AuditMatrix');
  const twoLaneFullscreen = file === 'Toolbar' && story.name === 'TwoLaneNarrow';
  const layout = story.layout ?? (twoLaneFullscreen ? 'fullscreen' : isPadded ? 'padded' : undefined);
  return {...story, layout, officialSource: officialPath(file), localSource};
}

const fixturesByName = new Map(Object.keys(fixtureModules).flatMap(path => {
  const name = /\/([^/]+)\.fixtures\.ts$/.exec(path)?.[1];
  const loadComponent = vueModules[path.replace(/\.fixtures\.ts$/, '.vue')];
  return name && loadComponent ? [[name, {loadComponent, loadFixtures: fixtureModules[path]}] as const] : [];
}));

interface StorySubject extends Pick<ComponentEntry, 'name' | 'displayName' | 'description' | 'group'> {
  lab?: true;
}

const coreUtilities: StorySubject[] = [
  {name: 'HookReference', displayName: 'Hook reference', group: 'Hooks',
    description: 'Browse public composables by package.'},
  {name: 'AnimatedLayout', displayName: 'Animated layout', group: 'Motion',
    description: 'Animate content during layout, size, and position changes.'},
  {name: 'BoxHold', displayName: 'Box long press', group: 'Box',
    description: 'Open actions by holding a trigger or using the context menu key.'},
  {name: 'Chat', displayName: 'Chat', group: 'Chat',
    description: 'Compose conversations with message bubbles, metadata, and system messages.'},
  {name: 'ContainerCorners', displayName: 'Container Corners', group: 'Theme',
    description: 'See how boundary content follows a rounded card, dialog, sheet, or menu.'},
  {name: 'ContainerBlockBleed', displayName: 'Container Block Bleed', group: 'Theme',
    description: 'Compare how content reaches container edges in nested layouts.'},
  {name: 'ControlSizeComparison', displayName: 'Control Size Comparison', group: 'Theme',
    description: 'Compare the size variants of common inputs and actions.'},
  {name: 'Indicator', displayName: 'Indicator', group: 'Indicator',
    description: 'Show a control’s checked, disabled, or busy state.'},
  {name: 'Layer', displayName: 'Layer', group: 'Layer',
    description: 'Position anchored and fixed overlays across the viewport.'},
  {name: 'LayerDismissal', displayName: 'Layer Dismissal', group: 'Layer',
    description: 'Coordinate how nested overlays close on Escape, pointer interaction, and focus changes.'},
  {name: 'NavMenu', displayName: 'Nav Menu', group: 'NavMenu',
    description: 'Choose a navigation destination from a list of links.'},
  {name: 'PressFeedback', displayName: 'Press feedback', group: 'Gestures',
    description: 'Compare touch press states on controls and inside scrolling surfaces.'},
  {name: 'Resizable', displayName: 'Resizable', group: 'Resizable',
    description: 'Resize or collapse adjacent panels with pointer and keyboard controls.'},
  {name: 'UseContainerReveal', displayName: 'useContainerReveal', group: 'Hooks',
    description: 'Reveal controls on hover or keyboard focus while reserving their layout.'},
  {name: 'UseClickableContainer', displayName: 'useClickableContainer', group: 'Hooks',
    description: 'Make a surface clickable while preserving nested controls.'},
  {name: 'UseClipboard', displayName: 'useClipboard', group: 'Hooks',
    description: 'Copy text and announce the result.'},
  {name: 'UseCombobox', displayName: 'useCombobox', group: 'Hooks',
    description: 'Bind an input to filtered suggestions and maintain keyboard focus.'},
  {name: 'UseKeyboardHint', displayName: 'useKeyboardHint', group: 'Hooks',
    description: 'Teach keyboard navigation on the first focus within a widget.'},
  {name: 'UseLinkify', displayName: 'useLinkify', group: 'Hooks',
    description: 'Recognize links in content using configured patterns.'},
  {name: 'UseStreamingText', displayName: 'useStreamingText', group: 'Hooks',
    description: 'Reveal streamed text as new chunks arrive.'},
  {name: 'WheelProofs', displayName: 'Wheel', group: 'DateInput',
    description: 'Compare finite and looping wheels on touch and other input devices.'},
];

const labSubjects: StorySubject[] = [
  {name: 'Chart', displayName: 'Chart', group: 'Chart', lab: true,
    description: 'Compose axes, grid lines, legends, and marks on shared chart scales.'},
  {name: 'ThreeDChart', displayName: 'ThreeD Chart', group: 'ThreeD', lab: true,
    description: 'Rotate three-dimensional scatter plots, bars, surfaces, and backdrops.'},
  {name: 'ChatAdditions', displayName: 'Chat Additions', group: 'Chat', lab: true,
    description: 'Compose chat reactions, select emoji, show typing indicators, and mark unread messages.'},
  {name: 'ChatReasoning', displayName: 'Chat Reasoning', group: 'ChatReasoning', lab: true,
    description: 'Show collapsible reasoning with a streaming state, duration, and optional text preview.'},
  {name: 'ChatVirtualizer', displayName: 'Chat Virtualizer', group: 'ChatVirtualizer', lab: true,
    description: 'Render long chat histories while maintaining scroll position and focused content.'},
  {name: 'CircleCheckIndicator', displayName: 'Circle Check Indicator', group: 'CircleCheckIndicator', lab: true,
    description: 'Display a circular checkbox indicator in its checked, mixed, and unchecked states.'},
  {name: 'CircularProgress', displayName: 'Circular Progress', group: 'CircularProgress', lab: true,
    description: 'Show determinate or indeterminate progress in a circular indicator.'},
  {name: 'CodeEditor', displayName: 'Code Editor', group: 'CodeEditor', lab: true,
    description: 'Edit code with syntax highlighting, indentation, and optional line numbers.'},
  {name: 'CommentPin', displayName: 'Comment Pin', group: 'CommentPin', lab: true,
    description: 'Anchor one or more comment threads to a location with participant avatars and unread state.'},
  {name: 'Comments', displayName: 'Comments', group: 'Comments', lab: true,
    description: 'Compose, read, and manage comment threads with host-owned data and actions.'},
  {name: 'DialogHeroHeader', displayName: 'Dialog Hero Header', group: 'DialogHeroHeader', lab: true,
    description: 'Place full-bleed media and an accessible heading at the top of a dialog.'},
  {name: 'DiffViewer', displayName: 'Diff Viewer', group: 'DiffViewer', lab: true,
    description: 'Display file differences in unified or split views with optional line annotations.'},
  {name: 'EmojiPicker', displayName: 'Emoji Picker', group: 'EmojiPicker', lab: true,
    description: 'Browse and search emoji, with support for custom and frequently used choices.'},
  {name: 'LineClamp', displayName: 'Line Clamp', group: 'LineClamp', lab: true,
    description: 'Limit arbitrary content to a specified number of lines.'},
  {name: 'ListInput', displayName: 'List Input', group: 'ListInput', lab: true,
    description: 'Edit, add, remove, and reorder rows in a collection of fields.'},
  {name: 'LogStream', displayName: 'Log Stream', group: 'LogStream', lab: true,
    description: 'Display live log entries in a terminal or structured rows with optional details.'},
  {name: 'MediaPlayer', displayName: 'Media Player', group: 'MediaPlayer', lab: true,
    description: 'Play native audio and video with composable captions, timeline, volume, and speed controls.'},
  {name: 'NavigationStack', displayName: 'Navigation Stack', group: 'NavigationStack', lab: true,
    description: 'Push and pop screens with navigation bars, focus management, and edge gestures.'},
  {name: 'PageControl', displayName: 'Page Control', group: 'PageControl', lab: true,
    description: 'Navigate a paging view with a keyboard, tap, or scrub gesture.'},
  {name: 'PullToRefresh', displayName: 'Pull to refresh', group: 'RefreshControl', lab: true,
    description: 'Refresh content by pulling from its scroll edge or invoking the refresh action.'},
  {name: 'RadialChart', displayName: 'Radial Chart', group: 'Radial', lab: true,
    description: 'Compare data in radar polygons, pie slices, and donut slices.'},
  {name: 'SankeyChart', displayName: 'Sankey Chart', group: 'Sankey', lab: true,
    description: 'Show weighted flows between stages and categories.'},
  {name: 'Schedule', displayName: 'Schedule', group: 'Schedule', lab: true,
    description: 'Browse calendar events in monthly, weekly, daily, and agenda views.'},
  {name: 'SelectableCardGroup', displayName: 'Selectable Card Group', group: 'SelectableCardGroup', lab: true,
    description: 'Select one or several cards with group-aware form semantics.'},
  {name: 'Stat', displayName: 'Stat', group: 'Stat', lab: true,
    description: 'Present a metric with a label, optional trend, and supporting media.'},
  {name: 'SVGIcon', displayName: 'SVG Icon', group: 'SVGIcon', lab: true,
    description: 'Render styled SVG icons and weight-responsive icons, with optional sprite reuse.'},
  {name: 'TabBar', displayName: 'Tab Bar', group: 'TabBar', lab: true,
    description: 'Select a destination in a touch-oriented tab bar with optional badges and overflow.'},
  {name: 'TabBarMoreList', displayName: 'Tab Bar More List', group: 'TabBarMoreList', lab: true,
    description: 'Choose a destination from the tab bar’s overflow list.'},
  {name: 'Tour', displayName: 'Tour', group: 'Tour', lab: true,
    description: 'Guide someone through a series of anchored steps with an optional spotlight.'},
  {name: 'TransferList', displayName: 'Transfer List', group: 'TransferList', lab: true,
    description: 'Move items between available and selected lists, and reorder the selected items.'},
  {name: 'TransferListSelector', displayName: 'Transfer List Selector', group: 'TransferListSelector', lab: true,
    description: 'Open a selector to transfer items with immediate or staged changes.'},
];

const chartSubjects: StorySubject[] = [
  {name: 'ChartsChart', displayName: 'Chart', group: 'Charts', description: 'Compose a chart from data and series definitions.'},
  {name: 'ChartsChartAxis', displayName: 'Chart Axis', group: 'Charts', description: 'Configure plot axes, labels, and tick marks.'},
  {name: 'ChartsChartGrid', displayName: 'Chart Grid', group: 'Charts', description: 'Draw horizontal and vertical guides.'},
  {name: 'ChartsLegend', displayName: 'Legend', group: 'Charts', description: 'Identify the plotted series.'},
  {name: 'ChartsSwatch', displayName: 'Swatch', group: 'Charts', description: 'Draw a series color swatch.'},
  {name: 'ChartsAnnotations', displayName: 'Annotations', group: 'Charts', description: 'Show thresholds, intervals, and reference lines.'},
  {name: 'ChartsArea', displayName: 'Area', group: 'Charts', description: 'Draw gradient or stacked areas.'},
  {name: 'ChartsBar', displayName: 'Bar', group: 'Charts', description: 'Compare values with grouped and stacked bars.'},
  {name: 'ChartsCandlestick', displayName: 'Candlestick', group: 'Charts', description: 'Plot open, high, low, and close values.'},
  {name: 'ChartsCombo', displayName: 'Combo', group: 'Charts', description: 'Combine bars and lines on the same axes.'},
  {name: 'ChartsDot', displayName: 'Dot', group: 'Charts', description: 'Plot scatter and dodged points.'},
  {name: 'ChartsLine', displayName: 'Line', group: 'Charts', description: 'Compare curves, data points, and gaps.'},
  {name: 'ChartsColor', displayName: 'Color', group: 'Charts', description: 'Compare theme palettes and per-point colors.'},
  {name: 'ChartsTooltip', displayName: 'Tooltip', group: 'Charts', description: 'Show a grouped detail card for a point or category.'},
  {name: 'ChartsWebGL', displayName: 'WebGL', group: 'Charts', description: 'Render dense or streaming marks on the GPU.'},
];

export const storyGroups: readonly {category: string; components: readonly StorySubject[]}[] = [
  ...COMPONENTS,
  {category: 'Core utilities', components: coreUtilities},
  {category: 'Lab', components: labSubjects},
  {category: 'Charts', components: chartSubjects},
  {category: 'Vega', components: [
    {name: 'VegaChart', displayName: 'Vega Chart', group: 'Vega', description: 'Render a Vega or Vega-Lite specification.'},
  ]},
  {category: 'Rich Text', components: [
    {name: 'RichTextEditor', displayName: 'Rich Text Editor', group: 'RichText', description: 'Format documents and round-trip Markdown with the Lexical editor.'},
  ]},
];
export const storyComponents = storyGroups.flatMap(group => group.components);
export const officialStoryGroups = upstream.entries;
export const storySource = (path: string) => `https://github.com/meta/astryx/blob/${upstream.commit}/${path}`;
export const storyPath = (component: string, fixture?: string): string =>
  `/storybook/${encodeURIComponent(component)}${fixture ? `/${encodeURIComponent(fixture)}` : ''}`;
export const storyCanvasPath = (component: string, fixture: string, settings: URLSearchParams): string => {
  const query = settings.toString();
  return `${storyPath(component, fixture)}/canvas${query ? `?${query}` : ''}`;
};
export function storyFragmentHref(fragment: string): string {
  // Keep the site's routing fragment when a story navigates to its own fragment.
  const route = typeof window === 'undefined' ? undefined : window.location.hash.split('#', 2)[1];
  return route?.startsWith('/storybook/') ? `#${route}#${fragment}` : `#${fragment}`;
}
export const normalizeStory = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]/g, '');
export const storyLabel = (name: string): string => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/-/g, ' ');
export const fixtureLabel = (fixture: Fixture): string => fixture.title ?? storyLabel(fixture.name);
export const fixtureRouteName = (fixture: Fixture): string => fixture.routeName ?? fixture.name;
export const upstreamStoryUrl = 'https://astryx.atmeta.com/storybook/';

export function componentStoryGroups(component: string) {
  const related = new Set(compositions[component]?.map(([name]) => name));
  return upstream.entries.filter(entry => {
    const stem = entry.path.slice('apps/storybook/stories/'.length, -'.stories.tsx'.length);
    if (stem.includes('/')) return related.has(stem);
    return related.has(stem) || entry.name === component || entry.title?.split('/').at(-1) === component;
  });
}

export async function loadStoryGroup(name: string): Promise<{component?: Component; fixtures: readonly Fixture[]}> {
  const subject = storyComponents.find(item => item.name === name);
  const componentPath = `../../../../../../packages/core/src/components/${subject?.group}/${name}.vue`;
  const load = fixturesByName.get(name);
  const [component, fixtureModule, rendered, {default: metadata}] = await Promise.all([
    (load?.loadComponent ?? vueModules[componentPath])?.(),
    load?.loadFixtures(),
    Promise.all((compositions[name] ?? []).map(async ([file, module]) => {
      const stories = await compositionModules[module]?.() ?? [];
      return stories.map(story => withOfficialSource(story, file, module));
    })),
    import('./officialStoryMetadata.generated.json'),
  ]);
  const ported = rendered.flat();
  const metadataByStory = metadata.entries as Readonly<Record<string, StoredStoryMetadata | undefined>>;
  const portedWithMetadata = ported.map(story => {
    const source = storyMetadataFromSnapshot(metadataByStory[`${story.officialSource}:${story.name}`], metadata.argDescriptions);
    return {
      ...story,
      metadata: source,
      title: story.title ?? source?.displayName,
      pageFrame: story.pageFrame ?? source?.pageFrame,
      rtlAudit: story.rtlAudit ?? source?.rtlAudit,
      defaultDirection: story.defaultDirection ?? source?.direction,
      viewport: story.viewport ?? viewportFromMetadata(source?.viewport),
      viewportOptions: story.viewportOptions ?? source?.viewportOptions,
    };
  });
  const bySource = new Map(portedWithMetadata.map(story => [`${story.officialSource}:${story.name}`, story]));
  const official = componentStoryGroups(name).flatMap(file =>
    file.stories.flatMap(story => bySource.get(`${file.path}:${story}`) ?? []),
  );
  const ordered = new Set(official);
  const portedStories = [...official, ...portedWithMetadata.filter(story => !ordered.has(story))];
  const local = fixtureModule?.fixtures ?? [];
  const reserved = new Set([...portedStories, ...local].map(story => normalizeStory(story.name)));
  const seen = new Set<string>();
  const fixtures = [...portedStories, ...local].map(story => {
    const normalized = normalizeStory(story.name);
    if (!seen.has(normalized)) {
      seen.add(normalized);
      return story;
    }
    const source = story.officialSource?.split('/').at(-1)?.replace(/\.stories\.tsx$/, '') ?? 'fixture';
    const base = `${source}-${story.name}`;
    let routeName = base;
    let suffix = 2;
    while (reserved.has(normalizeStory(routeName))) routeName = `${base}-${suffix++}`;
    reserved.add(normalizeStory(routeName));
    if (!story.officialSource) return {...story, name: routeName};
    return {...story, routeName, title: story.title ?? `${storyLabel(story.name)} · ${storyLabel(source)}`};
  });
  return {component, fixtures};
}

export function portedStory(fixtures: readonly Fixture[], path: string, name: string): Fixture | undefined {
  return fixtures.find(item => item.officialSource === path && item.name === name);
}

export async function resolvePinnedStory(id: string, mode: 'story' | 'docs') {
  const separator = id.lastIndexOf('--');
  if (separator < 0) return;
  const prefix = id.slice(0, separator);
  const groups = upstream.entries.filter(entry => storyGroupId(entry.path, entry.title) === prefix &&
    (mode === 'docs' ? id.slice(separator + 2) === 'docs'
      : entry.stories.some(name => storyId(entry.path, entry.title, name) === id)));
  const group = groups.find(entry => normalizeStory(entry.name) === normalizeStory(entry.title?.split('/').at(-1) ?? '')) ?? groups[0];
  if (!group) return;
  const groupName = normalizeStory(group.name);
  const ownsGroup = (item: (typeof storyComponents)[number]) => componentStoryGroups(item.name).includes(group);
  const exact = storyComponents.find(item => normalizeStory(item.name) === groupName && ownsGroup(item));
  if (mode === 'docs') {
    const owner = exact ?? storyComponents.find(ownsGroup);
    return owner ? {component: owner.name, fixture: 'docs'} : undefined;
  }
  const name = group.stories.find(item => storyId(group.path, group.title, item) === id);
  if (!name) return;
  async function resolveFixture(subject: (typeof storyComponents)[number]) {
    const {fixtures} = await loadStoryGroup(subject.name);
    const fixture = portedStory(fixtures, group.path, name);
    if (fixture) return {component: subject.name, fixture: fixtureRouteName(fixture)};
  }
  if (exact) {
    const target = await resolveFixture(exact);
    if (target) return target;
  }
  for (const subject of storyComponents) {
    if (subject !== exact && ownsGroup(subject)) {
      const target = await resolveFixture(subject);
      if (target) return target;
    }
  }
}
