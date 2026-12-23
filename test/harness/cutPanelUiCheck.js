// ══════════════════════════════════════════════
// cutPanelUiCheck.js — 재단 인쇄 창 · 여밈 안내의 표시 전용 보완 3건(2026-12-18)
//   §1 인쇄 창이 열려 있을 때 Esc = 인쇄 창만 닫는다(재단 화면 유지 · 윈도우 캡처 단계에서 전파를 멈춘다). 창이 닫혀 있으면 Esc 는 그대로 아래로 간다
//   §2 재단 화면이 닫히면(data-cut-view 속성 해제) 열려 있던 인쇄 창도 닫힌다 → 다시 들어와도 옛 «막힘» 본문이 먼저 보이지 않는다
//   §3 앞판이 나뉜 상태(프린세스·요크·어깨 요크·페플럼)에서 여밈 적용 안내에 «재단에서 아직 합치지 않음·인쇄 막힘» 문구가 붙는다(표시 전용 · 나뉘지 않은 앞판은 기존 문구 그대로)
//   §4 음성 대조: 새 코드를 걷어낸 옛 원문이면 §1·§2·§3 이 실패한다 — 이 검사가 회귀를 잡는다는 확인
//   node test/harness/cutPanelUiCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }

// ── 최소 가짜 DOM + cutPrint.js 원문(또는 새 코드를 걷어낸 옛 원문) ──
function cutSession(src) {
  const byId = {}, winL = [], docL = [], obs = [];
  const mk = (id) => { const e = { id, hidden: false, innerHTML: "", attrs: {}, listeners: {}, parentNode: null, children: [],
    setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; if (this === root) obs.forEach(o => o.cb([{}])); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
    addEventListener(k, f) { (this.listeners[k] = this.listeners[k] || []).push(f); }, querySelector() { return null; },
    appendChild(c) { c.parentNode = this; this.children.push(c); if (c.id) byId[c.id] = c; return c; } }; if (id) byId[id] = e; return e; };
  const root = mk(null); root.setAttribute("data-cut-view", "open");
  ["btnCutPrint", "btnCutBack", "cutView", "appVersion", "cutPrintBody"].forEach(mk);
  const sb = { console, Math, JSON, Object, Array, isFinite, Error, Date, Number, String, Map, Set,
    document: { readyState: "complete", documentElement: root, querySelector: () => null, getElementById: id => byId[id] || null, createElement: () => mk(null), addEventListener(k, f) { docL.push([k, f]); }, body: mk("body") },
    MutationObserver: function (cb) { this.cb = cb; this.observe = () => obs.push(this); },
    window: {} };
  sb.globalThis = sb; sb.window.addEventListener = (k, f, cap) => { winL.push({ k, f, cap }); };
  // 재단 준비 가짜: 완료본이 «아직 아님»이면 막힘 본문, 아니면 막힘 없음 판정은 이 검사 범위 밖이라 같은 막힘 글자에 상태 이름만 바꿔 쓴다
  let state = "stale-A"; sb.window.cutPrep = { derive: () => ({ state: "incomplete", reason: "막힘 사유 " + state }), uiText: s => s };
  docL.push(["keydown", () => {}]);   // 재단 화면(cutPrep)의 문서 keydown 자리 — 닿았는지만 본다
  vm.createContext(sb); vm.runInContext(src, sb, { filename: "cutPrint.js" });
  const cp = sb.window.cutPrint;
  const press = (key) => {   // 실제 전파 순서: 윈도우 캡처 → 문서(재단 화면의 Esc 처리) — 캡처에서 멈추면 문서는 못 받는다
    let stopped = false; const ev = { key, stopPropagation() { stopped = true; } };
    winL.filter(x => x.k === "keydown" && x.cap).forEach(x => { if (!stopped) x.f(ev); });
    let reachedCut = false; if (!stopped) docL.filter(x => x[0] === "keydown").forEach(x => { reachedCut = true; x[1](ev); });
    return { stopped, reachedCut };
  };
  return { cp, press, byId, root, setState: s => { state = s; }, body: () => (byId.cutPrintBody || {}).innerHTML || "" };
}
const SRC = read("js/cutPrint.js");
const NEW_A = SRC.indexOf("// [재단 연동 시작]"), NEW_B = SRC.indexOf("// [재단 연동 끝]");
const OLD = NEW_A > 0 && NEW_B > NEW_A ? SRC.slice(0, NEW_A) + SRC.slice(NEW_B + "// [재단 연동 끝]".length) : SRC;

