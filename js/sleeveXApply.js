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
    var lines = ["기모노 슬리브 Ⓧ (시안) · 소매 붙임선 없이 몸판에서 이어진 소매 + 겨드랑이 별도 덧천 · 앞 AH 다트 → 목둘레(옆 이동 불가) · 뒤 어깨 다트는 열린 채 (P.54 · 제도 방법 P.144–145 · 닫는다·벌린다 P.161)"];
    if (s.blocked) { lines.push("⚠ 차단: " + i18n.fromKo(s.blocked.text) + " · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요"); return lines; }
    var m = s.meta, p = m.settings.inputs, sc = m.seams, fd = m.frontDart, g = m.gusset, wd = m.widthCm;
    lines.push("경사: 어깨선 연장 " + f2(p.slopeRunCm) + " 에서 직각 뒤 " + f2(p.backSlopeDropCm) + " / 앞 " + f2(p.frontSlopeDropCm) + " → 소매 중심선(소매 윗선) · 소매길이 " + f2(p.sleeveLengthCm) + " (SP 에서 중심선을 따라) · 중심선 기울기 뒤 " + f2(m.slope.backCenterDeg) + "° / 앞 " + f2(180 - m.slope.frontCenterDeg) + "°");
    lines.push("앞 AH 다트 → 목둘레: 닫음 " + f2(fd.angleDeg) + "° (입구 잔차 " + f3(fd.mouthResidualCm) + ") · 목 다트 폭 " + f2(fd.neckDartWidthCm) + " · 다리 " + f3(fd.legCm[0]) + " / " + f3(fd.legCm[1]) + " · 목 SNP 에서 " + f2(fd.positionRatio * 100) + "% (구현 관례) · 앞 어깨 기울기 " + f2(180 - m.slope.frontShoulderBeforeDeg) + "° → " + f2(180 - m.slope.frontShoulderAfterDeg) + "°");
    lines.push("겨드랑이: ★선 ~ 옆선 중점 Ⓑ → ø " + f2(m.phiCm) + " · 앞 Ⓕ = 옆선에서 뒤와 같은 ø · Ⓓ = 옆선 위 BL–WL 중점 · 소매 폭 ☆ 뒤 " + f2(wd.back) + " / 앞 " + f2(wd.front) + " · 소맷부리 뒤 " + f2(m.cuff.back) + " / 앞 " + f2(m.cuff.front) + " (● " + f2(m.cuff.cutCm) + " — 앞도 같은 분량)");
    lines.push("소매 밑선 뒤 " + f3(sc.underarm.back) + " = 앞 " + f3(sc.underarm.front) + " (구성상 같음) · 상부 봉제선(어깨 다트 닫음 + SP 곡선 + 중심선) 뒤 " + f3(sc.top.back) + " / 앞 " + f3(sc.top.front) + " (차 " + sgn(sc.top.back - sc.top.front, f3) + " — 기록만, 보정 없음) · 옆선 Ⓓ→WL " + f3(sc.sideSeam.back) + " / " + f3(sc.sideSeam.front));
    lines.push("덧천 맞춤: ① 뒤 몸판쪽 ▣ " + f3(sc.notch.back.bodyEdge) + " = 덧천 " + f3(sc.gusset.backBody) + " · ② 뒤 소매쪽 ▲ " + f3(sc.notch.back.sleeveEdge) + " = " + f3(sc.gusset.backSleeve) + " · ③ 앞 소매쪽 ※ " + f3(sc.notch.front.sleeveEdge) + " = " + f3(sc.gusset.frontSleeve) + " · ④ 앞 몸판쪽 ▣ " + f3(sc.notch.front.bodyEdge) + " = " + f3(sc.gusset.frontBody) + " · 폭선 ø+ø " + f2(g.widthCm) + " · 노치 쐐기 뒤 " + f2(m.notchWedgeDeg.back) + "° / 앞 " + f2(m.notchWedgeDeg.front) + "°");
    lines.push("소매산·AH 이세: 적용 안 됨 — 소매 달림선이 없는 몸판 일체형(원래 진동선은 제도 참고선으로만 남음) · 소맷부리 둘레 약 " + f2(m.circumference.cuffCm) + " · 팔꿈치 둘레 약 " + f2(m.circumference.elbowCm) + " 는 현 시안의 관찰값(보편 치수 아님)");
    lines.push("출처 구분 — 책: 8 · 1.6 / 0.7 · 3/4 · ★선–옆선 중점 · BL–WL 중점 · 앞 Ⓕ = 뒤 ø · 덧천 폭선 ø+ø / 구현 관례(설정값): 목 다트 위치 45% · SP 다듬기 2cm — 일반 공식 아님 · 3D 착용은 검증하지 않음(평면 변 길이·형상만)");
    return lines;
  }

  window.sleeveXApply = Object.freeze({ PRESET_ID: PRESET_ID, keys: keys, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
