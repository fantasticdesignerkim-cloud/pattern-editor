# DOROBO-OUTLINE-1222 · 설정 패널 몸판 A안 설계 초안 (미적용)

- 상태: **초안 · 보호 파일 미변경 · 커밋 없음**. 아래 diff 는 승인 요청용이다.
- 기준: `main` `1383766`. 그림 변경(`js/outlinePicker.js`, 미커밋)과 몸판 구조 변경은 별개 묶음으로 다룬다.

## 1. index.html 변경 범위 (승인 요청)

| 구간 | 현재 줄 | 내용 | 줄 수 |
|---|---|---|---|
| A | 286–300 | 상단 고정 묶음 `<div class="insp-top">` 로 Design 완료 버튼·결과/재단 안내 3줄·서브탭을 감싼다 | +2 |
| B | 306–393 | 몸판 패널을 접이식 그룹 7개 + 하단 고정 `ig-foot` 로 재배치 (아래 diff) | 88 → 109 |
| C | 693–738 | 공용 «추가 도구»(배치·패턴선·외곽 편집)를 접힌 그룹 1개로 감싼다 | +3 |
| D | `<link>`/`<script>` | 캐시 번호: `apple.css`, `ui.js`, `ko.js`(+ i18n.js 의 en/ja 번호) 갱신. 새 스크립트 파일 없음 | 3–4줄 |

- 기존 id 전부 보존(검사함). 새 id 는 `bodyPendingNote` 1개.
- 사라지는 줄: 소제목 역할의 라벨 줄 4개(네크라인·앞중심 여밈·앞여밈 단추·몸판 완료) → 그룹 제목(summary)이 대신한다. i18n 키는 그대로 재사용.
- 순서 변경: 네크라인 그룹이 옆선·허리 다트보다 앞(펼친 그룹을 위로). id·핸들러 영향 없음.
- 새 i18n 키(3개 언어): `inspector.ig.body-line`, `inspector.ig.body-size`, `inspector.ig.body-side`, `inspector.ig.body-measure`, 추가 도구 제목, 미적용 표시 문구.

### 구간 B diff

