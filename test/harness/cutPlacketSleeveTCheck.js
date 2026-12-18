// ══════════════════════════════════════════════
// cutPlacketSleeveTCheck.js — 소매 Ⓣ + 몸판 Ⓐ 전체 길이 앞 여밈·컷온 안단(2026-12 승인 조합 · 실제 엔진 · stub 없음)
//   B83/W64/BL38 · 소매 52 · 여밈 1.2 + 안단 1.2 · 단춧구멍 6.
//   §1 Ⓣ 형상: 여밈 있음/없음의 소매·파생 몸판 바이트 동일 · meta.placket 은 여밈 있을 때만 · 완료 몸판 외곽 동일
//   §2 재단: 한 장 여밈 앞판(폭 +2.4 · 접힘 일치) · 왼/오른 앞판 · 단춧구멍 오른앞판에만 6 · 여밈 누락 없음
//   §3 DXF 일반·AAMA 생성 · 구멍선 오른앞판에만
//   §4 차단 유지: Ⓤ·Ⓡ·Ⓢ·Ⓥ~Ⓩ + 여밈 = bodice-not-a · Ⓣ + 여밈 + 다른 기록/다른 형상 = bodice-not-a · 승인 밖 소매의 파생 몸판 = 이유만
//   §5 여밈 수정·제거 → 몸판 변경 → Ⓣ 출처 hash 갱신 → 재단 새 값 · §6 저장 → 빈 세션 열기 동일
//   §7 화면 번역: 실제 ko/en/ja 사전 · 비호환 몸판(Ⓑ+여밈)에 Ⓣ 적용 → ui.js rejectT 즉시 안내 · 재렌더 차단 줄 = en/ja 한글 없음 · ko 저장 문구 바이트 그대로
//   node test/harness/cutPlacketSleeveTCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();   // 앱 파일의 전역 t() — sandbox 에 t 가 없으면 ko t 를 넣는다(2b 뒷부분 ①)
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("cutPlacketSleeveTCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 4).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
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
const SLEEVE_EXTRA = (() => { const out = [];
  "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(k => { const R0 = path.join(ROOT, "js"); if (fs.existsSync(path.join(R0, "designSleeve" + k + ".js"))) out.push("designSleeve" + k + ".js"); out.push("sleeve" + k + "Apply.js"); });
  return out; })();
const FILES = ["blockWorkflow.js", "designProject.js", "sideSeamMagnet.js", "designLineTool.js", "sleeveSplit.js", "sleeveOutlineEdit.js", "designFlare.js", "designJoin.js", "designWaistSeam.js", "designYokeSeam.js", "designPrincess.js",
  "designPlacket.js", "designButtons.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "projectFile.js", "seamMatch.js", "seamAllowance.js", "cutPrep.js", "cutPrint.js", "cutDxf.js"].concat(SLEEVE_EXTRA);
const SRC = {}; FILES.forEach(f => { SRC[f] = fs.readFileSync(path.join(ROOT, "js", f), "utf8"); });

function boot3() {   // §7 전용: 실제 ko/en/ja 사전 + i18n.js(저장소 무접촉)
  const el = { setAttribute() {} };
  const sb = { window: {}, navigator: { languages: ["ko"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } } };
  sb.globalThis = sb; vm.createContext(sb);
  ["ko", "en", "ja"].forEach(L => vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "locales", L + ".js"), "utf8"), sb, { filename: L + ".js" }));
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8"), sb, { filename: "i18n.js" });
  return sb.window.i18n;
}
function makeSession(I18N) {
  const ELS = {}; let LOADING = null; const SVG_H = {}, DOC_H = {};
  const el = id => { if (!ELS[id]) ELS[id] = { id, textContent: "", value: "", disabled: false, hidden: false, title: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; } }; return ELS[id]; };
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {},
    c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener(t, f) { (SVG_H[LOADING + ":" + t] = SVG_H[LOADING + ":" + t] || []).push(f); }, setPointerCapture() {}, releasePointerCapture() {} },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: el, addEventListener(t, f) { (DOC_H[LOADING + ":" + t] = DOC_H[LOADING + ":" + t] || []).push(f); } } };
  if (I18N) { sb.i18n = I18N; sb.t = I18N.t; }   // §7: 실제 3개 국어 사전(patchVm 의 ko 고정 대신)
  sb.globalThis = sb; vm.createContext(sb);
  sb.window.isDesignStageActive = () => true; sb.window.addEventListener = () => {}; sb.window.refreshDesignResultUI = () => {};
  sb.captureBlockSnapshot = () => SNAPSHOT();
  FILES.forEach(f => { LOADING = f; vm.runInContext(SRC[f], sb, { filename: f }); }); LOADING = null;
  const W = sb.window; W.designLineQuickBar = { sync() {} };
  const S = { W, BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, SC: W.sleeveCheckpoint, DR: W.designResult, DLy: W.designLayout,
    CP: W.collarPresets, CC: W.collarCheckpoint, DC: W.designCollar, CUT: W.cutPrep, PRINT: W.cutPrint, DXF: W.cutDxf, BT: W.designButtons, PF: W.projectFile };
  S.P = () => S.DW.current(); S.sb = sb;
  W.projectSessionUI = { snapshot: () => ({ stage: "design", subtab: "collar" }), unfinished: () => [], afterRestore() {} };
  return S;
}
const presetOf = (S, sym) => { for (const f of S.BP.families()) for (const v of f.variants) if (v.symbol === sym && v.presetId) return v.presetId; return null; };
function start(S, sym) {
  const P = S.DW.startFromBlock(S.BW.complete()), body = S.BP.bodyParams(presetOf(S, sym || "A"));
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} };
  P.working.parameters.body = body;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null;
  S.DLy.ensureLayout(P);
  return P;
}
function setCollarM(S) { const P = S.P(), plan = S.CP.composeDraft("bunka-shirt-collar-M", S.BC.latest(P), S.DC); if (plan.ok) { P.working.collarDraft = plan.draft; P.working.collarResult = null; } return plan; }
function parseDxf(txt) {
  const L = txt.split(/\r?\n/), R = []; for (let i = 0; i + 1 < L.length; i += 2) R.push([L[i].trim(), L[i + 1]]);
  const out = []; let sec = null, blk = null, cur = null, lastPoly = null;
  for (let i = 0; i < R.length; i++) {
    const [c, v] = R[i];
    if (c === "0") {
      cur = null;
      if (v === "SECTION") sec = R[i + 1] ? R[i + 1][1].trim() : null;
      else if (v === "ENDSEC") sec = null;
      else if (v === "BLOCK") { cur = { type: "BLOCK", f: {} }; }
      else if (v === "ENDBLK") blk = null;
      else if (v === "VERTEX") { cur = { type: "VERTEX", f: {} }; if (lastPoly) lastPoly.verts.push(cur); }
      else if (v === "SEQEND") { /* 끝 */ }
      else { cur = { type: v, f: {}, verts: [], sec, blk }; out.push(cur); if (v === "POLYLINE") lastPoly = cur; }
    } else if (cur) { if (cur.type === "BLOCK" && c === "2") { blk = v; } else (cur.f[c] = cur.f[c] || []).push(v); }
  }
  return out.filter(e => e.sec === "ENTITIES" || e.sec === "BLOCKS");
}
const layerOf = e => (e.f["8"] || [])[0];
const lineMm = e => { const g = c => Number((e.f[c] || [])[0]); return { len: Math.hypot(g("11") - g("10"), g("21") - g("20")), dy: Math.abs(g("21") - g("20")) }; };
const isHole13 = e => { if (e.type !== "LINE") return false; const m = lineMm(e); return Math.abs(m.len - 13) < 0.01 && m.dy < 0.001; };

