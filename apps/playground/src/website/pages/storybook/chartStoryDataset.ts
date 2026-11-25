// Copyright (c) Meta Platforms, Inc. and affiliates.
// The fixed Astryx Chart stories use Vega's CDN for JSON and CSV samples.
import {onMounted, onScopeDispose, ref, shallowRef} from 'vue';

const origin = 'https://cdn.jsdelivr.net/npm/vega-datasets@3/data';
const cache = new Map<string, Promise<unknown[]>>();

function parseCsv(source: string) {
  const [header, ...body] = source.trim().split('\n');
  if (!header) return [];
  const cells = (line: string) => line.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''));
  const keys = cells(header);
  return body.map(line => {
    const values = cells(line);
    return Object.fromEntries(keys.map((key, index) => {
      const value = values[index];
      const number = Number(value);
      return [key, value !== '' && !Number.isNaN(number) ? number : value];
    }));
  });
}

function loadDataset(name: string) {
  const previous = cache.get(name);
  if (previous) return previous;
  const request = fetch(`${origin}/${name}`).then(async response => {
    if (!response.ok) throw new Error(`Chart sample returned ${response.status}`);
    const data: unknown = name.endsWith('.csv') ? parseCsv(await response.text()) : await response.json();
    if (!Array.isArray(data)) throw new Error('The chart sample is not a data array.');
    return data;
  }).catch(error => {
    cache.delete(name);
    throw error;
  });
  cache.set(name, request);
  return request;
}

export function useChartStoryDataset<Row>(name: string) {
  const rows = shallowRef<Row[]>([]);
  const pending = ref(true);
  const failed = ref(false);
  let active = true;
  onMounted(async () => {
    try {
      const data = await loadDataset(name) as Row[];
      if (active) rows.value = data;
    } catch {
      if (active) failed.value = true;
    } finally {
      if (active) pending.value = false;
    }
  });
  onScopeDispose(() => { active = false; });
  return {rows, pending, failed};
}
