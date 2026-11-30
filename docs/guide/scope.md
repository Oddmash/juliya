# DOM 범위 적용

기존 HTML에서 줄바꿈 대상만 선택적으로 지정할 수 있습니다. 직접 소유하는 DOM 또는 Markdown에서 렌더링한 정적인 글에 적합합니다.

## 마운트와 해제

```ts
import { parseConfig } from '@oddmash/juliya';
import { mountJuliyaScope } from '@oddmash/juliya/dom';
import config from './juliya.json';

const scope = mountJuliyaScope(document.querySelector('article')!, parseConfig(config));
// 필요 시 scope.refresh(), scope.update(nextConfig)
// 제거 시 scope.destroy()
```

## 대상과 제외

`include` 선택자 또는 `data-juliya` 속성으로 지정한 요소에만 적용합니다. `data-juliya-ignore`와 `exclude`를 사용해 제외할 수 있습니다. `data-juliya-locale`, `data-juliya-strategy`, `data-juliya-break-long-words`는 유효한 값일 때 선택자 규칙보다 우선합니다.

중첩 범위에서는 가장 가까운 범위가 소유권을 가집니다. 이미 명시적인 DOM 컨트롤러나 Juliya React 컴포넌트가 관리 중인 요소는 중복 처리하지 않습니다. 폼 컨트롤, 코드 블록, 편집 가능한 요소 또는 해당 요소를 포함한 문단은 자동 마운트에서 제외합니다. 인라인 `code`는 문단 전체를 제외하지 않으며, 계산 결과가 코드 내부에 개행을 삽입해야 한다면 해당 문단에 브라우저 기본 줄바꿈을 사용합니다. 복잡한 블록 자식이 있는 컨테이너 대신 실제 텍스트 요소를 지정하세요.

프레임워크가 직접 소유하는 동적 DOM은 전용 컴포넌트와 훅을 이용하세요. 범위 컨트롤러는 인라인 마크업과 링크의 노드 정체성을 유지하며, 해제 시 생성된 개행과 적용했던 스타일을 복원합니다.

## CSS 옵션

```css
.article p {
  --juliya-strategy: balanced;
  --juliya-break-long-words: true;
}
@media (max-width: 480px) {
  .article p {
    --juliya-strategy: greedy;
  }
}
```

초기화된 Scope는 상속된 CSS 사용자 정의 속성을 읽습니다. 지원하는 속성은 `--juliya-locale`, `--juliya-strategy`, `--juliya-break-long-words`입니다. 유효하지 않은 값은 무시합니다. CSS는 설정의 선택자 규칙보다 우선하고 `data-juliya-*`는 CSS보다 우선합니다. 화면 크기 변경 시 다시 읽으며 외부 스타일시트 변경은 필요할 때 `scope.refresh()`를 호출하세요. CSS만으로 엔진이 실행되지는 않습니다.
