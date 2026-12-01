# 다국어 2b 뒷부분 ③ — 오류·사유 문구(js-error)

## 4a. 소매 계열 37파일 (2026-11-30)

- 기준 `8a965f0`. 목록을 HEAD 에서 다시 뽑음: js-error 1,706행 · 원문 1,311 · 파일 57 / 소매 계열 37파일 **677행 · 원문 413 · 소스 줄 663**
  (지시서 679 · 414 · 665 — 차이 2행 = 2b-3 에서 옮긴 `sleeveSplit` 1 · `designSleeveT` 1). 목록·추출기는 커밋하지 않음.
- 새 ko 키 **383**(`err.*` · 전체 1,596 · `allowMissing` en/ja 각 1,595) = 저장 키(`i18n.ko`) 301 + 화면 키(`t()`) 82. 기존 키 재사용 1(`note.design-line-tool.set-boundary-note-3`).
- 바꾼 앱 파일: `sleeve[A–Z]Apply` 26 · `sleeveOutlineEdit` · `sleeveSplit` · `sideSeamMagnet` · `sleevePresets` · `designSleeveY/Z` + `i18n.js` · `ko.js`.
  `?v=2026113004` · 앱 v2026.11.30.4 · `LOCALE_VER` 2026113004. 보호 파일·css·ui.js 무변경.

### 규칙별 행 수(677)

| 규칙 | 행 | 처리 |
|---|---|---|
| 2 저장·지문 | 562 | `i18n.ko` — Apply 26파일 557 · `sleeveOutlineEdit` stale 사유 3(`working.sleeveEditDropped.reason`) · `designSleeveY/Z` warnings 2(소매 상태·완료본 `warnings`) |
| 1 화면 | 90 | `t()` — `sleeveOutlineEdit` 47 · `sleeveSplit` 31 · `sideSeamMagnet` 10 · `sleevePresets` 2 |
| 3 개발자용(보류) | 24 | `designSleeveR` 4 · `S` 1 · `T` 5 · `V` 2 · `X` 2 · `Y` 4 · `Z` 6 — `fail(…, { rule/note })` · 읽는 앱 코드 없음 |
| 보류(값이 식별자) | 1 | `sleeveSplit` «기본» — `sym` 으로 저장·비교됨(`sourceSleeveSym` · `sleeveEdit.sym`) |
| 4 출력 · 5 cutMarker | 0 | |

- 목록 밖인데 같은 표·같은 문장이라 함께 옮긴 것 21곳: Apply «소매 Ⓧ 를 만들 수 없음(…)» 18 · `sideSeamMagnet` 사유표 3(degenerate · no-converge · far).
- 남긴 것(js-ui 등 목록 밖): Apply «출발 소매 Ⓐ: » · «Ⓡ 단계: » · «앞판: » · Ⓐ 의 « · 앞 … / 뒤 …» 꼬리말 · `sleeveSplit` 의 «적용이 차단됨(…)» 등. 전부 한국어 그대로라 저장 바이트 같음.

### `i18n.ko` 를 쓰는 이유 (김님 승인)

- `w.sleeve?.blocked.text` 로 가는 길 셋: `rederive()` 의 `r.text` · `reject()` 안의 `failText(r)` · `ui.js` 24곳의 `reject(project, { text })`(앞선 `apply()` 의 `r.text`).
  같은 문자열 하나를 화면과 저장에 같이 쓰므로 사유 전체를 ko 고정으로 만들었다. 화면 번역(코드 → 문구)은 2c.
- `i18n.ko(key, params)` = 지금 언어와 무관하게 ko 값(없으면 키 이름). 값은 표기까지 원문 그대로(`진동` · `소매폭` 유지).
- 키 이름: 지시서 예 `err.sleeveA.…` 는 `i18nKeysCheck` §2(소문자·하이픈)와 맞지 않아 `err.sleeve-a.…`. 같은 코드·같은 문장이 2파일 이상이면 `err.sleeve.<코드>`(같은 코드·다른 문장 = `-2` · `-3`).
- **2b-4b 로 이어짐**: `designCuff` 문구는 `sleeveA.blocked.text` 로, `ui.js` 의 `rangeText` 류(«소매길이 10–90 범위를 확인하세요» 등)는 `reject()` 로 저장된다 — 같은 방식이어야 한다.

### 원문과 값이 다른 새 ko 키 (3)

