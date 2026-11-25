// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, type VNode} from 'vue';
import {Token, type TokenColor, type TokenProps, type TokenSize} from '@syntrofic/core/Token';
import type {Fixture} from './storyCatalog';
import {story} from './tableSatelliteStoryHelpers';

const colors: TokenColor[] = ['default', 'red', 'orange', 'yellow', 'green', 'teal', 'cyan', 'blue', 'purple', 'pink', 'gray'];
const sizes: TokenSize[] = ['sm', 'md', 'lg'];
const mixedLabels = ['https://', '.com', '+3', '@alice', 'iPhone جديد', 'example.com موقع'];
const noAction = () => {};
const clicked = () => alert('Clicked!');
const removed = () => alert('Removed!');
const disabled = () => alert('Should not fire');

function row(tokens: TokenProps[], wrap = false) {
  return h('div', {style: {
    display: 'flex', gap: '8px',
    alignItems: wrap ? undefined : 'center',
    flexWrap: wrap ? 'wrap' : undefined,
  }}, tokens.map(token => h(Token, {...token, key: token.label})));
}
function matrix(content: VNode[]) {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: '16px'}}, content);
}
function section(title: string, tokens: TokenProps[], wrap = false) {
  return h('div', {key: title}, [
    h('h4', {style: {margin: '0 0 8px'}}, title),
    row(tokens, wrap),
  ]);
}
function strip(name: string, tokens: () => TokenProps[], wrap = false) {
  return story(name, () => () => row(tokens(), wrap));
}
function icon(contents: VNode[]) {
  return h('svg', {width: 12, height: 12, viewBox: '0 0 12 12', fill: 'currentColor'}, contents);
}

export default [
  {name: 'Default', props: {label: 'Token', color: 'default', size: 'md', isDisabled: false, isLabelHidden: false},
    argOptions: {color: colors, size: sizes}, fullscreenArgs: ['label', 'isDisabled', 'isLabelHidden']},
  strip('MixedDirection', () => mixedLabels.map(label => ({label}))),
  strip('Colors', () => colors.map(color => ({color, label: color})), true),
  strip('WithIcon', () => [
    {label: 'Star', icon: icon([h('path', {d: 'M6 0l1.8 3.6L12 4.2 8.9 7.1l.7 4.1L6 9.2 2.4 11.2l.7-4.1L0 4.2l4.2-.6z'})])},
    {label: 'Info', color: 'blue', icon: icon([
      h('circle', {cx: 6, cy: 6, r: 5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.5}),
      h('text', {x: 6, y: 9, 'text-anchor': 'middle', 'font-size': 8}, 'i'),
    ])},
  ]),
  strip('WithRemove', () => [
    {label: 'Removable', onRemove: removed},
    {label: 'Red tag', color: 'red', onRemove: removed},
    {label: 'Blue tag', color: 'blue', onRemove: removed},
  ]),
  strip('Clickable', () => [
    {label: 'Click me', onClick: clicked}, {label: 'Green action', color: 'green', onClick: clicked},
  ]),
  strip('ClickableWithRemove', () => [
    {label: 'Design', onClick: noAction, onRemove: noAction},
    {label: 'Docs', href: '#', onRemove: noAction},
  ]),
  strip('AsLink', () => [
    {label: 'Link token', href: '#'},
    {label: 'Purple link', href: '#', color: 'purple'},
  ]),
  strip('WithEndContent', () => [
    {label: 'Count', endContent: h('span', {style: {fontSize: '10px', opacity: 0.7, marginInlineStart: '2px'}}, '(3)')},
    {label: 'Status', color: 'green', endContent: h('span', {style: {
      width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'currentColor', marginInlineStart: '2px',
    }})},
  ]),
  strip('Disabled', () => [
    {label: 'Disabled', isDisabled: true},
    {label: 'Disabled click', onClick: disabled, isDisabled: true},
    {label: 'Disabled remove', onRemove: disabled, isDisabled: true},
    {label: 'Disabled link', href: '#', isDisabled: true},
  ]),
  story('SizeVariants', () => () => matrix([
    section('Small (20px)', [
      {label: 'Small', size: 'sm'}, {label: 'Removable', size: 'sm', onRemove: noAction}, {label: 'Clickable', size: 'sm', onClick: noAction},
    ]),
    section('Medium (24px, default)', [
      {label: 'Medium', size: 'md'}, {label: 'Removable', size: 'md', onRemove: noAction}, {label: 'Clickable', size: 'md', onClick: noAction},
    ]),
    section('Large (28px)', [
      {label: 'Large', size: 'lg'}, {label: 'Removable', size: 'lg', onRemove: noAction}, {label: 'Clickable', size: 'lg', onClick: noAction},
    ]),
  ])),
  story('AllVariations', () => () => matrix([
    section('Display only', colors.map(color => ({color, label: color})), true),
    section('With remove', colors.map(color => ({color, label: color, onRemove: noAction})), true),
    section('Clickable', colors.map(color => ({color, label: color, onClick: noAction})), true),
    section('Disabled', colors.map(color => ({color, label: color, isDisabled: true})), true),
  ])),
] satisfies readonly Fixture[];
