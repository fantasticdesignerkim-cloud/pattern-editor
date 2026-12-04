// ══════════════════════════════════════════════
// checkBadgeCheck.js — UI 파일럿 2 «검사 결과 배지»(2026-12-04)
//   2-A: cutPrint.preflight 의 meta(항목 → 종류·조각) 추가가 기존 결과를 바꾸지 않음 · cutPrep 공개 3개(focusPiece·returnTabOf·tabLabel)
//   실제 엔진 그대로(cutPrintCheck.js 와 같은 세션 준비 · 같은 대표 셔츠).
//   node test/harness/checkBadgeCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
const V = require("./versionHelper");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("checkBadgeCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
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
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "projectFile.js", "seamMatch.js", "seamAllowance.js", "cutPrep.js", "cutPrint.js"].concat(SLEEVE_EXTRA);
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
function completeChain(S, P) { const a = S.SC.complete(P).ok; const pl = setCollarM(S); const b = S.CC.complete(P).ok, c = S.DR.complete(P).ok; return a && pl.ok && b && c; }

const cuffOf = (S, vent) => { const c = JSON.parse(J(S.DCF.defaults())); if (vent) Object.assign(c.vent, vent); return c; };

// ── 위 세션 준비는 cutPrintCheck.js(§1 앞)와 같은 코드를 그대로 옮겼다(같은 실제 엔진 · 같은 대표 셔츠) ──
const crypto = require("crypto");
const sha = o => crypto.createHash("sha1").update(J(o)).digest("hex").slice(0, 16);
const pick = p => ({ ok: p.ok, blockers: p.blockers, warnings: p.warnings, attention: p.attention, rows: p.rows, pairing: p.pairing || null, resultHash: p.resultHash || null });
const kinds = p => p.meta.map(m => m.kind + ":" + (m.pieceId || "-") + (m.inst ? "/" + m.inst : "")).join(" ");
const metaOk = p => { const L = p.blockers.length + p.attention.length + p.warnings.length;
  return Array.isArray(p.meta) && p.meta.length === L && p.meta.every(m => (m.list === "blockers" || m.list === "attention" || m.list === "warnings") && typeof p[m.list][m.index] === "string" && typeof m.kind === "string")
    && new Set(p.meta.map(m => m.list + "#" + m.index)).size === L; };
function buildP() { const S = makeSession(), P = start(S); const a = setPlacket(S, 1.2, 1.2).ok && S.BC.complete(P).ok, ra = S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: cuffOf(S, null) }); return { S, P, ok: a && ra && ra.ok && completeChain(S, P) }; }
const PR = S0 => S0.W.cutPrint;