function sections(src, label) {
  const R = {};
  { // §1 Esc
    const s = cutSession(src); s.cp.openPanel();
    ok(s.cp.panelState().open, label + " 준비: 창 열림");
    const a = s.press("Escape"); R.escStopped = a.stopped && !a.reachedCut; R.escClosed = !s.cp.panelState().open;
    const b = s.press("Escape"); R.escPassThrough = !b.stopped && b.reachedCut;   // 닫힌 뒤 Esc → 재단 화면의 기존 처리까지 간다
    s.cp.openPanel(); const c = s.press("Enter"); R.otherKeyIgnored = !c.stopped && s.cp.panelState().open;
  }
  { // §2 재단 화면 닫힘
    const s = cutSession(src); s.cp.openPanel(); s.setState("stale-B");
    s.root.removeAttribute("data-cut-view");
    R.closedWithView = !s.cp.panelState().open;
    s.setState("fresh"); s.cp.openPanel(); R.freshBody = /fresh/.test(s.body());
  }
  return R;
}
const NEWR = sections(SRC, "새 코드");
ok(NEW_A > 0 && NEW_B > NEW_A, "마커(재단 연동)가 있다");
ok(NEWR.escStopped, "§1 Esc: 캡처 단계에서 멈춰 재단 화면 Esc 처리에 닿지 않는다");
ok(NEWR.escClosed, "§1 Esc: 인쇄 창이 닫힌다");
ok(NEWR.escPassThrough, "§1 창이 닫혀 있으면 Esc 는 기존대로 재단 화면까지 간다");
ok(NEWR.otherKeyIgnored, "§1 다른 키는 건드리지 않는다");
ok(NEWR.closedWithView, "§2 재단 화면이 닫히면 인쇄 창도 닫힌다");
ok(NEWR.freshBody, "§2 다시 열면 지금 상태의 본문");

// ── §3 여밈 안내 (ui.js 원문의 함수 둘을 떼어 vm 에서 실행) ──
const UI = read("js/ui.js");
function fnText(name) { const a = UI.indexOf("  function " + name + "("); if (a < 0) return null; const b = UI.indexOf("\n  }\n", a); return b < 0 ? null : UI.slice(a, b + 5); }
const F1 = fnText("placketFrontSplit"), F2 = fnText("placketAppliedNote");
ok(!!F1 && !!F2, "§3 ui.js 에 placketFrontSplit · placketAppliedNote 가 있다");
{
  const T = require("./i18nT");
  const sbx = { fmtL: v => String(v), i18n: null };
  // i18nT 는 t 만 내보낸다 → msg 는 t 와 같게 둔다
  sbx.i18n = { msg: (k, p) => T.t(k, p) }; vm.createContext(sbx);
  if (F1 && F2) {
    vm.runInContext(F1 + "\n" + F2, sbx);
    const P = g => ({ working: { geometry: g } });
    const base = T.t("note.ui.set-placket-note-4", { overlap: "1.5", facing: "3" }), warn = T.t("note.ui.placket-split-warn");
    const note = g => sbx.placketAppliedNote(P(g), "1.5", "3");
    ok(note({ front: {}, back: {} }) === base, "§3 나뉘지 않은 앞판: 기존 문구 그대로");
    ok(note(null) === base && sbx.placketAppliedNote(null, "1.5", "3") === base, "§3 형상 없음: 기존 문구 그대로");
    [["프린세스", { frontCenter: {}, frontSide: {}, backCenter: {}, backSide: {} }], ["요크", { frontYoke: {}, frontBody: {}, backYoke: {}, backBody: {} }],
     ["어깨 요크", { shoulderYoke: {}, frontBody: {}, backBody: {} }], ["페플럼", { front: {}, frontPeplum: {} }]].forEach(([n, g]) => {
      ok(note(g).indexOf(base) === 0 && note(g).indexOf(warn) > 0 && warn.length > 20, "§3 " + n + ": 기존 문구 + 경고");
    });
  }
}
// 호출 자리: 적용 직후와 «저장된 여밈 복원» 둘 다 같은 함수로
ok(/setPlacketNote\(placketAppliedNote\(project, fmtL\(st\.overlap\.v\), fmtL\(st\.facing\.v\)\)\)/.test(UI), "§3 onApplyPlacket 이 placketAppliedNote 로 안내한다");
ok(/setPlacketNote\(cp\.has \? placketAppliedNote\(project, fmtL\(cp\.overlap\), fmtL\(cp\.facing\)\) : ""\)/.test(UI), "§3 복원 경로도 같은 안내(다시 그릴 때 경고가 사라지지 않는다)");

