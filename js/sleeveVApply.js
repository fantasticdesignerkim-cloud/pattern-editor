// ══════════════════════════════════════════════
// sleeveVApply.js — 소매 Ⓥ 래글런(designSleeveV, P.52 · 제도 방법 P.142–143)을 design 프로젝트 상태에 연결한다. 김님 확정 시안(2026-11-01).
// DOM·storage 미접근(ui.js 가 호출). 입력 = 소매 길이(공용 소매길이 칸 · 기본값 없음) + 책 수치 7개 + 이번 시안 설정값 14개(기본 = 확정값, 일반 공식 아님).
// ★ 출발 = 완료 몸판(bodiceResult, 읽기 전용) — 몸판 Ⓐ 인지 형상으로 확인한다(Ⓡ·Ⓣ 와 같은 게이트). 다른 소매 결과는 쓰지 않는다.
// ★ 소유권: 파생 몸판(앞·뒤 — 래글런선으로 자른 몸판)과 두 장 소매(뒤·앞 · 중심 솔기)는 working.sleeveV 가 들고 있다. working.geometry.front/back · bodiceResult 무변경.
//   working.geometry.sleeve 에는 다른 소매 라인처럼 소매(두 장)만 미러링한다.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-V";
  var BODICE_A = "bunka-bodice-A";
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function f3(v) { return (Math.round(v * 1000) / 1000).toFixed(3); }
  function sgn(v, f) { return (v >= 0 ? "+" : "") + (f || f2)(v); }
  function keys() { return window.designSleeveV ? window.designSleeveV.KEYS.slice() : []; }

  var REASONS = {
    "no-bodice": i18n.ko("err.sleeve.no-bodice"),
    "bodice-not-a": i18n.ko("err.sleeve-v.bodice-not-a"),
    "bodice-a-reference-missing": i18n.ko("err.sleeve.bodice-a-reference-missing"),
    "bodice-read-failed": i18n.ko("err.sleeve.bodice-read-failed"),
    "back-shoulder-dart-not-found": i18n.ko("err.sleeve.back-shoulder-dart-not-found"),
    "front-ah-dart-not-found": i18n.ko("err.sleeve.front-ah-dart-not-found"),
    "front-ah-dart-unclosable": i18n.ko("err.sleeve.front-ah-dart-unclosable"),
    "side-dart-out-of-range": i18n.ko("err.sleeve.side-dart-out-of-range"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input-2"),
    "input-out-of-range": i18n.ko("err.sleeve.input-out-of-range-2"),
    "sleeve-length-too-short": i18n.ko("err.sleeve.sleeve-length-too-short"),
    "raglan-guide-degenerate": i18n.ko("err.sleeve.raglan-guide-degenerate"),
    "front-bulge-unreachable": i18n.ko("err.sleeve.front-bulge-unreachable"),
    "lower-join-out-of-range": i18n.ko("err.sleeve.lower-join-out-of-range"),
    "raglan-leaves-bodice": i18n.ko("err.sleeve.raglan-leaves-bodice"),
    "star-out-of-range": i18n.ko("err.sleeve.star-out-of-range"),
    "front-cuff-nonpositive": i18n.ko("err.sleeve.front-cuff-nonpositive"),
    "under-curve-unreachable": i18n.ko("err.sleeve.under-curve-unreachable"),
    "under-curve-self-intersection": i18n.ko("err.sleeve.under-curve-self-intersection"),
    "back-dart-close-failed": i18n.ko("err.sleeve.back-dart-close-failed"),
    "release-beyond-star": i18n.ko("err.sleeve.release-beyond-star"),
    "release-curve-unreachable": i18n.ko("err.sleeve.release-curve-unreachable"),
    "fair-too-wide": i18n.ko("err.sleeve-v.fair-too-wide"),
    "sleeve-mirror": i18n.ko("err.sleeve.sleeve-mirror"),
    "bodice-self-intersection": i18n.ko("err.sleeve.bodice-self-intersection"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous-2"),
    "no-module": i18n.ko("err.sleeve-v.no-module"),
    "no-project": i18n.ko("err.sleeve.no-project")
  };
  function failText(r) { return !r ? "" : (REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓥ", code: r.reason }))); }
  function fail(r) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveV); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveV && w.sleeveV.blocked); }
  function paramsOf(x) { var o = {}; keys().forEach(function (k) { o[k] = x ? x[k] : undefined; }); return o; }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, p) {
    var SV = window.designSleeveV, BC = window.bodiceCheckpoint, RA = window.sleeveRApply;
    if (!SV || !BC || !RA || !window.designSleeveA || !window.designSleeveR || !window.designSleeveT) return fail({ reason: "no-module" });
    var bodice = BC.latest(project); if (!bodice) return fail({ reason: "no-bodice" });
    var d = SV.draftSleeveV(bodice, RA.bodiceAGeometry(project), p);
    if (!d.ok) return fail(d);
    return { ok: true, geometry: d.geometry, derivedBodice: d.derivedBodice, meta: d.meta, warnings: d.warnings, sourceBodiceHash: d.sourceBodiceHash };
  }
  function hashOf(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16); }
  function stateOf(r) {   // 매개변수 = 엔진이 실제로 쓴 값(빈 칸 → 기본값으로 해석된 값)
    var used = r.meta.settings.inputs, p = {}; keys().forEach(function (k) { p[k] = used[k]; });
    return { presetId: PRESET_ID, bodicePresetId: BODICE_A, sourceBodiceHash: r.sourceBodiceHash, parameters: p, meta: clone(r.meta),
      derivedBodice: clone(r.derivedBodice), derivedHash: hashOf({ b: r.derivedBodice, s: r.geometry.outline }), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) return fail({ reason: "no-project" });
    var r = draft(project, paramsOf(params));
    if (!r.ok) return r;
    w.sleeveV = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveV };
  }
  // 거부: 이전 형상은 그대로 두고 차단 표시만(완료 불가) — 상태·geometry 를 바꾸지 않는다.
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveV) return false;
    w.sleeveV.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveV) return { ok: true, active: false };
    var r = draft(project, w.sleeveV.parameters);
    if (!r.ok) { w.sleeveV.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveV = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveV };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveV = null; }

  function infoLines(project) {
    var w = work(project), s = w && w.sleeveV; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-v.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-t.info-blocked", { reason: i18n.fromKo(s.blocked.text) })); return lines; }
    var m = s.meta, p = m.settings.inputs, rb = m.raglan.back, rf = m.raglan.front, sc = m.seams;
    lines.push(i18n.t("note.sleeve-v.info-slope", { run: f2(p.slopeRunCm), b: f2(p.backSlopeDropCm), f: f2(p.frontSlopeDropCm), len: f2(p.sleeveLengthCm), h: f2(m.capHeight.cm), avg: f2(m.capHeight.averageShoulderCm), r: f2(m.capHeight.ratio) }));
    lines.push(i18n.t("note.sleeve-v.info-raglan", { bb: f3(rb.body.totalCm), sb: f3(rb.sleeve.totalCm), bf: f3(rf.body.totalCm), sf: f3(rf.sleeve.totalCm),
      b1: f3(rb.body.neckToNotchCm), b2: f3(rb.body.notchToStarCm), b3: f3(rb.body.starToUnderarmCm), f1: f3(rf.body.neckToNotchCm), f2: f3(rf.body.notchToStarCm), f3: f3(rf.body.starToUnderarmCm) }));
    lines.push(i18n.t("note.sleeve-v.info-center", { b: f3(sc.center.back), f: f3(sc.center.front), d: sgn(sc.center.diffCm, f3), ub: f3(sc.underarm.back), uf: f3(sc.underarm.front), cb: f2(sc.cuff.back), cf: f2(sc.cuff.front), cut: f2(m.cuff.cutCm) }));
    lines.push(i18n.t("note.sleeve-v.info-width", { b: f2(m.widthCm.back), f: f2(m.widthCm.front), sb: f2(p.backStarAboveMCm), sf: f2(p.frontStarAboveMCm),
      db: f2(m.lower.back.armholeDigFromStarCm), df: f2(m.lower.front.armholeDigFromStarCm), mb: f2(m.lower.back.armholeDigBelowMCm), mf: f2(m.lower.front.armholeDigBelowMCm) }));
    lines.push(i18n.t("note.sleeve-v.info-dart", { deg: f2(m.backDart.angleDeg), gap: f3(m.backDart.legGapCm), d: f2(m.frontDart.sideDropCm), fdeg: f2(m.frontDart.angleDeg) }));
    lines.push(i18n.t("note.sleeve-v.info-fair", { sh: f2(p.shoulderFairCm), sp: f2(p.spFairCm), cu: f2(p.cuffFairCm) }));
    lines.push(i18n.t("note.sleeve-v.info-lineage"));
    return lines;
  }

  window.sleeveVApply = Object.freeze({ PRESET_ID: PRESET_ID, keys: keys, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
