<script setup lang="ts">
import {h, ref} from 'vue';
import {Button} from '@syntrofic/core/Button';
import {Icon} from '@syntrofic/core/Icon';
import {NumberInput} from '@syntrofic/core/NumberInput';
import {SegmentedControl, SegmentedControlItem} from '@syntrofic/core/SegmentedControl';
import {Selector} from '@syntrofic/core/Selector';
import {Slider} from '@syntrofic/core/Slider';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Text} from '@syntrofic/core/Text';
import {TextInput} from '@syntrofic/core/TextInput';
import {TextArea} from '@syntrofic/core/TextArea';
import {Thumbnail} from '@syntrofic/core/Thumbnail';
import CanvasColor from './CanvasColor.vue';
import {
  AlignBottomIcon, AlignCenterIcon, AlignEndIcon, AlignJustifyIcon, AlignMiddleIcon, AlignStartIcon,
  AlignTopIcon, AngleIcon, axisIcons, CloseIcon, CornerRadiusIcon, FlipHorizontalIcon, FlipVerticalIcon, ItalicIcon, LowercaseIcon,
  PaddingHorizontalIcon, PaddingPerSideIcon, PaddingVerticalIcon, RadiusPerCornerIcon, RemoveIcon,
  RotateCounterclockwiseIcon, RotateIcon, StrikethroughIcon, TextCaseIcon, TextRegularIcon, UnderlineIcon, UppercaseIcon,
} from './canvasIcons';
import {FILTERS, FONT_OPTIONS, NO_FILTERS, NO_SHADOW, PHOTO_LAYER_SRC, WEIGHT_OPTIONS, type Filters, type Layer, type Shadow} from './canvasData';

const props = defineProps<{layer: Layer}>();
const emit = defineEmits<{patch: [patch: Partial<Layer>]; demo: [body: string, id: string]}>();
const source = ref<HTMLInputElement | null>(null);
const imageName = ref('Image');

const padding = [{key: 'paddingInline', label: 'Horizontal padding'}, {key: 'paddingBlock', label: 'Vertical padding'}] as const;
const dimensions = [
  {label: 'Position', fields: [{key: 'x', label: 'Horizontal position'}, {key: 'y', label: 'Vertical position'}]},
  {label: 'Size', fields: [{key: 'width', label: 'Width'}, {key: 'height', label: 'Height'}]},
] as const;
const typography = [
  {key: 'size', label: 'Size'},
  {key: 'line', label: 'Line'},
  {key: 'tracking', label: 'Spacing'},
] as const;
const shadowFields = [
  {key: 'x', label: 'X'}, {key: 'y', label: 'Y'}, {key: 'blur', label: 'Blur'}, {key: 'spread', label: 'Spread'},
] as const;
const choices = [
  {key: 'family', label: 'Font family', options: FONT_OPTIONS},
  {key: 'weight', label: 'Weight', options: WEIGHT_OPTIONS},
] as const;
const textControls = [
  {key: 'alignX', title: 'Align', label: 'Horizontal alignment', options: [
    {value: 'start', label: 'Align left', icon: AlignStartIcon},
    {value: 'center', label: 'Align centre', icon: AlignCenterIcon},
    {value: 'end', label: 'Align right', icon: AlignEndIcon},
    {value: 'justify', label: 'Justify', icon: AlignJustifyIcon},
  ]},
  {key: 'alignY', title: 'Align', label: 'Vertical alignment', options: [
    {value: 'start', label: 'Align top', icon: AlignTopIcon},
    {value: 'center', label: 'Align middle', icon: AlignMiddleIcon},
    {value: 'end', label: 'Align bottom', icon: AlignBottomIcon},
  ]},
  {key: 'isItalic', title: 'Style', label: 'Font style', options: [
    {value: 'normal', label: 'Regular', icon: TextRegularIcon},
    {value: 'italic', label: 'Italic', icon: ItalicIcon},
  ]},
  {key: 'decoration', title: 'Decoration', label: 'Text decoration', options: [
    {value: 'none', label: 'No decoration', icon: TextCaseIcon},
    {value: 'underline', label: 'Underline', icon: UnderlineIcon},
    {value: 'line-through', label: 'Strikethrough', icon: StrikethroughIcon},
  ]},
  {key: 'transform', title: 'Transform', label: 'Text transform', options: [
    {value: 'none', label: 'As typed', icon: RemoveIcon},
    {value: 'capitalize', label: 'Capitalise', icon: TextCaseIcon},
    {value: 'uppercase', label: 'Uppercase', icon: UppercaseIcon},
    {value: 'lowercase', label: 'Lowercase', icon: LowercaseIcon},
  ]},
] as const;

