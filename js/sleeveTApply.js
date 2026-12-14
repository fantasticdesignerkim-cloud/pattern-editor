// ══════════════════════════════════════════════
// sleeveTApply.js — 소매 Ⓣ(designSleeveT, P.50 셔츠 슬리브 «몸판에 직접 제도»)를 design 프로젝트 상태에 연결한다. 시안(2026-10-28).
// DOM·storage 미접근(ui.js 가 호출). 입력 = 소매 길이(공용 소매길이 칸 · 기본값 없음) + 책 수치 설정값 8개 + 구현 관례 3개(★ 위치).
// ★ 출발 = 완료 몸판(bodiceResult, 읽기 전용) — 몸판 Ⓐ 인지 형상으로 확인한다(Ⓡ 와 같은 게이트 · P.51 «예는 몸판 Ⓐ»). 소매 Ⓐ·Ⓡ 결과는 쓰지 않는다.
// ★ 소유권: 파생 몸판(앞 AH 다트 → 옆 다트 · 뒤 그대로)과 한 장 소매는 working.sleeveT 가 들고 있다. working.geometry.front/back · bodiceResult 무변경.
//   working.geometry.sleeve 에는 다른 소매 라인처럼 한 장 소매만 미러링한다.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-T";
  var BODICE_A = "bunka-bodice-A";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "width-line": 1, "underarm-guide": 1, "cuff-guide": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }
  function keys() { return window.designSleeveT ? window.designSleeveT.KEYS.slice() : []; }

  var REASONS = {
    "no-bodice": i18n.ko("err.sleeve.no-bodice"),
    "bodice-not-a": i18n.ko("err.sleeve-t.bodice-not-a"),
    "placket-on-derived-failed": i18n.ko("err.sleeve-t.placket-on-derived-failed"),
    "bodice-a-reference-missing": i18n.ko("err.sleeve.bodice-a-reference-missing"),
    "bodice-read-failed": i18n.ko("err.sleeve.bodice-read-failed"),
    "front-ah-dart-not-found": i18n.ko("err.sleeve.front-ah-dart-not-found"),
    "front-ah-dart-unclosable": i18n.ko("err.sleeve.front-ah-dart-unclosable"),
    "side-dart-out-of-range": i18n.ko("err.sleeve.side-dart-out-of-range"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input-2"),
    "input-out-of-range": i18n.ko("err.sleeve.input-out-of-range"),
    "sleeve-length-too-short": i18n.ko("err.sleeve.sleeve-length-too-short"),
    "underarm-point-not-found": i18n.ko("err.sleeve.underarm-point-not-found"),
    "underarm-point-not-unique": i18n.ko("err.sleeve.underarm-point-not-unique"),
    "cap-offset-not-converged": i18n.ko("err.sleeve.cap-offset-not-converged"),
    "cap-length-unmatched": i18n.ko("err.sleeve.cap-length-unmatched"),
    "front-cuff-nonpositive": i18n.ko("err.sleeve.front-cuff-nonpositive-2"),
    "center-butt-mismatch": i18n.ko("err.sleeve.center-butt-mismatch"),
    "bodice-self-intersection": i18n.ko("err.sleeve.bodice-self-intersection"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection-3"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous-2"),
    "no-module": i18n.ko("err.sleeve-t.no-module"),
    "no-project": i18n.ko("err.sleeve.no-project")
  };
  // 화면 표시 전용(저장 문구 바이트는 그대로): 저장된 ko 거부 문구·실패 코드 «bodice-not-a» → 정정된 표시 키(박시 Ⓐ 형상 조건 · 전체 길이 앞 여밈·컷온 안단 지원).
  //   이전에 저장된 문구(현재와 같은 한 가지 표현 — git 이력 확인)도 같은 키로 해석한다. 그 밖의 문구는 종전처럼 fromKo.
  var BODICE_NOT_A_SAVED = [i18n.ko("err.sleeve-t.bodice-not-a")];
  function viewText(text, reason) {
    if (reason === "bodice-not-a" || (typeof text === "string" && BODICE_NOT_A_SAVED.indexOf(text) >= 0)) return i18n.t("err.sleeve-t.bodice-not-a-view");
    return i18n.fromKo(text);
  }
  function failText(r) { return !r ? "" : (REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓣ", code: r.reason }))); }
  function fail(r) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveT); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveT && w.sleeveT.blocked); }
  function displayGeometry(g) { var o = clone(g); o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; }); return o; }
  function paramsOf(x) { var o = {}; keys().forEach(function (k) { o[k] = x ? x[k] : undefined; }); return o; }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, p) {
    var ST = window.designSleeveT, BC = window.bodiceCheckpoint, RA = window.sleeveRApply;
    if (!ST || !BC || !RA || !window.designSleeveA || !window.designSleeveR) return fail({ reason: "no-module" });
    var bodice = BC.latest(project); if (!bodice) return fail({ reason: "no-bodice" });
    var d = ST.draftSleeveT(bodice, RA.bodiceAGeometry(project), p);
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), derivedBodice: d.derivedBodice, meta: d.meta, warnings: d.warnings, sourceBodiceHash: d.sourceBodiceHash };
  }
  function hashOf(o) { var s = JSON.stringify(o), h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16); }
  function stateOf(r) {   // 매개변수 = 엔진이 실제로 쓴 값(빈 칸 → 책 기본값으로 해석된 값)
    var used = r.meta.settings.inputs, p = {}; keys().forEach(function (k) { p[k] = used[k]; });
    return { presetId: PRESET_ID, bodicePresetId: BODICE_A, sourceBodiceHash: r.sourceBodiceHash, parameters: p, meta: clone(r.meta),
      derivedBodice: clone(r.derivedBodice), derivedHash: hashOf({ b: r.derivedBodice, s: r.geometry.outline }), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) return fail({ reason: "no-project" });
    var r = draft(project, paramsOf(params));
    if (!r.ok) return r;
    w.sleeveT = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveT };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveT) return false;
    w.sleeveT.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveT) return { ok: true, active: false };
    var r = draft(project, w.sleeveT.parameters);
    if (!r.ok) { w.sleeveT.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveT = stateOf(r);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveT };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveT = null; }

  function infoLines(project) {
    var w = work(project), s = w && w.sleeveT; if (!s) return [];
    var lines = [i18n.t("note.sleeve-t.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-t.info-blocked", { reason: viewText(s.blocked.text, s.blocked.reason) })); return lines; }   // 화면 전용 — 언어 전환 때 renderSleeveAInfo 가 다시 부른다
    var m = s.meta, p = m.settings.inputs, b = m.back, f = m.front, ch = m.capHeight;
    lines.push("경사: 어깨선 연장 " + f2(p.slopeRunCm) + " 에서 직각 뒤 " + f2(p.backSlopeDropCm) + " / 앞 " + f2(p.frontSlopeDropCm) + " → 중심선 · 소매길이 " + f2(p.sleeveLengthCm));
    lines.push("소매산 높이 ◉ " + f2(ch.cm) + " = 평균 어깨 길이 " + f2(ch.averageShoulderCm) + " (뒤 " + f2(ch.shoulderHeightsCm.back) + " · 앞 " + f2(ch.shoulderHeightsCm.front) + ", P.137 봉제 상태) × " + f2(ch.ratio));
    lines.push("소매산 = 몸판 진동(여유분 줄임 없음): 뒤 " + f2(m.cap.back) + " = " + f2(m.armhole.back) + " · 앞 " + f2(m.cap.front) + " = " + f2(m.armhole.front) + " · 이세 " + sgn(m.ease.total) + " · 진동과 차이 실측 뒤 바깥 " + f2(b.deviation.maxOutCm) + " · 앞 바깥 " + f2(f.deviation.maxOutCm) + " / 안 " + f2(f.deviation.maxInCm) + " (책 0.7 · 0.5)");
    lines.push("소매 폭 뒤 " + f2(b.widthCm) + " · 앞 " + f2(f.widthCm) + " = " + f2(m.widthCm) + " · 소맷부리 뒤 " + f2(m.cuff.back) + " (뒤 폭 × " + f2(m.cuff.ratio) + ") · ● " + f2(m.cuff.cutCm) + " · 앞 " + f2(m.cuff.front) + " (앞 폭 − ●) = " + f2(m.cuff.totalCm));
    lines.push("소매 밑선 뒤 " + f2(m.seams.underarm.back) + " · 앞 " + f2(m.seams.underarm.front) + " (차 " + sgn(m.seams.underarm.diffCm) + ") · 맞춤 표시 SP 에서 뒤 ‖ " + f2(m.notches.back.sCm) + " · 앞 | " + f2(m.notches.front.sCm) + " · SP 맞닿는 각 " + f2(m.joints.capAtSP) + "°");
    if (m.placket) lines.push(i18n.t("note.sleeve-t.info-placket", { o: f2(m.placket.overlapCm), f: f2(m.placket.facingWidthCm) }));   // 화면 전용 — 언어 전환 때 renderSleeveAInfo 가 다시 부른다
    lines.push("앞 AH 다트 → 옆(진동 아랫점 아래 " + f2(m.frontDart.sideDropCm) + ") " + f2(m.frontDart.angleDeg) + "° · 입구 " + f2(m.frontDart.widthCm) + " · 뒤 어깨 다트 그대로 · 원본 몸판 완료본 무변경 · 미확인: " + m.unconfirmed.map(i18n.fromKo).join(" / "));
    return lines;
  }

  window.sleeveTApply = Object.freeze({ PRESET_ID: PRESET_ID, keys: keys, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText, viewText: viewText });
})();
