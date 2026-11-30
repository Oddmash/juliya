# 프레임워크 범위 설정

모든 환경에서 같은 `juliya.json`을 가져오고 `parseConfig`로 검증합니다. 일반 HTML은 `mountJuliyaScope(root, config)`를 사용합니다.

## Vue 3

```vue
<script setup>
import { parseConfig } from '@oddmash/juliya';
import { juliyaScopeDirective as vJuliyaScope } from '@oddmash/juliya/vue';
import rawConfig from './juliya.json';
const config = parseConfig(rawConfig);
</script>
<template>
  <article v-juliya-scope="config">
    <h1>읽기 좋은 제목</h1>
    <p>기존 문단입니다.</p>
  </article>
</template>
```

디렉티브는 Vue의 업데이트 전에 이전 DOM 변형을 해제하고 업데이트 후 다시 적용합니다.

## Svelte

```svelte
<script>
  import { parseConfig } from '@oddmash/juliya';
  import { juliyaScope } from '@oddmash/juliya/svelte';
  import rawConfig from './juliya.json';
  let { sanitizedHtml } = $props();
  const config = parseConfig(rawConfig);
</script>
<article use:juliyaScope={config}>
  {@html sanitizedHtml}
</article>
```

Svelte에서는 외부 렌더러가 소유하거나 `{@html}`로 렌더링한 신뢰할 수 있는 HTML에 범위를 사용합니다. 프레임워크가 직접 관리하는 동적 문자열에는 개별 액션을 사용하세요. HTML은 호출자가 정화해야 하며 Juliya는 원본 JSON이나 번역 데이터를 변경하지 않습니다.
