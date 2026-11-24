<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SSlider } from '../../../src'; const value=ref(0.5)</script><template><SSlider v-model="value" label="Zoom" :min="0" :max="1" :step="0.1" :format-options="{style:'percent'}" /></template>
