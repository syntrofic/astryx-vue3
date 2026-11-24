import { readFileSync } from 'node:fs'

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const catalog = read('../catalog/astryx-examples.json')
const metadata = read('./astryx-doc-metadata.json')
const collections = ['generated', 'chat-nav', 'inputs-data', 'display', 'overlays']
const previewRoot = '/docs/standard-design/examples/'
export const exampleSlug = name => name.replace(/(?<!^)[A-Z]/g, letter => '-' + letter).toLowerCase()

const manual = [
  ['Button', 'button', {
    ButtonFloating: 'floating', ButtonShowcase: 'showcase', ButtonSizeVariants: 'sizes',
    ButtonVariants: 'variants', ButtonWithEndSlot: 'end-slot', ButtonWithIcon: 'icon',
  }],
  ['TextInput', 'text-input', {
    TextInputIcon: 'icon', TextInputSearch: 'search', TextInputShowcase: 'showcase',
    TextInputSizes: 'sizes', TextInputStates: 'states', TextInputStatusVariant: 'status', TextInputTypes: 'types',
  }],
  ['Dialog', 'dialog', {
    DialogAdaptivePresentation: 'adaptive', DialogConfirmationDialog: 'confirmation', DialogFormDialog: 'form',
    DialogFullscreenDialog: 'fullscreen', DialogScrollingContent: 'scrolling', DialogShowcase: 'showcase', DialogWithSubtitle: 'subtitle',
  }],
  ['CheckboxInput', 'checkbox-input', { CheckboxInputIndeterminateState: 'indeterminate' }, 'controls'],
  ['FileInput', 'file-input', { FileInputBasic: 'basic', FileInputShowcase: 'showcase' }, 'controls'],
  ['AlertDialog', 'alert-dialog', { AlertDialogAsyncAction: 'async-action', AlertDialogDeleteConfirmation: 'delete-confirmation' }, 'controls'],
]

const manualBlocks = new Map(manual.flatMap(([group, family, variants, component = family]) => Object.entries(variants).map(([example, slug]) => [
  `${group}/${example}`,
  { file: `astryx/${component === 'controls' ? 'ControlExample.vue' : `${group}Example.vue`}`, variantProp: 'id',
    preview: { path: previewRoot + family + '/' + slug + '/', island: 'astryx-' + component, name: example, demo: example } },
])))

const mapped = new Map()
for (const collection of collections) {
  for (const [key, file] of Object.entries(read(`./astryx/${collection}.json`))) {
    const [group, name] = key.split('/')
    const path = previewRoot + exampleSlug(group) + '/' + exampleSlug(name) + '/'
    mapped.set(key, { file: `astryx/${collection}/${file}.vue`, variantProp: collection === 'generated' || collection === 'inputs-data' ? undefined : 'example',
      preview: { path, island: 'astryx-collection', name, demo: collection + '/' + file } })
  }
}
for (const [key, item] of manualBlocks) mapped.set(key, item)

const fallbackTitle = text => text.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
export const astryxBlocks = Object.entries(catalog.verified).map(([key, component]) => {
  const source = mapped.get(key)
  if (!source) throw new Error(`Missing local Astryx block port: ${key}`)
  const [group, example] = key.split('/')
  const doc = metadata.examples[key] ?? {}
  return {
    id: key,
    astryxBlock: true,
    name: doc.title ?? fallbackTitle(example),
    description: doc.description ?? `${example} example from the pinned Astryx ${group} collection.`,
    type: 'block',
    package: '@syntrofic/ui',
    component,
    group,
    example,
    variant: example,
    file: source.file,
    variantProp: source.variantProp,
    preview: source.preview,
    source: `packages/cli/assets/templates/blocks/components/${key}.tsx`,
    revision: catalog.revision,
  }
})

export function getAstryxBlock(id) {
  return astryxBlocks.find(entry => entry.id === id)
}
