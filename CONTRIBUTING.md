# 줄이야 (Juliya) 개발 및 기여 안내

제품 소개는 [README](README.md), 라이브러리 사용법은 [사용 문서](docs/guide/start.md)를 참고하세요. 공통 기여 절차는 [Oddmash 기여 안내](https://github.com/Oddmash/.github/blob/main/CONTRIBUTING.md)에 있으며 모듈 책임과 의존성 방향은 [아키텍처](docs/ARCHITECTURE.md)에 정리되어 있습니다.

## 개발 환경

코어는 Node.js 20 이상을 지원하며 내부 개발 및 CI는 Node.js 24와 `package.json`에 고정된 pnpm을 사용합니다. 루트, 프레임워크 검증 앱, 문서 사이트는 각각 커밋된 lockfile로 독립 설치하며, 공개 npm 패키지의 설치 방법은 변경하지 않습니다.

```bash
pnpm install --frozen-lockfile
pnpm build
pnpm lint
pnpm test
```

## 검증

PR에서는 변경 범위에 맞는 검사와 필수 `verify`를 실행합니다. main 병합 시에는 일반 CI를 반복하지 않고 관련 문서 변경에 대한 Pages 배포 검증만 실행합니다. 전체 CI가 필요하면 수동으로 실행할 수 있습니다. npm 릴리스는 별도의 검증 및 발행 워크플로에서 모든 통합 검사를 수행합니다.

| 명령 | 역할 |
| --- | --- |
| `pnpm lint` | ESLint 검사 (소스, 스크립트, 테스트 및 문서 사이트) |
| `pnpm lint:fix` | 자동 수정 가능한 ESLint 문제 수정 |
| `pnpm test` | 코어, 아키텍처, SSR 및 릴리스 검사 |
| `pnpm test:hydration` | React 하이드레이션과 DOM 어댑터 검사 |
| `pnpm test:frameworks` | 실제 Vue와 Svelte 런타임 검사 |
| `pnpm test:next` | Next.js 프로덕션 빌드 |
| `pnpm test:browser` | Chromium, Firefox, WebKit의 프레임워크 통합 검사 |
| `pnpm test:package` | 실제 npm tarball 설치, 공개 진입점·스키마·React/Next.js·Vue·Svelte·브라우저 소비자 검증 |
| `pnpm test:site` | Next.js 문서 사이트 정적 export 및 내용 검사 |

프레임워크 테스트 전에 다음 의존성을 준비합니다.

```bash
pnpm --dir test/next-app install --frozen-lockfile
pnpm --dir test/framework-app install --frozen-lockfile
pnpm --dir test/next-app exec playwright install chromium firefox webkit
```

### 줄바꿈 비교

```bash
pnpm build
benchmark_dir=$(mktemp -d)
pnpm --dir "$benchmark_dir" add --save-exact @chenglou/pretext@1.0.0
node test/next-app/compare-wrap.mjs "$benchmark_dir/node_modules/@chenglou/pretext"
```

랜딩의 원래 예제 3개를 화면 폭 160, 240, 320px와 글꼴·글자 크기 조합 3개에서 렌더링합니다. CSS `keep-all`, Juliya, Pretext의 실제 줄 수, 넘침, 줄 너비 편차를 기록합니다. 줄 너비 편차는 각 예제에서 가장 넓은 줄과 가장 좁은 줄의 차이를 컨테이너 폭으로 나눈 뒤 평균한 값입니다. 표시 시간은 브라우저 레이아웃과 DOM 갱신을 포함한 반복 렌더링의 중앙값이며, Pretext의 초기 준비와 글꼴 로딩을 포함하지 않습니다.

2026년 11월 19일 [초기 구현 측정 기록](https://github.com/Oddmash/juliya/commit/a33fb8b8dd9130935ca193580b3c49e0e6b55215)에서 macOS의 세 브라우저로 각 구현의 27개 조합을 비교했습니다. 각 구현은 100줄을 표시했고 넘침은 없었습니다. 줄 너비 편차는 당시 프로젝트 구현이 20.4~20.6%, CSS와 Pretext가 35.6~35.9%였습니다. 렌더링 중앙값은 CSS 0.010~0.026ms, Pretext 0.015~0.041ms, 당시 프로젝트 구현 0.036~0.085ms였습니다. 이 수치는 해당 시점의 고정 예제 평가 결과이며 현재 Juliya 버전의 성능이나 한국어 의미 단위의 정확도를 보장하지 않습니다.

코퍼스 평가와 독립 주석 규격은 [코퍼스 문서](test/corpus/README.md)에, v0.6.0의 모델 보조 평가 결과는 [고정 코퍼스 보고서](test/corpus/assisted-audit.md)에 정리합니다.

## 문서 사이트

사용 설명은 `docs/guide/*.md`에서 관리합니다. 문서 페이지는 `site/`의 Next.js App Router에서 빌드 시 읽으므로 HTML 문서를 중복 편집하지 않습니다. 문서 탐색 순서는 `site/lib/guides.ts`에 있습니다.

```bash
pnpm build
pnpm --dir site install --frozen-lockfile
pnpm --dir site dev
```

로컬 개발 서버에서 랜딩의 실제 적용 전후 비교, 입력 변경, 강제 개행 및 문서 검색을 확인합니다. 비교는 실제 일반 p 요소와 JuliyaText를 사용하며 코드가 설정과 동기화되어야 합니다.

카본 블랙과 중립 회색 토큰은 `site/theme/tokens.json`에 둡니다. 파란색은 포커스, 빨간색은 오류에 사용합니다. UI에서 긴 대시를 장식 문자로 사용하지 않습니다. 첫 화면은 네 언어의 예제를 자연스럽게 반복 전환하며 일시 정지 및 모션 감소 설정을 지원합니다. 화면 밖에서는 일시 정지합니다. 실제 측정된 원래 줄과 결과 줄의 위치를 사용해 이동할 텍스트를 강조합니다.

랜딩의 `site/app/fonts/`는 로컬 WOFF2 두 개를 사용합니다. 제목과 첫 화면의 비교 문장은 [Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr)의 고정 문구 서브셋을, 코드와 너비 값은 [Geist Mono 1.9.2](https://www.npmjs.com/package/geist/v/1.9.2)의 ASCII 서브셋을 사용합니다. 제목이나 `site/lib/specimen.ts`의 문장을 바꾸면 FontTools로 두 문구를 모두 포함하는 WOFF2를 다시 만드세요. 라이선스는 `site/public/licenses/`에 있습니다. 사용자가 입력하는 전체 편집기의 비교 문장은 공통 본문 서체를 상속합니다.

### 정적 배포

```bash
NEXT_PUBLIC_BASE_PATH=/juliya pnpm test:site
pnpm --dir site exec playwright install chromium firefox webkit
NEXT_PUBLIC_BASE_PATH=/juliya pnpm --dir site test:browser
```

Firefox 또는 WebKit에서 실행하려면 마지막 명령에 각각 `firefox` 또는 `webkit`을 추가합니다.

Next.js의 정적 export 결과는 `site/out/`에 생성됩니다. npm 패키지의 `dist/`와 별개입니다.

GitHub 저장소의 Settings > Pages > Build and deployment에서 Source를 GitHub Actions로 선택합니다. `pages.yml`은 main의 관련 변경사항 또는 수동 실행에서 정적 사이트를 빌드하고 검증한 뒤 GitHub Pages에 배포합니다. 배포 URL은 https://oddmash.github.io/juliya/ 입니다.

## npm 릴리스

`@oddmash/juliya`를 발행합니다. 릴리스 워크플로는 해당 패키지의 tarball을 생성하고 검증하며 npm Trusted Publisher로 배포합니다.

`package.json` 버전과 동일한 `vX.Y.Z` 태그로 GitHub Release를 발행합니다. 안정 버전 릴리스 발행 시 `Release` 워크플로가 자동 실행됩니다. main에서 수동으로 버전을 입력해 publish를 끈 상태로 검증할 수도 있습니다. 기존 npm 버전은 다시 발행하지 않으며 테스트를 통과한 tarball만 배포합니다.

배포가 확인되면 `main`에서 `develop`으로 일반 병합 PR을 열어 최신 변경을 동기화합니다. 두 브랜치의 병합 커밋 SHA는 서로 달라도 정상입니다. 동기화 완료 후 `git fetch origin`으로 최신 원격 브랜치를 가져오고, `git diff --exit-code origin/main origin/develop`으로 실제 파일 차이가 없는지 확인합니다. 다음 기능 개발을 시작하면 `develop`이 앞서는 것은 정상이며, 확인·병합 없이 강제로 브랜치를 맞추지 않습니다.

릴리스 노트는 [변경 이력](CHANGELOG.md)과 `docs/releases/vX.Y.Z.md`에 기록합니다. 기존 태그와 릴리스는 덮어쓰지 않습니다.

npm Trusted Publisher 설정은 다음과 같습니다.

| 항목 | 값 |
| --- | --- |
| Provider | GitHub Actions |
| Organization or user | Oddmash |
| Repository | juliya |
| Workflow filename | publish.yml |
| Environment | 비워 둠 |
| Allowed actions | npm publish 허용 |

워크플로에는 장기 npm 토큰을 사용하지 않습니다. Pages는 `Oddmash/juliya` 저장소명으로 base path를 설정합니다.

## 라이선스

독립적으로 작성된 구현입니다. 라이선스 및 최초 공개 배포 정책은 프로젝트 소유자의 결정에 따릅니다.

## 공개 기여 언어

이슈·PR 제목과 본문, 공개 리뷰 논의, 커밋 메시지, 변경 이력은 영어로 작성합니다. [Oddmash 공통 영문 이슈 및 PR 템플릿](https://github.com/Oddmash/.github/blob/main/CONTRIBUTING.md)을 사용합니다. 기존 한국어 제품 문서는 유지합니다.