| 키 | 원문 | 새 값 |
|---|---|---|
| `err.sleeve-outline-edit.rule-raglan` | 소매 달림선(래글런)은 몸판 진동·목선과 … | … 몸판 암홀·목선과 … |
| `err.sleeve-outline-edit.rule-neck` | 목선은 몸판 진동·목선과 … | … 몸판 암홀·목선과 … |
| `err.sleeve-outline-edit.plan-edit-10` | … 소매산이 몸판 진동과 짝 … | … 몸판 암홀과 짝 … |

### 글자로 동작을 가르는 곳

- 이 677행을 `===`·`indexOf`·`includes`·정규식·`.replace` 로 읽는 앱 코드 없음(`r.reason === "…"` 은 코드 비교). 소스 글자를 찾는 테스트도 없음.

### 테스트

- 새 `i18nErrCheck.js`(33 · runAll 167개): `i18n.ko` 언어 무관 · en 표지에서 Apply 26개 `failText` = 원문 · 저장 키 301개 값 hash 고정 · 저장 키를 화면용으로 쓰지 않음.
- `i18nKeysCheck` §4: `i18n.msg` · `i18n.ko` · `globalThis.t` 키도 센다(조립 키 접두어 제외) · §5 옛 표기 검사에서 `i18n.ko` 키 제외(저장값이라 표기 유지).
- 기존 기대값을 바꾼 테스트: 없음.

### 확인

1. `failText`/`apply` 사유 7,058 조합: `8a965f0` 과 차이 0.
2. 바이트: 일반 DXF · AAMA · 곡선 밑단 × none/ko/en/ja, 인쇄 HTML 2 + expect.json × ko/en/ja — `8a965f0` 과 동일. ko 사전의 `note.*`·`err.*` 를 전부 표지로 바꿔도 동일. (Optitex 용 = AAMA 파일.)
3. 저장(소매 Ⓐ~Ⓩ 각각 적용·완료·차단 거부·재파생 차단 뒤 프로젝트 그래프 + 완료 상태 저장 파일 + 몸판·소매·칼라·디자인 완료 hash): `8a965f0` = 지금(ko) = **en + `err.*` 전체 표지**.
   (Ⓐ·Ⓑ 는 reject 없음 — 재파생 차단만. Ⓩ 는 시험 값이 거부돼 적용·완료는 비교하지 못함. 저장 파일의 `integrity` 값은 저장할 때마다 달라 빼고 비교.)
4. **발견(이번 변경 아님 · 고치지 않음)**: en 에 `note.*` 표지까지 넣으면 저장 JSON 이 달라진다 — 소매 결과 `meta`·`note` 등 `note.*` **144키**가 저장 그래프(지문)에 들어간다.
   `8a965f0` 에서도 같은 144키(2b-2 · 2b-3 에서 옮긴 것). 완료 hash 4개는 같다. 지금은 en/ja 값이 없어 바이트가 같지만, **번역을 넣으면 저장 바이트·지문이 언어를 따라간다** → 번역 전에 같은 `i18n.ko` 처리 결정 필요.
5. 브라우저(`127.0.0.1:8420` · 시작·끝 0키): «몸판을 먼저 완료해야 합니다» · «소매길이 값 확인(…)» · Ⓠ 0.9 차단 안내 원문 그대로 ·
   en 표지 → `lineQuickBoundaryReason`/`designBoundaryStatus` 가 표지, ko 복귀 → «대체선 시작점이 소매 외곽선 위에 없음» ·
   en 에서 차단 → 저장(74,006자 · 표지 없음) → 열기 → 몸판 `435afbcb` · 소매 `e290ae15` 같음 · «저장 안 된 변경» 없음 · 콘솔 오류 0.
   미검증: 인쇄 창 · 다른 소매의 개별 안내 화면 · 옆선 자석 안내 화면(함수 값만) · 외곽 반영 성공 경로 화면(하네스만).
6. runAll 전체 단일 실행 **167/167** 통과(1회 · 재실행 없음 · 골든 변경 없음).
7. «파일 저장» 버튼: `baa6d7b` · `8a965f0` **둘 다 재현**. 절차 = 원형 완료 → 디자인 시작 → 몸판·소매·칼라·Design 완료 → 재단 → 디자인: `btnSaveProject.disabled` = true.
   파일 메뉴를 열면(toggle → `sync()`) false 가 되고, 그 뒤 재단을 오가도 false. `sync()` 는 로드 때와 메뉴를 열 때만 불려서, 메뉴를 열기 전의 DOM 값만 낡아 있다(사용자가 보는 메뉴에서는 켜져 있음). 고치지 않음.

