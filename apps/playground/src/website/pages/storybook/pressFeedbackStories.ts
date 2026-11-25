// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, ref, type VNodeChild} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {CheckboxInput} from '@syntrofic/core/CheckboxInput';
import {ClickableCard} from '@syntrofic/core/ClickableCard';
import {Collapsible} from '@syntrofic/core/Collapsible';
import {DropdownMenu, DropdownMenuItem} from '@syntrofic/core/DropdownMenu';
import {Item} from '@syntrofic/core/Item';
import {Link} from '@syntrofic/core/Link';
import {RadioList, RadioListItem} from '@syntrofic/core/RadioList';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@syntrofic/core/SegmentedControl';
import {Switch} from '@syntrofic/core/Switch';
import {Tab, TabList} from '@syntrofic/core/TabList';
import {Text} from '@syntrofic/core/Text';
import {VStack} from '@syntrofic/core/Layout';
import type {Fixture} from './storyCatalog';

function storyView(render: () => VNodeChild) {
  return defineComponent({setup: () => render});
}

const renderButtons = () =>
  h(
    VStack,
    {gap: 3},
    {
      default: () => [
        h(Button, {label: 'Primary', variant: 'primary'}),
        h(Button, {label: 'Secondary', variant: 'secondary'}),
        h(Button, {label: 'Ghost', variant: 'ghost'}),
        h(Button, {label: 'Destructive', variant: 'destructive'}),
        h(Button, {label: 'Disabled — never presses', isDisabled: true}),
      ],
    },
  );

const renderRows = () =>
  h(
    VStack,
    {gap: 4},
    {
      default: () => [
        h(
          'div',
          {
            style: {
              height: '220px',
              overflowY: 'auto',
              border: '1px solid transparent',
            },
          },
          [
            Array.from({length: 24}, (_, index) =>
              h(Item, {
                key: index,
                label: `Conversation ${index + 1}`,
                description: 'Press and hold, or scroll past',
                onClick: () => {},
              }),
            ),
          ],
        ),
        h(
          DropdownMenu,
          {button: {label: 'Menu'}},
          {
            default: () => [
              h(DropdownMenuItem, {label: 'Rename', onClick: () => {}}),
              h(DropdownMenuItem, {label: 'Duplicate', onClick: () => {}}),
              h(DropdownMenuItem, {
                label: 'Delete',
                variant: 'destructive',
                onClick: () => {},
              }),
            ],
          },
        ),
        h(
          ClickableCard,
          {label: 'A clickable card', onClick: () => {}},
          {
            default: () => [
              h(Text, null, {
                default: () => ['A clickable card: press and hold'],
              }),
            ],
          },
        ),
      ],
    },
  );

const ControlsView = defineComponent({
  setup() {
    const on = ref(false);
    const setOn = (value: typeof on.value) => {
      on.value = value;
    };
    const checked = ref<boolean | 'indeterminate'>(false);
    const setChecked = (value: typeof checked.value) => {
      checked.value = value;
    };
    const radio = ref('email');
    const setRadio = (value: typeof radio.value) => {
      radio.value = value;
    };
    const segment = ref('grid');
    const setSegment = (value: typeof segment.value) => {
      segment.value = value;
    };
    const tab = ref('home');
    const setTab = (value: typeof tab.value) => {
      tab.value = value;
    };
    return () => {
      return h(
        VStack,
        {gap: 4},
        {
          default: () => [
            h(Switch, {
              label: 'Notifications',
              value: on.value,
              onChange: setOn,
            }),
            h(CheckboxInput, {
              label: 'Accept terms',
              value: checked.value,
              onChange: setChecked,
            }),
            h(
              RadioList,
              {label: 'Channel', value: radio.value, onChange: setRadio},
              {
                default: () => [
                  h(RadioListItem, {label: 'Email', value: 'email'}),
                  h(RadioListItem, {label: 'SMS', value: 'sms'}),
                ],
              },
            ),
            h(
              SegmentedControl,
              {value: segment.value, onChange: setSegment, label: 'View'},
              {
                default: () => [
                  h(SegmentedControlItem, {value: 'grid', label: 'Grid'}),
                  h(SegmentedControlItem, {value: 'list', label: 'List'}),
                ],
              },
            ),
            h(
              TabList,
              {value: tab.value, onChange: setTab},
              {
                default: () => [
                  h(Tab, {value: 'home', label: 'Home'}),
                  h(Tab, {value: 'settings', label: 'Settings'}),
                ],
              },
            ),
            h(Text, null, {
              default: () => [
                'Read the',
                ' ',
                h(
                  Link,
                  {
                    href: '#docs',
                    onClick: (e: MouseEvent) => e.preventDefault(),
                  },
                  {default: () => ['documentation']},
                ),
                '.',
              ],
            }),
            h(
              Collapsible,
              {trigger: 'Details'},
              {
                default: () => [
                  h(Text, null, {default: () => ['The trigger row presses.']}),
                ],
              },
            ),
          ],
        },
      );
    };
  },
});

const renderButtonsInScroller = () =>
  h(
    'div',
    {
      'data-testid': 'button-scroller',
      style: {
        height: '240px',
        overflowY: 'auto',
        border: '1px solid transparent',
      },
    },
    [
      h(
        VStack,
        {gap: 3},
        {
          default: () => [
            Array.from({length: 16}, (_, index) =>
              h(Button, {
                key: index,
                label: `Action ${index + 1}`,
                variant: 'secondary',
                onClick: () => {},
              }),
            ),
          ],
        },
      ),
    ],
  );

const stories: readonly Fixture[] = [
  {name: 'Buttons', layout: 'padded', view: storyView(renderButtons)},
  {name: 'Rows', layout: 'padded', view: storyView(renderRows)},
  {name: 'Controls', layout: 'padded', view: ControlsView},
  {
    name: 'ButtonsInScroller',
    layout: 'padded',
    view: storyView(renderButtonsInScroller),
  },
];
export default stories;
