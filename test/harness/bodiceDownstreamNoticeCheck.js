// bodiceDownstreamNoticeCheck.js — 몸판 탭 «지금 몸판을 바꾸면 소매·칼라·디자인을 다시 완료해야 합니다» 안내(표시 전용 · 2026-12-21)
//   node test/harness/bodiceDownstreamNoticeCheck.js
//   규칙: 몸판 완료·변경 없음 + 뒤 단계(소매·칼라·디자인) 중 하나라도 완료·유효 → 한 줄 표시. 아니면 숨김.
//   표시만 — 완료 게이트·hash·저장·재단 출력 무변경. ui.js 의 실제 함수 본문을 소스에서 뽑아 vm 으로 실행한다.
//   실제 엔진 세션 준비는 checkBadgeCheck.js 와 같다(같은 대표 셔츠).
"use strict";
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("bodiceDownstreamNoticeCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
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
  "designPlacket.js", "designBody.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "designDoneMarks.js", "projectFile.js", "seamMatch.js", "seamAllowance.js", "cutPrep.js", "cutPrint.js"]
  .filter(f => fs.existsSync(path.join(ROOT, "js", f))).concat(SLEEVE_EXTRA);
const SRC = {}; FILES.forEach(f => { SRC[f] = fs.readFileSync(path.join(ROOT, "js", f), "utf8"); });

function makeSession() {
  const ELS = {};
  const el = id => { if (!ELS[id]) ELS[id] = { id, textContent: "", value: "", disabled: false, hidden: false, title: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; } }; return ELS[id]; };
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {},
    c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, querySelectorAll: () => [], querySelector: () => null },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: el, addEventListener() {} } };
  sb.globalThis = sb; vm.createContext(sb);
  sb.window.isDesignStageActive = () => true; sb.window.addEventListener = () => {}; sb.window.refreshDesignResultUI = () => {};
  sb.captureBlockSnapshot = () => SNAPSHOT();
  FILES.forEach(f => vm.runInContext(SRC[f], sb, { filename: f }));
  const W = sb.window; W.designLineQuickBar = { sync() {} };
  const S = { W, BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, SC: W.sleeveCheckpoint, DPL: W.designPlacket,
    DC: W.designCollar, CP: W.collarPresets, CC: W.collarCheckpoint, DR: W.designResult, DLy: W.designLayout, PF: W.projectFile, DM: W.designDoneMarks, SA: W.designSleeveA, DCF: W.designCuff };
  S.P = () => S.DW.current();
  W.projectSessionUI = { snapshot: () => ({ stage: "design", subtab: "collar" }), unfinished: () => [], afterRestore() {} };
  return S;
}
const presetOf = (S, sym) => { for (const f of S.BP.families()) for (const v of f.variants) if (v.symbol === sym && v.presetId) return v.presetId; return null; };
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
const cuffOf = S => JSON.parse(J(S.DCF.defaults()));