### 4a 보충: 저장되는 `note.*` 도 ko 고정 (김님 승인 · 2026-11-30)

- 확인 4 의 발견을 고침. `designSleeve?` · `sleeveCheckpoint` 의 성공 결과에 들어가는 `t("note.…")` **174곳 · 159키**를 `i18n.ko` 로(실측 144키 + 조건부 갈래 15키: Ⓐ 복원 4 · Ⓗ 1 · Ⓠ 4 · Ⓢ 1 · Ⓩ 4 · `sleeveCheckpoint` 1). 값은 그대로.
  실패 detail 3곳(Ⓡ 1 · Ⓣ 2)은 저장되지 않아 `t()` 그대로.
- `i18n.ko` 키 301 → 460(`i18nErrCheck` §2 갱신). 앱 v2026.11.30.5 · `?v=2026113005`.
- 확인: en 사전에 **모든 키** 표지 → 소매 Ⓐ~Ⓩ(Ⓩ 포함) 저장 그래프·완료 상태·hash 가 `8a965f0` 과 동일 · 표지 0개. DXF × none/ko/en/ja · 인쇄 동일(ko 표지 포함).
- 카라·주머니·재단·맞춤 길이 쪽 `t("note.…")` 는 working 에 쓰는 곳이 없음을 소스로 확인(실행 비교는 스탠드 칼라 1종·재단 인쇄/DXF 까지).
- 화면: `i18n.fromKo(글자)` — 저장된 ko 글자를 보일 때만 지금 언어로 바꾼다(ko 사전 값과 똑같은 글자만). 실제로 화면에 보이는 곳은 소매 정보 줄 4곳뿐이다
  (Ⓡ·Ⓢ·Ⓣ·Ⓤ «미확인», Ⓤ «출처 구분» — 26개 소매 정보 줄·제작 정보에서 en 표지로 확인). 나머지 키는 저장·검증용으로만 쓰여 화면에 안 나온다.
  정보 줄은 언어를 바꾼 순간이 아니라 다음 갱신(적용 등) 때 바뀐다 — 다른 정보 줄과 같음(2c).
- 새 검사 `i18nSavedBytesCheck`(15 · runAll 168개): `projectFileCheck` 를 ko · en 전체 표지로 돌려 저장 JSON · 지문 그래프(원형 + 프로젝트) · 완료 hash 4개 · 소매 Ⓐ~Ⓩ 상태를
  `372b994` 기준(`i18n-saved-baseline.json`)과 비교. 시각과 시각이 든 integrity 만 정규화. `372b994` 코드에서는 2건 실패(144키 누출)하는 것을 확인.
  (`projectFileCheck` `PROJECT_DUMP` · `i18nT` `I18N_MARK` 는 이 검사용.)
- runAll 전체 단일 실행 **168/168**(1회 · 골든 변경 없음).
- 브라우저(`127.0.0.1:8420` · 0키 → 0키 · 콘솔 오류 0): Ⓡ 정보 줄 ko 원문 → en 표지에서 다시 적용하면 `EN[…]` · 프로젝트 그래프 바이트 같음 · «저장 안 된 변경» 없음.

### 남은 것

- 2b-4b: 아래 «4b» 절에서 처리(2026-12-01). 2c: Apply 사유의 화면 번역 · 위 꼬리말.

## 4b. 나머지 파일 + 덧붙임 (2026-12-01)

- 기준 `a096f6a`. HEAD 에서 다시 뽑은 js-error **1,053행**(지시서 1,028 + 4a 에서 보류한 소매 개발자용 24 포함). 목록·추출기는 커밋하지 않음.
- 새 ko 키 **852**(js-error 786 · `storage` 36 · 버튼 24 · 2b-3 에서 넘어온 문구 6 · 전체 2,448 · `allowMissing` en/ja 각 2,447). 파일 안 같은 문장 재사용 90.
- 앱 v2026.12.01.1 · `?v=` · `LOCALE_VER` 2026120101. 보호 파일·css 무변경.

