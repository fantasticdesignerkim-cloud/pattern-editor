// ══════════════════════════════════════════════
// cutPrincessMateCheck.js — 재단: 프린세스 E·F 상대 이음선 이동·수동 너치 짝·식서/수량 요약(2026-12-08)
//   §1 상대 이음선 = 앞 중심판↔앞 옆판 · 뒤 중심판↔뒤 옆판(양방향 · 펼친 뒤 중심판 ~m 도 같은 상대) · 다른 변/일반 몸판 = 없음
//   §2 수동 너치 짝(양방향) · 자동 너치·길이 차이 배분 없음 · 좁은 시접(≤3mm) 차단 유지
//   §3 식서·수량: 네 조각 미정 → 기존 setQty/setGrain 저장 → 지정값 · 저장 키 그대로
//   §4 화면 배선(소스) · 문구 ko/en/ja · 캐시 토큰
//   node test/harness/cutPrincessMateCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();   // 앱 파일의 전역 t() — sandbox 에 t 가 없으면 ko t 를 넣는다(2b 뒷부분 ①)
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("cutPrepIntegrationCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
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
  const ELS = {};
  const el = id => { if (!ELS[id]) ELS[id] = { id, textContent: "", value: "", disabled: false, hidden: false, title: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; } }; return ELS[id]; };
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {},
    c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {} },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: el, addEventListener() {} } };
  sb.globalThis = sb; vm.createContext(sb);
  sb.window.isDesignStageActive = () => true; sb.window.addEventListener = () => {}; sb.window.refreshDesignResultUI = () => {};
  sb.captureBlockSnapshot = () => SNAPSHOT();
  FILES.forEach(f => vm.runInContext(SRC[f], sb, { filename: f }));
  const W = sb.window; W.designLineQuickBar = { sync() {} };
  const S = { W, BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, SC: W.sleeveCheckpoint, SP: W.sleevePresets, DPL: W.designPlacket,
    DC: W.designCollar, CP: W.collarPresets, CC: W.collarCheckpoint, DR: W.designResult, DLT: W.designLineTool, DLy: W.designLayout, PF: W.projectFile, SM: W.seamMatch, CUT: W.cutPrep, SA: W.designSleeveA, DCF: W.designCuff };
  S.P = () => S.DW.current();
  W.projectSessionUI = { snapshot: () => ({ stage: "design", subtab: "collar" }), unfinished: () => [], afterRestore() {} };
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

// ── 독립 계측(cutPrep 코드 미사용) ── 원래 primitive(line·cubic·path) → 200 샘플 점열 bbox
function ptsInd(outline) {
  const out = [], cub = (a, b, c, d) => { for (let k = 0; k <= 200; k++) { const t = k / 200, u = 1 - t; out.push({ x: u * u * u * a.x + 3 * u * u * t * b.x + 3 * u * t * t * c.x + t * t * t * d.x, y: u * u * u * a.y + 3 * u * u * t * b.y + 3 * u * t * t * c.y + t * t * t * d.y }); } };
  outline.forEach(s => {
    if (s.kind === "line") { out.push(s.from, s.to); return; }
    if (s.kind === "cubic") { cub(s.from, s.c1, s.c2, s.to); return; }
    let cur = null; (s.commands || []).forEach(c => { if (c.type === "M") cur = c.points[0]; else if (c.type === "L") { out.push(cur, c.points[0]); cur = c.points[0]; } else if (c.type === "C") { cub(cur, c.points[0], c.points[1], c.points[2]); cur = c.points[2]; } });
  });
  return out;
}
function bboxInd(outlines) { const p = [].concat(...outlines.map(ptsInd)); const xs = p.map(q => q.x), ys = p.map(q => q.y); return { w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; }
const near = (a, b, e) => typeof a === "number" && typeof b === "number" && Math.abs(a - b) <= (e || 1e-6);
const graph = S => J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() }));
const hashes = P => [P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(r => r && r.hash).join(",");
const ids = d => (d.pieces || []).map(p => p.id).join(",");
function deepFrozen(o) { if (!o || typeof o !== "object") return true; if (!Object.isFrozen(o)) return false; return Object.keys(o).every(k => deepFrozen(o[k])); }
function allObjs(o, acc) { acc = acc || new Set(); if (o && typeof o === "object" && !acc.has(o)) { acc.add(o); Object.keys(o).forEach(k => allObjs(o[k], acc)); } return acc; }
const defs = (S, sym) => { const rec = S.SP.get("bunka-sleeve-" + sym), o = {}; rec.inputs.forEach(i => { if (typeof i.defaultValue === "number") o[i.key] = i.defaultValue; else if (i.key === "sleeveLengthCm") o[i.key] = 52; }); return o; };
function completeChain(S, P) { const a = S.SC.complete(P).ok; const pl = setCollarM(S); const b = S.CC.complete(P).ok, c = S.DR.complete(P).ok; return a && pl.ok && b && c; }
const V = require("./versionHelper");
function startPreset(S, id) {
  const P = S.DW.startFromBlock(S.BW.complete()), body = S.BP.bodyParams(id);
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} }; P.working.parameters.body = body;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P); return P;
}
function ready(id) {
  const S = makeSession(), P = startPreset(S, id);
  const okc = S.BC.complete(P).ok && S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() }).ok && completeChain(S, P);
  return { S, P, okc };
}
const PAIRS = [["frontCenter", "frontSide"], ["frontSide", "frontCenter"], ["backCenter", "backSide"], ["backSide", "backCenter"]];
const FOUR = ["frontCenter", "frontSide", "backCenter", "backSide"];

