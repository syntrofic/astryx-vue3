<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SSlider } from '../../../src'; const value=ref(20)</script><template><SSlider v-model="value" label="Brightness" :min="0" :max="100" :status="{type:'warning',message:'High brightness uses more power.'}" /></template>
