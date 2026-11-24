<!-- Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT). -->
<script setup lang="ts">import { ref } from 'vue'; import { SSlider } from '../../../src'; const value=ref(50)</script><template><SSlider v-model="value" label="Temperature" :min="0" :max="100" :marks="[{value:0,label:'0°'},{value:50,label:'50°'},{value:100,label:'100°'}]" /></template>
