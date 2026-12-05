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


// ══════════════════════════════════════════════
// 2-B: js/checkBadge.js — 순수 함수 · 실제 엔진 원천(A/B) · 서명 캐시 · 디바운스(가짜 타이머) · 화면(가짜 DOM) · 정적
// ══════════════════════════════════════════════
const BADGE_SRC = fs.readFileSync(path.join(ROOT, "js", "checkBadge.js"), "utf8");
// 실제 세션의 window 를 그대로 받는 별도 컨텍스트(document 없음 → init 하지 않음 · compute 만)
function loadBadge(win, extra) {
  const ctx = Object.assign({ window: win, console: { log() {}, warn() {} }, Math, JSON, Object, Array, String, Number, RegExp, Error, setTimeout: () => 0, clearTimeout: () => {} }, extra || {});
  ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(BADGE_SRC, ctx, { filename: "checkBadge.js" });
  return win.checkBadge;
}
const hasBadge = fs.existsSync(path.join(ROOT, "js", "checkBadge.js"));

// ══ §E 순수 함수 — 경계값·동등 분할 ══
{
  const B = loadBadge({});
  const NS = [0, 1, 9, 10, 99, 100, 150], EXP = ["", "1", "9", "10", "99", "99+", "99+"];
  ok(J(NS.map(B.countText)) === J(EXP), "E1: 숫자 0/1/9/10/99/100/150 → 숨김·1·9·10·99·99+·99+");
  ok(B.countText(-1) === "" && B.countText(NaN) === "" && B.countText(undefined) === "", "E2: 음수·NaN·없음 → 숨김");
  const ACT = [[{ kind: "qty-none", pieceId: "front" }, "zoom"], [{ kind: "notch-held", pieceId: "back" }, "zoom"], [{ kind: "preflight-11", pieceId: "cuff" }, "zoom"], [{ kind: "back-half", pieceId: "back" }, "zoom"],
    [{ kind: "hole-side", pieceId: null }, "nopos"], [{ kind: "hole-skipped", pieceId: null }, "nopos"], [{ kind: "preflight-9", pieceId: null }, "nopos"], [{ kind: "preflight-14", pieceId: null }, "nopos"],
    [{ kind: "seam-orphans", pieceId: null }, "opencut"], [{ kind: "notch-orphans", pieceId: null }, "opencut"], [{ kind: "qty-stale", pieceId: null }, "opencut"], [{ kind: "grain-stale", pieceId: null }, "opencut"]];
  ok(ACT.every(([m, a]) => B.actOf(m) === a), "E3: 항목 종류별 누르기 동작(조각 있음=확대 · 위치 없음=없음 · 설정 남음=재단 화면) " + ACT.length + "종");
  ok(J(B.designFails(["no-bodice", "bodice-changed", "no-sleeve", "sleeve-bodice-mismatch", "no-collar", "pocket-invalid"])) === J(["bodice-changed", "sleeve-bodice-mismatch", "pocket-invalid"]), "E4: 디자인 fails 에서 «아직 안 함»(no-bodice·no-sleeve·no-collar)만 뺌");
  ok(J(B.PENDING_FAILS) === J(["no-bodice", "no-sleeve", "no-collar"]), "E5: 제외 목록 = 지시서 6-2(가) 그대로");
  ok(B.itemsOfFails(["no-sleeve", "buttons-invalid"]).map(x => x.act + ":" + x.fail).join() === "tab:buttons-invalid", "E6: A 항목 = 디자인 탭 이동");
  const pw = { working: { cutQty: { pieces: { cuff: 4 } } } };
  ok(B.sigOf(pw, "h1", "ko") === B.sigOf(pw, "h1", "ko") && B.sigOf(pw, "h1", "ko") !== B.sigOf(pw, "h1", "en") && B.sigOf(pw, "h1", "ko") !== B.sigOf(pw, "h2", "ko") && B.sigOf(pw, "h1", "ko") !== B.sigOf({ working: { cutQty: { pieces: { cuff: 3 } } } }, "h1", "ko"), "E7: 서명 = 완료본 hash + 언어 + 재단 설정 — 하나라도 바뀌면 달라짐");
}