// ══ §A preflight meta — 기존 반환값은 변경 전(4bd9699 · ~/dorobo-pilot-logs/baseline/preflight-before.json)과 같고 meta 만 더해졌다 ══
{
  const r = buildP(), S = r.S, P = r.P;
  ok(r.ok, "A0: 대표 셔츠(여밈 1.2 · 소매 A · 커프스 · 칼라 M) Design 완료");
  // 변경 전 기준(pick 의 sha1 앞 16자) — 4개 시나리오는 baseline 을 만든 스크립트와 같은 조작 순서
  const BASE = { default: "febaa5d05e197e18", grain80_cuff4: "e273c4e6fa4e12a3", notch_held: "d787cac0c9b01aa1", grain_held_stale: "d0ac1d14e357a435" };
  const KINDS = { default: "", grain80_cuff4: "", notch_held: "notch-narrow:front", grain_held_stale: "grain-held-dashed:front/front grain-held-dashed:front/front~m qty-stale:- grain-stale:-" };
  const chk = (name, p) => {
    ok(sha(pick(p)) === BASE[name], "A1: " + name + " — blockers·warnings·attention·rows·pairing·resultHash 가 변경 전과 같음(깊은 비교 sha " + sha(pick(p)) + ")");
    ok(metaOk(p), "A2: " + name + " — meta 길이 = 세 배열 합(" + (p.meta ? p.meta.length : "없음") + ") · 각 meta 가 실제 문자열 자리를 가리킴 · 중복 없음");
    ok(kinds(p) === KINDS[name], "A3: " + name + " — meta 종류·조각 = «" + kinds(p) + "»");
  };
  chk("default", PR(S).preflight(P));
  S.CUT.setGrain("front", { angleDeg: 80 }, P); S.CUT.setQty("cuff", 4, P);
  chk("grain80_cuff4", PR(S).preflight(P));
  S.CUT.setGrain("front", { angleDeg: null, at: null }, P); S.CUT.setQty("cuff", null, P);
  { const keepN = J(P.working.cutNotches === undefined ? null : P.working.cutNotches), keepS = J(P.working.cutSpec === undefined ? null : P.working.cutSpec);
    S.CUT.addNotch("front", "side-seam", 10, P); S.CUT.setEdge("front", "side-seam", { widthCm: 0.3 }, P);
    const p = PR(S).preflight(P); chk("notch_held", p);
    const m0 = p.meta[0]; ok(m0.list === "attention" && m0.index === 0 && typeof m0.notchName === "string" && m0.notchName.length > 0, "A4: 맞춤 표시 보류 meta 에 너치 이름(" + m0.notchName + ")");
    const n0 = JSON.parse(keepN), s0 = JSON.parse(keepS); if (n0 === null) delete P.working.cutNotches; else P.working.cutNotches = n0; if (s0 === null) delete P.working.cutSpec; else P.working.cutSpec = s0; }
  { const keep = { g: J(P.working.cutGrain === undefined ? null : P.working.cutGrain), q: J(P.working.cutQty === undefined ? null : P.working.cutQty) };
    S.CUT.setGrain("front", { angleDeg: 80 }, P); S.CUT.setQty("cuff", 4, P); P.working.cutGrain.pieces.front.sig = "n1-a-b";
    P.working.cutGrain.pieces.gone = { sig: "n1-a-b", angleDeg: 10 }; P.working.cutQty.pieces.gone = 2;
    const p = PR(S).preflight(P); chk("grain_held_stale", p);
    // 화면 배지 순서(blockers → attention → warnings)로 meta 를 펼치면 인쇄 패널 «확인할 것»(attention.concat(warnings))과 같은 순서
    const ord = { blockers: 0, attention: 1, warnings: 2 }, seq = p.meta.slice().sort((a, b) => ord[a.list] - ord[b.list] || a.index - b.index).map(m => p[m.list][m.index]);
    ok(J(seq) === J(p.blockers.concat(p.attention, p.warnings)) && J(seq.slice(p.blockers.length)) === J(p.attention.concat(p.warnings)), "A5: meta 순서로 펼친 글자 = 인쇄 패널 «확인할 것» 순서 그대로");
    const g0 = JSON.parse(keep.g), q0 = JSON.parse(keep.q); if (g0 === null) delete P.working.cutGrain; else P.working.cutGrain = g0; if (q0 === null) delete P.working.cutQty; else P.working.cutQty = q0; }
  ok(sha(pick(PR(S).preflight(P))) === BASE.default, "A6: 되돌린 뒤 다시 기본과 같음(meta 추가가 상태를 남기지 않음)");
  const H0 = [P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(x => x && x.hash).join(","), G0 = J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() }));
  const p1 = PR(S).preflight(P), p2 = PR(S).preflight(P);
  ok(J(p1.meta) === J(p2.meta) && p1.meta !== p2.meta, "A7: 같은 입력 → 같은 meta · 호출마다 새 배열(공유 상태 없음)");
  ok([P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(x => x && x.hash).join(",") === H0 && J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() })) === G0, "A8: preflight 반복 호출 후 완료본 hash·저장 그래프 불변");
}

// ══ §B 막는 문제 경로의 meta ══
{
  const S = makeSession(), P = start(S); S.BC.complete(P);   // 몸판만 완료 — Design 형상 미완료
  const p = PR(S).preflight(P);
  ok(!p.ok && p.blockers.length === 1 && p.meta.length === 1 && p.meta[0].list === "blockers" && p.meta[0].index === 0 && p.meta[0].kind === "preflight-2" && p.meta[0].pieceId === null, "B1: Design 미완료 → 막는 문제 1건 · meta preflight-2 · 조각 없음");
  ok(p.attention.length === 0 && p.warnings.length === 0 && metaOk(p), "B2: 미완료 경로도 meta 길이 = 항목 수");
}

