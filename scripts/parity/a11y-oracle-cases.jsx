// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Upstream React oracle renderers for the accessibility-tree comparison.
 * Each case mirrors the content of the matching Vue storybook fixture so the
 * same interaction script drives both sides into an equivalent state.
 *
 * This file is copied into the oracle Vite root at runtime and compiled by
 * the oracle dev server; it is never imported by Node directly.
 */

import React, {useState} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {AlertDialog} from '@astryxdesign/core/AlertDialog';
import {DropdownMenu} from '@astryxdesign/core/DropdownMenu';
import {Selector} from '@astryxdesign/core/Selector';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {Switch} from '@astryxdesign/core/Switch';
import {TabList, Tab} from '@astryxdesign/core/TabList';
import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {Card} from '@astryxdesign/core/Card';
import {Table, useTableSortable, useTableSortableState} from '@astryxdesign/core/Table';
import {Tooltip} from '@astryxdesign/core/Tooltip';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Layout, LayoutContent, LayoutFooter} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';
import {Divider} from '@astryxdesign/core/Divider';
import {Heading} from '@astryxdesign/core/Heading';
import {Section} from '@astryxdesign/core/Section';
import {HStack, VStack} from '@astryxdesign/core/Stack';

function ButtonPrimaryCase() {
  return <Button variant="primary" label="Primary Button"/>;
}

function DialogOpenCase() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button label="Open Modal" variant="secondary" onClick={() => setIsOpen(true)}/>
      <Dialog isOpen={isOpen} onOpenChange={open => setIsOpen(open)}>
        <Layout
          header={<DialogHeader title="Modal Title" onOpenChange={open => setIsOpen(open)}/>}
          footer={
            <LayoutFooter>
              <HStack gap={2} hAlign="end">
                <Button label="Cancel" variant="secondary" onClick={() => setIsOpen(false)}/>
                <Button label="Confirm" variant="primary" onClick={() => setIsOpen(false)}/>
              </HStack>
            </LayoutFooter>
          }
        >
          <LayoutContent>
            <Text>
              This is a modal using the native &lt;dialog&gt; element with Layout for structured content. Click outside or press Escape to close.
            </Text>
          </LayoutContent>
        </Layout>
      </Dialog>
    </>
  );
}

function AlertDialogOpenCase() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button label="Delete item" variant="destructive" onClick={() => setIsOpen(true)}/>
      <AlertDialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Delete item?"
        description="This action cannot be undone. The item and all its data will be permanently removed."
        actionLabel="Delete"
        onAction={() => setIsOpen(false)}
      />
    </>
  );
}

function DropdownMenuOpenCase() {
  return (
    <DropdownMenu
      button={{label: 'Actions'}}
      items={[
        {label: 'Edit', onClick: () => {}},
        {label: 'Duplicate', onClick: () => {}},
        {label: 'Delete', onClick: () => {}},
      ]}
    />
  );
}

function SelectorOpenCase() {
  const [value, setValue] = useState(undefined);
  return (
    <Selector
      label="Fruit"
      placeholder="Select a fruit..."
      options={['Apple', 'Banana', 'Orange', 'Mango', 'Pineapple']}
      value={value}
      onChange={next => setValue(next)}
    />
  );
}

function MultiSelectorSelectedCase() {
  const [value, setValue] = useState(['Role', 'Created']);
  return (
    <MultiSelector
      label="Columns"
      placeholder="Select columns..."
      options={['Name', 'Email', 'Role', 'Status', 'Created']}
      value={value}
      onChange={setValue}
    />
  );
}

function TextInputErrorCase() {
  const [value, setValue] = useState('invalid@');
  return (
    <TextInput
      label="Email"
      placeholder="Enter your email"
      value={value}
      onChange={setValue}
      status={{type: 'error', message: 'Please enter a valid email address'}}
    />
  );
}

function CheckboxStatesCase() {
  const [value, setValue] = useState(false);
  return (
    <CheckboxInput
      label="Accept terms and conditions"
      value={value}
      onChange={checked => setValue(checked)}
    />
  );
}

function RadioStatesCase() {
  // The Vue RadioList/Default fixture is args-controlled and starts with no
  // selection (the control's value is the empty string), so the oracle starts
  // from the same state.
  const [value, setValue] = useState('');
  return (
    <RadioList label="Notification preference" value={value} onChange={setValue}>
      <RadioListItem label="Email" value="email"/>
      <RadioListItem label="SMS" value="sms"/>
      <RadioListItem label="Push notification" value="push"/>
    </RadioList>
  );
}

function SwitchStatesCase() {
  // The Vue Switch/Default fixture play-replay toggles the switch on during
  // story replay, so the compared end state is checked.
  const [value, setValue] = useState(true);
  return (
    <Switch
      label="Enable notifications"
      value={value}
      onChange={checked => setValue(checked)}
    />
  );
}

