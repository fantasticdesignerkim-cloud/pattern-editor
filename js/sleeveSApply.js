// ══════════════════════════════════════════════
// sleeveSApply.js — 소매 Ⓢ(designSleeveS, P.49 하단 «Ⓡ 방법 + 소매 중심에 개더 분량 추가»)를 design 프로젝트 상태에 연결한다. 시안(2026-10-28).
// DOM·storage 미접근(ui.js 가 호출). 입력 = Ⓡ 설정값 10개 + 총 벌림 G(기본 12) + 띠 바깥 소매산 개더 범위(각, 기본 6).
// ★ 출처: 같은 완료 몸판에서 Ⓡ 를 **읽기 전용으로 다시 제도**(sleeveRApply.draft — 상태 변경 없음)한 결과만 쓴다.
//   working.sleeveR 를 만들거나 고치지 않는다(Ⓢ 가 Ⓡ 인 척하지 않음). Ⓡ 의 몸판 Ⓐ 형상 게이트·거부 사유·잠정 곡선 설정을 그대로 이어받는다.
// ★ 소유권: 파생 몸판(앞·뒤)과 한 장 소매는 working.sleeveS 가 들고 있다. working.geometry.front/back · bodiceResult 무변경.
//   working.geometry.sleeve 에는 다른 소매 라인처럼 한 장 소매만 미러링한다.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-S";
  var BODICE_A = "bunka-bodice-A";
  var S_KEYS = ["spreadCm", "capGatherSideCm"];
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "width-line": 1, "cuff-guide": 1, "old-center-back": 1, "old-center-front": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }
  function rKeys() { return window.sleeveRApply ? window.sleeveRApply.KEYS.slice() : []; }
  function keys() { return rKeys().concat(S_KEYS); }

  var REASONS = {
    "invalid-input": i18n.ko("err.sleeve.invalid-input-3"),
    "input-out-of-range": i18n.ko("err.sleeve-s.input-out-of-range"),
    "gather-zone-too-long": i18n.ko("err.sleeve-s.gather-zone-too-long"),
    "no-r-draft": i18n.ko("err.sleeve-s.no-r-draft"),
    "r-geometry-unreadable": i18n.ko("err.sleeve-s.r-geometry-unreadable"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous-2"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection-3"),
    "no-module": i18n.ko("err.sleeve-s.no-module"),
    "no-project": i18n.ko("err.sleeve.no-project")
  };
  function failText(r) {
    if (!r) return "";
    if (REASONS[r.reason]) return REASONS[r.reason];
    var RA = window.sleeveRApply, t = RA && RA.failText ? RA.failText(r) : "";   // Ⓡ 단계 거부(몸판 Ⓐ 아님 · 큰 둘레 충돌 등)는 Ⓡ 사유 그대로
    return t ? "Ⓡ 단계: " + t : (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓢ", code: r.reason }));
  }
  function fail(r) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveS); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveS && w.sleeveS.blocked); }
  function displayGeometry(g) { var o = clone(g); o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; }); return o; }
  function paramsOf(x) { var o = {}; keys().forEach(function (k) { o[k] = x ? x[k] : undefined; }); return o; }

  // 읽기 전용 제도: Ⓡ(같은 몸판·Ⓡ 입력) → Ⓢ. 상태 변경 없음.
  function draft(project, p) {
    var RA = window.sleeveRApply, SS = window.designSleeveS;
    if (!RA || !SS) return fail({ reason: "no-module" });
    var rp = {}; rKeys().forEach(function (k) { rp[k] = p ? p[k] : undefined; });
    var r = RA.draft(project, rp);
    if (!r.ok) return { ok: false, reason: r.reason, detail: r.detail, text: failText(r), stage: "R" };
    var d = SS.draftSleeveS(r, { spreadCm: p ? p.spreadCm : undefined, capGatherSideCm: p ? p.capGatherSideCm : undefined });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), derivedBodice: d.derivedBodice, meta: d.meta, rMeta: d.rMeta, warnings: d.warnings, sourceBodiceHash: d.sourceBodiceHash };
  }
  function hashOf(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16); }
  function stateOf(r) {   // 매개변수 = 실제로 쓴 값(빈 칸 → 책 기본값으로 해석된 값)
    var p = {}, ri = r.rMeta.settings.inputs, si = r.meta.settings.inputs;
    rKeys().forEach(function (k) { p[k] = ri[k]; }); S_KEYS.forEach(function (k) { p[k] = si[k]; });
    return { presetId: PRESET_ID, bodicePresetId: BODICE_A, sourceBodiceHash: r.sourceBodiceHash, parameters: p, meta: clone(r.meta), rMeta: clone(r.rMeta),
      derivedBodice: clone(r.derivedBodice), derivedHash: hashOf({ b: r.derivedBodice, s: r.geometry.outline }), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) return fail({ reason: "no-project" });
    var r = draft(project, paramsOf(params));
    if (!r.ok) return r;
    w.sleeveS = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveS };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveS) return false;
    w.sleeveS.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveS) return { ok: true, active: false };
    var r = draft(project, w.sleeveS.parameters);
    if (!r.ok) { w.sleeveS.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveS = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveS };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveS = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓡ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓡ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "Ⓡ 단계: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-s.info-r-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveS; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-s.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-t.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, g = m.gather.cap;
    lines.push(i18n.t("note.sleeve-s.info-spread", { g: f2(m.spreadCm), h: f2(m.halfShiftCm), h2: f2(m.halfShiftCm), w: f2(m.widthCm) }));
    lines.push(i18n.t("note.sleeve-s.info-gather", { z: f2(g.zoneCm), g: f2(g.addedCm), v: f2(g.sideCm) }));
    lines.push(i18n.t("note.sleeve-s.info-ease", { cb: f2(m.cap.back), cf: f2(m.cap.front), a: f2(m.armhole.total), e: sgn(m.ease.total), r: sgn(m.ease.baseRCm), g: f2(m.ease.addedGatherCm) }));
    lines.push(i18n.t("note.sleeve-s.info-cuff", { v: f2(m.cuff.attachCm), h: f2(m.cuff.formulaHemCm), m: f2(m.cuff.measuredHemCm), r: f2(m.cuff.rMeasuredHemCm), g: f2(m.spreadCm), a: f2(m.cuff.gatherActualCm) }));
    lines.push(i18n.t("note.sleeve-s.info-seams", { ub: f2(m.seams.underarm.back), uf: f2(m.seams.underarm.front) }) + " " + m.unconfirmed.map(i18n.fromKo).join(" / "));
    return lines;
  }

  window.sleeveSApply = Object.freeze({ PRESET_ID: PRESET_ID, S_KEYS: S_KEYS, keys: keys, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
