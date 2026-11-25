<script setup lang="ts">
// Adapted from Astryx Sandbox v0.7.17 (MIT), © Meta Platforms, Inc. and affiliates.
import {computed, ref, shallowRef} from 'vue';
import {Badge} from '@syntrofic/core/Badge';
import {Button} from '@syntrofic/core/Button';
import {Card} from '@syntrofic/core/Card';
import {
  ChatComposer, ChatComposerInput, ChatDictationButton, useChatDictation, type ChatComposerInputHandle,
} from '@syntrofic/core/Chat';
import {Divider} from '@syntrofic/core/Divider';
import {Icon} from '@syntrofic/core/Icon';
import {HStack, VStack} from '@syntrofic/core/Stack';
import {Heading, Text} from '@syntrofic/core/Text';
import {attackStyles, notePatterns, playMixedNotes} from './dictationSounds';

const volume = ref(0.25);
const messages = ref<string[]>([]);
const selectedAttack = ref('drip');
const selectedPattern = ref('v-i');
const inputRef = shallowRef<ChatComposerInputHandle | null>(null);
const dictation = useChatDictation({inputRef, hasSounds: true});
const attack = computed(() => attackStyles.find(item => item.id === selectedAttack.value));
const pattern = computed(() => notePatterns.find(item => item.id === selectedPattern.value));
const bands = ['170-340', '340-860', '860-1.7k', '1.7-3k', '3k+'];
const hueShift = computed(() => Math.min((dictation.volume - 0.1) / 0.1, 1) * 60);
const hotColor = computed(() => `hsl(calc(var(--accent-hue, 210) + ${hueShift.value}), 80%, 50%)`);
const audioError = ref('');

function preview(kind: 'startNotes' | 'stopNotes'): void {
  if (!attack.value || !pattern.value) return;
  audioError.value = '';
  try {
    playMixedNotes(pattern.value[kind], attack.value, volume.value);
  } catch {
    audioError.value = 'Sound preview is unavailable in this browser.';
  }
}

function submit(value: string): void {
  messages.value.push(value);
}
</script>

