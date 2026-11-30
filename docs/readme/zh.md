# Juliya（줄이야）

[English](https://github.com/Oddmash/juliya#readme) · [한국어](https://github.com/Oddmash/juliya/blob/main/docs/readme/ko.md) · [日本語](https://github.com/Oddmash/juliya/blob/main/docs/readme/ja.md) · [简体中文](https://github.com/Oddmash/juliya/blob/main/docs/readme/zh.md)

Juliya 是面向韩语、英语、日语和简体中文的文本换行库，适用于标题和短段落。它结合语言特定的换行边界与实际字体和容器宽度，帮助文本在自然的位置换行。

[演示](https://oddmash.github.io/juliya/zh/#editor) | [文档](https://oddmash.github.io/juliya/zh/docs/) | [npm](https://www.npmjs.com/package/@oddmash/juliya)

## 选择语言

支持 `@oddmash/juliya/ko`、`/en`、`/ja`、`/zh`。根入口的 `wrap` 在未指定 locale 时默认使用韩语规则。

```ts
import { wrap } from '@oddmash/juliya/zh';

const lines = wrap('让每一行自然易读。', {
  width: 10,
  measure: (text) => [...text].length,
});
```

此示例使用字符数作为宽度。DOM 和框架适配器会测量实际字体及容器宽度。

## React / Next.js

```tsx
import { JuliyaProvider, JuliyaText } from '@oddmash/juliya/react';

<JuliyaProvider locale="zh-Hans">
  <JuliyaText as="h1">让每一行自然易读。</JuliyaText>
</JuliyaProvider>
```

## 在浏览器中试用

将下列代码保存为 `index.html`，并在联网的浏览器中打开。

```html
<!doctype html>
<html lang="zh-Hans">
<meta charset="utf-8">
<title>Juliya 示例</title>
<p id="title" style="max-width: 220px; font-size: 24px">让文字自然易读，并适应屏幕宽度。</p>
<script type="module">
  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@0.5.0/dist/dom/index.js/+esm';

  const title = document.getElementById('title');
  mountJuliya(title, { text: title.textContent, locale: "zh-Hans" });
</script>
</html>
```

## 特性

- 按语言选择换行规则，并平衡各行宽度。
- 容器宽度或字体变化时自动重新计算。
- 保留显式换行和嵌套的内联标记。
- 支持 React、Next.js、Vue、Svelte 和普通 HTML。

语言规则基于启发式方法，并非完整的自然语言语义分析，适用于标题和短段落。

[HTML 和 DOM](https://oddmash.github.io/juliya/zh/docs/dom/) | [使用指南](https://oddmash.github.io/juliya/zh/docs/) | [MIT License](../../LICENSE)

DOM、Vue 和 Svelte 集成使用 `mountJuliya`、`observeJuliya`、`juliyaDirective` 和 `juliya`。
