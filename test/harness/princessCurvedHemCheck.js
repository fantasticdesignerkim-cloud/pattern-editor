// ══════════════════════════════════════════════
// princessCurvedHemCheck.js — 프린세스 Ⓔ·Ⓕ × 셔츠형 곡선 밑단(2026-12-08)
//   실제 동선(헤드리스): 몸판 Ⓒ(=Ⓔ 몸판) → 앞·뒤 «선·곡선 그리기»(실제 포인터 핸들러) → «몸판 외곽으로 반영» → 라인 Ⓔ/Ⓕ 적용(ui.js onApplyBodyLength 와 같은 순서)
//   §1 순수 형상: 원곡선을 축 교점에서 정확히 나눔 · 이음선 끝 = 원곡선 위 · 평면 접선 연속 · 호 길이 보존 · 네 조각 닫힘·교차/겹침 없음
//   §2 몸판 완료(체크포인트 = 유효 외곽 기준 독립 검산) → 소매·카라·Design → 재단 네 조각·상대 이음선 → AAMA DXF · 저장/열기
//   §3 거부 = 원본 유지: 축이 밑단과 여러 번 만남(구체 교점 보고) · Ⓒ 에서 그린 옆선 앵커가 Ⓕ 옆선 위에 없음
//   §4 직선 기준 무회귀(곡선 없는 Ⓔ/Ⓕ = 종전 결과 바이트 동일 · hemCurve 메타 없음) · 배선(ui.js 순서·render)·문구 ko/en/ja·캐시 토큰
//   node test/harness/princessCurvedHemCheck.js
"use strict";
require("./i18nT").patchVm();   // 앱 파일의 전역 t() — sandbox 에 t 가 없으면 ko t 를 넣는다(2b 뒷부분 ①)
const vm = require("vm"), fs = require("fs"), path = require("path");
const V = require("./versionHelper");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("princessCurvedHemCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
const J = JSON.stringify, ROOT = path.join(__dirname, "..", "..");
const REF = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "blockReferenceGeometry.json"), "utf8"));
const REFSLEEVE = () => {
  const cap = { kind: "path", commands: [{ type: "M", points: [{ x: 5.53, y: 66.42 }] }, { type: "C", points: [{ x: 12, y: 56 }, { x: 18, y: 53 }, { x: 23.75, y: 53 }] }, { type: "C", points: [{ x: 29, y: 53 }, { x: 35, y: 56 }, { x: 39.29, y: 66.42 }] }] };
  const line = (a, b) => ({ kind: "line", from: { x: a[0], y: a[1] }, to: { x: b[0], y: b[1] } });
  return { outline: [cap, line([5.53, 66.42], [7.56, 105]), line([39.29, 66.42], [37.56, 105]), line([7.56, 105], [37.56, 105])], construction: [] };
};
const SNAPSHOT = () => ({ schemaVersion: 8,
  source: { measurements: { B: 83, W: 64, BL: 38, SL: 52, Hem: 30, capAdj: 0, capFormula: "bunka", dartTotal: 12 }, handles: { armH: null, fArmH: null, bNeckH: null, fNeckH: null, sleeveH: null }, appliedDarts: { front: null, back: null } },
  geometry: Object.assign(JSON.parse(J(REF)), { sleeve: REFSLEEVE() }) });
const SLEEVE_EXTRA = (() => { const fs0 = require("fs"), p0 = require("path"), out = [];
  "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(k => { const R0 = p0.join(__dirname, "..", "..", "js"); if (fs0.existsSync(p0.join(R0, "designSleeve" + k + ".js"))) out.push("designSleeve" + k + ".js"); out.push("sleeve" + k + "Apply.js"); });
  return out; })();
