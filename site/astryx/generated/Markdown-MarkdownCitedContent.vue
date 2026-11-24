<script setup lang="ts">
// Ported from Astryx. Copyright (c) Meta Platforms, Inc. (MIT).
import { SCenter, SMarkdown } from '../../../src'

</script>

<template>
  <SCenter width="100%" style="max-width: 450px">
    <SMarkdown :sources="{&quot;abc1&quot;:{&quot;title&quot;:&quot;Tokyo - Wikipedia&quot;,&quot;icon&quot;:&quot;template:book&quot;,&quot;href&quot;:&quot;https://en.wikipedia.org/wiki/Tokyo&quot;},&quot;def2&quot;:{&quot;title&quot;:&quot;Japan Statistics Bureau - Population&quot;,&quot;href&quot;:&quot;https://www.stat.go.jp/english/&quot;},&quot;ghi3&quot;:{&quot;title&quot;:&quot;World Population Review&quot;,&quot;href&quot;:&quot;https://worldpopulationreview.com/world-cities/tokyo-population&quot;},&quot;jkl4&quot;:{&quot;title&quot;:&quot;Reuters — Tokyo GDP&quot;,&quot;icon&quot;:&quot;template:article&quot;,&quot;href&quot;:&quot;https://www.reuters.com/markets/&quot;},&quot;mno5&quot;:{&quot;title&quot;:&quot;UN Urbanization Prospects&quot;,&quot;href&quot;:&quot;https://population.un.org/wup/&quot;}}" density="compact" :heading-level-start="3" :source="&quot;## Tokyo Overview\n\nTokyo is the capital of Japan with a population of over 14 million[abc1].\nIt's the most populous metropolitan area in the world[def2][ghi3].\n\n### Key Facts\n\n- Population: 13.96 million (city proper)[abc1]\n- Metro area: 37.4 million[def2]\n- GDP: $1.93 trillion[jkl4]&quot;" />
  </SCenter>
</template>
