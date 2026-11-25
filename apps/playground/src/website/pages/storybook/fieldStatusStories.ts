// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {FieldStatus, Stack, type FieldStatusProps} from '@syntrofic/core';
import {fieldStory} from './fieldStoryHelpers';
import type {Fixture} from './storyCatalog';

const messages = {
  error: 'This field is required',
  warning: 'This value may be visible to others',
  success: 'Your changes were saved',
} as const;
const types = ['error', 'warning', 'success'] as const;
const variants = ['attached', 'detached'] as const;
const longToken = 'Enter a valid address: firstname.lastname.department.team@subdomain.example.com is not recognised';
const longProse = 'Passwords must be at least twelve characters long and include a mix of letters, numbers, and symbols so that they are hard to guess.';
const column = {display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0} as const;
const supplementalCases = [
  {type: 'warning', message: longProse, suffix: 'long-prose'},
  {type: 'error', message: longToken, suffix: 'long-token'},
  {type: 'success', message: '', suffix: 'empty'},
] as const;
function status(type: FieldStatusProps['type'], variant: FieldStatusProps['variant'], message: string, auditCase?: string) {
  return h(FieldStatus, {type, variant, message, 'data-audit-case': auditCase, key: auditCase});
}

const Variants = fieldStory('Variants', () => () => h(Stack, {gap: 3}, {default: () => [
  status('error', undefined, messages.error),
  status('warning', 'detached', messages.warning),
  status('success', 'detached', messages.success),
]}));

const AuditMatrix = fieldStory('AuditMatrix', () => () => h('div', {style: {
  display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))',
  gap: '16px', width: '100%', padding: '16px', boxSizing: 'border-box',
}}, [
  ...variants.map(variant => h('div', {key: variant, style: column},
    types.map(type => status(type, variant, messages[type], `${variant}-${type}`)),
  )),
  h('div', {style: {...column, maxWidth: '240px'}}, [
    ...supplementalCases.flatMap(({type, message, suffix}) => variants.map(variant => status(type, variant, message, `${variant}-${suffix}`))),
    h('div', {style: {display: 'flex', minWidth: 0}}, [
      status('error', undefined, longToken, 'attached-long-token-in-row'),
    ]),
  ]),
]));

const stories: readonly Fixture[] = [Variants, AuditMatrix];
export default stories;