```diff
--- index.html (306-393, 현재)
+++ index.html (306-, 제안)
@@ -1,88 +1,109 @@
         <div class="subtab-panel" data-subtab="body">
-        <!-- 몸판 라인 카탈로그([패턴학교] P.14–35). 프리셋 = 아래 입력들의 묶음 — 적용하면 입력을 채운다. -->
-        <div class="row"><label for="selBodiceFamily" data-i18n="inspector.insp.sel-bodice-family-label">몸판 라인</label><select id="selBodiceFamily"></select></div>
-        <div class="row"><label for="selBodicePreset" data-i18n="inspector.insp.sel-bodice-preset-label">세부 제도</label><select id="selBodicePreset"></select></div>
-        <div class="row"><button type="button" class="btn" id="btnApplyBodicePreset" data-i18n="inspector.insp.btn-apply-bodice-preset">라인 적용</button></div>
-        <div class="row note" id="designBodiceLineNote" aria-live="polite"></div>
-        <!-- 품·여유량: 전체 가슴둘레 여유량 → 각 옆선 E/4 바깥 평행 이동(원본 블록 불변, 파생 geometry). -->
-        <div class="row"><label for="inpBodyBustEase" data-i18n="inspector.insp.inp-body-bust-ease-label">품·여유량 (cm)</label><input id="inpBodyBustEase" type="number" min="0" max="100" step="0.1"></div>
-        <div class="row"><label for="inpBodyHemExtension" data-i18n="inspector.insp.inp-body-hem-extension-label">엉덩이 길이 (cm)</label><input id="inpBodyHemExtension" type="number" min="0" max="100" step="0.1"></div>
-        <!-- 옆선 실루엣: underarm 고정, 허리·밑단 옆선만 이동(음수=안쪽/허리 들어감, 양수=바깥/A라인). -->
-        <div class="row"><label for="inpBodyWaistOffset" data-i18n="inspector.insp.inp-body-waist-offset-label">허리 옆선 이동 (cm)</label><input id="inpBodyWaistOffset" type="number" min="-30" max="30" step="0.1"></div>
-        <div class="row"><label for="inpBodyHemOffset" data-i18n="inspector.insp.inp-body-hem-offset-label">밑단 옆선 이동 (cm)</label><input id="inpBodyHemOffset" type="number" min="-30" max="30" step="0.1"></div>
-        <!-- 옆선 곡선화: 진동밑→허리→밑단 꺾임을 두 cubic 으로 부드럽게(0=직선, 1=자동 곡률). hem 있을 때만. -->
-        <div class="row"><label for="inpBodySideCurve" data-i18n="inspector.insp.inp-body-side-curve-label">옆선 곡선화 (0–1)</label><input id="inpBodySideCurve" type="number" min="0" max="1" step="0.05"></div>
-        <div class="row"><label for="inpBodyWaistDartTotal" data-i18n="inspector.insp.inp-body-waist-dart-total-label">허리 다트량 (cm · 봉제 a·b·d·e)</label><input id="inpBodyWaistDartTotal" type="number" min="0.1" max="40" step="0.25"></div>
-        <div class="row"><label for="inpBodyWaistTarget" data-i18n="inspector.insp.inp-body-waist-target-label">목표 완성 허리 (cm)</label><input id="inpBodyWaistTarget" type="number" min="30" max="200" step="0.5"></div>
-        <div class="row note" id="designDartScaleNote" aria-live="polite"></div>
-        <!-- 네크라인(parametric): 기본형 카드 선택 + 공통 입력(목너비·앞목·뒤목 깊이) + 형태별 입력.
-             원본 reference 에서 비누적 재계산. 형태: 원형유지/라운드/V넥/스퀘어/보트. 직접편집은 증분 3. -->
-        <div class="row" style="margin-top:8px"><label data-i18n="canvas.insp.label-2">네크라인</label></div>
-        <div class="neck-cards" id="necklineCards" role="radiogroup" aria-label="네크라인 형태" data-i18n-attr="aria-label:inspector.insp.neckline-cards.aria">
-          <button type="button" class="neck-card" data-neck="original" aria-pressed="true" data-i18n="inspector.neckline-cards.button-1">원형 유지</button>
-          <button type="button" class="neck-card" data-neck="shirt" aria-pressed="false" data-i18n="inspector.neckline-cards.button-2">셔츠 목선</button>
-          <button type="button" class="neck-card" data-neck="stand-f" aria-pressed="false" data-i18n="inspector.neckline-cards.button-3">스탠드 F 목선</button>
-          <button type="button" class="neck-card" data-neck="round" aria-pressed="false" data-i18n="inspector.neckline-cards.button-4">라운드</button>
-          <button type="button" class="neck-card" data-neck="v" aria-pressed="false" data-i18n="inspector.neckline-cards.button-5">V넥</button>
-          <button type="button" class="neck-card" data-neck="square" aria-pressed="false" data-i18n="inspector.neckline-cards.button-6">스퀘어</button>
-          <button type="button" class="neck-card" data-neck="boat" aria-pressed="false" data-i18n="inspector.neckline-cards.button-7">보트</button>
+        <details class="ig" data-ig="body-line" open>
+          <summary class="ig-head"><span class="ig-title" data-i18n="inspector.ig.body-line">몸판 라인</span><span class="ig-sum" data-ig-sum="body-line"></span><span class="ig-flag" data-ig-flag="body-line" hidden></span></summary>
+          <!-- 몸판 라인 카탈로그([패턴학교] P.14–35). 프리셋 = 아래 입력들의 묶음 — 적용하면 입력을 채운다. -->
+          <div class="row"><label for="selBodiceFamily" data-i18n="inspector.insp.sel-bodice-family-label">몸판 라인</label><select id="selBodiceFamily"></select></div>
+          <div class="row"><label for="selBodicePreset" data-i18n="inspector.insp.sel-bodice-preset-label">세부 제도</label><select id="selBodicePreset"></select></div>
+          <div class="row"><button type="button" class="btn" id="btnApplyBodicePreset" data-i18n="inspector.insp.btn-apply-bodice-preset">라인 적용</button></div>
+          <div class="row note" id="designBodiceLineNote" aria-live="polite"></div>
+        </details>
+        <details class="ig" data-ig="body-size" open>
+          <summary class="ig-head"><span class="ig-title" data-i18n="inspector.ig.body-size">기본 치수</span><span class="ig-sum" data-ig-sum="body-size"></span><span class="ig-flag" data-ig-flag="body-size" hidden></span></summary>
+          <!-- 품·여유량: 전체 가슴둘레 여유량 → 각 옆선 E/4 바깥 평행 이동(원본 블록 불변, 파생 geometry). -->
+          <div class="row"><label for="inpBodyBustEase" data-i18n="inspector.insp.inp-body-bust-ease-label">품·여유량 (cm)</label><input id="inpBodyBustEase" type="number" min="0" max="100" step="0.1"></div>
+          <div class="row"><label for="inpBodyHemExtension" data-i18n="inspector.insp.inp-body-hem-extension-label">엉덩이 길이 (cm)</label><input id="inpBodyHemExtension" type="number" min="0" max="100" step="0.1"></div>
+        </details>
+        <details class="ig" data-ig="body-neck" open>
+          <summary class="ig-head"><span class="ig-title" data-i18n="canvas.insp.label-2">네크라인</span><span class="ig-sum" data-ig-sum="body-neck"></span><span class="ig-flag" data-ig-flag="body-neck" hidden></span></summary>
+          <!-- 네크라인(parametric): 기본형 카드 선택 + 공통 입력(목너비·앞목·뒤목 깊이) + 형태별 입력.
+               원본 reference 에서 비누적 재계산. 형태: 원형유지/라운드/V넥/스퀘어/보트. 직접편집은 증분 3. -->
+          <div class="neck-cards" id="necklineCards" role="radiogroup" aria-label="네크라인 형태" data-i18n-attr="aria-label:inspector.insp.neckline-cards.aria">
+            <button type="button" class="neck-card" data-neck="original" aria-pressed="true" data-i18n="inspector.neckline-cards.button-1">원형 유지</button>
+            <button type="button" class="neck-card" data-neck="shirt" aria-pressed="false" data-i18n="inspector.neckline-cards.button-2">셔츠 목선</button>
+            <button type="button" class="neck-card" data-neck="stand-f" aria-pressed="false" data-i18n="inspector.neckline-cards.button-3">스탠드 F 목선</button>
+            <button type="button" class="neck-card" data-neck="round" aria-pressed="false" data-i18n="inspector.neckline-cards.button-4">라운드</button>
+            <button type="button" class="neck-card" data-neck="v" aria-pressed="false" data-i18n="inspector.neckline-cards.button-5">V넥</button>
+            <button type="button" class="neck-card" data-neck="square" aria-pressed="false" data-i18n="inspector.neckline-cards.button-6">스퀘어</button>
+            <button type="button" class="neck-card" data-neck="boat" aria-pressed="false" data-i18n="inspector.neckline-cards.button-7">보트</button>
+          </div>
+          <div class="row" data-neck-for="common" hidden><label for="inpNeckWidth" data-i18n="inspector.insp.inp-neck-width-label">목너비 (cm)</label><input id="inpNeckWidth" type="number" min="-15" max="15" step="0.1"></div>
+          <div class="row" data-neck-for="common" hidden><label for="inpNeckFrontDepth" data-i18n="inspector.insp.inp-neck-front-depth-label">앞목 깊이 (cm)</label><input id="inpNeckFrontDepth" type="number" min="-10" max="20" step="0.1"></div>
+          <div class="row" data-neck-for="common" hidden><label for="inpNeckBackDepth" data-i18n="inspector.insp.inp-neck-back-depth-label">뒤목 깊이 (cm)</label><input id="inpNeckBackDepth" type="number" min="-10" max="20" step="0.1"></div>
+          <div class="row" data-neck-for="round boat shirt stand-f" hidden><label for="inpNeckCurveAmount" data-i18n="inspector.insp.inp-neck-curve-amount-label">곡선 정도 (0–1)</label><input id="inpNeckCurveAmount" type="number" min="0" max="1" step="0.05"></div>
+          <div class="row" data-neck-for="v" hidden><label for="inpNeckVDepth" data-i18n="inspector.insp.inp-neck-v-depth-label">V끝점 깊이 (cm)</label><input id="inpNeckVDepth" type="number" min="0" max="20" step="0.1"></div>
+          <div class="row" data-neck-for="square" hidden><label for="inpNeckSquareWidth" data-i18n="inspector.insp.inp-neck-square-width-label">가로폭 (cm)</label><input id="inpNeckSquareWidth" type="number" min="0" max="20" step="0.1"></div>
+          <div class="row" data-neck-for="square" hidden><label for="inpNeckCornerRadius" data-i18n="inspector.insp.inp-neck-corner-radius-label">모서리 둥글기 (cm)</label><input id="inpNeckCornerRadius" type="number" min="0" max="10" step="0.1"></div>
+          <!-- 세부 수정: parametric 네크라인을 boundary patternLine 으로 변환(manual). 기본형으로 돌아가기:
+               자동 네크라인 boundary 만 제거하고 parametric 복귀. 둘은 상호배타로만 활성. -->
+          <div class="row" style="gap:4px">
+            <button class="btn" id="btnNeckManual" disabled data-i18n="inspector.insp.btn-neck-manual">세부 수정</button>
+            <button class="btn" id="btnNeckRevert" hidden data-i18n="inspector.insp.btn-neck-revert">기본형으로 돌아가기</button>
+          </div>
+          <div class="row note" id="designNeckModeNote" aria-live="polite"></div>
+        </details>
+        <details class="ig" data-ig="body-side">
+          <summary class="ig-head"><span class="ig-title" data-i18n="inspector.ig.body-side">옆선·허리 다트</span><span class="ig-sum" data-ig-sum="body-side"></span><span class="ig-flag" data-ig-flag="body-side" hidden></span></summary>
+          <!-- 옆선 실루엣: underarm 고정, 허리·밑단 옆선만 이동(음수=안쪽/허리 들어감, 양수=바깥/A라인). -->
+          <div class="row"><label for="inpBodyWaistOffset" data-i18n="inspector.insp.inp-body-waist-offset-label">허리 옆선 이동 (cm)</label><input id="inpBodyWaistOffset" type="number" min="-30" max="30" step="0.1"></div>
+          <div class="row"><label for="inpBodyHemOffset" data-i18n="inspector.insp.inp-body-hem-offset-label">밑단 옆선 이동 (cm)</label><input id="inpBodyHemOffset" type="number" min="-30" max="30" step="0.1"></div>
+          <!-- 옆선 곡선화: 진동밑→허리→밑단 꺾임을 두 cubic 으로 부드럽게(0=직선, 1=자동 곡률). hem 있을 때만. -->
+          <div class="row"><label for="inpBodySideCurve" data-i18n="inspector.insp.inp-body-side-curve-label">옆선 곡선화 (0–1)</label><input id="inpBodySideCurve" type="number" min="0" max="1" step="0.05"></div>
+          <div class="row"><label for="inpBodyWaistDartTotal" data-i18n="inspector.insp.inp-body-waist-dart-total-label">허리 다트량 (cm · 봉제 a·b·d·e)</label><input id="inpBodyWaistDartTotal" type="number" min="0.1" max="40" step="0.25"></div>
+          <div class="row"><label for="inpBodyWaistTarget" data-i18n="inspector.insp.inp-body-waist-target-label">목표 완성 허리 (cm)</label><input id="inpBodyWaistTarget" type="number" min="30" max="200" step="0.5"></div>
+          <div class="row note" id="designDartScaleNote" aria-live="polite"></div>
+        </details>
+        <details class="ig" data-ig="body-placket">
+          <summary class="ig-head"><span class="ig-title" data-i18n="inspector.insp.label-14">앞중심 여밈</span><span class="ig-sum" data-ig-sum="body-placket"></span><span class="ig-flag" data-ig-flag="body-placket" hidden></span></summary>
+          <!-- 앞중심 여밈(컷온 안단): computeGeometry 밖의 별도 파생. 현재 유효 앞판 외곽(designOutline
+               또는 working.geometry.front)에서 파생 → working.frontPlacket. 목둘레 길이엔 미포함. -->
+          <div class="row"><label for="inpPlacketOverlap" data-i18n="inspector.insp.inp-placket-overlap-label">여밈분 (cm)</label><input id="inpPlacketOverlap" type="number" min="0" max="10" step="0.05"></div>
+          <div class="row"><label for="inpPlacketFacing" data-i18n="inspector.insp.inp-placket-facing-label">안단 폭 (cm)</label><input id="inpPlacketFacing" type="number" min="0" max="15" step="0.1"></div>
+          <div class="row" style="gap:4px">
+            <button class="btn action-primary" id="btnApplyPlacket" data-i18n="inspector.insp.btn-apply-placket">여밈 적용</button>
+            <button class="btn" id="btnClearPlacket" data-i18n="inspector.insp.btn-clear-placket">여밈 제거</button>
+          </div>
+          <div class="row note" id="designPlacketNote" aria-live="polite"></div>
+        </details>
+        <details class="ig" data-ig="body-buttons">
+          <summary class="ig-head"><span class="ig-title" data-i18n="inspector.insp.label-15">앞여밈 단추</span><span class="ig-sum" data-ig-sum="body-buttons"></span><span class="ig-flag" data-ig-flag="body-buttons" hidden></span></summary>
+          <!-- 앞여밈 단추 위치(js/designButtons.js): 앞중심 단추선 위, 목점에서 아래로 잰 거리. 여밈이 있어야 적용. 지름 기본 1.15 · 단춧구멍 1.3 = 이번 셔츠 사용자 확정(2026-11-23). -->
+          <div class="row"><label for="inpButtonStart" data-i18n="inspector.insp.inp-button-start-label">첫 단추 (목점에서 cm)</label><input id="inpButtonStart" type="number" min="0" step="0.5"></div>
+          <div class="row"><label for="inpButtonEnd" data-i18n="inspector.insp.inp-button-end-label">끝 단추 (목점에서 cm)</label><input id="inpButtonEnd" type="number" min="0" step="0.5"></div>
+          <div class="row"><label for="inpButtonCount" data-i18n="inspector.insp.inp-button-count-label">단추 개수</label><input id="inpButtonCount" type="number" min="1" max="40" step="1"></div>
+          <div class="row"><label for="inpButtonDiameter" data-i18n="inspector.insp.inp-button-diameter-label">단추 지름 (cm)</label><input id="inpButtonDiameter" type="number" min="0.5" max="5" step="0.01" placeholder="1.15" title="빈칸 = 1.15 (11.5mm · 이번 셔츠 사용자 확정)" data-i18n-attr="title:inspector.insp.inp-button-diameter.title"></div>
+          <div class="row"><label for="inpButtonHole" data-i18n="inspector.insp.inp-button-hole-label">단춧구멍 길이 (cm)</label><input id="inpButtonHole" type="number" min="0.5" max="6" step="0.01" placeholder="1.3" title="빈칸 = 1.3 (13mm · 이번 셔츠 사용자 확정). 앞중심을 가운데로 한 수평 표시 · 오른앞판에만 출력" data-i18n-attr="title:inspector.insp.inp-button-hole.title"></div>
+          <div class="row"><label for="chkButtonNoHole" data-i18n="inspector.insp.chk-button-no-hole-label">단춧구멍 없음</label><input id="chkButtonNoHole" type="checkbox" title="체크 = 단추 위치만 지정(구멍 없음). 좁은 여밈에서 구멍이 안 맞을 때 사용 · 재단·DXF 에는 구멍이 나가지 않음" data-i18n-attr="title:inspector.insp.chk-button-no-hole.title"></div>
+          <div class="row" style="gap:4px">
+            <button class="btn action-primary" id="btnApplyButtons" disabled data-i18n="inspector.insp.btn-apply-buttons">단추 적용</button>
+            <button class="btn" id="btnClearButtons" disabled data-i18n="inspector.insp.btn-clear-buttons">단추 제거</button>
+          </div>
+          <div class="row note" id="designButtonsNote" aria-live="polite"></div>
+        </details>
+        <details class="ig" data-ig="body-measure">
+          <summary class="ig-head"><span class="ig-title" data-i18n="inspector.ig.body-measure">완성 치수</span><span class="ig-sum" data-ig-sum="body-measure"></span><span class="ig-flag" data-ig-flag="body-measure" hidden></span></summary>
+          <!-- 앞·뒤 옆선 봉제 길이 + 차이(봉제 정합 검증). 곡선화 반영 실측. -->
+          <div class="row note" id="designGirthNote" aria-live="polite"></div>
+          <!-- 페플럼 제작 정보 표시 토글(세션 UI, 표시 전용): Ⓝ 적용으로 모델이 생길 때만 render.js 가 보인다. -->
+          <div class="row" id="rowPeplumInfo" hidden><label><input type="checkbox" id="chkPeplumInfo" checked> <span data-i18n="inspector.row-peplum-info.label-1">제작 정보 표시</span></label></div>
+          <div class="row note" id="designSideLenNote" aria-live="polite"></div>
+          <!-- 앞·뒤 목둘레 길이 + 합계(카라 단계 기준). parametric 네크라인 실측. -->
+          <div class="row note" id="designNeckLenNote" aria-live="polite"></div>
+        </details>
+        <!-- 하단 고정: «적용»(품·길이·옆선·허리 다트·네크라인을 지금처럼 한 번에) · «몸판 모양 완료». id·핸들러 무변경, 위치만 이동. -->
+        <div class="ig-foot" data-ig-foot="body">
+          <!-- 몸판 모양 완료(bodiceCheckpoint): 검사 통과 시 working.bodiceResult 세션 스냅샷.
+               소매 단계가 확정 진동선을 참조. 아직 시접·너치·재단선 아님. -->
+          <!-- 옆선 길이(2026-11-08 김님 방향 전환): 자동 길이 맞춤·자석·여유 설정 UI 제거 — 앞·뒤 옆선 실측은 캔버스 옆선 옆에 외곽선과 같은 색으로 상시 표시. 저장된 옛 여유 의도는 완료 판정에 그대로 쓰이고 아래 완료 안내에 보인다. -->
+          <div class="row note ig-pending" id="bodyPendingNote" aria-live="polite" hidden></div>
+          <div class="row note" id="designBodiceCheckNote" aria-live="polite"></div>
+          <div class="row" style="gap:4px">
+            <button class="btn action-primary" id="btnApplyBodyLength" data-i18n="canvas.context-strip.btn-dart-apply">적용</button>
+            <button class="btn" id="btnResetBodyLength" data-i18n="inspector.insp.btn-reset-body-length">0으로 초기화</button>
+          </div>
+          <div class="row note" id="designBodyNote" aria-live="polite" data-i18n="inspector.insp.design-body-note">허리선에서 엉덩이선까지 · 중심선 기준</div>
+          <div class="row" style="gap:4px">
+            <button class="btn" id="btnCompleteBodice" data-i18n="canvas.line-quick-bar.line-quick-complete-bodice">몸판 모양 완료</button>
+          </div>
+          <div class="row note" id="designBodiceStatusNote" aria-live="polite" data-i18n="inspector.insp.design-bodice-status-note">몸판 미완료 · 세션 전용</div>
         </div>
-        <div class="row" data-neck-for="common" hidden><label for="inpNeckWidth" data-i18n="inspector.insp.inp-neck-width-label">목너비 (cm)</label><input id="inpNeckWidth" type="number" min="-15" max="15" step="0.1"></div>
-        <div class="row" data-neck-for="common" hidden><label for="inpNeckFrontDepth" data-i18n="inspector.insp.inp-neck-front-depth-label">앞목 깊이 (cm)</label><input id="inpNeckFrontDepth" type="number" min="-10" max="20" step="0.1"></div>
-        <div class="row" data-neck-for="common" hidden><label for="inpNeckBackDepth" data-i18n="inspector.insp.inp-neck-back-depth-label">뒤목 깊이 (cm)</label><input id="inpNeckBackDepth" type="number" min="-10" max="20" step="0.1"></div>
-        <div class="row" data-neck-for="round boat shirt stand-f" hidden><label for="inpNeckCurveAmount" data-i18n="inspector.insp.inp-neck-curve-amount-label">곡선 정도 (0–1)</label><input id="inpNeckCurveAmount" type="number" min="0" max="1" step="0.05"></div>
-        <div class="row" data-neck-for="v" hidden><label for="inpNeckVDepth" data-i18n="inspector.insp.inp-neck-v-depth-label">V끝점 깊이 (cm)</label><input id="inpNeckVDepth" type="number" min="0" max="20" step="0.1"></div>
-        <div class="row" data-neck-for="square" hidden><label for="inpNeckSquareWidth" data-i18n="inspector.insp.inp-neck-square-width-label">가로폭 (cm)</label><input id="inpNeckSquareWidth" type="number" min="0" max="20" step="0.1"></div>
-        <div class="row" data-neck-for="square" hidden><label for="inpNeckCornerRadius" data-i18n="inspector.insp.inp-neck-corner-radius-label">모서리 둥글기 (cm)</label><input id="inpNeckCornerRadius" type="number" min="0" max="10" step="0.1"></div>
-        <!-- 세부 수정: parametric 네크라인을 boundary patternLine 으로 변환(manual). 기본형으로 돌아가기:
-             자동 네크라인 boundary 만 제거하고 parametric 복귀. 둘은 상호배타로만 활성. -->
-        <div class="row" style="gap:4px">
-          <button class="btn" id="btnNeckManual" disabled data-i18n="inspector.insp.btn-neck-manual">세부 수정</button>
-          <button class="btn" id="btnNeckRevert" hidden data-i18n="inspector.insp.btn-neck-revert">기본형으로 돌아가기</button>
-        </div>
-        <div class="row note" id="designNeckModeNote" aria-live="polite"></div>
-        <div class="row" style="gap:4px">
-          <button class="btn action-primary" id="btnApplyBodyLength" data-i18n="canvas.context-strip.btn-dart-apply">적용</button>
-          <button class="btn" id="btnResetBodyLength" data-i18n="inspector.insp.btn-reset-body-length">0으로 초기화</button>
-        </div>
-        <div class="row note" id="designBodyNote" aria-live="polite" data-i18n="inspector.insp.design-body-note">허리선에서 엉덩이선까지 · 중심선 기준</div>
-        <!-- 앞·뒤 옆선 봉제 길이 + 차이(봉제 정합 검증). 곡선화 반영 실측. -->
-        <div class="row note" id="designGirthNote" aria-live="polite"></div>
-        <!-- 페플럼 제작 정보 표시 토글(세션 UI, 표시 전용): Ⓝ 적용으로 모델이 생길 때만 render.js 가 보인다. -->
-        <div class="row" id="rowPeplumInfo" hidden><label><input type="checkbox" id="chkPeplumInfo" checked> <span data-i18n="inspector.row-peplum-info.label-1">제작 정보 표시</span></label></div>
-        <div class="row note" id="designSideLenNote" aria-live="polite"></div>
-        <!-- 앞·뒤 목둘레 길이 + 합계(카라 단계 기준). parametric 네크라인 실측. -->
-        <div class="row note" id="designNeckLenNote" aria-live="polite"></div>
-        <!-- 앞중심 여밈(컷온 안단): computeGeometry 밖의 별도 파생. 현재 유효 앞판 외곽(designOutline
-             또는 working.geometry.front)에서 파생 → working.frontPlacket. 목둘레 길이엔 미포함. -->
-        <div class="row" style="margin-top:8px"><label data-i18n="inspector.insp.label-14">앞중심 여밈</label></div>
-        <div class="row"><label for="inpPlacketOverlap" data-i18n="inspector.insp.inp-placket-overlap-label">여밈분 (cm)</label><input id="inpPlacketOverlap" type="number" min="0" max="10" step="0.05"></div>
-        <div class="row"><label for="inpPlacketFacing" data-i18n="inspector.insp.inp-placket-facing-label">안단 폭 (cm)</label><input id="inpPlacketFacing" type="number" min="0" max="15" step="0.1"></div>
-        <div class="row" style="gap:4px">
-          <button class="btn action-primary" id="btnApplyPlacket" data-i18n="inspector.insp.btn-apply-placket">여밈 적용</button>
-          <button class="btn" id="btnClearPlacket" data-i18n="inspector.insp.btn-clear-placket">여밈 제거</button>
-        </div>
-        <div class="row note" id="designPlacketNote" aria-live="polite"></div>
-        <!-- 앞여밈 단추 위치(js/designButtons.js): 앞중심 단추선 위, 목점에서 아래로 잰 거리. 여밈이 있어야 적용. 지름 기본 1.15 · 단춧구멍 1.3 = 이번 셔츠 사용자 확정(2026-11-23). -->
-        <div class="row" style="margin-top:8px"><label data-i18n="inspector.insp.label-15">앞여밈 단추</label></div>
-        <div class="row"><label for="inpButtonStart" data-i18n="inspector.insp.inp-button-start-label">첫 단추 (목점에서 cm)</label><input id="inpButtonStart" type="number" min="0" step="0.5"></div>
-        <div class="row"><label for="inpButtonEnd" data-i18n="inspector.insp.inp-button-end-label">끝 단추 (목점에서 cm)</label><input id="inpButtonEnd" type="number" min="0" step="0.5"></div>
-        <div class="row"><label for="inpButtonCount" data-i18n="inspector.insp.inp-button-count-label">단추 개수</label><input id="inpButtonCount" type="number" min="1" max="40" step="1"></div>
-        <div class="row"><label for="inpButtonDiameter" data-i18n="inspector.insp.inp-button-diameter-label">단추 지름 (cm)</label><input id="inpButtonDiameter" type="number" min="0.5" max="5" step="0.01" placeholder="1.15" title="빈칸 = 1.15 (11.5mm · 이번 셔츠 사용자 확정)" data-i18n-attr="title:inspector.insp.inp-button-diameter.title"></div>
-        <div class="row"><label for="inpButtonHole" data-i18n="inspector.insp.inp-button-hole-label">단춧구멍 길이 (cm)</label><input id="inpButtonHole" type="number" min="0.5" max="6" step="0.01" placeholder="1.3" title="빈칸 = 1.3 (13mm · 이번 셔츠 사용자 확정). 앞중심을 가운데로 한 수평 표시 · 오른앞판에만 출력" data-i18n-attr="title:inspector.insp.inp-button-hole.title"></div>
-        <div class="row"><label for="chkButtonNoHole" data-i18n="inspector.insp.chk-button-no-hole-label">단춧구멍 없음</label><input id="chkButtonNoHole" type="checkbox" title="체크 = 단추 위치만 지정(구멍 없음). 좁은 여밈에서 구멍이 안 맞을 때 사용 · 재단·DXF 에는 구멍이 나가지 않음" data-i18n-attr="title:inspector.insp.chk-button-no-hole.title"></div>
-        <div class="row" style="gap:4px">
-          <button class="btn action-primary" id="btnApplyButtons" disabled data-i18n="inspector.insp.btn-apply-buttons">단추 적용</button>
-          <button class="btn" id="btnClearButtons" disabled data-i18n="inspector.insp.btn-clear-buttons">단추 제거</button>
-        </div>
-        <div class="row note" id="designButtonsNote" aria-live="polite"></div>
-        <!-- 몸판 모양 완료(bodiceCheckpoint): 검사 통과 시 working.bodiceResult 세션 스냅샷.
-             소매 단계가 확정 진동선을 참조. 아직 시접·너치·재단선 아님. -->
-        <!-- 옆선 길이(2026-11-08 김님 방향 전환): 자동 길이 맞춤·자석·여유 설정 UI 제거 — 앞·뒤 옆선 실측은 캔버스 옆선 옆에 외곽선과 같은 색으로 상시 표시. 저장된 옛 여유 의도는 완료 판정에 그대로 쓰이고 아래 완료 안내에 보인다. -->
-        <div class="row" style="margin-top:8px"><label data-i18n="inspector.insp.label-16">몸판 완료</label></div>
-        <div class="row note" id="designBodiceCheckNote" aria-live="polite"></div>
-        <div class="row" style="gap:4px">
-          <button class="btn" id="btnCompleteBodice" data-i18n="canvas.line-quick-bar.line-quick-complete-bodice">몸판 모양 완료</button>
-        </div>
-        <div class="row note" id="designBodiceStatusNote" aria-live="polite" data-i18n="inspector.insp.design-bodice-status-note">몸판 미완료 · 세션 전용</div>
         </div><!-- /subtab body -->
```

