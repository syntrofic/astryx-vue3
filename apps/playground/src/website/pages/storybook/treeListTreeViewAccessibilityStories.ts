// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h} from 'vue';
import {TreeList, type TreeListItemData} from '@syntrofic/core';
import {story} from './layerStoryHelpers';

function bind(name: string, id: string, options: {open?: boolean; rtl?: boolean; disabled?: boolean} = {}) {
  return {...story(name, () => {
    const items: TreeListItemData[] = [
      {id: 'docs', label: 'Documents', isExpanded: options.open === true,
        children: [{id: 'annual', label: 'Annual report'}, {id: 'budget', label: 'Budget'}]},
      {id: 'photos', label: 'Photos'},
      {id: 'trash', label: 'Trash', isDisabled: options.disabled === true},
    ];
    return () => h('div', {dir: options.rtl ? 'rtl' : 'ltr'}, [
      h('button', {type: 'button'}, 'Before the tree'),
      h(TreeList, {items, 'aria-label': 'Files'}),
      h('button', {type: 'button'}, 'After the tree'),
    ]);
  }), routeName: id};
}

export default [
  bind('ClosedParentTabStop', 'closed-parent-tab-stop'),
  bind('OpenParentTabStop', 'open-parent-tab-stop', {open: true}),
  bind('EndNode', 'end-node'),
  bind('ClosedParentRtl', 'closed-parent-rtl', {rtl: true}),
  bind('DisabledEndNode', 'disabled-end-node', {disabled: true}),
];