// ══ §F 실제 엔진 원천 — 상태 전이(프로젝트 없음 → A → B → 설정 변경) · 규칙 한 벌(preflight 그대로) ══
{
  const S = makeSession(), B = loadBadge(S.W);
  ok(B.compute().source === "none" && B.state().count === 0, "F1: 프로젝트 없음 → 원천 없음(메뉴 숨김)");
  const P = start(S); setPlacket(S, 1.2, 1.2); S.BC.complete(P);
  const a1 = B.compute();
  ok(a1.source === "A" && B.state().calls === 0, "F2: Design 미완료 → A(designResult.check) · preflight 호출 0");
  const fa = S.DR.check(P).fails;
  ok(J(B.state().items.map(x => x.fail)) === J(B.designFails(fa)), "F3: A 항목 = designResult.check(proj).fails − 진행 중 (" + J(fa) + " → " + J(B.designFails(fa)) + ")");
  const ra = S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: cuffOf(S, null) }), done = ra && ra.ok && completeChain(S, P);
  ok(done, "F4: 대표 셔츠 Design 완료");
  B.compute(); const pre0 = S.W.cutPrint.preflight(P);
  ok(B.state().source === "B" && B.state().calls === 1, "F5: 완료 → B · preflight 1회");
  const texts = st => st.items.map(x => x.text);
  ok(J(texts(B.state())) === J(pre0.blockers.concat(pre0.attention, pre0.warnings)) && B.state().count === pre0.blockers.length + pre0.attention.length + pre0.warnings.length, "F6: 배지 글자·수 = preflight 그대로(" + B.state().count + "건)");
  B.compute(); B.compute();
  ok(B.state().calls === 1, "F7: 같은 서명 → preflight 다시 부르지 않음(캐시 적중)");
  S.CUT.setGrain("front", { angleDeg: 80 }, P); S.CUT.setQty("cuff", 4, P); P.working.cutGrain.pieces.front.sig = "n1-a-b";
  P.working.cutGrain.pieces.gone = { sig: "n1-a-b", angleDeg: 10 }; P.working.cutQty.pieces.gone = 2;
  B.compute(); const pre1 = S.W.cutPrint.preflight(P), st1 = B.state();
  ok(st1.calls === 2 && st1.count === 4, "F8: 재단 설정 변경 → 서명 무효 → preflight 1회 더 · 4건");
  ok(J(texts(st1)) === J(pre1.blockers.concat(pre1.attention, pre1.warnings)) && J(texts(st1).slice(pre1.blockers.length)) === J(pre1.attention.concat(pre1.warnings)), "F9: 확인할 것 순서 = 인쇄 패널 attention.concat(warnings) 그대로");
  ok(st1.items.map(x => x.act + ":" + (x.pieceId || "-")).join(" ") === "zoom:front zoom:front opencut:- opencut:-", "F10: 식서 보류(앞판 좌우) = 확대 · 남은 설정 = 재단 화면");
  const H = [P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(x => x && x.hash).join(","), G = J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() }));
  B.compute(); B.compute();
  ok(H === [P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(x => x && x.hash).join(",") && G === J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() })), "F11: 배지 계산은 완료본 hash·저장 그래프를 바꾸지 않음");
}

