<script setup lang="ts">
import { ref } from 'vue'
import SButton from '../src/components/SButton.vue'
import SChip from '../src/components/SChip.vue'
import SDialog from '../src/components/SDialog.vue'
import SInput from '../src/components/SInput.vue'
import SProgressBar from '../src/components/SProgressBar.vue'
import SSwitch from '../src/components/SSwitch.vue'

defineProps<{ id: string }>()
const saved = ref(false)
const notify = ref(true)
const input = ref('')
const open = ref(false)
const confirmed = ref(false)
const progress = ref(64)
</script>

<template>
  <SButton v-if="id === 'W.button'" @click="saved = !saved">{{ saved ? '已保存' : '保存更改' }}</SButton>
  <SSwitch v-else-if="id === 'W.switch'" v-model="notify">邮件通知</SSwitch>
  <SInput v-else-if="id === 'W.input'" v-model="input" aria-label="项目名称" placeholder="项目名称" />
  <div v-else-if="id === 'W.progress-bar'" class="progress-sample">
    <SProgressBar label="发布进度" :value="progress" />
    <SButton size="sm" variant="secondary" @click="progress = progress >= 100 ? 64 : 100">{{ progress === 100 ? '重置' : '完成' }}</SButton>
  </div>
  <div v-else-if="id === 'W.chip'" class="chips"><SChip tone="success">已发布</SChip><SChip tone="neutral">设计</SChip></div>
  <div v-else>
    <SButton variant="secondary" @click="open = true">{{ confirmed ? '再次演示' : '打开弹窗' }}</SButton>
    <SDialog v-model:open="open" title="发布更新？" description="确认后会更新此示例的状态。">
      <template #footer="{ close }">
        <SButton size="sm" variant="secondary" autofocus @click="close">取消</SButton>
        <SButton size="sm" @click="confirmed = true; close()">确认</SButton>
      </template>
    </SDialog>
  </div>
</template>

<style scoped>
.chips { display: flex; flex-wrap: wrap; gap: .4rem; justify-content: center; }
.progress-sample { display: grid; width: min(12rem, 100%); justify-items: start; gap: .3rem; }
.progress-sample > :first-child { width: 100%; }
</style>
