# 界面生成、工作区与嵌入

界面生成入口通过 `generateWorkspace` 接收结构化生成器，支持进度、取消、JSON 校验与失败恢复。预览使用内置的规则生成器和示例数据。生成版本记录提示词、结构化组件文档及所选主题的快照。通过 `exportWorkspace` 获得可构建的 Vue 和 TypeScript 项目文件。

Web 应用可以使用 `SAgentPanel` 组件，也可通过 `mountAgentPanel` 嵌入现有页面。浮动入口与侧栏支持开关、主题、字体和事件回调。宿主可直接处理经过验证的组件动作。Nuxt 可在客户端插件中调用挂载方法。

本地工作区 API 通过 `node scripts/platform/workspace-server.mjs` 启动。配置独立的 `SYNTROFIC_IDENTITY_KEY` 和 `SYNTROFIC_WORKSPACE_ADMIN_KEY` 后，授权方可签发限定站点、工作区、Agent、权限和时效的令牌。操作校验参数，按规则放行或进入审批，保留审计记录并按幂等键去重。本地服务的数据保存在当前服务进程，可与外部持久化适配器结合。

生成文件可以保存为带标识的快照。读取文件时只返回授权工作区内的指定条目。MCP 使用 `SYNTROFIC_WORKSPACE_ADDRESS` 和 `SYNTROFIC_WORKSPACE_TOKEN` 访问清单或文件。配置额度后，服务按工作区和周期记账，成功时确认消耗，取消或失败时释放预留。

[组件截图与验收](https://kb.syntrofic.com/?id=20261120170405-zcmv5nc)
