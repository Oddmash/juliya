# Developer documentation

Actual Markdown combines **bold *nested emphasis*** and a [guide link](#destination) in a paragraph. It also discusses reliable typography across many screens and realistic documentation layouts.

The `wrap` identifier in this second paragraph stays intact while the surrounding technical prose wraps.

> 한국어 문장과 링크가 있는 문단도 원문과 문서 구조를 보존합니다.

1. First ordered item
   - Nested item with a longer natural-language description for wrapping tests.
   - Another nested item with `inlineCode`.
2. Second ordered item

- Unordered list item with a description of the integration.

| API | Expected behavior |
| --- | --- |
| wrap | Source text remains intact |
| scope | Safe prose is measured |

A footnote reference[^matrix] should retain its destination and backlink.

[^matrix]: A footnote with readable prose and a [guide link](#destination).

First authored line.\
Second authored line.

```ts
const value = 42;
  console.log(value);
```

    const indented = "preserve two spaces";
      console.log(indented);
