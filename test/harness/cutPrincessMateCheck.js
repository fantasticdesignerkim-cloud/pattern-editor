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
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "projectFile.js", "seamMatch.js", "seamAllowance.js", "cutPrep.js"].concat(SLEEVE_EXTRA);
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
