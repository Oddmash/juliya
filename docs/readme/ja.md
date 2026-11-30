# Juliya（줄이야）

[English](https://github.com/Oddmash/juliya#readme) · [한국어](https://github.com/Oddmash/juliya/blob/main/docs/readme/ko.md) · [日本語](https://github.com/Oddmash/juliya/blob/main/docs/readme/ja.md) · [简体中文](https://github.com/Oddmash/juliya/blob/main/docs/readme/zh.md)

Juliya は韓国語、英語、日本語、中国語（簡体字）の見出しや短い文章を、読みやすい位置で改行するライブラリです。言語ごとの改行境界を考慮し、実際の文字幅とコンテナ幅に合わせて行を調整します。

[デモ](https://oddmash.github.io/juliya/ja/#editor) | [ドキュメント](https://oddmash.github.io/juliya/ja/docs/) | [npm](https://www.npmjs.com/package/@oddmash/juliya)

## 言語の選択

`@oddmash/juliya/ko`、`/en`、`/ja`、`/zh` が利用できます。ルートの `wrap` は locale を省略すると韓国語が既定になります。

```ts
import { wrap } from '@oddmash/juliya/ja';

const lines = wrap('文章を自然に読みやすく。', {
  width: 10,
  measure: (text) => [...text].length,
});
```

上記は文字数を使った簡単な例です。DOM とフレームワークのアダプターは実際の文字幅を測定します。

## React / Next.js

```tsx
import { JuliyaProvider, JuliyaText } from '@oddmash/juliya/react';

<JuliyaProvider locale="ja">
  <JuliyaText as="h1">文章を自然に読みやすく。</JuliyaText>
</JuliyaProvider>
```

## ブラウザーで試す

下記のコードを `index.html` として保存し、インターネットに接続したブラウザーで開いてください。

```html
<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<title>Juliya の例</title>
<p id="title" style="max-width: 220px; font-size: 24px">文章を自然に読みやすく、画面の幅に合わせて。</p>
<script type="module">
  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@0.5.0/dist/dom/index.js/+esm';

  const title = document.getElementById('title');
  mountJuliya(title, { text: title.textContent, locale: "ja" });
</script>
</html>
```

## 特徴

- 言語ごとの改行規則と行幅のバランス。
- コンテナ幅やフォントの変化に応じた再計算。
- 明示的な改行と入れ子のインラインマークアップの保持。
- React、Next.js、Vue、Svelte、通常の HTML に対応。

言語規則はヒューリスティックです。自然言語の意味を完全に解析するものではなく、見出しや短い文章に適しています。

[HTML と DOM](https://oddmash.github.io/juliya/ja/docs/dom/) | [利用ガイド](https://oddmash.github.io/juliya/ja/docs/) | [MIT License](../../LICENSE)

DOM、Vue、Svelte との連携には `mountJuliya`、`observeJuliya`、`juliyaDirective`、`juliya` を使用します。