const view = (S, P) => { const d = S.CUT.derive(P, true), m = S.CUT.seam(d, P), D = S.CUT.displayOf(d, m); return { d, m, D }; };
const holesOf = r => (r && r.marks || []).filter(mk => mk.kind === "buttonhole");
function setPlacket(S, P, ov, fc) {
  if (ov === null) { P.working.frontPlacket = null; P.working.frontButtons = null; return { ok: true }; }
  const pp = { overlapCm: ov, facingWidthCm: fc, lengthMode: "full" }, r = S.W.designPlacket.compute(S.BC.effectiveOutline(P, "front"), pp);
  if (r.ok) P.working.frontPlacket = { parameters: pp, outline: r.outline, construction: r.construction };
  return r;
}
function setButtons(S, P) {
  const fr = S.BT.frameFromPlacket(P.working.frontPlacket), r = S.BT.compute({ startCm: 4, endCm: 20, count: 6, diameterCm: S.BT.DEFAULT_DIAMETER, holeLengthCm: S.BT.DEFAULT_HOLE }, fr);
  if (r.ok) P.working.frontButtons = { parameters: r.parameters, marks: r.marks, holes: r.holes };
  return r;
}
const defs = (S, sym) => { const rec = S.W.sleevePresets.get("bunka-sleeve-" + sym), o = {}; rec.inputs.forEach(i => { if (typeof i.defaultValue === "number") o[i.key] = i.defaultValue; else if (i.key === "sleeveLengthCm") o[i.key] = 52; }); return o; };
function chainT(S, P, line) {
  const a = S.BC.complete(P).ok, api = S.W["sleeve" + (line || "T") + "Apply"], ra = api.apply(P, { sleeveLengthCm: 52 });
  if (!(a && ra && ra.ok)) return { ok: false, why: !a ? "bodice" : (ra && ra.reason) };
  const x = S.SC.complete(P).ok, pl = setCollarM(S), y = S.CC.complete(P).ok, z = S.DR.complete(P).ok;
  return { ok: x && pl.ok && y && z, why: [x, pl.ok, y, z].join() };
}
function buildT(withPlacket, withButtons) {
  const S = makeSession(), P = start(S);
  if (withPlacket) { setPlacket(S, P, 1.2, 1.2); if (withButtons) setButtons(S, P); }
  const c = chainT(S, P);
  if (c.ok) S.CUT.adoptSideDart(P);   // ui.js applySleeveT 와 같다 — 새로 적용한 Ⓣ = 옆선 다트 새 정리 방식 기록(master 확정 2026-12-16 · 예전 파일은 명시 적용만)
  return { S, P, ok: c.ok, why: c.why };
}

