# 参与 Syntrofic UI

使用仓库的 Issues 报告问题或提议改进。组件问题请附验收编号、版本、平台、复现步骤、期望结果和实际结果。截图请使用示例数据并遮盖账号信息。安全问题请通过所属工作区的私有支持渠道提交。

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm typecheck
pnpm check:catalog
pnpm test
```

修改公开 API 时，同步相应工作台场景和文档。涉及键盘、触控、焦点恢复或减少动效的变更，在合并请求里附上验证结果。涉及 Native 时运行 `pnpm check:native`，并注明实际运行过的设备。

在 GitLab 提交合并请求，或者在 GitHub 镜像提出问题。需要权限、企业接入或优先支持时，通过组织现有支持入口提供工作区 ID、影响范围和必要的审计编号。支持等级和响应时间由部署方确定。

[路线图与作品展示](docs/community-and-roadmap.md) · [更新记录](CHANGELOG.md)
