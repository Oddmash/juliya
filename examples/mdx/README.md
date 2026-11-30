# Markdown and MDX integration

This example exercises the compiled Markdown and MDX fixtures in
[`test/next-app/mdx-fixtures`](../../test/next-app/mdx-fixtures). It runs the
actual MDX compiler with the GFM plugin. Code highlighting is represented by
a small renderer that adds a token span without changing the code text.

From the repository root:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm --dir test/next-app install --frozen-lockfile
pnpm --dir test/next-app build
pnpm --dir test/next-app exec playwright install chromium firefox webkit
pnpm --dir test/next-app exec node mdx-browser.mjs
```

The test builds a Next.js route, visits the actual rendered document in all
three browsers, and uses the packed library distribution in a separate HTML
consumer fixture. The browser-disabled route verifies that the original
server-rendered markup remains available without JavaScript.

## Choose an ownership model

When the Markdown renderer owns a trusted, pre-rendered HTML string, let
`JuliyaScope` manage that isolated HTML subtree. The application, not Juliya,
is responsible for sanitizing external or untrusted content before it reaches
the HTML-rendering boundary.

```tsx
import { JuliyaScope, JuliyaText } from '@oddmash/juliya/react';

const Article = ({ trustedHtml }: { trustedHtml: string }) => (
  <main>
    <JuliyaScope
      as="article"
      html={trustedHtml}
      config={{
        locale: 'ko',
        include: ['h1', 'h2', 'h3', 'p', 'li', 'th', 'td'],
        rules: [
          { selector: '[lang="en"]', locale: 'en' },
          { selector: '[lang="ja"]', locale: 'ja' },
          { selector: '[lang="zh-Hans"]', locale: 'zh-Hans' },
        ],
      }}
    />
    <JuliyaText as="p">React-owned prose uses the component API.</JuliyaText>
  </main>
);
```

The scope selects leaf headings, paragraphs, list items and table cells.
Safe emphasis and links retain their semantic nodes. The scope protects
inline code and falls back to native wrapping when a selected break would
split the protected identifier. Fenced and indented code blocks, controls,
editable content, opt-out elements and nested block containers are not
rewritten as prose. Explicit author line breaks remain intact.

Interactive MDX is React-owned. Keep its buttons, stateful components and
ordinary JSX outside the HTML-owned scope; use `JuliyaText` for suitable
React-owned prose. Do not serialize interactive React components to HTML and
expect their handlers to survive. The fixture demonstrates this boundary with
a counter that stays interactive when the independently owned article scope
is disabled and re-enabled.
