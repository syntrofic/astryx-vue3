<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SSlider } from '../../../src'; const value=ref([20,80])</script><template><SSlider v-model="value" label="Price range" :min="0" :max="100" :min-steps-between-thumbs="5" /></template>