function setTextControl(control: (typeof textControls)[number], value: string | null): void {
  const option = control.options.find(entry => entry.value === value);
  if (!option) return;
  if (control.key === 'isItalic') setLayerValue('isItalic', value === 'italic');
  else setLayerValue(control.key, option.value as Layer[typeof control.key]);
}

function setLayerValue<K extends keyof Layer>(key: K, value: Layer[K]): void {
  emit('patch', {[key]: value} as Partial<Layer>);
}

function setNumber(key: keyof Layer, value: number | null): void {
  if (value !== null) setLayerValue(key, value);
}

function setShadow(kind: 'shadow' | 'textShadow', patch: Partial<Shadow>): void {
  setLayerValue(kind, {...(props.layer[kind] ?? NO_SHADOW), ...patch});
}

function setFilter(key: keyof Filters, value: unknown): void {
  if (typeof value !== 'number') return;
  setLayerValue('filters', {...(props.layer.filters ?? NO_FILTERS), [key]: value});
}

function chooseFile(): void {
  const file = source.value?.files?.[0];
  if (file) imageName.value = file.name;
}
</script>

<template>
  <VStack class="canvas-inspector" :gap="0">
    <section class="canvas-inspector__section">
      <Text type="label" weight="semibold">Layout</Text>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Padding</Text>
        <div class="canvas-inspector__fields canvas-inspector__fields--with-action">
          <NumberInput
            v-for="field in padding" :key="field.key" :label="field.label"
            :value="layer[field.key]" :min="0" size="sm" is-label-hidden :is-wheel-enabled="false"
            :start-icon="h(Icon, {icon: field.key === 'paddingInline' ? PaddingHorizontalIcon : PaddingVerticalIcon, size: 'sm'})"
            @change="value => setNumber(field.key, value)" />
          <Button label="Set padding per side" tooltip="Per side" size="sm" variant="ghost" is-icon-only
            @click="emit('demo', 'Demo: padding fields for each side would open here', 'set-padding-per-side')">
            <template #icon><Icon :icon="PaddingPerSideIcon" size="sm" /></template>
          </Button>
        </div>
      </div>
    </section>
    <section class="canvas-inspector__section">
      <Text type="label" weight="semibold">Layer</Text>
      <div v-for="group in dimensions" :key="group.label" class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">{{ group.label }}</Text>
        <div class="canvas-inspector__fields">
          <NumberInput
            v-for="field in group.fields" :key="field.key" :label="field.label" :value="layer[field.key]"
            :start-icon="h(Icon, {icon: axisIcons[field.key], size: 'sm'})"
            size="sm" is-label-hidden :is-wheel-enabled="false"
            @change="value => setNumber(field.key, value)" />
        </div>
      </div>
    </section>
    <section class="canvas-inspector__section">
      <Text type="label" weight="semibold">Styles</Text>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Radius</Text>
        <HStack :gap="1">
          <NumberInput label="Corner radius" is-label-hidden size="sm" :min="0" :value="layer.radius"
            :start-icon="h(Icon, {icon: CornerRadiusIcon, size: 'sm'})"
            :is-wheel-enabled="false" @change="value => setNumber('radius', value)" />
          <Button label="Set radius per corner" tooltip="Per corner" size="sm" variant="ghost" is-icon-only
            @click="emit('demo', 'Demo: radius fields for each corner would open here', 'set-radius-per-corner')">
            <template #icon><Icon :icon="RadiusPerCornerIcon" size="sm" /></template>
          </Button>
        </HStack>
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Border</Text>
        <CanvasColor label="Border" :value="layer.border" placeholder="Add…"
          @change="value => setLayerValue('border', value)" @clear="setLayerValue('border', undefined)" />
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Shadow</Text>
        <CanvasColor label="Box shadow" :value="layer.shadow?.color" placeholder="Add…"
          @change="color => setShadow('shadow', {color})" @clear="setLayerValue('shadow', undefined)">
          <div class="canvas-inspector__fields canvas-inspector__shadow">
            <NumberInput
              v-for="field in shadowFields" :key="field.key" :label="field.label"
              size="sm" :value="(layer.shadow ?? NO_SHADOW)[field.key]" :is-wheel-enabled="false"
              @change="value => { if (value !== null) setShadow('shadow', {[field.key]: value}) }" />
          </div>
        </CanvasColor>
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Fill</Text>
        <CanvasColor label="Fill" :value="layer.fill" placeholder="Add…"
          @change="value => setLayerValue('fill', value)" @clear="setLayerValue('fill', undefined)" />
      </div>
    </section>
    <section class="canvas-inspector__section">
      <Text type="label" weight="semibold">Transforms</Text>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Rotate</Text>
        <HStack :gap="1">
          <NumberInput label="Rotation" is-label-hidden size="sm" :value="layer.rotation" :is-wheel-enabled="false"
            :start-icon="h(Icon, {icon: AngleIcon, size: 'sm'})" @change="value => setNumber('rotation', value)" />
          <Button label="Rotate counterclockwise" tooltip="−90°" variant="ghost" size="sm" is-icon-only
            @click="setLayerValue('rotation', (layer.rotation + 270) % 360)">
            <template #icon><Icon :icon="RotateCounterclockwiseIcon" size="sm" /></template>
          </Button>
          <Button label="Rotate clockwise" tooltip="+90°" variant="ghost" size="sm" is-icon-only
            @click="setLayerValue('rotation', (layer.rotation + 90) % 360)">
            <template #icon><Icon :icon="RotateIcon" size="sm" /></template>
          </Button>
        </HStack>
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Flip</Text>
        <HStack :gap="1" h-align="end">
          <Button label="Flip horizontally" tooltip="Flip horizontally" size="sm" variant="ghost" is-icon-only
            @click="emit('demo', 'Demo: the layer would flip horizontally here', 'flip-horizontally')">
            <template #icon><Icon :icon="FlipHorizontalIcon" size="sm" /></template>
          </Button>
          <Button label="Flip vertically" tooltip="Flip vertically" size="sm" variant="ghost" is-icon-only
            @click="emit('demo', 'Demo: the layer would flip vertically here', 'flip-vertically')">
            <template #icon><Icon :icon="FlipVerticalIcon" size="sm" /></template>
          </Button>
        </HStack>
      </div>
    </section>
    <section v-if="layer.kind === 'text'" class="canvas-inspector__section">
      <Text type="label" weight="semibold">Text</Text>
      <TextArea label="Content" is-label-hidden size="sm" :rows="2" :value="layer.content"
        @change="value => setLayerValue('content', value)" />
      <div v-for="choice in choices" :key="choice.key" class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">{{ choice.label }}</Text>
        <Selector :label="choice.label" is-label-hidden size="sm" :options="[...choice.options]"
          :value="layer[choice.key]" @change="value => { if (typeof value === 'string') setLayerValue(choice.key, value) }" />
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Color</Text>
        <CanvasColor label="Text colour" :value="layer.color" is-clear-hidden @change="value => setLayerValue('color', value)" />
      </div>
      <div v-for="field in typography" :key="field.key" class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">{{ field.label }}</Text>
        <NumberInput :label="field.label" is-label-hidden size="sm" has-number-steppers
          :value="layer[field.key] ?? (field.key === 'line' ? 100 : 0)"
          :is-wheel-enabled="false" @change="value => setNumber(field.key, value)" />
      </div>
      <div v-for="control in textControls" :key="control.key" class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">{{ control.title }}</Text>
        <SegmentedControl :label="control.label" size="sm" layout="fill"
          :value="control.key === 'isItalic'
            ? (layer.isItalic ? 'italic' : 'normal')
            : layer[control.key] ?? control.options[0].value"
          @change="value => setTextControl(control, value)">
          <SegmentedControlItem v-for="option in control.options" :key="option.value"
            :value="option.value" :label="option.label" is-label-hidden>
            <template #icon><Icon :icon="option.icon" size="sm" /></template>
          </SegmentedControlItem>
        </SegmentedControl>
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Shadow</Text>
        <CanvasColor label="Text shadow" :value="layer.textShadow?.color" placeholder="Add…"
          @change="color => setShadow('textShadow', {color})" @clear="setLayerValue('textShadow', undefined)">
          <div class="canvas-inspector__fields canvas-inspector__shadow">
            <NumberInput
              v-for="field in shadowFields.slice(0, 3)" :key="field.key" :label="field.label"
              size="sm" :value="(layer.textShadow ?? NO_SHADOW)[field.key]" :is-wheel-enabled="false"
              @change="value => { if (value !== null) setShadow('textShadow', {[field.key]: value}) }" />
          </div>
        </CanvasColor>
      </div>
      <div class="canvas-inspector__row">
        <Text type="label" color="secondary" :max-lines="1">Stroke</Text>
        <HStack :gap="1">
          <NumberInput label="Text stroke" is-label-hidden size="sm" :value="layer.stroke ?? 0"
            :is-wheel-enabled="false" @change="value => setNumber('stroke', value)" />
          <Button label="Clear stroke" tooltip="Clear" size="sm" variant="ghost" is-icon-only
            :is-disabled="!layer.stroke" @click="setLayerValue('stroke', 0)">
            <template #icon><Icon :icon="CloseIcon" size="sm" /></template>
          </Button>
        </HStack>
      </div>
    </section>
    <template v-else>
      <section class="canvas-inspector__section">
        <Text type="label" weight="semibold">Image</Text>
        <div class="canvas-inspector__row">
          <Text type="label" color="secondary" :max-lines="1">Edit</Text>
          <HStack :gap="1">
            <TextInput label="Image source" is-label-hidden size="sm" is-read-only :value="imageName" />
            <input ref="source" type="file" accept="image/*" hidden @change="chooseFile" />
            <Thumbnail :src="PHOTO_LAYER_SRC" :alt="`Current image, ${imageName}`" label="Replace image"
              :style="{width: 'var(--spacing-7)', aspectRatio: '1'}" @click="source?.click()" />
          </HStack>
        </div>
        <div class="canvas-inspector__row">
          <Text type="label" color="secondary" :max-lines="1">Fit</Text>
          <Selector label="Image fit" is-label-hidden size="sm" :options="['Cover', 'Contain', 'Fill']"
            :value="layer.fit ?? 'Cover'" @change="value => { if (typeof value === 'string') setLayerValue('fit', value) }" />
        </div>
      </section>
      <section class="canvas-inspector__section">
        <Text type="label" weight="semibold">Filters</Text>
        <div v-for="filter in FILTERS" :key="filter.key" class="canvas-inspector__row">
          <Text type="label" color="secondary" :max-lines="1">{{ filter.label }}</Text>
          <div class="canvas-inspector__filter">
            <Slider :label="`${filter.label} slider`" is-label-hidden :min="0" :max="filter.max" value-display="none"
              :value="(layer.filters ?? NO_FILTERS)[filter.key]"
              @change="value => setFilter(filter.key, value)" />
            <NumberInput :label="filter.label" is-label-hidden size="sm" :min="0" :max="filter.max"
              :value="(layer.filters ?? NO_FILTERS)[filter.key]" :is-wheel-enabled="false"
              @change="value => setFilter(filter.key, value)" />
          </div>
        </div>
      </section>
    </template>
  </VStack>
</template>

<style scoped>
.canvas-inspector__section {
  display: grid;
  gap: var(--spacing-3);
  padding: var(--spacing-3);
  border-block-end: 1px solid var(--color-border);
}

.canvas-inspector__row {
  display: grid;
  grid-template-columns: 80px minmax(0, 1fr);
  align-items: center;
  gap: var(--spacing-2);
}

.canvas-inspector__fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-1);
}

.canvas-inspector__fields--with-action {
  grid-template-columns: repeat(2, minmax(0, 1fr)) auto;
}

.canvas-inspector__filter {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 64px;
  align-items: center;
  gap: var(--spacing-1);
}

.canvas-inspector__shadow {
  margin-block-start: var(--spacing-3);
}

</style>
