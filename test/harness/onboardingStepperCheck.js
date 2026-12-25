// ══════════════════════════════════════════════
// onboardingStepperCheck.js — 시작 안내 스테퍼(js/onboardingStepper.js · UI 파일럿 1 · 2026-12-03).
//   표시 전용 모듈이 ① 단계·표시 모드·시작 버튼을 표대로 정하고 ② 기존 버튼의 click() 만 거치며(엔진 직접 호출 0)
//   ③ 관찰하는 노드에 쓰지 않고 ④ 저장소 키 하나만 쓰는지 본다. 실제 파일을 가짜 DOM 의 vm 에 올린다(실제 localStorage 무접촉).
//   node test/harness/onboardingStepperCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const SRC = read("js/onboardingStepper.js");

// ── 순수 함수만 쓰는 sandbox(DOM 없음) ──
function pure() { const sb = { window: {} }; sb.globalThis = sb; vm.createContext(sb); vm.runInContext(SRC, sb, { filename: "onboardingStepper.js" }); return sb.window.onboardingStepper; }
const O = pure();

// ── 가짜 DOM ──
function makeEnv(opt) {
  opt = opt || {};
  const st = { dirty: false, block: false, project: false, design: false, peekCalls: 0 };
  const spy = { generatePattern: 0, complete: 0, startFromBlock: 0 };
  const foreign = [];          // 관찰 대상 노드에 앱 바깥(=이 모듈)이 쓴 기록
  let appWriting = false;
  const observers = [];
  const els = {};
  function mk(id, extra) {
    const e = { id, attrs: {}, hidden: false, disabled: false, open: false, clicks: 0, L: {}, _text: "", observed: false,
      get textContent() { return this._text; },
      set textContent(v) { if (this.observed && !appWriting) foreign.push(id + ":text"); this._text = String(v); },
      getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; },
      setAttribute(k, v) { if (this.observed && !appWriting) foreign.push(id + ":" + k); this.attrs[k] = String(v); },
      removeAttribute(k) { if (this.observed && !appWriting && k in this.attrs) foreign.push(id + ":-" + k); delete this.attrs[k]; },
      addEventListener(t, f) { (this.L[t] = this.L[t] || []).push(f); },
      fire(t, ev) { (this.L[t] || []).forEach(f => f(ev || {})); },
      click() { this.clicks++; this.fire("click", { detail: 0 }); },
      focus() { doc.active = this; },
      querySelector(sel) { return sel === ".onb-num" ? (this.num || null) : null; },
      closest(sel) { return sel === "details" ? (this.menu || null) : null; } };
    Object.assign(e, extra || {});
    els[id] = e; return e;
  }
  ["onbStepper", "onbHint", "onbCta", "onbClose", "btnOnbReopen", "btnGenerate", "btnCompleteDraft", "btnStartDesign", "stageCut", "inspectorGrabber", "inpB", "inpW",
   "blockStatusNote", "dirtyState", "designResultStatusNote", "designResultCheckNote", "stageDraft", "stageDesign", "measPanel", "viewMenu"].forEach(id => mk(id));
  for (let i = 1; i <= 4; i++) { const c = mk("onbStep" + i); c.num = mk("onbNum" + i); }
  els.btnOnbReopen.menu = els.viewMenu;
  els.inspectorGrabber.attrs["aria-expanded"] = opt.sheet || "true";
  ["blockStatusNote", "dirtyState", "designResultStatusNote", "designResultCheckNote", "btnStartDesign", "btnCompleteDraft"].forEach(id => { els[id].observed = true; });
  const rootEl = { attrs: {}, observed: true, setAttribute(k, v) { if (!appWriting && /^data-(workspace-stage|cut-view)$/.test(k)) foreign.push("html:" + k); this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; } };
  const doc = {
    readyState: "complete", documentElement: rootEl, active: null, L: {},
    getElementById: id => (id.startsWith("onbNum") || id === "stageDraft" || id === "stageDesign" || id === "measPanel" || id === "viewMenu") ? null : (els[id] || null),
    querySelector(sel) {
      if (sel === '[data-stage="draft"]') return els.stageDraft;
      if (sel === '[data-stage="design"]') return els.stageDesign;
      if (sel === '.inspector details[data-panel="measurements"]') return els.measPanel;
      return null;
    },
    querySelectorAll(sel) { return /data-panel="measurements"/.test(sel) ? [els.inpB, els.inpW] : []; },
    addEventListener(t, f) { (this.L[t] = this.L[t] || []).push(f); },
  };
  // 앱 쪽(ui.js 흉내): 버튼 리스너가 먼저 붙는다(index.html 에서 ui.js 가 앞)
  function appSet(fn) { appWriting = true; try { fn(); } finally { appWriting = false; } observers.forEach(o => o.cb([])); }
  function appRefresh() {
    appSet(() => {
      els.btnCompleteDraft.disabled = st.dirty;
      els.btnCompleteDraft.setAttribute("title", st.dirty ? "dirty" : "ok");
      els.btnStartDesign.disabled = !st.block;
      els.btnStartDesign.textContent = st.project ? "continue" : "start";
      els.blockStatusNote.textContent = st.dirty ? "d" : st.block ? "kept" : "none";
      els.designResultStatusNote.textContent = st.design ? "done" : "not";
    });
  }
  els.btnGenerate.addEventListener("click", () => { st.dirty = false; appRefresh(); });
  els.btnCompleteDraft.addEventListener("click", () => { if (!els.btnCompleteDraft.disabled) { st.block = true; appRefresh(); } });
  els.btnStartDesign.addEventListener("click", () => { if (!els.btnStartDesign.disabled) { st.project = true; appSet(() => rootEl.setAttribute("data-workspace-stage", "design")); appRefresh(); } });
  els.stageDraft.addEventListener("click", () => appSet(() => rootEl.setAttribute("data-workspace-stage", "draft")));
  els.stageDesign.addEventListener("click", () => appSet(() => rootEl.setAttribute("data-workspace-stage", "design")));
  appRefresh();

  const timers = [];
  const store = opt.store === undefined ? {} : opt.store;
  const lsWrites = [];
  const ls = opt.noStorage ? undefined : {
    getItem(k) { if (opt.readThrows) throw new Error("SecurityError"); return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem(k, v) { if (opt.writeThrows) throw new Error("QuotaExceededError"); lsWrites.push(k); store[k] = String(v); },
    removeItem(k) { if (opt.writeThrows) throw new Error("SecurityError"); lsWrites.push(k); delete store[k]; },
  };
  class MO { constructor(cb) { this.cb = cb; this.targets = []; observers.push(this); } observe(n, o) { this.targets.push([n, o]); } disconnect() {} }
  const sb = {
    document: doc, MutationObserver: MO,
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length; }, clearTimeout() {},
    matchMedia: q => ({ matches: /max-width:615px/.test(q) && (opt.width || 1280) <= 615 }),
    t: (k, p) => "«" + k + (p ? JSON.stringify(p) : "") + "»", navigator: { languages: ["ko-KR"] },
    generatePattern: () => { spy.generatePattern++; },
    blockWorkflow: { hasCompleted: () => st.block, complete: () => { spy.complete++; } },
    designWorkflow: { hasProject: () => st.project, current: () => (st.project ? { id: "p" } : null), startFromBlock: () => { spy.startFromBlock++; } },
    cutPrep: { peek: p => { st.peekCalls++; return { state: st.design ? "ready" : "incomplete" }; } },
  };
  if (!opt.noStorage) sb.localStorage = ls;
  if (opt.storageGetterThrows) Object.defineProperty(sb, "localStorage", { get() { throw new Error("SecurityError"); } });
  sb.window = sb; sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext("var isMeasureDirty = false;", sb);
  Object.defineProperty(sb, "isMeasureDirty", { get: () => st.dirty, set: v => { st.dirty = !!v; }, configurable: true });
  if (opt.withI18n) {   // 실제 js/i18n.js(사전 3개 미리 적재) — 전역 t 는 i18n.js 가 정한다
    delete sb.t; sb.DOROBO_LOCALES = { ko: opt.withI18n.ko, en: opt.withI18n.en, ja: opt.withI18n.ja };
    vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  }
  vm.runInContext(SRC, sb, { filename: "onboardingStepper.js" });
  function flush() { let n = 0; while (timers.length && n++ < 50) timers.shift().f(); }
  const S = () => sb.window.onboardingStepper.state();
  return { sb, st, spy, els, doc, rootEl, store, lsWrites, timers, flush, S, appSet, appRefresh, foreign, observers, api: sb.window.onboardingStepper };
}

