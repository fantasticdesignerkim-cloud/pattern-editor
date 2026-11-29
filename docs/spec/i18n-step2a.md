# 다국어 2a — index.html 정적 글자 → 사전 (2026-11-29)

- 기준 `4e02971` · 정적 글자 503요소(본문 376 = 순수 글자 366 + 입력칸과 섞인 글자 10 → `<span data-i18n>` 로 감쌈 · title 149 · aria-label 29 · placeholder 1)
- `js/locales/ko.js` 키 469개(서로 다른 값마다 한 키 · 처음 나온 자리 이름 · `header.menu.language` 재사용). en/ja 는 번역 없음 → `allowMissing` 각 468.
- 옮기지 않은 것: `#appVersion` 본문·aria-label(versionHelper 형식), 브랜드 `DOROBO`, HTML 주석.
- `js/i18n.js`: 앱 JS 가 바꿔 둔 글자·속성(다트 버튼 «취소», 비활성 사유 title 등)은 언어를 바꿔도 덮지 않는다(마크업 원문을 앱 스크립트보다 먼저 기억 → 지금 값이 마지막으로 쓴 값과 같을 때만 쓴다).

## 표기 (형건님 결정 2026-11-29 22:45 · 이번엔 index.html 만)

| 표기 | index.html 화면 글자 | 처리 |
|---|---|---|
| 카라 → 칼라 | 8곳 (칼라 탭 · 칼라 종류 · 칼라 적용 · 칼라 본체 적용 · 칼라 완료 · 칼라 모양 완료 · 칼라 미완료 · 저장 범위 안내) | 반영 |
| BL 등길이 → 등길이 | 1곳 (원형 치수 라벨 · `id="inpBL"` 그대로) | 반영 |
| 소매 폭(폭 자체) → 소매통 | 16곳 (소맷부리 (뒤 소매통 ×) ×5 · Ⓣ/Ⓤ/Ⓥ/Ⓦ 뒤 소맷부리 = 뒤 소매통 × · Ⓥ/Ⓦ 뒤·앞 소매통 — · Ⓧ 소매통 × 3/4 · 플레어 계수 (× 소매통) · Ⓐ 소매통 × 계수) | 반영 |
| 소매 폭선 | 6곳 (소매 폭선 위치 · 소매 폭선(책 5 … · 소매 폭선 위 소매 아랫점 ×4) | **보류** — 합성어. 제안: «소매통선» (袖幅線 / sleeve width line) |
| 진동 | 50곳 (진동선 1 · 진동 아랫점 · 진동 호 · 진동 합류 · 진동 접점 · 몸판 진동 · 원래 진동 둘레 · 진동밑 등) | **보류** — 합성어. 제안: 진동선 → 암홀선 · 진동 둘레 → 암홀 둘레 · 진동 아랫점 → 암홀 아랫점 · 진동 호 → 암홀 호 · 진동 합류 → 암홀 합류 · 진동 접점 → 암홀 접점 · 진동밑 → 암홀 밑. JS 표기와 함께 2b/2c 에서 결정 |

## JS·보호 파일의 옛 표기 (변경 없음 · 목록만)

| 표기 | JS 전체 | 많은 파일 | 보호 파일 |
|---|---|---|---|
| 카라 | 309회 · 21파일 | ui.js 104 · seamMatch.js 23 · render.js 15 · collarCheckpoint.js 14 · designLayout.js 12 · designResult.js 11 · cutPrep.js 11 | 없음 |
| BL 등길이 | 0 | — | — |
| 소매 폭 | 111회 · 19파일 | sleeveAnnotation.js 22 · sleevePresets.js 17 · designSleeveT.js 12 · designSleeveR.js 8 | 없음 |
| 소매폭 | 87회 · 24파일 | ui.js 13 · sleeveAnnotation.js 9 · sleevePresets.js 8 | draft.js 9줄 |
| 진동 | 665회 · 72파일 | sleeveAnnotation.js 51 · designSleeveT.js 41 · sleevePresets.js 33 · designSleeveA.js 31 · cutPrep.js 31 | sleeve.js 26줄 · draft.js 6줄 |

(보호 파일 수는 `js/*.js` 전체 grep -c 결과 — 줄 수다. 0단계 보류 9곳은 «카라»·«소매 폭»이 없다.)

그래서 한동안 HTML 라벨(칼라·소매통·등길이)과 JS 가 만든 글자(카라 없음(선택) 등)의 표기가 다르다 — 2b/2c 범위.
DXF·AAMA·인쇄 도면 글자와 조각 라벨은 바뀌지 않았다(바이트 비교 동일).
