# 줄바꿈 진단

`wrapWithDiagnostics(text, options)`는 일반 `wrap`과 동일한 줄 목록에 선택된 UTF-16 경계, 폭, 전략, 처리 시간 및 balanced 단계의 선택 비용을 추가합니다. 비용은 휴리스틱 점수이며 문법적 정답이나 언어학적 검증을 뜻하지 않습니다.

```ts
import { wrapWithDiagnostics } from '@oddmash/juliya';
const { lines, diagnostics } = wrapWithDiagnostics(text, { width, measure, locale: 'ko' });
```

DOM 범위의 세 번째 인자로 `{ onDecision(element, decision) { ... } }`을 전달하면 마운트, 업데이트, 제외 및 해제 이유를 확인할 수 있습니다. 콜백은 사용자가 명시적으로 제공할 때만 호출됩니다. 진단 데이터에 원문을 자동으로 포함하거나 로그를 출력하고 전송하지 않습니다.

진단 콜백의 예외는 줄바꿈 처리와 분리되며, 호출자의 오류 처리는 콜백 안에서 직접 수행합니다.
