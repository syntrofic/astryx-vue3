// Copyright (c) Meta Platforms, Inc. and affiliates.
import {pixel, proportional, useTableRowStatus, type TableColumn, type UseTableRowStatusConfig} from '@syntrofic/core/Table';
import type {Fixture} from './storyCatalog';
import {story, table} from './tableSatelliteStoryHelpers';

const jobs = [
  {id: 'j1', name: 'build-core', owner: 'Ava', state: 'failed'},
  {id: 'j2', name: 'lint', owner: 'Liam', state: 'running'},
  {id: 'j3', name: 'unit-tests', owner: 'Zoe', state: 'succeeded'},
  {id: 'j4', name: 'docsite-deploy', owner: 'Max', state: 'queued'},
  {id: 'j5', name: 'smoke-test', owner: 'Mia', state: 'succeeded'},
  {id: 'j6', name: 'snapshot-review', owner: 'Noah', state: 'needsAttention'},
];
type Job = typeof jobs[number];

const columns: TableColumn<Job>[] = [
  {key: 'name', header: 'Job', width: proportional(2)},
  {key: 'owner', header: 'Owner', width: pixel(120)},
  {key: 'state', header: 'State', width: pixel(120)},
];

function example(name: string, getStatus: UseTableRowStatusConfig<Job>['getStatus']) {
  return story(name, () => {
    const rowStatus = useTableRowStatus<Job>({getStatus});
    return () => table(jobs, columns, {rowStatus}, {hasHover: true});
  });
}

const fixtures: readonly Fixture[] = [
  example('Default', job => {
    switch (job.state) {
      case 'failed': return {status: 'error', label: 'Failed'};
      case 'running': return {color: 'warning', icon: 'clock', label: 'Running'};
      case 'queued': return {color: 'gray', label: 'Queued'};
      case 'succeeded': return {status: 'success', label: 'Succeeded'};
      default: return {status: 'warning', label: 'Needs attention'};
    }
  }),
  example('CustomMarkers', job => {
    switch (job.state) {
      case 'failed': return {color: 'error', label: 'Error-colored dot'};
      case 'running': return {color: 'warning', icon: 'clock', label: 'Warning-colored clock'};
      case 'succeeded': return {color: 'success', icon: 'check', label: 'Success-colored check'};
      default: return {color: '#64748b', label: 'Custom gray dot'};
    }
  }),
];

export default fixtures;
