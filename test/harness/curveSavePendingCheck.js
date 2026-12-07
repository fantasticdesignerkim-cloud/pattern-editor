// ══════════════════════════════════════════════
// curveSavePendingCheck.js — 원형 곡선 편집의 250ms 예약 자동저장 전 떠나기 보호 (2026-12-07)
//   실제 state.js(markAutoSave·serializeEditState) · storage.js(autoSaveCurveData → localStorage 두 키) ·
//   render.js 곡선 손잡이 연결 블록(저장 추적 wrap · curveAutoSaveGuard) · projectFile.js(beforeunload)를 vm 에서 그대로 돌린다.
//   타이머는 손으로 넘긴다(tick). localStorage 는 메모리 가짜(실제 사용자 origin 무관).
//   §1 재현: 놓은 편집 → 250ms 전에 «새로고침»(타이머 소멸) = 저장소엔 직전 곡선 → 이 구간을 경고로 막는다
//   §2 정상 저장(250ms 경과) 뒤 = 경고 없음 · §3 움직임 없는 편집(같은 곡선 mouseup) = 경고 없음
//   §4 취소(예약 저장 지움 · 시작 곡선 복원) = 경고 없음 · §5 저장 실패 = 경고 유지(성공으로 치지 않음) → 다음 성공 저장 뒤 해제
//   §6 beforeunload 는 판정만 — 저장소에 아무것도 쓰지 않고 예약 타이머도 건드리지 않는다
//   node test/harness/curveSavePendingCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const JS = path.join(__dirname, "..", "..", "js");
const KV = "armhole_data_kv";