function TabsCase() {
  const [value, setValue] = useState('home');
  return (
    <TabList value={value} onChange={setValue}>
      <Tab value="home" label="Home"/>
      <Tab value="projects" label="Projects"/>
      <Tab value="settings" label="Settings"/>
    </TabList>
  );
}

function CollapsibleCase() {
  return (
    <CollapsibleGroup type="single" defaultValue="general" chevronPosition="start">
      <VStack gap={2}>
        <Card>
          <Collapsible trigger="General Settings" value="general">
            <p>Configure your general preferences including language, timezone, and display options.</p>
          </Collapsible>
        </Card>
        <Card>
          <Collapsible trigger="Privacy Settings" value="privacy">
            <p>Manage who can see your profile, activity, and personal information.</p>
          </Collapsible>
        </Card>
        <Card>
          <Collapsible trigger="Notification Settings" value="notifications">
            <p>Choose which notifications you receive and how they are delivered.</p>
          </Collapsible>
        </Card>
      </VStack>
    </CollapsibleGroup>
  );
}

const employees = [
  {id: '1', name: 'Alice', email: 'alice@example.com', role: 'Engineer', age: 32},
  {id: '2', name: 'Bob', email: 'bob@example.com', role: 'Designer', age: 28},
  {id: '3', name: 'Charlie', email: 'charlie@example.com', role: 'Manager', age: 45},
  {id: '4', name: 'Diana', email: 'diana@example.com', role: 'Engineer', age: 37},
  {id: '5', name: 'Eve', email: 'eve@example.com', role: 'Admin', age: 29},
];

const tableColumns = [
  {key: 'name', header: 'Name', sortable: true},
  {key: 'email', header: 'Email', sortable: true},
  {key: 'role', header: 'Role', sortable: true},
  {key: 'age', header: 'Age', sortable: true},
];

function TableSortableCase() {
  const {sort, sortedData, sortConfig} = useTableSortableState({
    data: employees,
    defaultSort: [{sortKey: 'name', direction: 'ascending'}],
    allowUnsortedState: true,
  });
  const sortable = useTableSortable(sortConfig);
  const current = sort[0] ? `${sort[0].sortKey} ${sort[0].direction}` : 'none';
  return (
    <div style={{maxWidth: 700}}>
      <p style={{marginBottom: 8, fontSize: 14, color: 'var(--color-text-secondary)'}}>
        {`Click a column header to sort. Current: ${current}`}
      </p>
      <Table data={sortedData} columns={tableColumns} idKey="id" plugins={{sortable}}/>
    </div>
  );
}

function TooltipVisibleCase() {
  return (
    <div style={{display: 'flex', gap: 16}}>
      <Tooltip content="Above" placement="above">
        <Button label="Above">Above</Button>
      </Tooltip>
      <Tooltip content="Below" placement="below">
        <Button label="Below">Below</Button>
      </Tooltip>
      <Tooltip content="Start" placement="start">
        <Button label="Start">Start</Button>
      </Tooltip>
      <Tooltip content="End" placement="end">
        <Button label="End">End</Button>
      </Tooltip>
    </div>
  );
}

function BottomSheetOpenCase() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button label="Share page" onClick={() => setIsOpen(true)}/>
      <BottomSheet isOpen={isOpen} onOpenChange={setIsOpen} label="Share page" height="hug">
        <Section padding={4}>
          <VStack gap={4}>
            <Heading level={3}>Share page</Heading>
            <Text type="supporting" color="secondary">The sheet fits its content, up to 92% of the viewport.</Text>
            <Divider/>
            <Button label="Copy link"/>
            <Button label="Send in Messenger"/>
            <Button label="Save for later"/>
            <Button label="Done" onClick={() => setIsOpen(false)}/>
          </VStack>
        </Section>
      </BottomSheet>
    </>
  );
}

function DateInputCalendarCase() {
  const [value, setValue] = useState('2026-04-06');
  return (
    <DateInput
      label="Event date"
      placeholder="Select a date"
      hasClear
      value={value}
      onChange={setValue}
    />
  );
}

export const oracleCases = {
  'button-primary': ButtonPrimaryCase,
  'dialog-open': DialogOpenCase,
  'alert-dialog-open': AlertDialogOpenCase,
  'dropdown-menu-open': DropdownMenuOpenCase,
  'selector-open': SelectorOpenCase,
  'multi-selector-selected': MultiSelectorSelectedCase,
  'text-input-error': TextInputErrorCase,
  'checkbox-states': CheckboxStatesCase,
  'radio-states': RadioStatesCase,
  'switch-states': SwitchStatesCase,
  'tabs-default': TabsCase,
  'collapsible-group': CollapsibleCase,
  'table-sortable': TableSortableCase,
  'tooltip-visible': TooltipVisibleCase,
  'bottom-sheet-open': BottomSheetOpenCase,
  'date-input-calendar-open': DateInputCalendarCase,
};