for (const id of ["bunka-bodice-E", "bunka-bodice-F"]) {
  const { S, P, okc } = ready(id), C = S.CUT, tag = id.slice(-1) + ": ";
  ok(okc, tag + "몸판·소매·카라·Design 완료");
  const d = C.derive(P, true); ok(d.state === "ready" && FOUR.every(k => d.pieces.some(p => p.id === k && p.check.ok)), tag + "재단 ready · 프린세스 네 조각");
  // §1
  PAIRS.forEach(([a, b]) => { const m = C.mateEdgeOf(d, a, "princess-seam"); ok(m && m.piece === b && m.id === "princess-seam" && m.name === "프린세스 이음선", tag + "1: " + a + " → " + b + " 상대 이음선"); });
  ok(C.mateEdgeOf(d, "backCenter~m", "princess-seam").piece === "backSide", tag + "1: 펼친 뒤 중심판(반대 반쪽)도 상대 = 뒤 옆판");
  ok(FOUR.every(k => d.pieces.find(p => p.id === k).edges.filter(e => e.id !== "princess-seam").every(e => C.mateEdgeOf(d, k, e.id) === null)), tag + "1: 이음선 밖의 변 = 상대 없음");
  ok(C.mateEdgeOf(d, "sleeve-sleeve", "princess-seam") === null && C.mateEdgeOf({ state: "changed" }, "frontCenter", "princess-seam") === null, tag + "1: 다른 조각·준비 안 된 파생 = 상대 없음");
  // §2
  const autoBefore = J(C.seam(C.derive(P, true), P).pieces.frontCenter.notches.filter(n => !n.user).concat(C.seam(C.derive(P, true), P).pieces.backSide.notches.filter(n => !n.user)));
  const nf = C.addNotch("frontCenter", "princess-seam", 8, P), ns = C.addNotch("frontSide", "princess-seam", 8.4, P), nb = C.addNotch("backCenter", "princess-seam", 12, P), nbs = C.addNotch("backSide", "princess-seam", 12.25, P);
  ok(nf.ok && ns.ok && nb.ok && nbs.ok, tag + "2: 네 이음선에 사용자 너치 추가");
  ok(C.pairNotches(ns.id, nf.id, P).ok && P.working.cutNotches.notches[nf.id].pair === ns.id && P.working.cutNotches.notches[ns.id].pair === nf.id, tag + "2: 앞 옆판 쪽에서 짝 지정 → 양쪽 기록");
  ok(C.pairNotches(nf.id, null, P).ok && !P.working.cutNotches.notches[ns.id].pair && C.pairNotches(nf.id, ns.id, P).ok, tag + "2: 앞 중심판 쪽에서 해제·재지정");
  ok(C.pairNotches(nb.id, nbs.id, P).ok && P.working.cutNotches.notches[nbs.id].pair === nb.id, tag + "2: 뒤 중심판 → 뒤 옆판 짝");
  ok(C.pairNotches(nbs.id, nb.id, P).ok && P.working.cutNotches.notches[nb.id].pair === nbs.id, tag + "2: 뒤 옆판 → 뒤 중심판 짝(반대 방향)");
  const sp = C.readNotchSpec(P), d2 = C.derive(P, true), sv2 = C.seam(d2, P);
  ok(Object.keys(sp.notches).length === 4 && sp.notches[nb.id].atCm === 12 && sp.notches[nbs.id].atCm === 12.25, tag + "2: 자동 너치·길이 차이 배분 없음(입력한 4개 · 위치 그대로)");
  ok(J(sv2.pieces.frontCenter.notches.filter(n => !n.user).concat(sv2.pieces.backSide.notches.filter(n => !n.user))) === autoBefore, tag + "2: 기본 너치는 짝 지정 전후 같음");
  ok(sv2.pieces.backCenter.notches.some(n => n.user && n.pairId === nbs.id && n.pair && /뒤 옆판/.test(n.pair.b)), tag + "2: 뒤 중심판 너치 설명 = 짝 뒤 옆판");
  // 좁은 시접 차단 유지
  ok(C.setEdge("backSide", "princess-seam", { kind: "seam", widthCm: 0.3 }, P).ok, tag + "2: 뒤 옆판 이음선 시접 0.3cm");
  const nr = C.addNotch("backSide", "princess-seam", 5, P); ok(!nr.ok && nr.code === "seam-narrow", tag + "2: 시접 3mm 이하 = 너치 추가 차단 유지");
  // §3
  const d3 = C.derive(P, true), sv3 = C.seam(d3, P), disp3 = C.displayOf(d3, sv3), q0 = C.qtyOf(d3, disp3, P), g0 = C.grainOf(d3, disp3, P);
  ok(FOUR.every(k => q0.pieces[k] && q0.pieces[k].qty == null && g0.pieces[k] && g0.pieces[k].angleDeg == null), tag + "3: 네 조각 식서·수량 = 미정(고정 기본값 없음)");
  ok(FOUR.every((k, i) => C.setQty(k, i + 1, P).ok && C.setGrain(k, { angleDeg: 90 - i * 45 > 0 ? 90 - i * 45 : 0 }, P).ok), tag + "3: 기존 setQty·setGrain 으로 입력");
  const d4 = C.derive(P, true), disp4 = C.displayOf(d4, C.seam(d4, P)), q1 = C.qtyOf(d4, disp4, P), g1 = C.grainOf(d4, disp4, P);
  ok(FOUR.every((k, i) => q1.pieces[k].qty === i + 1 && q1.pieces[k].explicit) && g1.pieces.frontCenter.angleDeg === 90 && g1.pieces.frontSide.angleDeg === 45 && g1.pieces.backCenter.angleDeg === 0, tag + "3: 미정 → 지정값 반영");
  ok(J(Object.keys(P.working).filter(k => /^cut/.test(k)).sort()) === J(["cutDart", "cutGrain", "cutNotches", "cutQty", "cutSpec"]), tag + "3: 저장 키 = 기존 cutDart·cutGrain·cutNotches·cutQty·cutSpec 만 (" + Object.keys(P.working).filter(k => /^cut/.test(k)).join() + ")");
}
// 일반 몸판(Ⓐ) = 상대 이음선 없음
{
  const { S, P, okc } = ready(presetOf(makeSession(), "A")), d = S.CUT.derive(P, true);
  ok(okc && d.state === "ready" && d.pieces.every(p => (p.edges || []).every(e => S.CUT.mateEdgeOf(d, p.id, e.id) === null)), "A: 일반 몸판 = 상대 이음선 없음(이동 단추·후보 묶음 안 나옴)");
}
// §5 프린세스 Ⓔ·Ⓕ 가슴선·허리선(2026-12-15) — 원형 기준 형상 높이 · 조각별 최종 외곽 안쪽만 · 뒤중심 골 펼침 연속 · 화면/DXF 같은 좌표 · 일반 몸판 무변경
// 독립 기대값: 기준 형상 outline 의 side-seam 위끝(BL)·waist 변(WL) — cutPrep 코드 미사용
const refYs = P => { const o = k => P.referenceGeometry[k].outline, side = k => Math.min(...o(k).filter(g => g.edge === "side-seam").flatMap(g => [g.from.y, g.to.y])), wl = k => o(k).filter(g => g.edge === "waist")[0].from.y;
  return { bust: { front: side("front"), back: side("back") }, waist: { front: wl("front"), back: wl("back") } }; };
