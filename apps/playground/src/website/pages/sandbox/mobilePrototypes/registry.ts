import {defineAsyncComponent, type Component} from 'vue';

interface PrototypeImplementation {
  demo: Component;
  alternate?: boolean;
  analysis?: Component;
}

const overlay = defineAsyncComponent(() => import('./overlays/OverlayPrototype.vue'));
const analysis = defineAsyncComponent(() => import('./overlays/OverlayPrototypeAnalysis.vue'));
const field = defineAsyncComponent(() => import('./fields/FieldPrototype.vue'));
const enhancement = defineAsyncComponent(() => import('./PrototypeEnhancement.vue'));
const table = defineAsyncComponent(() => import('./tables/TablePrototype.vue'));

const implementations = new Map<string, PrototypeImplementation>([
  ['bottom-sheet', {demo: overlay, analysis}],
  ['drawer', {demo: overlay, analysis}],
  ['dialog', {demo: overlay}],
  ['layout-panel', {demo: overlay}],
  ['selector', {demo: field}],
  ['multiselector', {demo: field}],
  ['typeahead', {demo: field}],
  ['powersearch', {demo: field}],
  ['dateinput', {demo: field}],
  ['datetimeinput', {demo: field}],
  ['daterangeinput', {demo: field}],
  ['formlayout', {demo: field}],
  ['tokenizer', {demo: field}],
  ['popover', {demo: enhancement}],
  ['dropdownmenu', {demo: enhancement}],
  ['moremenu', {demo: enhancement}],
  ['contextmenu', {demo: enhancement}],
  ['hovercard', {demo: enhancement}],
  ['infotip', {demo: enhancement}],
  ['pagination', {demo: enhancement}],
  ['tooltip', {demo: enhancement}],
  ['table', {demo: table}],
  ['tablefilter', {demo: table, alternate: true}],
]);

export function findPrototype(id: string): PrototypeImplementation | undefined {
  return implementations.get(id);
}
