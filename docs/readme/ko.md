# 줄이야 (Juliya)

[English](https://github.com/Oddmash/juliya#readme) · [한국어](https://github.com/Oddmash/juliya/blob/main/docs/readme/ko.md) · [日本語](https://github.com/Oddmash/juliya/blob/main/docs/readme/ja.md) · [简体中文](https://github.com/Oddmash/juliya/blob/main/docs/readme/zh.md)

**한국어부터 다국어 UI까지, 문장 흐름을 고려한 줄바꿈.**

CSS는 화면에 들어가는 위치를 기준으로 줄을 나누기 때문에 어절이나 읽기 좋은 표현이 어색하게 분리되거나 마지막 줄이 지나치게 짧아질 수 있습니다. 줄이야는 실제 글꼴과 사용 가능한 너비를 측정하고 언어별 경계와 줄 너비의 균형을 고려해 줄바꿈 위치를 선택합니다. 제목, 제품 문구, 문서 본문에 원본 문자열을 수정하거나 수동 개행을 넣지 않고 적용할 수 있습니다.

[체험하기](https://oddmash.github.io/juliya/#editor) | [문서](https://oddmash.github.io/juliya/docs/) | [npm](https://www.npmjs.com/package/@oddmash/juliya)

## 적용 방법 선택하기

React에서는 개별 제목에 바로 적용할 수 있습니다.

```tsx
import { JuliyaText } from '@oddmash/juliya/react';

<JuliyaText as="h1" locale="ko">
  팀의 모든 문서를 한곳에서 관리하세요
</JuliyaText>
```

개별 컴포넌트는 `JuliyaText`, 직접 렌더링할 때는 `useJuliya`, 기존 본문 전체는 선택자 기반의 `mountJuliyaScope`를 사용합니다. 공유 `juliya.json`으로 앱 전체의 언어, 전략과 적용 범위를 설정할 수 있습니다. Vue, Svelte와 일반 HTML도 지원합니다.

프레임워크와 무관한 코어는 줄 데이터와 UTF-16 범위를 반환합니다. 이 예시는 문자열의 문자 수를 사용합니다. 실제 환경에서는 너비와 측정 함수의 단위를 맞춰 사용합니다.

```ts
import { wrap } from '@oddmash/juliya/ko';

const lines = wrap('팀의 모든 문서를 한곳에서 관리하세요', {
  width: 12,
  measure: text => [...text].length,
});
```

## HTML에서 바로 실행하기

아래 한국어 예제를 `index.html`로 저장하고 인터넷에 연결된 브라우저에서 엽니다.

```html
<!doctype html>
<html lang="ko">
<meta charset="utf-8">
<title>Juliya 예제</title>
<p id="title" style="max-width: 220px; font-size: 24px">팀의 모든 문서를 한곳에서 관리하세요</p>
<script type="module">
  import { mountJuliya } from 'https://cdn.jsdelivr.net/npm/@oddmash/juliya@0.7.0/dist/dom/index.js/+esm';

  const title = document.getElementById('title');
  mountJuliya(title, { text: title.textContent, locale: 'ko' });
</script>
</html>
```

## 지원 언어

| 언어 | 진입점 | Locale |
| --- | --- | --- |
| 한국어 | `@oddmash/juliya/ko` | `ko` |
| 영어 | `@oddmash/juliya/en` | `en` |
| 일본어 | `@oddmash/juliya/ja` | `ja` |
| 중국어 간체 | `@oddmash/juliya/zh` | `zh`, `zh-Hans` |

루트 API는 언어를 생략하면 한국어를 사용합니다. 다국어 콘텐츠에는 locale을 명시하세요.

## 동작과 한계

- 원본 문자열, 명시적인 개행, 중첩된 링크와 강조.
- 컨테이너 너비나 글꼴이 바뀔 때 자동 재계산.
- 지원되는 인라인 및 범위 모드에서 기존 마크업을 유지하고 코드를 보호하며 조작 요소를 제외합니다.

Balanced 전략은 줄 수를 늘리지 않는 범위에서 한국어 부사어와 용언, 영어 조동사와 동사, 일본어 조사와 앞말, 중국어 수사와 양사처럼 자주 결합하는 표현을 함께 배치하도록 고려합니다.

언어 규칙은 휴리스틱이며 완전한 의미 분석이 아닙니다. 실제 콘텐츠로 확인하세요. 일부 너비에서는 기본 CSS와 결과가 같을 수 있습니다.

[통합 가이드](https://oddmash.github.io/juliya/docs/) | [프로젝트 설정](https://oddmash.github.io/juliya/docs/configuration/) | [기여 안내](../../CONTRIBUTING.md) | [MIT 라이선스](../../LICENSE)
