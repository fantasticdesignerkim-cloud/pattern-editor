# 다국어 2c — 저장된 한국어 화면 번역 · 바로 다시 그리기 · 도면 위 글자 (2026-12-01)

- 기준 `e392924`. 앱 v2026.12.01.2 · `?v=`(고친 파일만) · `LOCALE_VER` 2026120102. 영·일 번역 없음. 보호 파일·css 무변경.
- 새 ko 키 **56개** · 쓰지 않게 된 키 삭제 1(`err.ui.bodice-status-view-1` → 완성 문장 키 2개) · 전체 2,448 → 2,503.
- `js/i18n.js` 추가(화면 전용 — 저장·hash·DXF·인쇄에는 쓰지 않는다): `lazy(f)` = 그릴 때마다 `f()` · `saved(글자)` = 그릴 때 `fromKo` · `onChange(f)` = 언어를 바꾼 뒤 `f()`. `t`·`msg`·`cat`·`show`·`ko`·`fromKo` 는 그대로.

## 가. 저장된 한국어를 보여 줄 때 번역 (86곳 · 저장값 무변경)

| 곳 | 수 | 방법 |
|---|---|---|
| `sleeve[A-Z]Apply` 정보 줄 «⚠ 차단» | 26 | `i18n.fromKo(s.blocked.text)` |
| `ui.js` 패널 `blocked.text` 안내 | 26 | `i18n.saved` |
| `ui.js` `reject[C-Z]` 안내 | 24 | `i18n.saved(text)` · «소매 Ⓘ 적용 불가: » 앞말은 저장하지 않는 세 번째 인자로 분리(저장 글자 그대로) |
| Ⓐ(2)·Ⓑ(1) 적용 실패 · 커프스(2)·EL(2) 사유 | 7 | `i18n.saved` |
| 수동 외곽 수정 해제 사유 | 1 | `i18n.saved(dropped.reason)` |
| `sleeveSplit` · `designLineTool` 차단 사유 | 2 | `i18n.fromKo`(그 문장 자체는 js-ui — 한국어) |

- 원문 그대로 보이는 것: `i18n.ko` 490키 중 **인자가 든 15키**
  (`note.design-sleeve-x.unconfirmed-4` · `err.sleeve.cannot-make` · `err.sleeve-a.cuff` · `err.sleeve-c.fairing` · `err.ui.apply-sleeve-i-2 · t-1 · p-1 · o-1 · m-1 · h-1 · h-2 · g-2 · f-1` · `err.ui.read-sleeve-t-inputs-1 · 2`)와
  앞말이 붙어 저장되는 글자(«출발 소매 Ⓐ: » + 사유) · 옛 저장 파일의 옛 표기.
- `fromKo` 는 값이 같은 키가 여럿이면 사전의 앞 키를 고른다(저장 키 10개가 다른 키와 값이 같음) — 3단계에서 두 키의 번역이 다르면 앞 키 번역이 보인다.

## 나. 언어를 바꾸면 바로 다시 그리기

- `i18n.show` + `i18n.msg`: `blockStatusNote` · `designBodiceStatusNote` · `designSleeveStatusNote` · `designCollarStatusNote` · `designResultStatusNote` · `pocketStatusNote` · `saveCount`. 남은 한국어 고정 문구를 키로 옮김(새 키 56 중 다 5 · 라 7 을 뺀 44: 상태 안내 42 + `saveCount` 2).
- 정보 줄(26개 소매 공용): `i18n.onChange` 로 `renderSleeveAInfo` — 읽기만 한다. `update…UI` 를 다시 부르는 방법은 쓰지 않았다(`updateSleeveCheckpointUI` 가 낡은 외곽 수정을 지우는 `prune` 을 부른다).
- 사유는 코드로 기억(`lazy(() => …FailStr(code))`). `statusNote.textContent +=`(외곽 수정 해제) → `cat`. `noteSleeveKept`(적용 실패 뒷말)도 앞 안내의 키를 지킨다. `designPocket.previewFor` 캐시 키에 언어.
- 검사한 때의 언어로 남는 것: 절개선 거부 사유 `cutRejects[].reason` · `buttonholeReject` · `pocketReject`. 옮기지 않음: `collarCPFailStr` 의 «… 형상 오류(…)» · `ui.js` 칼라 안내 1곳의 `textContent` 이어 붙이기(`collarStandOutdated`).