## 2. 미적용 표시

- 판단: `ui.js` 의 기존 `committedBody(project)` / `committedNeckline(project)` 값과 현재 입력(`readBodyInputs()`)을 그룹별로 비교(표시 전용, 엔진 호출 없음).
- 그룹 제목 오른쪽: `● 미적용`(주황) · 입력 오류는 `입력 오류`(빨강). 색 + 글자 함께.
- 하단 고정 영역 «적용» 위: `bodyPendingNote` — «미적용 N곳: 옆선·허리 다트 — «적용»을 누르면 반영됩니다».
- 적용 성공·되돌림이면 표시 해제. 라인 적용·여밈·단추는 각 그룹 안의 기존 버튼 그대로(하단 «적용» 대상 아님).
- 접힌 요약 값: 몸판 라인=선택 이름, 기본 치수=품·길이, 네크라인=형태 이름, 옆선·다트=원형 그대로/허리 ±값, 여밈=미적용/여밈분, 단추=미적용/N개, 완성 치수=옆선 일치/차이.

## 3. 시안에서 확인한 문제 (1440×900, 격리 origin)

- 상단 고정(약 200px) + 하단 고정(약 220px) 이면 가운데 작업 영역이 화면 절반 이하. 원인은 긴 상태 문구 6줄.
  → 3단계(상태 문구 간소화)를 4단계와 **같은 묶음**으로 해야 고정 영역이 의미가 있다. 목표: 상단 ≤ 110px, 하단 ≤ 120px.