const FILES = ["blockWorkflow.js", "designProject.js", "sideSeamMagnet.js", "designLineTool.js", "sleeveSplit.js", "sleeveOutlineEdit.js", "designFlare.js", "designJoin.js", "designWaistSeam.js", "designYokeSeam.js", "designPrincess.js",
  "designPlacket.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "projectFile.js", "seamMatch.js", "seamAllowance.js", "cutPrep.js", "cutPrint.js", "cutDxf.js"].concat(SLEEVE_EXTRA);
const SRC = {}; FILES.forEach(f => { SRC[f] = fs.readFileSync(path.join(ROOT, "js", f), "utf8"); });

function makeSession() {
  const ELS = {}; let LOADING = null; const SVG_H = {}, DOC_H = {};
  const el = id => { if (!ELS[id]) ELS[id] = { id, textContent: "", value: "", disabled: false, hidden: false, title: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; } }; return ELS[id]; };
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {},
    c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener(t, f) { (SVG_H[LOADING + ":" + t] = SVG_H[LOADING + ":" + t] || []).push(f); }, setPointerCapture() {}, releasePointerCapture() {} },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: el, addEventListener(t, f) { (DOC_H[LOADING + ":" + t] = DOC_H[LOADING + ":" + t] || []).push(f); } } };
  sb.globalThis = sb; vm.createContext(sb);
  sb.window.isDesignStageActive = () => true; sb.window.addEventListener = () => {}; sb.window.refreshDesignResultUI = () => {};
  sb.captureBlockSnapshot = () => SNAPSHOT();
  // CUTDXF_LANG=ko|en|ja (i18nKeysCheck §6): 실제 js/i18n.js + 사전을 그 언어로 먼저 올린다 — DXF 가 언어와 무관한지 바이트로 보려고.
  if (process.env.CUTDXF_LANG) {
    const lg = process.env.CUTDXF_LANG, d = sb.document, rd = f => fs.readFileSync(path.join(ROOT, "js", f), "utf8");
    d.documentElement = { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } }; d.readyState = "complete"; d.querySelectorAll = () => [];
    d.createElement = () => ({}); d.head = { appendChild(s) { const m = /locales\/(\w+)\.js/.exec(s.src || ""); if (m) vm.runInContext(rd("locales/" + m[1] + ".js"), sb); if (s.onload) s.onload(); } };
    sb.localStorage = { getItem: k => (k === "dorobo.ui.lang" ? lg : null), setItem() {}, removeItem() {} }; sb.navigator = { languages: [lg] };
    vm.runInContext(rd("locales/ko.js"), sb); vm.runInContext(rd("i18n.js"), sb);
    if (!sb.window.i18n || sb.window.i18n.lang() !== lg || d.documentElement.attrs.lang !== lg) { console.log("princessCurvedHemCheck: CUTDXF_LANG=" + lg + " 를 올리지 못함"); process.exit(1); }
    sb.t = sb.window.t;   // 브라우저처럼 앱 파일의 전역 t = i18n.js 의 t(그 언어) — sandbox 는 window 와 전역이 따로라 직접 잇는다
    sb.i18n = sb.window.i18n;   // 〃 i18n.msg · cat · show(2b 뒷부분 ②)
  }
  FILES.forEach(f => { LOADING = f; vm.runInContext(SRC[f], sb, { filename: f }); }); LOADING = null;
  const W = sb.window; W.designLineQuickBar = { sync() {} };
  const S = { W, DPR: W.designPrincess, BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, SC: W.sleeveCheckpoint, SP: W.sleevePresets, DPL: W.designPlacket,
    DC: W.designCollar, CP: W.collarPresets, CC: W.collarCheckpoint, DR: W.designResult, DLT: W.designLineTool, DLy: W.designLayout, PF: W.projectFile, SM: W.seamMatch, CUT: W.cutPrep, SA: W.designSleeveA, DCF: W.designCuff };
  S.P = () => S.DW.current();
  W.projectSessionUI = { snapshot: () => ({ stage: "design", subtab: "collar" }), unfinished: () => [], afterRestore() {} };
  // 실제 포인터 경로로 선을 그린다(projectFileCheck 와 같은 방식 — designLineTool 의 실제 핸들러)
  const H = t => (SVG_H["designLineTool.js:" + t] || []), KD = () => (DOC_H["designLineTool.js:keydown"] || []);
  let CLX = 0;
  function evAt(pc, geo, extra) {
    const Ly = S.DLy.ensureLayout(S.P()), off = Ly[pc] || { dx: 0, dy: 0 }; CLX += 100;
    return Object.assign({ button: 0, pointerId: 1, clientX: CLX, clientY: 0, altKey: false, shiftKey: false, px: geo.x + off.dx, py: geo.y + off.dy,
      target: { closest: () => ({ getAttribute: () => pc }) }, stopPropagation() {}, preventDefault() {} }, extra || {});
  }
  const down = e => H("pointerdown").forEach(f => f(e)), up = e => H("pointerup").forEach(f => f(e)), move = e => H("pointermove").forEach(f => f(e));
  S.click = (pc, g, extra) => { const e = evAt(pc, g, extra); down(e); up(e); };
  S.drag = (pc, g, h) => { const e0 = evAt(pc, g); down(e0); const e1 = evAt(pc, { x: g.x + h.x, y: g.y + h.y }, { clientX: e0.clientX + 50 }); move(e1); up(e1); };
  S.draw = (pc, pts, handles) => {
    if (S.DLT.getMode() !== "off") S.DLT.setMode("off");
    S.DLT.toggle();
    pts.forEach((q, i) => { if (handles && handles[i]) S.drag(pc, q, handles[i]); else S.click(pc, q, { altKey: true }); });
    KD().forEach(f => f({ key: "Enter", target: {}, preventDefault() {} }));
  };
  return S;
}
const presetOf = (S, sym) => { for (const f of S.BP.families()) for (const v of f.variants) if (v.symbol === sym && v.presetId) return v.presetId; return null; };
// ui.js computeFrontPlacket 과 같은 상태 변화(유효 앞 외곽 → designPlacket.compute → working.frontPlacket)
function setPlacket(S, overlap, facing) {
  const P = S.P(), params = { overlapCm: overlap, facingWidthCm: facing, lengthMode: "full" }, r = S.DPL.compute(S.BC.effectiveOutline(P, "front"), params);
  if (!r.ok) return r;
  P.working.frontPlacket = { parameters: { overlapCm: overlap, facingWidthCm: facing, lengthMode: "full" }, outline: r.outline, construction: r.construction };
  return { ok: true };
}
function start(S) {
  const P = S.DW.startFromBlock(S.BW.complete()), body = S.BP.bodyParams(presetOf(S, "A"));
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} };
  P.working.parameters.body = body;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null;
  S.DLy.ensureLayout(P);
  return P;
}
function setCollarM(S) { const P = S.P(), plan = S.CP.composeDraft("bunka-shirt-collar-M", S.BC.latest(P), S.DC); if (plan.ok) { P.working.collarDraft = plan.draft; P.working.collarResult = null; } return plan; }