// ── §4 음성 대조 ──
const OLDR = sections(OLD, "옛 코드");
ok(!OLDR.escStopped && !OLDR.escClosed, "§4 옛 코드: Esc 가 인쇄 창을 닫지 못하고 재단 화면으로 샌다(§1 실패)");
ok(!OLDR.closedWithView, "§4 옛 코드: 재단 화면이 닫혀도 인쇄 창이 열려 남는다(§2 실패)");
const UI_OLD = UI.replace(/placketAppliedNote\(project, fmtL\(st\.overlap\.v\), fmtL\(st\.facing\.v\)\)/, 'i18n.msg("note.ui.set-placket-note-4", { overlap: fmtL(st.overlap.v), facing: fmtL(st.facing.v) })');
ok(UI_OLD !== UI && !/setPlacketNote\(placketAppliedNote\(project, fmtL\(st\.overlap\.v\)/.test(UI_OLD), "§4 옛 ui.js: onApplyPlacket 이 경고 없는 문구를 쓴다(§3 실패)");

// ── §5·§6 재단 목록 입력(DOROBO-INSPECTOR-CUT-01) — 실제 마크업·cutPrep.js 로 조작 ──
//   CUTPREP_SRC=<파일> 이면 그 원문으로 돌린다(옛 코드 재현용 · 저장소 밖 사본)
{
  const s = require("./cutUiDom").open(process.env.CUTPREP_SRC ? { cutPrep: fs.readFileSync(process.env.CUTPREP_SRC, "utf8") } : {});
  ok(s.ready, "§5 준비: 셔츠 완료 → 재단 화면 열림");
  if (s.ready) {
    const inp = () => s.q('input[data-qty="front"]'), row = () => inp().closest(".ci-qty");
    s.type(inp(), "2"); ok(s.P.working.cutQty.pieces.front === 2, "§5 준비: 유효 수량 2 저장");
    ["0", "", "1.5", "100"].forEach(v => {
      s.type(inp(), v); const er = row().querySelector('[role="alert"]');
      ok(s.P.working.cutQty.pieces.front === 2 && inp().value === "2", "§5 수량 «" + v + "»: 마지막 유효 수량 2 유지(저장값·입력칸)");
      ok(!!er && /수량 안 바뀜/.test(er.textContent) && er.textContent.length > 12, "§5 수량 «" + v + "»: 거부 이유가 그 입력 줄에 보인다");
    });
    s.type(inp(), "3"); ok(s.P.working.cutQty.pieces.front === 3 && !row().querySelector('[role="alert"]'), "§5 유효한 값으로 고치면 이유가 사라진다");
    if (s.sel() !== "front") s.q('.cut-item-btn[data-piece="front"]').click();
    const ds = () => s.q('select[data-dart-mode="front"]');
    ok(s.sel() === "front" && !!ds(), "§6 준비: 앞판 선택 · 다트 방식 칸");
    ds().click(); ok(s.sel() === "front", "§6 다트 방식 칸을 눌러도 조각 선택 유지");
    ok(!ds().closest("button"), "§6 다트 방식 칸이 조각 버튼 안에 있지 않다");
    if (s.sel() !== "front") s.q('.cut-item-btn[data-piece="front"]').click();
    const other = ds().querySelectorAll("option").find(o => o.attrs.value !== ds().value).attrs.value;
    s.type(ds(), other); ok(ds().value === other && s.sel() === "front", "§6 다트 방식을 바꿔도 조각 선택 유지");
  }
}

console.log("cutPanelUiCheck: PASS " + PASS + " / FAIL " + FAIL);
if (FAIL) { fails.forEach(f => console.log("  FAIL: " + f)); process.exit(1); }
