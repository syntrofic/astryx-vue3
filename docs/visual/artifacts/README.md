# L5 差异截图（artifacts）

**只有失败项**才会生成文件；全部通过时本目录为空（仅保留本说明）。

每次运行 `scripts/parity/parity-visual.mjs <Component ...>` 时，会先清空被校验组件的旧产物，
再对每个 ❌ fixture 写三张图：

| 文件 | 含义 |
| --- | --- |
| `<fixture>.react.png` | 官方 React 侧截图 |
| `<fixture>.vue.png` | Vue 侧截图 |
| `<fixture>.diff.png` | 差异图：灰=相同，**红=强差异（真差异）**，**橙=软差异（抗锯齿/亚像素噪声）** |

尺寸不同（无法逐像素配对）时只有 react/vue 两张。复现：

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node scripts/parity/parity-visual.mjs <Component>
```

详见 [scripts/parity/README.md §5](../../scripts/parity/README.md) 与 [../report.md](../report.md)。
