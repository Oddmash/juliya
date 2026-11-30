# React 범위 적용

직접 소유하는 HTML이나 Markdown을 렌더링할 때 기존 제목과 문단을 바꾸지 않고 적용할 수 있습니다. `JuliyaScope`는 React가 자식 텍스트 노드를 직접 관리하지 않는, 검증된 HTML 문자열을 받습니다.

## 소유한 HTML 렌더링

```tsx
import { JuliyaProvider, JuliyaScope } from '@oddmash/juliya/react';
import { parseConfig } from '@oddmash/juliya';
import config from './juliya.json';

const Article = ({ sanitizedHtml }: { sanitizedHtml: string }) => (
  <JuliyaProvider config={parseConfig(config)}>
    <JuliyaScope as="article" html={sanitizedHtml} />
  </JuliyaProvider>
);
```

HTML 문자열은 신뢰할 수 있는 원본을 사용하거나 호출자가 적절히 정화해야 합니다. Juliya는 HTML 정화기가 아닙니다. 서버에서 원문 HTML을 먼저 표시하고 하이드레이션 후 선택적으로 줄바꿈합니다. HTML 문자열이 바뀌면 기존 범위를 해제하고 새 콘텐츠를 적용합니다.

## React 소유권

기존 외부 렌더러가 소유한 DOM 요소에는 `useJuliyaScope(config)`가 반환한 `ref`를 연결할 수 있습니다. React가 직접 변경하는 일반 JSX 자식에는 `JuliyaText` 또는 `useJuliya`를 사용하세요. 자동 DOM 변형이 React의 reconciliation을 방해하지 않도록 이 제한을 명시합니다.