function setup() {
  // 손으로 넘기는 타이머
  let now = 0, seq = 0; const timers = new Map();
  const setTimeout_ = (f, ms) => { const id = ++seq; timers.set(id, { f, at: now + (ms || 0) }); return id; };
  const clearTimeout_ = id => { timers.delete(id); };
  const tick = ms => { now += ms; for (const [id, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) if (t.at <= now && timers.has(id)) { timers.delete(id); t.f(); } };
  // 메모리 localStorage(쓰기 실패 스위치)
  const mem = {}; let writes = 0, failWrites = false;
  const localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { if (failWrites) { const e = new Error("QuotaExceededError"); e.name = "QuotaExceededError"; throw e; } writes++; mem[k] = String(v); }, removeItem: k => { delete mem[k]; }, key: i => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  const els = {}, inputs = { inpB: "83", inpW: "64", inpBL: "38", inpSL: "52", inpHem: "30", inpCapAdj: "3", inpDart: "12.5", selCapFormula: "culture" };
  const el = id => els[id] || (els[id] = { id, value: id in inputs ? inputs[id] : "", textContent: "", style: {}, hidden: false, disabled: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, addEventListener() {}, classList: { add() {}, remove() {}, toggle() {} } });
  const docH = {};
  const document = { readyState: "loading", getElementById: el, createElementNS: () => ({ setAttribute() {}, appendChild() {} }), createElement: () => el("_tmp"), querySelector: () => null, querySelectorAll: () => [], addEventListener: (t, f) => { (docH[t] = docH[t] || []).push(f); } };
  const winH = {}, alerts = [];
  const sb = { document, localStorage, console: { log() {}, warn() {}, error() {} }, setTimeout: setTimeout_, clearTimeout: clearTimeout_, Math, JSON, Object, Array, Map, Set, Date, Number, String, Error, Promise, isFinite, structuredClone,
    alert: m => alerts.push(m), render() {} };
  sb.window = sb; sb.globalThis = sb; sb.addEventListener = (t, f) => { (winH[t] = winH[t] || []).push(f); };
  sb.svg = { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {}, querySelectorAll: () => [] };
  vm.createContext(sb);
  vm.runInContext(fs.readFileSync(path.join(JS, "state.js"), "utf8"), sb, { filename: "state.js" });
  vm.runInContext(fs.readFileSync(path.join(JS, "storage.js"), "utf8"), sb, { filename: "storage.js" });
  // render.js 의 곡선 손잡이 연결 블록만(render() 본체·SVG 그리기는 필요 없다)
  const rsrc = fs.readFileSync(path.join(JS, "render.js"), "utf8"), blk = (rsrc.match(/\/\/ ── 곡선 손잡이 터치·펜 연결[\s\S]*$/) || [""])[0];
  ok(blk.length > 500, "0: render.js 곡선 손잡이 연결 블록 찾음");
  vm.runInContext(blk, sb, { filename: "render.js#bridge" });
  // init.js 의 편집 mouseup 훅과 같은 동작(보호 파일 — 소스를 고치지 않고 같은 호출만 흉내): 편집 모드면 markAutoSave()
  const mouseup = () => vm.runInContext("if (state.armEditMode || state.neckEditMode || state.sleeveEditMode) markAutoSave();", sb);
  // 시작 곡선(init 의 복원·generatePattern 결과 자리)
  vm.runInContext("state.armH = { a1:{x:1,y:1}, a2:{x:2,y:2}, a3:{x:3,y:3}, h0:{x:0,y:0}, h1a:{x:16.184,y:5}, h1b:{x:1,y:1}, h2a:{x:1,y:1}, h2b:{x:1,y:1}, h3a:{x:1,y:1}, h3b:{x:1,y:1}, h4:{x:1,y:1} };", sb);
  vm.runInContext(fs.readFileSync(path.join(JS, "projectFile.js"), "utf8"), sb, { filename: "projectFile.js" });
  document.readyState = "interactive"; (docH.DOMContentLoaded || []).forEach(f => f());
  const unload = () => { let pd = 0; const ev = { preventDefault() { pd++; }, returnValue: undefined }; (winH.beforeunload || []).forEach(f => f(ev)); return pd > 0 && ev.returnValue === ""; };
  const kvX = () => { const kv = JSON.parse(mem[KV] || "{}"), e = kv["83-64-38"]; return e && e.handles ? e.handles.h1a.x : null; };
  const edit = x => { vm.runInContext("state.armEditMode = true; pushUndoSnapshot(); state.armH.h1a.x = " + x + ";", sb); mouseup(); };
  return { sb, tick, unload, kvX, edit, mouseup, pending: () => timers.size, writes: () => writes, setFail: v => { failWrites = v; }, alerts, guard: () => sb.curveAutoSaveGuard };
}

// §1 재현 + 보호
{ const T = setup();
  ok(!!T.guard() && T.guard().unsaved() === false && !T.unload(), "1: 시작 = 경고 없음");
  T.edit(16.684); T.tick(250);
  ok(T.kvX() === 16.684 && !T.unload(), "1: 첫 편집 → 250ms 뒤 실제 저장(kv) · 경고 없음");
  T.edit(18.184);
  ok(T.kvX() === 16.684 && T.pending() === 1, "1: 놓은 직후(250ms 전) = 저장소엔 직전 곡선 16.684 · 예약 1건(새로고침하면 타이머와 함께 사라짐 = 재현)");
  ok(T.unload(), "1: 그 구간에 떠나기 = 경고");
  T.tick(249); ok(T.unload(), "1: 249ms = 아직 경고");
  T.tick(1); ok(T.kvX() === 18.184 && !T.unload(), "1: 250ms 정상 저장 → 18.184 저장 · 경고 없음"); }
// §3 움직임 없는 편집
{ const T = setup(); T.edit(16.184);
  ok(T.pending() === 1 && !T.unload(), "3: 곡선이 그대로인 mouseup(예약은 있음) = 경고 없음");
  T.tick(250); T.edit(17); T.tick(250); T.edit(17);
  ok(T.pending() === 1 && !T.unload(), "3: 저장된 곡선과 같은 채 다시 mouseup = 경고 없음"); }
// §4 취소(터치 취소 경로와 같은 동작: 예약 저장 지우고 시작 곡선 복원)
{ const T = setup(); const snap = vm.runInContext("serializeEditState()", T.sb);
  T.edit(19);
  ok(T.unload(), "4: 편집 중(예약 전) = 경고");
  vm.runInContext("clearTimeout(state.autoSaveTimer); applyEditSnapshot(" + JSON.stringify(snap) + ");", T.sb);
  ok(!T.unload(), "4: 취소·시작 곡선 복원 = 경고 없음");
  T.tick(500); ok(T.kvX() === null, "4: 취소된 조작은 저장하지 않음"); }
// §5 저장 실패
{ const T = setup(); T.edit(16.5); T.tick(250); ok(T.kvX() === 16.5, "5: 기준 저장 성공");
  T.setFail(true); T.edit(20); T.tick(250);
  ok(T.kvX() === 16.5 && T.alerts.length === 1, "5: 자동저장 실패(쓰기 거부) · 알림 1회");
  ok(T.unload(), "5: 저장 실패 = 성공으로 치지 않음 → 경고 유지");
  T.tick(5000); ok(T.unload(), "5: 시간이 지나도 경고 유지(재시도로 위장하지 않음)");
  T.setFail(false); T.edit(20.5); T.tick(250);
  ok(T.kvX() === 20.5 && !T.unload(), "5: 다음 편집의 정상 저장 성공 → 경고 해제");
  T.setFail(true); T.edit(21); T.tick(250); T.setFail(false);
  vm.runInContext("state.armH.h1a.x = 20.5;", T.sb);
  ok(!T.unload(), "5: 실패 뒤 곡선을 마지막 저장값으로 되돌리면 = 경고 없음(잃을 것 없음)"); }
// §6 beforeunload 는 기록하지 않는다
{ const T = setup(); T.edit(16.9); const w0 = T.writes(), p0 = T.pending();
  ok(T.unload() && T.writes() === w0 && T.pending() === p0 && T.kvX() === null, "6: 경고 판정은 저장소 쓰기 0 · 예약 타이머 그대로(몰래 저장하지 않음)"); }

console.log("curveSavePendingCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
