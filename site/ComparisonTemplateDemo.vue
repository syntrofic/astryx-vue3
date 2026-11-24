<script setup lang="ts">
// Ported from Astryx at 00c318190. Copyright (c) Meta Platforms, Inc. and affiliates. MIT.
import { ref } from 'vue'
import { SComparisonMatrix, SHeading, SIcon, SProgressBar, SStack, STooltip, type ComparisonCandidate, type ComparisonGroup } from '../src'
import data from './astryx-identity-data.json'

const source = data['table-comparison']
const selected = ref([...source.DEFAULT_SLOTS])
const modalities = [
  { id: 'text', name: 'Text', icon: 'template:bars-3-bottom-left' }, { id: 'image', name: 'Image', icon: 'template:photo' },
  { id: 'audio', name: 'Audio', icon: 'template:speaker-wave' }, { id: 'video', name: 'Video', icon: 'template:video-camera' },
  { id: 'document', name: 'Document', icon: 'template:document-text' },
]
const candidates: ComparisonCandidate[] = source.MODELS.map(model => ({
  id: model.id, label: model.name, description: model.provider,
  values: { ...model, inputModalities: model.inputModalities.join(', '), outputModalities: model.outputModalities.join(', '),
    blendedPrice: (model.inputPrice * 3 + model.outputPrice) / 4 },
}))
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 3 })
const compactTokens = (value: string | number | boolean) => compact.format(Number(value)) + ' tokens'
const price = (value: unknown) => money.format(Number(value)) + ' /1M'
const groups: ComparisonGroup[] = [
  { id: 'Overview', label: 'Overview', criteria: [
    { id: 'provider', title: 'Provider' }, { id: 'context', title: 'Context window', direction: 'higher', format: compactTokens },
    { id: 'maxOutput', title: 'Max output', direction: 'higher', format: compactTokens }, { id: 'cutoff', title: 'Knowledge cutoff' },
    { id: 'inputModalities', title: 'Input modalities' }, { id: 'outputModalities', title: 'Output modalities' }, { id: 'hasOpenWeights', title: 'Open weights' },
  ] },
  { id: 'Pricing', label: 'Pricing', criteria: [
    { id: 'inputPrice', title: 'Input', direction: 'lower', format: price }, { id: 'outputPrice', title: 'Output', direction: 'lower', format: price },
    { id: 'cachedPrice', title: 'Cached input', direction: 'lower', format: price }, { id: 'blendedPrice', title: 'Blended (3:1)', direction: 'lower', format: price },
  ] },
  { id: 'Performance', label: 'Performance', criteria: [
    { id: 'speed', title: 'Output speed', direction: 'higher', format: value => decimal.format(Number(value)) + ' tok/s' },
    { id: 'latency', title: 'Time to first token', direction: 'lower', format: value => decimal.format(Number(value)) + ' sec' },
  ] },
  { id: 'Availability', label: 'Availability', criteria: [{ id: 'uptime', title: 'Uptime (30d)' }] },
  { id: 'Benchmarks', label: 'Benchmarks', criteria: [
    { id: 'mmlu', title: 'MMLU-Pro', direction: 'higher' }, { id: 'humanEval', title: 'HumanEval', direction: 'higher' },
    { id: 'math', title: 'MATH', direction: 'higher' },
  ] },
  { id: 'Limits', label: 'Limits', criteria: [
    { id: 'rateLimit', title: 'Rate limit', direction: 'higher', format: value => decimal.format(Number(value)) + ' /min' },
    { id: 'hasStreaming', title: 'Streaming' }, { id: 'hasTools', title: 'Function calling' }, { id: 'hasFineTuning', title: 'Fine-tuning' },
  ] },
]
const result = (item: ComparisonCandidate, key: string) => item.values[key]
const uptime = source.uptime as Record<string, number[]>
function dayLabel(index: number) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(new Date(Date.UTC(2026, 8, index - 22)))
}
</script>

<template>
  <SStack direction="vertical" :gap="16">
    <SHeading :level="1">Compare models</SHeading>
    <SComparisonMatrix v-model="selected" label="Compare models" :candidates="candidates" :groups="groups" :min-candidates="2" :max-candidates="5"
      :labels="{ criterion: 'Specification', add: 'Available models', addAction: 'Add model', swap: 'Change model', enableBest: 'Highlight best' }">
      <template #cell="{ candidate, criterion, best }">
        <SStack v-if="criterion.id === 'inputModalities' || criterion.id === 'outputModalities'" direction="horizontal" :gap="6"
          :aria-label="String(result(candidate, criterion.id))" role="img">
          <SIcon v-for="modality in modalities" :key="modality.id" :name="modality.icon" size="sm"
            :color="String(result(candidate, criterion.id)).split(', ').includes(modality.id) ? 'primary' : 'disabled'" />
        </SStack>
        <div v-else-if="criterion.id === 'uptime'" class="comparison-uptime">
          <STooltip v-for="(value, index) in uptime[candidate.id]" :key="index" :text="dayLabel(index) + ' · ' + value.toFixed(2) + '%'" side="top">
            <template #trigger>
              <span tabindex="0" class="comparison-uptime__bar" :aria-label="dayLabel(index) + ' · ' + value.toFixed(2) + '%'"
                :data-status="value < 99 ? 'outage' : value < 99.95 ? 'degraded' : 'operational'" />
            </template>
          </STooltip>
        </div>
        <SProgressBar v-else-if="['mmlu', 'humanEval', 'math'].includes(criterion.id)" :value="Number(result(candidate, criterion.id))"
          :format-value="value => decimal.format(value)" :tone="best ? 'success' : 'neutral'" size="sm" show-value :aria-label="criterion.title" />
        <template v-else-if="typeof result(candidate, criterion.id) === 'boolean'">
          <SIcon v-if="result(candidate, criterion.id)" name="check" label="Yes" color="success" size="sm" />
          <span v-else aria-label="No">—</span>
        </template>
        <template v-else>{{ result(candidate, criterion.id) != null
          ? criterion.format?.(result(candidate, criterion.id)!) ?? result(candidate, criterion.id) : '—' }}</template>
      </template>
    </SComparisonMatrix>
  </SStack>
</template>

<style scoped>
.comparison-uptime { display: flex; min-width: 180px; gap: 2px; }
.comparison-uptime__bar {
  display: block; flex: 1; min-width: 2px; height: 28px; border-radius: 2px;
  background: var(--sy-astryx-color-data-categorical-green);
}
.comparison-uptime__bar[data-status='outage'] { background: var(--sy-astryx-color-data-categorical-red); }
.comparison-uptime__bar[data-status='degraded'] { background: var(--sy-astryx-color-data-categorical-orange); }
</style>
