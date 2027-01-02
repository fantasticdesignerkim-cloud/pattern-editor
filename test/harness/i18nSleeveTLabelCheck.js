// ══════════════════════════════════════════════
// i18nSleeveTLabelCheck.js — 소매 Ⓣ·Ⓤ 도면 라벨 · Ⓣ 계산 설명 영·일 표시(2026-12-16 · Ⓤ 2026-12-29 · 표시 전용 · 실제 엔진 · 실제 ko/en/ja 사전)
//   B83/W64/BL38 · 박시 몸판 Ⓐ · 소매 52 · 여밈 있음/없음.
//   §1 새 키: ko/en/ja 모두 있음 · 자리표시자 같음
//   §2 Ⓣ 몸판 위 제도 라벨(shirtAnno) · 한 장 소매(buildModelT) · 배치(layout — 큰 배율·작은 배율 번호 설명) · 계산 설명(infoLines):
//      en/ja 한글 0 · ko→en→ja→ko 뒤 ko 글자 그대로 · ko = 종전 표기(대표 줄 원문 비교)
//      ko 허용 차이(2026-12-16 master 결정)는 확정 용어 정리 하나뿐: 소매 폭 치수 · 소맷부리 설명 줄 · 계산 설명 소매 폭 줄의 «소매 폭» → «소매통» (치수·형상 무관)
//   §3 형상·상태 불변: 언어를 바꿔도 표시 모델의 좌표(글자 제외)·working.sleeveT·geometry 바이트 동일
//   §4 Ⓤ 도면 라벨(2026-12-29): en/ja 한글 0 · ko 는 종전 표기(확정 용어 «소매 폭» → «소매통» 2곳만 Ⓣ 와 같이 바뀜) · 좌표·상태 언어 무관
//      Ⓤ 계산 설명(infoLines · 2026-12-30): en/ja 는 «…» 책 원문 인용만 한글(i18nKeysCheck §2 규칙) · ko 는 확정 용어(제목 · 폭 줄의 «소매 폭» → «소매통»)만 바뀜 · 차단 줄 포함
//   §6 Ⓥ·Ⓦ 도면 라벨·계산 설명(2026-12-30): §4 와 같은 규칙 · ko 는 확정 용어(«소매 폭» → «소매통» · «카라» → «칼라»)만 바뀜
//   §7 영어 설명 줄바꿈(2026-12-30): 단어 단위 · 번호 설명 이어 쓰기 · ko/ja 배치 종전
//   §8 Ⓧ·Ⓨ·Ⓩ 도면 라벨·계산 설명(2026-12-30): §6 과 같은 규칙 · Ⓨ·Ⓩ 는 소매 조각이 없어 몸판 위 라벨만 · 책 수치 밖 경고 줄 포함
//   §9 Ⓡ·Ⓢ 도면 라벨·계산 설명(2026-12-30): §8 과 같은 규칙 · 뒤 어깨 비교 상자 글자 · 벌림 0(Ⓢ) · Ⓢ 의 «Ⓡ 단계:» 차단 사유 포함
//   §10 Ⓟ·Ⓠ 도면 라벨·계산 설명(2026-12-31): §8 과 같은 규칙 · 참고 도안(벌리기·잘라내기 전) · Ⓠ 몸판 달림 끝(표시·다트 닫은 기준·보류) · «출발 소매 Ⓐ:» 차단 사유 · 함께 쓰는 줄이 다른 라인(Ⓐ 등 — §12)에서는 종전 그대로
//   §11 Ⓝ·Ⓞ 도면 라벨·계산 설명(2026-12-31): §10 과 같은 검사를 두 라인에 — 참고 도안(벌리기 전 절개 도안)·«출발 소매 Ⓐ:» 차단 사유 포함
//   §12 Ⓛ·Ⓜ 도면 라벨·계산 설명(2027-01-01): §10 과 같은 검사를 두 라인에 — Ⓜ 의 새 꼭대기·이세+개더 글자와 참고 도안 포함. 함께 쓰는 줄은 번역하지 않은 라인(Ⓐ·Ⓑ·Ⓒ)에서 종전 그대로
//   §13 Ⓙ·Ⓚ 도면 라벨·계산 설명(2027-01-01): §10 과 같은 검사를 두 라인에 — 커프스 «손바닥 + 3»·참고 도안 포함
//   §14 Ⓗ·Ⓘ 도면 라벨·계산 설명(2027-01-01): §10 과 같은 검사를 두 라인에 — Ⓗ «1cm 초과» 안내·중심 길이가 없을 때의 «—»·Ⓘ 의 «Ⓐ 대비» 유무·종이 조각 켬/끔·참고 도안 포함
//   §15 Ⓕ·Ⓖ 도면 라벨·계산 설명(2027-01-01): §10 과 같은 검사를 두 라인에 — 참고 도안이 없는 라인(refModel = null) · Ⓕ 턱 2cm 초과 경고 줄 · 소맷부리 차 소수 4자리 · 옆선 차 소수 3자리 · ko 는 «소매폭» → «소매통» 만 바뀜
//   §16 Ⓓ·Ⓔ 도면 라벨·계산 설명(2027-01-02): §10 과 같은 검사를 두 라인에 — 참고 도안이 없는 라인 · 글자 속 숫자(절개 2개/3개 · 6/8 끝점 · 꺾임 3곳 · × 0.5 · × 1) · ko 는 «소매폭» → «소매통» 만 바뀜
//   §5 소매 라인 목록 «원형 소매 기준 (기본)» 옵션 키(ko 원문 · en/ja 한글 없음)
//   node test/harness/i18nSleeveTLabelCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("i18nSleeveTLabelCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 4).join(" | ")); process.exit(1); });
const J = JSON.stringify, ROOT = path.join(__dirname, "..", ".."), HANGUL = /[가-힣ㄱ-ㆎ]/;
const REF = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "blockReferenceGeometry.json"), "utf8"));
const REFSLEEVE = () => {
  const cap = { kind: "path", commands: [{ type: "M", points: [{ x: 5.53, y: 66.42 }] }, { type: "C", points: [{ x: 12, y: 56 }, { x: 18, y: 53 }, { x: 23.75, y: 53 }] }, { type: "C", points: [{ x: 29, y: 53 }, { x: 35, y: 56 }, { x: 39.29, y: 66.42 }] }] };
  const line = (a, b) => ({ kind: "line", from: { x: a[0], y: a[1] }, to: { x: b[0], y: b[1] } });
  return { outline: [cap, line([5.53, 66.42], [7.56, 105]), line([39.29, 66.42], [37.56, 105]), line([7.56, 105], [37.56, 105])], construction: [] };
};
const SNAPSHOT = () => ({ schemaVersion: 8,
  source: { measurements: { B: 83, W: 64, BL: 38, SL: 52, Hem: 30, capAdj: 0, capFormula: "bunka", dartTotal: 12 }, handles: { armH: null, fArmH: null, bNeckH: null, fNeckH: null, sleeveH: null }, appliedDarts: { front: null, back: null } },
  geometry: Object.assign(JSON.parse(J(REF)), { sleeve: REFSLEEVE() }) });
const SLEEVE_EXTRA = (() => { const out = []; "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(k => { if (fs.existsSync(path.join(ROOT, "js", "designSleeve" + k + ".js"))) out.push("designSleeve" + k + ".js"); out.push("sleeve" + k + "Apply.js"); }); return out; })();
const FILES = ["blockWorkflow.js", "designProject.js", "sideSeamMagnet.js", "designLineTool.js", "sleeveSplit.js", "sleeveOutlineEdit.js", "designFlare.js", "designJoin.js", "designWaistSeam.js", "designYokeSeam.js", "designPrincess.js",
  "designPlacket.js", "designButtons.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js"].concat(SLEEVE_EXTRA);
const SRC = {}; FILES.forEach(f => { SRC[f] = fs.readFileSync(path.join(ROOT, "js", f), "utf8"); });

function boot3() {
  const el = { setAttribute() {} };
  const sb = { window: {}, navigator: { languages: ["ko"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } } };
  sb.globalThis = sb; vm.createContext(sb);
  ["ko", "en", "ja"].forEach(L => vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "locales", L + ".js"), "utf8"), sb, { filename: L + ".js" }));
  vm.runInContext(fs.readFileSync(path.join(ROOT, "js", "i18n.js"), "utf8"), sb, { filename: "i18n.js" });
  return { I: sb.window.i18n, D: sb.window.DOROBO_LOCALES };
}
const { I, D } = boot3();
function makeSession() {
  const ELS = {};
  const el = id => { if (!ELS[id]) ELS[id] = { id, textContent: "", value: "", hidden: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute(k) { return this.attrs[k]; }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, addEventListener() {}, appendChild() {}, querySelectorAll: () => [], querySelector: () => null, style: {} }; return ELS[id]; };
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: () => 0, clearTimeout: () => {}, c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {} },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: el, addEventListener() {} } };
  sb.i18n = I; sb.t = I.t; sb.globalThis = sb; vm.createContext(sb);
  sb.window.isDesignStageActive = () => true; sb.window.addEventListener = () => {}; sb.window.refreshDesignResultUI = () => {};
  sb.captureBlockSnapshot = () => SNAPSHOT();
  FILES.forEach(f => vm.runInContext(SRC[f], sb, { filename: f }));
  const W = sb.window; W.designLineQuickBar = { sync() {} };
  return { W, BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, DLy: W.designLayout };
}
const presetOf = (S, sym) => { for (const f of S.BP.families()) for (const v of f.variants) if (v.symbol === sym && v.presetId) return v.presetId; return null; };
function build(line, placket, lengthCm, input) {
  const S = makeSession(), P = S.DW.startFromBlock(S.BW.complete()), body = S.BP.bodyParams(presetOf(S, "A"));
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} };
  P.working.parameters.body = body;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P);
  if (placket) { const pp = { overlapCm: 1.2, facingWidthCm: 1.2, lengthMode: "full" }, r = S.W.designPlacket.compute(S.BC.effectiveOutline(P, "front"), pp); if (r.ok) P.working.frontPlacket = { parameters: pp, outline: r.outline, construction: r.construction }; }
  const c = S.BC.complete(P).ok, r = S.W["sleeve" + line + "Apply"].apply(P, input || { sleeveLengthCm: lengthCm || 52 });
  S.DLy.ensureLayout(P);
  return { S, P, ok: c && r && r.ok };
}
const SA = S => S.W.sleeveAnnotation;
const texts = (o, acc) => { if (Array.isArray(o)) o.forEach(x => texts(x, acc)); else if (o && typeof o === "object") { if (typeof o.text === "string") acc.push(o.text); if (typeof o.title === "string" && o.title) acc.push(o.title); Object.keys(o).forEach(k => texts(o[k], acc)); } return acc; };
const noText = o => J(o, (k, v) => (k === "text" || k === "title" || k === "i18n") ? undefined : v);
function view(S, P, line, lang) {
  I.setLang(lang, false);
  const m = SA(S).buildModel(P, { pieces: true }), db = SA(S).dolmanBodice(P), annos = ["back", "front"].map(pc => db[pc].anno);
  const out = { m, annos, lay: [10, 2].map(sc => (m ? [SA(S).layout(m, sc)] : []).concat(annos.map(a => SA(S).layout(a, sc)))), info: S.W["sleeve" + line + "Apply"].infoLines(P) };
  out.texts = texts([out.m, out.annos, out.lay], []).concat(out.info);
  return out;
}

