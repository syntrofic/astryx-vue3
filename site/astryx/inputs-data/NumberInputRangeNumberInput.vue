<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SNumberField } from '../../../src'; const value=ref(5)</script><template><SNumberField v-model="value" label="Rating" :min="1" :max="10" :step="1" integer-only /></template>
