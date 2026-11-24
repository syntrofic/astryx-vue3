<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SCalendar } from '../../../src'; const value=ref()</script><template><SCalendar v-model="value" label="Choose a date" :visible-duration="{months:2}" /></template>
