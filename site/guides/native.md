## 安装

原生组件通过 NativeScript-Vue 渲染，独立包依赖 NativeScript Core 9.1 和 NativeScript-Vue 3.1。当前为开发预览，通过团队配置的包仓库或已获授权的本地打包文件安装。

```sh
pnpm add @syntrofic/ui-native
```

## 配置根节点

`SNativeProvider` 在根节点提供主题、方向、字体和减少动态效果配置。使用 NativeScript 的 `@tap` 处理手势。

```vue
<script setup lang="ts">
import { SNativeButton, SNativeProvider } from '@syntrofic/ui-native'
import { ref } from 'vue'

const saved = ref(false)
</script>

<template>
  <Page>
    <SNativeProvider>
      <SNativeButton :label="saved ? '已保存' : '保存设置'" @tap="saved = true" />
    </SNativeProvider>
  </Page>
</template>
```

## 运行示例

在项目仓库准备好目标平台的 SDK 和设备或模拟器后，运行对应平台的示例。组件详情页提供例程编号，可在示例应用里定位。

```sh
pnpm --filter @syntrofic/ui-native build
pnpm --filter @syntrofic/native-demo ios
pnpm --filter @syntrofic/native-demo android
```

[Native 组件目录](/docs/native/components/) · [NativeScript 环境配置](https://docs.nativescript.org/setup/)