| 규칙 | 행 | 처리 |
|---|---|---|
| 1 화면 | 915 | `t()` / `i18n.msg` — `storage` 33 포함(코드 = `i18n.msg` 키) |
| 2 저장·지문 | 66 | `i18n.ko` — `ui.js` 소매 `reject?` 사유와 그 안의 «비어 있음» 류 58 · `designCuff` 8 |
| 3 개발자용(보류) | 26 | `blockMaster` 1 · `testSeed` 1 · `designSleeveR~Z` 24 |
| 4 출력(보류) | 39 | 인쇄 «확인할 것» 34(김님 결정 «그 34행만 보류») · `cutDxf` 5(i18nKeysCheck §6) |
| 5 `cutMarker`(보류) | 7 | index.html 이 불러오지 않음 |

- **보류 34행**: `cutPrint` `preflight` 의 `warnings` 12(8줄) + `cutPrep` 22(18줄 = `holeWhy` · `buttonholeMarks` 사유 · `noFoldWhy`/`halfWhy` · `foldWhy` · `pairOne` 사유 · `buttonholeWhy`).
  `guideHtml` 이 `pre.attention.concat(pre.warnings)` 를 인쇄 HTML 에 넣는다. 한국어 리터럴 그대로 · 화면 번역은 이후 결정.
- 2b-3 에서 넘어온 문구: HEAD 에 남은 9곳을 옮김(`designSleeveI/L/N/K` 4 = 기존 저장 키 재사용 · `X` 2 = `i18n.ko` · `seamMatch` · `cutPrep` · `designLineTool` 각 1 + `designLineTool` 같은 갈래 1).
- 모듈을 읽을 때 만들어지는 코드표(`cutPrep` `FAIL_TEXT` · `projectFile` `REASON_TEXT` · `designLineQuickBar`)는 getter — 언어 전환을 따라간다.
- `i18n.ko` 키 460 → **490**(기존 460개 값 무변경).

### 덧붙임

1. **storage 사유**: `localStorage` 에 저장되는 사유 글자는 없다(저장 = `arr`/`kv` JSON). `reason` 은 `i18n.msg`(코드 + 인자), 오류는 `_curveError(msg)` — `e.reason` = msg · `e.message` = 읽는 순간 번역.
   `curveAutoSaveWarned` 는 코드 + 인자 비교(`_curveReasonId`)라 같은 사유 한 번만 알림이 그대로이고 언어를 바꿔도 다시 뜨지 않는다. 목록 밖 `_curveScan` 사유 3곳도 함께.
2. **버튼**: 기존 키로 되돌림 — `btnDartMove`(«다트이동 시작» 2) · `btnSleeveReset`. 새로 찾아 함께 고침 — `btnDartMove` «취소» 2 · aria/title · `btnNeckEdit`/`btnSleeveEdit`/`btnArmEdit` · `dirtyState` 2 ·
   `btnDesignLine` · `btnDesignSelect` · `btnCutFitSel` title/aria · `stageCut` title · `btnSaveProject` title 2 · `btnCompleteDraft` 글자/title · `btnStartDesign` 글자/title · `btnApplyCollar` · `btnCollarBodyManual`.
   남긴 것(js-ui · 2c): `*StatusNote` 안내 줄(`blockStatusNote` · `designBodice/Sleeve/Collar/ResultStatusNote` · `pocketStatusNote`) · `saveCount`. JS 가 쓴 버튼 글자는 언어를 바꾼 순간이 아니라 다음 갱신 때 바뀐다.
3. **`i18nSavedBytesCheck` 15 → 24**: 칼라 5종(세일러 · 테일러드 · 후드 · 보 · 프릴)의 저장 그래프·칼라/Design hash, 앞 주머니, 재단 설정(시접·골→봉제·너치·짝·이즈 배분·수량·식서·다트)과 거부, 그 상태의 인쇄 HTML(«확인할 것» 1줄)을 ko/en 전체 표지로 비교.
   기준은 `a096f6a` 코드에서 뽑아 더함(기존 항목 값 무변경).
4. **바이트(`a096f6a`)**: 모든 수정 뒤 DXF 3종(일반·AAMA·곡선 밑단) × none/ko/en/ja · 인쇄 HTML 2 + expect.json(ko · en 전체 표지) = 동일. `note.*`·`err.*` 1,957개 표지 사본도 동일.

### 원문과 값이 다른 새 ko 키(36)

