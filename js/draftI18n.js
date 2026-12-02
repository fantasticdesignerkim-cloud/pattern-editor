// ══════════════════════════════════════════════
// js/draftI18n.js — 원형(draft) 첫 화면 표시층 번역(2026-12-02 · i18n 원형 화면 잔여).
//   보호 파일(소매 제도 파일)이 SVG·이세 카드·하단 상태줄에 쓰는 한국어 글자를, 그린 **뒤에** 지금 언어로 바꿔 보인다.
//   - 제도 계산·형상·수치 문자열은 건드리지 않는다: 숫자는 원래 글자에서 정규식으로 떼어 {자리표시자}에 그대로 넣는다.
//   - 원래 한국어 글자는 요소의 JS 속성(__drKo)에만 기억한다(DOM 속성 없음 · 저장·hash·DXF·인쇄와 무관).
//     inspectorInsights 는 source(el) 로 원래 한국어를 읽어 예전 정규식 계약 그대로 파싱한다.
//   - ko 이면 아무것도 바꾸지 않는다(원래 글자 그대로).
//   - 디자인 단계의 SVG·상태줄은 이 범위가 아니다(stage = draft 일 때만).
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var HANGUL = /[가-힣]/;
  var N = "([-+]?\\d+(?:\\.\\d+)?)";
  function re(s) { return new RegExp("^" + s + "$"); }
  function lang() { return window.i18n && i18n.lang ? i18n.lang() : "ko"; }
  function tr(key, p) { return typeof t === "function" ? t(key, p) : key; }
  function stage() { return document.documentElement.dataset.workspaceStage || "draft"; }

  // 원래 한국어 글자 → 키. 정확히 같은 글자 또는 숫자 자리만 다른 글자만 바꾼다(그 밖은 그대로 둔다).
  var EXACT = {
    "소매산": "canvas.draft-svg.cap",
    "앞둘레점": "canvas.draft-svg.front-width-pt",
    "뒤둘레점": "canvas.draft-svg.back-width-pt",
    "앞진동길이가 소매산높이보다 짧음": "canvas.draft-svg.front-ah-short",
    "뒤목표길이가 소매산높이보다 짧음": "canvas.draft-svg.back-target-short",
    "소매산 진동 복사 보조선": "canvas.draft-svg.ah-copy-guide",
    "뒤다트끝 복사": "canvas.draft-svg.back-dart-end-copy",
    "공통 옆가슴점": "canvas.draft-svg.common-side-pt",
    "G/닫힌GG 연결": "canvas.draft-svg.g-gg-join",
    "G높이": "canvas.draft-svg.g-height",
    "G수평∩앞보조 +1": "canvas.draft-svg.g-front-guide",
    "뒤소매산∩G높이": "canvas.draft-svg.back-cap-g",
    "아래 1": "canvas.draft-svg.down-1",
    "뒤둘레 시작": "canvas.draft-svg.back-curve-start",
    "앞둘레 끝": "canvas.draft-svg.front-curve-end",
    "소매산 편집중": "canvas.draft-svg.cap-editing",
    "실제 소매산 패턴선": "canvas.draft-svg.cap-pattern-line",
    "뒤소매단": "canvas.draft-svg.back-opening",
    "앞소매단": "canvas.draft-svg.front-opening",
    // 이세 카드 라벨
    "뒤 암홀": "canvas.draft-svg.card-back-ah",
    "앞 암홀": "canvas.draft-svg.card-front-ah",
    "총 이세": "canvas.draft-svg.card-total-ease"
  };
  var PATTERN = [
    [re("앞진동 " + N + "cm"), "canvas.draft-svg.front-ah", ["n"]],
    [re("BL교점 폭 " + N + "cm"), "canvas.draft-svg.bl-width", ["n"]],
    [re("앞AH/4 " + N), "canvas.draft-svg.front-ah4", ["n"]],
    [re("뒤보조 앞AH/4 " + N), "canvas.draft-svg.back-guide-ah4", ["n"]],
    [re("직각 " + N), "canvas.draft-svg.right-angle", ["n"]],
    [re("뒤진동 " + N + " \\+1 \\+α" + N + " = " + N + "cm"), "canvas.draft-svg.back-ah-target", ["ah", "alpha", "n"]],
    [re("(\\S+) 복사"), "canvas.draft-svg.copy", ["name"]],
    [re("소매단 중심 / 단둘레 " + N), "canvas.draft-svg.opening-center", ["n"]],
    [re("뒤AH=" + N), "canvas.draft-svg.back-ah-eq", ["n"]],
    [re("앞AH=" + N), "canvas.draft-svg.front-ah-eq", ["n"]],
    [re("이세 ([-+]?\\d+(?:\\.\\d+)?)"), "canvas.draft-svg.ease", ["v"]]
  ];
  function translateText(src) {
    if (EXACT[src]) return tr(EXACT[src]);
    for (var i = 0; i < PATTERN.length; i++) {
      var m = PATTERN[i][0].exec(src);
      if (m && !(PATTERN[i][1] === "canvas.draft-svg.copy" && HANGUL.test(m[1]))) {
        var p = {}; PATTERN[i][2].forEach(function (n, j) { p[n] = m[j + 1]; });
        return tr(PATTERN[i][1], p);
      }
    }
    return null;
  }

  // 하단 상태줄(소매 제도 파일 updateStatusBar 문자열) — 숫자는 원래 글자 그대로 옮긴다.
  var SB_RE = new RegExp("^B=(\\S+) W=(\\S+) BL=(\\S+) \\| 앞어깨=([\\d.]+)cm 뒤어깨=([\\d.]+)cm \\| 뒤진동=([\\d.]+)cm 앞진동=([\\d.]+)cm 합계=([\\d.]+)cm \\| " +
    "뒤소매목표=뒤진동\\+1\\+α\\(([-\\d.]+)\\)=([-\\d.]+)cm \\| 소매산 문화식=([\\d.]+) 추천식=([\\d.]+) 적용\\((문화식|추천식)\\)=([\\d.]+)([+-][\\d.]+)=([\\d.]+)cm \\| " +
    "다트총량=([\\d.]+) a=([\\d.]+) b=([\\d.]+) c=([\\d.]+) d=([\\d.]+) e=([\\d.]+) f=([\\d.]+)$");
  var SB_KEYS = ["B", "W", "BL", "fSh", "bSh", "bAH", "fAH", "ahSum", "alpha", "target", "cul", "rec", "mode", "base", "adj", "fin", "dt", "a", "b", "c", "d", "e", "f"];
  function translateStatus(src) {
    var m = SB_RE.exec(src); if (!m) return null;
    var p = {}; SB_KEYS.forEach(function (k, i) { p[k] = m[i + 1]; });
    p.mode = tr(p.mode === "문화식" ? "inspector.insp.sel-cap-formula-opt-culture" : "inspector.insp.sel-cap-formula-opt-recommended");
    return tr("note.draft-status.line", p);
  }

  // source(el) — 이 파일이 바꿔 쓴 요소면 원래 한국어, 아니면 지금 글자.
  function source(el) {
    if (!el) return "";
    var now = el.textContent;
    return el.__drShown === now && typeof el.__drKo === "string" ? el.__drKo : now;
  }
  function put(el, fn) {
    var src = source(el);
    if (!HANGUL.test(src)) return;
    var out = lang() === "ko" ? src : fn(src);
    if (out == null) out = src;
    el.__drKo = src;
    if (el.textContent !== out) el.textContent = out;
    el.__drShown = el.textContent;
  }

  function apply() {
    if (stage() !== "draft") return;
    var cv = document.getElementById("cv");
    if (cv) Array.prototype.forEach.call(cv.querySelectorAll("text"), function (el) {
      if (el.firstElementChild) return;   // tspan 등 구조가 있는 글자는 건드리지 않는다
      put(el, translateText);
    });
    var sb = document.getElementById("sb");
    if (sb) put(sb, translateStatus);
  }

  // 앱 버전 접근성 이름: index.html 의 정적 값(«앱 버전 …», 버전 검사 계약)은 그대로 두고 화면에서만 지금 언어로.
  function applyVersion() {
    var el = document.getElementById("appVersion"); if (!el) return;
    var ver = String(el.textContent || "").trim().replace(/^v/, "");
    if (ver) el.setAttribute("aria-label", tr("header.main.app-version.aria", { ver: ver }));
  }
  // 처음 그릴 때 사전보다 먼저 쓰인 고정 안내(handles 의 생성 상태 줄)를 지금 언어로 다시 쓴다.
  var RELABEL = { dirtyState: ["note.handles.generated", "note.handles.dirty", "note.handles.reset-done", "note.handles.edit-end"] };
  function relabel() {
    var L = window.DOROBO_LOCALES || {};
    Object.keys(RELABEL).forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      var now = el.textContent;
      RELABEL[id].some(function (k) {
        var hit = Object.keys(L).some(function (l) { return L[l] && L[l][k] === now; });
        if (hit) { var v = tr(k); if (v !== now) el.textContent = v; }
        return hit;
      });
    });
  }
  function refresh() { applyVersion(); relabel(); apply(); }

  window.draftI18n = { apply: apply, source: source, refresh: refresh, translateText: translateText, translateStatus: translateStatus };
  if (window.i18n && i18n.onChange) i18n.onChange(refresh);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refresh); else refresh();
})();
