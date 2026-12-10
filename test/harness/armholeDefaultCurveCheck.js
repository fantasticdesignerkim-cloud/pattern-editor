// ══════════════════════════════════════════════
// armholeDefaultCurveCheck.js — 기본 진동 곡선(handles.js) × 프린세스 Ⓔ/Ⓕ × 5치수 + 소매 총 이세 (빠른 회귀)
//   handles.js 의 진동 조절점은 형건님 편집 곡선(B83·W64·BL38)의 «방향 + 앵커 거리 비율»로 만든다(C안).
//   이 테스트는 그 기본 곡선을 실제 앱 파일 그대로 헤드리스로 그린다:
//     state·draft·handles·render·sleeve·storage·dartMove·blockMaster 를 vm 에 올리고 아주 작은 가짜 SVG DOM 으로
//     generatePattern() → captureBlockSnapshot() (브라우저 «원형 완료»와 같은 캡처).
//   그 원형으로 디자인을 시작해 프린세스 Ⓔ/Ⓕ 를 적용하고 몸판 완료 검사까지 본다.
//   §1 진동 모서리가 매끄러운가(앵커 a1·a2·a3 에서 들어오는·나가는 접선 각 차이)
//   §2 B83·W64·BL38 기본 곡선 = tempDefaultCurve(편집 곡선) 0.01mm 이내
//   §3 소매 총 이세 +1 ~ +5cm (소매 카드 값)
//   §4 프린세스 Ⓔ/Ⓕ 적용 · 몸판 완료 검사 통과
//   저장소(localStorage)는 가짜 — 쓰기 0 도 확인한다.
//   node test/harness/armholeDefaultCurveCheck.js   (ADC_VERBOSE=1 이면 치수별 표)
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } if (process.env.ADC_VERBOSE) console.log((c ? "  ✓ " : "  ✗ ") + n); }
process.on("uncaughtException", e => { console.log("armholeDefaultCurveCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 4).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
const ROOT = path.join(__dirname, "..", ".."), rd = f => fs.readFileSync(path.join(ROOT, "js", f), "utf8");
const SIZES = [[76, 58, 38], [83, 64, 38], [83, 70, 38], [88, 70, 38], [100, 84, 38]];

// ── 아주 작은 가짜 DOM(트리 · 속성 · 단순 선택자) ──
function makeDom(inputs) {
  class N {
    constructor(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null; this.style = {}; this._text = ""; this.value = ""; this.checked = false; this.disabled = false; this.hidden = false; this.dataset = {};
      const me = this, cls = () => new Set((me.attrs.class || "").split(/\s+/).filter(Boolean)), put = s => { me.attrs.class = [...s].join(" "); };
      this.classList = { contains: c => cls().has(c), add: (...c) => { const s = cls(); c.forEach(x => s.add(x)); put(s); }, remove: (...c) => { const s = cls(); c.forEach(x => s.delete(x)); put(s); },
        toggle: (c, on) => { const s = cls(), v = on === undefined ? !s.has(c) : !!on; if (v) s.add(c); else s.delete(c); put(s); return v; } }; }
    setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
    appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
    insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
    prepend(c) { this.insertBefore(c, this.children[0] || null); }
    removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    get firstChild() { return this.children[0] || null; } get lastChild() { return this.children[this.children.length - 1] || null; } get childNodes() { return this.children; }
    get textContent() { return this._text + this.children.map(c => c.textContent).join(""); } set textContent(v) { this._text = String(v); this.children = []; }
    get innerHTML() { return ""; } set innerHTML(v) { this._text = ""; this.children = []; }
    addEventListener() {} removeEventListener() {} dispatchEvent() {} closest() { return null; } focus() {} blur() {} setPointerCapture() {} releasePointerCapture() {}
    getBoundingClientRect() { return { left: 0, top: 0, x: 0, y: 0, width: 1200, height: 800, right: 1200, bottom: 800 }; }
    get clientWidth() { return 1200; } get clientHeight() { return 800; }
    getBBox() { return { x: 0, y: 0, width: 10, height: 10 }; } getTotalLength() { return 0; } getComputedTextLength() { return 10; }
    all() { const o = [], w = n => n.children.forEach(c => { o.push(c); w(c); }); w(this); return o; }
    querySelectorAll(s) { return this.all().filter(n => match(n, s)); } querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  }
  // 마지막 복합 선택자만 본다([attr] [attr="v"] .class #id tag) — 앱이 쓰는 범위
  const match = (n, sel) => sel.split(",").some(one => {
    const last = one.trim().split(/\s+/).pop(), re = /(\[[^\]]+\])|(\.[\w-]+)|(#[\w-]+)|(^[\w-]+)/g; let m;
    while ((m = re.exec(last))) {
      if (m[1]) { const a = /\[([\w-]+)(?:(=)"?([^"\]]*)"?)?\]/.exec(m[1]); const v = a ? n.getAttribute(a[1]) : null; if (v === null || (a[2] && v !== a[3])) return false; }
      else if (m[2]) { if (!n.classList.contains(m[2].slice(1))) return false; }
      else if (m[3]) { if (n.attrs.id !== m[3].slice(1)) return false; }
      else if (m[4] && n.tagName !== m[4].toUpperCase()) return false;
    }
    return true;
  });
  const ELS = {};
  const doc = { createElementNS: (ns, t) => new N(t), createElement: t => new N(t), createTextNode: t => { const x = new N("#text"); x._text = String(t); return x; },
    getElementById: id => { if (!ELS[id]) { const x = new N(id === "cv" ? "svg" : "div"); x.attrs.id = id; if (id in inputs) x.value = String(inputs[id]); ELS[id] = x; } return ELS[id]; },
    querySelectorAll: s => Object.values(ELS).flatMap(e => [e, ...e.all()]).filter(x => match(x, s)), querySelector(s) { return this.querySelectorAll(s)[0] || null; },
    addEventListener() {}, documentElement: new N("html"), body: new N("body"), readyState: "complete" };
  return doc;
}

// 원형 화면을 헤드리스로 그린다 — index.html 기본 입력값(SL52 · Hem30 · 소매산 보정 3 · 다트 12.5 · 문화식)
function renderBlock(B, W, BL) {
  const doc = makeDom({ inpB: B, inpW: W, inpBL: BL, inpSL: 52, inpHem: 30, inpCapAdj: 3, inpDart: 12.5, selCapFormula: "culture" });
  ["chkBase", "chkDim", "chkDep", "chkGuide", "chkPattern", "chkDartWaist"].forEach(id => { doc.getElementById(id).checked = true; });
  const store = {}; let writes = 0;
  const sb = { console: { log() {}, warn() {}, error() {} }, document: doc, Math, JSON, Object, Array, Number, String, Map, Set, Date, Error, Promise, isFinite, parseFloat, parseInt, structuredClone,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { writes++; store[k] = String(v); }, removeItem: k => { writes++; delete store[k]; }, key: () => null, length: 0 },
    setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame: () => 0, cancelAnimationFrame() {}, queueMicrotask() {}, alert() {}, confirm: () => false,
    navigator: { languages: ["ko"] }, matchMedia: () => ({ matches: false, addEventListener() {} }), getComputedStyle: () => ({ getPropertyValue: () => "" }),
    ResizeObserver: class { observe() {} disconnect() {} }, MutationObserver: class { observe() {} disconnect() {} }, performance: { now: () => 0 },
    addEventListener() {}, innerWidth: 1200, innerHeight: 800, devicePixelRatio: 1 };
  sb.window = sb; sb.globalThis = sb; vm.createContext(sb);
  ["state.js", "layer.js", "draft.js", "handles.js", "draftI18n.js", "render.js", "sleeve.js", "storage.js", "dartMove.js", "blockMaster.js"].forEach(f => vm.runInContext(rd(f), sb, { filename: f }));
  vm.runInContext("generatePattern()", sb);
  const snap = vm.runInContext("captureBlockSnapshot()", sb);
  const H = JSON.parse(vm.runInContext("JSON.stringify({armH: state.armH, fArmH: state.fArmH})", sb));
  const vals = doc.getElementById("cv").querySelectorAll(".ease-card-val").map(n => n.textContent);
  const labels = doc.getElementById("cv").querySelectorAll(".ease-card-label").map(n => n.textContent);
  const totalEase = parseFloat(vals[labels.indexOf("총 이세")]);
  return { snap, H, totalEase, writes };
}

// ── 디자인 세션(princessHemGateSweepCheck 와 같은 파일 묶음 · 포인터 입력 없음) ──
const SLEEVE_EXTRA = []; "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(k => { if (fs.existsSync(path.join(ROOT, "js", "designSleeve" + k + ".js"))) SLEEVE_EXTRA.push("designSleeve" + k + ".js"); SLEEVE_EXTRA.push("sleeve" + k + "Apply.js"); });
const FILES = ["blockWorkflow.js", "designProject.js", "sideSeamMagnet.js", "designLineTool.js", "sleeveSplit.js", "sleeveOutlineEdit.js", "designFlare.js", "designJoin.js", "designWaistSeam.js", "designYokeSeam.js", "designPrincess.js",
  "designPlacket.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js"].concat(SLEEVE_EXTRA);
const SRC = {}; FILES.forEach(f => { SRC[f] = rd(f); });
function makeSession(snapshot) {
  const ELS = {}, el = id => { if (!ELS[id]) ELS[id] = { id, textContent: "", value: "", disabled: false, hidden: false, title: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; } }; return ELS[id]; };
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {}, c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {} },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: el, addEventListener() {} } };
  sb.globalThis = sb; vm.createContext(sb);
  sb.window.isDesignStageActive = () => true; sb.window.addEventListener = () => {}; sb.window.refreshDesignResultUI = () => {};
  sb.captureBlockSnapshot = () => JSON.parse(JSON.stringify(snapshot));
  FILES.forEach(f => vm.runInContext(SRC[f], sb, { filename: f }));
  const W = sb.window; W.designLineQuickBar = { sync() {} };
  return { W, BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, DLT: W.designLineTool, DLy: W.designLayout };
}
// ui.js 프린세스 적용 순서(계산 → 반영선 재합성 → 커밋 · 실패 = 불변)
function princess(snapshot, sym) {
  const S = makeSession(snapshot), J = JSON.stringify;
  const P = S.DW.startFromBlock(S.BW.complete()), body0 = Object.assign(S.BP.bodyParams("bunka-bodice-C"), sym === "F" ? { waistSideOffsetCm: -1.5 } : {});
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} }; P.working.parameters.body = body0;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body: body0 }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P);
  const next = JSON.parse(J(P.working.parameters)); next.body = JSON.parse(J(S.BP.bodyParams("bunka-bodice-" + sym)));
  let g; try { g = S.DB.computeGeometry(P.referenceGeometry, next); } catch (e) { return { applied: false, why: (e.reason || "") + " " + J(e.detail || "") }; }
  P.working.parameters = next; P.working.geometry = Object.assign({}, g, { sleeve: P.working.geometry.sleeve }); S.DLT.revalidate();
  const c = S.BC.check(P);
  return { applied: !!g.princess, fails: c.fails };
}

