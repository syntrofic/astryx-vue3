// Copyright (c) Meta Platforms, Inc. and affiliates.

import {defineComponent, h, ref} from 'vue';
import {Banner, type BannerProps} from '@syntrofic/core/Banner';
import {Button} from '@syntrofic/core/Button';
import type {Fixture} from './storyCatalog';

interface AlertState {
  status: 'error' | 'warning';
  title: string;
  replacement: string;
  description?: string;
  isDismissable?: boolean;
  supportingContent?: string;
  collapsible?: BannerProps['collapsible'];
  endContentLabel?: string;
}

function alertStory(name: string, id: string, state: AlertState): Fixture {
  return {
    name, title: `Banner urgent alert — ${id}`,
    view: defineComponent({
      name: `${name}Story`,
      setup() {
        const title = ref(state.title);
        return () => h('div', [
          h('span', {'data-a11y-ready': 'true', hidden: true}),
          h('button', {'data-a11y-relation': 'focus-anchor', type: 'button'}, 'Keep focus'),
          h('button', {
            'data-testid': 'alert-transition-replace', type: 'button', onClick: () => {title.value = state.replacement;},
          }, 'Replace alert'),
          h(Banner, {
            status: state.status, role: 'alert', title: title.value, description: state.description,
            isDismissable: state.isDismissable, collapsible: state.collapsible,
          }, {
            ...(state.supportingContent == null ? {} : {default: () => state.supportingContent}),
            ...(state.endContentLabel == null ? {} : {
              'end-content': () => h(Button, {label: state.endContentLabel, variant: 'ghost'}),
            }),
          }),
        ]);
      },
    }),
  };
}

const error = {status: 'error', title: 'Upload failed', replacement: 'Connection failed'} as const;
const warning = {status: 'warning', title: 'Session expires soon', replacement: 'Session has expired'} as const;
const supportingContent = 'Save your work to keep your changes.';

const stories: readonly Fixture[] = [
  alertStory('BannerErrorAlertMounted', 'banner-error-alert-mounted', error),
  alertStory('BannerWarningAlertDismissible', 'banner-warning-alert-dismissible', {...warning, isDismissable: true}),
  alertStory('BannerWarningAlertCollapsible', 'banner-warning-alert-collapsible', {...warning, supportingContent}),
  alertStory('BannerWarningAlertOpen', 'banner-warning-alert-open', {...warning, supportingContent, collapsible: {defaultIsOpen: true}}),
  alertStory('BannerWarningAlertAlwaysVisible', 'banner-warning-alert-always-visible', {...warning, supportingContent, collapsible: false}),
  alertStory('BannerErrorAlertEndContent', 'banner-error-alert-end-content', {...error, endContentLabel: 'Retry'}),
  alertStory('BannerErrorAlertDescription', 'banner-error-alert-description', {...error, description: 'Check your network and try again.'}),
];

export default stories;