- `design-complete-head` 는 현재 summary 옆 absolute 배치 → 상단 묶음 안에서는 일반 배치로 바꿔야 한다(apple.css).
- 그림 선택 `.ol-pick` 은 outlinePicker 가 family 줄 바로 뒤에 붙이므로 그룹 안에서 그대로 동작한다.
- 모바일(≤615px 하단 시트): 하단 고정을 풀고 일반 배치(계획). 아직 미확인.

## 4. 308px · 344px 비교 방법

- 조건: 1440×900, 같은 격리 origin·같은 원형(샘플 치수)·같은 단계(디자인/몸판)·같은 테마, 캔버스 화면 맞춤 후.
- 측정: 캔버스 폭(308 → 1132px, 344 → 1096px, −3.2%), 그림 타일 이름 줄바꿈 수, 입력칸 잘림, 화면 맞춤 배율.
- 범위: `@media (min-width:1440px)` + 디자인 패널이 보일 때만(`.workspace:has([data-panel="design-body"]:not([hidden]))`). 원형·재단은 현재 규칙 유지.
- 결과물: 같은 조건의 전후 스크린샷 2장 + 측정표.

## 5. 테스트 영향 (예상)

- `index.html`·CSS 정규식 검사: `appleUiCheck` 등 구조 문구 검사 수정 가능성.
- 상태 문구: `bodiceDownstreamNoticeCheck`, `collarNoneCheck`, `microInteractionCheck`, `onboardingStepperCheck` → 의미 검사로 조정, 차단 사유·재완료 경고·버튼 활성·칼라 없음 검증은 유지.
- `draftLayoutCheck`(화면 맞춤) 재확인.
- 새 검사: 그룹 미적용 표시, 접힘 상태 세션 유지, id 보존.

