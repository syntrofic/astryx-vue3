# npm 发布流程

发布 `@syntrofic/*` 到 npm 公共仓库。工作区固定版本：`core`、`lab`、`charts`、`richtext`、`vega`、`cli`、`theme-*` 全部同版本（当前 `0.7.17`），`apps/playground` 为私有包，不发布。

## 1. npm 账号与组织权限

1. 登录 <https://www.npmjs.com/>，确认账号已加入 `syntrofic` 组织。
2. 组织设置 <https://www.npmjs.com/org/syntrofic/teams> 中，把发布账号放进 `developers` 团队，包权限选 **Read and write**。没有该权限时发布会返回 `403 Forbidden` 或把包名解析成 404。
3. 账号开启 2FA 时，本地发布会要求一次性验证码；CI 必须用带 **Bypass 2FA** 的 Granular Access Token（Automation token 亦可），不要用密码。

## 2. 本地登录

```sh
npm login          # 浏览器登录或输入账号、密码、OTP
npm whoami         # 必须输出账号名
```

令牌方式（CI 或无交互环境）：

```sh
export NPM_TOKEN=...   # 仅本进程，不写入仓库
npm config set //registry.npmjs.org/:_authToken "$NPM_TOKEN"
```

不要提交 `.npmrc` 或令牌；凭据按 `syntrofic/secret` 的登记规范存放。

## 3. 构建与预检

```sh
pnpm install --frozen-lockfile
pnpm run release:build       # 构建 6 个包 + 7 个主题包
pnpm -r publish --dry-run --access public --no-git-checks
```

`release:build` 会先跑根 `build`（core、lab、charts、richtext、vega、cli），再构建主题包；主题包不在根 `build` 里，漏构建会发布缺少 `dist/` 的包。

打包内容抽查：

```sh
mkdir -p /tmp/syntrofic-pack
pnpm --filter @syntrofic/core pack --pack-destination /tmp/syntrofic-pack
tar -tzf /tmp/syntrofic-pack/syntrofic-core-*.tgz | head
```

确认 tarball 含 `dist/`、`dist-types/`、`src/styles/*.css`，且 `package.json` 中 `workspace:*` 已改写为具体版本、`publishConfig.exports` 已生效。

## 4. 发布

```sh
pnpm run release:publish
```

- 必须用 `pnpm` 发布：`npm publish` 不会改写 `workspace:*` 内部依赖。
- `pnpm -r publish` 按依赖拓扑排序，`core` 先于 `lab`/`charts`/`richtext`/`vega`/主题包。
- 默认发布全部 13 个包；只发单个包用 `pnpm --filter @syntrofic/core publish --access public --otp 123456`。
- npm 对每次写包都要求一次 2FA 授权（浏览器确认）；新包首次发布可能出现 `0.0.0-stage` 占位版本，`latest` 指向正式版本即可，不要删除占位版本。
- 2FA 账号：`pnpm -r publish --access public --no-git-checks --otp 123456`。
- 首次发布带 `publishConfig.access: public`，无需额外 `--access`（脚本已带）。

## 5. 验证

```sh
npm view @syntrofic/core version dist-tags
npm view @syntrofic/cli version
```

在空目录做一次消费验证：

```sh
mkdir -p /tmp/syntrofic-consumer && cd /tmp/syntrofic-consumer
pnpm init
pnpm add @syntrofic/core @syntrofic/theme-neutral vue
pnpm add -D @syntrofic/cli
pnpm exec syntrofic doctor
```

## 6. 重跑与失败处理

- 已发布的 `name@version` 不能覆盖；`pnpm -r publish` 遇到已存在版本会报错。用 `--filter` 只发剩余包，或升版本后重发。
- 发布中途失败：先 `npm view <包名>@<版本>` 确认哪些已成功，再对剩余包逐个 `pnpm --filter <包名> publish --access public --otp <码>`。
- `E403`：账号不在组织或没有写权限；`E401`：未登录或令牌失效；`E404`：scope 名称或组织不匹配。
- 发布后打 Git tag 和 GitHub Release，并把版本提交推送回默认分支 `syntrofic-ui`。

## 7. GitHub Actions 自动发布

`.github/workflows/npm-publish.yml` 在推送 `vX.Y.Z` tag 时发布 `NPM_PUBLISH_PACKAGES` 列出的包（当前 `@syntrofic/core`、`@syntrofic/cli`）。它使用 npm **trusted publishing**（GitHub OIDC + provenance），不需要 `NPM_TOKEN` secret。

### 每个包一次性配置

trusted publisher 只能配置已存在的包；新包必须先手动发布一个版本，加入 workflow 的 `NPM_PUBLISH_PACKAGES`，再执行：

```sh
npm trust github @syntrofic/core --repo syntrofic/syntrofic-ui --file npm-publish.yml --allow-publish -y
npm trust github @syntrofic/cli --repo syntrofic/syntrofic-ui --file npm-publish.yml --allow-publish -y
npm trust list @syntrofic/core
```

- 第一条会弹浏览器 2FA 授权；授权页提供「5 分钟内跳过 2FA」，随后几条不再验证。
- **配置创建后必须在 2 天内完成一次成功发布**，否则自动失效，需要删除后重建。
- 可选加固：包设置里选「Require two-factor authentication and disallow tokens」，只允许 OIDC 发布。

### 发布

```sh
git tag v0.8.0
git push origin v0.8.0
```

workflow 依次：校验 tag 形如 `vX.Y.Z` 且位于默认分支 → 校验每个发布包的 `version` 与 tag 一致 → `pnpm install --frozen-lockfile` → `pnpm run release:build` → `pnpm -r <包> publish --access public --no-git-checks`（npm 自动生成 provenance）。

不使用 GitHub Release 事件，避免 tag 与 Release 各触发一次；Tag 推送是唯一发布入口。已存在的版本不能覆盖：发错只能 `npm unpublish`（24 小时内）或升补丁版本。
