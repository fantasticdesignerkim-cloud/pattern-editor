// ══════════════════════════════════════════════
// sleeveXApply.js — 소매 Ⓧ 기모노 슬리브(designSleeveX, P.54 · 제도 방법 P.144–145 · 닫는다·벌린다 P.161)를 design 프로젝트 상태에 연결한다.
// 2026-11-04 시안(김님 구현 승인 · Q1/Q2 확정 — 제품 완성 승인은 검증 후 별도). DOM·storage 미접근(ui.js 가 호출).
// 입력 = 소매 길이(공용 소매길이 칸 · 기본값 없음) + 책 수치 4개(경사 8 · 직각 뒤 1.6 / 앞 0.7 · 소맷부리 3/4) + 구현 관례 2개(목 다트 위치 45% · SP 다듬기 2cm).
// ★ 출발 = 완료 몸판(bodiceResult, 읽기 전용) — 몸판 Ⓐ 인지 형상으로 확인한다(Ⓥ·Ⓦ 와 같은 게이트). 다른 소매 결과는 쓰지 않는다.
// ★ 소유권: 몸판 일체형 뒤·앞(파생 몸판 — 소매 포함)과 별도 덧천은 working.sleeveX 가 들고 있다. working.geometry.front/back · bodiceResult 무변경.
//   working.geometry.sleeve = 덧천 한 장(소매 달림선이 없으므로 소매산·AH 이세는 적용되지 않는다).
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-X";
  var BODICE_A = "bunka-bodice-A";
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function f3(v) { return (Math.round(v * 1000) / 1000).toFixed(3); }
  function sgn(v, f) { return (v >= 0 ? "+" : "") + (f || f2)(v); }
  function keys() { return window.designSleeveX ? window.designSleeveX.KEYS.slice() : []; }

  var REASONS = {
    "no-bodice": i18n.ko("err.sleeve.no-bodice"),
    "bodice-not-a": i18n.ko("err.sleeve-x.bodice-not-a"),
    "bodice-a-reference-missing": i18n.ko("err.sleeve.bodice-a-reference-missing"),
    "bodice-read-failed": i18n.ko("err.sleeve.bodice-read-failed"),
    "back-shoulder-dart-not-found": i18n.ko("err.sleeve.back-shoulder-dart-not-found"),
    "front-ah-dart-not-found": i18n.ko("err.sleeve.front-ah-dart-not-found"),
    "front-ah-dart-unclosable": i18n.ko("err.sleeve.front-ah-dart-unclosable"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input-2"),
    "input-out-of-range": i18n.ko("err.sleeve-x.input-out-of-range"),
    "neck-dart-out-of-range": i18n.ko("err.sleeve-x.neck-dart-out-of-range"),
    "underarm-width-nonpositive": i18n.ko("err.sleeve-x.underarm-width-nonpositive"),
    "sleeve-width-nonpositive": i18n.ko("err.sleeve-x.sleeve-width-nonpositive"),
    "elbow-before-underarm": i18n.ko("err.sleeve-x.elbow-before-underarm"),
    "front-cuff-nonpositive": i18n.ko("err.sleeve.front-cuff-nonpositive"),
    "gusset-unclosable": i18n.ko("err.sleeve-x.gusset-unclosable"),
    "gusset-self-intersection": i18n.ko("err.sleeve-x.gusset-self-intersection"),
    "fair-too-wide": i18n.ko("err.sleeve-x.fair-too-wide"),
    "armhole-outside-pattern": i18n.ko("err.sleeve-x.armhole-outside-pattern"),
    "self-intersection": i18n.ko("err.sleeve-x.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous-2"),
    "no-module": i18n.ko("err.sleeve-x.no-module"),
    "no-project": i18n.ko("err.sleeve.no-project")
  };
  function failText(r) { return !r ? "" : (REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓧ", code: r.reason }))); }
  function fail(r) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveX); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveX && w.sleeveX.blocked); }
  function paramsOf(x) { var o = {}; keys().forEach(function (k) { o[k] = x ? x[k] : undefined; }); return o; }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, p) {
    var SX = window.designSleeveX, BC = window.bodiceCheckpoint, RA = window.sleeveRApply;
    if (!SX || !BC || !RA || !window.designSleeveA || !window.designSleeveR) return fail({ reason: "no-module" });
    var bodice = BC.latest(project); if (!bodice) return fail({ reason: "no-bodice" });
    var d = SX.draftSleeveX(bodice, RA.bodiceAGeometry(project), p);
    if (!d.ok) return fail(d);
    return { ok: true, geometry: d.geometry, derivedBodice: d.derivedBodice, meta: d.meta, warnings: d.warnings, sourceBodiceHash: d.sourceBodiceHash };
  }
  function hashOf(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16); }
  function stateOf(r) {   // 매개변수 = 엔진이 실제로 쓴 값(빈 칸 → 기본값으로 해석된 값)
    var used = r.meta.settings.inputs, p = {}; keys().forEach(function (k) { p[k] = used[k]; });
    return { presetId: PRESET_ID, bodicePresetId: BODICE_A, sourceBodiceHash: r.sourceBodiceHash, parameters: p, meta: clone(r.meta),
      derivedBodice: clone(r.derivedBodice), derivedHash: hashOf({ b: r.derivedBodice, g: r.geometry.outline }), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) return fail({ reason: "no-project" });
    var r = draft(project, paramsOf(params));
    if (!r.ok) return r;
    w.sleeveX = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveX };
  }
  // 거부: 이전 형상은 그대로 두고 차단 표시만(완료 불가) — 상태·geometry 를 바꾸지 않는다.
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveX) return false;
    w.sleeveX.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveX) return { ok: true, active: false };
    var r = draft(project, w.sleeveX.parameters);
    if (!r.ok) { w.sleeveX.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveX = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveX };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveX = null; }

  function infoLines(project) {
    var w = work(project), s = w && w.sleeveX; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-x.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-t.info-blocked", { reason: i18n.fromKo(s.blocked.text) })); return lines; }
    var m = s.meta, p = m.settings.inputs, sc = m.seams, fd = m.frontDart, g = m.gusset, wd = m.widthCm;
    lines.push(i18n.t("note.sleeve-x.info-slope", { run: f2(p.slopeRunCm), b: f2(p.backSlopeDropCm), f: f2(p.frontSlopeDropCm), len: f2(p.sleeveLengthCm), cb: f2(m.slope.backCenterDeg), cf: f2(180 - m.slope.frontCenterDeg) }));
    lines.push(i18n.t("note.sleeve-x.info-dart", { deg: f2(fd.angleDeg), res: f3(fd.mouthResidualCm), w: f2(fd.neckDartWidthCm), l1: f3(fd.legCm[0]), l2: f3(fd.legCm[1]), r: f2(fd.positionRatio * 100),
      s0: f2(180 - m.slope.frontShoulderBeforeDeg), s1: f2(180 - m.slope.frontShoulderAfterDeg) }));
    lines.push(i18n.t("note.sleeve-x.info-underarm", { o: f2(m.phiCm), b: f2(wd.back), f: f2(wd.front), cb: f2(m.cuff.back), cf: f2(m.cuff.front), cut: f2(m.cuff.cutCm) }));
    lines.push(i18n.t("note.sleeve-x.info-seams", { ub: f3(sc.underarm.back), uf: f3(sc.underarm.front), tb: f3(sc.top.back), tf: f3(sc.top.front), d: sgn(sc.top.back - sc.top.front, f3), sb: f3(sc.sideSeam.back), sf: f3(sc.sideSeam.front) }));
    lines.push(i18n.t("note.sleeve-x.info-gusset", { n1: f3(sc.notch.back.bodyEdge), g1: f3(sc.gusset.backBody), n2: f3(sc.notch.back.sleeveEdge), g2: f3(sc.gusset.backSleeve),
      n3: f3(sc.notch.front.sleeveEdge), g3: f3(sc.gusset.frontSleeve), n4: f3(sc.notch.front.bodyEdge), g4: f3(sc.gusset.frontBody), w: f2(g.widthCm), wb: f2(m.notchWedgeDeg.back), wf: f2(m.notchWedgeDeg.front) }));
    lines.push(i18n.t("note.sleeve-x.info-ease", { cu: f2(m.circumference.cuffCm), el: f2(m.circumference.elbowCm) }));
    lines.push(i18n.t("note.sleeve-x.info-lineage"));
    return lines;
  }

  window.sleeveXApply = Object.freeze({ PRESET_ID: PRESET_ID, keys: keys, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
