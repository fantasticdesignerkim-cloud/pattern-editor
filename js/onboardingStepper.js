// ══════════════════════════════════════════════
// js/onboardingStepper.js — 시작 안내 스테퍼(UI 파일럿 1 · 2026-12-03). 표시 전용.
//   «치수 입력 → 원형 생성 → 디자인 → 재단» 4칸 중 지금 어디인지와 «다음에 누를 것 하나»를 보여 준다.
//   - 단계 판정은 순수 함수(stepOf · modeOf · ctaOf · chipOf · closeTo · reachTo) — DOM·전역을 읽지 않는다.
//   - 상태는 이미 있는 권위만 읽는다: isMeasureDirty · blockWorkflow.hasCompleted · designWorkflow.hasProject ·
//     cutPrep.peek(proj).state === "ready"(재단 탭 활성과 같은 단일 관문). uiState·프로젝트·완료본·저장 파일에
//     아무것도 복제하지 않는다. 저장소는 localStorage "dorobo.ui.onboarding"(없음 | seen | hidden) 하나뿐.
//   - 버튼은 엔진 함수를 직접 부르지 않고 기존 버튼의 click() 을 거친다(#btnGenerate · #btnCompleteDraft ·
//     #btnStartDesign · 단계 탭) — 가드·refresh 흐름을 그대로 탄다.
//   - 다시 그리는 시점: 기존 버튼·치수 입력의 click/input/change(추가 리스너) · 좁은 대상 MutationObserver ·
//     i18n.onChange — 150ms 뒤 한 번(cutPrep.schedule 과 같은 방식). polling·rAF·document 전역 Observer 없음.
//     관찰하는 노드에는 아무것도 쓰지 않는다.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var W = typeof window !== "undefined" ? window : globalThis;
  var KEY = "dorobo.ui.onboarding";
  var STORED = ["seen", "hidden"];

  // ── 순수 함수 ─────────────────────────────────
  // s = { dirty, touched, blockDone, hasProject, designDone } → 1 치수 입력 · 2 원형 생성 · 3 디자인 · 4 재단
  function stepOf(s) {
    s = s || {};
    if (s.blockDone && s.hasProject && s.designDone) return 4;
    if (s.blockDone) return 3;
    if (s.touched && !s.dirty) return 2;
    return 1;
  }
  function norm(v) { return STORED.indexOf(v) >= 0 ? v : null; }
  // 저장값 × 단계 → full | strip | hidden
  function modeOf(stored, step) {
    stored = norm(stored);
    if (stored === "hidden") return "hidden";
    if (stored === "seen") return "strip";
    return step <= 2 ? "full" : "strip";
  }
  // 시작 버튼(한 번에 하나) — { key, act } 또는 null. act: focus | generate | complete | design
  function ctaOf(step, s, mode) {
    s = s || {};
    if (mode === "hidden") return null;
    if (step === 1) return s.dirty ? { key: "onb.cta.generate", act: "generate" } : { key: "onb.cta.start", act: "focus" };
    if (step === 2) return { key: "onb.cta.complete", act: "complete" };
    if (step === 3 && !s.hasProject) return { key: "onb.cta.design", act: "design" };
    return null;
  }
  // 단계 칸 i(1~4) — { state: done|current|todo, go: draft|design|start|cut|null }
  function chipOf(i, step, s) {
    s = s || {};
    var state = i < step ? "done" : i === step ? "current" : "todo";
    var go = null;
    if (state !== "todo") go = i <= 2 ? "draft" : i === 3 ? (s.hasProject ? "design" : "start") : "cut";
    return { state: state, go: go };
  }
  // 닫기(×) 뒤 저장값: full → seen · strip → hidden
  function closeTo(mode) { return mode === "full" ? "seen" : mode === "strip" ? "hidden" : null; }
  // 단계에 도달했을 때의 저장값: 처음으로 3단계 이상이면 seen(다음 방문부터 strip)
  function reachTo(stored, step) { stored = norm(stored); return stored === null && step >= 3 ? "seen" : stored; }
  function hintKey(step, s) {
    if (step === 1) return s && s.dirty ? "onb.hint.dirty" : "onb.hint.step1";
    if (step === 3 && !(s && s.hasProject)) return "onb.hint.design";
    return step === 2 ? "onb.hint.step2" : step === 3 ? "onb.hint.step3" : "onb.hint.step4";
  }
  // 보이는 안내 키 또는 null: full = 단계 안내 · strip = 원형 완료 → 디자인 시작 사이(3단계 · project 없음)에만
  // «기준 원형 바탕 · 파일 메뉴에서 저장» 안내(처음 3단계 도달은 자동으로 strip 이라 full 안내로는 읽히지 않는다).
  function noteOf(step, s, mode) {
    if (mode === "full") return hintKey(step, s);
    if (mode === "strip" && step === 3 && !(s && s.hasProject)) return "onb.hint.design";
    return null;
  }
  var STEP_KEY = { 1: "onb.step1", 2: "onb.step2", 3: "onb.step3", 4: "onb.step4" };

  // ── 저장소(try/catch: 읽기 실패 = 없음 · 쓰기 실패 = 이번 세션 메모리만) ──
  function readStore(ls) { try { return norm(ls ? ls.getItem(KEY) : null); } catch (e) { return null; } }
  function writeStore(ls, v) {
    try { if (!ls) return false; if (v === null) ls.removeItem(KEY); else ls.setItem(KEY, v); return true; } catch (e) { return false; }
  }

  // ── 상태 읽기(브라우저 전역) ─────────────────────
  function tr(key, p) { return typeof W.t === "function" ? W.t(key, p) : key; }
  function readDirty() { try { return typeof isMeasureDirty !== "undefined" && !!isMeasureDirty; } catch (e) { return false; } }   // eslint-disable-line no-undef
  function snapshot(touched) {
    var bw = W.blockWorkflow, dw = W.designWorkflow, cp = W.cutPrep;
    var dirty = readDirty();
    var blockDone = !!(bw && bw.hasCompleted && bw.hasCompleted());
    var hasProject = !!(dw && dw.hasProject && dw.hasProject());
    var designDone = false;
    if (hasProject && cp && cp.peek) {
      try { var proj = dw.current(); designDone = !!(proj && cp.peek(proj).state === "ready"); } catch (e) { designDone = false; }
    }
    return { dirty: dirty, touched: !!touched || dirty, blockDone: blockDone, hasProject: hasProject, designDone: designDone };
  }

  // ── 화면 ─────────────────────────────────────
  var S = null;   // init 뒤의 연결 상태(세션 메모리)
  function init(doc) {
    doc = doc || W.document;
    if (!doc || S) return !!S;
    var $ = function (id) { return doc.getElementById(id); };
    var root = $("onbStepper");
    if (!root) return false;
    var ls = null; try { ls = W.localStorage || null; } catch (e) { ls = null; }
    S = { doc: doc, $: $, root: root, ls: ls, mem: readStore(ls), touched: false, timer: null, last: null };

    function go(where) {
      var el = null;
      if (where === "draft") el = doc.querySelector('[data-stage="draft"]');
      else if (where === "design") el = doc.querySelector('[data-stage="design"]');
      else if (where === "start") el = $("btnStartDesign");
      else if (where === "cut") el = $("stageCut");
      if (el && !el.disabled) el.click();
    }
    function act(a) {
      if (a === "generate") { var g = $("btnGenerate"); if (g && !g.disabled) g.click(); }
      else if (a === "complete") { var c = $("btnCompleteDraft"); if (c && !c.disabled) c.click(); }
      else if (a === "design") go("start");
      else if (a === "focus") {
        var panel = doc.querySelector('.inspector details[data-panel="measurements"]');
        if (panel && !panel.open) panel.open = true;
        var grab = $("inspectorGrabber"), mq = null;
        try { mq = W.matchMedia ? W.matchMedia("(max-width:615px)") : null; } catch (e) { mq = null; }
        if (grab && mq && mq.matches && grab.getAttribute("aria-expanded") === "false") grab.click();
        var b = $("inpB"); if (b && b.focus) b.focus();
      }
      schedule();
    }
    for (var i = 1; i <= 4; i++) (function (n) {
      var chip = $("onbStep" + n);
      if (chip) chip.addEventListener("click", function () { var c = S.last && S.last.chips[n - 1]; if (c && c.go) go(c.go); schedule(); });
    })(i);
    var cta = $("onbCta");
    if (cta) cta.addEventListener("click", function () { var c = S.last && S.last.cta; if (c && !cta.disabled) act(c.act); });
    var close = $("onbClose");
    if (close) close.addEventListener("click", function () { if (S.last) setStore(closeTo(S.last.mode)); render(); });
    var reopen = $("btnOnbReopen");
    if (reopen) reopen.addEventListener("click", function () { setStore(null); render(); var m = reopen.closest ? reopen.closest("details") : null; if (m) m.open = false; });

    // 다시 그리는 신호(추가 리스너 — 기존 inline onclick·ui.js 리스너는 그대로)
    var gen = $("btnGenerate");
    if (gen) gen.addEventListener("click", function () { S.touched = true; schedule(); });
    Array.prototype.forEach.call(doc.querySelectorAll('.inspector [data-panel="measurements"] input, .inspector [data-panel="measurements"] select') || [], function (el) {
      el.addEventListener("input", schedule); el.addEventListener("change", schedule);
    });
    if (typeof W.MutationObserver === "function") {
      var mo = new W.MutationObserver(schedule);
      ["blockStatusNote", "dirtyState", "designResultStatusNote", "designResultCheckNote"].forEach(function (id) {
        var n = $(id); if (n) mo.observe(n, { childList: true, characterData: true, subtree: true });
      });
      ["btnStartDesign", "btnCompleteDraft"].forEach(function (id) {
        var n = $(id); if (n) mo.observe(n, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["disabled", "title"] });
      });
      if (doc.documentElement) mo.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-workspace-stage", "data-cut-view"] });
    }
    if (W.i18n && W.i18n.onChange) W.i18n.onChange(render);
    render();
    return true;
  }
  function setStore(v) { S.mem = norm(v); writeStore(S.ls, S.mem); }
  function schedule() { if (!S || S.timer) return; S.timer = setTimeout(function () { S.timer = null; render(); }, 150); }

  function render() {
    if (!S) return null;
    var $ = S.$, root = S.root;
    var s = snapshot(S.touched);
    if (s.dirty) S.touched = true;
    var step = stepOf(s);
    var next = reachTo(S.mem, step);
    if (next !== S.mem) setStore(next);
    var mode = modeOf(S.mem, step);
    var cta = ctaOf(step, s, mode);
    var chips = [1, 2, 3, 4].map(function (i) { return chipOf(i, step, s); });
    S.last = { step: step, mode: mode, cta: cta, chips: chips, snap: s };

    root.hidden = mode === "hidden";
    root.setAttribute("data-mode", mode);
    root.setAttribute("data-step", String(step));
    root.setAttribute("aria-label", tr("onb.aria"));
    if (mode === "hidden") return S.last;
    chips.forEach(function (c, k) {
      var el = $("onbStep" + (k + 1)); if (!el) return;
      el.setAttribute("data-state", c.state);
      if (c.state === "current") el.setAttribute("aria-current", "step"); else el.removeAttribute("aria-current");
      var name = tr(STEP_KEY[k + 1]);
      if (c.go) { el.removeAttribute("aria-disabled"); el.removeAttribute("title"); }
      else { el.setAttribute("aria-disabled", "true"); el.setAttribute("title", tr("onb.step.locked")); }
      el.setAttribute("aria-label", name + (c.state === "done" ? " · " + tr("onb.step.done") : c.state === "current" ? " · " + tr("onb.step.current") : ""));
      var num = el.querySelector ? el.querySelector(".onb-num") : null;
      if (num) num.textContent = c.state === "done" ? "✓" : String(k + 1);
    });
    var hint = $("onbHint");
    var note = noteOf(step, s, mode);
    if (hint) { hint.hidden = !note; hint.textContent = note ? tr(note) : ""; }
    var b = $("onbCta");
    if (b) {
      b.hidden = !cta;
      if (cta) {
        b.textContent = tr(cta.key);
        var src = cta.act === "complete" ? $("btnCompleteDraft") : cta.act === "design" ? $("btnStartDesign") : cta.act === "generate" ? $("btnGenerate") : null;
        var off = !!(src && src.disabled);
        b.disabled = off;
        if (off) { b.setAttribute("aria-disabled", "true"); b.setAttribute("title", src.getAttribute("title") || ""); }
        else { b.removeAttribute("aria-disabled"); b.removeAttribute("title"); }
      }
    }
    var x = $("onbClose");
    if (x) { var lab = tr(mode === "full" ? "onb.close" : "onb.hide"); x.setAttribute("aria-label", lab); x.setAttribute("title", lab); }
    return S.last;
  }

  W.onboardingStepper = Object.freeze({
    KEY: KEY, stepOf: stepOf, modeOf: modeOf, ctaOf: ctaOf, chipOf: chipOf, closeTo: closeTo, reachTo: reachTo, hintKey: hintKey, noteOf: noteOf,
    readStore: readStore, writeStore: writeStore, snapshot: snapshot, init: init, render: render, schedule: schedule,
    state: function () { return S ? S.last : null; }
  });

  var d = W.document;
  if (d && d.getElementById) {
    if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", function () { init(d); });
    else init(d);
  }
})();