// ── ui.js 실제 함수(소스에서 추출 · 제품 코드와 같은 본문) ──
const UI_SRC = fs.readFileSync(path.join(ROOT, "js", "ui.js"), "utf8");
const cut = (from, to) => { const a = UI_SRC.indexOf(from), b = UI_SRC.indexOf(to, a); return (a >= 0 && b > a) ? UI_SRC.slice(a, b) : ""; };
const SRC_FN = cut("  function bodiceDownstreamNoticeShown(", "  // refresh 에서 읽기 전용");
const SRC_UPD = cut("  function updateDesignResultUI(", "  function onCompleteDesign(");
// 3단계(상태 줄 간소화 · 2026-12-22): 안내는 ui.js brief(짧은 줄 + «자세히») 로 쓴다 — 같은 본문을 함께 싣는다.
const SRC_BRIEF = cut("  function brief(", "\n");
ok(/function bodiceDownstreamNoticeShown\(/.test(SRC_FN) && /function syncBodiceDownstreamNote\(/.test(SRC_FN), "0: ui.js 에 bodiceDownstreamNoticeShown · syncBodiceDownstreamNote 가 있다");

// DOM 모의(note 줄 + 부모에 형제 삽입)
function makeDom() {
  const kids = [];
  const mk = id => ({ id, className: "", textContent: "", hidden: false, attrs: {}, parentNode: null, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k]; } });
  const parent = { children: kids, insertBefore(n, ref) { n.parentNode = parent; const i = ref ? kids.indexOf(ref) : -1; if (i < 0) kids.push(n); else kids.splice(i, 0, n); return n; } };
  const status = mk("designBodiceStatusNote"); status.parentNode = parent; kids.push(status, mk("after"));
  Object.defineProperty(status, "nextSibling", { get() { return kids[kids.indexOf(status) + 1] || null; } });
  const byId = { designBodiceStatusNote: status };
  return { kids, status, byId, document: { getElementById: id => kids.find(k => k.id === id) || null, createElement: () => mk("") } };
}
const KEY = "note.ui.bodice-downstream-notice";
function loadFns(dom, briefLog) {
  const I = { msg: k => "§" + k + "§", show: (el, m) => { el.textContent = String(m); }, lazy: f => f, cat: () => "" };
  // briefLog 를 주면 i18n.brief 가 있는 화면(짧은 줄 + «자세히»), 없으면 brief 없는 i18n(긴 문장 그대로 — 기존 기대값)
  if (briefLog) I.brief = (el, s, l, tone) => { briefLog.push({ id: el.id, s: String(s), l: String(l), tone: tone || null }); el.textContent = String(s) + String(l); };
  const sb = { window: {}, document: dom.document, Object, Array, JSON, Math, String, Number, i18n: I };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(SRC_BRIEF + "\n" + SRC_FN.replace(/  function bodiceStatusView[\s\S]*?\n  }\n/, "") + "\nthis.__show = bodiceDownstreamNoticeShown; this.__sync = syncBodiceDownstreamNote;", sb, { filename: "ui.js#downstream" });
  return { SHOW: sb.__show, SYNC: sb.__sync };
}
let SHOW = () => null, SYNC = () => {}, DOM = makeDom();
if (SRC_FN) { try { const f = loadFns(DOM); SHOW = f.SHOW; SYNC = f.SYNC; } catch (e) { ok(false, "0: 추출 함수 실행 실패 — " + e.message); } }

// ══ b/a 순수 조합 ══
{
  const st = (b, s, c) => ({ bodice: b, sleeve: s, collar: c });
  const T = (s, d, n) => ok(SHOW(s, d) === true, "a: 표시 — " + n), F = (s, d, n) => ok(SHOW(s, d) === false, "b: 숨김 — " + n);
  T(st("done", "done", null), false, "몸판+소매 완료");
  T(st("done", null, "done"), false, "몸판+칼라 완료");
  T(st("done", null, null), true, "몸판+디자인 완료");
  T(st("done", "done", "done"), true, "모두 완료");
  F(st(null, null, null), false, "아무것도 완료 안 됨");
  F(st("done", null, null), false, "몸판만 완료");
  F(st("done", "changed", null), false, "소매가 무효(changed)");
  F(st("done", "changed", "changed"), false, "소매·칼라 모두 무효");
  F(st("changed", "done", "done"), true, "몸판이 완료본과 달라짐(변경됨 문구가 대신)");
  F(st(null, "done", "done"), true, "몸판 완료본 없음");
  F(null, true, "state 없음(null)");
  F(undefined, true, "state 없음(undefined)");
  ok(typeof SHOW(st("done", "done", null), false) === "boolean", "a: 반환은 boolean");
}

