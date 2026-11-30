# 다국어 2b 뒷부분 ② — 안내 키 기억 · 2b-2 보류 · 동적 안내(js-note) (2026-11-30)

- 기준 `8a709f5`. 목록 = `strings-inventory.csv`(`f8851cd`)를 HEAD 에서 다시 뽑아 셈 — 종류 `js-note` · 비고 `동적 연결`:
  **293행 · 원문 225 · 소스 줄 168 · 파일 11**(지시서와 같음). 목록·추출기는 저장소에 넣지 않았다.
- 새 ko 키 **207개**(전체 1,213 · `allowMissing` en/ja 각 1,212). 영·일 번역 없음.
- 바꾼 앱 파일 12개 + `js/i18n.js` · `js/locales/ko.js` · `index.html`(`?v=2026113003` 13곳 · 앱 버전 v2026.11.30.3) · `LOCALE_VER` 2026113003.
- 보호 파일(`draft.js` · `sleeve.js`) · 0단계 보류 9곳 · js-error · js-ui · css 는 손대지 않았다.

## 가. 안내 키 기억 (`js/i18n.js` — `t()` 는 그대로)

| 함수 | 하는 일 |
|---|---|
| `i18n.msg(key, params)` | 얼린 `{key, params}` · `String()` = 그때 언어의 `t()` · 인자 값이 msg/cat 이면 같이 그림 |
| `i18n.cat(sep, parts)` | 문자열·msg 를 `sep` 로 이음 — 원문이 « · » 로 목록을 이은 곳만(4곳) |
| `i18n.show(el, m)` | msg/cat 이면 기억 + `String(m)` · 문자열이면 기억을 지우고 `textContent = m` 과 같음 · `el` 없으면 무시 |
| 언어 전환(`finish`) | 기억한 요소만 다시 그림 — 지금 글자 = 마지막으로 쓴 글자일 때만 · `isConnected === false` 면 잊음 |

- 안내 작성 함수 13개(`ui.js` 7 · `designLineTool.js` 4 · `cutPrep.js` `setNote` · `dartMove.js` `setHint`) + `projectFile.js` `note` = `i18n.show`. 이름·id·호출 모양 그대로.
- `*Note` 요소에 바로 `.textContent =` 하던 곳: **`ui.js` 69 + `designLineTool.js` 1 = 70곳** → `i18n.show(요소, 같은 식)`(값은 대부분 아직 문자열 — js-ui 범위).
  `designLineQuickBar.js` 의 8곳(사유·힌트 칸)은 `*Note` 요소가 아니고 매 sync 마다 다시 쓰므로 그대로 둔다.
- 2b-2 의 `t("note.…")` 가 위 함수에 바로 들어가던 곳 → `i18n.msg`: **139곳**(직접 132 · 삼항 갈래 7).
- 지금 앱 전체: `i18n.msg(` 330 · `i18n.show(` 84 · `i18n.cat(` 4 · `globalThis.t(` 13.
- msg 는 화면 안내에만 쓴다. 결과 객체·저장·hash·DXF·인쇄 필드(`note`·`basis`·`ref`·`rule`·`easeBasis`·`notes[]`·`unconfirmed[]`·`cardMsg`·`drawHint`·확인창 글자)는 `t()` 문자열.
- 하네스: `i18nT.patchVm()` 이 sandbox 에 `i18n` 이 없으면 ko `i18n`(msg·cat·show) 도 넣는다(126 파일 무변경). `cutDxfCheck` 언어 모드는 `sb.i18n = sb.window.i18n`.
  새 suite **`i18nMsgCheck.js`**(30) — runAll 166개.

## 나. 2b-2 보류 30곳

- `+` 로 이은 18곳: 모두 아래 «다» 방식으로 처리(문장 하나 = 키 하나 · 갈래마다 키).
- 지역 `t` 가 가리는 12곳: 지역 변수 이름은 그대로 · 결과 필드는 `globalThis.t(…)`(`designSleeveF` 3 · `designSleeveG` 5), 화면 안내는 `i18n.msg(…)`(`cutPrep` 1 · `designLineTool` 3).
  하네스 vm 에서 `globalThis.t` = patchVm 의 `t` 임을 확인.
- `designCuff.js` `SOURCE.book «패턴학교»` = 완료 hash 에 들어감 → **영구 원문**(손대지 않음).

## 다. 동적 안내 293행

