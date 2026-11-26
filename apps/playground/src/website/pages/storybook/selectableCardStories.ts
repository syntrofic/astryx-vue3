// Copyright (c) Meta Platforms, Inc. and affiliates.
import {h, ref, type VNode} from 'vue';
import {SelectableCard, type SelectableCardProps} from '@syntrofic/core/SelectableCard';
import type {Fixture} from './storyCatalog';
import {bold, details, horizontal, noop, story, variants} from './cardStoryHelpers';

function card(
  props: SelectableCardProps & Record<string, unknown>,
  content: () => VNode,
  change: (selected: boolean) => void = noop,
) {
  return h(SelectableCard, {...props, onChange: change}, {default: content});
}

const plans = [
  {id: 'basic', name: 'Basic', price: '$9/mo'},
  {id: 'pro', name: 'Pro', price: '$29/mo'},
  {id: 'enterprise', name: 'Enterprise', price: '$99/mo'},
];

function multi(name: string, title: string, initial: string[], isVariant = false): Fixture {
  return story(name, record => {
    const selected = ref(new Set(initial));
    const options = isVariant ? variants : ['React', 'Vue', 'Angular', 'Svelte'];
    function toggle(id: string, checked: boolean) {
      const next = new Set(selected.value);
      if (checked) next.add(id);
      else next.delete(id);
      selected.value = next;
      record([...next]);
    }
    return () => horizontal(() => options.map(label => {
      const id = label.toLowerCase();
      return card({
        key: id, label, isSelected: selected.value.has(id), width: isVariant ? 140 : 150,
        ...(isVariant && {variant: label as typeof variants[number]}),
      }, () => bold(label), checked => toggle(id, checked));
    }), isVariant);
  }, {title});
}

const fixtures: readonly Fixture[] = [
  story('SingleSelect', record => {
    const selected = ref('basic');
    return () => horizontal(() => plans.map(({id, name, price}) => card({
      key: id, label: name, isSelected: selected.value === id, width: 200,
    }, () => details(name, price), () => { selected.value = id; record(id); })));
  }, {title: 'Single Select (Radio)'}),
  multi('MultiSelect', 'Multi-Select (Checkbox)', ['react']),
  multi('ColorVariants', 'Color Variants', ['blue', 'purple'], true),
  story('Disabled', () => () => horizontal(() => [
    card({label: 'Enabled', isSelected: true, width: 200}, () => bold('Selected & Enabled')),
    card({label: 'Disabled', isSelected: true, isDisabled: true, width: 200, role: 'group', 'aria-disabled': true},
      () => bold('Selected & Disabled')),
    card({label: 'Disabled unselected', isSelected: false, isDisabled: true, width: 200, role: 'group', 'aria-disabled': true},
      () => bold('Unselected & Disabled')),
  ])),
];

export default fixtures;