// ══ DOM 동작(helper) ══
{
  const dom = makeDom(), f = loadFns2(dom);
  function loadFns2(d) { return SRC_FN ? loadFns(d) : { SHOW, SYNC }; }
  if (SRC_FN) {
    f.SYNC(false);
    ok(!dom.kids.some(k => k.id === "designBodiceDownstreamNote"), "b: 숨길 때 요소를 만들지 않는다");
    f.SYNC(true);
    const n = dom.kids.find(k => k.id === "designBodiceDownstreamNote");
    ok(n && dom.kids.indexOf(n) === dom.kids.indexOf(dom.status) + 1 && n.hidden === false && n.textContent === "§" + KEY + "§" && n.className === "row note" && n.attrs["aria-live"] === "polite", "a: 표시 = 몸판 상태 줄 바로 뒤 · class row note · aria-live polite · 문구 키");
    f.SYNC(true); ok(dom.kids.filter(k => k.id === "designBodiceDownstreamNote").length === 1, "a: 반복 호출해도 한 줄");
    f.SYNC(false);
    ok(n && n.hidden === true && n.textContent === "", "b: 숨김 = hidden · 빈 문구(:empty 로 CSS 도 숨김)");
    f.SYNC(true); ok(n && n.hidden === false && n.textContent !== "", "a: 다시 표시");
    const d2 = { kids: [], document: { getElementById: () => null, createElement: () => ({}) } };
    let thrown = false; try { loadFns(d2).SYNC(true); loadFns(d2).SYNC(false); } catch (e) { thrown = true; }
    ok(!thrown, "0: 몸판 상태 줄이 없으면 아무것도 하지 않는다(예외 없음)");
  } else ok(false, "a: DOM 동작 검사 불가(함수 없음)");
}

// ══ 실제 엔진 시나리오 ══
{
  const S = makeSession(), P = start(S);
  const stateOfNow = () => S.DM.stateOf(S.DR.check(S.P()));
  const shown = () => SHOW(stateOfNow(), !!(S.DR.latest(S.P()) && !S.DR.isCurrentDesignChanged(S.P())));
  const bytes = () => J(S.PF.encodeGraph({ block: S.BW.latest(), project: S.P() }));
  ok(setPlacket(S, 1.2, 1.2).ok, "e0: 여밈 1.2/1.2");
  ok(SRC_FN ? shown() === false : false, "b: 아무것도 완료 안 됨 → 숨김");
  ok(S.BC.complete(P).ok, "e1: 몸판 완료");
  ok(SRC_FN ? shown() === false : false, "b: 몸판만 완료 → 숨김");
  const ra = S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: cuffOf(S) });
  ok(ra && ra.ok && S.SC.complete(P).ok, "e2: 소매 완료");
  const s2 = stateOfNow();
  ok(s2.bodice === "done" && s2.sleeve === "done" && (SRC_FN ? shown() === true : false), "a: 몸판+소매 완료 → 표시");
  const pl = setCollarM(S);
  ok(pl.ok && S.CC.complete(P).ok, "e3: 칼라 완료");
  ok(stateOfNow().collar === "done" && (SRC_FN ? shown() === true : false), "a: 몸판+소매+칼라 → 표시");
  ok(S.DR.complete(P).ok, "e4: 디자인 완료");
  ok(SRC_FN ? shown() === true : false, "a: 모두 완료 → 표시");
  // 저장 바이트: 표시 판정·DOM 갱신이 저장 그래프·hash 를 바꾸지 않는다
  const H0 = [P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(x => x && x.hash).join(","), G0 = bytes();
  if (SRC_FN) { const dm = makeDom(), ff = loadFns(dm); ff.SYNC(true); ff.SYNC(false); ff.SYNC(true); shown(); }
  ok([P.working.bodiceResult, P.working.sleeveResult, P.working.collarResult, P.working.designResult].map(x => x && x.hash).join(",") === H0 && bytes() === G0, "d: 표시 판정·갱신 전후 저장 그래프·완료 hash 바이트 동일");
  ok(G0.indexOf("다시 완료해야 합니다") < 0 && G0.indexOf(KEY) < 0 && G0.indexOf("bodice-downstream") < 0, "d: 저장 데이터에 안내 문구·키가 없다");

  // 몸판을 바꾼다(여밈 값 변경) → 몸판 «변경됨» · 뒤 단계 무효 → 숨김
  ok(setPlacket(S, 1.5, 1.2).ok && S.BC.isCurrentBodiceChanged(P), "e5: 완료 뒤 몸판 수정 = 변경됨");
  const s3 = stateOfNow();
  ok(s3.bodice === "changed" && (SRC_FN ? shown() === false : false), "b: 몸판 변경됨 → 숨김(변경됨 문구가 대신) · state=" + J(s3));
  // 몸판만 다시 완료 → 뒤 단계는 아직 무효 → 숨김
  ok(S.BC.complete(P).ok, "e6: 몸판 재완료");
  const s4 = stateOfNow();
  ok(s4.bodice === "done" && s4.sleeve !== "done" && s4.collar !== "done" && (SRC_FN ? shown() === false : false), "b: 몸판 재완료·뒤 단계 미재완료 → 숨김 · state=" + J(s4));
  // 소매 다시 완료 → 표시
  const rb = S.W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: cuffOf(S) });
  ok(rb && rb.ok && S.SC.complete(P).ok, "e7: 소매 재완료");
  ok(stateOfNow().sleeve === "done" && (SRC_FN ? shown() === true : false), "a: 뒤 단계 재완료 → 다시 표시");
}

