// ══════════════════════════════════════════════
// sleeveGApply.js — 소매 Ⓖ(designSleeveG, P.43 «소매산 높이를 2등분해, 소매산만 절개선을 넣어 잘라서 벌린다»)를 design 프로젝트 상태에 연결한다.
// DOM·storage 미접근(ui.js 가 호출). sleeveFApply 와 같은 구조 + 입력 ★(가운데 상승).
//   · working.sleeveG (프리셋 id·출처 hash·입력(소매길이·턱 분량·★)·meta·경고·차단 사유) · working.geometry.sleeve (재단선 + 표시 construction)
// ★ 턱(기본 1.5 · 최대 2, 책)과 ★(기본 3)는 독립 입력 — 성립하지 않는 조합은 엔진의 기하 가드 사유로 거부한다(책 규칙처럼 꾸미지 않음).
// ★ 지배 ease = 턱을 접은(봉제 후) 소매산 길이 − AH(designSleeveG.capLengthsOf, 최종 geometry 실측).
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-G";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "half-line": 1, "star-lift": 1, "tuck-fold": 1, "tuck-place": 1 };   // tuck-mid(접혀 숨는 안쪽 꺾임)는 meta 에만
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-g.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-width": i18n.ko("err.sleeve.invalid-width"),
    "invalid-tuck": i18n.ko("err.sleeve-g.invalid-tuck"),
    "invalid-star": i18n.ko("err.sleeve-g.invalid-star"),
    "star-too-large": i18n.ko("err.sleeve-g.star-too-large"),
    "tuck-star-incompatible": i18n.ko("err.sleeve-g.tuck-star-incompatible"),
    "pieces-overlap": i18n.ko("err.sleeve-g.pieces-overlap"),
    "b-apex-invalid": i18n.ko("err.sleeve-g.b-apex-invalid"),
    "cut-below-half": i18n.ko("err.sleeve-g.cut-below-half"),
    "redraw-inflection": i18n.ko("err.sleeve-g.redraw-inflection"),
    "redraw-crosses-fold": i18n.ko("err.sleeve-g.redraw-crosses-fold"),
    "redraw-g1-break": i18n.ko("err.sleeve-g.redraw-g1-break"),
    "width-too-narrow": i18n.ko("err.sleeve-g.width-too-narrow"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "tuck-too-large": i18n.ko("err.sleeve-g.tuck-too-large"),
    "tuck-too-deep": i18n.ko("err.sleeve-g.tuck-too-deep"),
    "tuck-direction": i18n.ko("err.sleeve.tuck-direction"),
    "cap-unmeasured": i18n.ko("err.sleeve.cap-unmeasured"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-g.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓖ", code: r.reason }));
  }
  function fail(r, stage) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; if (r.outOfSupportedRange) o.outOfSupportedRange = true; if (stage) o.stage = stage; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveG); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveG && w.sleeveG.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, sleeveLengthCm, tuckCm, starCm) {
    var SA = window.designSleeveA, SG = window.designSleeveG, SAA = window.sleeveAApply;
    if (!SA || !SG || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SG.draftSleeveG(a, { tuckCm: tuckCm, starCm: starCm });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: { sleeveLengthCm: p.sleeveLengthCm, tuckCm: p.tuckCm, starCm: p.starCm }, meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = { sleeveLengthCm: params && params.sleeveLengthCm, tuckCm: params && params.tuckCm, starCm: params && params.starCm };
    var r = draft(project, p.sleeveLengthCm, p.tuckCm, p.starCm);
    if (!r.ok) return r;
    w.sleeveG = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveG };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveG) return false;
    w.sleeveG.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveG) return { ok: true, active: false };
    var p = w.sleeveG.parameters;
    var r = draft(project, p.sleeveLengthCm, p.tuckCm, p.starCm);
    if (!r.ok) { w.sleeveG.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveG = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveG };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveG = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  // 화면 표시용 줄(패턴명 · 턱·★ · 소매산 높이 · b 단차 · AH/봉제 소매산/재단 소매산/이세 geometry 실측).
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveG; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-g.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, tk = m.tuck.tucks, sb = m.sides.back, sf = m.sides.front;
    lines.push(i18n.t("note.sleeve-g.info-tuck", { v: f2(m.tuck.perTuckCm), ab: f2(tk["back-a"].openedCm), af: f2(tk["front-a"].openedCm), bb: f2(tk["back-b"].openedCm), bf: f2(tk["front-b"].openedCm), s: f2(m.star.cm) }));
    lines.push(i18n.t("note.sleeve-g.info-center", { v: f2(m.sleeveLengthCm - m.sp.y), l: f2(m.sleeveLengthCm), s: f2(m.star.cm) }));
    lines.push(i18n.t("note.sleeve-g.info-height", { b: f2(m.capHeightBeforeCm), a: f2(m.capHeightAfterCm), rb: f2(Math.abs(sb.betaDeg)), rf: f2(Math.abs(sf.betaDeg)) }));
    var eb = sb.underarmExtension, ef = sf.underarmExtension;
    lines.push(i18n.t("note.sleeve-g.info-ext", { eb: f2(eb.cm), ef: f2(ef.cm), w: f2(m.widthCm), wa: f2(m.widthAfterCm),
      b: f2(m.seams.backCm), f: f2(m.seams.frontCm), d: m.seams.diffCm.toFixed(3), sb: f2(eb.sewnBeforeCm), sf: f2(ef.sewnBeforeCm) }));
    lines.push(i18n.t("note.sleeve-g.info-step", { b: f2(sb.bLegs.stepCm), f: f2(sf.bLegs.stepCm) }));
    lines.push(i18n.t("note.sleeve-f.info-direction"));
    var BC = window.bodiceCheckpoint, SG = window.designSleeveG, bodice = BC && BC.latest(project);
    var lens = (SG && w.geometry && w.geometry.sleeve) ? SG.capLengthsOf(w.geometry.sleeve) : null;
    if (bodice && sewnAH(bodice)) {
      var ah = sewnAH(bodice);
      lines.push(i18n.t("note.sleeve-f.info-ah", { f: f2(ah.front), b: f2(ah.back), t: f2(ah.front + ah.back) }));
      if (lens) {
        var ef = lens.sewn.front - ah.front, eb = lens.sewn.back - ah.back;
        lines.push(i18n.t("note.sleeve-f.info-cap", { f: f2(lens.sewn.front), b: f2(lens.sewn.back), t: f2(lens.sewn.total), c: f2(lens.cut.total) }));
        lines.push(i18n.t("note.sleeve-f.info-ease", { f: sgn(ef), b: sgn(eb), t: sgn(ef + eb) }));
      }
    }
    return lines;
  }

  window.sleeveGApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