// ══ §G 디바운스·성능·예외 — 가짜 타이머 · 가짜 엔진(호출 횟수만 센다) ══
function fakeEnv(opt) {
  opt = opt || {};
  const T = { q: [], id: 0 }, calls = { pre: 0, check: 0 }, ELS = {};
  const setTimeout_ = (f, ms) => { const id = ++T.id; T.q.push({ id, f, ms }); return id; }, clearTimeout_ = id => { T.q = T.q.filter(x => x.id !== id); };
  const flush = () => { let n = 0; while (T.q.length && n++ < 50) { const x = T.q.shift(); x.f(); } };
  const mk = (tag) => { const e = { tagName: tag, children: [], attrs: {}, hidden: false, open: false, textContent: "", className: "", listeners: {},
    get firstChild() { return this.children[0] || null; }, appendChild(c) { this.children.push(c); c.parent = this; return c; }, removeChild(c) { this.children = this.children.filter(x => x !== c); },
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; }, removeAttribute(k) { delete this.attrs[k]; },
    addEventListener(k, f) { (this.listeners[k] = this.listeners[k] || []).push(f); }, contains(x) { for (let p = x; p; p = p.parent) if (p === this) return true; return false; },
    querySelector(sel) { return sel === ".chk-live" ? ELS.live : null; }, focus() { doc.activeElement = this; }, blur() { doc.activeElement = null; },
    closest(sel) { for (let p = this; p; p = p.parent) if (p.attrs && p.attrs["data-chk-i"] != null) return p; return null; } }; return e; };
  ["chkMenu", "chkSummary", "chkCount", "chkList", "chkFoot"].forEach(id => { ELS[id] = mk(id === "chkMenu" ? "details" : "div"); });
  ELS.live = mk("span"); ELS.chkMenu.appendChild(ELS.chkSummary); ELS.chkSummary.appendChild(ELS.chkCount); ELS.chkSummary.appendChild(ELS.live);
  ELS.chkMenu.appendChild(ELS.chkList); ELS.chkMenu.appendChild(ELS.chkFoot); ELS.chkMenu.hidden = true;
  const docL = {}, doc = { hidden: false, readyState: "complete", activeElement: null, documentElement: { getAttribute: () => opt.stage || "design" },
    getElementById: id => ELS[id] || null, createElement: mk, querySelector: () => opt.tabBtn || null, addEventListener(k, f) { (docL[k] = docL[k] || []).push(f); } };
  let n = opt.n == null ? 3 : opt.n, hash = "h1", state = opt.state || "ready", dragging = false, lang = "ko";
  const winL = {}, langCbs = [];
  const win = { t: (k, p) => k + (p ? J(p) : ""), i18n: { lang: () => lang, onChange: f => langCbs.push(f) }, addEventListener(k, f) { (winL[k] = winL[k] || []).push(f); },
    designWorkflow: { hasProject: () => opt.noProject ? false : true, current: () => ({ working: { cutQty: opt.qty || null } }) },
    designLineTool: { isEditDragging: () => dragging },
    cutPrep: { peek: () => ({ state, resultHash: hash }), uiText: s => s, FAIL_TEXT: { "bodice-changed": "BODICE" }, returnTabOf: () => "body", tabLabel: k => "TAB:" + k,
      focusPiece: id => (calls.focus = (calls.focus || 0) + 1, opt.focusFail ? { ok: false, reason: "R" } : { ok: true, piece: id }), isOpen: () => false, open: () => { calls.open = (calls.open || 0) + 1; return true; }, close() {} },
    cutPrint: { preflight: () => { calls.pre++; if (opt.throws) throw new Error("boom"); const a = Array.from({ length: n }, (_, i) => "a" + i); return { ok: true, blockers: [], attention: a, warnings: ["w0"], meta: a.map((_, i) => ({ list: "attention", index: i, kind: "qty-none", pieceId: "p" + i })).concat([{ list: "warnings", index: 0, kind: "seam-orphans", pieceId: null }]) }; } },
    designResult: { check: () => { calls.check++; return { fails: ["no-sleeve", "bodice-changed"] }; } } };
  if (!opt.noIdle) win.requestIdleCallback = (f) => setTimeout_(f, 0);
  const B = loadBadge(win, { document: doc, setTimeout: setTimeout_, clearTimeout: clearTimeout_, MutationObserver: undefined });
  return { B, T, flush, calls, ELS, doc, win, set: o => { if ("hash" in o) hash = o.hash; if ("state" in o) state = o.state; if ("dragging" in o) dragging = o.dragging; if ("lang" in o) { lang = o.lang; langCbs.forEach(f => f()); } if ("n" in o) n = o.n; }, docL, winL };
}
{
  const E = fakeEnv(); E.flush();
  ok(E.calls.pre === 1 && E.ELS.chkCount.textContent === "4" && !E.ELS.chkMenu.hidden, "G1: 시작 → 400ms 뒤 한 번 계산 · 배지 4");
  for (let i = 0; i < 50; i++) E.B.schedule();
  ok(E.T.q.length === 1 && E.T.q[0].ms === 400, "G2: 신호 50개 → 대기 타이머 1개(트레일링 400ms)");
  E.flush(); ok(E.calls.pre === 1, "G3: 서명 같음 → preflight 0회(캐시)");
  E.set({ dragging: true }); E.set({ hash: "h2" }); E.B.schedule(); const t0 = E.T.q.shift(); t0.f();
  ok(E.calls.pre === 1 && E.T.q.length === 1 && E.T.q[0].ms === 150, "G4: 선 끌기 중 → 계산 0회 · 150ms 뒤 다시 봄");
  E.set({ dragging: false }); E.flush(); ok(E.calls.pre === 2, "G5: 끌기 끝 → 1회");
  E.set({ lang: "en" }); E.flush(); ok(E.calls.pre === 3, "G6: 언어 변경 → 1회(글자가 언어를 따름)");
  E.doc.hidden = true; E.set({ hash: "h3" }); E.B.schedule(); E.flush(); ok(E.calls.pre === 3, "G7: 숨은 탭 → 0회");
  E.doc.hidden = false; (E.docL.visibilitychange || []).forEach(f => f()); E.flush(); ok(E.calls.pre === 4, "G8: 다시 보이면 1회");
  E.set({ n: 149, hash: "h4" }); E.B.schedule(); E.flush();
  ok(E.ELS.chkCount.textContent === "99+" && E.ELS.live.textContent === "chk.badge.aria" + J({ count: 150 }), "G9: 150건 → «99+» · 스크린 리더 문장은 실제 수(150)");
  const liveBefore = E.ELS.live.textContent; E.ELS.live.textContent = "x"; E.B.render(); ok(E.ELS.live.textContent === "x", "G10: 숫자가 그대로면 aria-live 영역을 다시 쓰지 않음");
  E.ELS.live.textContent = liveBefore;
}
for (const noIdle of [false, true]) {   // G15/G16: 대기 중인 idle(또는 타이머 대체) 예약 위에 연속 변경 → 최신 상태 한 번만 계산·표시
  const E = fakeEnv({ noIdle }), tag = noIdle ? "G16(타이머 대체)" : "G15(idle)"; E.flush();
  const pre0 = E.calls.pre, ren0 = E.B.state().renders;
  for (let k = 5; k < 10; k++) { E.set({ hash: "h" + k, n: k }); E.B.schedule(); const t = E.T.q.find(x => x.ms === 400); E.T.q = E.T.q.filter(x => x !== t); t.f(); }
  const goQ = E.T.q.filter(x => x.ms === 0).length, busy = E.ELS.chkMenu.attrs["aria-busy"];
  E.flush(); const st = E.B.state();
  ok(goQ === 1 && busy === "true" && E.calls.pre - pre0 === 1 && st.renders - ren0 === 1 && st.sig.indexOf("h9|") === 0 && E.ELS.chkCount.textContent === "10" && !st.busy && E.ELS.chkMenu.attrs["aria-busy"] === "false",
    tag + ": 연속 예약 5번 → 대기 계산 1개 · aria-busy 유지 · preflight 1회 · render 1회 · 최신 서명(h9)·배지 10 (실측 예약 " + goQ + " · 호출 " + (E.calls.pre - pre0) + " · 렌더 " + (st.renders - ren0) + ")");
  E.B.schedule(); E.flush(); ok(E.calls.pre - pre0 === 1 && E.B.state().renders - ren0 === 2, tag + ": 끝난 뒤 새 예약은 다시 걸림 · 같은 서명 → 캐시(preflight 0회)");
}
for (const noIdle of [false, true]) {   // G17~G20: 첫 400ms → 대기 콜백 · 두 번째 변경 → 새 400ms · 대기 콜백이 먼저 실행 → 남은 타이머가 또 그리면 안 됨
  const tag = noIdle ? "타이머 대체" : "idle";
  const prep = () => { const E = fakeEnv({ noIdle }); E.flush(); const pre0 = E.calls.pre, ren0 = E.B.state().renders;
    E.set({ hash: "h5", n: 5 }); E.B.schedule(); const t1 = E.T.q.find(x => x.ms === 400); E.T.q = E.T.q.filter(x => x !== t1); t1.f();
    E.set({ hash: "h6", n: 6 }); E.B.schedule();
    const goT = E.T.q.find(x => x.ms === 0); E.T.q = E.T.q.filter(x => x !== goT);
    return { E, pre0, ren0, goT, timers: E.T.q.map(x => x.ms).join(",") }; };
  { const { E, pre0, ren0, goT, timers } = prep(); goT.f(); E.flush(); const st = E.B.state();
    ok(timers === "400" && E.calls.pre - pre0 === 1 && st.renders - ren0 === 1 && st.sig.indexOf("h6|") === 0 && E.ELS.chkCount.textContent === "7" && E.ELS.chkMenu.attrs["aria-busy"] === "false",
      "G17(" + tag + "): 대기 콜백 먼저 → 최신(h6) 1회 계산·렌더 · 남은 400ms 타이머 흡수 (렌더 " + (st.renders - ren0) + ")");
    E.set({ hash: "h7", n: 7 }); E.B.schedule(); E.flush(); const s2 = E.B.state();
    ok(E.calls.pre - pre0 === 2 && s2.renders - ren0 === 2 && s2.sig.indexOf("h7|") === 0 && E.ELS.chkCount.textContent === "8", "G18(" + tag + "): 그 뒤 새 변경은 다시 1회 갱신(h7 · 배지 8)"); }
  { const { E, pre0, ren0, goT } = prep(); E.doc.hidden = true; goT.f(); E.flush();
    const hid = E.calls.pre - pre0 === 0 && E.B.state().renders - ren0 === 0 && E.T.q.length === 0;
    E.doc.hidden = false; (E.docL.visibilitychange || []).forEach(f => f()); E.flush(); const st = E.B.state();
    ok(hid && E.calls.pre - pre0 === 1 && st.renders - ren0 === 1 && st.sig.indexOf("h6|") === 0 && !st.busy, "G19(" + tag + "): 기다리는 사이 탭 숨김 → 계산 0 · 보이면 최신(h6) 1회"); }
  { const { E, pre0, ren0, goT } = prep(); E.set({ dragging: true }); goT.f();
    const q = E.T.q.map(x => x.ms).join(","), drag = E.calls.pre - pre0 === 0 && E.B.state().renders - ren0 === 0;
    E.set({ dragging: false }); E.flush(); const st = E.B.state();
    ok(drag && q === "150" && E.calls.pre - pre0 === 1 && st.renders - ren0 === 1 && st.sig.indexOf("h6|") === 0, "G20(" + tag + "): 기다리는 사이 선 끌기 → 계산 0 · 150ms 재시도 하나만(" + q + ") · 끝나면 최신(h6) 1회"); }
}
{
  const E = fakeEnv({ throws: true }); E.flush();
  ok(E.calls.pre === 1 && E.ELS.chkMenu.hidden && E.B.state().error, "G11: preflight 예외 → 배지 숨김 · 앱 계속(예외 밖으로 안 나감)");
  const E2 = fakeEnv({ noIdle: true }); E2.flush(); ok(E2.calls.pre === 1, "G12: requestIdleCallback 없으면 setTimeout 0 으로");
  const E3 = fakeEnv({ noProject: true }); E3.flush(); ok(E3.ELS.chkMenu.hidden && E3.calls.pre === 0 && E3.calls.check === 0, "G13: 프로젝트 없음 → 메뉴 숨김 · 계산 0");
  const E4 = fakeEnv({ state: "changed" }); E4.flush();
  const g4 = E4.ELS.chkList.children;
  ok(E4.calls.pre === 0 && E4.ELS.chkCount.textContent === "1" && g4[0].textContent === "chk.group.design" && g4[1].children[0].textContent === "BODICE" && g4[1].children[1].textContent === "TAB:body", "G14: 변경됨(A) → designResult 만 · 디자인 그룹 · 글자 FAIL_TEXT · 끝에 탭 이름");
  const E5 = fakeEnv({ n: 0 }); E5.flush();
  ok(E5.ELS.chkCount.textContent === "1" && E5.ELS.chkList.children[0].textContent === "chk.group.notes", "G15: 확인할 것 그룹 머리(B)");
  const E6 = fakeEnv({ state: "incomplete" }); E6.win.designResult.check = () => ({ fails: ["no-sleeve", "no-collar"] }); E6.B.schedule(); E6.flush();
  ok(E6.ELS.chkCount.hidden && E6.ELS.chkList.children.length === 1 && E6.ELS.chkList.children[0].textContent === "chk.state.pending", "G16: A 항목 0개 → 숫자 숨김 · «완료하면 점검이 시작돼요» 한 줄");
}
// ══ §H 항목 누르기 ══
{
  const E = fakeEnv(); E.flush(); E.ELS.chkMenu.open = true;
  const rows = E.ELS.chkList.children.filter(c => c.attrs["data-chk-i"] != null);
  ok(rows.length === 4 && rows.slice(0, 3).every(r => r.tagName === "button" && r.type === "button") && rows[3].tagName === "button", "H1: 조각 있는 항목·남은 설정은 버튼");
  const r0 = E.B.activate(0); ok(r0.ok && E.calls.focus === 1 && !E.ELS.chkMenu.open, "H2: 조각 항목 → focusPiece 1회 · 패널 닫힘");
  E.ELS.chkMenu.open = true; E.B.activate(3); ok(E.calls.open === 1 && !E.ELS.chkMenu.open, "H3: 남은 설정 → 재단 화면 열기만(확대 없음)");
  const F = fakeEnv({ focusFail: true }); F.flush(); F.ELS.chkMenu.open = true; const rf = F.B.activate(0);
  ok(!rf.ok && F.ELS.chkMenu.open && F.ELS.chkFoot.textContent === "chk.zoom.fail" + J({ reason: "R" }) && !F.ELS.chkFoot.hidden, "H4: 확대 실패 → 이유를 패널 아래 한 줄 · 패널 열어 둠");
  const N = fakeEnv(); N.win.cutPrint.preflight = () => ({ ok: true, blockers: [], attention: [], warnings: ["hs"], meta: [{ list: "warnings", index: 0, kind: "hole-side", pieceId: null }] }); N.B.schedule(); N.flush();
  const nr = N.ELS.chkList.children[1]; ok(nr.tagName === "div" && /is-static/.test(nr.className) && nr.children[1].textContent === "chk.item.nopos" && N.B.activate(0).inert, "H5: 위치 없는 항목 = 누를 수 없는 줄 + «위치 정보 없음» · 동작 없음");
  let clicked = 0; const tabBtn = { disabled: false, click() { clicked++; } };
  const A = fakeEnv({ state: "changed", tabBtn }); A.flush(); A.B.activate(0); ok(clicked === 1, "H6: 디자인 항목 → 해당 탭 버튼 click()");
  tabBtn.disabled = true; A.B.activate(0); ok(clicked === 1, "H7: 탭 버튼이 비활성이면 누르지 않음");
  const K = fakeEnv(); K.flush(); K.ELS.chkMenu.open = true; let stopped = false;
  (K.winL.keydown || []).forEach(f => f({ key: "Escape", stopPropagation() { stopped = true; } }));
  ok(!K.ELS.chkMenu.open && stopped && K.doc.activeElement === K.ELS.chkSummary, "H8: Esc → 닫힘 · 요약으로 포커스 · 재단 화면 Esc(뒤에 있는 것)로 번지지 않음");
  K.ELS.chkMenu.open = true; (K.docL.pointerdown || []).forEach(f => f({ target: {} })); ok(!K.ELS.chkMenu.open, "H9: 바깥 누르기 → 닫힘");
  K.ELS.chkMenu.open = true; (K.docL.pointerdown || []).forEach(f => f({ target: K.ELS.chkList })); ok(K.ELS.chkMenu.open, "H10: 패널 안 누르기 → 열린 채");
}