## 다. `frillCollarSummary(...).replace(...)`

- `frillCollarBody(m)`(꼬리 없는 msg · 키 3) + 쓰는 자리에서 « · 세션 전용». ko 글자는 같다.
- 같은 모양(한국어 정규식·replace)이 남은 곳(목록만): `sleeve.js`(보호) 6줄 · `layer.js` 27 · `inspectorInsights.js` 39~43 · 68~69.

## 라. `designLayout` 프린세스 수치 5곳 → 키 7 (`t()`)

- 판정: `princessLabels().notes[].text` 를 읽는 앱 코드는 `render.js` `_appendPrincessAnnotation`(화면 SVG `<text>`)뿐. working·저장·지문·완료 hash·인쇄·DXF 에 들어가지 않고, SVG 를 내보내는 코드(`XMLSerializer`·`outerHTML`·`toDataURL`)도 없다. 언어 전환 때 `render()` 가 다시 그린다.
- 3단계 주의: `layer.js` 가 글자 첫머리(숫자 · EL · SL …)로 레이어를 나눈다 — 번역문을 그 글자로 시작하지 않는다.

## 마. 인쇄 언어 — «확인할 것» 목록만 화면 언어 (김님 결정 2026-12-01)

- 앱 v2026.12.01.3 · `?v=`·`LOCALE_VER` 2026120103. 새 ko 키 **36**(전체 2,539): `note.cut-print.check-*` 15(알림 14 · 제목 1) · `note.cut-prep.why-*` 21. 원문과 다른 ko 값 없음.
- 옮긴 것: `cutPrint` `preflight` 의 `warnings` 8줄 · `attention` 5줄(맞춤 보류 · 수량 미정 · 식서 보류/미정/표시 못함 — 34행 밖이지만 같은 목록) · 안내 쪽 제목 «확인할 것» · `cutPrep` 사유 18줄(보류 34행 포함).
- 그대로(한국어): 도면 · 조각 라벨 · 치수 · 쪽 띠 · 사전 점검 표 · 인쇄 설정/이어 붙이기 설명 · 문서 제목 · 파일명 · 알림이 없을 때의 한 줄(«수량·식서는 모두 …»). 목록 문장 안의 조각·맞춤 이름(인자)도 한국어.
- 같은 문자열을 읽는 화면(인쇄 점검 창 목록 · 재단 준비 «참고»)도 화면 언어를 따른다. 저장·hash·DXF 에는 들어가지 않는다.
- 확인: ko 인쇄(기본 · 여백7/겹침20 · expect.json · 알림 6줄짜리) = `e392924` 와 같은 바이트. en·ja 표지 인쇄 = `<html lang>` · 목록 제목 · 목록 6줄만 다름(diff 로 확인). `cutPrintCheck` §2b(7) · `i18nSavedBytesCheck` 25(en 인쇄의 목록을 ko 로 바꿔 놓으면 기준과 같음 · 기준 파일 무변경).
- runAll: 모든 수정 뒤 전체 단일 실행 **168/168**(1회 · 실행 앞뒤 diff 해시 같음 · 골든 변경 없음)

## 원문과 값이 다른 새 ko 키 (6)

