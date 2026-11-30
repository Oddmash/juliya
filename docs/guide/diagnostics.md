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
    if (event.status === 'updated') console.debug(event.options);
  },
});
// 외부 스타일시트 변경 후 scope?.refresh();
// 제거할 때 scope?.destroy();
```

이 예제의 로그는 호출자가 명시적으로 작성한 것이며 Juliya는 기본 로그를 출력하지 않습니다. React의 DOM 소유 HTML에서 범위 진단이 필요하면 별도 컨트롤러로 관리하는 외부 렌더러에 연결하세요. 일반 JSX는 JuliyaText를 사용하고 순수 계산을 확인할 때 wrapWithDiagnostics를 사용합니다.