## 6. 그림 변경 (별도 묶음 · 미커밋)

배포본 대비 바뀐 그림 10개: 몸판 shaped-line·yoke-seam-1·yoke-seam-3, 소매 base·straight-sleeve·tight-sleeve, 칼라 none, 네크라인 original·shirt·stand-f.
`outlinePickerCheck` 67/0 통과.

## 7. 구현 기록 (master A·B·C·D 승인 후 · 미커밋)

- index.html: A(insp-top) · B(몸판 그룹 7개 + ig-foot) · C(추가 도구 그룹) · D(apple.css·ko.js·i18n.js·outlinePicker.js·ui.js `?v=2026122202`, i18n.js `LOCALE_VER` 동일).
- css/apple.css: «설정 그룹 · 상하단 고정» 블록을 윤곽선 선택 블록 뒤 · 스테퍼 블록 앞에 둠(스테퍼 블록 파일 끝 검사 유지). ≤615px 는 고정 해제.
- js/ui.js: `syncBodyGroups()` — 접힌 요약 값 + 기본 치수·네크라인·옆선·허리 다트의 미적용/입력 오류 표시, `bodyPendingNote`, `#btnApplyBodyLength[data-pending]`. syncBodyButtons·syncButtonButtons·라인 select change·i18n.onChange 에서 호출. 엔진·적용·저장 경로 무변경.
- 너비: 308px 그대로(344px 는 비교 측정만, 미적용).
- 언어 전환 시 미적용 네크라인 카드 선택이 적용값으로 되돌아가는 것은 기존 refresh 동작(이번 변경 아님).

