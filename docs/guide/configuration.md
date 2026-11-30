# 프로젝트 설정

`juliya.json`은 원문을 수정하지 않고 줄바꿈 기본값과 적용 범위를 선언하는 설정 파일입니다. 프로젝트에서 명시적으로 가져와 검증하고 사용합니다.

```json
{
  "locale": "ko",
  "strategy": "balanced",
  "breakLongWords": true,
  "include": ["h1", ".article p"],
  "exclude": ["pre", "code"]
}
```

```tsx
import config from './juliya.json';
import { parseConfig } from '@oddmash/juliya';
import { JuliyaProvider, JuliyaText } from '@oddmash/juliya/react';

const Page = () => (
  <JuliyaProvider config={parseConfig(config)}>
    <JuliyaText as="h1">자연스러운 줄바꿈</JuliyaText>
  </JuliyaProvider>
);
```

TypeScript 설정은 `defineConfig`로 작성할 수 있습니다. JSON 스키마는 발행된 패키지의 `dist/juliya.schema.json`에 포함됩니다. IDE 설정에서 설치된 스키마 파일이나 검증된 버전의 CDN 경로를 지정할 수 있습니다.

Provider는 현재 하위 Juliya 컴포넌트와 훅의 기본값을 전달합니다. 일반 HTML 요소에 자동 적용되지는 않습니다. 선택자 규칙의 실제 DOM 적용은 별도의 Scope 기능에서 처리합니다. 명시적인 개별 옵션은 Provider 기본값보다 우선합니다.
