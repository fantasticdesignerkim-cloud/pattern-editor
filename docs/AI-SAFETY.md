# 안전 계약

## 안전 계약 (위반 금지 · 전 작업 공통)

과거 사고·결정에서 확정된 규칙을 여기 모았다. 각 규칙의 원래 맥락은 `docs/history/` 에 있다.

### 저장 데이터
- **실제 사용자 origin 에서 `saveCurveData`/`autoSaveCurveData`/`import*` 를 테스트로 호출하지 않는다.**
  (사고 기록: 회귀 테스트가 `armhole_data_kv` 의 `83-64-38` 을 기본 곡선으로 덮은 적이 있다.)
- 저장 검증은 **빈 localStorage 의 격리 origin(`127.0.0.1:8420` — `localhost:8420` 과 다른 origin)
  또는 Node VM 에서만.** 시작 전 **storage 0키 확인**, 끝나고 다시 확인.
- **`armhole_data_2026-07-16.json` 은 권위 백업**이며 **미추적 보존**. `AGENTS.md`·`books/`·`260923/`
  도 미추적 보존. **전부 커밋 금지.**
- 진동선 데이터(`state.armH`/`fArmH`/`bNeckH`/`fNeckH`/`sleeveH`)는 **localStorage 에만** 있고
  git 으로 안 따라온다 → 환경을 옮기면 같은 치수여도 곡선이 달라진다. 헤드리스 골든은 그대로
  통과하므로 **"테스트는 초록인데 UI 결과만 다른" 상황**이 생길 수 있다. 이전 절차는
  [docs/TESTING.md](docs/TESTING.md).

### 골든 (두 종류를 구분한다)
- **shape 골든**(`front`/`multidart`/`oldest_retarget`/`nonmonotonic`/`sign-selection`) =
  **불변식**. 변경 = 설계 오류 = **즉시 중단**. `--update` 금지.
- **perf 골든**(`perf-baseline.json`) = 호출 횟수 기준선. 줄이는 게 목표일 수 있다.
  갱신 조건: (1) shape 골든 전부 무변경 (2) 사유·이전/이후 숫자를 커밋 메시지에 기록
  (3) **성능 개선 실측 후 perf 골든만 별도 커밋**(기능 커밋에 섞지 않는다).

### 커밋·변경 경계
- **엔진 변경과 UI 변경을 같은 커밋에 섞지 않는다.**
- **구현되지 않은 기능을 작동하는 척하지 않는다** — 빈 패널·가짜 수치·동작하지 않는 버튼 금지.
  미구현은 `disabled`+`aria-disabled`+tooltip 또는 완전 미노출.
- **보류 항목은 왜 못 하는지(`blockedBy`)를 반드시 들고 있어야 한다** — 없으면 "그냥 아직 안 함"과
  구별되지 않아 다음 세션이 근거 없이 착수한다.
- 기존 **DOM id·inline handler·입력 계약을 보존**한다(일부는 `if(el)` 가드 없이 접근한다).
- 이벤트 리스너가 붙은 DOM 을 **`innerHTML` 로 반복 재생성하지 않는다.**
- `index.html` 의 **캐시 버전(`?v=…`)을 올린다** — 안 올리면 브라우저가 구버전을 계속 쓴다.
  **코드는 맞는데 화면이 안 바뀌면 제일 먼저 캐시를 의심한다.**
- **SVG 격자는 `render.js` 가 만드는 한 벌만** 쓴다(CSS 배경 격자 금지 — 두 벌이면 줌·이동에서 어긋난다).

### 검증
- 매 커밋 전: `git diff --check` + **`node test/harness/runAll.js`** + **골든 diff 0** 확인.
- **런타임 데이터(콘솔·스크린샷·실측)가 이론적 분석보다 우선.** 확신이 없으면 추측하지 말고
  진단 로그부터 넣어 실측한다.
- **실제 마우스 실측 없이 합성 이벤트만으로 검증하면 놓치는 회귀가 있다**(네이티브 `dblclick` 이
  rerender 로 발화하지 않던 사례 — [docs/history/design-lines-layout.md](docs/history/design-lines-layout.md)).