function completeChain(S, P) { const a = S.SC.complete(P).ok; const pl = setCollarM(S); const b = S.CC.complete(P).ok, c = S.DR.complete(P).ok; return a && pl.ok && b && c; }
const near = (a, b, e) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= (e || 1e-6);
const graph = S => J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() }));
// ── 독립 계측 ──
const cubP = (s, t) => { const u = 1 - t; return { x: u * u * u * s.from.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.to.x, y: u * u * u * s.from.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.to.y }; };
const segsOf = outline => { const o = []; outline.forEach(s => { if (s.kind === "line") o.push(Object.assign({}, s)); else if (s.kind === "cubic") o.push(Object.assign({}, s)); else if (s.kind === "path") { let cur = null; s.commands.forEach(c => { if (c.type === "M") cur = c.points[0]; else if (c.type === "C") { o.push({ kind: "cubic", from: cur, c1: c.points[0], c2: c.points[1], to: c.points[2], edge: s.edge }); cur = c.points[2]; } }); } }); return o; };
const dense = (segs, n) => { const o = []; segs.forEach(s => { const k = s.kind === "cubic" ? (n || 800) : 1; for (let i = 0; i <= k; i++) o.push(s.kind === "cubic" ? cubP(s, i / k) : { x: s.from.x + (s.to.x - s.from.x) * i / k, y: s.from.y + (s.to.y - s.from.y) * i / k }); }); return o; };
const lenOf = segs => segs.reduce((a, s) => { const p = dense([s], 20000); let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return a + L; }, 0);
const dSeg = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / l2)) : 0; return Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy); };
const dCurve = (p, segs) => { const q = dense(segs, 20000); let m = Infinity; for (let i = 1; i < q.length; i++) m = Math.min(m, dSeg(p, q[i - 1], q[i])); return m; };
const ring = outline => { const s = segsOf(outline); return s.every((g, i) => Math.hypot(g.to.x - s[(i + 1) % s.length].from.x, g.to.y - s[(i + 1) % s.length].from.y) < 1e-4) ? dense(s, 200).slice(0, -1) : null; };
const X = (a, b, c, d) => { const r = { x: b.x - a.x, y: b.y - a.y }, q = { x: d.x - c.x, y: d.y - c.y }, den = r.x * q.y - r.y * q.x; if (Math.abs(den) < 1e-14) return false; const t = ((c.x - a.x) * q.y - (c.y - a.y) * q.x) / den, u = ((c.x - a.x) * r.y - (c.y - a.y) * r.x) / den; return t > 1e-7 && t < 1 - 1e-7 && u > 1e-7 && u < 1 - 1e-7; };
const selfX = pts => { const n = pts.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (X(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return true; } return false; };
const crossX = (a, b) => { for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) if (X(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])) return true; return false; };
const areaOf = pts => Math.abs(pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p.x * q.y - q.x * p.y; }, 0)) / 2;
const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if (((a.y > p.y) !== (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) c = !c; } return c; };
const hemSegs = outline => segsOf(outline.filter(s => s.edge === "hem"));
// 옆선 위 y 의 점(작업 geometry 의 side-seam 직선/곡선에서)
function sideAt(P, pc, y) {
  for (const s of segsOf(P.working.geometry[pc].outline.filter(q => q.edge === "side-seam"))) {
    const pts = dense([s], 4000);
    for (let i = 1; i < pts.length; i++) if ((pts[i - 1].y - y) * (pts[i].y - y) <= 0) { const t = (y - pts[i - 1].y) / ((pts[i].y - pts[i - 1].y) || 1); return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, y }; }
  }
  return null;
}
// ui.js onApplyBodyLength 의 프린세스 경로와 같은 순서(계산 → 반영선 재합성 → 유효 외곽 분할 → 커밋 · 실패 = 불변)
function applyBody(S, P, body) {
  const next = JSON.parse(J(P.working.parameters)); next.body = JSON.parse(J(body));
  let g;
  try { g = S.DB.computeGeometry(P.referenceGeometry, next); } catch (e) { return { ok: false, reason: e.reason, detail: e.detail }; }
  let keep = null;
  if (g.princess && P.working.designOutline) {
    const comp = S.DLT.composeReflected(P, g);
    if (!comp.ok) return { ok: false, reason: "princess-outline-anchor", detail: comp.piece + " · " + comp.reason };
    if (comp.designOutline) { try { g = S.DB.princessOnOutlines(g, comp.designOutline, next.body.princess); keep = comp.designOutline; } catch (e) { return { ok: false, reason: e.reason, detail: e.detail }; } }
  }
  P.working.parameters = next; P.working.geometry = Object.assign({}, g, { sleeve: P.working.geometry.sleeve });
  if (keep) S.DLT.revalidate({ keepDesignOutline: keep }); else S.DLT.revalidate();
  return { ok: true };
}
function startC(S, extra) {
  const P = S.DW.startFromBlock(S.BW.complete()), body = Object.assign(S.BP.bodyParams("bunka-bodice-C"), extra || {});
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} }; P.working.parameters.body = body;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P); return P;
}
// 셔츠형 곡선 밑단: 중심-밑단 모서리 → (핸들) → 옆선 위(yS) · 실제 그리기 → 자동 선택 → «몸판 외곽으로 반영»
function shirtHem(S, P, pc, yS, pts) {
  const cx = pc === "front" ? P.working.geometry.front.outline.filter(s => s.edge === "center")[0].from.x : 0;
  const hemY = hemSegs(P.working.geometry[pc].outline)[0].from.y, side = sideAt(P, pc, yS);
  const dir = pc === "front" ? -1 : 1;
  const ps = pts || [{ x: cx, y: hemY }, { x: cx + dir * 12.5, y: hemY - 0.8 }, side];
  // 세 점 모두 핸들을 끈다(매끄러운 곡선) — 첫 점에 핸들이 없으면 모서리에서 곡률 반경 ≈0 이라 기존 시접 규칙이 거부한다(프린세스와 무관 · 몸판 Ⓒ 에서도 같다)
  S.draw(pc, ps, [{ x: dir * 3, y: 0 }, { x: dir * 5, y: -0.4 }, { x: dir * 2, y: -3 }]);
  const ok_ = S.DLT.doReflectToBodice();
  return { ok: ok_, line: P.working.patternLines[P.working.patternLines.length - 1] };
}
const FOUR = ["frontCenter", "frontSide", "backCenter", "backSide"];
// 맞댐 밑단 꺾임: 중심판·옆판을 H 에서 이음선 끝 방향이 겹치게 돌려 맞댄 뒤, 두 밑단 접선이 일직선(180°)에서 벗어난 각(°).
//   부호 + = 맞댄 밑단이 H 에서 아래로 처짐(골), − = 위로 솟음(산) — y 아래가 +.
const SEWN = [];
function sewnHemKink(C, Sd, H) {
  const at = (s, p) => Math.hypot(s.from.x - p.x, s.from.y - p.y) < 1e-6 ? "from" : Math.hypot(s.to.x - p.x, s.to.y - p.y) < 1e-6 ? "to" : null;
  const away = s => { const e = at(s, H), q = s.kind === "cubic" ? (e === "from" ? s.c1 : s.c2) : (e === "from" ? s.to : s.from); const v = { x: q.x - H.x, y: q.y - H.y }, L = Math.hypot(v.x, v.y); return { x: v.x / L, y: v.y / L }; };
  const pick = (o, edge) => segsOf(o.filter(s => s.edge === edge)).find(s => at(s, H));
  const hC = pick(C, "hem"), hS = pick(Sd, "hem"), sC = pick(C, "princess-seam"), sS = pick(Sd, "princess-seam");
  if (!hC || !hS || !sC || !sS) return null;
  const vC = away(sC), vS = away(sS), phi = Math.atan2(vC.y, vC.x) - Math.atan2(vS.y, vS.x);
  const rot = v => ({ x: v.x * Math.cos(phi) - v.y * Math.sin(phi), y: v.x * Math.sin(phi) + v.y * Math.cos(phi) });
  const uC = away(hC), uS = rot(away(hS));
  const between = Math.acos(Math.max(-1, Math.min(1, uC.x * uS.x + uC.y * uS.y))) * 180 / Math.PI;
  const flatBetween = (() => { const w = away(hS); return Math.acos(Math.max(-1, Math.min(1, uC.x * w.x + uC.y * w.y))) * 180 / Math.PI; })();
  const seamDeg = Math.abs(phi * 180 / Math.PI) > 180 ? 360 - Math.abs(phi * 180 / Math.PI) : Math.abs(phi * 180 / Math.PI);
  const bis = { x: uC.x + uS.x, y: uC.y + uS.y };   // 맞댄 두 밑단 방향의 이등분 — 아래(+y)면 H 가 솟은 산
  return { kinkDeg: (180 - between) * (bis.y > 0 ? -1 : 1), flatKinkDeg: 180 - flatBetween, seamEndDeg: seamDeg };
}
const META = { version: "vTEST", createdAt: "2026-12-08 00:00" };

