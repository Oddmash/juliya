# Juliya（줄이야）

[English](https://github.com/Oddmash/juliya#readme) · [한국어](https://github.com/Oddmash/juliya/blob/main/docs/readme/ko.md) · [日本語](https://github.com/Oddmash/juliya/blob/main/docs/readme/ja.md) · [简体中文](https://github.com/Oddmash/juliya/blob/main/docs/readme/zh.md)

**多言語インターフェースに自然な改行を。**

CSS は文字が収まる位置で改行するため、語句が不自然に分かれたり、最後の行が短くなったりすることがあります。Juliya は実際のフォントと利用可能な幅を測り、言語ごとの境界と行幅のバランスを考慮して改行位置を選びます。見出し、UI の文言、記事の本文に、元の文字列を書き換えたり手動で改行を追加したりせず適用できます。

[デモ](https://oddmash.github.io/juliya/ja/#editor) | [ドキュメント](https://oddmash.github.io/juliya/ja/docs/) | [npm](https://www.npmjs.com/package/@oddmash/juliya)

## 連携方法を選ぶ

React の見出しに直接適用できます。

```tsx
import { JuliyaText } from '@oddmash/juliya/react';

<JuliyaText as="h1" locale="ja">
  チームの資料をひとつの場所にまとめましょう。
</JuliyaText>
```

個別の要素には `JuliyaText`、独自の描画には `useJuliya`、既存の本文にはセレクターで範囲を明示する `mountJuliyaScope` を使います。共有の `juliya.json` で言語、戦略、範囲を設定できます。Vue、Svelte、通常の HTML にも対応します。

フレームワークに依存しないコアは行と UTF-16 範囲を返します。この例では文字数を使います。実際には幅と計測関数の単位を合わせてください。

```ts
import { wrap } from '@oddmash/juliya/ja';

const lines = wrap('チームの資料をひとつの場所にまとめましょう。', {
  width: 12,
  measure: text => [...text].length,
});
```

## ブラウザーで試す

日本語の例を `index.html` として保存し、インターネットに接続したブラウザーで開いてください。

```html
<!doctype html>
<html lang="ja">
<meta charset="utf-8">
<title>Juliya の例</title>
<p id="title" style="max-width: 220px; font-size: 24px">チームの資料をひとつの場所にまとめましょう。</p>
<script type="module">
  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@0.7.0/dist/dom/index.js/+esm';

  const title = document.getElementById('title');
  mountJuliya(title, { text: title.textContent, locale: 'ja' });
</script>
</html>
```

## 対応言語

| 言語 | エントリーポイント | Locale |
| --- | --- | --- |
| 韓国語 | `@oddmash/juliya/ko` | `ko` |
| 英語 | `@oddmash/juliya/en` | `en` |
| 日本語 | `@oddmash/juliya/ja` | `ja` |
| 中国語（簡体字） | `@oddmash/juliya/zh` | `zh`, `zh-Hans` |

ルート API は locale を省略すると韓国語が既定です。多言語コンテンツには明示的に指定してください。

## 動作と制約

- 元の文字列、明示的な改行、入れ子のリンクと強調。
- コンテナ幅やフォントの変化に応じた再計算。
- 対応するインライン・範囲モードで既存のマークアップを保持し、コードや操作要素を保護します。

Balanced 戦略では、行数を増やさずに、韓国語の副詞と述語、英語の助動詞と動詞、日本語の語と助詞、中国語の数詞と量詞などの結び付きを考慮します。

言語規則はヒューリスティックであり、完全な意味解析ではありません。実際のコンテンツで確認してください。幅によっては CSS と同じ結果になります。

[連携ガイド](https://oddmash.github.io/juliya/ja/docs/) | [プロジェクト設定](https://oddmash.github.io/juliya/ja/docs/configuration/) | [貢献ガイド](../../CONTRIBUTING.md) | [MIT License](../../LICENSE)
