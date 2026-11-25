// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {writeFileSync} from 'node:fs';
import {docs} from '../../../../../../.reference/node_modules/@astryxdesign/cli/api/docs/docs.mjs';

const topics = ['color', 'spacing', 'typography', 'elevation', 'shape', 'motion'];
const result = {};
function collectSections(slots) {
  return (slots ?? []).flatMap(slot => slot.children.flatMap(child => child.kind === 'generic'
    ? child.sections ?? [] : collectSections(child.slots)));
}

for (const topic of topics) {
  const reply = await docs(topic);
  if (reply.type === 'docs.detail') {
    const {title, description, sections, tokenCategory} = reply.data;
    result[topic] = {title, description, sections, tokenCategory};
  } else if (reply.type === 'docs.node' && reply.data.kind === 'namespace') {
    const {data} = await docs(topic, undefined, {depth: 'all', detail: 'full'});
    result[topic] = {title: data.title, description: data.summary, sections: collectSections(data.slots)};
  } else {
    throw new Error(`Expected a full Foundation reference for ${topic}, received ${reply.type}.`);
  }
}

writeFileSync(new URL('./foundations.generated.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