| 키 | 원문 | 새 값 |
|---|---|---|
| `note.ui.collar-status-none` | 카라 없음 선택 · 카라 완료 불필요 · 세션 전용 | 칼라 없음 선택 · 칼라 완료 불필요 · 세션 전용 |
| `note.ui.collar-status-invalidated` | 몸판 변경으로 카라 무효 · 다시 완료 필요 | 몸판 변경으로 칼라 무효 · 다시 완료 필요 |
| `note.ui.collar-status-changed` | 카라 변경됨 · 다시 완료 필요 · 세션 전용 | 칼라 변경됨 · … |
| `note.ui.collar-status-sleeve-step` | 카라 완료됨 · 소매 단계 변경됨 · … | 칼라 완료됨 · … |
| `note.ui.collar-status-done` | 카라 완료됨(원형 v…) · 세션 전용 | 칼라 완료됨(원형 v{v}) · 세션 전용 |
| `note.ui.collar-status-done-same` | 카라 완료됨(변경 없음) · 세션 전용 | 칼라 완료됨(변경 없음) · 세션 전용 |

- 기존 키를 다시 쓰며 바뀐 것: «카라 미완료 · 세션 전용» → `inspector.insp.design-collar-status-note` «칼라 미완료 · 세션 전용».

## 테스트·확인

- 새 검사 `i18nMsgCheck` §5(8). 소스 글자 기대값: `bodiceStatusNoteCheck`(문구를 `String()` 으로) · `dartSourceCheck` 1 · `sleeveIntegrationCheck` 3. sandbox: `tempDefaultCurveCheck` 에 `i18n`.
- 바이트(`e392924`): DXF 3종(일반·AAMA(=Optitex 용)·곡선 밑단) × none/ko/en/ja · 인쇄 HTML 2 + expect.json(ko · en 전체 표지) 동일. `i18nSavedBytesCheck` 24. `note.*`·`err.*` 2,012개를 표지로 바꾼 ko **임시 사본**으로 DXF 3 · 인쇄 3 동일(화면 번역을 더한 뒤).
- 사고 기록: 첫 표지 시험에서 `cd` 실패를 확인하지 않아 작업 폴더 `ko.js` 를 표지로 덮었다 → `git show e392924:js/locales/ko.js` + 2c 키로 복구(키·값 대조 · 표지 0). 이후 표지 시험은 `fs.readFileSync` 를 임시 사본으로 돌려 작업 폴더를 쓰지 않는다.
- runAll: 모든 수정 뒤 전체 단일 실행 **168/168**(실행 앞뒤 diff 해시 같음 · 골든 변경 없음). 앞선 전체 실행 2회는 실패 — 1차 4개(앱 버전 aria-label 미갱신 3 · `tempDefaultCurveCheck` sandbox 에 `i18n` 없음) → 고침, 2차 1개(`i18nSavedBytesCheck` «덤프 없음(en 표지) status=null signal=SIGSEGV» — 자식 node v24.16.0 이 죽음 · 시스템 충돌 기록 12:35 · 코드 무변경 · 단독 2회 24/24) → 전체를 다시 돌림
- 브라우저(`127.0.0.1:8437` · 시작·끝 0키 · 페이지 오류 0): en 표지 ↔ ko 전환에 상태 안내 줄 6 · `saveCount` · Ⓡ 정보 줄 «미확인» · 저장된 거부 사유(Ⓡ 범위 밖 입력) · 프릴 칼라 안내가 바로 바뀌고 돌아온다. 프로젝트 그래프 같음. en 저장본 = ko 저장본(표지 0), 다시 열어 hash 4개(`2779faf5`·`569bd83e`·`79128663`·`d093f60`) 같음 · «저장 안 된 변경» 없음.
- 지난번 미검증 4곳: 소매 거부가 저장되는 화면 경로 = 확인 · 칼라 안내 화면 = 프릴만 확인 · 저장소 손상·용량 초과 = 알림 글자와 `saveCount` 확인(`alert` 를 가로채 글자만 봄 — 실제 대화상자는 미검증) · 인쇄 = 사전 점검 창만 확인(시험 조합은 시접선 미완으로 막힘 — 인쇄 창은 미검증).
- 보이지만 이번 변경과 무관한지 확인하지 않은 것: 다시 열기 1회 28초(runAll 과 동시 실행 중).
