# Juliya（줄이야）

[English](https://github.com/Oddmash/juliya#readme) · [한국어](https://github.com/Oddmash/juliya/blob/main/docs/readme/ko.md) · [日本語](https://github.com/Oddmash/juliya/blob/main/docs/readme/ja.md) · [简体中文](https://github.com/Oddmash/juliya/blob/main/docs/readme/zh.md)

**让多语言界面自然换行。**

CSS 按可容纳的位置换行，可能拆开语义相关的短语，或让最后一行过短。Juliya 测量实际字体和可用宽度，结合各语言的换行边界和行宽平衡选择换行位置。适用于标题、产品文案和文章正文，无需手动添加换行或改写原始字符串。

[演示](https://oddmash.github.io/juliya/zh/#editor) | [文档](https://oddmash.github.io/juliya/zh/docs/) | [npm](https://www.npmjs.com/package/@oddmash/juliya)

## 选择集成方式

可直接应用于 React 标题：

```tsx
import { JuliyaText } from '@oddmash/juliya/react';

<JuliyaText as="h1" locale="zh-Hans">
  把团队的文档集中在一处，随时找到所需内容。
</JuliyaText>
```

单个元素使用 `JuliyaText`，自定义渲染使用 `useJuliya`，现有正文使用通过选择器显式指定范围的 `mountJuliyaScope`。共享的 `juliya.json` 可设置语言、策略和应用范围。同时支持 Vue、Svelte 和普通 HTML。

与框架无关的核心返回行数据和 UTF-16 范围。此例使用字符数，实际使用时宽度与测量函数应采用相同单位：

```ts
import { wrap } from '@oddmash/juliya/zh';

const lines = wrap('把团队的文档集中在一处，随时找到所需内容。', {
  width: 12,
  measure: text => [...text].length,
});
```

## 在浏览器中试用

将以下简体中文示例保存为 `index.html`，并在联网的浏览器中打开。

```html
<!doctype html>
<html lang="zh-Hans">
<meta charset="utf-8">
<title>Juliya 示例</title>
<p id="title" style="max-width: 220px; font-size: 24px">把团队的文档集中在一处，随时找到所需内容。</p>
<script type="module">
  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@0.7.0/dist/dom/index.js/+esm';

  const title = document.getElementById('title');
  mountJuliya(title, { text: title.textContent, locale: 'zh-Hans' });
</script>
</html>
```

## 支持语言

| 语言 | 入口 | Locale |
| --- | --- | --- |
| 韩语 | `@oddmash/juliya/ko` | `ko` |
| 英语 | `@oddmash/juliya/en` | `en` |
| 日语 | `@oddmash/juliya/ja` | `ja` |
| 简体中文 | `@oddmash/juliya/zh` | `zh`, `zh-Hans` |

根 API 在省略 locale 时默认使用韩语。多语言内容请显式指定 locale。

## 行为与限制

- 原始文本、显式换行、嵌套链接和强调标记。
- 容器宽度或字体变化时自动重新计算。
- 在支持的内联和范围模式中保留现有标记，保护代码并排除交互控件。

Balanced 策略在不增加行数的前提下，优先考虑韩语副词与谓语、英语助动词与动词、日语词语与助词、中文数词与量词等常见搭配。

语言规则基于启发式方法，并非完整的语义分析。请用实际内容验证；某些宽度下可能与 CSS 的结果相同。

[集成指南](https://oddmash.github.io/juliya/zh/docs/) | [项目配置](https://oddmash.github.io/juliya/zh/docs/configuration/) | [贡献指南](../../CONTRIBUTING.md) | [MIT License](../../LICENSE)
