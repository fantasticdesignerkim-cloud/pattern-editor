// ══════════════════════════════════════════════
// sleeveRApply.js — 소매 Ⓡ(designSleeveR, P.49 돌먼 «몸판에 직접 제도»)를 design 프로젝트 상태에 연결한다. 시안(2026-10-27).
// DOM·storage 미접근(ui.js 가 호출). 입력 = 책 수치 설정값 10개(전부 기본값 있음 · 팔꿈치 둘레 기본 22).
// ★ 출발 = 완료 몸판(bodiceResult, 읽기 전용) — 몸판 Ⓐ 인지 형상으로 확인한다(같은 원형에서 계산한 Ⓐ 와 비교). 소매 Ⓐ 는 쓰지 않는다.
// ★ 소유권: 파생 몸판(앞·뒤 외곽)과 한 장 소매는 working.sleeveR 이 들고 있다. working.geometry.front/back · bodiceResult 는 바꾸지 않는다.
//   working.geometry.sleeve 에는 다른 소매 라인처럼 한 장 소매만 미러링한다(소매 피스 그리기·계측용).
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-R";
  var BODICE_A = "bunka-bodice-A";
  var KEYS = ["shoulderExtCm", "backSideEaseCm", "frontSideEaseCm", "capHeightCm", "sleeveLengthCm", "elbowGirthCm", "cuffAddCm", "hemDropCm", "armholeHandle", "capHandle"];
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "width-line": 1, "cuff-guide": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-bodice": i18n.ko("err.sleeve.no-bodice"),
    "bodice-not-a": i18n.ko("err.sleeve-r.bodice-not-a"),
    "bodice-a-reference-missing": i18n.ko("err.sleeve.bodice-a-reference-missing"),
    "bodice-read-failed": i18n.ko("err.sleeve.bodice-read-failed"),
    "back-shoulder-dart-not-found": i18n.ko("err.sleeve.back-shoulder-dart-not-found"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input-3"),
    "input-out-of-range": i18n.ko("err.sleeve-r.input-out-of-range"),
    "handle-out-of-range": i18n.ko("err.sleeve-r.handle-out-of-range"),
    "underarm-point-not-found": i18n.ko("err.sleeve-r.underarm-point-not-found"),
    "underarm-point-not-unique": i18n.ko("err.sleeve-r.underarm-point-not-unique"),
    "underarm-length-unmatched": i18n.ko("err.sleeve-r.underarm-length-unmatched"),
    "underarm-line-invalid": i18n.ko("err.sleeve-r.underarm-line-invalid"),
    "cuff-corner-conflict": i18n.ko("err.sleeve-r.cuff-corner-conflict"),
    "center-butt-mismatch": i18n.ko("err.sleeve.center-butt-mismatch"),
    "bodice-self-intersection": i18n.ko("err.sleeve.bodice-self-intersection"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection-3"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous-2"),
    "no-module": i18n.ko("err.sleeve-r.no-module"),
    "no-project": i18n.ko("err.sleeve.no-project")
  };
  function failText(r) { return !r ? "" : (REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓡ", code: r.reason }))); }
  function fail(r) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveR); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveR && w.sleeveR.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }
  // 게이트 비교용 몸판 Ⓐ 형상: 같은 원형(referenceGeometry)에서 Ⓐ 프리셋 매개변수로 계산(읽기 전용 · 상태 변경 없음).
  function bodiceAGeometry(project) {
    var DB = window.designBodice, BP = window.bodicePresets;
    if (!DB || !BP || !project || !project.referenceGeometry) return null;
    var params = BP.bodyParams(BODICE_A); if (!params) return null;
    return DB.computeGeometry(project.referenceGeometry, { body: params });
  }
  function paramsOf(x) { var o = {}; KEYS.forEach(function (k) { o[k] = x ? x[k] : undefined; }); return o; }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, p) {
    var SR = window.designSleeveR, BC = window.bodiceCheckpoint;
    if (!SR || !BC || !window.designSleeveA) return fail({ reason: "no-module" });
    var bodice = BC.latest(project); if (!bodice) return fail({ reason: "no-bodice" });
    var d = SR.draftSleeveR(bodice, bodiceAGeometry(project), p);
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), derivedBodice: d.derivedBodice, meta: d.meta, warnings: d.warnings, sourceBodiceHash: d.sourceBodiceHash };
  }
  function derivedHash(r) { return hashOf({ b: r.derivedBodice, s: r.geometry.outline }); }   // 파생 몸판 + 한 장 소매 형상(완료본 signature 에 들어간다)
  function hashOf(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16); }
  function stateOf(r) {   // 매개변수 = 엔진이 실제로 쓴 값(빈 칸 → 책 기본값으로 해석된 값) — 완료본 signature·다시 제도가 같은 값을 쓴다
    var used = r.meta.settings.inputs, p = {}; KEYS.forEach(function (k) { p[k] = used[k]; });
    return { presetId: PRESET_ID, bodicePresetId: BODICE_A, sourceBodiceHash: r.sourceBodiceHash, parameters: p, meta: clone(r.meta),
      derivedBodice: clone(r.derivedBodice), derivedHash: derivedHash(r), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) return fail({ reason: "no-project" });
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveR = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveR };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveR) return false;
    w.sleeveR.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveR) return { ok: true, active: false };
    var p = w.sleeveR.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveR.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveR = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveR };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveR = null; }

  function infoLines(project) {
    var w = work(project), s = w && w.sleeveR; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-r.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-t.info-blocked", { reason: i18n.fromKo(s.blocked.text) })); return lines; }
    var m = s.meta, p = m.settings.inputs, b = m.back, f = m.front, sm = m.seams;
    lines.push(i18n.t("note.sleeve-r.info-settings", { sh: f2(p.shoulderExtCm), sb: f2(p.backSideEaseCm), sf: f2(p.frontSideEaseCm), cap: f2(p.capHeightCm), len: f2(p.sleeveLengthCm),
      el: f2(p.elbowGirthCm), add: f2(p.cuffAddCm), drop: f2(p.hemDropCm), ha: f2(p.armholeHandle), hc: f2(p.capHandle) }));
    lines.push(i18n.t("note.sleeve-r.info-underarm", { b: f2(b.widthLineCm), f: f2(f.widthLineCm), w: f2(m.widthCm), ba: f2(b.lower.armholeLowerCm), bc: f2(b.lower.capLowerCm), fa: f2(f.lower.armholeLowerCm), fc: f2(f.lower.capLowerCm) }));
    lines.push(i18n.t("note.sleeve-r.info-ease", { ab: f2(m.armhole.back), af: f2(m.armhole.front), cb: f2(m.cap.back), cf: f2(m.cap.front), eb: sgn(m.ease.back), ef: sgn(m.ease.front), et: sgn(m.ease.total) }));
    lines.push(i18n.t("note.sleeve-r.info-cuff", { v: f2(m.cuff.attachCm), h: f2(m.cuff.formulaHemCm), m: f2(m.cuff.measuredHemCm), c: f2(m.cuff.attachCm), r: f2(m.cuff.gatherReferenceCm), g: f2(m.cuff.gatherActualCm) }));
    lines.push(i18n.t("note.sleeve-r.info-seams", { ub: f2(sm.underarm.back), uf: f2(sm.underarm.front), ud: sgn(sm.underarm.diffCm), sb: f2(sm.shoulder.back), sf: f2(sm.shoulder.front), sd: sgn(sm.shoulder.diffCm), db: f2(sm.side.back), df: f2(sm.side.front) }));
    lines.push(i18n.t("note.sleeve-r.info-darts") + " " + m.unconfirmed.map(i18n.fromKo).join(" / "));
    return lines;
  }

  window.sleeveRApply = Object.freeze({ PRESET_ID: PRESET_ID, KEYS: KEYS, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText, bodiceAGeometry: bodiceAGeometry });
})();
