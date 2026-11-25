// Copyright (c) Meta Platforms, Inc. and affiliates.

import {h} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {pixel, type TableColumn} from '@syntrofic/core/Table';

export const rows = [
  {name: 'API Gateway', owner: 'Grace H.', status: 'Healthy', variant: 'success', latency: '42ms'},
  {name: 'Auth Service', owner: 'Alan T.', status: 'Degraded', variant: 'warning', latency: '310ms'},
  {name: 'Billing', owner: 'Ada L.', status: 'Down', variant: 'error', latency: '—'},
  {name: 'Search', owner: 'Radia P.', status: 'Healthy', variant: 'success', latency: '88ms'},
] as const;
type ServiceRow = (typeof rows)[number];

const regions = ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'] as const;
const requests = ['1.2M', '840K', '12K', '640K'] as const;
const errorRates = ['0.01%', '2.4%', '100%', '0.3%'] as const;
export const wideRows = rows.map((row, index) => ({
  ...row, region: regions[index], requests: requests[index], errorRate: errorRates[index],
}));

const statusColumn: TableColumn = {
  key: 'status', header: 'Status',
  renderCell(row) {
    const {status, variant} = row as ServiceRow;
    return h(Badge, {label: status, variant});
  },
};

export const tableColumns: TableColumn[] = [
  {key: 'name', header: 'Service'},
  {key: 'owner', header: 'Owner'},
  statusColumn,
  {key: 'latency', header: 'Latency', align: 'end'},
];

export const filterColumns: TableColumn[] = [
  {key: 'name', header: 'Service'},
  {...statusColumn, align: 'end'},
];

export const wideColumns: TableColumn[] = [
  {key: 'name', header: 'Service', width: pixel(150)},
  {key: 'region', header: 'Region', width: pixel(110)},
  {key: 'owner', header: 'Owner', width: pixel(110)},
  {...statusColumn, width: pixel(120)},
  {key: 'requests', header: 'Requests', width: pixel(110), align: 'end'},
  {key: 'latency', header: 'Latency', width: pixel(100), align: 'end'},
  {key: 'errorRate', header: 'Errors', width: pixel(90), align: 'end'},
];