// ══ §C 정적 — 기존 잠금 유지 · 인쇄/DXF 가 meta 를 읽지 않음 · 새 규칙 없음 ══
{
  const src = fs.readFileSync(path.join(ROOT, "js", "cutPrint.js"), "utf8"), pf = (src.match(/function preflight\(proj\) \{[\s\S]*?\n  \}\n/) || [""])[0];
  ok((pf.match(/(warnings|attention)\.push\(/g) || []).length === 13 && (pf.match(/(warnings|attention)\.push\((row\.grain\.shown \? )?t\("note\.cut-print\.check-/g) || []).length === 13, "C1: cutPrintCheck 2b 잠금 그대로(알림 push 13개 · 전부 t(\"note.cut-print.check-…\")");
  const pushLines = pf.split("\n").filter(l => /out\.(blockers|warnings|attention)\.push\(/.test(l));
  ok(pushLines.length > 0 && pushLines.every(l => (l.match(/out\.(blockers|warnings|attention)\.push\(/g) || []).length === (l.match(/\btag\("/g) || []).length), "C2: push 가 있는 줄마다 tag 가 같은 수(" + pushLines.length + "줄)");
  ok((pf.match(/\btag\("/g) || []).length === 26, "C3: tag 26곳 = 막는 문제 13 + 알림 13");
  const rest = src.replace(pf, "");
  ok(!/\bpre\.meta\b|\bout\.meta\b|\.meta\.push\(/.test(rest), "C4: preflight 밖(build·인쇄 HTML·패널)은 meta 를 읽지 않음 → 인쇄·DXF 바이트 불변의 근거");
  ok(/tag\("warnings", "hole-side"\);/.test(pf), "C5: hole-side 는 조각 id 를 붙이지 않음(문장이 «착용자 오른앞판» 전체 — 위치 없는 항목)");
}

// ══ §D cutPrep 공개 추가 3개 — 읽기·화면 이동만 ══
{
  const S = makeSession(), C = S.CUT, src = fs.readFileSync(path.join(ROOT, "js", "cutPrep.js"), "utf8");
  ok(typeof C.focusPiece === "function" && typeof C.returnTabOf === "function" && typeof C.tabLabel === "function", "D1: focusPiece · returnTabOf · tabLabel 공개");
  const r0 = C.focusPiece("front"); ok(r0 && r0.ok === false, "D2: DOM 이 없으면(Node) focusPiece 는 아무것도 하지 않고 {ok:false}");
  const T = {}; Object.keys(C.FAIL_TEXT).forEach(k => { T[k] = C.returnTabOf(k); });
  const EXP = { "no-project": "collar", "no-module": "collar", "no-bodice": "body", "bodice-changed": "body", "no-sleeve": "sleeve", "sleeve-changed": "sleeve", "sleeve-bodice-mismatch": "sleeve", "sleeve-source-mismatch": "sleeve",
    "no-collar": "collar", "collar-changed": "collar", "collar-bodice-mismatch": "collar", "collar-source-mismatch": "collar", "collar-sleeve-order": "collar", "cut-invalid-on-final-bodice": "body", "pocket-invalid": "detail", "buttons-invalid": "body" };
  ok(J(T) === J(EXP), "D3: returnTabOf 표(FAIL_TEXT " + Object.keys(T).length + "종) = " + J(T));
  ok(J(["body", "sleeve", "collar", "detail"].map(C.tabLabel)) === J(["몸판", "소매", "칼라", "디테일"]), "D4: tabLabel(ko) = 화면 탭 이름(몸판·소매·칼라·디테일 — 기존 키 canvas.main.mode-*·note.cut-prep.tab-collar·inspector.design-subtabs.button-3)");
  const fp = (src.match(/function focusPiece\(pid\) \{[\s\S]*?\n  \}\n/) || [""])[0];
  ok(/if \(!view\.open && !openView\(\)\)/.test(fp) && /if \(view\.sel !== id\) select\(id\);/.test(fp) && /b\.click\(\);/.test(fp) && !/fitSel\(\)/.test(fp) && (src.match(/fitSel\(\)/g) || []).length === 2 && /var id = baseOf\(pid\);/.test(fp), "D5: focusPiece = 닫혀 있으면 열기(거부 시 ok:false) · 이미 선택된 조각은 다시 select 하지 않음(토글 해제 함정) · 쌍(~m)은 기본 id · 확대는 기존 «조각 보기» 단추 한 길로(fitSel() 은 정의+단추 2곳 그대로 — cutLayoutCheck §6)");
  ok(!/working\.|resultHash|commit|save|localStorage/.test(fp), "D6: focusPiece 는 저장값·hash·저장소를 건드리지 않음");
}


console.log("checkBadgeCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
