## 语义 Token

Syntrofic UI 使用 CSS 自定义属性描述表面、文字、状态、圆角和动画。设置 `--sy-accent`、`--sy-accent-hover` 和 `--sy-accent-on` 可以调整主要操作色及其交互状态。

```css
[data-sy-theme='light'] {
  --sy-accent: #425849;
  --sy-accent-hover: #354b3c;
  --sy-accent-on: #fffdf9;
}
```

[打开主题实验室](/themes/)调整颜色和圆角，并预览按钮、表单和进度控件。

## 深色与局部主题

默认跟随系统颜色设置。在根元素或局部容器设置 `data-sy-theme="light"` 或 `data-sy-theme="dark"`，即可给整个页面或特定区域指定模式。

```html
<section data-sy-theme="dark">
  <!-- 组件继承此区域的深色样式。 -->
</section>
```

## 按平台接入

Web 应用可用 `@syntrofic/ui/style.css` 加载完整样式，或用 `@syntrofic/ui-styles` 读取 Token、独立样式和 Tailwind 映射。Native 主题从 `@syntrofic/ui-native/theme` 获取，运行时通过 `SNativeProvider` 注入配色、字体和间距。