| 파일 | 행/줄 | 처리 |
|---|---|---|
| `ui.js` | 189/95 | 키 106 |
| `designLineTool.js` | 37/23 | 키 38(보류 3곳 포함) |
| `cutPrep.js` | 32/20 | 키 31(보류 4곳 포함) |
| `dartMove.js` | 10/10 | 키 13 |
| `projectFile.js` | 8/8 | 키 7 |
| `seamMatch.js` | 3/1 | 키 2 |
| `designSleeveR/T/X.js` | 2/1 · 1/1 · 3/1 | 키 1 · 1 · 1 |
| `designLayout.js` | 5/5 | **보류** — notes `text` 가 `at` 좌표로 `render.js` SVG `<text>` 에 그려지는 **도면 주석** |
| `cutDxf.js` | 3/3 | **보류** — 화면 목록(재단 패널 `ui.msg`)이지 DXF 안은 아니지만, `i18nKeysCheck` §6 계약 «cutDxf.js 는 사전·t() 를 쓰지 않는다» 와 충돌. 옮기려면 notes 를 코드로 돌려주고 `cutPrint.js` 가 번역하는 구조 변경 필요(범위 밖) |

- 조각 난 문장은 한 키로 합침. 숫자·cm·기호는 지금 함수(`fmtL` · `toFixed` · `c2s` · `fmtMm`)로 만든 문자열을 `{자리}` 에.
  갈래마다 문장이 다르면 키를 나눔(예: 앞판/뒤판 · 원본/거울 쪽 · 완만 곡선/직선 · 경고 유무). 한국어 조각을 인자로 끼워 문법을 만들지 않음 — 인자는 숫자 · 기호(Ⓐ…) · 이름(조각·프리셋 라벨) · 사유 문자열(js-error 범위)뿐.
- 출처 글자(`[패턴학교] P.164 «…»`)는 값 안에 그대로. 식서 출처 상수 `GRAIN_P169` 는 `{ref}` 로 넣음(번역되지 않는 출처).
- `cat` 4곳: `designLineTool` 외곽 반영됨 + 절개선 유효성 · `ui.js` 단추 + 단춧구멍 · 스탠드 칼라 측정(선택 항목 3개) · 밴드 측정 + 기초선.
- 사용하지 않게 된 지역 변수 3개 삭제(`dartMove` `label` · `sideLabel`, `designLineTool` `pk`).
- 원문 중 js-error 행으로 분류된 조각이 문장 안에 있던 곳(«절개선 아님» · «대체선 아님» · «소매 기준 없음»)은 그 문장 키에 함께 들어감.

## 원문과 값이 다른 새 ko 키 (12)

| 키 | 원문 | 새 값 |
|---|---|---|
| `note.design-sleeve-r.fail-note-1` | 소매 폭선 위에서 «교차점 아래 길이 같음» 해가 N개 — … | 소매통선 위에서 … |
| `note.design-sleeve-t.fail-note-1` | 소매 폭선 위에서 «소매산 = 몸판 진동 길이» 해가 N개 | 소매통선 위에서 «소매산 = 몸판 암홀 길이» 해가 {n}개 |
| `note.cut-prep.notes-1` | 진동 아랫점 Nµm 정합(…) | 암홀 아랫점 {um}µm 정합(…) |
| `note.design-line-tool.draw-hint-4` | 점이 찍히지 않음 — 카라 안을 누르세요(…) | … 칼라 안을 … |
| `note.ui.set-buttons-note-7` | … 최종 Design 완료에 보존(몸판·소매·카라 완료에는 …) | …·칼라 완료에는 … |
| `note.ui.set-sleeve-note-50` | 소매 Ⓣ · 셔츠 슬리브(몸판 Ⓐ 진동에 직접 제도 · …) | … Ⓐ 암홀에 직접 제도 … |
| `note.ui.set-sleeve-note-69` · `70` | 소매 Ⓐ · 몸판 진동둘레 기준 · … | 소매 Ⓐ · 몸판 암홀둘레 기준 · … |
| `note.ui.set-sleeve-note-89` | 소매 (기호) 의 소매산은 몸판 진동둘레에서 정해집니다 · … | … 몸판 암홀둘레에서 … |
| `note.ui.set-collar-note-39` | «카라 없음 적용»을 누르면 지금 카라 형상과 카라 완료가 지워집니다 · … | «칼라 없음 적용»을 누르면 지금 칼라 형상과 칼라 완료가 … |
| `note.ui.set-collar-note-40` | 〃 (직접 수정한 위 칼라 포함) | 〃 |
| `note.ui.set-collar-note-41` | «카라 없음 적용»으로 카라 없이 진행합니다 · … | «칼라 없음 적용»으로 칼라 없이 … |

- 그 밖의 195개는 공백까지 원문과 같다(«칼라 폭»·«칼라 본체»·«[패턴학교] … «칼라의 SNP…»» 는 원문이 이미 칼라).
- 버튼 «카라 없음 적용»(js-ui)은 아직 옛 표기 — 안내(«칼라 없음 적용»)와 한동안 다르다(2c).