// ═══ §1 결정 테이블 — 표시 모드(저장값 3 × 단계 4) + 저장소 읽기·쓰기 예외 2행 ═══
{
  const want = { "null": ["full", "full", "strip", "strip"], seen: ["strip", "strip", "strip", "strip"], hidden: ["hidden", "hidden", "hidden", "hidden"] };
  let rows = 0;
  [null, "seen", "hidden"].forEach(sv => [1, 2, 3, 4].forEach(step => { rows++; ok(O.modeOf(sv, step) === want[String(sv)][step - 1], "결정 테이블 1: 저장값 " + sv + " · 단계 " + step + " → " + want[String(sv)][step - 1]); }));
  ok(rows === 12, "결정 테이블 1: 12행");
  ok(O.modeOf("garbage", 1) === "full" && O.modeOf(undefined, 3) === "strip", "결정 테이블 1: 모르는 저장값 = 없음 취급");
  // 읽기 예외 → 없음 취급(단계 1 = full)
  const r = makeEnv({ readThrows: true, store: { "dorobo.ui.onboarding": "hidden" } });
  ok(O.readStore({ getItem() { throw new Error("x"); } }) === null && r.S() && r.S().mode === "full", "결정 테이블 1: 저장소 읽기 예외 → 없음 취급(full) · 앱 계속");
  // 쓰기 예외 → 무시하고 이번 세션 메모리만(× 가 그래도 줄어든다)
  const w = makeEnv({ writeThrows: true });
  ok(O.writeStore({ setItem() { throw new Error("x"); } }, "seen") === false, "결정 테이블 1: writeStore 예외 → false(던지지 않음)");
  w.els.onbClose.click(); ok(w.S().mode === "strip", "결정 테이블 1: 저장소 쓰기 예외 → 세션 메모리로 full→strip");
  w.els.onbClose.click(); ok(w.S().mode === "hidden" && w.els.onbStepper.hidden === true, "결정 테이블 1: 저장소 쓰기 예외 → 세션 메모리로 strip→hidden");
}
// ═══ §1 결정 테이블 — 시작 버튼 ═══
{
  const c = (step, s, mode) => { const x = O.ctaOf(step, s, mode || "full"); return x ? x.key + "/" + x.act : null; };
  ok(c(1, { dirty: false }) === "onb.cta.start/focus", "결정 테이블 2: 단계 1 · !dirty → 치수 넣고 원형 만들기(포커스)");
  ok(c(1, { dirty: true }) === "onb.cta.generate/generate", "결정 테이블 2: 단계 1 · dirty → 원형 만들기(#btnGenerate)");
  ok(c(2, {}) === "onb.cta.complete/complete", "결정 테이블 2: 단계 2 → 원형 완료(#btnCompleteDraft)");
  ok(c(3, { hasProject: false }, "strip") === "onb.cta.design/design", "결정 테이블 2: 단계 3 · project 없음 → 디자인 시작(#btnStartDesign)");
  ok(c(3, { hasProject: true }, "strip") === null, "결정 테이블 2: 단계 3 · project 있음 → 버튼 없음");
  ok(c(4, { hasProject: true }, "strip") === null, "결정 테이블 2: 단계 4 → 버튼 없음");
  ok([1, 2, 3, 4].every(s => O.ctaOf(s, { dirty: true }, "hidden") === null), "결정 테이블 2: 모드 hidden → 버튼 없음");
  // 단계 칸
  const ch = (i, step, s) => { const x = O.chipOf(i, step, s || {}); return x.state + "/" + x.go; };
  ok(ch(1, 3) === "done/draft" && ch(2, 3) === "done/draft" && ch(3, 3, { hasProject: false }) === "current/start" && ch(4, 3) === "todo/null", "결정 테이블 2: 칸 — 끝남·지금은 이동, 앞 칸은 잠김");
  ok(ch(3, 4, { hasProject: true }) === "done/design" && ch(4, 4) === "current/cut", "결정 테이블 2: 칸 3(project 있음) = 디자인 탭 · 칸 4 = 재단 화면");
  // 원형 완료 → 디자인 시작 사이 안내(2026-12-11): 3단계 첫 도달은 자동 strip 이므로 strip 에서도 그 구간에만 보인다
  ok(O.noteOf(2, {}, "full") === "onb.hint.step2" && O.noteOf(2, {}, "strip") === null, "결정 테이블 2: 단계 2 안내 = full 에서만(기준 원형 보관)");
  ok(O.noteOf(3, { hasProject: false }, "strip") === "onb.hint.design" && O.noteOf(3, { hasProject: false }, "full") === "onb.hint.design", "결정 테이블 2: 단계 3 · project 없음 → full·strip 모두 «기준 원형 바탕 · 파일 메뉴 저장» 안내");
  ok(O.noteOf(3, { hasProject: true }, "strip") === null && O.noteOf(4, { hasProject: true }, "strip") === null && O.noteOf(3, { hasProject: false }, "hidden") === null, "결정 테이블 2: project 생긴 뒤 strip · hidden → 안내 없음");
  ok(O.closeTo("full") === "seen" && O.closeTo("strip") === "hidden" && O.closeTo("hidden") === null, "결정 테이블 2: × — full→seen · strip→hidden");
}