(function main() {
  const TP = buildT(true, true), T0 = buildT(false), TN = buildT(true, false);
  ok(TP.ok && T0.ok && TN.ok, "0: Ⓣ 완료 사슬(여밈+구멍 / 여밈 없음 / 여밈만) 끝남" + (TP.ok ? "" : " [TP " + TP.why + "]") + (T0.ok ? "" : " [T0 " + T0.why + "]") + (TN.ok ? "" : " [TN " + TN.why + "]"));
  if (!(TP.ok && T0.ok && TN.ok)) return;
  const S = TP.S, P = TP.P, sT = P.working.sleeveT, s0 = T0.P.working.sleeveT;

  // ── §1 Ⓣ 형상 불변 ──
  ok(J(P.working.geometry.sleeve) === J(T0.P.working.geometry.sleeve), "1: 여밈 있음/없음 Ⓣ 소매 형상 동일");
  ok(J(sT.derivedBodice) === J(s0.derivedBodice), "1: 여밈 있음/없음 Ⓣ 파생 몸판 동일");
  ok(!("placket" in s0.meta) && !!sT.meta.placket && sT.meta.placket.overlapCm === 1.2 && sT.meta.placket.facingWidthCm === 1.2, "1: meta.placket 은 여밈 있을 때만(여밈 없는 Ⓣ meta 무변경)");
  const m0 = JSON.parse(J(sT.meta)); delete m0.placket; ok(J(m0) === J(s0.meta), "1: meta.placket 외 meta 동일");
  ["front", "back"].forEach(pc => ok(J(P.working.bodiceResult[pc].outline) === J(T0.P.working.bodiceResult[pc].outline), "1: 완료 몸판 " + pc + " 외곽 동일(여밈 전후)"));
  ok(!!P.working.bodiceResult.placket && sT.sourceBodiceHash === P.working.bodiceResult.hash && sT.sourceBodiceHash !== s0.sourceBodiceHash, "1: Ⓣ 출처 hash = 여밈 든 실제 완료 몸판 hash");
  ok(!!P.working.designResult.buttonholes && P.working.designResult.bodice.placket === P.working.bodiceResult.placket || J(P.working.designResult.bodice.placket) === J(P.working.bodiceResult.placket), "1: designResult 가 여밈 기록 그대로 참조");

  // ── §2 재단 ──
  const v = view(S, P), d = v.d, f = d.pieces.find(p => p.id === "front"), f0 = view(T0.S, T0.P).d.pieces.find(p => p.id === "front");
  ok(d.state === "ready" && !d.missing.some(m => m.id === "placket") && d.failedPieces === 0, "2: 재단 준비 · 여밈 누락 없음 · 실패 0 (" + J(d.missing.map(m => m.id)) + ")");
  ok(f && f.placket && f.check.ok && /여밈·안단 포함/.test(f.label) && f.placket.fold.ok, "2: 한 장 여밈 앞판 · 검사 통과 · 접힘 일치");
  ok(f && f0 && Math.abs(f.widthCm - f0.widthCm - 2.4) < 1e-4 && Math.abs(f.placket.widthBeforeCm - f0.widthCm) < 1e-9, "2: 폭 = 파생 앞판 + 2.4");
  ok(f && ["zone-overlap", "zone-facing", "cf", "fold"].every(k => f.marks.some(m => m.kind === k)), "2: 여밈·안단 영역·앞중심선·접는선 표시");
  const F = v.D.front, Mi = v.D["front~m"];
  ok(F && Mi && v.m.pairing && v.m.pairing.active, "2: 왼/오른 앞판 한 쌍");
  if (F && Mi) { const R = F.side === "R" ? F : Mi, Lf = R === F ? Mi : F; ok(holesOf(R).length === 6 && holesOf(Lf).length === 0, "2: 단춧구멍 6 오른앞판에만(조용히 사라지지 않음)"); }
  ok(!(d.notes || []).concat(d.info || []).some(x => /단춧구멍을 출력하지/.test(String(x))), "2: 단춧구멍 미출력 사유 없음");
  const sF = v.m && v.m.pieces && v.m.pieces.front; ok(!!sF && sF.ok && d.pieces.every(p => v.m.pieces[p.id] && v.m.pieces[p.id].ok), "2: 시접 계산 통과(여밈 앞판 포함 전 조각)");
  const dN = view(TN.S, TN.P).d; ok(dN.state === "ready" && dN.pieces.find(p => p.id === "front").placket && !dN.missing.length, "2: 구멍 없는 여밈 Ⓣ 도 한 장 여밈 앞판");

  // ── §3 DXF ──
  const meta = { version: "t", createdAt: "2026-12-13T00:00:00" };
  const gx = S.DXF.build(P, meta), ax = S.DXF.build(P, meta, { format: "aama" });
  ok(gx.ok && ax.ok, "3: 일반·AAMA DXF 생성" + (gx.ok ? "" : " — " + gx.reason) + (ax.ok ? "" : " — " + ax.reason));
  if (gx.ok && ax.ok) {
    const ap = ax.stats.pieces, pR = ap.find(p => p.id === "front-right"), pL = ap.find(p => p.id === "front-left"), A = parseDxf(ax.dxf);
    ok(!!pR && !!pL, "3: AAMA front-right · front-left 블록");
    // master 확정 2026-12-16: 여밈·안단 합친 앞판 = 안단 끝 외곽 WL + 접는선 양 끝 → 왼·오른 앞판 너치 3개씩(일반·AAMA)
    const nOf = (x, id) => (x.stats.pieces.find(p => p.id === id) || {}).notches;
    //   + 옆선 가슴 다트 정리(2026-12-16)로 옆선이 한 변이 되어 진동 너치 2개(P.165) · 다트 다리 연장 I자 너치 2개 → 7개
    const fN = S.CUT.seam(S.CUT.derive(P, true), P).pieces.front.notches.map(n => n.id).sort().join(",");
    ok(fN === "front-ah-low,front-ah-up,front-facing-wl,front-fold-bottom,front-fold-top", "3: 앞판 너치 = 앞단 WL · 접는선 위·아래 · 진동 위·아래 (" + fN + ")");
    ok(nOf(gx, "front-right") === 7 && nOf(gx, "front-left") === 7 && nOf(ax, "front-right") === 7 && nOf(ax, "front-left") === 7, "3: DXF 왼·오른 앞판 너치 7개씩(위 5 + 다트 I자 2) (" + J([nOf(gx, "front-right"), nOf(gx, "front-left"), nOf(ax, "front-right"), nOf(ax, "front-left")]) + ")");
    if (pR && pL) ok(A.filter(e => e.blk === pR.block && layerOf(e) === "8" && isHole13(e)).length === 6 && A.filter(e => e.blk === pL.block && layerOf(e) === "8" && isHole13(e)).length === 0, "3: AAMA 구멍선 오른앞판 블록에만 6");
    ok(parseDxf(gx.dxf).filter(e => layerOf(e) === "INTERNAL" && isHole13(e)).length === 6, "3: 일반 DXF 구멍선 6");
  }

  // ── §4 차단 유지 ──
  {
    const S4 = makeSession(), P4 = start(S4); setPlacket(S4, P4, 1.2, 1.2); S4.BC.complete(P4);
    const rr = "RSUVWXYZ".split("").map(k => { const api = S4.W["sleeve" + k + "Apply"]; if (!api) return "no-api"; const x = api.apply(P4, Object.assign({ sleeveLengthCm: 52 }, S4.W.sleevePresets ? defs(S4, k) : {})); return x && x.ok ? "ok" : (x && x.reason); });
    ok(rr.every(x => x === "bodice-not-a"), "4: Ⓡ·Ⓢ·Ⓤ·Ⓥ~Ⓩ + 여밈 = 기존 차단 (" + rr.join() + ")");
    const ST = S4.W.designSleeveT, RA = S4.W.sleeveRApply, bod = S4.BC.latest(P4), aG = RA.bodiceAGeometry(P4);
    const withPep = JSON.parse(J(bod)); withPep.frontPeplum = { outline: [] };
    ok(ST.draftSleeveT(withPep, aG, { sleeveLengthCm: 52 }).reason === "bodice-not-a", "4: Ⓣ + 여밈 + 페플럼 기록 = 차단");
    const moved = JSON.parse(J(bod)); moved.front.outline[0] = JSON.parse(J(moved.front.outline[0])); (moved.front.outline[0].from || moved.front.outline[0].commands[0].points[0]).x += 0.3;
    ok(ST.draftSleeveT(moved, aG, { sleeveLengthCm: 52 }).reason === "bodice-not-a", "4: Ⓣ + 여밈 + Ⓐ 와 다른 외곽 = 차단");
    const badPl = JSON.parse(J(bod)); badPl.placket.outline[0].from.x += 0.5;
    ok(ST.draftSleeveT(badPl, aG, { sleeveLengthCm: 52 }).reason === "placket-on-derived-failed", "4: 여밈 기록 앞중심이 파생 앞판과 다름 = 이유 있는 차단");
    const ft = S4.W.sleeveTApply.failText({ reason: "placket-on-derived-failed" }); ok(typeof ft === "string" && /여밈/.test(ft), "4: 여밈 재산출 실패 = 전용 문구(" + ft + ")");
    // 승인 밖 소매로 만든 파생 몸판 + 여밈(합성 완료본) = 합치지 않고 이유만
    const R = JSON.parse(J(P.working.designResult)); R.sleeve.origin.presetId = "bunka-sleeve-U";
    const bp = S.CUT.buildPieces(R); ok(!bp.pieces.some(x => x.placket) && bp.missing.some(m => m.id === "placket" && /파생 몸판/.test(m.reason)), "4: 승인 밖 소매 파생 몸판 + 여밈 = 이유만");
    const R2 = JSON.parse(J(P.working.designResult)); R2.bodice.placket.outline[0].from.y += 0.4;
    const bp2 = S.CUT.buildPieces(R2); ok(!bp2.pieces.some(x => x.placket) && bp2.missing.some(m => m.id === "placket" && /앞중심/.test(m.reason)), "4: 파생 앞판 앞중심 불일치 = 합치지 않고 이유");
  }

  // ── §5 여밈 수정·제거 → 출처 갱신 ──
  {
    const B = buildT(true, false), S5 = B.S, P5 = B.P, h0 = P5.working.bodiceResult.hash;
    setPlacket(S5, P5, 1.5, 2);
    ok(S5.BC.isCurrentBodiceChanged(P5) && S5.CUT.derive(P5).state === "changed", "5: 여밈 수정 직후 몸판 변경됨 · 재단 «변경됨»");
    const c = chainT(S5, P5); ok(c.ok && P5.working.bodiceResult.hash !== h0 && P5.working.sleeveT.sourceBodiceHash === P5.working.bodiceResult.hash && P5.working.sleeveT.meta.placket.facingWidthCm === 2, "5: 재완료 → Ⓣ 출처 hash 갱신 · meta 새 여밈");
    const f5 = S5.CUT.derive(P5).pieces.find(p => p.id === "front"); ok(f5 && f5.placket && Math.abs(f5.placket.cutX - f5.placket.cfX - 3.5) < 1e-9, "5: 재단 = 새 여밈(1.5+2)");
    setPlacket(S5, P5, null);
    const c2 = chainT(S5, P5), d2 = S5.CUT.derive(P5);
    ok(c2.ok && !("placket" in P5.working.sleeveT.meta) && J(P5.working.sleeveT.derivedBodice) === J(s0.derivedBodice) && P5.working.sleeveT.sourceBodiceHash === P5.working.bodiceResult.hash, "5: 여밈 제거 → Ⓣ = 여밈 없는 Ⓣ 와 동일 · 출처 갱신");
    ok(d2.state === "ready" && !d2.pieces.find(p => p.id === "front").placket && !d2.missing.some(m => m.id === "placket"), "5: 여밈 제거 뒤 재단 = 여밈 없는 앞판");
  }

  // ── §7 화면 번역(차단 정보 줄 · rejectT 즉시 안내) ──
  {
    const I = boot3(), HANGUL = /[\uAC00-\uD7A3\u3131-\u318E]/;
    const UI = fs.readFileSync(path.join(ROOT, "js", "ui.js"), "utf8"), a0 = UI.indexOf("const rejectT = ("), a1 = UI.indexOf("\n    if (inp.bad) return rejectT(", a0);
    ok(a0 > 0 && a1 > a0, "7: ui.js rejectT 원문 찾음");
    const S7 = makeSession(I), P7 = start(S7, "B"); setPlacket(S7, P7, 1.2, 1.2);
    ok(S7.BC.complete(P7).ok, "7: 비호환 몸판 Ⓑ + 여밈 완료");
    const TA = S7.W.sleeveTApply, note = { textContent: "" };
    const mk = () => vm.runInContext("(function (project, inp, sleeveTOn, syncSleeveLineUI, setSleeveNote) { " + UI.slice(a0, a1) + " return rejectT; })", S7.sb)(
      P7, { raw: { sleeveLengthCm: "52" } }, p => !!TA.isActive(p), () => {}, m => I.show(note, m));
    const noHan = tag => { const out = {}; ["en", "ja"].forEach(L => { I.setLang(L, false); out[L] = note.textContent; }); I.setLang("ko", false);
      ok(!HANGUL.test(out.en) && !HANGUL.test(out.ja) && out.en !== out.ja, "7: " + tag + " en/ja 한글 없음 [" + out.en.slice(0, 60) + " | " + out.ja.slice(0, 30) + "]"); };
    // ① Ⓣ 꺼짐: 적용 불가 즉시 안내(이전 소매 유지)
    const r1 = TA.apply(P7, { sleeveLengthCm: 52 });
    ok(!r1.ok && r1.reason === "bodice-not-a" && r1.text === I.ko("err.sleeve-t.bodice-not-a"), "7: Ⓣ 거부 = bodice-not-a · 저장 문구 = 기존 ko 바이트");
    if (!r1.ok) { mk()(r1.text, r1.reason, !TA.isActive(P7));
      ok(note.textContent === I.t("note.ui.sleeve-t-reject-unable", { reason: I.t("err.sleeve-t.bodice-not-a-view") }) && /^소매 Ⓣ 적용 불가: /.test(note.textContent) && / · 이전 소매 유지$/.test(note.textContent), "7: ko 즉시 안내 = 기존 표기(적용 불가 … 이전 소매 유지)");
      noHan("즉시 안내(Ⓣ 꺼짐)");
      // 호출부(onApplySleevePreset → noteSleeveKept)가 덧붙이는 상태 꼬리말까지 — ui.js 원문 sleeveKeptSuffix · noteSleeveKept 실행(활성 라인 없음 = 원형 소매 기준)
      const k0 = UI.indexOf("  function sleeveKeptSuffix(selSym, keptSym) {"), k1 = UI.indexOf("  function onApplySleevePreset() {", k0);
      ok(k0 > 0 && k1 > k0, "7: ui.js 상태 꼬리말 원문 찾음");
      const head = note.textContent;
      vm.runInContext("(function (document, sleeveLineOn, sleeveLineSymbol) { " + UI.slice(k0, k1) + " return noteSleeveKept; })", S7.sb)(
        { getElementById: id => id === "designSleeveNote" ? note : null }, p => !!TA.isActive(p), () => "Ⓣ")(P7, "Ⓣ");
      ok(note.textContent === head + " — 선택한 Ⓣ 적용 실패 · 현재 원형 소매 기준 유지 · 완료 대상 원형 소매 기준", "7: ko 최종 표시(거부 안내 + 꼬리말) = 기존 표기");
      noHan("최종 표시(거부 안내 + 상태 꼬리말)");
      ok(note.textContent === head + " — 선택한 Ⓣ 적용 실패 · 현재 원형 소매 기준 유지 · 완료 대상 원형 소매 기준", "7: ko 로 돌리면 꼬리말 원래대로"); }
    // ② Ⓣ 켜짐: Ⓐ 로 Ⓣ 적용 → 몸판을 Ⓑ 로 바꿔 다시 완료 → 재적용 거부 → 차단 기록 · 즉시 안내 · 재렌더 정보 줄
    const S8 = makeSession(I), P8 = start(S8, "A"); setPlacket(S8, P8, 1.2, 1.2);
    const T8 = S8.W.sleeveTApply; ok(S8.BC.complete(P8).ok && T8.apply(P8, { sleeveLengthCm: 52 }).ok && T8.isActive(P8), "7: Ⓐ + 여밈 Ⓣ 적용");
    const pB = start(S8, "B"); P8.working.parameters.body = pB.working.parameters.body; P8.working.geometry = pB.working.geometry; P8.working.designOutline = null;
    setPlacket(S8, P8, 1.2, 1.2); ok(S8.BC.complete(P8).ok, "7: 몸판 Ⓑ 로 바꿔 다시 완료");
    const r2 = T8.apply(P8, { sleeveLengthCm: 52 });
    ok(!r2.ok && r2.reason === "bodice-not-a", "7: Ⓣ 켜진 채 비호환 몸판 = bodice-not-a");
    if (!r2.ok) {
      const rj = vm.runInContext("(function (project, inp, sleeveTOn, syncSleeveLineUI, setSleeveNote) { " + UI.slice(a0, a1) + " return rejectT; })", S8.sb)(
        P8, { raw: { sleeveLengthCm: "52" } }, p => !!T8.isActive(p), () => {}, m => I.show(note, m));
      rj(r2.text, r2.reason, !T8.isActive(P8));
      ok(/^소매 Ⓣ 차단: /.test(note.textContent) && / · 완료 불가$/.test(note.textContent), "7: ko 즉시 안내 = 기존 표기(차단 … 완료 불가)");
      noHan("즉시 안내(Ⓣ 켜짐)");
      const bl = P8.working.sleeveT && P8.working.sleeveT.blocked;
      ok(bl && bl.reason === "bodice-not-a" && bl.text === I.ko("err.sleeve-t.bodice-not-a"), "7: 차단 기록 저장 문구 = 기존 ko 바이트");
      const info = () => T8.infoLines(P8).join("\n");
      const ko = info(); ok(ko.split("\n")[0] === "셔츠 슬리브 Ⓣ (화면 검토용 시안) · 몸판 Ⓐ 진동에 직접 제도 — 앞 AH 다트 → 옆 다트 · 한 장 소매 (P.50 · 제도 방법 P.140–141)" && ko.split("\n")[1] === "⚠ 차단: " + I.t("err.sleeve-t.bodice-not-a-view") + " · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요", "7: ko 차단 정보 줄 = 기존 표기");
      const tx = {}; ["en", "ja"].forEach(L => { I.setLang(L, false); tx[L] = info(); }); I.setLang("ko", false);
      ok(!HANGUL.test(tx.en) && !HANGUL.test(tx.ja), "7: 재렌더 차단 정보 줄 en/ja 한글 없음 [" + tx.en.slice(0, 60) + " | " + tx.ja.slice(0, 30) + "]");
      ok(info() === ko, "7: ko 로 돌리면 원래 글자");
    }
  }

  // ── §6 저장 → 열기 ──
  {
    const text = S.PF.buildFileText({ savedAt: "2026-12-13T00:00:00.000Z" }).text;
    const S2 = makeSession(), vv = S2.PF.verifyText(text); ok(vv.ok, "6: 빈 세션에서 파일 검증" + (vv.ok ? "" : " — " + vv.reason));
    if (vv.ok) { S2.PF.commitCandidate(vv.candidate); const d6 = S2.CUT.derive(S2.P());
      ok(d6.state === "ready" && J(d6.pieces) === J(S.CUT.derive(P).pieces) && J(d6.missing) === J(S.CUT.derive(P).missing), "6: 열기 뒤 재단 조각 바이트 동일");
      ok(J(S2.P().working.sleeveT) === J(P.working.sleeveT), "6: Ⓣ 상태(meta.placket 포함) 복원 동일"); }
  }

  // ── §8 앞판 옆선 가슴 다트 입구 정리(master 확정 2026-12-16: 뒤판 어깨 다트와 같은 방식 · 아래(밑단 쪽)로 접기 · 겨드랑이점~허리선 직선) ──
  //   독립 계측: Ⓣ 파생 앞판 외곽(다트 다리 두 선과 그 옆 선)에서 직접 접어 직선을 긋고 새 입구점을 구한다(모듈의 정리 함수 안 씀).
  [[TP, "여밈"], [T0, "여밈 없음"]].forEach(([X, tag]) => {
    const g = "8[" + tag + "]: ", RX = X.S.DR.latest(X.P), FO = X.S.W.designResult.finalBodiceOf(RX).front.outline;
    const li = FO.findIndex(q => q.dart && q.dart.boundary === "side-seam"), L1 = FO[li], L2 = FO[li + 1], Pp = FO[li - 1], Qq = FO[li + 2];
    const Mu = L1.from, A = L1.to, Ml = L2.to, U = Pp.from, Wp = Qq.to;   // 위 다리 입구 · BP · 아래 다리 입구 · 겨드랑이점 · 허리선 점
    const ang = Math.atan2(Ml.y - A.y, Ml.x - A.x) - Math.atan2(Mu.y - A.y, Mu.x - A.x), rot = (q, t) => ({ x: A.x + (q.x - A.x) * Math.cos(t) - (q.y - A.y) * Math.sin(t), y: A.y + (q.x - A.x) * Math.sin(t) + (q.y - A.y) * Math.cos(t) });
    const Uf = rot(U, ang);   // 아래로 접기 = 위쪽(겨드랑이 쪽)을 다트 각만큼 돌려 아래 다리에 맞붙임
    const X2 = (p1, d1, p2, d2) => { const den = d1.x * d2.y - d1.y * d2.x, t = ((p2.x - p1.x) * d2.y - (p2.y - p1.y) * d2.x) / den; return { x: p1.x + d1.x * t, y: p1.y + d1.y * t }; };
    const nl = X2(Wp, { x: Uf.x - Wp.x, y: Uf.y - Wp.y }, A, { x: Ml.x - A.x, y: Ml.y - A.y }), nu = rot(nl, -ang);   // 새 아래·위 입구점
    ok(L2.dart && L2.dart.id === L1.dart.id && Pp.kind === "line" && Qq.kind === "line" && Math.abs(Wp.y - 38) < 1e-9 && Mu.y < Ml.y, g + "파생 앞판 = 옆선 다트 한 개(양옆 직선 · 아래 옆선 끝 = 허리선 y 38)");
    const dX = X.S.CUT.derive(X.P, true), mX = X.S.CUT.seam(dX, X.P), sf = mX.pieces.front, fP = dX.pieces.find(q => q.id === "front");
    const se = fP.edges.find(e => e.darts.some(d => d.boundary === "side-seam")), pl = (sf.dartPlans || []).find(q => q.boundary === "side-seam");
    ok(!!se && se.label === "side-seam" && !fP.edges.some(e => e.label === "dart-leg"), g + "다트가 옆선 변의 다트로 인식(따로 떨어진 «다트 다리» 변 없음)");
    ok(pl && pl.kind === "ss" && pl.mode === "down-chord" && pl.method === "chord" && pl.topFirst === false && !pl.why, g + "기본 = 아래로 접기 · 직선 정리 (" + J(pl && [pl.kind, pl.mode, pl.method, pl.topFirst, pl.why]) + ")");
    const tq = se && sf.trued && sf.trued.darts.find(q => q.edgeId === se.id), nr = (a, b) => a && b && Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;
    ok(tq && tq.method === "chord" && nr(tq.newMouthB, nl) && nr(tq.newMouthA, nu), g + "새 입구점 = 접은 채 겨드랑이점~허리선 직선과 다리선의 교점 (" + J(tq && [tq.newMouthA, tq.newMouthB]) + " / " + J([nu, nl]) + ")");
    const ring = sf.trued && sf.trued.ring, has = (a, b) => ring && ring.some(q => q.kind === "line" && nr(q.from, a) && nr(q.to, b));
    ok(has(U, nu) && has(nl, Wp) && !ring.some(q => nr(q.from, A) || nr(q.to, A)), g + "정리 외곽: 겨드랑이점→새 위 입구 · 새 아래 입구→허리선 · BP 까지 파고드는 V 없음");
    const DX = X.S.CUT.displayOf(dX, mX).front;
    ok(DX && DX.finalTrued && (DX.dartLegs || []).length === 2 && DX.dartLegs.every(l => nr(l.a, A) || nr(l.b, A)), g + "재단 = 정리 외곽 · 다트 봉제선 두 다리(BP~새 입구)");
    ok(!!se && X.S.CUT.setDartMode("front", se.darts[0].id, "down-legacy", X.P).ok && (X.S.CUT.seam(X.S.CUT.derive(X.P, true), X.P).pieces.front.dartPlans || []).find(q => q.boundary === "side-seam").mode === "down-legacy"
      && X.S.CUT.setDartMode("front", se.darts[0].id, "down-chord", X.P).ok, g + "«아래로 접어 그대로 본뜸»으로 바꿨다 되돌리기");
  });

  // ── §9 예전에 저장한 Ⓣ 파일 = 옆선 다트 재단선 그대로(master 확정 2026-12-16 · Codex 안: 새 Ⓣ 만 자동 · 기존은 명시 적용) ──
  const FK = "front|front-side-dart", OLD = buildT(true, true), OP = OLD.P, OC = OLD.S.CUT;
  ok(OLD.ok && OP.working.cutDart.darts[FK] && OP.working.cutDart.darts[FK].mode === "down-chord", "9: 새로 적용한 Ⓣ = 옆선 다트 항목(down-chord) 기록");
  delete OP.working.cutDart.darts[FK];   // 예전 판에서 저장한 파일과 같은 상태({ schema:1, darts:{} })
  const dO = OC.derive(OP, true), fO = dO.pieces.find(q => q.id === "front"), mO = OC.seam(dO, OP);
  ok(fO.edges.some(e => e.label === "dart-leg") && !(mO.pieces.front.dartPlans || []).some(q => q.boundary === "side-seam") && J(fO.sideDartPending) === J(["front-side-dart"]), "9: 예전 파일 = 다트 인식 안 함(예전 V 재단선 · 변 이름 그대로) + 적용 대기 표시");
  ok(!dO.notches.list.some(n => /-ah-(up|low)$/.test(n.id)), "9: 예전 파일 = 진동 맞춤 너치도 예전처럼 없음");
  ok(!OP.working.cutDart.darts[FK], "9: 재단 열기·계산만으로는 기록 안 함(기록은 Ⓣ 적용 때만)");
  const ap = OC.applySideDart("front", "front-side-dart", OP);
  const dA = OC.derive(OP, true), fA = dA.pieces.find(q => q.id === "front"), pA = (OC.seam(dA, OP).pieces.front.dartPlans || []).find(q => q.boundary === "side-seam");
  ok(ap.ok && OP.working.cutDart.darts[FK].mode === "down-chord" && !fA.edges.some(e => e.label === "dart-leg") && pA && pA.mode === "down-chord" && pA.method === "chord" && !fA.sideDartPending, "9: «옆선 다트 정리 적용» → 새 정리 방식 (" + J(ap) + ")");
  ok(dA.notches.list.filter(n => /^(front|back)-ah-(up|low)$/.test(n.id)).length === 4, "9: 적용 후 진동 맞춤 너치 생김");
  ok(!OC.applySideDart("front", "front-side-dart", OP).ok, "9: 이미 적용된 다트 = 다시 적용 거부");
  // cutDart 없는 더 예전 파일(2026-11-16 이전): 적용하면 다른 지원 다트는 예전 방식으로 고정
  const VO = buildT(false), VP = VO.P; delete VP.working.cutDart;
  ok(VO.S.CUT.adoptSideDart(VP) === false && VP.working.cutDart === undefined, "9: cutDart 없는 파일 = Ⓣ 적용 기록도 안 함(전부 예전 방식 규칙)");
  const vb = VO.S.CUT.applySideDart("front", "front-side-dart", VP), vd = VP.working.cutDart;
  ok(vb.ok && vb.wasLegacyProject && vd && vd.darts[FK].mode === "down-chord" && Object.keys(vd.darts).filter(k => k !== FK).every(k => /legacy$/.test(vd.darts[k].mode)) && vb.pinned === Object.keys(vd.darts).length - 1, "9: cutDart 없는 파일 적용 → 다른 지원 다트 예전 방식 고정 (" + J(vd) + ")");
  // 사용자가 «그대로 본뜸»을 고른 뒤 Ⓣ 를 다시 적용해도 그 선택 유지
  ok(OC.setDartMode("front", "front-side-dart", "down-legacy", OP).ok && OC.adoptSideDart(OP) === false && OP.working.cutDart.darts[FK].mode === "down-legacy", "9: 사용자가 고른 방식은 Ⓣ 재적용이 덮지 않음");
  // 적용 완료 문구 = 다트 방식 선택 칸 바로 옆(재단 알림 ci-ok · 변 선택 카드에만 뜨던 cardMsg 가 아니라) — DOM 이 없는 검사라 화면 문자열 계약만 본다 · 실제 표시는 브라우저 확인
  const CP = SRC["cutPrep.js"];
  ok(/view\.sideDartDone = sr\.ok \? \{ pid:/.test(CP) && /data-side-dart-done=/.test(CP) && /cut\.ui\.side-dart-done/.test(CP), "9: 적용 후 완료 문구를 다트 방식 선택 칸 옆(data-side-dart-done)에 그림");
  ok(["ko", "en", "ja"].every(l => /"cut\.ui\.side-dart-done": "[^"]+"/.test(fs.readFileSync(path.join(ROOT, "js", "locales", l + ".js"), "utf8"))), "9: 완료 문구 ko/en/ja 사전");
  const IP = buildT(false).P; IP.working.cutDart = { schema: 9, darts: {} };
  ok(!OC.applySideDart("front", "front-side-dart", IP).ok, "9: 깨진 다트 설정 = 적용 거부");
})();
process.on("exit", code => {
  console.log(`cutPlacketSleeveTCheck: ${PASS} pass, ${FAIL} fail`);
  if (FAIL) { console.log(fails.join("\n")); if (!code) process.exitCode = 1; }
});