// ══ 정적 ══
{
  ok(/function updateDesignResultUI\(/.test(SRC_UPD) && /syncBodiceDownstreamNote\(/.test(SRC_UPD), "c: updateDesignResultUI 가 syncBodiceDownstreamNote 를 호출한다");
  const early = (SRC_UPD.match(/if \(!project \|\| !window\.designResult\) \{[^\n]*\}/) || [""])[0];
  ok(/syncBodiceDownstreamNote\(false\)/.test(early), "c: 조기 반환(프로젝트·designResult 없음)에서 숨긴다");
  ok(/window\.designDoneMarks\s*\?/.test(SRC_UPD) || /window\.designDoneMarks\s*&&/.test(SRC_UPD), "c: designDoneMarks 가 없으면 false");
  const KO = fs.readFileSync(path.join(ROOT, "js", "locales", "ko.js"), "utf8");
  const has = f => new RegExp('"' + KEY.replace(/\./g, "\\.") + '":\\s*"[^"]+"').test(fs.readFileSync(path.join(ROOT, "js", "locales", f), "utf8"));
  ok(has("ko.js") && has("en.js") && has("ja.js"), "c: 문구 키가 ko·en·ja 에 모두 있다");
  ok(KO.indexOf('"' + KEY + '": "지금 몸판을 바꾸면 소매·칼라·디자인을 다시 완료해야 합니다"') >= 0, "c: ko 문구가 정확히 일치한다");
}

// ══ e: 상태 줄 간소화(3단계) — 접혀도 보이는 짧은 줄이 재완료 경고이고, 기존 문장은 «자세히» 에 그대로 ══
{
  ok(/function brief\(/.test(SRC_BRIEF), "e: ui.js 에 brief(짧은 줄 + 자세히) 가 있다");
  if (SRC_FN && SRC_BRIEF) {
    const log = [], dm = makeDom(), f = loadFns(dm, log);
    f.SYNC(true);
    const last = log[log.length - 1] || {};
    ok(last.id === "designBodiceDownstreamNote" && last.s === "§note.brief.downstream§" && last.l === "§" + KEY + "§" && last.tone === "warn", "e: 표시 = 짧은 줄 «재완료 경고»(주황) + 자세히 = 기존 문장 (" + JSON.stringify(last) + ")");
    f.SYNC(false);
    const off = log[log.length - 1] || {};
    ok(off.s === "" && off.l === "", "e: 숨김 = 짧은 줄·자세히 모두 비움");
  }
  ["ko.js", "en.js", "ja.js"].forEach(file => ok(/"note\.brief\.downstream":\s*"[^"]+"/.test(fs.readFileSync(path.join(ROOT, "js", "locales", file), "utf8")), "e: " + file + " 에 짧은 경고 문구"));
  const KO2 = fs.readFileSync(path.join(ROOT, "js", "locales", "ko.js"), "utf8");
  ok(/"note\.brief\.downstream":\s*"[^"]*다시 완료[^"]*"/.test(KO2), "e: ko 짧은 줄도 «다시 완료» 를 말한다");
}

console.log("══════════════════════════════════════════════");
fails.forEach(f => console.log("  ✗ " + f));
console.log("bodiceDownstreamNoticeCheck: " + PASS + " PASS / " + FAIL + " FAIL");
process.exitCode = FAIL ? 1 : 0;
