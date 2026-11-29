# 다국어 2b 앞부분 — HTML 합성어 반영 · alert·confirm → 사전 (2026-11-30)

- 기준 `7347d22`. 영·일 번역 없음(새 키 22개는 ko 만 · `allowMissing` en/ja 각 490).
- 2b 뒷부분(js-note · js-error)·2c(js-ui)는 이 문서 범위 밖이다.

## 합성어 (형건님 결정 2026-11-29 23:31 · index.html 화면 글자 + ko.js 값만)

| 원문 | 바꾼 표기 | index.html 화면 글자 |
|---|---|---|
| 소매 폭선 | 소매통선 | 6 (소매통선 위치 · 소매통선(책 5 … · 소매통선 위 소매 아랫점 ×4) |
| 진동선 · 진동선에 | 암홀선 · 암홀선에 | 3 |
| 진동 아랫점 | 암홀 아랫점 | 17 |
| 진동 호 | 암홀 호 | 8 |
| 진동 합류 | 암홀 합류 | 8 |
| 진동 접점 | 암홀 접점 | 3 |
| 몸판 진동 · 원래 진동 · 진동에서/에/을/과 | 몸판 암홀 · 원래 암홀 · 암홀에서/에/을/과 | 10 |
| 진동 둘레 | 암홀 둘레 | 1 |
| 합계 | | 56 (소매 폭선 6 · 진동 50) |

- 화면 글자에는 «진동둘레»(붙여 씀)·«진동밑» 이 없었다 — 주석에만 있어 그대로 둔다.
- 주석·script 안의 «진동» 은 바꾸지 않았다(주석·script 8줄).
- 보류 1: Ⓦ 뒤 소매통 title 의 «… 같은 현 길이로 **폭선** …» — «소매 폭선» 이 아니라 «폭선» 단독이라 결정 목록 밖. 그대로 둔다.
- JS 가 만드는 글자(캔버스 «앞진동 20.5cm», 인사이트 «진동둘레 AH», 상태 «카라 없음(선택)» 등)는 2b 뒷부분·2c 범위 — 그대로다.

## alert · confirm → 키 (`dialog.*`)

| 파일 | 자리 | 키 |
|---|---|---|
| storage.js | saveCurveData ×4 | `dialog.storage.save-nothing` · `save-missing-point {detail}` · `save-failed {reason}` · `save-done {b}{w}{bl}` |
| storage.js | autoSaveCurveData | `dialog.storage.autosave-failed {reason}` |
| storage.js | exportData ×2 | `dialog.storage.export-failed {problems}` · `export-empty` |
| storage.js | importDataFromFile ×3 | `import-done {imported}{before}{after}` (+ 줄 `import-duplicates {duplicates}` · `import-applied` / `import-not-applied`) · `import-failed {detail}` · `read-failed` |
| storage.js | 소매산선·저장선 불러오기 ×4 | `sleeve-loaded` · `sleeve-none` · `curve-none` · `curve-loaded` |
| storage.js | exportDXF ×3 | `dxf-no-measurements` · `dxf-no-lines` · `dxf-done {count}` |
| projectFile.js | 열기 확인 ×2 | `dialog.project-file.open-confirm-unsaved {file}` · `open-confirm-replace {file}` |

- 가져오기 결과는 줄마다 한 문장(키)이고 코드가 `\n` 으로 잇는다(줄이 조건부라서). 결과 글자는 원문과 같다.
- `{detail}`/`{reason}`/`{problems}` 에 들어가는 사유 글자(예: «JSON 파일이 아니거나 내용이 깨져 있습니다.»)는 js-error — 2b 뒷부분.
- 화면 글자로 동작을 가르는 곳·저장 프로젝트에 담기는 글자·DXF/인쇄에 들어가는 글자는 이번 문구 중에 없다.
- 하네스: 앱 파일을 vm 에 올리는 검사 5개는 `test/harness/i18nT.js`(실제 i18n.js 의 t · ko)를 sandbox 의 `t` 로 넣는다.

## 확인

- DXF(일반 · AAMA = Optitex 용 · 곡선 밑단) · 인쇄 HTML: `7347d22` 출력과 ko/en/ja 모두 바이트 동일.
- 브라우저(`127.0.0.1:8420` 격리 origin, 시작·끝 0키): 암홀선·소매통선·암홀 아랫점 표시 · en/ja 에서 정적 글자·알림 한국어 유지 ·
  알림 2길(불러오기·JSON 다운로드, 빈 저장소) · 원형 → 디자인 → 몸판·소매 → 카라 없음 → Design 완료 → 재단 → DXF·AAMA ·
  프로젝트 저장 → 같은 세션에서 열기(교체 확인 문구) → 재단 AAMA 크기 동일(153,424 B) · 콘솔 오류 0.
- 미검증: 인쇄 창(브라우저 창이 인쇄 대화상자를 막음 — 헤드리스 바이트 비교만), «저장하지 않은 변경» 확인 문구(헤드리스 projectOpenRaceCheck §9 만),
  곡선 저장·가져오기 성공 알림(실제 저장소 쓰기를 피함 — 헤드리스 curveStoreSafetyCheck 만).
