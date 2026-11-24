<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { parseDate } from '@internationalized/date'; import { SCalendar } from '../../../src'; const value=ref(parseDate('2026-04-15'))</script><template><SCalendar v-model="value" label="Choose a date" /></template>