// ══ §1·§2 Ⓔ·Ⓕ 곡선 밑단 → 분할 → 완료 → 재단 → AAMA → 저장/열기 ══
const STRAIGHT = {};
for (const sym of ["E", "F"]) {
  const tag = sym + ": ";
  // 직선 기준(같은 세션 방식) — 재단 조각 수·블록 수 비교용
  { const S = makeSession(), P = startC(S); ok(applyBody(S, P, S.BP.bodyParams("bunka-bodice-" + sym)).ok, tag + "직선 기준 적용"); const geom0 = J(P.working.geometry);
    const okc = S.BC.complete(P).ok && S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() }).ok && completeChain(S, P);
    const d = S.CUT.derive(P, true), A = S.W.cutDxf.build(P, META, { format: "aama", collarFaces: false });
    STRAIGHT[sym] = { okc, n: (d.pieces || []).length, blocks: A.ok ? (A.dxf.match(/\n0\r?\nBLOCK\r?\n/g) || []).length : -1, geom: geom0 }; }

  // Ⓕ 는 옆선 허리 −1.5 가 Ⓒ 와 다르다 → 같은 몸판 외곽(Ⓒ + 옆선 허리 −1.5 직접 입력)에서 그린다
  const S = makeSession(), P = startC(S, sym === "F" ? { waistSideOffsetCm: -1.5 } : null);
  const rb = shirtHem(S, P, "back", 50), rf = shirtHem(S, P, "front", 50);
  ok(rb.ok && rf.ok && P.working.designOutline && P.working.designOutline.front && P.working.designOutline.back, tag + "앞·뒤 곡선 밑단 «몸판 외곽으로 반영»");
  const dO0 = J(P.working.designOutline), refF = hemSegs(P.working.designOutline.front.outline), refB = hemSegs(P.working.designOutline.back.outline);
  ok(refF.some(s => s.kind === "cubic") && refB.some(s => s.kind === "cubic"), tag + "반영된 밑단 = 곡선 포함(" + refF.map(s => s.kind).join("+") + " · " + refB.map(s => s.kind).join("+") + ")");
  const r = applyBody(S, P, S.BP.bodyParams("bunka-bodice-" + sym));
  ok(r.ok, tag + "라인 적용 성공 (" + (r.reason || "") + " " + (r.detail || "") + ")");
  const g = P.working.geometry;
  ok(FOUR.every(k => g[k]) && g.princess && g.princess.front.hemCurve && g.princess.back.hemCurve, tag + "네 조각 + 곡선 밑단 메타");
  ok(J(P.working.designOutline) === dO0, tag + "반영선(designOutline) 그대로 유지");
  // §1 독립 검산
  const R = {}; FOUR.forEach(k => { R[k] = ring(g[k].outline); });
  ok(FOUR.every(k => R[k] && !selfX(R[k]) && areaOf(R[k]) > 1), tag + "1: 네 조각 닫힘 · 자기교차 없음");
  ok(!crossX(R.frontCenter, R.frontSide) && !crossX(R.backCenter, R.backSide) && !R.frontCenter.some(p => inPoly(p, R.frontSide) && dCurve(p, segsOf(g.frontSide.outline)) > 1e-4), tag + "1: 중심판·옆판 교차/겹침 없음");
  for (const [side, ref, C, Sd] of [["front", refF, g.frontCenter, g.frontSide], ["back", refB, g.backCenter, g.backSide]]) {
    const m = g.princess[side], H = m.hemCurve.at, ax = m.seamPoints.axisX;
    ok(near(H.x, ax, 1e-12) && dCurve(H, ref) < 1e-6, tag + "1: " + side + " 이음선 끝 = 축 위 · 원곡선 위 (" + (dCurve(H, ref) * 10).toExponential(1) + "mm)");
    const seamEnds = segsOf(C.outline.filter(s => s.edge === "princess-seam")).concat(segsOf(Sd.outline.filter(s => s.edge === "princess-seam")));
    ok(seamEnds.filter(s => Math.hypot(s.from.x - H.x, s.from.y - H.y) < 1e-9 || Math.hypot(s.to.x - H.x, s.to.y - H.y) < 1e-9).length === 2, tag + "1: " + side + " 중심판·옆판 이음선 둘 다 H 에서 끝남");
    const hc = hemSegs(C.outline), hs = hemSegs(Sd.outline), worst = Math.max(...dense(hc.concat(hs), 200).map(p => dCurve(p, ref)));
    ok(worst < 1e-6, tag + "1: " + side + " 두 조각 밑단 = 원곡선 그대로(최대 이탈 " + (worst * 10).toExponential(1) + "mm)");
    ok(Math.abs(lenOf(hc) + lenOf(hs) - lenOf(ref)) < 1e-6, tag + "1: " + side + " 밑단 호 길이 보존 " + lenOf(ref).toFixed(4) + "cm");
    const atH = (segs, end) => { const s = end ? segs.find(q => Math.hypot(q.to.x - H.x, q.to.y - H.y) < 1e-9) : segs.find(q => Math.hypot(q.from.x - H.x, q.from.y - H.y) < 1e-9); if (!s) return null; const a = end ? s.c2 : s.from, b = end ? s.to : s.c1; return Math.atan2(b.y - a.y, b.x - a.x) * (end ? 1 : 1); };
    // 평면 배치에서 H 양쪽 밑단 접선이 한 방향(원곡선 그대로 이어짐) — 조각마다 링 방향이 달라 각을 비교 전 부호 정리
    const tC = (() => { const s = hc.find(q => Math.hypot(q.to.x - H.x, q.to.y - H.y) < 1e-9 || Math.hypot(q.from.x - H.x, q.from.y - H.y) < 1e-9); return s; })();
    const tS = hs.find(q => Math.hypot(q.to.x - H.x, q.to.y - H.y) < 1e-9 || Math.hypot(q.from.x - H.x, q.from.y - H.y) < 1e-9);
    const dirAt = s => { const atTo = Math.hypot(s.to.x - H.x, s.to.y - H.y) < 1e-9, a = atTo ? s.c2 : s.c1, v = { x: a.x - H.x, y: a.y - H.y }, L = Math.hypot(v.x, v.y); return { x: v.x / L, y: v.y / L }; };
    const u = dirAt(tC), w = dirAt(tS), dot = u.x * w.x + u.y * w.y;
    ok(tC && tS && dot < -1 + 1e-9, tag + "1: " + side + " H 에서 두 밑단 접선이 정반대(꺾임 없이 한 곡선) dot=" + dot.toFixed(12));
    { const k = sewnHemKink(C.outline, Sd.outline, H); SEWN.push({ case: tag.trim() + " " + side + " 곡선", k }); ok(k && near(k.seamEndDeg, m.hemCurve.seamEndAngleDeg, 1e-6), tag + "1: " + side + " 맞댐 측정 = 이음선 끝 사잇각 일치"); }
    ok(near(m.hemCurve.flatTangentDeg, 0, 1e-6) && m.hemCurve.onCurveGapCm < 1e-9, tag + "1: " + side + " 메타 평면 접선 " + m.hemCurve.flatTangentDeg.toExponential(1) + "° · 맞댐 사잇각 " + m.hemCurve.seamEndAngleDeg.toFixed(3) + "°(직선 밑단과 같은 마름모 규칙)");
  }
  // §2 몸판 완료(체크포인트) → 체인 → 재단 → AAMA
  const c = S.BC.check(P), ps = c.princess || (c.checks && c.checks.princess);
  const comp = S.BC.complete(P);
  ok(comp.ok, tag + "2: 몸판 완료 (" + (comp.reason || (c.fails || []).join(",")) + ")");
  const ra = S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() });
  ok(ra.ok && completeChain(S, P), tag + "2: 소매·카라·Design 완료");
  const d = S.CUT.derive(P, true);
  ok(d.state === "ready" && FOUR.every(k => d.pieces.some(p => p.id === k && p.check.ok)) && d.pieces.length === STRAIGHT[sym].n, tag + "2: 재단 ready · 네 조각 · 조각 수 = 직선 기준 (" + d.pieces.length + ")");
  ok(["frontCenter", "backCenter"].every((k, i) => { const m = S.CUT.mateEdgeOf(d, k, "princess-seam"); return m && m.piece === ["frontSide", "backSide"][i]; }), tag + "2: 재단 상대 이음선 유지");
  const pFC = d.pieces.find(p => p.id === "frontCenter");
  const A = S.W.cutDxf.build(P, META, { format: "aama", collarFaces: false }), Pl = S.W.cutDxf.build(P, META, { collarFaces: false });
  const blocks = A.ok ? (A.dxf.match(/\n0\r?\nBLOCK\r?\n/g) || []).length : -1;
  ok(A.ok && Pl.ok && blocks === STRAIGHT[sym].blocks, tag + "2: AAMA·일반 DXF 내보내기 · 블록 수 = 직선 기준 (" + blocks + " · " + J(A.blockers || A.reason || "").slice(0, 300) + ")");
  // 저장 → 빈 세션 열기
  const TEXT = S.PF.buildFileText({ savedAt: "2026-12-08T00:00:00.000Z" }).text, D0 = J(d);
  const S2 = makeSession(), v = S2.PF.verifyText(TEXT);
  ok(v.ok, tag + "2: 열기 검증");
  if (v.ok) { S2.PF.commitCandidate(v.candidate); const P2 = S2.P(); ok(J(S2.CUT.derive(P2, true)) === D0 && J(P2.working.designOutline) === dO0 && S2.BC.check(P2).fails.indexOf("princess-hem-changed") < 0, tag + "2: 열기 후 재단 조각·반영선 바이트 동일"); }
}