// ══ §I 정적 — 새 규칙 없음 · 마크업·CSS·토큰·사전 ══
{
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), css = fs.readFileSync(path.join(ROOT, "css", "apple.css"), "utf8");
  const code = BADGE_SRC.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  ok(!/note\.cut-print\.check-(?!title)|err\.cut-print\.preflight/.test(code) && !/["'][^"'\n]*(grain|notch)[^"'\n]*["']/i.test(code), "I1: checkBadge.js 에 점검 규칙 리터럴 없음(note.cut-print.check-* · preflight 키 · 식서·맞춤 표시 판정) — 규칙은 preflight 한 벌");
  const onb = fs.readFileSync(path.join(ROOT, "js", "onboardingStepper.js"), "utf8");
  ok(!/note\.cut-print\.check-|err\.cut-print\.preflight/.test(onb), "I2: 스테퍼 소스에도 점검 규칙 리터럴 없음");
  ok(/\.preflight\(proj\)/.test(code) && !/localStorage|sessionStorage|\.working\.[a-zA-Z]+\s*=|uiState/.test(code), "I3: preflight 를 실제로 부르고 · 저장소·저장값·uiState 에 쓰지 않음");
  ok(!/innerHTML/.test(code) && (code.match(/addEventListener\(/g) || []).length === 6, "I4: innerHTML 재생성 없음 · 리스너는 init 한 번(6곳: 목록 위임·toggle·바깥 누르기·Esc·visibility · 시작 대기 DOMContentLoaded)");
  const NEW = ["chkMenu", "chkSummary", "chkCount", "chkList", "chkFoot"], ids = (html.match(/ id="[^"]*"/g) || []).map(x => x.slice(5, -1));
  ok(NEW.every(id => ids.filter(x => x === id).length === 1) && new Set(ids).size === ids.length, "I5: 새 id 5개 한 번씩 · id 중복 없음");
  const mk = (html.match(/<details class="pop pop-right chk-pop" data-menu="check" id="chkMenu" hidden>[\s\S]*?<\/details>/) || [""])[0];
  ok(mk && !/\son[a-z]+="/.test(mk) && html.indexOf(mk) < html.indexOf('<button class="btn edit-history" onclick="undoEdit()"') && html.indexOf(mk) > html.indexOf('<div class="header-actions">'), "I6: 메뉴는 헤더 .header-actions 안 · 실행취소 앞 · inline 핸들러 없음 · 처음엔 hidden");
  ok(/data-i18n="note\.cut-print\.check-title"/.test(mk) && /aria-live="polite"/.test(mk), "I7: 라벨은 기존 키(note.cut-print.check-title) 재사용 · 숫자 변경 알림 영역");
  ok(V.tokenOk(html, "checkBadge.js") && V.pos(html, "checkBadge.js") > V.pos(html, "onboardingStepper.js") && V.tokenOk(html, "css/apple.css") && V.tokenOk(html, "js/locales/ko.js") && V.tokenOk(html, "i18n.js"), "I8: 새 <script> 는 스테퍼 뒤 · ?v= 토큰 유효(apple.css·ko.js·i18n.js 포함)");
  const a = css.indexOf("/* ── 검사 결과 배지"), b = css.indexOf("/* ── 검사 결과 배지 ── 끝 */"), blk = a >= 0 && b > a ? css.slice(a, b).replace(/\/\*[\s\S]*?\*\//g, "") : "";
  const ALLOWED = ["--ax-accent", "--ax-accent-soft", "--ax-green", "--ax-text", "--ax-text2", "--ax-text3", "--ax-toolbar", "--ax-hair", "--ax-shadow-float", "--ax-red", "--ax-group", "--ax-orange", "--ax-fill", "--ax-fill-hover", "--ax-sep"];
  const vars = [...new Set((blk.match(/var\((--[a-z0-9-]+)\)/g) || []).map(x => x.slice(4, -1)))];
  ok(blk.length > 200 && css.indexOf("/* ── 검사 결과 배지(UI") === css.lastIndexOf("/* ── 검사 결과 배지(UI") && css.indexOf("/* ── 검사 결과 배지 ── 끝 */") === css.lastIndexOf("/* ── 검사 결과 배지 ── 끝 */") && b < css.indexOf("/* ── 시작 안내 스테퍼("), "I9: 배지 스타일은 apple.css 한 블록(스테퍼 블록 바로 앞 — 스테퍼 하네스가 «스테퍼 = 파일 끝»을 잠금)");
  ok(!/(^|[;{\s])--[a-z0-9-]+\s*:/.test(blk) && !/#[0-9a-fA-F]{3,8}\b/.test(blk) && !/\b(rgba?|hsla?)\(/.test(blk) && vars.length > 0 && vars.every(v => ALLOWED.indexOf(v) >= 0), "I10: 새 변수·색 리터럴 0 · 토큰은 지시서 5절 것만 (" + vars.join(" ") + ")");
  ok(/\.chk-count\{[^}]*background:var\(--ax-red\);color:var\(--ax-group\)/.test(blk), "I11: 숫자 = 빨강 바탕 · --ax-group 글자");
  const KEYS = ["chk.badge.aria", "chk.group.blockers", "chk.group.notes", "chk.group.design", "chk.empty", "chk.state.pending", "chk.item.nopos", "chk.item.opencut", "chk.item.go", "chk.zoom.fail", "chk.busy"];
  const src3 = ["ko", "en", "ja"].map(l => fs.readFileSync(path.join(ROOT, "js", "locales", l + ".js"), "utf8"));
  ok(KEYS.every(k => src3.every(s => s.split('"' + k + '":').length === 2)) && src3[1].split('"chk.badge.aria_one":').length === 2 && src3[0].indexOf('"chk.badge.aria_one"') < 0 && src3[2].indexOf('"chk.badge.aria_one"') < 0, "I12: chk.* 11키 × ko/en/ja 한 번씩 · en 만 _one");
  ok(/"chk\.badge\.aria": "확인할 것 \{count\}건"/.test(src3[0]) && /"chk\.badge\.aria": "\{count\} things to check"/.test(src3[1]) && /"chk\.badge\.aria_one": "\{count\} thing to check"/.test(src3[1]) && /"chk\.badge\.aria": "確認すること \{count\}件"/.test(src3[2]), "I13: 배지 읽기 문장 = 지시서 7절 표 그대로");
  const blob = f => crypto.createHash("sha1").update(Buffer.concat([Buffer.from("blob " + fs.statSync(path.join(ROOT, f)).size + "\0"), fs.readFileSync(path.join(ROOT, f))])).digest("hex");
  ok(blob("css/style.css") === "e23995f3554de06f8db59e6257967c7e13caa626", "I14: css/style.css git 해시 = 기준선");
}

console.log("checkBadgeCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
