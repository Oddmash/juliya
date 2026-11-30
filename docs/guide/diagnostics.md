# 줄바꿈 진단

## 코어 진단

`wrapWithDiagnostics(text, options)`는 일반 `wrap`과 동일한 줄 목록에 선택된 UTF-16 경계, 폭, 전략, 처리 시간 및 balanced 단계의 선택 비용을 추가합니다. 비용은 휴리스틱 점수이며 문법적 정답이나 언어학적 검증을 뜻하지 않습니다.

```ts
import { wrapWithDiagnostics } from '@oddmash/juliya';
const { lines, diagnostics } = wrapWithDiagnostics(text, { width, measure, locale: 'ko' });
```

DOM 범위의 세 번째 인자로 `{ onDecision(element, decision) { ... } }`을 전달하면 마운트, 업데이트, 제외 및 해제 이유를 확인할 수 있습니다. 콜백은 사용자가 명시적으로 제공할 때만 호출됩니다. 진단 데이터에 원문을 자동으로 포함하거나 로그를 출력하고 전송하지 않습니다.

진단 콜백의 예외는 줄바꿈 처리와 분리되며, 호출자의 오류 처리는 콜백 안에서 직접 수행합니다.

## 적용 범위의 옵션 확인

```ts
import { mountJuliyaScope } from '@oddmash/juliya/dom';
const root = document.querySelector<HTMLElement>('.article');
const scope = root && mountJuliyaScope(root, { include: ['p'], locale: 'ko' }, {
  onDecision: (_, event) => {
    if (event.status === 'updated') console.debug(event.options, event.sources);
  },
  onDiagnostic: (_, event) => console.debug(event),
});
// 외부 스타일시트 변경 후 scope?.refresh();
// 제거할 때 scope?.destroy();
```

이 예제의 로그는 호출자가 명시적으로 작성한 것이며 Juliya는 기본 로그를 출력하지 않습니다. `sources`는 마운트와 옵션 또는 우선순위 출처 변경 시 각 옵션의 실제 승자(`library`, `scope`, `rule`, `css`, `attribute`)를 나타내며, `resolvedOptions`는 라이브러리 기본값까지 적용한 실제 옵션을 제공합니다.

런타임 콜백은 `mountJuliya`, `observeJuliya`, React의 `JuliyaText`와 `useJuliya`에 `onDiagnostic` 옵션으로도 전달할 수 있습니다. `JuliyaScope`와 `useJuliyaScope`는 범위 진단 객체를 받습니다. React에서는 클라이언트에 커밋된 렌더링의 콜백만 호출하며 콜백 참조 변경만으로 측정기를 다시 생성하지 않습니다.

```tsx
import { JuliyaText } from '@oddmash/juliya/react';

<JuliyaText onDiagnostic={event => console.debug(event)}>
  읽기 좋은 줄바꿈을 확인하세요.
</JuliyaText>
```

- `phase: 'measurement'`: 실제 콘텐츠 폭, 캔버스 측정기 생성/재사용, 측정 상태와 원인을 보고합니다. `cause`는 초기 측정, 직접 갱신, ResizeObserver, 창 리사이즈, 폰트 갱신을 구분합니다. 함께 예약된 이벤트의 경우 폰트, 창 리사이즈, 일반 리사이즈 순으로 대표 원인을 보고합니다.
- `phase: 'wrapping'`: 새 계획 계산, 인라인 계획 재사용, 측정 불가 또는 보호된 인라인 코드로 인한 대체 처리를 구분합니다. 새 계획만 UTF-16 경계와 선택 점수를 포함합니다. 보호된 코드에서 대체 처리된 경우 `plan`은 적용 전 계획입니다. 렌더링된 CSS 줄 수나 문법적 정답을 의미하지 않습니다.

`measureCache`는 루트 요소의 캔버스 측정 함수 재사용 여부이며 문자열별 폭 캐시가 아닙니다. `unchanged`는 중복 ResizeObserver 알림에서 레이아웃을 다시 게시하지 않았음을 의미합니다. 콜백이 없으면 처리 시간과 선택 점수를 수집하지 않습니다.