(function main() {
  // §1 키
  const KEYS = Object.keys(D.ko).filter(k => k.indexOf("note.sleeve-t-anno.") === 0 || /^note\.sleeve-t\.info-(slope|cap-height|cap|width|seams|dart)$/.test(k));
  ok(KEYS.length === 35, "1: 새 키 35개 (" + KEYS.length + ")");
  const ph = s => (String(s).match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join();
  KEYS.forEach(k => ok(typeof D.en[k] === "string" && typeof D.ja[k] === "string" && ph(D.en[k]) === ph(D.ko[k]) && ph(D.ja[k]) === ph(D.ko[k]) && !HANGUL.test(D.en[k]) && !HANGUL.test(D.ja[k]), "1: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));

  // §2·§3 Ⓣ
  [false, true].forEach(pk => {
    const tag = pk ? "Ⓣ+여밈" : "Ⓣ", B = build("T", pk);
    ok(B.ok, "2: " + tag + " 적용"); if (!B.ok) return;
    const { S, P } = B, st0 = J(P.working.sleeveT), g0 = J(P.working.geometry);
    const ko1 = view(S, P, "T", "ko"), en = view(S, P, "T", "en"), ja = view(S, P, "T", "ja"), ko2 = view(S, P, "T", "ko");
    ok(ko1.lay.some(r => r.some(l => l.compact)), "2: " + tag + " 작은 배율에서 번호 설명이 생김(머리글 검사 대상)");
    [["en", en], ["ja", ja]].forEach(([L, v]) => { const h = v.texts.filter(t => HANGUL.test(t)); ok(!h.length && v.texts.length > 40, "2: " + tag + " " + L + " 한글 0 (" + h.slice(0, 3).join(" | ") + ")"); });
    ok(J(ko1.texts) === J(ko2.texts) && J(ko1.lay) === J(ko2.lay), "2: " + tag + " ko→en→ja→ko 뒤 ko 글자·배치 그대로");
    const KO = ko1.texts;
    ["셔츠 슬리브 Ⓣ 한 장 소매(시안) — 몸판 Ⓐ 진동에 겹쳐 제도한 앞·뒤 반쪽을 중심선에서 맞댐(P.50 · P.157)",
      "남색 실선 = 재단선 · 청록 점선 = 기준선(소매 폭선 · 소매 밑 안내선 · 소맷부리선 — 재단선 아님) · ‖ | = 몸판과 맞춤",
      "◎ 앞뒤 중심 맞댐선 — 솔기 아님(한 장)", "SP · 결(중심)", "⑥ 소맷부리선 ⟂", "⑧ 소매 아랫점 · 안내선 ⟂ 폭선", "뒤", "앞"].forEach(s => ok(KO.indexOf(s) >= 0, "2: " + tag + " ko 종전 표기 «" + s.slice(0, 24) + "»"));
    ok(KO.some(t => /^배율이 작아 일부 설명을 번호\([①-⑳0-9]+\)로 모았습니다 — 확대하면 제자리에 표시됩니다$/.test(t)), "2: " + tag + " ko 번호 설명 머리글 종전 표기");
    ok(KO.some(t => /^소매산 높이 ◉ \d+\.\d\d = 평균 어깨 길이 \d+\.\d\d × \d+\.\d\d · 경사 뒤 8:\d+\.\d\d \/ 앞 8:\d+\.\d\d$/.test(t)), "2: " + tag + " ko 소매산 높이 줄 종전 표기");
    ok(KO.some(t => /^경사: 어깨선 연장 \d+\.\d\d 에서 직각 뒤 \d+\.\d\d \/ 앞 \d+\.\d\d → 중심선 · 소매길이 52\.00$/.test(t)) && KO.some(t => /^앞 AH 다트 → 옆\(진동 아랫점 아래 3\.00\) \d+\.\d\d° · 입구 \d+\.\d\d · 뒤 어깨 다트 그대로 · 원본 몸판 완료본 무변경 · 미확인: 소매산 곡선 구성/.test(t)), "2: " + tag + " ko 계산 설명 종전 표기");
    ok(KO.some(t => /^소매통 \d+\.\d\d \(뒤 \d+\.\d\d · 앞 \d+\.\d\d\)$/.test(t)) && KO.some(t => /^소맷부리: 뒤 = 뒤 소매통 × \d+\.\d\d · ● = 잘라 낸 분량 · 앞 = 앞 소매통 − ●\(뒤와 같은 분량\) → 밑선 앞뒤 /.test(t))
      && KO.some(t => /^소매통 뒤 \d+\.\d\d · 앞 \d+\.\d\d = \d+\.\d\d · 소맷부리 뒤 /.test(t)), "2: " + tag + " ko 용어 정리 3곳 «소매통»");
    ok(!KO.some(t => /소매 폭(?!선)/.test(t)), "2: " + tag + " ko 에 옛 표기 «소매 폭» 없음(«소매 폭선» 은 대상 아님)");
    ok(noText(ko1.m) === noText(en.m) && noText(ko1.m) === noText(ja.m) && noText(ko1.annos) === noText(en.annos) && noText(ko1.annos) === noText(ja.annos), "3: " + tag + " 표시 모델 좌표·구성 언어 무관(글자만 다름)");
    ok(J(P.working.sleeveT) === st0 && J(P.working.geometry) === g0, "3: " + tag + " 언어 전환 뒤 working.sleeveT·geometry 바이트 동일");
  });

  // §4 Ⓤ 도면 라벨 — Ⓣ 와 같은 키 + Ⓤ 전용 키 4개
  const UKEYS = Object.keys(D.ko).filter(k => k.indexOf("note.sleeve-u-anno.") === 0);
  ok(UKEYS.length === 4, "4: Ⓤ 전용 키 4개 (" + UKEYS.length + ")");
  UKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "4: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  const U = build("U", false);
  ok(U.ok, "4: Ⓤ 적용");
  if (U.ok) { const { S, P } = U, st0 = J(P.working.sleeveU), g0 = J(P.working.geometry);
    const k = view(S, P, "U", "ko"), e = view(S, P, "U", "en"), j = view(S, P, "U", "ja"), k2 = view(S, P, "U", "ko");
    const drawn = v => texts([v.m, v.annos, v.lay], []);
    [["en", e], ["ja", j]].forEach(([L, v]) => { const h = drawn(v).filter(t => HANGUL.test(t)); ok(!h.length && drawn(v).length > 40, "4: Ⓤ " + L + " 도면 한글 0 (" + h.length + ": " + h.slice(0, 3).join(" | ") + ")"); });
    ok(k.lay.some(r => r.some(l => l.compact)), "4: Ⓤ 작은 배율에서 번호 설명이 생김(머리글 검사 대상)");
    ok(J([k.m, k.annos, k.lay]) === J([k2.m, k2.annos, k2.lay]), "4: Ⓤ ko→en→ja→ko 뒤 ko 글자·배치 그대로");
    const KO = drawn(k);
    ["셔츠 슬리브 Ⓤ 한 장 소매(시안) — Ⓣ 와 같이 몸판 Ⓐ 진동에 겹쳐 제도 · 소매산 낮게(× 1/2) · 앞·뒤 반쪽을 중심선에서 맞댐(P.51 · P.157)",
      "책 P.51: 1/2 · 경사 ★ 8:1.3 / 8:0.5 · 차이 0.5 · 이세 0 / Ⓣ 승계: 소맷부리 뒤 폭 × 3/4 · 옆 다트 3 / 시안 관례: 소매산 곡률 연속 한 곡선 · 진동 접점 위치",
      "1.30 (★ 경사)", "0.50 (★ 경사)", "접점", "⑥ 소맷부리선 ⟂"].forEach(s => ok(KO.indexOf(s) >= 0, "4: Ⓤ ko 종전 표기 «" + s.slice(0, 24) + "»"));
    ok(KO.some(t => /^소매통 \d+\.\d\d \(뒤 \d+\.\d\d · 앞 \d+\.\d\d\)$/.test(t)) && KO.some(t => /^소맷부리: 뒤 = 뒤 소매통 × \d+\.\d\d · ● = 잘라 낸 분량 · 앞 = 앞 소매통 − ●\(뒤와 같은 분량\) → 밑선 앞뒤 \d+\.\d\d \/ \d+\.\d\d$/.test(t)), "4: Ⓤ ko 용어 정리 2곳 «소매통»");
    ok(noText(k.m) === noText(e.m) && noText(k.m) === noText(j.m) && noText(k.annos) === noText(e.annos) && noText(k.annos) === noText(j.annos), "4: Ⓤ 표시 모델 좌표·구성 언어 무관(글자만 다름)");
    ok(J(P.working.sleeveU) === st0 && J(P.working.geometry) === g0, "4: 언어 전환 뒤 working.sleeveU·geometry 바이트 동일"); }
  // §4 Ⓤ 계산 설명
  const IKEYS = Object.keys(D.ko).filter(k => k.indexOf("note.sleeve-u.info-") === 0 || /^note\.design-sleeve-t\.(inherited|convention)-\d$/.test(k)), noQuote = t => t.replace(/«[^»]*»/g, "");
  ok(IKEYS.length === 9, "4: Ⓤ 계산 설명 키 9개 (" + IKEYS.length + ")");
  IKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(noQuote(D[L][k]))), "4: " + k + " en/ja 있음 · 자리표시자 같음 · 인용 밖 한글 없음"));
  if (U.ok) { const { S, P } = U, A = S.W.sleeveUApply, info = L => { I.setLang(L, false); return A.infoLines(P); }, st0 = J(P.working.sleeveU);
    const k = info("ko"), e = info("en"), j = info("ja");
    [["en", e], ["ja", j]].forEach(([L, v]) => { const h = v.filter(t => HANGUL.test(noQuote(t))); ok(!h.length && v.length === k.length && k.length === 8, "4: Ⓤ " + L + " 계산 설명 한글 0 (" + h.length + ": " + h.slice(0, 2).join(" | ").slice(0, 160) + ")"); });
    const nums = t => noQuote(t).match(/[+−-]?\d+\.\d\d/g) || [];
    ok(k.slice(1, 6).every((t, i) => nums(t).length > 0 && J(nums(t)) === J(nums(e[i + 1])) && J(nums(t)) === J(nums(j[i + 1]))), "4: Ⓤ 계산 설명 수치 = 세 언어 같은 값·같은 순서");
    ok(k[0] === "셔츠 슬리브 Ⓤ (화면 검토용 시안) · Ⓣ 와 같이 몸판 Ⓐ 진동에 직접 제도 · 소매산을 낮춰(× 1/2) 소매통을 넓힘 — 앞 AH 다트 → 옆 다트 · 한 장 소매 (P.51 · 제도 방법 P.140–141)", "4: Ⓤ ko 제목 줄");
    ok(/ \/ 안 \d+\.\d\d \(책 0\.5 · 0\.5 · 0\.5\)$/.test(k[3]) && [e[3], j[3]].every(t => /0\.5 · 0\.5 · 0\.5/.test(t)), "4: Ⓤ 책 값 0.5 · 0.5 · 0.5(Ⓣ 의 0.7 이 아님)");
    ok(/^소매통 뒤 \d+\.\d\d · 앞 \d+\.\d\d = \d+\.\d\d · 소맷부리 뒤 \d+\.\d\d \(뒤 폭 × 0\.75\)/.test(k[4]), "4: Ⓤ ko 폭 줄 «소매통»");
    ok(/^출처 구분 — 책 P\.51: 소매산 높이 = .* \/ Ⓣ 승계: 옆 다트 위치 3\(P\.140 «적당하게»\) · 소맷부리 뒤 폭 × 3\/4 .* \/ 시안 관례: 소매산 = 맞댄 한 장 전체 곡률 연속 곡선\(목표점 3cm\) · /.test(k[7]), "4: Ⓤ ko 출처 구분 줄 종전 표기");
    ok(J(P.working.sleeveU) === st0, "4: 계산 설명 언어 전환 뒤 working.sleeveU 바이트 동일");
    A.reject(P, { reason: "sleeve-length-too-short", text: A.failText({ reason: "sleeve-length-too-short" }) });
    const bk = info("ko"), be = info("en"), bj = info("ja");
    ok(bk.length === 2 && /^⚠ 차단: .+ · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요$/.test(bk[1]) && [be, bj].every(v => v.length === 2 && !v.some(t => HANGUL.test(noQuote(t)))), "4: Ⓤ 차단 줄 ko 종전 표기 · en/ja 한글 0"); }
  // §6 Ⓥ·Ⓦ
  const RKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[vw](-anno\.|\.info-)/.test(k));
  ok(RKEYS.length > 50, "6: Ⓥ·Ⓦ 키 있음 (" + RKEYS.length + ")");
  RKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(noQuote(D[L][k]))), "6: " + k + " en/ja 있음 · 자리표시자 같음 · 인용 밖 한글 없음"));
  const KOFIX = { V: ["래글런 슬리브 Ⓥ 두 장 소매 — 몸판 Ⓐ 에 소매 달림선을 그려 직접 제도 · 소매 중심선 = 솔기(맞댐 아님) (P.52 · P.142–143)", "뒤 소매", "닫은 다트 자리 (L1′·L2 가운데)", "③ M (BL 에서 2/3)", "⑫ 닫는 선: 다트 끝 T → Ap · "],
    W: ["래글런 슬리브 Ⓦ 한 장 소매 — Ⓥ 와 같이 제도 · 소매산 높이 × 1/2 · 앞뒤 중심선 맞댐(솔기 아님) · 목 ~ SP = 어깨 다트 (P.53 · P.142–143 · P.157)", "SP = 다트 끝", "닫은 다트 자리", "⑬ 앞뒤 중심선 맞댐 → 한 장 · 목 ~ SP = 어깨 다트", "⑦ 소매 중심선(앞뒤 맞댈 선) · 소매길이 "] };
  ["V", "W"].forEach(line => {
    const tag = line === "V" ? "Ⓥ" : "Ⓦ", B = build(line, false), key = "sleeve" + line;
    ok(B.ok, "6: " + tag + " 적용"); if (!B.ok) return;
    const { S, P } = B, A = S.W[key + "Apply"], st0 = J(P.working[key]), g0 = J(P.working.geometry);
    const k = view(S, P, line, "ko"), e = view(S, P, line, "en"), j = view(S, P, line, "ja"), k2 = view(S, P, line, "ko");
    [["en", e], ["ja", j]].forEach(([L, v]) => { const h = v.texts.filter(t => HANGUL.test(noQuote(t))); ok(!h.length && v.texts.length > 40, "6: " + tag + " " + L + " 도면·계산 설명 한글 0 (" + h.length + ": " + h.slice(0, 3).join(" | ").slice(0, 160) + ")"); });
    ok(k.lay.some(r => r.some(l => l.compact)), "6: " + tag + " 작은 배율에서 번호 설명이 생김(머리글 검사 대상)");
    ok(J([k.texts, k.lay]) === J([k2.texts, k2.lay]), "6: " + tag + " ko→en→ja→ko 뒤 ko 글자·배치 그대로");
    KOFIX[line].forEach(s => ok(k.texts.some(t => / $/.test(s) ? t.indexOf(s) === 0 : t === s), "6: " + tag + " ko 종전 표기 «" + s.slice(0, 24) + "»"));
    ok(!k.texts.some(t => /소매 폭(?!선)|카라/.test(t)) && k.texts.some(t => /^소매통 \d+\.\d\d$/.test(t)), "6: " + tag + " ko 확정 용어 «소매통» · «칼라»");
    const nums = t => t.replace(/P\.\d+/g, "").match(/[+−-]?\d+\.\d+/g) || [];
    const pairs = v => [].concat(v.m.lines, v.m.dims, v.annos[0].lines, v.annos[1].lines).map(o => o.text).concat(v.info.slice(1));
    [["en", e], ["ja", j]].forEach(([L, v]) => { const a = pairs(k), b = pairs(v), bad = a.filter((t, i) => J(nums(t)) !== J(nums(b[i]))); ok(a.length === b.length && !bad.length, "6: " + tag + " " + L + " 모든 줄의 수치 = ko 와 같은 값·같은 순서 (" + bad.slice(0, 2).join(" | ").slice(0, 160) + ")"); });
    ok([e, j].every(v => noText(k.m) === noText(v.m) && noText(k.annos) === noText(v.annos)), "6: " + tag + " 표시 모델 좌표·구성 언어 무관(글자만 다름)");
    ok(J(P.working[key]) === st0 && J(P.working.geometry) === g0, "6: " + tag + " 언어 전환 뒤 working." + key + "·geometry 바이트 동일");
    A.reject(P, { reason: "sleeve-length-too-short", text: A.failText({ reason: "sleeve-length-too-short" }) });
    const bl = ["ko", "en", "ja"].map(L => { I.setLang(L, false); return A.infoLines(P); });
    ok(/^⚠ 차단: .+ · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요$/.test(bl[0][1]) && bl.every(v => v.length === 2) && !bl[1].concat(bl[2]).some(t => HANGUL.test(noQuote(t))), "6: " + tag + " 차단 줄 ko 종전 표기 · en/ja 한글 0");
  });
  // §7 영어 설명 줄: 단어 중간에서 끊지 않고 번호 설명을 이어 써 줄 수를 줄인다(화면 맞춤이 지나치게 작아지지 않게) · ko/ja 는 번호마다 한 줄 그대로
  ["V", "W"].forEach(line => {
    const { S, P } = build(line, false), isRow = it => /^(block|legend)/.test(it.id);
    const R = L => { I.setLang(L, false); const db = S.W.sleeveAnnotation.dolmanBodice(P); return [db.back.anno, db.front.anno, SA(S).buildModel(P, { pieces: true })].map(m => [2, 3, 4].map(sc => { const l = SA(S).layout(m, sc); return { m, l, rows: l.items.filter(isRow) }; })); };
    const KO = R("ko"), EN = R("en"), JA = R("ja"), flat = x => [].concat.apply([], x), sq = t => t.replace(/[\s\u00a0]+/g, " ").trim();
    ok(flat(EN).every((e, i) => e.rows.length <= flat(KO)[i].rows.length), "7: " + line + " en 설명 줄 수 ≤ ko (" + flat(EN).map(e => e.rows.length).join() + " / " + flat(KO).map(e => e.rows.length).join() + ")");
    ok(flat(EN).every(e => { const all = sq(e.rows.map(r => r.text).join(" ")); return e.l.legend.every(g => all.indexOf(sq(g.label + " " + g.text)) >= 0) && e.m.lines.filter(l => l.block !== undefined).every(l => all.indexOf(sq(l.text)) >= 0); }), "7: " + line + " en 단어 중간에서 끊기지 않고 모든 설명·번호 설명이 남음");
    ok([KO, JA].every(X => flat(X).every(e => e.l.legend.every(g => e.rows.some(r => r.id === "legend-" + g.n && r.text.indexOf(g.label + " ") === 0)))), "7: " + line + " ko/ja 번호 설명 = 번호마다 한 줄(종전)");
  });
  // §8 Ⓧ·Ⓨ·Ⓩ
  const XKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[xyz](-anno\.|\.info-)/.test(k));
  ok(XKEYS.length > 50, "8: Ⓧ·Ⓨ·Ⓩ 키 있음 (" + XKEYS.length + ")");
  XKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(noQuote(D[L][k]))), "8: " + k + " en/ja 있음 · 자리표시자 같음 · 인용 밖 한글 없음"));
  // [라인, 기호, 소매길이, 책 수치 밖 경고 있음, ko 대표 줄]
  [["X", "Ⓧ", 52, false, ["기모노 슬리브 Ⓧ 덧천 — 몸판에서 이어진 소매의 겨드랑이에 댄다 · 폭선 ø+ø · 몸판쪽 ▣ 두 변 · 소매쪽 ▲(뒤) · ※(앞) (P.54 · 제도 방법 P.145 7)", "Ⓓ (옆선 아래로 이어짐)", "⑤ Ⓑ = ★선–옆선 중점 · ø ", "② 뒤 소매쪽 ▲ ", "덧천 자리(노치) · 진동 아래 초승달 종이는 남김(확정)", "⑥ ☆ 소매통 "]],
    ["Y", "Ⓨ", 5, false, ["뒤 어깨 다트는 열린 채(도해)", "① 소매길이(어깨 연장) 5.00 · 책", "② 0.50 ⟂ 연장선 · 책", "③ E 에서 새 어깨선 직각 90.00°", "새 팔구멍 "]],
    ["Y", "Ⓨ 책 밖", 8, true, []],
    ["Z", "Ⓩ", 12, false, ["① 소매길이(어깨 연장) 12.00 · 책 · 끝 내림 없음", "② E 직각 90.00°", "④ T = 가이드 위 C 에서 2.50 · 책 (접선)", "소맷부리 E → H "]],
    ["Z", "Ⓩ 책 밖", 15, true, []]].forEach(([line, tag, len, warn, fix]) => {
    const B = build(line, false, len), key = "sleeve" + line;
    ok(B.ok, "8: " + tag + " 적용"); if (!B.ok) return;
    const { S, P } = B, A = S.W[key + "Apply"], st0 = J(P.working[key]), g0 = J(P.working.geometry);
    const k = view(S, P, line, "ko"), e = view(S, P, line, "en"), j = view(S, P, line, "ja"), k2 = view(S, P, line, "ko");
    ok(!!k.m === (line === "X"), "8: " + tag + " 소매 조각 설명 = Ⓧ 덧천만");
    [["en", e], ["ja", j]].forEach(([L, v]) => { const h = v.texts.filter(t => HANGUL.test(noQuote(t))); ok(!h.length && v.texts.length > 40, "8: " + tag + " " + L + " 도면·계산 설명 한글 0 (" + h.length + ": " + h.slice(0, 3).join(" | ").slice(0, 160) + ")"); });
    ok(k.lay.some(r => r.some(l => l.compact)), "8: " + tag + " 작은 배율에서 번호 설명이 생김(머리글 검사 대상)");
    ok(J([k.texts, k.lay]) === J([k2.texts, k2.lay]), "8: " + tag + " ko→en→ja→ko 뒤 ko 글자·배치 그대로");
    fix.forEach(s => ok(k.texts.some(t => / $/.test(s) ? t.indexOf(s) === 0 : t === s), "8: " + tag + " ko 종전 표기 «" + s.slice(0, 24) + "»"));
    ok(!k.texts.some(t => /소매 폭(?!선)|카라/.test(t)), "8: " + tag + " ko 확정 용어(«소매 폭»·«카라» 없음)");
    ok(k.info.some(t => /^⚠ 책 수치/.test(t)) === warn && [k, e, j].every(v => v.info.filter(t => /^⚠ /.test(t)).length === (warn ? 1 : 0)), "8: " + tag + " 책 수치 밖 경고 줄 " + (warn ? "있음" : "없음") + "(세 언어)");
    // Ⓧ·Ⓨ·Ⓩ 는 책 값이 정수·소수로 섞여 있어 정수까지 비교한다(쪽 번호 제외)
    const nums = t => t.replace(/P\.\d+([–-]\d+)?/g, "").match(/[+−-]?\d+(\.\d+)?/g) || [];
    const pairs = v => [].concat(v.m ? v.m.lines : [], v.annos[0].lines, v.annos[1].lines).map(o => o.text).concat(v.info);
    [["en", e], ["ja", j]].forEach(([L, v]) => { const a = pairs(k), b = pairs(v), bad = a.filter((t, i) => J(nums(t)) !== J(nums(b[i]))); ok(a.length === b.length && !bad.length, "8: " + tag + " " + L + " 모든 줄의 수치 = ko 와 같은 값·같은 순서 (" + bad.slice(0, 2).join(" | ").slice(0, 160) + ")"); });
    // 화면처럼 앞판 오른쪽에 놓았을 때 영어 덧천 설명 열·라벨이 한국어보다 크게 넓지 않다(넓으면 화면 맞춤 배율이 작아진다)
    if (line === "X") { const wide = L => { I.setLang(L, false); const m = SA(S).buildModel(P, { pieces: true }); m.keepOutCm = [{ piece: "front", side: "left", minX: -1e5, maxX: m.bbox.minX - 3, minY: -1e5, maxY: 1e5 }]; return [3, 4, 5].map(sc => SA(S).layout(m, sc).extent.right); }, a = wide("ko"), b = wide("en"); ok(b.every((x, i) => x <= a[i] + 30), "8: " + tag + " en 덧천 설명 오른쪽 여백 ≤ ko + 30px (" + b.map(Math.round) + " / " + a.map(Math.round) + ")"); }
    ok([e, j].every(v => noText(k.m) === noText(v.m) && noText(k.annos) === noText(v.annos)), "8: " + tag + " 표시 모델 좌표·구성 언어 무관(글자만 다름)");
    ok(J(P.working[key]) === st0 && J(P.working.geometry) === g0, "8: " + tag + " 언어 전환 뒤 working." + key + "·geometry 바이트 동일");
    A.reject(P, { reason: "input-out-of-range", text: A.failText({ reason: "input-out-of-range" }) });
    const bl = ["ko", "en", "ja"].map(L => { I.setLang(L, false); return A.infoLines(P); });
    ok(/^⚠ 차단: .+ · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요$/.test(bl[0][1]) && bl.every(v => v.length === 2) && !bl[1].concat(bl[2]).some(t => HANGUL.test(noQuote(t))), "8: " + tag + " 차단 줄 ko 종전 표기 · en/ja 한글 0");
  });
  // §9 Ⓡ·Ⓢ(돌먼 — 몸판 위 제도 라벨은 두 라인이 같은 함수)
  const DKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[rs](-anno\.|\.info-)/.test(k));
  ok(DKEYS.length > 40, "9: Ⓡ·Ⓢ 키 있음 (" + DKEYS.length + ")");
  DKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "9: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  [["R", "Ⓡ", {}, ["돌먼 Ⓡ 한 장 소매(시안) — 몸판 Ⓐ 위에서 제도한 앞·뒤 반쪽을 중심선에서 맞댐", "새 SP · 결(중심)", "◎ 앞뒤 중심 맞댐선 — 솔기 아님(한 장)", "소맷부리(개더 → 커프스)", "④ 진동 아랫점(WL)", "⑥ 어깨 다트 닫음 → 진동 쪽 벌림", "⑥ AH 다트 박지 않음 → 진동 여유", "① 어깨 +5.00", "소매통 ", "돌먼 Ⓡ (화면 검토용 시안) · 몸판 Ⓐ 에 직접 제도 — 파생 몸판 + 한 장 소매 (P.49 · 팔꿈치 둘레 기본 P.8)"]],
    ["S", "Ⓢ", {}, ["돌먼 Ⓢ 한 장 소매(시안) — Ⓡ 를 중심선에서 나눠 평행으로 벌리고 가운데 개더 띠 G 를 덧댐", "G 12.00 (뒤 −6.00 · 앞 +6.00 평행)", "◎ 옛 중심선", "개더 끝 · 띠 밖 6.00", "띠 밖 6.00 · 개더 끝", "소맷부리 전체 개더(→ 커프스)", "소매통 ", "③ 옆 뒤 +3.00"]],
    ["S", "Ⓢ 벌림 0", { spreadCm: 0 }, ["◎ 앞뒤 중심 맞댐선 — 솔기 아님(G = 0)"]]].forEach(([line, tag, input, fix]) => {
    const B = build(line, false, 0, input), key = "sleeve" + line;
    ok(B.ok, "9: " + tag + " 적용"); if (!B.ok) return;
    const { S, P } = B, A = S.W[key + "Apply"], st0 = J(P.working[key]), g0 = J(P.working.geometry);
    const see = L => { const v = view(S, P, line, L), sh = SA(S).dolmanBodice(P).back.shoulder.inset; v.box = [sh.title, sh.dev.text].concat(sh.legend); const small = [v.m].concat(v.annos).map(a => SA(S).layout(a, 1)); v.lay.push(small); v.texts = v.texts.concat(v.box, texts(small, [])); return v; };   // 자리가 넓어 배율 1 에서야 번호 설명이 생긴다
    const k = see("ko"), e = see("en"), j = see("ja"), k2 = see("ko");
    [["en", e], ["ja", j]].forEach(([L, v]) => { const h = v.texts.filter(t => HANGUL.test(t)); ok(!h.length && v.texts.length > 40, "9: " + tag + " " + L + " 도면·계산 설명 한글 0 (" + h.length + ": " + h.slice(0, 3).join(" | ").slice(0, 160) + ")"); });
    ok(k.lay.some(r => r.some(l => l.compact)), "9: " + tag + " 작은 배율에서 번호 설명이 생김(머리글 검사 대상)");
    ok(J([k.texts, k.lay]) === J([k2.texts, k2.lay]), "9: " + tag + " ko→en→ja→ko 뒤 ko 글자·배치 그대로");
    fix.forEach(s => ok(k.texts.some(t => / $/.test(s) ? t.indexOf(s) === 0 : t === s), "9: " + tag + " ko 종전 표기 «" + s.slice(0, 24) + "»"));
    ok(k.box[0] === "뒤 어깨 다트 닫힘 비교 ×10 (보정 없음)" && k.box.length === 8, "9: " + tag + " ko 뒤 어깨 비교 상자 종전 표기");
    ok(!k.texts.some(t => /소매 폭(?!선)|카라/.test(t)), "9: " + tag + " ko 확정 용어(«소매 폭»·«카라» 없음)");
    const nums = t => t.replace(/P\.\d+([–-]\d+)?/g, "").match(/[+−-]?\d+(\.\d+)?/g) || [];
    const pairs = v => [].concat(v.m.lines, v.m.dims, v.annos[0].lines, v.annos[1].lines).map(o => o.text).concat(v.box, v.info);
    [["en", e], ["ja", j]].forEach(([L, v]) => { const a = pairs(k), b = pairs(v), bad = a.filter((t, i) => J(nums(t)) !== J(nums(b[i]))); ok(a.length === b.length && !bad.length, "9: " + tag + " " + L + " 모든 줄의 수치 = ko 와 같은 값·같은 순서 (" + bad.slice(0, 2).join(" | ").slice(0, 160) + ")"); });
    ok([e, j].every(v => noText(k.m) === noText(v.m) && noText(k.annos) === noText(v.annos)), "9: " + tag + " 표시 모델 좌표·구성 언어 무관(글자만 다름)");
    ok(J(P.working[key]) === st0 && J(P.working.geometry) === g0, "9: " + tag + " 언어 전환 뒤 working." + key + "·geometry 바이트 동일");
    const r = { reason: "cuff-corner-conflict" }; r.text = A.failText(r); A.reject(P, r);
    const bl = ["ko", "en", "ja"].map(L => { I.setLang(L, false); return A.infoLines(P); });
    ok((line === "S" ? /^⚠ 차단: Ⓡ 단계: 소맷부리를/ : /^⚠ 차단: 소맷부리를/).test(bl[0][1]) && / · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요$/.test(bl[0][1]) && bl.every(v => v.length === 2) && !bl[1].concat(bl[2]).some(t => HANGUL.test(t)), "9: " + tag + " 차단 줄 ko 종전 표기 · en/ja 한글 0");
  });
  // §10 Ⓟ·Ⓠ(소매 조각 설명 + 오른쪽 참고 도안 + Ⓠ 몸판 달림 끝 글자)
  const PKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[pq](-anno\.|\.info-)/.test(k));
  ok(PKEYS.length > 60, "10: Ⓟ·Ⓠ 키 있음 (" + PKEYS.length + ")");
  PKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "10: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  const viewPQ = (S, P, line, lang) => {
    I.setLang(lang, false);
    const A = SA(S), v = { m: A.buildModel(P), m0: A.buildModel(P, { pieces: false }), refs: [30, 4].map(s => A.refModel(P, s)), marks: A.bodiceMarks(P), info: S.W["sleeve" + line + "Apply"].infoLines(P) };
    const hasRef = !/[D-G]/.test(line);   // Ⓓ~Ⓖ 만 참고 도안이 없다 — 그 밖의 라인은 반드시 있어야 한다
    ok(v.refs.every(r => hasRef ? !!r : r === null), "10: 라인 " + line + " " + lang + " 참고 도안 " + (hasRef ? "있음" : "없음(null)"));
    v.lay = [30, 10, 4, 1].map(s => A.layout(v.m, s)).concat(hasRef ? [A.layout(v.refs[0], 30), A.layout(v.refs[1], 1)] : [], [A.layout(Object.assign({}, v.m, { obstacles: [{ x0: -1e5, x1: 1e5, y0: -1e5, y1: 1e5 }] }), 4)]);   // 마지막 = 자리를 모두 막아 번호 설명으로 모은 배치
    v.rows = [].concat(v.m.lines, v.m.dims, v.m0.lines, hasRef ? v.refs[0].lines : []).map(o => o.text).concat(v.marks ? ["back", "front"].filter(p => v.marks[p]).map(p => v.marks[p].text) : [], v.info);
    v.texts = texts([v.m, v.m0, v.refs, v.marks, v.lay], []).concat(v.info); return v;
  };
  // §11 Ⓝ·Ⓞ: 아래 §10 의 라인별 검사를 그대로 쓴다
  const NKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[no](-anno\.|\.info-)/.test(k));
  ok(NKEYS.length > 50, "11: Ⓝ·Ⓞ 키 있음 (" + NKEYS.length + ")");
  NKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "11: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  // §12 Ⓛ·Ⓜ: 아래 §10 의 라인별 검사를 그대로 쓴다
  const LKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[lm](-anno\.|\.info-)/.test(k));
  ok(LKEYS.length > 35, "12: Ⓛ·Ⓜ 키 있음 (" + LKEYS.length + ")");
  LKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "12: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  // §13 Ⓙ·Ⓚ: 아래 §10 의 라인별 검사를 그대로 쓴다
  const JKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[jk](-anno\.|\.info-)/.test(k));
  ok(JKEYS.length > 25, "13: Ⓙ·Ⓚ 키 있음 (" + JKEYS.length + ")");
  JKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "13: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  // §14 Ⓗ·Ⓘ: 아래 §10 의 라인별 검사를 그대로 쓴다
  const HKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[hi](-anno\.|\.info-)/.test(k));
  ok(HKEYS.length > 30, "14: Ⓗ·Ⓘ 키 있음 (" + HKEYS.length + ")");
  HKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "14: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  { const HI = L => Object.keys(D[L]).filter(k => /^note\.sleeve-[hi](-anno\.|\.info-)/.test(k)); ok(J(HI("ko")) === J(HI("en")) && J(HI("ko")) === J(HI("ja")), "14: 세 사전의 키 순서 같음"); }
  // §15 Ⓕ·Ⓖ: 아래 §10 의 라인별 검사를 그대로 쓴다
  const FKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[fg](-anno\.|\.info-)/.test(k));
  ok(FKEYS.length > 30, "15: Ⓕ·Ⓖ 키 있음 (" + FKEYS.length + ")");
  FKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "15: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  { const FG = L => Object.keys(D[L]).filter(k => /^note\.sleeve-[fg](-anno\.|\.info-)/.test(k)); ok(J(FG("ko")) === J(FG("en")) && J(FG("ko")) === J(FG("ja")), "15: 세 사전의 키 순서 같음"); }
  // §16 Ⓓ·Ⓔ: 아래 §10 의 라인별 검사를 그대로 쓴다
  const DEKEYS = Object.keys(D.ko).filter(k => /^note\.sleeve-[de](-anno\.|\.info-)/.test(k));
  ok(DEKEYS.length > 18, "16: Ⓓ·Ⓔ 키 있음 (" + DEKEYS.length + ")");
  DEKEYS.forEach(k => ok(["en", "ja"].every(L => typeof D[L][k] === "string" && ph(D[L][k]) === ph(D.ko[k]) && !HANGUL.test(D[L][k])), "16: " + k + " en/ja 있음 · 자리표시자 같음 · 한글 없음"));
  { const DE = L => Object.keys(D[L]).filter(k => /^note\.sleeve-[de](-anno\.|\.info-)/.test(k)); ok(J(DE("ko")) === J(DE("en")) && J(DE("ko")) === J(DE("ja")), "16: 세 사전의 키 순서 같음"); }
  const HOLD = P => { P.working.sleeveQ.meta.attach.front = { status: "hold", reachedCm: 5.25 }; };   // 몸판에 위치를 정하지 못한 쪽(글자만 확인)
  const REFX = o => J(o, (k, v) => (k === "text" || k === "title" || k === "i18n") ? undefined : v);
  [["P", "Ⓟ", { sleeveLengthCm: 20, flareRatio: 0.7 }, null, ["소매 Ⓟ · 반소매 플레어(절개 5개 · 가운데 SP 대칭 → 중간 → 바깥 · 소맷부리 플레어 = 소매통 × 0.7, P.48) — 화면 검토용 시안", "뒤", "앞", "SP · 소매 중심(결)", "4⊠ 8.98", "중심선(SP 쐐기)", "절개", "기준점", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 20.00 · 플레어 계수 0.7 (∅ = 소매통 × 계수 · ⊠ = ∅/10)", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^산식: ● = Ⓐ 소매통 32\.07 · /, /국소 오목\/S 굽이 실측\(회전의 귀결\): Pb1 — 승인 범위는 P048 참조$/, /^기준점\(뒤 안쪽\) \+\d+\.\d\d°$/]],
    ["Q", "Ⓠ", { heightRatio: 0.25 }, null, ["소매 Ⓠ · 캡 슬리브(소매산 높이 × 0.25 수평 · 직선 소맷부리, P.48) — 화면 검토용 시안", "잘라냄", "H × 0.25", "잘라내기 전 도안(참고) — 출발 Ⓐ · 현재 입력", "중심선 점선 고리(책 기호) — 의미 미확정, 형상 계산에 쓰지 않음"], [/^소매 달림 끝 · ● \d+\.\d\d$/, /^남은 AH \d+\.\d\d · 이세 \+/, /^소매길이 \d+\.\d\d$/]],
    ["Q", "Ⓠ 0.5", { heightRatio: 0.5 }, null, [], [/앞 몸판에 표시\(다트 닫은 봉제 진동 기준\) · 중심선 점선 고리/, /앞 표시\(다트를 닫은 봉제 진동 기준 — 위쪽 조각 위\)/]],
    ["Q", "Ⓠ 보류", { heightRatio: 0.25 }, HOLD, [], [/앞 표시 보류\(이어진 진동선 5\.25 cm 보다 김 — 판단 필요\)/, /앞 표시 보류\(진동 아랫점에서 이어진 진동선 5\.25 cm 보다 호가 김 — 다트 너머 위치는 판단 필요\)/]],
    // §11
    ["N", "Ⓝ", { sleeveLengthCm: 20, cutOffsetCm: 2.5, centerTuckCm: 4, sideTuckCm: 2, stitchEndCm: 1.5 }, null, ["소매 Ⓝ · 반소매 퍼프·소맷부리 턱(절개 3개 · 턱은 중심 쪽 · 박기 끝, P.47) — 화면 검토용 시안", "턱 2.00 → 중심", "중심 ← 턱 2.00", "→ 턱 4.00 ←", "박기 끝 1.50 (소맷부리에서)", "양옆 2.00", "가운데 4.00", "중심선", "절개", "기준점", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "→ 소맷부리 틈 = 턱(중심 쪽으로 접음 · 박기 끝까지 박음) · 커프스 없음", "점선·음영·사선 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^기준점\(뒤\) \+\d+\.\d\d°$/, /^기준점\(앞\) \+\d+\.\d\d°$/, /^박기 끝 1\.50: 소맷부리 ~ 박기 끝 띠에서 다리가 맞붙어/]],
    ["O", "Ⓞ", { sleeveLengthCm: 20, innerOffsetCm: 1.25, cutSpacingCm: 2.5, spreadCm: 2, stitchEndCm: 1.5 }, null, ["소매 Ⓞ · 턱트 슬리브(평행 절개 4개 · 소매산·소맷부리 턱 바깥쪽, P.47) — 화면 검토용 시안", "SP · 중심선(자르지 않음)", "절개", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "→ 틈 4곳 = 턱(소매산·소맷부리 모두 바깥쪽으로 접음)", "점선·음영·사선 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^뒤 소매산\(턱 접음\) \d+\.\d\d$/, /^소맷부리 재단 \d+\.\d\d · 봉제\(턱 접음\) \d+\.\d\d$/, / cm · 소매통 32\.07 → 40\.07$/, /^소매산\(턱 접음\) 앞 /]],
    // §12
    ["L", "Ⓛ", { sleeveLengthCm: 20, upperArmCm: 26 }, null, ["소매 Ⓛ · 반소매 퍼프(소매산 기준점 절개 3개 · 소맷부리 개더 0.5배, P.46) — 화면 검토용 시안", "SP · 소매 중심(결)", "2⊠ 6.47", "커프스 달림 ● = 위팔 둘레 26.00 + 4 = 30.00 · 폭 1.00 (치수 정보 — 커프스 조각 없음)", "중심선", "절개", "기준점", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 20.00 · 위팔 둘레 26.00", "→ 소맷부리만 벌림 · 중심선이 잘려 O 는 갈라짐", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^기준점\(뒤\) \+\d+\.\d\d°$/, /^■ = Ⓐ 소매통 32\.07 − ● = 2\.07 · /, /^소매산 총 .* \(소매산은 늘리지 않음 — 개더는 소맷부리\)$/, /^소매산\(최종 실측\) 앞 .* \(Ⓐ 대비 앞 /, /^이세\(실측 = 최종 소매산 − AH · 소매산 개더 없음\) 앞 \+/]],
    ["L", "Ⓛ ■<0", { sleeveLengthCm: 20, upperArmCm: 30 }, null, [], [/^■ = Ⓐ 소매통 32\.07 − ● = -1\.93 · /]],
    ["M", "Ⓜ", { sleeveLengthCm: 20, upperArmCm: 26, riseCm: 0.5 }, null, ["소매 Ⓜ · 반소매 퍼프(절개 5개 · 가운데 평행 + 소매산 기준점 회전 · 상승 · 소맷부리 개더 0.7배, P.46) — 화면 검토용 시안", "새 꼭대기(틈 가운데) · 결", "상승 0.50", "4⊠ 7.57 (평행)", "중심선(평행)", "절개", "기준점", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 20.00 · 위팔 둘레 26.00 · 소매산 상승 0.50", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^AH \d+\.\d\d · 이세\+개더 \+\d+\.\d\d$/, /^기준점\(뒤 안쪽\) \+\d+\.\d\d°$/, /^■ = Ⓐ 소매통 32\.07 − ● = 2\.07 · /, /^Ⓐ 소매산 .* \(이세\+개더 총량\)$/, /^최종 소매산 − AH = 이세 \+ 개더 총량 앞 \+/]],
    ["M", "Ⓜ Ⓐ 길이 없음", { sleeveLengthCm: 20, upperArmCm: 26, riseCm: 0.5 }, P => { P.working.sleeveM.meta.capLengthsA = null; }, [], [/^소매산 총 \d+\.\d\d · AH 총 \d+\.\d\d · 이세\(실측\) 총 \+\d+\.\d\d$/]],
    // §13
    ["J", "Ⓙ", { sleeveLengthCm: 52, palmCircumferenceCm: 21, riseCm: 0.7 }, null, ["소매 Ⓙ · 퍼프(중심선 평행 벌림 · 소매산 상승 · 소맷부리 개더, P.45) — 화면 검토용 시안", "새 꼭대기(틈 가운데) · 결", "상승 0.70", "∅ 8.73 (좌우 ∅/2 4.37)", "커프스 달림 ● = 손바닥 21.00 + 3 = 24.00 · 폭 1.00 (치수 정보 — 커프스 조각 없음)", "← ∅/2 · 중심선 · ∅/2 →", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 52.00 · 손바닥 21.00 · 소매산 상승 0.70", "→ ③ 틈 가운데 꼭대기를 상승만큼 올려 소매산을 잇는다 · 소맷부리는 직선", "회색 점선 = 참고 도안(재단선 아님) · 완성 Ⓙ 는 왼쪽 남색 실선", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^■ = Ⓐ 소맷부리 32\.07 − ● = 8\.07 · ∅ = 0\.7● − ■ = 8\.73 · /, /^AH \d+\.\d\d · 이세\+개더 \+\d+\.\d\d$/, /^Ⓐ 소매산 .* \(이세\+개더 총량\)$/, /^최종 소매산 − AH = 이세 \+ 개더 총량 앞 \+/]],
    ["J", "Ⓙ Ⓐ 길이 없음", { sleeveLengthCm: 52, palmCircumferenceCm: 21, riseCm: 0.7 }, P => { P.working.sleeveJ.meta.capLengthsA = null; }, [], [/^소매산 총 \d+\.\d\d · AH 총 \d+\.\d\d · 이세\(실측\) 총 \+\d+\.\d\d$/]],
    ["K", "Ⓚ", { sleeveLengthCm: 52, palmCircumferenceCm: 21, riseCm: 0.7 }, null, ["소매 Ⓚ · 퍼프(Ⓙ 방법 + 소매산 기준점 절개 2개 · 소맷부리 개더 1.5배, P.45) — 화면 검토용 시안", "새 꼭대기(틈 가운데) · 결", "상승 0.70", "∅/3 9.31", "∅/3 9.31 (평행)", "커프스 달림 ● = 손바닥 21.00 + 3 = 24.00 · 폭 1.00 (치수 정보 — 커프스 조각 없음)", "중심선", "절개", "기준점", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 52.00 · 손바닥 21.00 · 소매산 상승 0.70", "회색 점선 = 참고 도안(재단선 아님) · 완성 Ⓚ 는 왼쪽 남색 실선", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^기준점\(뒤\) 회전 \d+\.\d\d°$/, /^기준점\(앞\) 회전 \d+\.\d\d°$/, /^■ = Ⓐ 소맷부리 32\.07 − ● = 8\.07 · ∅ = 1\.5● − ■ = 27\.93 · /, /^AH \d+\.\d\d · 이세\+개더 \+\d+\.\d\d$/, /^Ⓐ 소매산 .* \(이세\+개더 총량\)$/, /^최종 소매산 − AH = 이세 \+ 개더 총량 앞 \+/]],
    ["K", "Ⓚ Ⓐ 길이 없음", { sleeveLengthCm: 52, palmCircumferenceCm: 21, riseCm: 0.7 }, P => { P.working.sleeveK.meta.capLengthsA = null; }, [], [/^소매산 총 \d+\.\d\d · AH 총 \d+\.\d\d · 이세\(실측\) 총 \+\d+\.\d\d$/]],
    // §14
    ["H", "Ⓗ", { sleeveLengthCm: 52, elbowLengthCm: 31.4, palmCircumferenceCm: 21, dropCm: 3.5 }, null, ["소매 Ⓗ · 퍼프(EL 아래 절개 · 소맷부리 개더, P.44) — 화면 검토용 시안", "SP · 소매 중심(결)", "SP→소맷부리(중심) 55.36 (입력 소매길이 52.00)", "★ 3.50", "EL 31.40 (위는 Ⓐ 그대로)", "음영 = 벌어진 틈(종이 덧댐)", "커프스 달림 ● = 손바닥 21.00 + 3 = 24.00 · 폭 1.00 (치수 정보 — 커프스 조각 없음)", "■ = Ⓐ 소맷부리 32.07 − ● = 8.07 · ∅ = ● − ■ = 15.93 · 절개마다 5.31", "a(중심선)", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 52.00 · EL 31.40 · 손바닥 21.00 · ★ 3.50", "→ ③ 바깥 두 조각을 ☆ 에서 돌려 b 벌림(∅/3) · EL 위는 고정", "회색 점선 = 참고 도안(재단선 아님) · 완성 Ⓗ 는 왼쪽 남색 실선", "녹색 = 원래 종이(아래변 = 원래 밑단 — 남색선 밖 녹색 = 파낸 곳) · 음영 = 벌어진 틈(덧댄 종이) · 남색 실선 = 최종 재단선", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^☆ 기준점\(바깥 \d+\.\d\d°\)$/, /^AH \d+\.\d\d · 이세 \+\d+\.\d\d$/, /^소매산 총 .* \(소매산 = Ⓐ — 소맷부리 개더와 별개\)$/, /덧댐 최대 \d+\.\d\d$/, / · 이전 8점 곡선 대비 [+-]\d+\.\d\d$/, / · 곡률 이음 연속$/, /^소매산\(= Ⓐ\) 앞 /]],
    ["H", "Ⓗ 1cm 초과", { sleeveLengthCm: 52, elbowLengthCm: 31.4, palmCircumferenceCm: 21, dropCm: 3.5 }, P => { P.working.sleeveH.meta.hem.fair.largeDeviationNote = D.ko["note.design-sleeve-h.large-deviation-note-1"]; }, [], [/덧댐 최대 \d+\.\d\d · 1cm 초과\(Ⓗ 승인 범위\)$/, / · 곡률 이음 연속 · 파임\/덧댐 1cm 초과 — 김님 2026-10-12 Ⓗ 검토 범위 승인/]],
    ["H", "Ⓗ 중심 길이 없음", { sleeveLengthCm: 52, elbowLengthCm: 31.4, palmCircumferenceCm: 21, dropCm: 3.5 }, P => { P.working.sleeveH.meta.centerLength.spreadCm = null; }, ["소매길이 52.00", "소매길이: 입력 52.00 · 펼친 중심 SP→소맷부리 — cm (★ 로 늘어남 — 보정 안 함)"], []],
    ["I", "Ⓘ", { sleeveLengthCm: 52, palmCircumferenceCm: 21 }, null, ["소매 Ⓘ · 퍼프(소매산 기준점 절개 3개 · 소맷부리 개더, P.44) — 화면 검토용 시안", "SP · 소매 중심(결)", "소매길이 52.00", "∅/3 5.31", "커프스 달림 ● = 손바닥 21.00 + 3 = 24.00 · 폭 1.00 (치수 정보 — 커프스 조각 없음)", "중심선", "절개", "기준점", "벌리기 전 절개 도안(참고) — 출발 Ⓐ · 현재 입력", "소매길이 52.00 · 손바닥 21.00", "→ 소맷부리에서 틈마다 ∅/3 5.31 · 중심선이 잘려 O 는 갈라짐", "회색 점선 = 참고 도안(재단선 아님) · 완성 Ⓘ 는 왼쪽 남색 실선", "녹색 = 원래 종이 4조각(아래변 = 원래 밑단) · 음영 = 벌어진 틈(덧댄 종이) · 남색 실선 = 최종 재단선", "점선·음영 = 설명용(재단선 아님) · 남색 실선 = 최종 재단선"], [/^SP 기준\(가운데 대칭 ±\d+\.\d\d°\)$/, /^기준점\(뒤\) \+\d+\.\d\d°$/, /^기준점\(앞\) \+\d+\.\d\d°$/, /^■ = Ⓐ 소맷부리 32\.07 − ● = 8\.07 · .* · O 는 중심선 절개로 갈라짐\(기준 = SP\)$/, /^소매산 총 .* · 소매산 꺾임 3곳 재제도\(잠정 ℓ\)$/, /^소매산\(실측\) 앞 .* \(Ⓐ 대비 앞 /]],
    ["I", "Ⓘ Ⓐ·중심 길이 없음", { sleeveLengthCm: 52, palmCircumferenceCm: 21 }, P => { P.working.sleeveI.meta.capLengthsA = null; P.working.sleeveI.meta.centerLength.spreadCm = null; }, [], [/ · 펼친 중심 — cm$/, /^소매산\(실측\) 앞 \d+\.\d\d · 뒤 \d+\.\d\d cm · 이세\(실측\) 앞 /]],
    // §15
    ["F", "Ⓕ", { sleeveLengthCm: 52, tuckCm: 1.5 }, null, ["소매 Ⓕ · 턱 소매(평행 절개 4개 · 소맷부리 기준점, P.43)", "뒤", "앞", "SP · 소매 중심(결)", "소매길이 52.00", "턱 1.50", "기준점 = 절개선 소맷부리 끝(소맷부리는 벌어지지 않음)", "음영 = 턱 분량(재단 패턴에 포함) · 사선 = 턱 표시", "턱 각 1.50 × 4 = 6.00 · 절개선 중심 ±1·±3cm · 가운데 띠 고정", "턱 방향: 바깥쪽으로 접음 · 소매 중심 쪽 천이 위(김님) · 박기 끝 미확정", "점선·음영·사선 = 설명용(재단선 아님) · 남색 실선 = 재단 외곽", "턱 방향: 바깥쪽으로 접음 · 소매 중심 쪽 천이 위 · 박기 끝 미확정(표시 안 함)"], [/^뒤 소매산\(턱 접음\) \d+\.\d\d$/, /^앞 소매산\(턱 접음\) \d+\.\d\d$/, /^AH \d+\.\d\d · 이세 \+\d+\.\d\d$/, /^소맷부리\(곡선\) 32\.07 · Ⓐ 대비 [+-]\d\.\d{4}$/, /^소매통 32\.07 → 36\.48 · 소맷부리\(자연 곡선\) 32\.07 · 소매산 높이 그대로 · 옆선 앞 /, /^소매산 총 .* · 이세\(실측\) 총 \+\d+\.\d\d \(턱 접은 길이\)$/, /^재단선 소매산\(펼침\) 총 \d+\.\d\d · 쐐기 위 산 모양 = /, /^소매통 32\.07 → 36\.48 cm · 소매산 높이 그대로 · 소매길이 52\.00$/, / · Ⓐ 32\.07 · 차 [+-]\d\.\d{4} cm$/, /^소매산\(턱 접음·봉제\) 앞 /, /^이세\(턱 접은 소매산 실측\) 앞 \+/]],
    ["F", "Ⓕ 2cm 초과", { sleeveLengthCm: 52, tuckCm: 2.5 }, null, ["턱 2.50", "⚠ 턱 분량이 2cm 를 넘어 안쪽 두 턱의 접힌 천이 가운데 띠 아래에서 겹칩니다(두께 확인)"], []],
    ["G", "Ⓖ", { sleeveLengthCm: 52, tuckCm: 1.5, starCm: 3 }, null, ["소매 Ⓖ · 턱 소매(소매산 높이 2등분 위 a·b 절개, P.43)", "SP · 소매 중심(결)", "SP′→소맷부리 55.00 (입력 소매길이 52.00 + ★)", "★ 3.00", "a 턱 1.50", "b 턱 1.50", "음영 = 벌어진 틈(종이 덧댐) · 사선 = 턱 표시", "턱 각 1.50 × 4 · ★ 가운데 상승 3.00 (독립 설정값) · 2등분 선 위만 절개", "턱 방향: 바깥쪽으로 접음 · 소매 중심 쪽 천이 위 · 박기 끝 미확정", "점선·음영·사선 = 설명용(재단선 아님) · 남색 실선 = 재단 외곽"], [/^뒤 소매산\(턱 접음\) \d+\.\d\d$/, /^☆ 기준점\(바깥 회전 \d+\.\d\d°\)$/, /^진동밑 연장 \d\.\d\d\(시안\)$/, /^b 접을 때 단차 \d\.\d\d → 재제도로 정리$/, /^소매산 높이 13\.65 → 16\.65 · 진동밑~b 위끝 턱 접은 상태 재제도 · 소맷부리 \d+\.\d\d\(그대로\)$/, /^진동밑 연장\(시안\) 뒤 .* → 소매통 32\.07 → 33\.57 · 옆선 뒤 /, /^소매산 총 .* \(턱 접은 길이\)$/, /^재단선 소매산\(펼침\) 총 \d+\.\d\d · Ⓐ 소매산 \d+\.\d\d$/, / cm → 소매통 32\.07 → 33\.57 · 옆선 뒤 .* \(차 \d\.\d{3}\) · 연장 전 봉제 소매산 뒤 /, /^고정 중심 O\(중심선 × 위팔선\) .* \(길이 보정 안 함, 김님\)$/, /^b 턱 단차\(접을 때\) 뒤 /]],
    // §16
    ["D", "Ⓓ", { sleeveLengthCm: 52 }, null, ["소매 Ⓓ · 플레어(절개 2개 잘라서 벌림, P.42)", "뒤", "앞", "SP · 소매 중심(결)", "소매길이 52.00", "∅/2 8.02", "벌린 틈(음영) = 잘라서 벌린 플레어", "플레어 ∅ = 소매통 32.07 × 0.5 = 16.03 · 절개마다 ∅/2 8.02", "점선·음영 = 설명용(재단선 아님, 벌린 틈은 처리 과정) · 남색 실선 = 재단 외곽", "플레어 소매 Ⓓ · 소매 Ⓐ 에서 절개 2개를 기준점 중심으로 잘라서 벌림 (P.42)", "플레어 ∅ = 소매통 32.07 × 0.5 = 16.03 · 절개마다 8.02 (실제 뒤 8.02 · 앞 8.02)"], [/^출발 Ⓐ 위팔선\(참고\) 32\.07 · 소매산 높이 13\.65$/, /^뒤 소매산 \d+\.\d\d$/, /^AH \d+\.\d\d · 이세 \+\d+\.\d\d$/, /^기준점\(뒤\) 회전 \d+\.\d\d°$/, /^기준점\(앞\) 회전 \d+\.\d\d°$/, /^소맷부리\(곡선, 6 끝점 통과\) \d+\.\d\d · 벌리기 전 32\.07 · 옆선 앞 \d+\.\d\d \/ 뒤 \d+\.\d\d$/, /^소매산 총 \d+\.\d\d · AH 총 \d+\.\d\d · 이세\(실측\) 총 \+\d+\.\d\d$/, /^소매산 기준점 꺾임 재제도\(잠정 구간 뒤 \d+\.\d\d · 앞 \d+\.\d\dcm\)$/, /^옆 조각 회전\(기준점 중심\) 뒤 \d+\.\d\d° · 앞 \d+\.\d\d° · 소매길이 52\.00$/, /^소맷부리\(곡선\) \d+\.\d\d cm \(벌리기 전 32\.07\) · 옆선 앞 /, /^소매산: 기준점 꺾임을 자연스럽게 다시 그림\(잠정 구간 뒤 \d+\.\d\d · 앞 \d+\.\d\dcm\)$/, /^AH 앞 \d+\.\d\d · 뒤 \d+\.\d\d · 총 \d+\.\d\d cm$/, /^소매산 앞 \d+\.\d\d · 뒤 \d+\.\d\d · 총 \d+\.\d\d cm$/, /^이세\(실측\) 앞 \+\d+\.\d\d · 뒤 \+\d+\.\d\d · 총 \+\d+\.\d\d cm$/]],
    ["E", "Ⓔ", { sleeveLengthCm: 52 }, null, ["소매 Ⓔ · 플레어(절개 3개 잘라서 벌림, P.42)", "SP · 소매 중심(결)", "소매길이 52.00", "∅/3 10.69", "벌린 틈(음영) = 잘라서 벌린 플레어", "플레어 ∅ = 소매통 32.07 × 1 = 32.07 · 틈마다 ∅/3 10.69 (가운데 SP 대칭 → 바깥)", "점선·음영 = 설명용(재단선 아님, 벌린 틈은 처리 과정) · 남색 실선 = 재단 외곽", "플레어 소매 Ⓔ · 소매 Ⓐ 에서 절개 3개(가운데 SP 대칭 → 바깥)로 잘라서 벌림 (P.42)", "플레어 ∅ = 소매통 32.07 × 1 = 32.07 · 틈마다 10.69 (실제 뒤 10.69 · 가운데 10.69 · 앞 10.69)"], [/^SP 기준\(가운데 대칭 ±\d+\.\d\d°\)$/, /^기준점\(뒤\) \+\d+\.\d\d°$/, /^기준점\(앞\) \+\d+\.\d\d°$/, /^소맷부리\(곡선, 8 끝점 통과\) \d+\.\d\d · 벌리기 전 32\.07 · 옆선 앞 /, /^소매산 총 \d+\.\d\d · AH 총 \d+\.\d\d · 이세\(실측\) 총 \+\d+\.\d\d$/, /^소매산 꺾임 3곳 재제도\(잠정 구간 뒤 \d+\.\d\d · SP \d+\.\d\d · 앞 \d+\.\d\dcm\)$/, /^회전 가운데 ±\d+\.\d\d°\(SP 대칭\) · 바깥 누적 뒤 \d+\.\d\d° · 앞 \d+\.\d\d° · 소매길이 52\.00$/, /^소맷부리\(곡선\) \d+\.\d\d cm \(벌리기 전 32\.07\) · 옆선 앞 /, /^소매산: 꺾임 3곳\(SP · 기준점\)을 자연스럽게 다시 그림\(잠정 구간 뒤 /]]].forEach(([line, tag, input, tweak, fix, pats]) => {
    const B = build(line, false, 0, input), key = "sleeve" + line, SEC = (/[DE]/.test(line) ? "16" : /[FG]/.test(line) ? "15" : /[HI]/.test(line) ? "14" : /[JK]/.test(line) ? "13" : /[LM]/.test(line) ? "12" : /[NO]/.test(line) ? "11" : "10") + ": ";
    ok(B.ok, SEC + tag + " 적용"); if (!B.ok) return;
    const { S, P } = B, A = S.W[key + "Apply"]; if (tweak) tweak(P);
    const st0 = J(P.working);
    const k = viewPQ(S, P, line, "ko"), e = viewPQ(S, P, line, "en"), j = viewPQ(S, P, line, "ja"), k2 = viewPQ(S, P, line, "ko");
    [["en", e], ["ja", j]].forEach(([L, v]) => { const h = v.texts.filter(t => HANGUL.test(t)); ok(!h.length && v.texts.length > 40, SEC + tag + " " + L + " 도면·참고 도안·계산 설명 한글 0 (" + h.length + ": " + h.slice(0, 3).join(" | ").slice(0, 160) + ")"); });
    ok(k.lay.some(l => l.compact), SEC + tag + " 작은 배율에서 번호 설명이 생김(머리글 검사 대상)");
    ok(J([k.texts, k.lay]) === J([k2.texts, k2.lay]), SEC + tag + " ko→en→ja→ko 뒤 ko 글자·배치 그대로");
    fix.forEach(s => ok(k.texts.indexOf(s) >= 0, SEC + tag + " ko 표기 «" + s.slice(0, 24) + "»"));
    pats.forEach(r => ok(k.texts.some(t => r.test(t)), SEC + tag + " ko 표기 " + String(r).slice(0, 40)));
    ok(!k.texts.some(t => /소매 ?폭(?!선)|카라/.test(t)), SEC + tag + " ko 확정 용어(«소매 폭»·«카라» 없음)");
    const nums = t => t.replace(/P\.\d+([–-]\d+)?/g, "").match(/[+−-]?\d+(\.\d+)?/g) || [];
    [["en", e], ["ja", j]].forEach(([L, v]) => { const bad = k.rows.filter((t, i) => J(nums(t)) !== J(nums(v.rows[i] || ""))); ok(k.rows.length === v.rows.length && !bad.length, SEC + tag + " " + L + " 모든 줄의 수치 = ko 와 같은 값·같은 순서 (" + bad.slice(0, 2).join(" | ").slice(0, 160) + ")"); });
    // 영어 설명 줄은 단어 단위로 나눠 한국어보다 넓어지지 않는다(넓으면 «화면 맞춤» 배율이 작아진다) — Ⓓ~Ⓘ 는 한국어 줄이 짧아 영어 열 너비(560px)를 넘지 않는지로 본다 · 낱말은 빠지지 않는다 · ko/ja 는 한 줄 그대로 · Ⓓ·Ⓔ 는 영어 줄이 모두 560px 안이라 나뉘지 않아도 된다
    { const em = t => { let w = 0; for (const c of t) w += c.charCodeAt(0) > 255 ? 1 : 0.58; return w; }, blk = v => v.lay[1].items.filter(i => /^block-/.test(i.id)), src = v => v.m.lines.filter(l => l.block !== undefined).map(l => l.text);
      const wk = Math.max(...blk(k).map(i => em(i.text))), we = Math.max(...blk(e).map(i => em(i.text)));
      ok((we <= wk || (/[D-I]/.test(line) && blk(e).every(i => em(i.text) * ({ title: 12, note: 8.5 }[i.cls] || 9) <= 560))) && (blk(e).length > src(e).length || (/[DE]/.test(line) && blk(e).length === src(e).length)) && blk(e).map(i => i.text).join(" ") === src(e).join(" "), SEC + tag + " en 설명 줄바꿈 — 폭 " + we.toFixed(0) + " ≤ ko " + wk.toFixed(0) + " · 낱말 그대로");
      ok([k, j].every(v => J(blk(v).map(i => i.text)) === J(src(v))), SEC + tag + " ko/ja 설명 줄은 나누지 않음"); }
    ok([e, j].every(v => REFX(k.m) === REFX(v.m) && REFX(k.marks) === REFX(v.marks)), SEC + tag + " 표시 모델·달림 끝 좌표 언어 무관(글자만 다름)");
    // 참고 도안은 소매 글자 오른쪽 끝 밖에 놓이므로 가로 자리만 글자 길이를 따른다 — 자리를 뺀 도안은 같다
    const rel = r => { const d = r.offsetCm, o = JSON.parse(REFX(r)); const w = x => { if (Array.isArray(x)) x.forEach(w); else if (x && typeof x === "object") Object.keys(x).forEach(n => { if (typeof x[n] === "number" && /^(x|minX|maxX|blockX|offsetCm)$/.test(n)) x[n] = +(x[n] - d).toFixed(6); else if (typeof x[n] === "number") x[n] = +x[n].toFixed(6); else w(x[n]); }); }; w(o); return J(o); };
    ok([e, j].every(v => v.refs.every((r, i) => (r && k.refs[i] ? rel(r) === rel(k.refs[i]) : r === k.refs[i]))), SEC + tag + " 참고 도안 모양 언어 무관");
    ok(J(P.working) === st0, SEC + tag + " 언어 전환 뒤 working 바이트 동일");
    const r = { stage: "A", reason: "invalid-sleeve-length" }; r.text = A.failText(r); A.reject(P, r);
    const bl = ["ko", "en", "ja"].map(L => { I.setLang(L, false); return A.infoLines(P); });
    ok(/^⚠ 차단: 출발 소매 Ⓐ: .+ · 화면의 소매는 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요$/.test(bl[0][1]) && bl.every(v => v.length === 2) && !bl[1].concat(bl[2]).some(t => HANGUL.test(t)), SEC + tag + " 차단 줄 ko 종전 표기 · en/ja 한글 0");
  });
  // 함께 쓰는 글자: 번역하지 않은 라인은 언어를 바꿔도 종전 글자 그대로
  [["A", { sleeveLengthCm: 52 }], ["B", { sleeveLengthCm: 52, palmCircumferenceCm: 21 }], ["C", { sleeveLengthCm: 52, elbowLengthCm: 31.4 }]].forEach(([line, input]) => {
    const { S, P, ok: on } = build(line, false, 0, input), see = L => { I.setLang(L, false); return J([SA(S).buildModel(P), SA(S).refModel(P, 10), SA(S).layout(SA(S).buildModel(P), 1)]); };
    ok(on && see("ko") === see("en") && see("ko") === see("ja") && /소매산 높이/.test(see("en")), "10: 라인 " + line + " 의 글자·배치 언어 무관(종전)");
  });
  // §5
  ok(D.ko["note.ui.sleeve-family-base"] === "원형 소매 기준 (기본)" && ["en", "ja"].every(L => typeof D[L]["note.ui.sleeve-family-base"] === "string" && !HANGUL.test(D[L]["note.ui.sleeve-family-base"])), "5: «원형 소매 기준 (기본)» 옵션 키 ko 원문 · en/ja 한글 없음");
  const UI = fs.readFileSync(path.join(ROOT, "js", "ui.js"), "utf8");
  ok(/base\.value = SLEEVE_BASE; base\.textContent = i18n\.t\("note\.ui\.sleeve-family-base"\)/.test(UI) && /op\.value === SLEEVE_BASE\)[^\n]*\n[^\n]*base\.textContent = i18n\.t\("note\.ui\.sleeve-family-base"\)/.test(UI) && UI.indexOf("원형 소매 기준 (기본)") < 0, "5: 옵션 값 SLEEVE_BASE 그대로 · 처음 만들 때와 언어 전환 때 같은 키");
  I.setLang("ko", false);
})();
process.on("exit", code => {
  console.log(`i18nSleeveTLabelCheck: ${PASS} pass, ${FAIL} fail`);
  if (FAIL) { console.log(fails.join("\n")); if (!code) process.exitCode = 1; }
});