## 8. 3단계(상태 문구 간소화) 착수 메모 — 다음 세션 인계

- 대상 note: 상단 `designResultCheckNote`·`designResultStatusNote`·`cutPrepNote`, 하단 `designBodiceCheckNote`·`designBodiceStatusNote`·`designBodyNote`.
- 작성 위치: ui.js `setBodyNote`(≈746), 몸판 완료 note(≈1254–1301), Design 결과 note(≈4296–4323), cutPrep.js `setNote`(≈2393).
- 다른 모듈은 이 note 를 **변경 신호(MutationObserver)로만** 본다 — checkBadge.js:173, cutPrep.js:2567, seamMatch.js:270, onboardingStepper.js:145. 글자 내용을 파싱하지 않으므로 문구 변경은 안전. 단 note 를 비우거나 요소를 바꾸면 신호가 사라지니 요소·id 는 유지.
- 방향: note 요소는 그대로 두고 짧은 한 줄 + note 안의 `<details>` «자세히»에 기존 긴 문장. 미적용·적용 실패·완료 차단 사유·뒤 단계 재완료 경고는 접혀도 보이게(짧은 줄에 포함).
- 문구 의존 테스트: bodiceDownstreamNoticeCheck, collarNoneCheck, microInteractionCheck, onboardingStepperCheck → 의미 검사로 조정.