| 키 | 원문 | 새 값 |
|---|---|---|
| `err.cut-prep.no-collar` | 카라 모양 완료 전입니다(카라를 달지 않으면 카라 종류 «카라 없음» 적용) | 칼라 모양 완료 전입니다(칼라를 달지 않으면 칼라 종류 «칼라 없음» 적용) |
| `err.cut-prep.collar-changed` | 카라가 완료 뒤 바뀌었습니다 | 칼라가 완료 뒤 바뀌었습니다 |
| `err.cut-prep.collar-bodice-mismatch` | 카라가 지금 몸판이 아니라 예전 몸판 기준입니다 | 칼라가 지금 몸판이 아니라 예전 몸판 기준입니다 |
| `err.cut-prep.collar-sleeve-order` | 소매를 다시 완료한 뒤 카라도 다시 완료해야 합니다 | 소매를 다시 완료한 뒤 칼라도 다시 완료해야 합니다 |
| `err.cut-prep.candidates-11` | 완료본에 카라가 없습니다 | 완료본에 칼라가 없습니다 |
| `err.cut-prep.candidates-12` | 이 카라 종류({type})는 재단 준비에서 아직 읽지 않습니다 | 이 칼라 종류({type})는 재단 준비에서 아직 읽지 않습니다 |
| `err.cut-prep.set-dart-mode-3` | 이 다트는 입구 정리 방식을 고를 수 없습니다(지원: 앞판 진동 다트 · 뒤판 어깨 다트) | 이 다트는 입구 정리 방식을 고를 수 없습니다(지원: 앞판 암홀 다트 · 뒤판 어깨 다트) |
| `err.cut-prep.notches-of-10` | 몸판 진동 변을 찾지 못함 | 몸판 암홀 변을 찾지 못함 |
| `err.cut-prep.notches-of-11` | 진동 양 끝(어깨·옆선) 변을 찾지 못함 | 암홀 양 끝(어깨·옆선) 변을 찾지 못함 |
| `err.cut-prep.notches-of-12` | 진동의 어깨점·진동 아랫점을 정하지 못함 | 암홀의 어깨점·암홀 아랫점을 정하지 못함 |
| `err.cut-prep.notches-of-13` | 앞 진동 봉제 길이({L})가 완료 몸판 기록({recorded})과 다름 | 앞 암홀 봉제 길이({L})가 완료 몸판 기록({recorded})과 다름 |
| `err.cut-prep.notches-of-14` | 뒤 진동 봉제 길이({L})가 완료 몸판 기록({recorded})과 다름 | 뒤 암홀 봉제 길이({L})가 완료 몸판 기록({recorded})과 다름 |
| `err.cut-prep.notches-of-16` | 너치 사이 가운데 구간이 0 이하(몸판 {midBody} · 소매 {midSleeve}cm) — 진동이 너무 짧거나 이즈 배분이 맞지 않음 | 너치 사이 가운데 구간이 0 이하(몸판 {midBody} · 소매 {midSleeve}cm) — 암홀이 너무 짧거나 이즈 배분이 맞지 않음 |
| `err.design-done-marks.apply-5` | 카라 완료 | 칼라 완료 |
| `err.design-done-marks.apply-6` | 카라 변경됨 · 다시 완료 | 칼라 변경됨 · 다시 완료 |
| `err.design-line-tool.boundary-status-of-3` | 앞판·뒤판·소매 외곽만 대체합니다(카라 미지원) | 앞판·뒤판·소매 외곽만 대체합니다(칼라 미지원) |
| `err.design-line-tool.seam-fit-plan-9` | 끝점(진동점·허리점·밑단)은 자동으로 옮기지 않습니다 — «여유»로 목표를 바꾸거나, {ot} 옆선을 맞추세요 | 끝점(암홀점·허리점·밑단)은 자동으로 옮기지 않습니다 — «여유»로 목표를 바꾸거나, {ot} 옆선을 맞추세요 |
| `err.design-pocket.evaluate-2` | 주머니 {edge} 쪽이 앞판 밖(또는 열린 다트·진동·옆선·밑단 바깥)에 걸립니다 | 주머니 {edge} 쪽이 앞판 밖(또는 열린 다트·암홀·옆선·밑단 바깥)에 걸립니다 |
| `err.ui.front-armhole-unmeasured` | 앞 진동둘레 측정 불가 | 앞 암홀둘레 측정 불가 |
| `err.ui.back-armhole-unmeasured` | 뒤 진동둘레 측정 불가 | 뒤 암홀둘레 측정 불가 |
| `err.ui.armhole-unmeasured` | 몸판 봉제 진동 길이 측정 불가(복원 기록 불일치) | 몸판 봉제 암홀 길이 측정 불가(복원 기록 불일치) |
| `err.ui.no-cap-line` | 진동밑 연결이 끊김 | 암홀 밑 연결이 끊김 |
| `err.ui.no-body-armhole` | 몸판 진동선을 찾을 수 없습니다 | 몸판 암홀선을 찾을 수 없습니다 |
| `err.ui.ambiguous-bust-line` | 몸판 가슴선(진동밑점)을 하나로 특정할 수 없습니다 | 몸판 가슴선(암홀 밑점)을 하나로 특정할 수 없습니다 |
| `err.ui.unknown-collar-preset` | 알 수 없는 카라 프리셋 | 알 수 없는 칼라 프리셋 |
| `err.ui.unknown-collar-family` | 알 수 없는 카라 종류 | 알 수 없는 칼라 종류 |
| `err.ui.no-collar` | 카라 적용 필요 | 칼라 적용 필요 |
| `err.ui.source-mismatch-3` | 카라 출처가 몸판 완료본과 다름 | 칼라 출처가 몸판 완료본과 다름 |
| `err.ui.no-body` | 카라 본체 적용 필요 | 칼라 본체 적용 필요 |
| `err.ui.no-collar-2` | 카라 완료 필요(카라를 달지 않으면 «카라 없음 적용») | 칼라 완료 필요(칼라를 달지 않으면 «칼라 없음 적용») |
| `err.ui.collar-changed` | 카라 변경됨 · 다시 완료 필요 | 칼라 변경됨 · 다시 완료 필요 |
| `err.ui.collar-bodice-mismatch` | 카라 출처가 몸판과 다름 | 칼라 출처가 몸판과 다름 |
| `err.ui.collar-sleeve-order` | 카라 소매 순서 확인 필요 | 칼라 소매 순서 확인 필요 |
| `note.project-file.save-title` | … 몸판·소매·카라 작업·완료 상태 … | … 몸판·소매·칼라 … |
| `note.ui.btn-collar-none` | 카라 없음 적용 | 칼라 없음 적용 |
| `inspector.insp.btn-apply-collar`(기존 키 재사용) | 카라 적용 | 칼라 적용 |

