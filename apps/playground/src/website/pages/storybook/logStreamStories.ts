// Copyright (c) Meta Platforms, Inc. and affiliates.
// Adapted from Lab/LogStream in Astryx Storybook v0.7.17 (MIT).
import {defineComponent, h, shallowRef, ref, type VNode} from 'vue';
import {Button, Card, Heading, HStack, StackItem, StatusDot, Text, VStack} from '@syntrofic/core';
import {LogStream, type LogEntry} from '@syntrofic/lab';
import type {Fixture} from './storyCatalog';

function detail(content: string) {
  return h('pre', {style: {
    margin: 0,
    fontFamily: 'var(--font-family-code)',
    fontSize: 'var(--font-size-sm)',
    lineHeight: 1.7,
    whiteSpace: 'pre-wrap',
  }}, content);
}

const buildEntries: LogEntry[] = [
  {id: 'b-01', timestamp: '12:04:16.002', level: 'info', source: 'build', message: 'Build machine: 4 cores, 8 GB RAM (iad1)'},
  {id: 'b-02', timestamp: '12:04:16.089', level: 'info', source: 'build', message: 'Cloning github.com/acme/astryx-console (branch: main)'},
  {id: 'b-03', timestamp: '12:04:18.021', level: 'info', source: 'stage', message: 'Install'},
  {id: 'b-04', timestamp: '12:04:18.144', level: 'info', source: 'install', message: '$ pnpm install --frozen-lockfile'},
  {id: 'b-05', timestamp: '12:04:23.348', level: 'info', source: 'build', message: '$ next build'},
  {id: 'b-06', timestamp: '12:04:38.207', level: 'warn', source: 'build', message: 'Compiled with warnings (1)',
    detail: detail('./app/logs/page.tsx\n42:9 Warning: "range" is assigned a value but never used.')},
  {id: 'b-07', timestamp: '12:04:45.201', level: 'info', source: 'deploy', message: 'Uploading build outputs (23.4 MB)'},
  {id: 'b-08', timestamp: '12:04:50.004', level: 'info', source: 'deploy', message: 'Build completed in 34s'},
];

const monitoringEntries: LogEntry[] = [
  {id: 'l-01', timestamp: '14:02:08.114', level: 'info', source: 'api-gateway', message: 'GET /v1/projects 200 in 42ms'},
  {id: 'l-02', timestamp: '14:02:08.371', level: 'debug', source: 'auth', message: 'token cache hit for key sess_7f31'},
  {id: 'l-03', timestamp: '14:02:09.243', level: 'warn', source: 'billing', message: 'upstream latency 1840ms exceeds 1500ms budget',
    detail: detail('{\n  "upstream": "payments.stripe",\n  "latencyMs": 1840,\n  "budgetMs": 1500,\n  "traceId": "tr_9c41b2"\n}')},
  {id: 'l-04', timestamp: '14:02:10.037', level: 'error', source: 'billing', message: 'charge failed: upstream returned 502',
    detail: detail('{\n  "error": "UpstreamBadGateway",\n  "attempt": 1,\n  "retryInMs": 400,\n  "invoice": "inv_20418"\n}')},
  {id: 'l-05', timestamp: '14:02:11.305', level: 'info', source: 'billing', message: 'charge succeeded for inv_20418 in 322ms'},
  {id: 'l-06', timestamp: '14:02:13.078', level: 'debug', source: 'api-gateway', message: 'route table reloaded (37 routes)'},
];

const liveScript: Omit<LogEntry, 'id'>[] = [
  {timestamp: '14:02:14.102', level: 'info', source: 'api-gateway', message: 'GET /v1/projects 200 in 38ms'},
  {timestamp: '14:02:15.310', level: 'debug', source: 'auth', message: 'token cache hit for key sess_9a02'},
  {timestamp: '14:02:17.708', level: 'warn', source: 'billing', message: 'webhook delivery slow: 2210ms to partner.acme'},
  {timestamp: '14:02:20.131', level: 'error', source: 'worker', message: 'job usage-rollup-0415 failed: table locked'},
];

function story(name: string, setup: () => () => VNode): Fixture {
  return {
    name,
    layout: 'centered',
    view: defineComponent({
      name: `LogStream${name}`,
      setup() {
        const render = setup();
        return () => h('div', {style: {width: '880px', padding: '32px'}}, [render()]);
      },
    }),
  };
}

const stories: readonly Fixture[] = [
  story('TerminalBuild', () => () => h(VStack, {gap: 2}, {default: () => [
    h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
      h(StatusDot, {variant: 'success', label: 'Ready'}),
      h(Heading, {level: 3}, {default: () => 'Build logs'}),
    ]}),
    h(LogStream, {entries: buildEntries, variant: 'terminal', maxHeight: 360, label: 'Build logs'}),
  ]})),
  story('MonitoringRows', () => () => h(Card, {padding: 4}, {
    default: () => h(VStack, {gap: 3}, {default: () => [
      h(VStack, {gap: 0}, {default: () => [
        h(Heading, {level: 3}, {default: () => 'Log results'}),
        h(Text, {type: 'supporting', color: 'secondary'}, {
          default: () => `${monitoringEntries.length} events indexed / env:prod / UTC`,
        }),
      ]}),
      h(LogStream, {entries: monitoringEntries, maxHeight: 360, label: 'Log results stream'}),
    ]}),
  })),
  story('ControlledFollow', () => {
    const entries = shallowRef(monitoringEntries);
    const following = ref(true);
    function appendEntry() {
      const index = entries.value.length - monitoringEntries.length;
      const next = liveScript[index];
      if (!next) return;
      entries.value = [...entries.value, {...next, id: `live-${index}`}];
      following.value = true;
    }
    function reset() {
      entries.value = monitoringEntries;
      following.value = true;
    }
    return () => h(VStack, {gap: 3}, {default: () => [
      h(HStack, {gap: 2, vAlign: 'center'}, {default: () => [
        h(StatusDot, {
          variant: following.value ? 'success' : 'neutral',
          label: following.value ? 'Following latest' : 'Not following',
          isPulsing: following.value,
        }),
        h(StackItem, {size: 'fill'}, {
          default: () => h(Text, {type: 'supporting', color: 'secondary'}, {default: () => `${entries.value.length} rows`}),
        }),
        h(Button, {
          label: 'Append line', variant: 'secondary', onClick: appendEntry,
          isDisabled: entries.value.length >= monitoringEntries.length + liveScript.length,
        }),
        h(Button, {label: 'Reset', variant: 'ghost', onClick: reset}),
      ]}),
      h(LogStream, {
        entries: entries.value,
        maxHeight: 320,
        isFollowing: following.value,
        onFollowChange: (next: boolean) => {following.value = next;},
        label: 'Live log stream',
      }),
    ]});
  }),
];

export default stories;
