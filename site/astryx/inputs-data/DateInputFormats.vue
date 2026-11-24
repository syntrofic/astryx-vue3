<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SDateField } from '../../../src'; const date=ref(); const placeholder=ref()</script><template><SDateField v-model="date" v-model:placeholder="placeholder" label="Date of birth" locale="en-GB" calendar="gregory" /></template>
