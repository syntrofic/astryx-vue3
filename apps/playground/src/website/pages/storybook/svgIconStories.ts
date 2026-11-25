// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/SVGIcon in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, type VNode} from 'vue';
import {Divider, Heading, HStack, Text, VStack} from '@syntrofic/core';
import {
  SVGIcon, starterIcons, bellIcon, settingsIcon, homeIcon, menuIcon, eyeIcon, searchIcon, mailIcon, lockIcon,
  type SVGIconDef, type SVGIconProps,
} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

export const iconVariations = ['linear', 'bold', 'twotone', 'bulk', 'broken'] as const;
const sizes = ['xsm', 'sm', 'md', 'lg'] as const;
const colors = ['primary', 'secondary', 'disabled', 'accent', 'positive', 'negative', 'warning'] as const;
const strokeWidths = [1, 1.5, 2, 2.5, 3];

export function svgIconStory(name: string, setup: () => () => VNode): Fixture {
  return {name, view: defineComponent({name: `SVGIcon${name}`, setup})};
}
function text(value: string, type: 'supporting' | 'label' = 'label', secondary = true) {
  return h(Text, {type, color: secondary ? 'secondary' : undefined}, {default: () => value});
}
function section(title: string, description: string | undefined, content: () => VNode[], gap: 2 | 3 = 3) {
  return h(VStack, {gap}, {default: () => [
    h(Heading, {level: 3}, {default: () => title}),
    ...(description ? [text(description, 'supporting')] : []),
    ...content(),
  ]});
}
function grid<T extends string | number>(
  icons: readonly SVGIconDef[], columns: readonly T[], labelWidth: number,
  extra: (column: T) => Omit<SVGIconProps, 'icon'>,
) {
  return h('div', {style: {display: 'grid', gridTemplateColumns: `${labelWidth}px repeat(${columns.length}, 1fr)`, gap: '12px', alignItems: 'center'}}, [
    h('div'),
    ...columns.map(column => h('div', {key: column, style: {textAlign: 'center'}}, [text(String(column))])),
    ...icons.flatMap(icon => [
      text(icon.name, 'label', false),
      ...columns.map(column => h('div', {key: `${icon.name}-${column}`, style: {display: 'flex', justifyContent: 'center'}},
        [h(SVGIcon, {icon, size: 'lg', ...extra(column)})])),
    ]),
  ]);
}
function sample(icon: SVGIconDef, label: string, props: Omit<SVGIconProps, 'icon'>, gap: 0.5 | 1 = 1) {
  return h(VStack, {key: label, gap, hAlign: 'center'}, {default: () => [h(SVGIcon, {icon, ...props}), text(label)]});
}
const maskBackgrounds = [
  {label: 'White', background: '#ffffff'},
  {label: 'Surface', background: '#f5f5f5'},
  {label: 'Accent', background: '#0066ff'},
  {label: 'Gradient', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'},
];
const roleExamples = [
  {icon: menuIcon, label: 'Menu — all stroke-role (lines never become fills)'},
  {icon: homeIcon, label: 'Home — fill-role body + door (mask gap in bold)'},
  {icon: settingsIcon, label: 'Settings — fill-role gear + circle (mask gap in bold)'},
];
const stories: readonly Fixture[] = [
  {
    name: 'Default',
    view: defineComponent({
      name: 'SVGIconDefault',
      inheritAttrs: false,
      setup: (_, {attrs}) => () => h(SVGIcon, {...attrs, icon: bellIcon}),
    }),
    props: {variation: 'linear', size: 'lg', color: 'primary', strokeWidth: undefined},
    argOptions: {variation: iconVariations, size: sizes, color: [...colors, 'inherit']},
    fullscreenArgs: ['strokeWidth'],
  },
  svgIconStory('VariationMatrix', () => () => section('Variation Matrix',
    'Same SVG paths, different visual treatments via CSS custom properties. Note how stroke-role elements (menu lines, calendar pegs, bell clapper) stay as strokes even in bold/bulk mode.',
    () => [grid(starterIcons, iconVariations, 120, variation => ({variation}))])),
  svgIconStory('RoleBehavior', () => () => section('Path Roles: Fill vs Stroke',
    'Stroke-role elements always stay as strokes. Fill-role elements switch between stroke (linear) and fill (bold). Compare Menu (all stroke-role) vs Home (fill-role body + fill-role door with mask knockout).',
    () => [h(VStack, {gap: 2}, {default: () => roleExamples.flatMap(({icon, label}, i) => [
      ...(i ? [h(Divider)] : []),
      text(label),
      h(HStack, {gap: 3}, {default: () => iconVariations.map(variation => sample(icon, variation, {variation, size: 'lg'}, 0.5))}),
    ])})])),
  svgIconStory('SizeScale', () => () => section('Size Scale with Optical Compensation',
    'Stroke width auto-adjusts at smaller sizes for legibility.', () => [
      h(HStack, {gap: 3, vAlign: 'end'}, {default: () => sizes.map(size => sample(settingsIcon, size, {size}))}),
    ], 2)),
  svgIconStory('Colors', () => () => section('Semantic Colors', undefined, () => [
    h(HStack, {gap: 3}, {default: () => colors.map(color => sample(bellIcon, color, {color, size: 'lg'}))}),
  ], 2)),
  svgIconStory('MaskGaps', () => () => section('Mask Gaps on Different Backgrounds',
    'Bold mode uses mask-based knockout gaps. Because the gap is transparent (not white), it works on any background: solid colors, surfaces, and gradients alike.',
    () => maskBackgrounds.map(({label, background}, index) => h(VStack, {key: label, gap: 1}, {default: () => [
      text(label),
      h('div', {style: {background, padding: '16px', borderRadius: '8px', display: 'flex', gap: '16px'}},
        [homeIcon, settingsIcon, eyeIcon, searchIcon, mailIcon, lockIcon].map(icon => h(SVGIcon, {
          key: icon.name, icon, variation: 'bold', size: 'lg', color: index < 2 ? 'primary' : 'inherit',
          style: index < 2 ? undefined : {color: '#ffffff'},
        }))),
    ]})))),
  svgIconStory('StrokeWidthRange', () => () => section('Stroke Width Range',
    'Linear mode at stroke widths from 1 to 3. Thinner strokes feel lighter and more refined; thicker strokes add visual weight.',
    () => [grid(starterIcons.slice(0, 8), strokeWidths, 80, strokeWidth => ({strokeWidth}))])),
  svgIconStory('StructuralDiversity', () => () => section('Structural Diversity',
    'New icons with diverse structures: organic curves, complex single paths, nested overlapping fills, and mixed fill+stroke roles, across all five variations.',
    () => [grid(starterIcons.slice(7), iconVariations, 120, variation => ({variation}))])),
];

export default stories;