// ══ §3 거부 = 원본 유지 ══
{
  // ① 축이 밑단과 여러 번(되감는 곡선): 앞 축 x≈38.51 를 세 번 지나는 밑단
  const S = makeSession(), P = startC(S);
  const side = sideAt(P, "front", 50);
  S.draw("front", [{ x: 47.5, y: 58 }, { x: 36, y: 57.4 }, { x: 41, y: 56.6 }, side], null);
  const okR = S.DLT.doReflectToBodice();
  const before = J(P.working), r = okR ? applyBody(S, P, S.BP.bodyParams("bunka-bodice-E")) : { ok: true };
  ok(okR && !r.ok && r.reason === "princess-failed" && /^hem-axis-multiple /.test(String(r.detail)), "3: 축이 밑단과 여러 번 = 거부 (" + r.reason + " · " + String(r.detail).slice(0, 120) + ")");
  ok(J(P.working) === before, "3: 거부 → 작업 상태(geometry·반영선·파라미터) 그대로");
  const pts = okR && !r.ok ? JSON.parse(String(r.detail).slice(String(r.detail).indexOf("{"))).points : [];
  ok(pts.length === 3 && pts.every(q => near(q.x, 38.5125, 1e-3)), "3: 보고 = 구체 교점 " + J(pts));
}
{
  // ② Ⓒ 에서 옆선 50 에 닿게 그린 곡선 → Ⓕ(옆선 허리 −1.5) 적용: 앵커가 새 옆선 위에 없음 → 사유 · 원본 유지
  const S = makeSession(), P = startC(S);
  const rb = shirtHem(S, P, "back", 50), rf = shirtHem(S, P, "front", 50);
  const before = J(P.working), r = (rb.ok && rf.ok) ? applyBody(S, P, S.BP.bodyParams("bunka-bodice-F")) : { ok: true };
  ok(!r.ok && r.reason === "princess-outline-anchor", "3: Ⓒ 앵커 → Ⓕ = 거부 (" + r.reason + " · " + r.detail + ")");
  ok(J(P.working) === before, "3: 거부 → 반영선·몸판 그대로");
  // 같은 반영선으로 Ⓔ 는 된다(Ⓒ 와 같은 외곽) — 그 다음 Ⓔ → Ⓕ 바꾸기도 같은 사유로 거부, Ⓔ 그대로
  const rE = applyBody(S, P, S.BP.bodyParams("bunka-bodice-E")), mid = J(P.working), rF = applyBody(S, P, S.BP.bodyParams("bunka-bodice-F"));
  ok(rE.ok && !rF.ok && rF.reason === "princess-outline-anchor" && J(P.working) === mid, "3: Ⓔ 적용 후 Ⓕ 로 바꾸기 = 거부 · Ⓔ 결과 유지");
}

