// ══════════════════════════════════════════════
// js/checkBadge.js — 검사 결과 배지(UI 파일럿 2 · 2026-12-04). 표시 전용.
//   인쇄 패널에서만 보이던 «확인할 것»을 헤더에서 미리 알려 준다. 새 검사 규칙은 만들지 않는다(규칙 한 벌).
//   - 원천 두 단계: B(재단 준비 완료 = cutPrep.peek(proj).state === "ready") → cutPrint.preflight(proj) 1회 결과 그대로
//     (blockers → attention → warnings · 글자는 인쇄 패널처럼 cutPrep.uiText 를 거친다) ·
//     A(완료 전·변경됨) → designResult.check(proj).fails 에서 «아직 안 함»(no-bodice·no-sleeve·no-collar)을 뺀 것.
//   - 항목을 누르면: 조각 있음 → cutPrep.focusPiece · 설정 남음 → 재단 화면 열기 · 위치 없음 → 동작 없음 ·
//     A → 그 디자인 탭으로(cutPrep.returnTo 와 같은 순서). 저장·hash·완료본·uiState 에 아무것도 쓰지 않는다.
//   - 다시 계산: 좁은 대상 MutationObserver · i18n.onChange · visibilitychange → 400ms 뒤 한 번 →
//     선 끌기 중이면 150ms 뒤 다시 · 숨은 탭이면 보일 때 · requestIdleCallback(없으면 setTimeout 0).
//     계산 예약은 늘 한 개뿐 — 이미 대기 중이면 새로 걸지 않는다(실행 시점의 최신 상태를 읽으므로 한 번이면 된다).
//     B 는 서명(resultHash + 언어 + 재단 설정 5종)이 같으면 preflight 를 다시 부르지 않는다.
//     관찰하는 노드에는 아무것도 쓰지 않는다. polling·rAF·document 전역 Observer 없음.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var W = typeof window !== "undefined" ? window : globalThis;
  var DEBOUNCE = 400, DRAG_RETRY = 150;
  var PENDING_FAILS = ["no-bodice", "no-sleeve", "no-collar"];   // 진행 중(아직 안 함) — 세면 늘 켜져 신호가 아니라 소음(Q2)
  var OPEN_CUT = /-(orphans|stale)$/;   // 조각이 아니라 남은 설정(시접·맞춤 표시·수량·식서) → 재단 화면만 연다 — 종류 이름은 preflight meta 가 가진다(여기에 규칙 리터럴 없음)

  // ── 순수 함수 ─────────────────────────────────
  function countText(n) { return !(n > 0) ? "" : n > 99 ? "99+" : String(n); }
  function actOf(m) {   // preflight meta 한 줄 → 누르면 할 일
    if (!m) return "nopos";
    if (!m.pieceId && OPEN_CUT.test(m.kind)) return "opencut";
    return m.pieceId ? "zoom" : "nopos";
  }
  function designFails(fails) { return (fails || []).filter(function (f) { return PENDING_FAILS.indexOf(f) < 0; }); }
  // pre = preflight 결과 → [{ group, list, index, text(원문), kind, pieceId, act }] — 순서는 blockers → attention → warnings
  function itemsOfPre(pre) {
    var out = [], meta = (pre && pre.meta) || [], ord = { blockers: 0, attention: 1, warnings: 2 };
    meta.slice().sort(function (a, b) { return ord[a.list] - ord[b.list] || a.index - b.index; }).forEach(function (m) {
      var s = pre[m.list] && pre[m.list][m.index]; if (typeof s !== "string") return;
      out.push({ group: m.list === "blockers" ? "blockers" : "notes", list: m.list, index: m.index, text: s, kind: m.kind, pieceId: m.pieceId || null, act: actOf(m) });
    });
    return out;
  }
  function itemsOfFails(fails) { return designFails(fails).map(function (f) { return { group: "design", text: null, kind: f, fail: f, pieceId: null, act: "tab" }; }); }
  function sigOf(proj, hash, lang) {
    var w = (proj && proj.working) || {};
    return String(hash) + "|" + lang + "|" + JSON.stringify([w.cutSpec, w.cutQty, w.cutGrain, w.cutNotches, w.cutDart]);
  }

  // ── 상태 ─────────────────────────────────
  var st = { source: "none", items: [], count: 0, sig: null, pre: null, lastCount: -1, busy: false, error: false, calls: 0, renders: 0, foot: "" };
  function tr(k, p) { return typeof W.t === "function" ? W.t(k, p) : k; }
  function lang() { return W.i18n && W.i18n.lang ? W.i18n.lang() : "ko"; }
  function $(id) { return typeof document !== "undefined" && document.getElementById ? document.getElementById(id) : null; }
  function stageNow() { return typeof document !== "undefined" && document.documentElement ? document.documentElement.getAttribute("data-workspace-stage") : null; }

  // 지금 상태를 계산(무거운 preflight 는 서명이 바뀔 때만). 실패하면 배지 숨김 + 경고 한 줄.
  function compute() {
    var DW = W.designWorkflow, C = W.cutPrep, PR = W.cutPrint, DR = W.designResult;
    try {
      if (!DW || !DW.hasProject || !DW.hasProject() || !C || !C.peek) { st.source = "none"; st.items = []; st.count = 0; st.error = false; return st; }
      var proj = DW.current ? DW.current() : null, pk = C.peek(proj);
      if (pk && pk.state === "ready" && PR && PR.preflight) {
        var sig = sigOf(proj, pk.resultHash, lang());
        if (sig !== st.sig || !st.pre) { st.pre = PR.preflight(proj); st.sig = sig; st.calls++; }
        st.source = "B"; st.items = itemsOfPre(st.pre);
      } else {
        st.sig = null; st.pre = null;
        var ck = DR && DR.check ? DR.check(proj) : { fails: [] };
        st.source = "A"; st.items = itemsOfFails(ck.fails);
      }
      st.count = st.items.length; st.error = false;
    } catch (e) {
      st.error = true; st.source = "none"; st.items = []; st.count = 0; st.sig = null; st.pre = null;
      if (W.console && W.console.warn) W.console.warn("[checkBadge] " + (e && e.message || e));
    }
    return st;
  }

  // ── 화면 ─────────────────────────────────
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function uiT(s) { var C = W.cutPrep; return C && C.uiText ? C.uiText(s) : s; }
  function render() {
    var menu = $("chkMenu"), cnt = $("chkCount"), list = $("chkList"), foot = $("chkFoot"); if (!menu || !cnt || !list) return;
    st.renders++;
    menu.hidden = st.source === "none";
    if (menu.hidden && menu.open) menu.open = false;
    var txt = countText(st.count);
    cnt.textContent = txt; cnt.hidden = !txt;
    var live = menu.querySelector(".chk-live");
    if (live && st.count !== st.lastCount) { live.textContent = st.count > 0 ? tr("chk.badge.aria", { count: st.count }) : ""; st.lastCount = st.count; }
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!st.items.length) list.appendChild(el("div", "chk-empty", tr(st.source === "B" ? "chk.empty" : "chk.state.pending")));
    var lastGroup = null, C = W.cutPrep;
    st.items.forEach(function (it, i) {
      if (it.group !== lastGroup) { lastGroup = it.group; list.appendChild(el("div", "chk-group is-" + it.group, tr(it.group === "blockers" ? "chk.group.blockers" : it.group === "notes" ? "chk.group.notes" : "chk.group.design"))); }
      var body = it.act === "tab" ? (C && C.FAIL_TEXT ? C.FAIL_TEXT[it.fail] : it.fail) : uiT(it.text);
      var tail = it.act === "nopos" ? tr("chk.item.nopos") : it.act === "opencut" ? tr("chk.item.opencut") : it.act === "tab" && C && C.tabLabel && C.returnTabOf ? C.tabLabel(C.returnTabOf(it.fail)) : "";
      var row = el(it.act === "nopos" ? "div" : "button", "chk-item" + (it.act === "nopos" ? " is-static" : ""));
      row.setAttribute("data-chk-i", String(i));
      if (it.act !== "nopos") { row.type = "button"; row.setAttribute("aria-label", body + " — " + tr("chk.item.go")); }
      row.appendChild(el("span", "chk-text", body));
      if (tail) row.appendChild(el("span", "chk-tail", tail));
      list.appendChild(row);
    });
    if (foot) { foot.textContent = st.foot; foot.hidden = !st.foot; }
    menu.setAttribute("aria-busy", st.busy ? "true" : "false");
  }

  // ── 다시 계산 일정 ─────────────────────────────
  var timer = null, waitingVisible = false, goPending = false;   // goPending: idle/타이머 계산 예약이 이미 걸려 있음
  function schedule() { if (timer) clearTimeout(timer); timer = setTimeout(run, DEBOUNCE); }
  // 지연 정책(숨은 탭 → 보일 때 · 선 끌기 → 150ms 뒤 다시). 미뤘으면 true — run 과 대기 콜백(go)이 같이 쓴다.
  function deferred() {
    if (typeof document !== "undefined" && document.hidden) { waitingVisible = true; return true; }
    var DLT = W.designLineTool; if (DLT && DLT.isEditDragging && DLT.isEditDragging()) { timer = setTimeout(run, DRAG_RETRY); return true; }
    return false;
  }
  // 계산 예약은 늘 하나: 대기 콜백(go)이 실행되면 그 사이 걸린 타이머는 이미 흡수한 것이므로 지운다
  // (go 가 실행 시점의 최신 상태를 읽는다). 기다리는 사이 숨거나 끌기가 시작됐으면 지연 정책을 다시 따른다.
  function go() {
    goPending = false;
    if (timer) { clearTimeout(timer); timer = null; }
    if (deferred()) return;
    compute(); st.busy = false; render();
  }
  function run() {
    timer = null;
    if (deferred()) return;
    st.busy = true; var m = $("chkMenu"); if (m) m.setAttribute("aria-busy", "true");   // 이전 숫자는 그대로 둔다(깜빡임 없음)
    if (goPending) return;   // 이미 걸린 대기 콜백에 합친다 — 중복 예약 금지
    goPending = true;
    if (typeof W.requestIdleCallback === "function") W.requestIdleCallback(go, { timeout: 1000 }); else setTimeout(go, 0);
  }

  // ── 항목 누르기 ─────────────────────────────
  function closeMenu(focusSummary) {
    var m = $("chkMenu"); if (m && m.open) m.open = false;
    st.foot = ""; var f = $("chkFoot"); if (f) { f.textContent = ""; f.hidden = true; }
    if (focusSummary) { var s = $("chkSummary"); if (s && s.focus) s.focus(); }
    else if (typeof document !== "undefined" && document.activeElement && document.activeElement.blur && m && m.contains(document.activeElement)) document.activeElement.blur();
  }
  function activate(i) {
    var it = st.items[i], C = W.cutPrep; if (!it || !C) return { ok: false };
    if (it.act === "nopos") return { ok: false, inert: true };
    if (it.act === "zoom") {
      var r = C.focusPiece ? C.focusPiece(it.pieceId) : { ok: false, reason: "" };
      if (r && r.ok) { closeMenu(false); return r; }
      st.foot = tr("chk.zoom.fail", { reason: (r && r.reason) || "" }); render(); return r || { ok: false };
    }
    if (it.act === "opencut") { var ok = C.isOpen && C.isOpen() ? true : !!(C.open && C.open()); closeMenu(false); return { ok: ok }; }
    if (it.act === "tab") {
      if (stageNow() !== "design" && typeof W.setWorkspaceStage === "function") W.setWorkspaceStage("design");
      if (C.isOpen && C.isOpen() && C.close) C.close();
      var tab = C.returnTabOf ? C.returnTabOf(it.fail) : null, b = tab && document.querySelector('[data-subtab-btn="' + tab + '"]');
      if (b && !b.disabled) b.click();
      closeMenu(false); return { ok: true, tab: tab };
    }
    return { ok: false };
  }

  // ── 연결 ─────────────────────────────────
  var bound = false;
  function init() {
    if (bound || typeof document === "undefined" || !document.getElementById) return;
    var menu = $("chkMenu"), list = $("chkList"); if (!menu || !list) return;
    bound = true;
    list.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-chk-i]") : null; if (!b || !list.contains(b)) return;
      activate(+b.getAttribute("data-chk-i"));
    });
    menu.addEventListener("toggle", function () { if (menu.open) { st.foot = ""; render(); schedule(); } });
    document.addEventListener("pointerdown", function (e) { if (menu.open && !menu.contains(e.target)) closeMenu(false); }, true);
    W.addEventListener("keydown", function (e) { if (menu.open && e.key === "Escape") { e.stopPropagation(); closeMenu(true); } }, true);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && waitingVisible) { waitingVisible = false; schedule(); } });
    if (typeof MutationObserver !== "undefined") {
      var mo = new MutationObserver(schedule), sub = { childList: true, characterData: true, subtree: true };
      ["designResultCheckNote", "designResultStatusNote", "cutList"].forEach(function (id) { var n = $(id); if (n) mo.observe(n, sub); });
      var card = $("cutSeamCard"); if (card) mo.observe(card, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-workspace-stage", "data-cut-view"] });
    }
    if (W.i18n && W.i18n.onChange) W.i18n.onChange(function () { render(); schedule(); });
    schedule();
  }
  if (typeof document !== "undefined" && document.addEventListener) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  }

  W.checkBadge = Object.freeze({
    countText: countText, actOf: actOf, designFails: designFails, itemsOfPre: itemsOfPre, itemsOfFails: itemsOfFails, sigOf: sigOf,
    PENDING_FAILS: PENDING_FAILS.slice(),
    compute: compute, render: render, schedule: schedule, run: run, activate: activate, init: init,
    state: function () { return { source: st.source, count: st.count, sig: st.sig, calls: st.calls, renders: st.renders, busy: st.busy, error: st.error, items: st.items.map(function (x) { return Object.assign({}, x); }) }; }
  });
})();
