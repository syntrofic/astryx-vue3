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
import {Table} from '@astryxdesign/core/Table';
import {Tooltip} from '@astryxdesign/core/Tooltip';
import {BottomSheet} from '@astryxdesign/core/BottomSheet';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Layout, LayoutContent, LayoutFooter} from '@astryxdesign/core/Layout';
import {Text} from '@astryxdesign/core/Text';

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
              <Button label="Cancel" variant="secondary" onClick={() => setIsOpen(false)}/>
              <Button label="Confirm" variant="primary" onClick={() => setIsOpen(false)}/>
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
    <CollapsibleGroup type="single" defaultValue="general">
      <Collapsible trigger="General Settings" value="general">
        <Text>Configure your general preferences including language, timezone, and display options.</Text>
      </Collapsible>
      <Collapsible trigger="Privacy Settings" value="privacy">
        <Text>Manage who can see your profile, activity, and personal information.</Text>
      </Collapsible>
      <Collapsible trigger="Notification Settings" value="notifications">
        <Text>Choose which notifications you receive and how they are delivered.</Text>
      </Collapsible>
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
  return <Table data={employees} columns={tableColumns} idKey="id"/>;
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
      <Button label="Share page" variant="secondary" onClick={() => setIsOpen(true)}/>
      <BottomSheet isOpen={isOpen} onOpenChange={setIsOpen} label="Share page" height="hug">
        <Text>The sheet fits its content, up to 92% of the viewport.</Text>
        <div style={{display: 'flex', gap: 8, marginTop: 12}}>
          <Button label="Copy link" onClick={() => {}}/>
          <Button label="Send in Messenger" onClick={() => {}}/>
          <Button label="Save for later" onClick={() => {}}/>
        </div>
      </BottomSheet>
    </>
  );
}

function DateInputCalendarCase() {
  const [value, setValue] = useState('2026-04-06');
  return (
    <DateInput
      label="Event date"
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