// ═══ §2 상태 전이 — 신호 시퀀스 → 단계열 1,1,2,1,2,3,3,4,3,4,4 ═══
{
  const E = makeEnv();
  const seq = [], modes = [];
  const rec = () => { E.flush(); seq.push(E.S().step); modes.push(E.S().mode); };
  rec();                                                                          // 신선
  E.st.dirty = true; E.els.inpB.fire("input"); rec();                            // 치수 입력
  E.els.btnGenerate.click(); rec();                                              // 생성
  E.st.dirty = true; E.els.inpB.fire("input"); rec();                            // 다시 입력
  E.els.onbCta.click(); rec();                                                   // 생성(시작 버튼 = #btnGenerate)
  E.els.onbCta.click(); rec();                                                   // 원형 완료(시작 버튼 = #btnCompleteDraft)
  const pre = { mode: E.S().mode, hidden: E.els.onbHint.hidden, text: E.els.onbHint.textContent, cta: E.els.onbCta.hidden };
  E.els.onbCta.click(); rec();                                                   // 디자인 시작(시작 버튼 = #btnStartDesign)
  ok(pre.mode === "strip" && pre.hidden === false && pre.text === "«onb.hint.design»" && pre.cta === false, "표시: 원형 완료 직후(3단계 strip) → 기준 원형·파일 저장 안내 + 디자인 시작 버튼 함께 보임 ");
  ok(E.els.onbHint.hidden === true && E.els.onbHint.textContent === "", "표시: 디자인 시작 뒤(project 있음) strip → 안내 숨김");
  E.st.design = true; E.appRefresh(); rec();                                     // Design 완료
  E.st.design = false; E.appRefresh(); rec();                                    // 디자인 수정(changed)
  E.st.design = true; E.appRefresh(); rec();                                     // 다시 완료
  E.st.dirty = true; E.els.inpB.fire("input"); E.appRefresh(); rec();            // 완료본 있는 채 치수 수정
  ok(seq.join(",") === "1,1,2,1,2,3,3,4,3,4,4", "상태 전이: 단계열 = 1,1,2,1,2,3,3,4,3,4,4 (실제 " + seq.join(",") + ")");
  ok(modes.slice(0, 5).every(m => m === "full") && modes.slice(5).every(m => m === "strip"), "상태 전이: 첫 방문 full → 3단계 도달 뒤 strip (" + modes.join(",") + ")");
  ok(E.store["dorobo.ui.onboarding"] === "seen", "상태 전이: 처음 3단계 도달 → 저장값 seen");
  ok(E.els.btnGenerate.clicks === 2 && E.els.btnCompleteDraft.clicks === 1 && E.els.btnStartDesign.clicks === 1, "배선: 시작 버튼이 기존 버튼의 click() 을 거쳤다");
  ok(E.spy.generatePattern === 0 && E.spy.complete === 0 && E.spy.startFromBlock === 0, "배선: generatePattern · blockWorkflow.complete · designWorkflow.startFromBlock 직접 호출 0");
  ok(E.foreign.length === 0, "배선: 관찰하는 노드(상태 문구·버튼·<html> 속성)에 쓰지 않는다" + (E.foreign.length ? " — " + E.foreign.slice(0, 5).join(", ") : ""));
  ok(E.lsWrites.every(k => k === "dorobo.ui.onboarding") && E.lsWrites.length > 0, "배선: localStorage 키는 dorobo.ui.onboarding 하나만");
  ok(!/uiState|projectFile|saveCurveData|autoSaveCurveData|\.working\b|sessionStorage/.test(SRC.replace(/^\s*\/\/.*$/gm, "")), "배선: uiState·프로젝트 working·저장 파일·곡선 저장을 건드리지 않는다(소스)");
  // 관찰 대상 = 좁은 목록(문구 4 · 버튼 2 · <html> 속성 2)
  const tg = E.observers.flatMap(o => o.targets);
  const ids = tg.map(([n]) => n.id || "html").sort().join(",");
  ok(ids === "blockStatusNote,btnCompleteDraft,btnStartDesign,designResultCheckNote,designResultStatusNote,dirtyState,html", "배선: MutationObserver 대상 = 좁은 목록 (" + ids + ")");
  const h = tg.find(([n]) => n === E.rootEl);
  ok(h && h[1].attributes && !h[1].childList && !h[1].subtree && h[1].attributeFilter.join() === "data-workspace-stage,data-cut-view", "배선: <html> 은 속성 2개만(document 전역 Observer 아님)");
  ok(!/requestAnimationFrame|setInterval/.test(SRC), "배선: polling·rAF 없음");
}
// 모순·불가능 입력
{
  ok(O.stepOf({ designDone: true, hasProject: true, blockDone: false, touched: true }) === 2, "상태 전이: 모순(designDone 인데 blockDone 거짓) → ① 건너뜀(2)");
  ok(O.stepOf({ designDone: true, hasProject: false, blockDone: true }) === 3, "상태 전이: 모순(designDone 인데 project 없음) → 3");
  ok(O.stepOf({ designDone: true, hasProject: true, dirty: true, touched: true }) === 1, "상태 전이: 모순(designDone · dirty · 원형 미완료) → 1");
  let threw = false; let r = [];
  try { r = [O.stepOf(null), O.stepOf(undefined), O.stepOf({}), O.stepOf({ dirty: true, touched: false }), O.stepOf("x")]; } catch (e) { threw = true; }
  ok(!threw && r.every(x => x === 1), "상태 전이: 불가능·빈 입력 → 예외 없이 1");
  // 디자인 project 가 없으면 peek 을 부르지 않는다(비용)
  const E = makeEnv(); E.flush();
  ok(E.st.peekCalls === 0, "상태 전이: project 없음 → cutPrep.peek 호출 0");
}