## 9. 3단계 구현 기록 (상태 문구 간소화 · 미커밋)

- `js/i18n.js` `brief(el, short, long, tone)` / `briefText(el)`: note 요소·id 그대로, 안에 짧은 줄(`.nb-s`) + `<details class="nb-more">«자세히»` + 긴 문장(`.nb-l` = 기존 문장 그대로). 각 칸 `show` 로 기록 → 언어 전환 때 다시 그림. 펼침 유지. 둘 다 비면 요소를 비움(`:empty`). DOM 없는 가짜 요소는 긴 문장 그대로(기존 테스트 호환). `LOCALE_VER` 2026122203.
- `js/ui.js`: Design 결과/상태 · 몸판 검사/상태 · 적용 상태 · 미적용 줄 · 뒤 단계 재완료 경고를 brief 로. 완료 판정·버튼 활성(`canComplete`)·hash·저장 무변경. 차단 사유(`why.v`)·변경됨·입력 오류·적용 실패(전문, 빨강)·미적용 그룹은 짧은 줄에 남는다.
- `js/cutPrep.js`: 재단 준비 줄 «✓ 재단 가능»/«재단 불가» + 기존 문장. `focusPiece` 사유는 `briefText`(긴 문장).
- `css/apple.css`: 색 `data-tone`(ok 초록·warn 주황·err 빨강, 글자와 함께). 상단 = 상태+«Design 형상 완료» / 검사·재단 / 서브탭, 하단 = 옆선·적용 상태 / 적용·초기화 / 몸판 완료+상태 (DOM 순서 무변경, `order` 만).
- 실측(1440×900, 격리 origin, ko): 상단 190→98px, 하단 226→116px. 미적용 표시나 재완료 경고가 함께 보이면 하단 136px(접혀도 보여야 할 줄 1개 추가). ja 동일, en 은 버튼 이름이 길어 상단 100·하단 136~156px.
- index.html 캐시 번호(master 승인 2026-12-22): apple.css · ko.js · i18n.js · ui.js · cutPrep.js `?v=2026122203`. 전체 회귀 실패 3건 중 bodiceStatusNoteCheck 는 의미 검사로 조정, 나머지 2건(캐시 토큰)은 갱신 후 통과.