// ══ §4 직선 기준 무회귀 · 배선 ══
{
  for (const sym of ["E", "F"]) {
    const S = makeSession(), P = startC(S); applyBody(S, P, S.BP.bodyParams("bunka-bodice-" + sym));
    const g = P.working.geometry, gg = S.DB.computeGeometry(P.referenceGeometry, P.working.parameters);
    const diffK = Object.keys(gg).filter(k => J(gg[k]) !== J(g[k]));
    ok(diffK.length === 0 && J(g) === STRAIGHT[sym].geom && !g.princess.front.hemCurve && !g.princess.back.hemCurve, sym + ": 4: 곡선 없음 = computeGeometry 그대로 · hemCurve 메타 없음 " + J(diffK));
    ok(STRAIGHT[sym].okc, sym + ": 4: 직선 기준 체인 완료");
  }
  // 저장 호환: 이전 버전이 저장한 «셔츠 목선 세부 수정(manual) + Ⓔ» = designOutline 이 있어도 geometry 를 자른 조각 → 체크포인트 그대로 통과(geometry-legacy)
  //   새 적용 경로는 반영된 외곽(셔츠 목선)을 자른다(design-outline) — 조각 목선 = 화면 목선
  const manualE = legacy => {
    const S = makeSession(), P = startC(S);
    P.working.parameters.neckline = { mode: "parametric", type: "shirt", parameters: { neckWidthCm: 1, frontDepthCm: 1, backDepthCm: 0 } };
    P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, P.working.parameters), { sleeve: P.working.geometry.sleeve });
    const cv = S.DLT.convertNecklineToBoundary(P.working.parameters.neckline);
    if (legacy) { const next = JSON.parse(J(P.working.parameters)); next.body = S.BP.bodyParams("bunka-bodice-E"); P.working.parameters = next; P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, next), { sleeve: P.working.geometry.sleeve }); S.DLT.recomposeDesignOutline(); }
    else applyBody(S, P, S.BP.bodyParams("bunka-bodice-E"));
    return { S, P, cv, c: S.BC.check(P) };
  };
  const L0 = manualE(true), N0 = manualE(false);
  ok(L0.cv.ok && L0.c.fails.length === 0 && L0.c.princess.reference === "geometry-legacy", "4: 이전 저장 상태(manual 목선 + Ⓔ, geometry 분할) = 통과 유지 · reference geometry-legacy (" + J(L0.c.fails) + ")");
  const neckOf = (o) => J(segsOf(o.filter(s => s.edge === "neckline")).map(s => [s.from, s.to].map(q => [+q.x.toFixed(6), +q.y.toFixed(6)])));
  ok(N0.c.fails.length === 0 && N0.c.princess.reference === "design-outline" && neckOf(N0.P.working.geometry.frontCenter.outline) === neckOf(N0.P.working.designOutline.front.outline), "4: 새 경로 = 반영 외곽(셔츠 목선) 분할 · 중심판 목선 = 화면 목선 (" + J(N0.c.fails) + ")");
  const ui = fs.readFileSync(path.join(ROOT, "js", "ui.js"), "utf8"), rd = fs.readFileSync(path.join(ROOT, "js", "render.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const iC = ui.indexOf("composeReflected(project, nextGeometry)"), iP = ui.indexOf("princessOnOutlines(nextGeometry"), iCommit = ui.indexOf("// ── 유일한 commit 지점 ──", iC), iKeep = ui.indexOf("revalidate({ keepDesignOutline: keepOutline })");
  ok(iC > 0 && iP > iC && iCommit > iP && iKeep > iCommit, "4: ui.js 순서 = 계산 → 반영선 재합성 → 유효 외곽 분할 → 커밋 → 반영선 유지");
  ok(/princess-outline-anchor/.test(ui) && /err\.ui\.body-reason-princess-failed/.test(ui), "4: ui.js 거부 사유 문구 연결");
  ok(/dp\.working\.designOutline && !_princessModeOf\(dp\.working\.geometry\)/.test(rd), "4: render = 프린세스 모드에선 통짜 합성 외곽을 겹쳐 그리지 않음");
  const keys = ["err.ui.body-reason-princess-outline-anchor", "err.ui.body-reason-princess-failed", "err.ui.princess-hem-axis-multiple", "err.ui.princess-axis-outside-hem", "err.ui.princess-hem-above-dart", "err.ui.princess-hem-not-contiguous", "err.ui.princess-hem-missing"];
  ["ko", "en", "ja"].forEach(lg => { const src = fs.readFileSync(path.join(ROOT, "js", "locales", lg + ".js"), "utf8"); ok(keys.every(k => src.indexOf(JSON.stringify(k) + ":") >= 0), "4: 문구 " + lg); });
  ok(["js/designPrincess.js", "js/designBodice.js", "js/designLineTool.js", "js/bodiceCheckpoint.js", "js/ui.js", "js/render.js", "js/locales/ko.js"].every(f => V.isToken(V.assetToken(html, f))), "4: 캐시 토큰");
}
// §5 밑단 × 절개축 교점 — 고정 샘플 없이 단조 조각으로(접점·가까운 복수 근·공유 끝점)
{
  const S = makeSession(), DPR = S.DPR, AX = 38.5125;
  const bez = (px, py) => {   // 거듭제곱 계수 [p0,p1,p2,p3] → 3차 베지어
    const c = p => [p[0], p[0] + p[1] / 3, p[0] + 2 * p[1] / 3 + p[2] / 3, p[0] + p[1] + p[2] + p[3]];
    const X = c(px), Y = c(py);
    return { kind: "cubic", edge: "hem", from: { x: X[0], y: Y[0] }, c1: { x: X[1], y: Y[1] }, c2: { x: X[2], y: Y[2] }, to: { x: X[3], y: Y[3] } };
  };
  const mul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return r; };
  const poly = (k, roots, extra) => { let p = [k]; roots.forEach(r => { p = mul(p, [-r, 1]); }); if (extra) p = mul(p, extra); p[0] += AX; while (p.length < 4) p.push(0); return p; };
  const Y = [58, 3, 0, 0];
  const L = (a, b) => ({ kind: "line", edge: "hem", from: a, to: b });
  const run = segs => { const R = segs.map(seg => ({ seg, source: "outline" })); return R; };
  const cut = segs => { try { return { ok: true, c: DPR._hemCut(run(segs), segs.map((_, i) => i), AX, "front") }; } catch (e) { return { ok: false, reason: e.reason, detail: e.detail }; } };
  const kinds = r => (r.detail && r.detail.points || []).map(p => p.kind).join(",");
  // Codex 재현: 접점 0.2513(샘플 간격 사이) + 교점 0.8 → 거부
  const a = cut([bez(poly(80, [0.2513, 0.2513, 0.8]), Y)]);
  ok(!a.ok && a.reason === "hem-axis-multiple" && kinds(a) === "tangent,cross", "5: 접점 t=0.2513 + 교점 0.8 → hem-axis-multiple (" + J(a.detail) + ")");
  const b = cut([bez(poly(80, [0.25, 0.25, 0.8]), Y)]);
  ok(!b.ok && b.reason === "hem-axis-multiple", "5: 접점 t=0.25(샘플 위) + 교점 → 거부");
  // 가까운 복수 근(1e-4 간격) — 샘플 하나 안에 둘
  const c = cut([bez(poly(80, [0.3, 0.3001, 0.8]), Y)]);
  ok(!c.ok && c.reason === "hem-axis-multiple" && c.detail.points.length === 3, "5: 간격 1e-4 의 세 교점 → 거부 (" + kinds(c) + ")");
  // 축을 스치기만(0.01cm 떨어짐) — 단일 교점 허용
  const d = cut([bez(mul(mul([80], [0.0625 + 1.25e-4 / 80 * 0 + 1e-4, -0.5, 1]), [-0.8, 1]).map((v, i) => i === 0 ? v + AX : v), Y)]);
  ok(d.ok && near(d.c.t, 0.8, 1e-12) && near(d.c.H.x, AX, 1e-12), "5: 스치기만 하는 근접 곡선 → 단일 교점 t=0.8 승인");
  // 정상 단일근 · 변곡 교차(x′=0 인 점에서 교차)
  const e = cut([bez(poly(10, [0.37]), Y)]);
  ok(e.ok && near(e.c.t, 0.37, 1e-14) && !e.c.isLine, "5: 단일근 t=0.37");
  const f = cut([bez(poly(10, [0.5, 0.5, 0.5]), Y)]);
  ok(f.ok && near(f.c.t, 0.5, 1e-12) && near(f.c.H.y, 59.5, 1e-9), "5: 변곡 교차(x′=0 인 점) → 승인 t=0.5");
  // 공유 끝점 — 같은 편으로 돌아가는 접점은 거부, 실제 교차는 분할
  const J0 = { x: AX, y: 58.5 };
  const g = cut([L({ x: AX - 10, y: 58 }, J0), L(J0, { x: AX - 3, y: 58.7 }), bez([AX - 3, 13, 0, 0], [58.7, 0.3, 0, 0])]);
  ok(!g.ok && g.reason === "hem-axis-multiple" && kinds(g) === "tangent,cross", "5: 공유 끝점 접점(직선↔직선 되돌아감) → 거부 (" + kinds(g) + ")");
  const cu = bez([AX, 10, 0, 0], [58.5, 0.5, 0, 0]);
  const h = cut([L({ x: AX - 10, y: 58 }, J0), cu]);
  ok(h.ok && h.c.joint && h.c.k === 1 && h.c.t === 0 && !h.c.isLine && h.c.H.x === AX && h.c.H.y === 58.5, "5: 직선→곡선 공유 끝점 교차 → 곡선 t=0 에서 분할");
  const hs = DPR._splitHemSeg(h.c);
  ok(hs[0] === null && hs[1] && hs[1].from.x === AX && hs[1].to.x === cu.to.x, "5: 그 분할 = [없음, 곡선 전체]");
  const i2 = cut([bez([AX - 10, 10, 0, 0], [58, 0.5, 0, 0]), L(J0, { x: AX + 10, y: 59 })]);
  ok(i2.ok && i2.c.joint && i2.c.k === 0 && i2.c.t === 1 && !i2.c.isLine, "5: 곡선→직선 공유 끝점 교차 → 곡선 t=1");
  const l2 = cut([L({ x: AX - 10, y: 58 }, J0), L(J0, { x: AX + 10, y: 59 })]);
  const ls = l2.ok ? DPR._splitHemSeg(l2.c) : [];
  ok(l2.ok && l2.c.joint && l2.c.isLine && ls[0] && ls[1] === null && ls[0].to.x === AX, "5: 직선→직선 공유 끝점 교차 → 분할(앞 직선 전체 · 퇴화 조각 없음)");
  // 실제 프린세스 분할: 직선 밑단 Ⓔ 를 축 위 공유 끝점(직선→곡선)으로 바꿔도 네 조각·밑단 보존
  const P = startC(S); const r = applyBody(S, P, S.BP.bodyParams("bunka-bodice-E")); const g0 = P.working.geometry;
  const axF = g0.princess.front.seamPoints.axisX;
  const fr = JSON.parse(J(g0.front)), hi = fr.outline.findIndex(sg => sg.edge === "hem"), hm = fr.outline[hi];
  const Jp = { x: axF, y: hm.from.y + 0.4 }, cubicTail = { kind: "cubic", edge: "hem", from: Jp, c1: { x: axF + (hm.to.x - axF) / 3, y: Jp.y }, c2: { x: axF + 2 * (hm.to.x - axF) / 3, y: hm.to.y }, to: hm.to };
  const pre = Object.assign({}, hm, { kind: "line", to: Jp }); delete pre.c1; delete pre.c2;
  fr.outline.splice(hi, 1, pre, cubicTail);
  let sp = null, er = null; try { sp = DPR.split({ front: fr, back: g0.back }, { variant: g0.princess.variant || "E" }); } catch (e2) { er = e2.reason + " " + J(e2.detail); }
  // geometry 경로 조각은 목선 요소 방향이 링과 반대일 수 있다(직선 Ⓔ 도 같음) — 방향 무관하게 이어 붙여 닫힘을 본다
  const chainAny = outline => { const rest = segsOf(outline).slice(), out = [rest.shift()], d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    while (rest.length) { const end = out[out.length - 1].to; let i = rest.findIndex(q => d(q.from, end) < 1e-6), rev = false; if (i < 0) { i = rest.findIndex(q => d(q.to, end) < 1e-6); rev = true; } if (i < 0) return null;
      const q = rest.splice(i, 1)[0]; out.push(rev ? (q.kind === "cubic" ? { kind: "cubic", from: q.to, c1: q.c2, c2: q.c1, to: q.from } : { kind: q.kind, from: q.to, to: q.from }) : q); }
    return d(out[out.length - 1].to, out[0].from) < 1e-6 ? dense(out, 200).slice(0, -1) : null; };
  const okSplit = sp && ["frontCenter", "frontSide"].every(k => { const R = chainAny(sp[k].outline); return R && !selfX(R); }) && ["frontCenter", "frontSide"].every(k => !!chainAny(g0[k].outline));
  ok(r.ok && okSplit && sp.meta.front.hemCurve && near(sp.meta.front.hemCurve.at.y, Jp.y, 1e-12) && sp.meta.front.hemCurve.flatTangentDeg >= 0, "5: Ⓔ 앞판 축 위 직선→곡선 조인트 → 네 조각 분할 성공 (" + (er || "H.y=" + (sp && sp.meta.front.hemCurve.at.y)) + " · 평면 꺾임 " + (sp ? sp.meta.front.hemCurve.flatTangentDeg.toFixed(3) : "-") + "°)");
}
// §6 직선 밑단 맞댐 꺾임(비교 기준 — 값만 기록, 제도/다트 규칙은 바꾸지 않는다)
{
  const S = makeSession();
  for (const sym of ["E", "F"]) {
    const P = startC(S); applyBody(S, P, S.BP.bodyParams("bunka-bodice-" + sym)); const g = P.working.geometry;
    for (const [side, C, Sd] of [["front", g.frontCenter, g.frontSide], ["back", g.backCenter, g.backSide]]) {
      const m = g.princess[side], H = m.seamPoints && m.seamPoints.hem || null;
      const Hs = H || (() => { const ax = m.seamPoints.axisX, h = segsOf(C.outline.filter(s => s.edge === "hem")); for (const s of h) for (const q of [s.from, s.to]) if (Math.abs(q.x - ax) < 1e-9) return q; return null; })();
      const k = Hs && sewnHemKink(C.outline, Sd.outline, Hs); SEWN.push({ case: sym + " " + side + " 직선", k });
      ok(!!k, "6: " + sym + " " + side + " 직선 밑단 맞댐 측정");
    }
  }
  if (process.env.SEWN_REPORT) SEWN.forEach(r => console.log("SEWN " + r.case + " " + (r.k ? "꺾임 " + r.k.kinkDeg.toFixed(4) + "° · 평면 " + r.k.flatKinkDeg.toExponential(1) + "° · 이음선 끝 사잇각 " + r.k.seamEndDeg.toFixed(4) + "°" : "측정 실패")));
}
console.log("princessCurvedHemCheck: " + PASS + " passed, " + FAIL + " failed");
fails.slice(0, 30).forEach(f => console.log("  ✗ " + f));
process.exit(FAIL ? 1 : 0);
