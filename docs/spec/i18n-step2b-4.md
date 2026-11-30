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

### 남은 것

- 2b-4b: 나머지 20파일 1,028행 + 2b-3 에서 넘어온 12행. 2c: Apply 사유의 화면 번역 · 위 꼬리말.