// ═══ §3 경계값 ═══
{
  ok(O.stepOf({ touched: true, dirty: true }) === 1 && O.stepOf({ touched: true, dirty: false }) === 2, "경계값: dirty 참→거짓 = 1↔2");
  ok(O.stepOf({ touched: true, blockDone: false }) === 2 && O.stepOf({ touched: true, blockDone: true }) === 3, "경계값: blockDone 거짓→참 = 2↔3");
  ok(O.stepOf({ touched: true, blockDone: true, dirty: true }) === 3 && O.stepOf({ blockDone: true, dirty: true, hasProject: true, designDone: true }) === 4, "경계값: 원형 완료 뒤 치수 수정(dirty)은 3·4 를 되돌리지 않는다");
  ok(O.stepOf({ blockDone: true, hasProject: true, designDone: false }) === 3 && O.stepOf({ blockDone: true, hasProject: true, designDone: true }) === 4, "경계값: designDone 거짓→참 = 3↔4");
  ok(O.reachTo(null, 2) === null && O.reachTo(null, 3) === "seen" && O.reachTo("hidden", 4) === "hidden" && O.reachTo("seen", 1) === "seen", "경계값: 첫 방문 키 — 단계 2 그대로 · 단계 3 처음 도달 → seen");
  // 좁은 화면 615/616 — 시트가 접혀 있을 때만 그래버를 누른다
  const at = (width, sheet) => { const E = makeEnv({ width, sheet }); E.els.onbCta.click(); return E; };
  const a = at(615, "false"), b = at(616, "false"), c = at(615, "true");
  ok(a.els.inspectorGrabber.clicks === 1 && a.doc.active === a.els.inpB && a.els.measPanel.open === true, "경계값: 615px · 시트 접힘 → 그래버 펼침 + 패널 열기 + #inpB 포커스");
  ok(b.els.inspectorGrabber.clicks === 0 && b.doc.active === b.els.inpB, "경계값: 616px → 그래버 누르지 않음(#inpB 포커스만)");
  ok(c.els.inspectorGrabber.clicks === 0, "경계값: 615px · 시트 펼침 → 그래버 누르지 않음");
  // localStorage 가 없는 환경 · 접근 자체가 던지는 환경
  let ok1 = false, ok2 = false;
  try { const E = makeEnv({ noStorage: true }); E.els.onbClose.click(); ok1 = E.S().mode === "strip"; } catch (e) { ok1 = false; }
  try { const E = makeEnv({ storageGetterThrows: true }); ok2 = E.S().mode === "full"; E.els.onbClose.click(); ok2 = ok2 && E.S().mode === "strip"; } catch (e) { ok2 = false; }
  ok(ok1, "경계값: localStorage 없음 → 초기화 정상 · × 는 세션 메모리");
  ok(ok2, "경계값: localStorage 접근이 SecurityError → 초기화 정상 · × 는 세션 메모리");
}
// 저장값 전이·다시 보기
{
  const E = makeEnv();
  ok(E.S().mode === "full" && E.els.onbHint.hidden === false && E.els.onbCta.hidden === false, "표시: 첫 방문 단계 1 → full(힌트·시작 버튼)");
  E.els.onbClose.click(); ok(E.store["dorobo.ui.onboarding"] === "seen" && E.S().mode === "strip" && E.els.onbHint.hidden === true, "표시: full × → seen · strip(힌트 숨김)");
  E.els.onbClose.click(); ok(E.store["dorobo.ui.onboarding"] === "hidden" && E.els.onbStepper.hidden === true, "표시: strip × → hidden");
  E.els.viewMenu.open = true; E.els.btnOnbReopen.click();
  ok(!("dorobo.ui.onboarding" in E.store) && E.S().mode === "full" && E.els.onbStepper.hidden === false && E.els.viewMenu.open === false, "표시: 다시 보기 → 저장값 삭제 · full · 보기 메뉴 닫힘");
  const F = makeEnv({ store: { "dorobo.ui.onboarding": "hidden" } });
  ok(F.els.onbStepper.hidden === true && F.S().cta === null, "표시: hidden 저장값 → 아무것도 안 그림");
  // 칸 누르기: 잠긴 칸은 아무 일 없음 · 끝난 칸은 기존 탭
  const G = makeEnv(); G.flush();
  G.els.onbStep4.click(); ok(G.els.stageCut.clicks === 0 && G.els.onbStep4.getAttribute("aria-disabled") === "true" && G.els.onbStep4.getAttribute("title") === "«onb.step.locked»", "표시: 잠긴 칸 → 이동 없음 · aria-disabled · 이유 title");
  ok(G.els.onbStep1.getAttribute("aria-current") === "step" && G.els.onbNum1.textContent === "1", "표시: 지금 칸 aria-current=step");
  G.st.block = true; G.st.project = true; G.st.design = true; G.appRefresh(); G.flush();
  ok(G.S().step === 4 && G.els.onbNum1.textContent === "✓" && G.els.onbStep4.getAttribute("aria-disabled") === null, "표시: 끝난 칸 ✓ · 4칸 열림");
  G.els.onbStep1.click(); ok(G.els.stageDraft.clicks === 1, "표시: 칸 1 → 원형 탭 click()");
  G.els.onbStep3.click(); ok(G.els.stageDesign.clicks === 1, "표시: 칸 3(project 있음) → 디자인 탭 click()");
  G.els.onbStep4.click(); ok(G.els.stageCut.clicks === 1, "표시: 칸 4 → 재단(#stageCut) click() — 인쇄·DXF 자동 시작 없음");
  G.els.stageCut.disabled = true; G.els.onbStep4.click(); ok(G.els.stageCut.clicks === 1, "표시: #stageCut 비활성이면 누르지 않음");
  // 원형 완료 버튼이 비활성이면 시작 버튼도 비활성 + 같은 이유
  const H = makeEnv(); H.els.btnGenerate.click(); H.flush(); H.appSet(() => { H.els.btnCompleteDraft.disabled = true; H.els.btnCompleteDraft.setAttribute("title", "busy-reason"); }); H.flush();
  ok(H.S().step === 2 && H.els.onbCta.disabled === true && H.els.onbCta.getAttribute("title") === "busy-reason", "표시: #btnCompleteDraft 비활성 → 시작 버튼 비활성 + 같은 title");
  H.els.onbCta.click(); ok(H.els.btnCompleteDraft.clicks === 0, "표시: 비활성 시작 버튼은 아무것도 누르지 않음");
  // 디바운스: 신호가 연달아 와도 다시 그리기 예약은 하나
  const I = makeEnv(); I.flush(); for (let k = 0; k < 20; k++) I.els.inpB.fire("input");
  ok(I.timers.length === 1 && I.timers[0].ms === 150, "표시: 신호 20개 → 150ms 예약 1개");
}

