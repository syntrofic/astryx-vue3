// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Drawer, DrawerHeader} from '@syntrofic/core/Drawer';
import {Layout, LayoutContent} from '@syntrofic/core/Layout';
import {Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';

const args = {
  title: 'Deployment health for web-prod-04',
  subtitle: 'us-east-1, deployed 12 minutes ago',
  startContent: 0,
  endContent: 0,
  hasDivider: true,
};

function fixture(name: string, hasClose: boolean): Fixture {
  return {
    name,
    props: args,
    fullscreenArgs: ['title', 'subtitle', 'startContent', 'endContent', 'hasDivider'],
    view: defineComponent({
      name: `DrawerHeader${name}`,
      props: {title: String, subtitle: String, startContent: Number, endContent: Number, hasDivider: Boolean},
      emits: {action: (_label: string, _value: boolean) => true},
      setup(props, {emit}) {
        const open = ref(true);
        const set = (next: boolean) => {
          open.value = next;
          emit('action', 'Open changed', next);
        };
        return () => h(Drawer, {isOpen: open.value, onOpenChange: set, label: 'Deployment details'}, {
          default: () => h(Layout, {}, {
            header: () => h(DrawerHeader, {...props, onOpenChange: hasClose ? set : undefined}),
            content: () => h(LayoutContent, {}, {default: () =>
              h(Text, {type: 'body'}, () => 'All six instances are passing readiness checks.'),
            }),
          }),
        });
      },
    }),
  };
}

const stories: readonly Fixture[] = [fixture('Audit', true), fixture('AuditWithoutClose', false)];
export default stories;
