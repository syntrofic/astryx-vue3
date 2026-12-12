// Copyright (c) Meta Platforms, Inc. and affiliates.

import {
  InfoTip as CoreInfoTip,
  type InfoTipProps as CoreInfoTipProps,
  type InfoTipSize as CoreInfoTipSize,
} from '@syntrofic/core/InfoTip';

/** @deprecated InfoTip moved to Core. Import it from `@syntrofic/core/InfoTip`. */
export const InfoTip = CoreInfoTip;
/** @deprecated Import `InfoTipProps` from `@syntrofic/core/InfoTip`. */
export type InfoTipProps = CoreInfoTipProps;
/** @deprecated Import `InfoTipSize` from `@syntrofic/core/InfoTip`. */
export type InfoTipSize = CoreInfoTipSize;
export {tokenize, tokenizeAsync, SYNC_TOKENIZE_THRESHOLD, type SyntaxToken} from '@syntrofic/core/CodeBlock';

export {
  Chart, ChartArea, ChartAxis, ChartBar, ChartBrush, ChartCandlestick, ChartDot, ChartDotGL, ChartDotGLInteractive,
  ChartErrorBar, ChartGrid, ChartHeatmapGL, ChartLegend, ChartLine, ChartReferenceLine, ChartSelect, ChartStreamGL,
  ChartTooltip, ChartZoom,
  compactNumber, currency, getChartColors, getChartColorsFromResolver, m4Reduce, monthYear, percent, shortDate,
  useChart, useChartColors, useChartRange,
  type BrushMode, type BrushRange, type ChartAreaProps, type ChartAxisProps, type ChartBarProps, type ChartBrushProps,
  type ChartCandlestickProps, type ChartColorsAPI,
  type ChartContext, type ChartCrosshairMode, type ChartDotGLInteractiveProps, type ChartDotGLProps, type ChartDotProps,
  type ChartErrorBarProps, type ChartGridProps, type ChartHeatmapGLProps, type ChartLegendItem, type ChartLegendProps,
  type ChartLineProps, type ChartMargin, type ChartProps, type ChartReferenceLineProps, type ChartScale,
  type ChartSelectProps, type ChartStreamGLHandle, type ChartStreamGLProps, type ChartTooltipProps, type ChartZoomProps,
  type M4Point, type SequentialHue, type TokenResolver,
  type UseChartRangeOptions, type UseChartRangeReturn, type YBaseline,
} from './Chart';
export * from './ChatEmojiPicker';
export * from './ChatReactionBar';
export * from './ChatReasoning';
export * from './ChatTypingIndicator';
export * from './ChatUnreadDivider';
export * from './ChatVirtualizer';
export * from './CircleCheckIndicator';
export * from './CircularProgress';
export * from './CodeEditor';
export * from './CommentPin';
export * from './Comments';
export * from './DialogHeroHeader';
export * from './DiffViewer';
export * from './EmojiPicker';
export * from './LineClamp';
export * from './ListInput';
export * from './LogStream';
export * from './MediaPlayer';
export * from './NavigationStack';
export * from './PageControl';
export * from './Radial';
export * from './RefreshControl';
export * from './Sankey';
export * from './Schedule';
export * from './SelectableCardGroup';
export * from './Stat';
export {
  SVGIcon, WeightedSVGIcon, WeightedIconSprite, weightedIconSymbolId,
  iconVars, variations, opticalSize, buildWeightedIcon, parseSVGPaths, ICON_WEIGHTS, registerWeightProbe,
  xIcon, checkIcon, bellIcon, homeIcon, settingsIcon, calendarIcon, menuIcon,
  heartIcon, eyeIcon, starIcon, folderIcon, shieldIcon, searchIcon, mailIcon, lockIcon, starterIcons,
  xWeightedIcon, checkWeightedIcon, bellWeightedIcon, homeWeightedIcon, settingsWeightedIcon,
  calendarWeightedIcon, menuWeightedIcon, heartWeightedIcon, eyeWeightedIcon, starWeightedIcon,
  folderWeightedIcon, shieldWeightedIcon, searchWeightedIcon, mailWeightedIcon, lockWeightedIcon, weightedStarterIcons,
  type SVGIconProps, type SVGIconVariation, type SVGIconSize, type SVGIconColor, type SVGIconDef,
  type IconShape, type IconShapeRole, type WeightedSVGIconProps, type WeightedIconSpriteProps,
  type IconWeight, type WeightedIconDef, type WeightedIconLayer, type WeightedIconPath, type BuildWeightedIconOptions,
} from './SVGIcon';
export * from './TabBar';
export * from './TabBarMoreList';
export * from './ThreeD';
export * from './Tour';
export * from './TransferList';

// Table data sources and viewport plugins.
export {
  useTableRowExpansionDataSource,
  type UseTableRowExpansionDataSourceConfig,
  type UseTableRowExpansionDataSourceResult,
} from './TableRowExpansionDataSource/useTableRowExpansionDataSource';
export {
  useTableInfinityVirtualization,
  type TableInfinityOptions,
} from './TableInfinity/useTableInfinityVirtualization';
export {
  useTableInfinityMeasuredRows,
  type TableInfinityMeasuredRows,
} from './TableInfinity/useTableInfinityMeasuredRows';
export {
  useTableTreeDataSource,
  type UseTableTreeDataSourceConfig,
  type UseTableTreeDataSourceResult,
} from './TableTreeDataSource/useTableTreeDataSource';
export {
  useTableServerPagination,
  type TableServerPage,
  type TableServerPageRequest,
  type UseTableServerPaginationConfig,
  type UseTableServerPaginationResult,
} from './TableServerPagination/useTableServerPagination';
export {
  useTablePrefetch,
  type TablePrefetchRequest,
  type TablePrefetchTrigger,
  type UseTablePrefetchOptions,
} from './TablePrefetch/useTablePrefetch';