// ═══ §4 동등 분할(언어) — onb.* 키 ko/en/ja · 지시서 7절 표 그대로 · 언어를 바꾸면 다시 그림 ═══
const ONB = {
  "onb.aria": ["시작 단계", "Getting started steps", "はじめの手順"],
  "onb.step1": ["치수 입력", "Enter measurements", "寸法入力"],
  "onb.step2": ["원형 생성", "Create block", "原型作成"],
  "onb.step3": ["디자인", "Design", "デザイン"],
  "onb.step4": ["재단", "Cutting", "裁断"],
  "onb.step.done": ["끝남", "done", "完了"],
  "onb.step.current": ["지금 단계", "current step", "現在の手順"],
  "onb.step.locked": ["앞 단계를 먼저 끝내 주세요", "Finish the earlier steps first", "先に前の手順を終えてください"],
  "onb.hint.step1": ["샘플 치수로 원형이 먼저 그려져 있어요. 내 치수를 넣어 보세요.", "A sample block is already drawn. Try entering your own measurements.", "サンプル寸法で原型が先に描かれています。ご自身の寸法を入れてみましょう。"],
  "onb.hint.dirty": ["치수를 바꿨어요. 원형을 다시 만들어요.", "You changed the measurements. Create the block again.", "寸法を変更しました。原型を作り直しましょう。"],
  "onb.hint.step2": ["패턴이 만들어졌어요. 괜찮으면 «원형 완료»를 눌러요. 디자인에 쓸 기준 원형을 보관해요.", "The pattern is ready. If it looks right, press “Complete block” to keep it as the base block for design.", "パターンができました。よければ「原型を完了」を押して、デザインに使う基準原型を保管します。"],
  "onb.hint.step3": ["디자인에서 몸판·소매·칼라를 정하고 «Design 형상 완료»를 눌러요.", "In Design, set the bodice, sleeve and collar, then press “Complete design shape”.", "デザインで身頃・袖・衿を決め、「デザイン形状を完了」を押します。"],
  "onb.hint.design": ["디자인은 보관한 기준 원형을 바탕으로 작업해요. 나중에 이어 하려면 디자인을 시작한 뒤 «파일» 메뉴의 «프로젝트 저장 · 파일로 저장»을 누르세요.", "Design works from the base block you kept. To continue later, start design, then use “Save project · Save to file” in the “File” menu.", "デザインは保管した基準原型をもとに作業します。あとで続けるには、デザインを始めてから「ファイル」メニューの「プロジェクトの保存・ファイルに保存」を押してください。"],
  "onb.hint.step4": ["재단 화면에서 인쇄와 DXF 저장을 할 수 있어요.", "Print or save DXF from the cutting view.", "裁断画面から印刷とDXF保存ができます。"],
  "onb.cta.start": ["치수 넣고 원형 만들기", "Enter measurements and create the block", "寸法を入れて原型を作る"],
  "onb.cta.generate": ["원형 만들기", "Create the block", "原型を作る"],
  "onb.cta.complete": ["원형 완료", "Complete block", "原型を完了"],
  "onb.cta.design": ["디자인 시작", "Start design", "デザイン開始"],
  "onb.close": ["닫기", "Close", "閉じる"],
  "onb.hide": ["시작 단계 숨기기", "Hide the steps", "手順を隠す"],
  "onb.reopen": ["시작 안내 다시 보기", "Show the getting-started guide again", "はじめのガイドをもう一度表示"],
};
{
  const LC = {}; ["ko", "en", "ja"].forEach(l => { const sb = { window: {} }; vm.createContext(sb); vm.runInContext(read("js/locales/" + l + ".js"), sb); LC[l] = sb.window.DOROBO_LOCALES[l]; });
  const keys = Object.keys(ONB), ph = s => (s.match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join();
  ["ko", "en", "ja"].forEach((l, i) => {
    ok(keys.every(k => typeof LC[l][k] === "string"), "언어: " + l + " 에 onb.* 키 " + keys.length + "개 모두 있음");
    ok(keys.every(k => LC[l][k] === ONB[k][i]), "언어: " + l + " 값 = 지시서 7절 표(바이트)");
    ok(keys.every(k => ph(LC[l][k]) === ph(LC.ko[k])), "언어: " + l + " 자리표시자 = ko");
  });
  ok(["en", "ja"].every(l => keys.every(k => !/[가-힣]/.test(LC[l][k]))), "언어: en/ja 값에 한글 0");
  ok(Object.keys(LC.ko).filter(k => /^onb\./.test(k)).sort().join() === keys.slice().sort().join(), "언어: ko 의 onb.* = 표의 키(빠짐·남음 없음)");
  const used = [...new Set((SRC.match(/"onb\.[a-z0-9.\-]+"/g) || []).map(x => x.slice(1, -1)))];
  ok(used.length >= 18 && used.every(k => k in LC.ko), "언어: 모듈이 쓰는 onb.* 키(" + used.length + "개)는 모두 사전에 있음");
  // 실제 i18n.js 를 같은 가짜 DOM 에 올려 언어 전환 → 다시 그림
  const E = makeEnv({ withI18n: LC });
  const before = E.els.onbHint.textContent;
  E.sb.window.i18n.setLang("en", false);
  const en = { hint: E.els.onbHint.textContent, cta: E.els.onbCta.textContent, close: E.els.onbClose.getAttribute("aria-label"), chip: E.els.onbStep1.getAttribute("aria-label") };
  E.sb.window.i18n.setLang("ja", false);
  const ja = E.els.onbHint.textContent;
  ok(before === ONB["onb.hint.step1"][0] && en.hint === ONB["onb.hint.step1"][1] && ja === ONB["onb.hint.step1"][2], "언어: ko → en → ja 로 바꾸면 힌트가 바로 다시 그려짐");
  ok(en.cta === ONB["onb.cta.start"][1] && en.close === ONB["onb.close"][1] && en.chip === "Enter measurements · current step", "언어: 시작 버튼·닫기 이름·칸 이름도 en 으로");
  ok(E.foreign.length === 0, "언어: 언어 전환 중에도 관찰 노드 무기록");
}

// ═══ §5 회귀(정적) — 기존 id·inline 핸들러 보존 · 새 CSS 블록 토큰만 · style.css·보호 파일 무변경 · ?v= 토큰 ═══
const BASE_IDS = "appVersion axEaseChip axInsightsDraft axLang axSleeveCompare axTheme blockStatusNote btnApplyBodicePreset btnApplyBodyLength btnApplyButtons btnApplyCap btnApplyCollar btnApplyCollarBody btnApplyPlacket btnApplyPocket btnApplySleeve btnApplySleevePreset btnArmEdit btnCancelOpenProject btnClearButtons btnClearPlacket btnClearPocket btnCollarBodyManual btnCollarBodyRevert btnCompleteBodice btnCompleteCollar btnCompleteDesign btnCompleteDraft btnCompleteSleeve btnConfirmOpenProject btnCutBack btnCutFit btnCutFitSel btnCutPrint btnCutReturnTo btnCutSeamApply btnCutSeamClose btnCutWidths btnCutZoomIn btnCutZoomOut btnDartApply btnDartMove btnDartSideBack btnDartSideFront btnDesignBoundary btnDesignBoundaryApply btnDesignCompose btnDesignFinish btnDesignLine btnDesignSelect btnDesignSplit btnGenerate btnLayoutCenterBody btnLayoutReset btnLayoutSleeveRight btnNeckEdit btnNeckManual btnNeckRevert btnOpenProject btnPocketBook btnResetBodyLength btnResetCollar btnResetCollarBody btnResetSleeve btnRoleBoundary btnRoleCut btnRoleGuide btnSaveProject btnSleeveCapManual btnSleeveCapRevert btnSleeveEdit btnSleeveEditUndo btnSleeveReset btnStartDesign capAdjVal chkBase chkButtonNoHole chkCollarDraftDims chkDartWaist chkDep chkDim chkGuide chkPattern chkPeplumInfo chkSleeveCuff chkSleeveHPieces chkSleeveHRef chkSleeveInfo chkSleeveRef collarDraftInputs collarDraftModeNote collarDraftResults cutBlocked cutBlockedText cutCv cutDefaults cutList cutNotchEdit cutNotchInfo cutPrepNote cutSeamCard cutSeamKind cutSeamKindWrap cutSeamMsg cutSeamName cutSeamWidth cutSource cutStatus cutView cv dartMoveHint dartPropBudget dartPropNewNote dartPropRange dartPropRotation dartPropSide dartPropSource dartPropSourceRow dartPropStep dartSideRow designBodiceCheckNote designBodiceLineNote designBodiceStatusNote designBodyNote designBoundaryNote designBoundaryStatus designButtonsNote designCollarBodyNote designCollarCatalogNote designCollarCheckNote designCollarNote designCollarStatusNote designComposeNote designCutStatus designDartScaleNote designGirthNote designLineNote designNeckLenNote designNeckModeNote designPlacketNote designResultCheckNote designResultStatusNote designSideLenNote designSleeveAInfo designSleeveCheckNote designSleeveEaseNote designSleeveLineNote designSleeveNote designSleeveStatusNote designSplitNote designSubtabs dirtyState inpB inpBL inpBodyBustEase inpBodyHemExtension inpBodyHemOffset inpBodySideCurve inpBodyWaistDartTotal inpBodyWaistOffset inpBodyWaistTarget inpButtonCount inpButtonDiameter inpButtonEnd inpButtonHole inpButtonStart inpCapAdj inpCollarBodyBow inpCollarBodyFrontWidth inpCollarBodyProjection inpCollarBodyWidth inpCollarFrontRise inpCollarStandHeight inpCuffEase inpCuffOverlap inpCuffPlacketWidth inpCuffTip inpCuffVentLength inpCuffWidth inpCuffWrist inpDart inpHem inpHoodHead inpHoodMeasure inpImportData inpNeckBackDepth inpNeckCornerRadius inpNeckCurveAmount inpNeckFrontDepth inpNeckSquareWidth inpNeckVDepth inpNeckWidth inpOpenProject inpPlacketFacing inpPlacketOverlap inpPocketCx inpPocketFold inpPocketH inpPocketTip inpPocketTop inpPocketW inpSL inpSleeveBicep inpSleeveCapHeight inpSleeveCuff inpSleeveDrop inpSleeveElbow inpSleeveHPalm inpSleeveLength inpSleeveNCenter inpSleeveNCut inpSleeveNSide inpSleeveNStitch inpSleeveOInner inpSleeveOSpacing inpSleeveOSpread inpSleeveOStitch inpSleevePFlare inpSleevePalm inpSleeveQRatio inpSleeveR_armholeHandle inpSleeveR_backSideEaseCm inpSleeveR_capHandle inpSleeveR_capHeightCm inpSleeveR_cuffAddCm inpSleeveR_elbowGirthCm inpSleeveR_frontSideEaseCm inpSleeveR_hemDropCm inpSleeveR_shoulderExtCm inpSleeveR_sleeveLengthCm inpSleeveRise inpSleeveS_capGatherSideCm inpSleeveS_spreadCm inpSleeveStar inpSleeveT_backSlopeDropCm inpSleeveT_backStar inpSleeveT_capHeightRatio inpSleeveT_capOutCm inpSleeveT_cuffRatio inpSleeveT_frontCapInCm inpSleeveT_frontSlopeDropCm inpSleeveT_frontStar1 inpSleeveT_frontStar2 inpSleeveT_sideDartDropCm inpSleeveT_slopeRunCm inpSleeveTuck inpSleeveU_backSlopeDropCm inpSleeveU_backStar inpSleeveU_capHeightRatio inpSleeveU_capOutCm inpSleeveU_cuffRatio inpSleeveU_frontCapInCm inpSleeveU_frontSlopeDropCm inpSleeveU_frontStar1 inpSleeveU_frontStar2 inpSleeveU_sideDartDropCm inpSleeveU_slopeRunCm inpSleeveUpperArm inpSleeveV_backLowerJoinCm inpSleeveV_backSlopeDropCm inpSleeveV_backStarAboveMCm inpSleeveV_backUnderHandleRatio inpSleeveV_backUnderarmWidthCm inpSleeveV_capHeightRatio inpSleeveV_cuffFairCm inpSleeveV_cuffRatio inpSleeveV_frontBulgeCm inpSleeveV_frontLowerJoinCm inpSleeveV_frontSlopeDropCm inpSleeveV_frontStarAboveMCm inpSleeveV_frontUnderHandleRatio inpSleeveV_frontUnderarmWidthCm inpSleeveV_lowerHandleRatio inpSleeveV_releaseBeyondApCm inpSleeveV_releaseHandleRatio inpSleeveV_shoulderFairCm inpSleeveV_sideDartDropCm inpSleeveV_slopeRunCm inpSleeveV_spFairCm inpSleeveW_backLowerJoinCm inpSleeveW_backSlopeDropCm inpSleeveW_backStarAboveMCm inpSleeveW_backUnderHandleRatio inpSleeveW_backUnderarmWidthCm inpSleeveW_capHeightRatio inpSleeveW_cuffFairCm inpSleeveW_cuffRatio inpSleeveW_frontBulgeCm inpSleeveW_frontLowerJoinCm inpSleeveW_frontSlopeDropCm inpSleeveW_frontStarAboveMCm inpSleeveW_frontUnderHandleRatio inpSleeveW_frontUnderarmWidthCm inpSleeveW_lowerHandleRatio inpSleeveW_releaseBeyondApCm inpSleeveW_releaseHandleRatio inpSleeveW_shoulderFairCm inpSleeveW_sideDartDropCm inpSleeveW_slopeRunCm inpSleeveX_backSlopeDropCm inpSleeveX_cuffRatio inpSleeveX_frontSlopeDropCm inpSleeveX_neckDartRatio inpSleeveX_slopeRunCm inpSleeveX_spFairCm inpSleeveY_dropCm inpSleeveY_joinFromBottomCm inpSleeveY_sideDartDropCm inpSleeveZ_bulgeBackCm inpSleeveZ_bulgeFrontCm inpSleeveZ_chordLegCm inpSleeveZ_sideDartDropCm inpSleeveZ_sideLegCm inpW inspectorGrabber lineQuickBar lineQuickBodiceFails lineQuickBodiceFailsDetail lineQuickBoundary lineQuickBoundaryApply lineQuickBoundaryReason lineQuickBoundaryUndo lineQuickCancel lineQuickCompactText lineQuickCompleteBodice lineQuickCurveReason lineQuickDismiss lineQuickDrawHint lineQuickExpand lineQuickFinish lineQuickMore lineQuickReflect lineQuickReflectReason lineQuickRoleBoundary lineQuickRoleCut lineQuickRoleGuide lineQuickSeamText lineQuickSplit lineQuickSplitReason lineQuickTitle lineQuickToCurve modeAll modeBody modeSleeve necklineCards pocketBookNote pocketNote pocketStatusNote projectFileNote projectOpenConfirm projectOpenConfirmText rowPeplumInfo rowSleeveCuff rowSleeveCuffInputs rowSleeveDrop rowSleeveElbow rowSleeveHPalm rowSleeveHPieces rowSleeveHRef rowSleeveInfo rowSleeveNCenter rowSleeveNCut rowSleeveNSide rowSleeveNStitch rowSleeveOInner rowSleeveOSpacing rowSleeveOSpread rowSleeveOStitch rowSleevePFlare rowSleevePalm rowSleeveQRatio rowSleeveR rowSleeveRef rowSleeveRise rowSleeveS rowSleeveStar rowSleeveT rowSleeveTuck rowSleeveU rowSleeveUpperArm rowSleeveV rowSleeveW rowSleeveX rowSleeveY rowSleeveZ saveCount sb seamMatchBody seamMatchCard seamMatchSummary selBodiceFamily selBodicePreset selCapFormula selCollarFamily selCollarPreset selPocketSide selSleeveFamily selSleevePreset selSleeveSide sleeveApplyTarget stageCut zoomFit zoomIn zoomOut zoomPct".split(" ");
const BASE_HANDLERS = ["(no-id:button)\tonclick=undoEdit()",
  "(no-id:button)\tonclick=redoEdit()",
  "(no-id:button)\tonclick=resetView()",
  "chkBase\tonchange=toggleLayer('layer-base',this.checked)",
  "chkDartWaist\tonchange=applyLayerVisibility()",
  "chkDim\tonchange=toggleLayer('layer-dim',this.checked)",
  "chkPattern\tonchange=toggleLayer('layer-pattern',this.checked)",
  "chkGuide\tonchange=toggleLayer('layer-points',this.checked)",
  "chkDep\tonchange=toggleLayer('layer-dep',this.checked)",
  "(no-id:button)\tonclick=saveCurveData()",
  "(no-id:button)\tonclick=loadSavedCurveForCurrentMeasurements(true)",
  "(no-id:button)\tonclick=exportData()",
  "inpImportData\tonchange=importDataFromFile(this)",
  "(no-id:button)\tonclick=document.getElementById('inpImportData').click()",
  "btnSaveProject\tonclick=projectFile.onSave()",
  "inpOpenProject\tonchange=projectFile.onOpenFile(this)",
  "btnOpenProject\tonclick=document.getElementById('inpOpenProject').click()",
  "btnConfirmOpenProject\tonclick=projectFile.onConfirmOpen()",
  "btnCancelOpenProject\tonclick=projectFile.onCancelOpen()",
  "(no-id:button)\tonclick=exportDXF()",
  "modeAll\tonclick=setWorkMode('all')",
  "modeBody\tonclick=setWorkMode('body')",
  "modeSleeve\tonclick=setWorkMode('sleeve')",
  "btnDartMove\tonclick=toggleDartMove()",
  "btnArmEdit\tonclick=toggleArmEdit()",
  "btnNeckEdit\tonclick=toggleNeckEdit()",
  "btnSleeveEdit\tonclick=toggleSleeveEdit()",
  "btnSleeveReset\tonclick=resetSleeveAnchors()",
  "(no-id:button)\tonclick=resetCurveHandles();render()",
  "btnDartSideFront\tonclick=selectDartSide('front')",
  "btnDartSideBack\tonclick=selectDartSide('back')",
  "(no-id:button)\tonclick=resetDartMove()",
  "btnDartApply\tonclick=applyDartMove()",
  "inpB\toninput=markDirty(event)",
  "inpW\toninput=markDirty(event)",
  "inpBL\toninput=markDirty(event)",
  "inpSL\toninput=markDirty(event)",
  "inpHem\toninput=markDirty(event)",
  "selCapFormula\tonchange=if(!isMeasureDirty) render()",
  "inpCapAdj\toninput=if(!isMeasureDirty) render()",
  "inpDart\toninput=render()",
  "btnGenerate\tonclick=generatePattern()",
  "btnDesignLine\tonclick=designLineTool.toggle()",
  "btnDesignFinish\tonclick=designLineTool.finishDraw()",
  "btnDesignSelect\tonclick=designLineTool.toggleSelect()",
  "btnRoleCut\tonclick=designLineTool.setRole('cut')",
  "btnRoleBoundary\tonclick=designLineTool.setRole('boundary')",
  "btnRoleGuide\tonclick=designLineTool.setRole('guide')",
  "btnDesignSplit\tonclick=designLineTool.doSplit()",
  "btnDesignBoundary\tonclick=designLineTool.doBoundaryPreview()",
  "btnDesignBoundaryApply\tonclick=designLineTool.doBoundaryApply()",
  "btnSleeveEditUndo\tonclick=designLineTool.doSleeveEditUndo()",
  "btnDesignCompose\tonclick=designLineTool.doComposeDesignOutline()"];
{
  const V = require("./versionHelper"), crypto = require("crypto");
  const html = read("index.html"), css = read("css/apple.css");
  const NEW_IDS = ["onbStepper", "onbStep1", "onbStep2", "onbStep3", "onbStep4", "onbHint", "onbCta", "onbClose", "btnOnbReopen"];
  const ids = (html.match(/ id="[^"]*"/g) || []).map(x => x.slice(5, -1));
  const missing = BASE_IDS.filter(id => ids.indexOf(id) < 0);
  ok(missing.length === 0, "회귀: 기준선(4bd9699) id " + BASE_IDS.length + "개가 모두 그대로" + (missing.length ? " — 없음: " + missing.slice(0, 5).join(", ") : ""));
  ok(new Set(ids).size === ids.length, "회귀: index.html id 중복 없음");
  ok(NEW_IDS.every(id => ids.filter(x => x === id).length === 1 && BASE_IDS.indexOf(id) < 0), "회귀: 새 id " + NEW_IDS.length + "개는 새 것이고 한 번씩");
  const hs = [];
  for (const m of html.matchAll(/<([a-z0-9]+)\b([^>]*)>/gi)) {
    const a = m[2], h = [...a.matchAll(/\s(on[a-z]+)="([^"]*)"/g)]; if (!h.length) continue;
    const id = (/\sid="([^"]*)"/.exec(a) || [])[1] || "";
    hs.push((id || "(no-id:" + m[1] + ")") + "\t" + h.map(x => x[1] + "=" + x[2]).join("\t"));
  }
  ok(hs.join("\n") === BASE_HANDLERS.join("\n"), "회귀: inline 핸들러 " + BASE_HANDLERS.length + "개가 순서·값까지 그대로(새 요소에는 inline 핸들러 없음)");
  const a = css.indexOf("/* ── 시작 안내 스테퍼"), b = css.indexOf("/* ── 시작 안내 스테퍼 ── 끝 */");
  const blk = a >= 0 && b > a ? css.slice(a, b).replace(/\/\*[\s\S]*?\*\//g, "") : "";
  const ALLOWED = ["--ax-accent", "--ax-accent-soft", "--ax-green", "--ax-text", "--ax-text2", "--ax-text3", "--ax-toolbar", "--ax-hair", "--ax-shadow-float", "--ax-red", "--ax-group", "--ax-orange", "--ax-fill", "--ax-fill-hover", "--ax-sep"];
  const vars = [...new Set((blk.match(/var\((--[a-z0-9-]+)\)/g) || []).map(x => x.slice(4, -1)))];
  ok(blk.length > 200 && b === css.lastIndexOf("/* ── 시작 안내 스테퍼 ── 끝 */") && css.trimEnd().endsWith("/* ── 시작 안내 스테퍼 ── 끝 */"), "회귀: 새 스타일은 apple.css 맨 끝 한 블록");
  ok(!/(^|[;{\s])--[a-z0-9-]+\s*:/.test(blk), "회귀: 새 CSS 블록에 --변수 정의 0개");
  ok(!/#[0-9a-fA-F]{3,8}\b/.test(blk) && !/\b(rgba?|hsla?)\(/.test(blk), "회귀: 새 CSS 블록에 hex·rgb 색 리터럴 0개");
  ok(vars.length > 0 && vars.every(v => ALLOWED.indexOf(v) >= 0), "회귀: 새 CSS 블록의 var(--ax-…) 는 지시서 5절 토큰만 (" + vars.join(" ") + ")");
  ok(/\[data-theme="dark"\] :is\(\.app-header,\.inspector,\.statusbar,\.canvas-toolbar,\.zoom-pill,\.line-quickbar,\.context-host,\.onb\)\{color-scheme:dark;/.test(css), "회귀: 다크 토큰 범위에 .onb 한 토큰만 더함");
  ok(/\.onb\{[^}]*pointer-events:none/.test(blk) && /\.onb-card\{[^}]*pointer-events:auto/.test(blk), "회귀: 바깥 pointer-events:none · 카드만 auto(캔버스 조작 통과)");
  // 2026-12-04 실측(360·390px): 카드가 팔레트 줄을 덮어 소매·다트 이동·곡선 편집 중앙 클릭이 막혔다 → 860px 이하에서는 팔레트 줄 아래.
  const mq = (q) => { const i = blk.indexOf("@media " + q + "{"); if (i < 0) return ""; let d = 0, j = blk.indexOf("{", i); for (let k = j; k < blk.length; k++) { if (blk[k] === "{") d++; else if (blk[k] === "}" && --d === 0) return blk.slice(j, k + 1); } return ""; };
  const mid = mq("(max-width:860px) and (min-width:616px)"), nar = mq("(max-width:615px)");
  // 2026-12-25: 도구 팔레트가 캔버스 하단 통합 바로 내려갔다 → 위쪽에 피할 팔레트가 없으므로 카드는 모든 단계에서 같은 위쪽 여백(616 이상 12px · 폰 8px).
  ok(/\.canvas-toolbar\{position:absolute;right:calc\(50% - var\(--cb-seam\)\);bottom:14px;/.test(css) && !/\.canvas-toolbar\{[^}]*(position:static|[;{]top:)/.test(css), "회귀: 도구 팔레트는 어느 폭에서도 하단 통합 바(위쪽·흐름 안 배치 없음)");
  ok(!/(^|\s)\.onb\{top:/.test(mid) && /(^|\s)\.onb\{top:8px\}/.test(nar) && !/data-workspace-stage/.test(blk), "회귀: 카드 위쪽 여백 = 616px 이상 기본 12px · ≤615px 8px(단계별 예외 없음)");
  // 2026-12-07 실측(iPhone Safari 세로 390px): 가운데 자동 폭 195px 카드에서 × 가 숫자 줄 아래로 밀리고 높이 147px.
  // → ≤615px 는 양옆 8px 고정 폭 · 단계 줄이 남은 폭을 차지하고 × 는 같은 첫 줄(order 2) · 누르기 영역 32px · 주 버튼은 안내 아래 한 줄.
  ok(/(^|\s)\.onb\{left:8px;right:8px;width:auto;max-width:none\}/.test(nar) && /\.onb-steps\{flex:1 1 0;min-width:0;order:1\}/.test(nar)
    && /\.onb-close,\.onb\[data-mode="full"\] \.onb-close\{order:2;flex:none;width:32px;height:32px;/.test(nar)
    && /\.onb-cta,\.onb\[data-mode="full"\] \.onb-cta\{order:5;flex:1 0 calc\(100% - 12px\);margin:2px 6px 0/.test(nar)
    && /\.onb-hint\{order:4;flex:1 0 calc\(100% - 12px\);margin:0 6px;/.test(nar), "회귀: ≤615px 카드는 양옆 8px · 단계 + × 같은 첫 줄(32px) · 안내·주 버튼 같은 왼쪽 선");
  // 2026-12-07 실측(Windows Chrome · 로컬 1280px strip): 주 버튼(.btn width:100%)이 order:2 로 × 앞에 있어 × 가 셋째 줄 왼쪽으로 밀렸다.
  // 또 left:50% 가운데 정렬이 카드 폭을 캔버스 절반으로 묶어 1024px 이하에서 단계가 꺾였다 → 기본(데스크톱) 규칙을 고정한다.
  const base = blk.slice(0, blk.indexOf("@media"));
  ok(/\.onb\{position:absolute;top:12px;left:0;right:0;margin:0 auto;width:fit-content;/.test(base) && !/left:50%/.test(base)
    && /\.onb-close\{order:2;flex:none;align-self:flex-start;margin:2px 0 0 auto;/.test(base)
    && /\.onb-cta\{order:5;/.test(base) && /\.onb-hint\{order:4;/.test(base) && !/data-mode="full"\] \.onb-(cta|close)/.test(base)
    && /\.onb-step:not\(\[data-state="current"\]\) \.onb-name\{display:none\}/.test(mid), "회귀: 데스크톱 full·strip 모두 1행 = 단계 + ×(오른쪽) · 아래 = 안내 → 주 버튼 · 카드 폭은 캔버스 절반에 묶이지 않음");
  const blob = f => crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob " + fs.statSync(path.join(ROOT, f)).size + "\0"), fs.readFileSync(path.join(ROOT, f))])).digest("hex");
  ok(blob("css/style.css") === "e23995f3554de06f8db59e6257967c7e13caa626", "회귀: css/style.css git 해시 = 기준선(4bd9699)");
  ok(blob("js/sleeve.js") === "d1f500aad49927503466249a8ccaa38f73984040", "회귀: 보호 파일(소매 공식) git 해시 = 기준선(4bd9699) — 파일럿 기간 잠금");
  const i1 = V.pos(html, "cutDxf.js"), i2 = V.pos(html, "onboardingStepper.js");
  ok(V.tokenOk(html, "onboardingStepper.js") && i2 > i1 && i1 > V.pos(html, "cutPrint.js") && i1 > V.pos(html, "ui.js"), "회귀: 새 <script> ?v= 토큰 유효 · cutDxf.js 뒤(ui.js·cutPrep·cutPrint 다음)");
  ok(V.tokenOk(html, "css/apple.css") && V.tokenOk(html, "js/locales/ko.js") && V.tokenOk(html, "i18n.js") && /var LOCALE_VER = "(\d{10})"/.test(read("js/i18n.js")) && V.isToken(/var LOCALE_VER = "(\d{10})"/.exec(read("js/i18n.js"))[1]), "회귀: apple.css · ko.js · i18n.js · LOCALE_VER 토큰 유효");
  ok(/<div class="onb" id="onbStepper" role="region" hidden>/.test(html) && html.indexOf('id="onbStepper"') > html.indexOf('class="context-host"') && html.indexOf('id="onbStepper"') < html.indexOf('<svg id="cv"'), "회귀: 스테퍼 마크업 = .context-host 뒤 · #cv 앞 · 처음엔 hidden");
  ok(/<details class="pop pop-right" data-menu="view">[\s\S]*?id="btnOnbReopen"[\s\S]*?<\/details>/.test(html.slice(0, html.indexOf('data-menu="file"'))), "회귀: «시작 안내 다시 보기»는 보기 메뉴 안");
}

// 문법
{ let good = true; try { new vm.Script(SRC, { filename: "onboardingStepper.js" }); } catch (e) { good = false; } ok(good, "문법: js/onboardingStepper.js"); }

console.log("══════════════════════════════════════════════");
if (FAIL) { console.log("실패 목록:"); fails.forEach(f => console.log("  ✗ " + f)); }
console.log(`결과: ${PASS} PASS / ${FAIL} FAIL`);
if (FAIL) process.exitCode = 1;