### 글자로 동작을 가르는 곳

- `designLineTool` `_firstClause` 가 사유를 « — » 에서 잘라 짧게 보인다(화면 표시만 · 판정 아님) — 번역문에서는 자리가 달라질 수 있다(2c).
- 그 밖에 옮긴 글자를 `===`·`indexOf`·`includes`·정규식·`.replace` 로 읽는 앱 코드 없음(`ui.js` `indexOf` · `cutPrep` `split(":")` 는 코드 비교).

### 테스트

- 소스 글자·옛 표기 기대값: `i18nLogicTextCheck` 2 · `lineAutoSelectCheck` · `designDoneMarksCheck` · `boundaryPreviewCheck`(칼라) · `cutLayoutCheck` 1항목 · `cutGrainCheck` · `cutPairCheck`(뜻 유지 — 키 + ko 값). 전역 `t`: `seamAllowanceCheck` · `designButtonsCheck`. 키 수·hash: `i18nErrCheck`.
- runAll 전체 단일 실행 **168/168**(첫 전체 실행은 위 검사 7개 실패 → 고친 뒤 처음부터 다시). 골든 변경 없음.
- `i18nSavedBytesCheck` 가 작업 중 한 번 «덤프 파일 없음» 으로 멈춤 — 이후 단독 4회·덤프 14회·전체 실행에서 재현 안 됨. 원인 미확인 · 다시 나면 자식 출력이 보이게 함.
- 브라우저(`127.0.0.1:8420` · 0키 → 0키 · 콘솔 오류 0): 다트·소매산 리셋 버튼 ko/en 표지 왕복 · 가져오기 사유 3종 ko 원문/표지 · 주머니·재단 사유 표지 · en 표지에서 프로젝트 그래프 같음 · 저장 → 열기 → 같은 몸판 hash · 저장 안 된 변경 없음.
  미검증: 실제 저장소 손상·용량 초과 alert 화면(하네스만) · 인쇄 창 · 소매 거부가 실제로 저장되는 화면 경로(하네스만) · 칼라 안내 화면 개별.
