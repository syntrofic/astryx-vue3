## 创建项目

安装 `@syntrofic/ui` 后可通过 `pnpm exec syntrofic` 调用 CLI。用 `--source` 指定团队包仓库中的版本或本地包文件。

```sh
pnpm exec syntrofic init vue --out ./web
pnpm exec syntrofic init nuxt --out ./nuxt
pnpm exec syntrofic init --native --out ./native
pnpm exec syntrofic doctor --native --out ./native
```

## 查找组件

```sh
pnpm exec syntrofic search chart --json
pnpm exec syntrofic info NP.bar-chart
pnpm exec syntrofic docs export --out ./reference
```

## 文档 MCP

在项目仓库中，`node scripts/platform/mcp.mjs` 通过标准输入输出提供目录查询和文档生成。运行 `node scripts/platform/docs-server.mjs` 可使用同一目录的本地 HTTP 服务。

## 迁移和设计工具

```sh
pnpm exec syntrofic migrate ./src/legacy.vue --dry-run
pnpm exec syntrofic figma --id YOUR_FIGMA_PLUGIN_ID --out ./figma-plugin
```

迁移命令可报告旧组件和 HeroUI 导入的 Vue 对应关系。Figma 工具可导出颜色、尺寸变量及组件设计清单。
