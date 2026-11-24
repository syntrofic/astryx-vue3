<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { parseDate } from '@internationalized/date'; import { SCalendar } from '../../../src'; const value=ref()</script><template><SCalendar v-model="value" label="Available dates" :min-value="parseDate('2026-01-01')" :max-value="parseDate('2026-12-31')" /></template>
