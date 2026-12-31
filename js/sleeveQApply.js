// ══════════════════════════════════════════════
// sleeveQApply.js — 소매 Ⓠ(designSleeveQ, P.48 하단 캡 슬리브 «소맷부리선을 그린다»)를 design 프로젝트 상태에 연결한다.
// DOM·storage 미접근(ui.js 가 호출). 입력: 소매산 높이 비율 하나(기본 1/4 = 0.25, 1/4 ~ 3/4). 기장·앞뒤 호 길이는 입력하지 않는다.
// ★ 출발 Ⓐ 는 같은 완료 몸판에서 고정 내부 기장(SOURCE_A_LENGTH)으로 제도해 소매산만 쓴다 — Ⓐ 기장은 Ⓠ 형상·출처 hash 와 무관(엔진 보장).
// ★ 몸판 달림 끝(뒤·앞) = 같은 몸판 보관 진동에서 진동 아랫점부터 소매에서 빠진 호(● · ∅) 만큼 잰 점 — 표시용. 몸판 geometry 는 읽기만 한다.
//   이어진 진동선(다트 입구 전)보다 호가 길면 위치를 정하지 않고 상태만 남긴다(임의 보정 없음 — 판단 필요).
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-Q";
  var SOURCE_A_LENGTH = 30;   // 출발 Ⓐ 제도용 내부 기장(소매산만 쓰므로 결과와 무관 — 사용자 입력 아님)
  var DISPLAY_CONSTRUCTION = { "center-line": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-q.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-height-ratio": i18n.ko("err.sleeve-q.invalid-height-ratio"),
    "height-ratio-out-of-range": i18n.ko("err.sleeve-q.height-ratio-out-of-range"),
    "hem-intersection-not-unique": i18n.ko("err.sleeve-q.hem-intersection-not-unique"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-q.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓠ", code: r.reason }));
  }
  function fail(r, stage) {
    var o = { ok: false, reason: r.reason };
    if (r.detail !== undefined) o.detail = r.detail;
    if (r.outOfSupportedRange) o.outOfSupportedRange = true;
    if (r.numericGuard) o.numericGuard = true;
    if (r.provisionalLimit) o.provisionalLimit = true;
    if (stage) o.stage = stage;
    o.text = failText(o);
    return o;
  }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveQ); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveQ && w.sleeveQ.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음). 출발 Ⓐ = 같은 몸판 · 입력 소매길이(기본 20)로 새로 제도.
  function draft(project, p) {
    var SA = window.designSleeveA, SQ = window.designSleeveQ, SAA = window.sleeveAApply, BC = window.bodiceCheckpoint;
    if (!SA || !SQ || !SAA || !BC) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, SOURCE_A_LENGTH);
    if (!a.ok) return fail(a, "A");
    var d = SQ.draftSleeveQ(a, { heightRatio: p.heightRatio });
    if (!d.ok) return fail(d);
    d.meta.attach = SQ.bodiceAttachEnds(BC.latest(project), d.meta.excludedArcCm);   // 몸판 달림 끝(표시용 · 몸판 무변경)
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function paramsOf(x) { return { heightRatio: x && x.heightRatio }; }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: paramsOf(p), meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveQ = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveQ };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveQ) return false;
    // attemptedInputs: 거부된 그 입력(입력칸 원문) — 화면이 다른 값으로 바뀌어 다음 적용이 몰래 다른 값으로 가지 않게 ui 가 그대로 되돌려 놓는다.
    w.sleeveQ.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveQ) return { ok: true, active: false };
    var p = w.sleeveQ.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveQ.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveQ = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveQ };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveQ = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveQ; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다. 차단 줄은 Ⓟ 키를 같이 쓴다.
    var lines = [i18n.t("note.sleeve-q.info-title", { r: s.parameters.heightRatio })];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, ex = m.excludedArcCm, at = m.attach;
    lines.push(i18n.t("note.sleeve-q.info-height", { r: m.settings.heightRatio, h: f2(m.capHeightCm), v: f2(m.capHeightCm * m.settings.heightRatio) }));
    lines.push(i18n.t("note.sleeve-q.info-result", { c: f2(m.centerLength.spreadCm), v: f2(m.hem.lengthCm) }));
    lines.push(i18n.t("note.sleeve-q.info-arc", { b: f2(ex.back), f: f2(ex.front), cb: f2(m.capLengths.back), cf: f2(m.capLengths.front) }));
    if (m.armholeCm) {
      lines.push(i18n.t("note.sleeve-q.info-sewn", { ab: f2(m.sewnArmholeCm.back), af: f2(m.sewnArmholeCm.front), eb: sgn(m.easeAfter.back), ef: sgn(m.easeAfter.front), tf: f2(m.armholeCm.front), tb: f2(m.armholeCm.back) }));
    }
    var stTxt = function (e) { return !e ? "-" : e.status === "ok" ? i18n.t(e.acrossClosedDart ? "note.sleeve-q.info-mark-dart" : "note.sleeve-q.info-mark-ok") : i18n.t("note.sleeve-q.info-mark-hold", { v: f2(e.reachedCm) }); };
    lines.push(i18n.t("note.sleeve-q.info-attach", { b: stTxt(at && at.back), f: stTxt(at && at.front) }));
    lines.push(i18n.t("note.sleeve-q.info-loop"));
    return lines;
  }

  window.sleeveQApply = Object.freeze({ PRESET_ID: PRESET_ID, SOURCE_A_LENGTH: SOURCE_A_LENGTH, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