// ── 진동 접선 꺾임(앵커에서 들어오는 접선 vs 나가는 접선, 도) ──
const turnDeg = (inH, A, outH) => { const a = Math.atan2(A.y - inH.y, A.x - inH.x), b = Math.atan2(outH.y - A.y, outH.x - A.x); let d = Math.abs(b - a) * 180 / Math.PI; return d > 180 ? 360 - d : d; };
// tempDefaultCurve.js 의 편집 곡선(소스에서 객체 리터럴만 읽는다)
const TEMP = (() => { const s = rd("tempDefaultCurve.js"), m = /const TEMP_DEFAULT_BODY_CURVE = (\{[\s\S]*?\n  \});/.exec(s); return m ? vm.runInNewContext("(" + m[1] + ")") : null; })();

const t0 = Date.now(), rows = [];
for (const [B, W, BL] of SIZES) {
  const k = `B${B}·W${W}·BL${BL}`, r = renderBlock(B, W, BL), A = r.H.armH;
  ok(r.writes === 0, `${k}: 헤드리스 원형 그리기 · 저장소 쓰기 0`);
  const corners = [["a1", A.h1a, A.a1, A.h1b], ["a2", A.h2a, A.a2, A.h2b], ["a3", A.h3a, A.a3, A.h3b]].map(([n, i, p, o]) => [n, turnDeg(i, p, o)]);
  corners.forEach(([n, d]) => ok(d <= 15, `${k}: §1 ${n === "a3" ? "앞 아래 진동" : "뒤진동"} ${n} 꺾임 ${d.toFixed(1)}° ≤ 15°(예전 기본 곡선은 180° 반대 방향 조절점 → 뾰족한 모서리)`));
  ok(r.totalEase >= 1 && r.totalEase <= 5, `${k}: §3 소매 총 이세 ${r.totalEase}cm 가 +1 ~ +5cm`);
  const res = {};
  for (const sym of ["E", "F"]) { const p = princess(r.snap, sym); res[sym] = p; ok(p.applied, `${k}: §4 프린세스 ${sym} 적용(${p.why || ""})`); ok(p.applied && p.fails.length === 0, `${k}: §4 프린세스 ${sym} 몸판 완료 검사 통과 ${JSON.stringify(p.fails || [])}`); }
  if (B === 83 && W === 64 && BL === 38) {
    ok(!!TEMP, "§2 tempDefaultCurve.js 편집 곡선 읽음");
    if (TEMP) { let mx = 0; const cmp = (a, b) => { mx = Math.max(mx, Math.hypot(a.x - b.x, a.y - b.y)); };
      Object.keys(TEMP.handles).forEach(h => cmp(A[h], TEMP.handles[h])); ["a1", "a2", "a3"].forEach(h => cmp(A[h], TEMP.anchors[h])); Object.keys(TEMP.fArmhole).forEach(h => cmp(r.H.fArmH[h], TEMP.fArmhole[h]));
      ok(mx * 10 <= 0.01, `§2 B83·W64·BL38 기본 곡선 = 편집 곡선(tempDefaultCurve) — 최대 ${(mx * 10).toFixed(4)}mm ≤ 0.01mm`); }
  }
  rows.push(`${k}  꺾임 ${corners.map(c => c[0] + " " + c[1].toFixed(1) + "°").join(" ")}  총 이세 ${r.totalEase}  Ⓔ ${res.E.applied && !res.E.fails.length ? "통과" : "✗"}  Ⓕ ${res.F.applied && !res.F.fails.length ? "통과" : "✗"}`);
}
if (process.env.ADC_VERBOSE) rows.forEach(s => console.log("  " + s));
console.log("══════════════════════════════════════════════");
if (fails.length) { console.log("실패 목록:"); fails.forEach(f => console.log("  ✗ " + f)); }
console.log(`armholeDefaultCurveCheck: ${PASS} PASS / ${FAIL} FAIL (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
process.exit(FAIL ? 1 : 0);