<template>
  <VStack :gap="6" class="sandbox-dictation">
    <VStack :gap="2">
      <Heading :level="2">Dictation Lab</Heading>
      <Text type="body" color="secondary">Test voice dictation, tune sound effects, and explore animation variants.</Text>
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="3">Live Demo</Heading>
      <Text type="supporting" color="secondary">
        Click the mic button to start dictating. Speak naturally; the volume ring reacts to your voice.
      </Text>
      <Card v-if="messages.length">
        <VStack :gap="2" class="sandbox-dictation__messages">
          <Text v-for="(message, index) in messages" :key="index" type="body">{{ message }}</Text>
        </VStack>
      </Card>
      <ChatComposer :on-submit="submit">
        <template #input><ChatComposerInput ref="inputRef" /></template>
        <template #send-actions><ChatDictationButton :dictation="dictation" /></template>
      </ChatComposer>
      <template v-if="dictation.isListening">
        <HStack :gap="3" v-align="center">
          <Badge label="Listening" variant="red" />
          <div class="sandbox-dictation__meter" aria-hidden="true">
            <div :style="{width: `${Math.min(dictation.volume * 200, 100)}%`,
              backgroundColor: dictation.volume > 0.1 ? hotColor : 'var(--color-success)'}" />
          </div>
          <Text type="supporting" class="sandbox-dictation__numeric">{{ dictation.volume.toFixed(2) }}</Text>
        </HStack>
        <VStack :gap="1">
          <Text type="supporting" weight="semibold">Band Debug (raw vs calibrated)</Text>
          <div class="sandbox-dictation__bands">
            <div v-for="(label, index) in bands" :key="label" class="sandbox-dictation__band">
              <div class="sandbox-dictation__band-bars" aria-hidden="true">
                <span :style="{height: `${Math.min((dictation.rawBands[index] ?? 0) * 200, 40)}px`}" />
                <span :style="{height: `${Math.min((dictation.bands[index] ?? 0) * 200, 40)}px`}" />
              </div>
              <span>{{ label }}</span>
              <span>r:{{ (dictation.rawBands[index] ?? 0).toFixed(3) }}</span>
              <span>c:{{ (dictation.bands[index] ?? 0).toFixed(3) }}</span>
            </div>
          </div>
          <Text type="supporting" color="disabled">Gray = raw mic input, Blue = after noise floor subtraction</Text>
        </VStack>
      </template>
      <HStack :gap="2" v-align="center">
        <Text type="supporting" color="secondary">Sound bars variant:</Text>
        <span class="sandbox-dictation__alternative">
          <span v-if="dictation.isListening" class="sandbox-dictation__alternative-bars" aria-hidden="true">
            <span v-for="(band, index) in dictation.bands.slice(0, 5)" :key="index"
              :style="{transform: `scaleY(${0.15 + Math.min(Math.sqrt(band / 0.1), 1) * 0.85})`,
                backgroundColor: dictation.volume >= 0.1 ? hotColor : 'var(--color-accent, hsl(210 80% 50%))'}" />
          </span>
          <Button :label="dictation.isListening ? 'Stop dictation' : 'Start dictation'"
            variant="ghost" size="md" is-icon-only :is-disabled="!dictation.isSupported" :on-click="dictation.toggle">
            <template #icon><Icon v-if="!dictation.isListening" icon="microphone" size="md" /></template>
          </Button>
        </span>
      </HStack>
      <Badge v-if="!dictation.isSupported" label="SpeechRecognition not supported in this browser" variant="yellow" />
    </VStack>
    <Divider />
    <VStack :gap="3">
      <Heading :level="3">Sound Mixer</Heading>
      <Text type="supporting" color="secondary">Combine any attack style with any note pattern. All synthesized: no audio files.</Text>
      <HStack :gap="3" v-align="center">
        <label for="sandbox-dictation-volume"><Text type="supporting">Volume</Text></label>
        <input id="sandbox-dictation-volume" v-model.number="volume" type="range" min="0.05" max="0.5" step="0.01" />
        <Text type="supporting" class="sandbox-dictation__numeric">{{ volume.toFixed(2) }}</Text>
      </HStack>
      <VStack :gap="1">
        <Text type="label">Attack Style</Text>
        <HStack :gap="1" wrap="wrap">
          <Button v-for="item in attackStyles" :key="item.id" :label="item.label" size="sm"
            :variant="selectedAttack === item.id ? 'primary' : 'ghost'"
            :aria-pressed="selectedAttack === item.id" :on-click="() => { selectedAttack = item.id; }" />
        </HStack>
      </VStack>
      <VStack :gap="1">
        <Text type="label">Note Pattern</Text>
        <HStack :gap="1" wrap="wrap">
          <Button v-for="item in notePatterns" :key="item.id" :label="item.label" size="sm"
            :variant="selectedPattern === item.id ? 'primary' : 'ghost'"
            :aria-pressed="selectedPattern === item.id" :on-click="() => { selectedPattern = item.id; }" />
        </HStack>
      </VStack>
      <HStack :gap="3" v-align="center" wrap="wrap">
        <Text type="body" weight="medium">{{ attack?.label }} × {{ pattern?.label }}</Text>
        <Button label="Preview Start" variant="secondary" size="sm" :on-click="() => preview('startNotes')" />
        <Button label="Preview Stop" variant="ghost" size="sm" :on-click="() => preview('stopNotes')" />
      </HStack>
      <Text v-if="audioError" role="status" type="supporting">{{ audioError }}</Text>
      <Text type="supporting" color="secondary">{{ pattern?.desc }}</Text>
    </VStack>
  </VStack>
</template>

<style scoped>
.sandbox-dictation { max-inline-size: 800px; margin-inline: auto; padding: var(--spacing-8); }
.sandbox-dictation__messages { padding: var(--spacing-3); }
.sandbox-dictation__numeric { font-family: monospace; min-inline-size: 40px; }
.sandbox-dictation__meter { flex: 1; height: 6px; background: var(--color-background-muted); border-radius: 3px; overflow: hidden; }
.sandbox-dictation__meter > div { height: 100%; border-radius: inherit; transition: width 80ms ease-out; }
.sandbox-dictation__bands { display: flex; gap: var(--spacing-2); font: 11px monospace; }
.sandbox-dictation__band { display: flex; flex: 1; flex-direction: column; align-items: center; gap: 2px; }
.sandbox-dictation__band-bars { display: flex; gap: 2px; align-items: end; height: 40px; }
.sandbox-dictation__band-bars > span { width: 8px; border-radius: 2px; background: var(--color-accent, hsl(210 80% 50%)); }
.sandbox-dictation__band-bars > span:first-child { background: rgb(200 200 200 / 50%); }
.sandbox-dictation__alternative { position: relative; display: inline-flex; align-items: center; justify-content: center; }
.sandbox-dictation__alternative-bars { position: absolute; z-index: 1; display: flex; gap: 2px; height: 18px; pointer-events: none; }
.sandbox-dictation__alternative-bars > span { width: 2.5px; height: 100%; border-radius: 1.25px; transition: transform 60ms ease-out, background-color 150ms ease-out; }
.sandbox-dictation input[type='range'] { flex: 1; max-inline-size: 200px; }
</style>
