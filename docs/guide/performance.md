# 범위 적용 성능 검증

브라우저별 10, 100, 500개 문단을 생성하여 개별 DOM 컨트롤러와 범위 컨트롤러를 비교합니다.

```sh
pnpm build
pnpm --dir test/next-app install --frozen-lockfile
pnpm --dir test/next-app exec playwright install chromium firefox webkit
node test/next-app/scope-benchmark.mjs
```

초기 마운트, 세 프레임 이후, 컨테이너 폭 변경, 해제 시간, 범위 재탐색 횟수, DOM 변경 수와 브라우저가 지원하는 long task 및 layout-shift 자료를 각 3회 측정해 중앙값을 출력합니다. 원문, 폭 제한 및 해제 후 마크업 복원은 실패 조건입니다. 시간과 메모리 예산은 실제 재현 가능한 기준을 확보한 뒤 설정하며 절대 시간 수치를 테스트 통과 기준으로 사용하지 않습니다. 성능을 검증하기 전에는 대량 자동 적용에 대한 보장이나 최적화 완료를 주장하지 않습니다.
