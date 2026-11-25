<template>
  <Dialog
    v-bind="theme"
    :is-open="isOpen"
    purpose="info"
    role="alertdialog"
    :aria-labelledby="titleId"
    :aria-describedby="descriptionId"
    :width="400"
    @open-change="handleOpenChange">
    <Layout>
      <template #content>
        <LayoutContent>
          <Heading :level="2" :id="titleId">{{ title }}</Heading>
          <Text type="body" color="secondary" :id="descriptionId">
            {{ description }}
          </Text>
        </LayoutContent>
      </template>
      <template #footer>
        <LayoutFooter>
          <Stack direction="vertical" :gap="4" h-align="stretch">
            <Button
              :label="actionLabel"
              variant="destructive"
              size="lg"
              :xstyle="fullWidth"
              @click="handleAction" />
            <Button
              :label="cancelLabel"
              variant="secondary"
              size="lg"
              data-autofocus="true"
              :xstyle="fullWidth"
              @click="handleCancel" />
          </Stack>
        </LayoutFooter>
      </template>
    </Layout>
  </Dialog>
</template>

<script setup lang="ts">
// Copyright (c) Meta Platforms, Inc. and affiliates.
// 移植自 @astryxdesign/core@0.7.17 src/internal/SheetConfirmation.tsx（118 行）

/**
 * @file SheetConfirmation.vue
 * @input isOpen / onOpenChange / title / description / cancelLabel /
 *   actionLabel / onAction
 * @output 触摸 sheet 覆盖在自身之上的确认框：Dialog（alert-dialog 主题目标）
 *   + Layout 的 Heading/Text 内容 + 竖排全宽动作（destructive 动作在阅读顺序
 *   在前，安全动作 data-autofocus 初始聚焦）。允许遮罩关闭（purpose=info）。
 * @position core 内部共享（官方 src/internal/SheetConfirmation.tsx）：
 *   Tokenizer 与 PowerSearch 的触摸 sheet 的 Clear all / discard 二次确认。
 *   Vue 版放在 BottomSheet 目录（两处 sheet 的共同依赖），不公开导出。
 *
 * 与 Vue `AlertDialog` 的区别（官方注释）：AlertDialog 固定 purpose=form、
 * 安全动作是 ghost、小屏按钮堆叠；sheet 确认允许遮罩关闭，两个动作都是全宽
 * 大尺寸并竖排，destructive 在前、安全动作初始聚焦。因此这里直接用 Dialog
 * 组合 Layout/Heading/Text/Button，而不复用 AlertDialog。
 */

import {useId} from 'vue';
import {Button} from '../Button';
import Dialog from '../Dialog/Dialog.vue';
import {Heading} from '../Heading';
import {Layout, LayoutContent, LayoutFooter} from '../Layout';
import {Stack} from '../Stack';
import {Text} from '../Text';
import {themeProps} from '../../utils';

defineOptions({name: 'AstryxSheetConfirmation', inheritAttrs: false});

const props = defineProps<{
  isOpen: boolean;
  onOpenChange?: (isOpen: boolean) => unknown;
  title: string;
  description: string;
  cancelLabel: string;
  actionLabel: string;
  onAction?: () => unknown;
}>();

const emit = defineEmits<{
  openChange: [isOpen: boolean];
}>();

const titleId = useId();
const descriptionId = useId();

/** 官方 `themeProps('alert-dialog')`：Dialog 根上的 alert-dialog 主题目标。 */
const theme = themeProps('alert-dialog');

/** 官方 `styles.action`（SheetConfirmation 私有 stylex）：全宽动作。 */
const fullWidth = {width: '100%'} as const;

function handleOpenChange(next: boolean): void {
  props.onOpenChange?.(next);
  emit('openChange', next);
}

function handleCancel(): void {
  handleOpenChange(false);
}

function handleAction(): void {
  props.onAction?.();
}
</script>
