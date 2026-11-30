# API 레퍼런스

코어의 `locale` 옵션은 `ko`, `en`, `ja`, `zh`, `zh-Hans`를 지원하며, `/ko`, `/en`, `/ja`, `/zh` 진입점으로도 선택할 수 있습니다. React의 `JuliyaProvider`로 공통 언어를 설정할 수 있고, `JuliyaText`, `useJuliya` 및 DOM·Vue·Svelte 옵션에는 개별 `locale`을 전달할 수 있습니다.

줄이야는 필요한 환경의 진입점만 불러올 수 있도록 분리되어 있습니다. 공식 패키지 `@oddmash/juliya`는 아래 공개 API를 제공합니다.

## 코어

```ts
import { wrap, splitLines, segmentSentences } from '@oddmash/juliya';
import type { Measure, WrapOptions, WrappedLine, TextSegment } from '@oddmash/juliya';
```

화면 폭에 맞춰 줄을 계산하려면 `wrap`, 원문의 개행과 지정한 위치만 반영하려면 `splitLines`, 문장 단위가 필요하면 `segmentSentences`를 사용합니다. `wrap`을 선택했을 때만 폭과 측정 함수를 제공해야 합니다.

| API | 필수 입력 | 선택 입력 | 출력 |
| --- | --- | --- | --- |
| `wrap` | `text`, `options.width`, `options.measure` | 전략, 강제 경계 등 | WrappedLine 배열 |
| `splitLines` | `text` | `forcedBreaks` | WrappedLine 배열 |
| `segmentSentences` | `text` | `locale` | TextSegment 배열 |

[코어 옵션의 필수 여부와 기본값](core.md#wrap)을 확인하세요.

```ts
type Measure = (text: string) => number;
interface WrappedLine {
  text: string;
  start: number;
  end: number;
  width: number;
  breakAfter: string;
}
```

## DOM

설치 없이 브라우저에서 시작하려면 [정적 HTML CDN 예제](dom.md)를 사용하세요.

```ts
import { createCanvasMeasure, observeJuliya, mountJuliya } from '@oddmash/juliya/dom';
import type { CanvasMeasureOptions, JuliyaOptions, MountJuliyaOptions, JuliyaController, JuliyaLayout } from '@oddmash/juliya/dom';
```

| API | 필수 입력 | 선택 입력 | 출력 |
| --- | --- | --- | --- |
| `createCanvasMeasure(options, ownerDocument?)` | `options.font` | `ownerDocument`, 간격 및 커닝 | Measure 함수 |
| `observeJuliya(element, options, onLayout)` | `element`, `options.text`, `onLayout` | 전략, 강제 경계 등 | JuliyaController |
| `mountJuliya(element, options)` | `element`, `options.text` 또는 `options.inline: true` | 전략, 강제 경계 등 | JuliyaController |

문자열 모드의 `text`는 필수이며 인라인 모드에서는 `inline: true`를 전달하고 `text`를 전달하지 않습니다. `JuliyaLayout`에는 `lines`, `measured`가 포함됩니다. [DOM 옵션 표](dom.md#옵션)를 확인하세요.

### mountJuliya과 observeJuliya

`mountJuliya`은 계산한 줄바꿈을 요소에 반영합니다. 기존 링크나 강조 마크업을 유지하려면 `{ inline: true }`로 마운트하세요. 문자열 모드와 인라인 모드는 마운트 시 결정합니다.

`observeJuliya`은 자식 요소를 수정하지 않고 콜백으로 줄 데이터를 전달합니다. `measured`가 `false`이면 아직 요소의 실측 폭이 확보되지 않은 초기 결과입니다. 어느 방식을 사용하든 요소를 제거할 때 반환된 컨트롤러의 `destroy()`를 호출하세요.

```ts
interface JuliyaController {
  update: (options: MountJuliyaOptions) => void;
  refresh: () => void;
  destroy: () => void;
}
```

DOM 옵션의 `onDiagnostic`으로 측정과 줄바꿈 계획을 관찰할 수 있습니다. 범위 적용에는 `JuliyaScopeDiagnostics`를 전달합니다. `JuliyaRuntimeDiagnostic`과 `JuliyaDiagnosticCallback` 타입은 `/dom`과 호환 진입점 `/browser`에서 가져올 수 있습니다. [진단 가이드](diagnostics.md)를 확인하세요.

## React

| API | 경로 | 필수 입력 | 선택 입력 | 역할 |
| --- | --- | --- | --- | --- |
| `JuliyaText` | `/react` | `children` | `locale`, `as`, 전략, 강제 경계, 스타일 등 | 측정 및 렌더링 |
| `useJuliya` | `/react` | `text` | `locale`, 전략, 강제 경계, 콜백 등 | 직접 렌더링과 상태 제어 |
| `JuliyaProvider` | `/react` | `children` | `locale` | 하위 컴포넌트와 훅에 언어 전달 |
| `JuliyaSentenceText` | `/react/server` | `children` (string) | `as`, `locale`, `forcedBreaks` | 문장 단위 CSS 렌더링 |

`JuliyaText`와 `useJuliya`의 선택 옵션 `onDiagnostic`은 클라이언트에서만 실행됩니다. `JuliyaScope`와 `useJuliyaScope` 역시 범위 진단 객체를 받습니다. 서버 렌더링에서는 콜백이 실행되지 않습니다.

`JuliyaTextProps`, `UseJuliyaOptions`, `JuliyaProviderProps`, `JuliyaSentenceTextProps` 타입을 각각 해당 진입점에서 가져올 수 있습니다. [React 옵션 표](react.md#juliyatext)를 확인하세요.

`useJuliya`는 `ref`, `lines`, `measured`, `forcedBreaks`, 결정된 `locale`, `setForcedBreaks`, `clearForcedBreaks`를 반환합니다. `locale`을 직접 생략하면 가장 가까운 `JuliyaProvider`의 언어를 사용하고, Provider가 없으면 `ko`로 동작합니다. 서버 전용 `JuliyaSentenceText`는 Provider를 읽지 않습니다.

기존 React API 별칭인 `WrapText`, `useKowrap`, `SentenceText`와 해당 타입은 계속 지원됩니다. 새 코드에서는 Juliya 이름을 사용하세요. Provider와 이를 사용하는 컴포넌트 및 훅은 같은 패키지명에서 import해야 합니다.

## Vue와 Svelte

```ts
import { juliyaDirective } from '@oddmash/juliya/vue';
import { juliya } from '@oddmash/juliya/svelte';
```

두 어댑터 모두 `MountJuliyaOptions`를 받아 공통 DOM 컨트롤러와 연결합니다. Vue에서는 디렉티브 생명주기, Svelte에서는 액션의 update와 destroy를 사용합니다.
