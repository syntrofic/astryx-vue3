<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { parseTime } from '@internationalized/date'; import { STimeField } from '../../../src'; const value=ref()</script><template><STimeField v-model="value" label="Opening time" :min-value="parseTime('09:00')" :max-value="parseTime('17:00')" /></template>
