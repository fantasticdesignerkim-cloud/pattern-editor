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
    var lines = ["래글런 슬리브 Ⓥ (김님 확정 시안) · 몸판 Ⓐ 에 소매 달림선을 그리고 직접 제도 · 소매 두 장(중심 = 솔기, 맞댐 아님) · 앞 AH 다트 → 옆 · 뒤 어깨 다트 소매 쪽에서 닫음 (P.52 · 제도 방법 P.142–143 · 닫는다 P.160)"];
    if (s.blocked) { lines.push("⚠ 차단: " + i18n.fromKo(s.blocked.text) + " · 화면은 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요"); return lines; }
    var m = s.meta, p = m.settings.inputs, rb = m.raglan.back, rf = m.raglan.front, sc = m.seams;
    lines.push("경사: 어깨선 연장 " + f2(p.slopeRunCm) + " 에서 직각 뒤 " + f2(p.backSlopeDropCm) + " / 앞 " + f2(p.frontSlopeDropCm) + " → 중심선 · 소매길이 " + f2(p.sleeveLengthCm) + " · 소매산 높이 ◉ " + f2(m.capHeight.cm) + " = 평균 어깨 길이 " + f2(m.capHeight.averageShoulderCm) + " × " + f2(m.capHeight.ratio));
    lines.push("소매 달림선(몸판 = 소매): 뒤 " + f3(rb.body.totalCm) + " = " + f3(rb.sleeve.totalCm) + " · 앞 " + f3(rf.body.totalCm) + " = " + f3(rf.sleeve.totalCm) + " · 구간 뒤 목→① " + f3(rb.body.neckToNotchCm) + " · ①→★ " + f3(rb.body.notchToStarCm) + " · ★→아랫점 " + f3(rb.body.starToUnderarmCm) + " / 앞 " + f3(rf.body.neckToNotchCm) + " · " + f3(rf.body.notchToStarCm) + " · " + f3(rf.body.starToUnderarmCm));
    lines.push("중심 솔기 뒤 " + f3(sc.center.back) + " · 앞 " + f3(sc.center.front) + " (차 " + sgn(sc.center.diffCm, f3) + " — 기록만, 보정 없음) · 소매 밑선 뒤 " + f3(sc.underarm.back) + " · 앞 " + f3(sc.underarm.front) + " · 소맷부리 뒤 " + f2(sc.cuff.back) + " · 앞 " + f2(sc.cuff.front) + " (● " + f2(m.cuff.cutCm) + ")");
    lines.push("소매 폭 뒤 " + f2(m.widthCm.back) + " · 앞 " + f2(m.widthCm.front) + " · ★ = M 위 뒤 " + f2(p.backStarAboveMCm) + " / 앞 " + f2(p.frontStarAboveMCm) + " · 진동 파임 ★→아랫점 뒤 " + f2(m.lower.back.armholeDigFromStarCm) + " / 앞 " + f2(m.lower.front.armholeDigFromStarCm) + " (M 아래 " + f2(m.lower.back.armholeDigBelowMCm) + " / " + f2(m.lower.front.armholeDigBelowMCm) + ")");
    lines.push("뒤 어깨 다트: 끝 T → Ap(이등분선 ∩ 안내선) · " + f2(m.backDart.angleDeg) + "° 닫음 · 닫은 다리 끝 차 " + f3(m.backDart.legGapCm) + " → 가운데 점 정리 · 몸판 꼬리 메움 · 앞 AH 다트 → 옆(진동 아랫점 아래 " + f2(m.frontDart.sideDropCm) + ") " + f2(m.frontDart.angleDeg) + "°");
    lines.push("다듬기(시안 설정값): 뒤 어깨 닫은 자리 " + f2(p.shoulderFairCm) + " · SP " + f2(p.spFairCm) + " · 소맷부리 모서리 " + f2(p.cuffFairCm) + "(밑선과 직각) · 원본 몸판 완료본 무변경");
    lines.push("출처 구분 — 책: 목 2/3 · 가장 안쪽 ⟂ BL · 뒤 중간점 / 앞 2/3 · 경사 8:3.4 / 8:4 · 앞 0.6 · 3/4 · 소맷부리 뒤 폭 × 3/4(앞 같은 분량) / 이번 확정 시안 설정값: ★ 위치 · 아랫점 폭 · 핸들 · 해제 곡선 · 진동 합류 · 다듬기 폭 — 일반 공식 아님");
    return lines;
  }

  window.sleeveVApply = Object.freeze({ PRESET_ID: PRESET_ID, keys: keys, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