const pinPoly = (q, pts) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
const dSegP = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy, t = L2 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L2)) : 0; return Math.hypot(p.x - a.x - vx * t, p.y - a.y - vy * t); };
const dPoly = (p, pts) => { let m = Infinity; for (let k = 0; k < pts.length; k++) m = Math.min(m, dSegP(p, pts[k], pts[(k + 1) % pts.length])); return m; };
function parseEnts(text) { const raw = text.split("\r\n"), ents = []; let cur = null;
  for (let i = 0; i + 1 < raw.length; i += 2) { const c = parseInt(raw[i].trim(), 10), v = raw[i + 1];
    if (c === 0) { if (cur) ents.push(cur); cur = { type: v }; continue; } if (!cur) continue;
    if (c === 8) cur.layer = v; else if (c === 10) cur.x = +v; else if (c === 20) cur.y = +v; else if (c === 11) cur.x2 = +v; else if (c === 21) cur.y2 = +v; else if (c === 1) cur.text = v; }
  if (cur) ents.push(cur); return ents; }
function guideChecks(tag, S, P) {
  const C = S.CUT, d = C.derive(P, true), D = C.displayOf(d, C.seam(d, P)), R = refYs(P), side = k => /^front/.test(k) ? "front" : "back";
  ok(d.state === "ready" && FOUR.every(k => D[k]), tag + "5: 재단 ready · 네 조각 표시");
  FOUR.forEach(k => {
    const r = D[k], gs = r.guides || [], pts = ptsInd(r.outline);
    ["bust", "waist"].forEach(kind => {
      const g = gs.filter(x => x.kind === kind), want = R[kind][side(k)];
      ok(g.length === 1 && g[0].line === true && near(g[0].a.y, want, 1e-9) && near(g[0].b.y, want, 1e-9), tag + "5: " + k + " " + kind + " 1개 · y = 원형 기준 " + want + " (" + J(g.map(x => [x.a, x.b])) + ")");
      if (g.length !== 1) return;
      const a = g[0].a, b = g[0].b, mid = { x: (a.x + b.x) / 2, y: want };
      ok(dPoly(a, pts) < 0.02 && dPoly(b, pts) < 0.02 && b.x - a.x > 1, tag + "5: " + k + " " + kind + " 양 끝 = 최종 완성 외곽 위 (" + dPoly(a, pts).toFixed(4) + "," + dPoly(b, pts).toFixed(4) + ")");
      ok([0.1, 0.3, 0.5, 0.7, 0.9].every(t => pinPoly({ x: a.x + (b.x - a.x) * t, y: want }, pts)) && pinPoly({ x: g[0].tx, y: g[0].ty }, pts), tag + "5: " + k + " " + kind + " 선·글자 = 조각 안쪽");
      ok(g[0].text === (kind === "bust" ? "BUST LINE" : "WAIST LINE"), tag + "5: " + k + " " + kind + " 라벨");
    });
  });
  // 같은 쪽 중심판·옆판 = 같은 y · 서로 다른 조각을 잇는 선 없음(허리 = 다트량만큼 벌어짐)
  [["frontCenter", "frontSide"], ["backCenter", "backSide"]].forEach(([c, s]) => ["bust", "waist"].forEach(kind => {
    const gc = D[c].guides.filter(x => x.kind === kind)[0], gsd = D[s].guides.filter(x => x.kind === kind)[0];
    ok(gc && gsd && gc.a.y === gsd.a.y, tag + "5: " + c + "·" + s + " " + kind + " 같은 높이");
  }));
  const fw = ["frontCenter", "frontSide"].map(k => D[k].guides.filter(x => x.kind === "waist")[0]);
  ok(fw[1].b.x < fw[0].a.x - 0.5, tag + "5: 앞 허리선 = 옆판 끝 < 중심판 시작(다트 사이 건너지 않음) (" + fw[1].b.x.toFixed(2) + " < " + fw[0].a.x.toFixed(2) + ")");
  // 뒤중심 골 펼침 = 한 선이 뒤중심을 가로질러 양쪽으로 이어진다
  const bc = D.backCenter;
  ok(bc.unfolded && ["bust", "waist"].every(kind => { const g = bc.guides.filter(x => x.kind === kind); return g.length === 1 && g[0].a.x < -1 && g[0].b.x > 1 && near(g[0].a.x, -g[0].b.x, 0.02); }), tag + "5: 뒤 중심판 골 펼침 = 가슴·허리선 양쪽 대칭 연속");
  ok(!FOUR.some(k => D[k].guides.some(x => x.kind === "cf" || x.kind === "cb")), tag + "5: 중심선 표시 = 종전대로 없음(가슴·허리선만 추가)");
  // DXF: 일반 INTERNAL · AAMA 8 — 같은 모델 좌표(길이 · 글자-선 간격 · Y 뒤집기)
  const want = FOUR.flatMap(k => D[k].guides.filter(x => x.kind === "bust" || x.kind === "waist"));
  const sm = C.seam(d, P); if (!FOUR.every(k => sm.pieces[k] && sm.pieces[k].ok)) { console.log("  (참고) " + tag + "시접선 미완 조각 " + FOUR.filter(k => !(sm.pieces[k] && sm.pieces[k].ok)).join(",") + " — DXF 는 생성되지 않으므로 DXF 좌표 검사 생략(표시선과 무관한 기존 시접 한계)"); return D; }
  [["generic", "INTERNAL", "TEXT"], ["aama", "8", "15"]].forEach(([fmt, ly, tly]) => {
    const b = S.W.cutDxf.build(P, { version: "vTEST", createdAt: "2026-12-15 00:00" }, { collarFaces: false, format: fmt === "aama" ? "aama" : undefined });
    if (!b || !b.ok) { ok(false, tag + "5: DXF " + fmt + " 생성 (" + (b && b.reason) + ")"); return; }
    const E = parseEnts(b.dxf), L = E.filter(e => e.type === "LINE" && e.layer === ly && Math.abs(e.y - e.y2) < 1e-6), T = E.filter(e => e.type === "TEXT" && e.layer === tly);
    const tb = T.filter(e => e.text === "BUST LINE"), tw = T.filter(e => e.text === "WAIST LINE");
    ok(tb.length >= 4 && tw.length >= 4, tag + "5: DXF " + fmt + " 글자 BUST " + tb.length + " · WAIST " + tw.length);
    const hit = want.every(g => L.some(e => near(Math.abs(e.x2 - e.x), (g.b.x - g.a.x) * 10, 2e-3) &&
      (g.text === "BUST LINE" ? tb : tw).some(t => near(t.y - e.y, -(g.ty - g.a.y) * 10, 2e-3) && near(t.x - Math.min(e.x, e.x2), (g.tx - g.a.x) * 10, 2e-3))));
    ok(hit, tag + "5: DXF " + fmt + " LINE(" + ly + ")·TEXT = 모델 좌표(길이·글자 위치)");
  });
  return D;
}
{
  const E0 = ready("bunka-bodice-E"); ok(E0.okc, "E: 5: 체인 완료(geometry 분할 경로)");
  guideChecks("E(geometry): ", E0.S, E0.P);
  // 저장 → 복원(encodeGraph) 후에도 같은 표시선
  const D0 = E0.S.CUT.displayOf(E0.S.CUT.derive(E0.P, true), E0.S.CUT.seam(E0.S.CUT.derive(E0.P, true), E0.P));
  const S2 = makeSession(), v2 = S2.PF.verifyText(E0.S.PF.buildFileText({ savedAt: "2026-12-15T00:00:00.000Z" }).text);
  ok(v2.ok, "E: 5: 저장 파일 열기 검증 (" + (v2.reason || "") + ")");
  if (v2.ok) { S2.PF.commitCandidate(v2.candidate);
    const P2 = S2.P(), d2 = S2.CUT.derive(P2, true), D2 = d2.state === "ready" ? S2.CUT.displayOf(d2, S2.CUT.seam(d2, P2)) : null;
    ok(D2 && FOUR.every(k => J(D2[k].guides) === J(D0[k].guides)), "E: 5: 저장·복원 = 가슴·허리선 동일"); }
  // 반영 외곽(designOutline) 분할 경로 = 새 Ⓔ 적용 방식(manual 목선 + Ⓔ)
  const S = makeSession(), P = S.DW.startFromBlock(S.BW.complete());
  P.working.parameters.neckline = { mode: "parametric", type: "shirt", parameters: { neckWidthCm: 1, frontDepthCm: 1, backDepthCm: 0 } };
  P.working.parameters.body = S.BP.bodyParams(presetOf(S, "A"));
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, P.working.parameters), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P);
  const cv = S.DLT.convertNecklineToBoundary(P.working.parameters.neckline);
  const next = JSON.parse(J(P.working.parameters)); next.body = S.BP.bodyParams("bunka-bodice-E");
  let g = S.DB.computeGeometry(P.referenceGeometry, next), keep = null;
  const comp = P.working.designOutline ? S.DLT.composeReflected(P, g) : { ok: true };
  if (comp.ok && comp.designOutline) { g = S.DB.princessOnOutlines(g, comp.designOutline, "E"); keep = comp.designOutline; }
  P.working.parameters = next; P.working.geometry = Object.assign({}, g, { sleeve: P.working.geometry.sleeve });
  if (keep) S.DLT.revalidate({ keepDesignOutline: keep }); else S.DLT.revalidate();
  const okN = cv.ok && comp.ok && !!keep && S.BC.check(P).princess.reference === "design-outline" && S.BC.complete(P).ok && S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() }).ok && completeChain(S, P);
  ok(okN, "E: 5: 체인 완료(반영 외곽 분할 경로 · design-outline)");
  if (okN) guideChecks("E(design-outline): ", S, P);
}
{
  const F = ready("bunka-bodice-F"), d = F.S.CUT.derive(F.P, true);
  ok(F.okc && d.princessGuideY && d.princessGuideY.variant === "F", "F: 5: 체인 완료 · Ⓕ 표시선 높이 실림");
  const DF = guideChecks("F: ", F.S, F.P);
  // Ⓕ 는 Ⓔ 와 같은 높이(같은 원형 기준) · 허리 폭만 다르다(다트 a +1 · e +1.5 · 옆 −1.5)
  const E1 = ready("bunka-bodice-E"), dE = E1.S.CUT.derive(E1.P, true), DE = E1.S.CUT.displayOf(dE, E1.S.CUT.seam(dE, E1.P));
  ok(FOUR.every(k => ["bust", "waist"].every(kind => DF[k].guides.filter(x => x.kind === kind)[0].a.y === DE[k].guides.filter(x => x.kind === kind)[0].a.y)), "F: 5: Ⓕ 가슴·허리선 높이 = Ⓔ 와 같음");
  const wF = DF.frontCenter.guides.filter(x => x.kind === "waist")[0], wE = DE.frontCenter.guides.filter(x => x.kind === "waist")[0];
  ok(wF.a.x > wE.a.x + 0.4, "F: 5: Ⓕ 앞 중심판 허리선 = 다트 a 가 넓어진 만큼 짧다 (" + wF.a.x.toFixed(2) + " > " + wE.a.x.toFixed(2) + ")");
  const A = ready(presetOf(makeSession(), "A")), dA = A.S.CUT.derive(A.P, true), DA = A.S.CUT.displayOf(dA, A.S.CUT.seam(dA, A.P));
  ok(A.okc && dA.princessGuideY === undefined && J(DA.front.guides.map(x => x.kind)) === J(["cf", "bust", "waist"]) && J(DA.back.guides.map(x => x.kind)) === J(["cb", "bust", "waist"]) &&
    near(DA.front.guides[1].a.x, 23.05, 0.01) && near(DA.back.guides[2].a.x, -23.05, 0.01), "A: 5: 일반 몸판 표시선 = 종전 그대로");
}
// §6 셔츠·라운드 뒤 목선 옆목점 접선 연속(2026-12-15) — 앞·뒤 실제 어깨 봉제선을 맞대면 앞뒤 목선 접선이 한 직선(꺾임 0°)
//   Ⓐ = 뒤 어깨 다트를 접어 정리한(center-chord) 재단 어깨선 · Ⓔ = 분할 후 앞·뒤 중심판 어깨선. 목점·앞목선·어깨·다트 불변 · 1cm 시접 폐합 · DXF
//   수동 목선 Ⓔ: 자동 생성·미편집 목선만 Ⓔ 기준으로 바뀐다(편집·구형 목선은 그대로)
{
  const NK = { neckWidthCm: 1, frontDepthCm: 1, backDepthCm: 0 };
  const FRONT_NECK = { from: { x: 39.71448281209989, y: -3.908726739917423 }, c1: { x: 39.71448281209989, y: 0.5006855385389697 }, c2: { x: 43.20005885712277, y: 4.074999999999999 }, to: { x: 47.5, y: 4.074999999999999 } };
  const BACK_SNP = { x: 8.009389849628485, y: -2.043760783402831 }, BACK_CB = { x: 0, y: 0 }, BACK_CB_HANDLE = { x: 4.423586013949812, y: 0 };
  const OLD_SNP_HANDLE = { x: 8.009389849628485, y: -0.9149917027294474 };   // 종전 생성식(옆목점 수직 접선) 핸들
  const P2d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), nearP = (a, b, e) => P2d(a, b) <= (e || 1e-9);
  const angAt = (o, a, b) => { const u = { x: a.x - o.x, y: a.y - o.y }, v = { x: b.x - o.x, y: b.y - o.y }; return Math.acos(Math.max(-1, Math.min(1, (u.x * v.x + u.y * v.y) / Math.hypot(u.x, u.y) / Math.hypot(v.x, v.y)))) * 180 / Math.PI; };
  // 재단 조각의 옆목점: 목선 접선 · 재단 화면 외곽(다트 접어 정리한 완성선)의 어깨 방향
  function snpOf(d, D, id) {
    const p = d.pieces.find(x => x.id === id), segs = e => p.edges.find(x => x.id === e).segs.map(i => p.segs[i]);
    const nk = segs("neckline"), sh = segs("shoulder"), ends = [nk[0].from, nk[nk.length - 1].to];
    const S0 = ends.find(e => sh.some(s => nearP(s.from, e, 1e-6) || nearP(s.to, e, 1e-6)));
    const g = nearP(nk[0].from, S0, 1e-6) ? nk[0] : nk[nk.length - 1], atFrom = nearP(g.from, S0, 1e-6);
    const tp = g.kind === "cubic" ? (atFrom ? (P2d(g.c1, S0) > 1e-9 ? g.c1 : g.c2) : (P2d(g.c2, S0) > 1e-9 ? g.c2 : g.c1)) : (atFrom ? g.to : g.from);
    let sd = null; D[id].outline.forEach(s => { if (s.kind !== "line" || sd) return; if (nearP(s.from, S0, 1e-6) && P2d(s.to, S0) > 0.5) sd = s.to; else if (nearP(s.to, S0, 1e-6) && P2d(s.from, S0) > 0.5) sd = s.from; });
    return { SNP: S0, other: atFrom ? g.to : g.from, nk, g, ang: sd ? angAt(S0, sd, tp) : NaN };
  }
  function tangentChecks(tag, S, P, fid, bid, collarHalf) {
    const d = S.CUT.derive(P, true), sm = d.state === "ready" ? S.CUT.seam(d, P) : null; if (!sm) { ok(false, tag + "재단 준비"); return null; }
    const D = S.CUT.displayOf(d, sm), f = snpOf(d, D, fid), b = snpOf(d, D, bid), kink = f.ang + b.ang - 180;
    ok(Math.abs(kink) < 0.01, tag + "앞·뒤 목선 접선 꺾임 0° (앞 " + f.ang.toFixed(4) + "° + 뒤 " + b.ang.toFixed(4) + "° − 180 = " + kink.toFixed(4) + "°)");
    const fg = f.nk[0], rv = { from: "to", c1: "c2", c2: "c1", to: "from" };   // 수동(경계) 경로는 같은 곡선을 CF→SNP 방향으로 싣는다
    ok(f.nk.length === 1 && (["from", "c1", "c2", "to"].every(k => nearP(fg[k], FRONT_NECK[k], 1e-9)) || ["from", "c1", "c2", "to"].every(k => nearP(fg[k], FRONT_NECK[rv[k]], 1e-9))), tag + "앞목선 그대로");
    const bg = b.g; ok(nearP(b.SNP, BACK_SNP, 1e-9) && nearP(b.other, BACK_CB, 1e-9) && bg.kind === "cubic" && [bg.c1, bg.c2].some(c => nearP(c, BACK_CB_HANDLE, 1e-9)), tag + "뒤 목점·뒤중심 핸들 그대로");
    ok(sm.pieces[fid].ok && sm.pieces[bid].ok, tag + "앞·뒤 1cm 시접 폐합 (" + J((sm.pieces[bid].refusals || []).map(r => r.code)) + ")");
    const rB = sm.pieces[bid].stats && sm.pieces[bid].stats.minConcaveRadiusCm; ok(rB >= 1, tag + "뒤 최소 오목 반경 ≥ 1cm (" + rB + ")");
    ["generic", "aama"].forEach(fmt => { const x = S.W.cutDxf.build(P, { version: "vTEST", createdAt: "2026-12-15 00:00" }, { collarFaces: false, format: fmt === "aama" ? "aama" : undefined }); ok(x.ok, tag + fmt + " DXF 성공 (" + (x.reason || "") + ")"); });
    const nl = S.BC.latest(P).necklineLengths, cr = P.working.collarResult;
    ok(cr && near(cr.stand.lengths.lowerNeckSeam, nl.half, 1e-4) && near(nl.half, collarHalf, 0.002), tag + "M 밴드 달림선 = 반목둘레 (" + (cr && cr.stand.lengths.lowerNeckSeam.toFixed(4)) + " · " + nl.half + " · 기준 " + collarHalf + ")");
    console.log("  (참고) " + tag + "꺾임 " + kink.toExponential(2) + "° · 반목둘레 " + nl.half + " · 밴드 " + (cr ? cr.stand.lengths.lowerNeckSeam.toFixed(4) : "-") + " · 뒤 최소 반경 " + rB + "cm");
    return { kink, half: nl.half, rB };
  }
  const plainA = type => { const S = makeSession(), P = S.DW.startFromBlock(S.BW.complete());
    P.working.parameters.neckline = { mode: "parametric", type, parameters: NK }; P.working.parameters.body = S.BP.bodyParams(presetOf(S, "A"));
    P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, P.working.parameters), { sleeve: P.working.geometry.sleeve });
    P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P);
    const okc = S.BC.complete(P).ok && S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() }).ok && completeChain(S, P);
    return { S, P, okc }; };
  ["shirt", "round"].forEach(type => { const A = plainA(type); ok(A.okc, "A " + type + ": 6: 체인 완료"); if (A.okc) tangentChecks("A " + type + ": 6: ", A.S, A.P, "front", "back", 20.973); });
  // 수동 목선(세부 수정 변환) → Ⓔ — ui.js 몸판 적용과 같은 순서(반영 외곽 재합성 → 분할 · 바뀐 자동 목선 커밋)
  const reflectE = (edit) => { const S = makeSession(), P = S.DW.startFromBlock(S.BW.complete());
    P.working.parameters.neckline = { mode: "parametric", type: "shirt", parameters: NK }; P.working.parameters.body = S.BP.bodyParams(presetOf(S, "A"));
    P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, P.working.parameters), { sleeve: P.working.geometry.sleeve });
    P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P);
    const cv = S.DLT.convertNecklineToBoundary(P.working.parameters.neckline), bl = () => P.working.patternLines.find(l => l.id === cv.backId);
    if (cv.ok && edit) { edit(bl().segments[0]); S.DLT.recomposeDesignOutline(); }
    const before = J(bl()), fBefore = J(P.working.patternLines.find(l => l.id === cv.frontId));
    const next = JSON.parse(J(P.working.parameters)); next.body = S.BP.bodyParams("bunka-bodice-E");
    let g = S.DB.computeGeometry(P.referenceGeometry, next), keep = null;
    const comp = S.DLT.composeReflected(P, g);
    if (comp.ok && comp.designOutline) { g = S.DB.princessOnOutlines(g, comp.designOutline, "E"); keep = comp.designOutline; }
    P.working.parameters = next; P.working.geometry = Object.assign({}, g, { sleeve: P.working.geometry.sleeve });
    if (comp.ok && comp.patternLines) P.working.patternLines = comp.patternLines;
    if (keep) S.DLT.revalidate({ keepDesignOutline: keep }); else S.DLT.revalidate();
    const okc = cv.ok && comp.ok && !!keep && S.BC.complete(P).ok && S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() }).ok && completeChain(S, P);
    return { S, P, okc, cv, before, after: J(bl()), fSame: J(P.working.patternLines.find(l => l.id === cv.frontId)) === fBefore }; };
  const E = reflectE(null);
  ok(E.okc, "E(수동 목선): 6: 체인 완료");
  ok(E.after !== E.before && E.fSame, "E(수동 목선): 6: 자동 생성·미편집 뒤 목선만 Ⓔ 기준으로 바뀜 · 앞 목선 그대로");
  if (E.okc) tangentChecks("E(수동 목선): 6: ", E.S, E.P, "frontCenter", "backCenter", 20.906);
  // 편집한(=구형 생성식과 같은) 자동 목선은 손대지 않는다
  const Eo = reflectE(s => { s.c2 = { x: OLD_SNP_HANDLE.x, y: OLD_SNP_HANDLE.y }; });
  ok(Eo.cv.ok && Eo.after === Eo.before && Eo.fSame, "E(편집·구형 목선): 6: 뒤 목선 그대로 보존");
  // 저장 → 열기: 같은 목선·같은 판정
  if (E.okc) { const S2 = makeSession(), v2 = S2.PF.verifyText(E.S.PF.buildFileText({ savedAt: "2026-12-15T00:00:00.000Z" }).text);
    ok(v2.ok, "E(수동 목선): 6: 저장 파일 열기 검증 (" + (v2.reason || "") + ")");
    if (v2.ok) { S2.PF.commitCandidate(v2.candidate); const P2 = S2.P();
      ok(J(P2.working.patternLines) === J(E.P.working.patternLines) && J(P2.working.geometry.backCenter) === J(E.P.working.geometry.backCenter), "E(수동 목선): 6: 저장·복원 = 목선·조각 동일");
      tangentChecks("E(복원): 6: ", S2, P2, "frontCenter", "backCenter", 20.906); } }
  // 역방향 Ⓔ → Ⓐ(ui.js 몸판 적용: 프린세스 아님 + 수동 목선 = recomposeDesignOutline) — 미편집 자동 목선은 일반 몸판 기준으로 되돌아온다 · 편집·구형 목선 보존
  const backToA = R => { const S = R.S, P = R.P, next = JSON.parse(J(P.working.parameters)); next.body = S.BP.bodyParams(presetOf(S, "A"));
    const g = S.DB.computeGeometry(P.referenceGeometry, next); P.working.parameters = next; P.working.geometry = Object.assign({}, g, { sleeve: P.working.geometry.sleeve });
    const rc = S.DLT.recomposeDesignOutline();
    const okc = rc.ok && S.BC.complete(P).ok && S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: S.DCF.defaults() }).ok && completeChain(S, P);
    return { okc, line: J(P.working.patternLines.find(l => l.id === R.cv.backId)) }; };
  { const E2 = reflectE(null), r = backToA(E2);
    ok(r.okc, "E→A(수동 목선): 6: 체인 완료");
    ok(r.line === E2.before, "E→A(수동 목선): 6: 미편집 자동 뒤 목선 = 처음 변환한 일반 몸판 기준 형상");
    if (r.okc) tangentChecks("E→A(수동 목선): 6: ", E2.S, E2.P, "front", "back", 20.970); }   // 수동(경계) 목선 Ⓐ 의 반목둘레(변환만 한 Ⓐ 와 같음)
  { const Eo2 = reflectE(s => { s.c2 = { x: OLD_SNP_HANDLE.x, y: OLD_SNP_HANDLE.y }; }), r = backToA(Eo2);
    ok(r.line === Eo2.before, "E→A(편집·구형 목선): 6: 뒤 목선 그대로 보존"); }
  // 원형 목선(original)은 그대로
  { const S = makeSession(), P = start(S), nb = P.working.geometry.back.outline.find(s => s.edge === "neckline"), nf = P.working.geometry.front.outline.find(s => s.edge === "neckline");
    ok(J(nb) === J(REF.back.outline.find(s => s.edge === "neckline")) && J(nf) === J(REF.front.outline.find(s => s.edge === "neckline")), "A original: 6: 원형 목선 그대로"); }
}
// §4 배선(소스)
{
  const cp = fs.readFileSync(path.join(ROOT, "js", "cutPrep.js"), "utf8"), html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), i18 = fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8");
  ok(/data-act=\\"mate\\"/.test(cp) && /act === "mate"/.test(cp) && /selectEdge\(t\.getAttribute\("data-piece"\), t\.getAttribute\("data-edge"\), \{ mateFrom: back \? null : from \}\)/.test(cp), "4: 카드의 상대 이음선 단추 → selectEdge(돌아갈 변 기억 · 돌아가면 지움)");
  ok(/view\.mateFrom = \(opt && opt\.mateFrom\) \|\| null/.test(cp) && /view\.edge = null; view\.mateFrom = null;/.test(cp), "4: 캔버스로 다른 변을 고르거나 닫으면 복귀 기록 지움");
  ok(/data-mate-group=\\"1\\"/.test(cp) && /var mc = cand\.filter\(isMate\), rest = cand\.filter/.test(cp), "4: 짝 후보 = 상대 이음선 묶음 먼저 · 나머지 후보 유지");
  ok(/\(nlock \|\| narrow \? " disabled aria-disabled=\\"true\\"" : ""\)/.test(cp), "4: 좁은 시접 너치 추가 차단 마크업 유지");
  ok(/su\.className = "ci-setup"/.test(cp) && /"cut\.ui\.setup-summary"/.test(cp), "4: 조각 목록 식서·수량 요약");
  const keys = ["cut.ui.mate-go", "cut.ui.mate-back", "cut.ui.mate-empty", "cut.ui.mate-group", "cut.ui.other-group", "cut.ui.setup-summary", "cut.ui.setup-unset", "cut.ui.setup-qty", "cut.term.e-princess-seam"];
  ["ko", "en", "ja"].forEach(lg => { const src = fs.readFileSync(path.join(ROOT, "js", "locales", lg + ".js"), "utf8"); ok(keys.every(k => src.indexOf(JSON.stringify(k) + ":") >= 0), "4: 문구 " + lg); });
  const lv = (i18.match(/LOCALE_VER = "(\d+)"/) || [])[1];
  ok(V.isToken(V.assetToken(html, "js/cutPrep.js")) && V.isToken(V.assetToken(html, "css/apple.css")) && V.isToken(V.assetToken(html, "js/locales/ko.js")) && V.assetToken(html, "js/locales/ko.js") === lv, "4: 캐시 토큰(cutPrep · apple.css · ko · en/ja LOCALE_VER)");
}
console.log("cutPrincessMateCheck: " + PASS + " passed, " + FAIL + " failed");
fails.slice(0, 30).forEach(f => console.log("  ✗ " + f));
process.exit(FAIL ? 1 : 0);