## 글자로 동작을 가르는 곳

- 옮긴 문구를 앱 코드가 `===`·`includes`·`indexOf`·정규식·`.replace` 로 읽는 곳: **없음**.
- `ui.js` `frillCollarSummary(m).replace(" · 세션 전용", "")`: `frillCollarSummary` 의 문구는 이번 범위(목록 행)에 없어 아직 한국어 리터럴 — 동작 같음.
  옮길 때(2c)는 요약을 «세션 전용» 없는 키와 붙인 키로 나누고 `replace` 를 없앤다(제안 · 미착수).
- 테스트 기대값 1곳: `cutPrepIntegrationCheck` «진동 아랫점 3.6µm 정합» → «암홀 아랫점 …»(검사 의미 그대로).

## 확인

1. 바이트: `8a709f5` 출력과 i18n 없음·ko·en·ja 의 일반 DXF · AAMA(Optitex 용) · 곡선 밑단 DXF, 인쇄 HTML 2개 + expect.json — 전부 `cmp` 동일.
   (인쇄는 `cutPrintCheck` 에 언어 모드가 없어 i18n 없음만.)
2. 표지: `note.*` 722개(515 + 207) 값을 `§키§` 로 바꾼 임시 사본 — DXF 3 × 4언어 · 인쇄 3 모두 동일(파일 이름 hash `616d0493` · `a7f62efe` 그대로).
3. `i18nKeysCheck` 54 · `i18nMsgCheck` 30 · `i18nLogicTextCheck` 19 · `appleUiCheck` 39.
4. runAll(전 165/165 → 166개): 1차 단일 실행 164/166 — 소스 정규식 검사 2개가 옛 코드 모양을 찾음
   (`sleeveIntegrationCheck` §6a Ⓐ 실패 분기 4 → `i18n.msg(…)` 모양 · `bodiceStatusNoteCheck` §0 `statusNote.textContent = view.text` → `i18n.show(statusNote, view.text)`) —
   검사 의미 그대로 기대값만 고침 → 2차 전체 단일 실행 결과는 커밋 메시지에 적는다.
5. 브라우저(`127.0.0.1:8420`, 시작·끝 0키, `dorobo.ui.lang` 지움): 다트 «앞판 외곽선을 클릭하세요» → 외곽 근처 클릭 «앞판 외곽선 근처를 클릭하세요 x=-1.7 y=21.0» ·
   en 에 표지 값 `EN-TEST x={x} y={y}` 임시 주입 → English 전환 즉시 «EN-TEST x=-1.7 y=21.0» → 한국어 복귀 원문 · 앱이 직접 바꾼 글자(`projectFileNote`)는 en/ko 전환에도 그대로 ·
   원형 완료 → 디자인 → 몸판 완료 → 소매 적용 «소매길이 52cm · 소매부리 30cm(직선) · 세션 전용»(키 기억) → 스탠드 칼라 A 적용·완료 → Design 완료 → 재단 DXF·AAMA(`3c50aea3` · 144,744 / 162,408 B) →
   프로젝트 저장 «프로젝트 저장: pattern-project_… · 몸판 완료 · …» → 열기 확인 → «프로젝트 열기 완료: B83/W64/BL38 · 원형 v1 · …» → 재단 DXF·AAMA 같은 hash·크기.
   DXF 파일을 프로젝트 열기에 넣어 «열지 않음(현재 작업 그대로) · 깨진 파일입니다(…)» 도 확인.
- 미검증: 인쇄 창 자체 · 다트 벌림 «다트 벌림: …cm / 최대 …cm»(드래그 — 하네스만) · 소매 Ⓑ~Ⓩ 개별 안내 · 칼라 종류별 측정 안내 · 패턴선 도구 안내(하네스만).
- 관찰(이번 변경과 무관해 보임 · 미조사): 재단에서 디자인으로 돌아온 뒤 «파일 저장» 버튼이 `projectFile.sync()` 전까지 비활성으로 남았다.

## 다음(2b-4 · 2c)

- js-error 1,707행. `cutDxf.js` notes 3 · `designLayout.js` 도면 주석 5 의 처리 방식 결정.
- 추출기가 2b-2 뒤 다시 `js-note` 로 분류하는 정적 문구 10행(`designSleeveI/K/L/N/W/X/Z` · `seamMatch:124`)과
  `js-error` 로 분류된 동적 2행(`cutPrep` 단춧구멍 사유 · `designLineTool` «분할 불가: » + `v.reason`) — 이번 목록(HEAD 293행) 밖이라 그대로.
