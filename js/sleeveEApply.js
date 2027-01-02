// ══════════════════════════════════════════════
// sleeveEApply.js — 소매 Ⓔ(designSleeveE, P.42 플레어 «절개선을 3개 넣고 잘라서 벌린다»)를 design 프로젝트 상태에 연결한다. DOM·storage 미접근(ui.js 가 호출).
//
// sleeveCApply 와 같은 구조다. 완성된 bodiceResult 를 **읽기 전용으로** Ⓐ 로 제도(draftSleeveA)하고, 그 결과를 Ⓔ 의 출발 원형으로 draftSleeveE 에 넘긴다.
//   · working.sleeveE (프리셋 id·출처 hash·입력(소매길이)·확인용 meta·경고·차단 사유)
//   · working.geometry.sleeve (render/layout 미러 — 최종 곡선 단일 outline + 표시용 construction(중심선·절개변 6))
// bodiceResult·sourceBlock·referenceGeometry·working.sleeveEraft·working.sleeveResult·working.sleeveA/B/C/D 는 건드리지 않는다(라인 배타는 ui.js).
// ★ 입력: 소매길이만(플레어 = 소매폭×1 은 책 산식). 지배 ease 는 최종 geometry 실측(cap.ease, sleeveCheckpoint).
// ★ 실패하면 이전 상태를 그대로 두고 사유만 낸다. 이미 Ⓔ 가 켜져 있을 때의 실패는 `blocked` 로 남겨 완료를 막는다.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-E";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "cut-center-back": 1, "cut-center-front": 1, "cut-axis-back": 1, "cut-axis-front": 1, "cut-edge-back": 1, "cut-edge-front": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-e.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-width": i18n.ko("err.sleeve.invalid-width"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "flare-too-large": i18n.ko("err.sleeve-e.flare-too-large"),
    "rotation-too-large": i18n.ko("err.sleeve-e.rotation-too-large"),
    "flare-direction": i18n.ko("err.sleeve.flare-direction"),
    "redraw-inflection-unavoidable": i18n.ko("err.sleeve-e.redraw-inflection-unavoidable"),
    "redraw-window-invalid": i18n.ko("err.sleeve.redraw-window-invalid-2"),
    "redraw-g1-break": i18n.ko("err.sleeve.redraw-g1-break"),
    "hem-g1-break": i18n.ko("err.sleeve.hem-g1-break"),
    "hem-inflection": i18n.ko("err.sleeve-e.hem-inflection"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection-2"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "cap-split-failed": i18n.ko("err.sleeve.cap-split-failed"),
    "no-module": i18n.ko("err.sleeve-e.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓔ", code: r.reason }));
  }
  function fail(r, stage) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; if (r.outOfSupportedRange) o.outOfSupportedRange = true; if (stage) o.stage = stage; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveE); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveE && w.sleeveE.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, sleeveLengthCm) {
    var SA = window.designSleeveA, SE = window.designSleeveE, SAA = window.sleeveAApply;
    if (!SA || !SE || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SE.draftSleeveE(a, {});
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function stateOf(r, sleeveLengthCm) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: { sleeveLengthCm: sleeveLengthCm }, meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var len = params && params.sleeveLengthCm;
    var r = draft(project, len);
    if (!r.ok) return r;
    w.sleeveE = stateOf(r, len);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveE };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveE) return false;
    w.sleeveE.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveE) return { ok: true, active: false };
    var len = w.sleeveE.parameters.sleeveLengthCm;
    var r = draft(project, len);
    if (!r.ok) { w.sleeveE.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveE = stateOf(r, len);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveE };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveE = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  // 화면 표시용 줄(패턴명 · 플레어 산식·실제 벌림 · 소맷부리 · 소매산 재제도 · AH/소매산/이세 geometry 실측).
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveE; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-e.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, fl = m.flare;
    lines.push(i18n.t("note.sleeve-e.info-flare", { w: f2(m.widthCm), t: f2(fl.totalCm), g: f2(fl.perCutCm), ob: f2(fl.openedCm.back), oc: f2(fl.openedCm.center), of: f2(fl.openedCm.front) }));
    lines.push(i18n.t("note.sleeve-e.info-rotation", { c: f2(m.rotationDeg.center), b: f2(m.rotationDeg.backOuterTotal), f: f2(m.rotationDeg.frontOuterTotal), l: f2(m.sleeveLengthCm) }));
    lines.push(i18n.t("note.sleeve-d.info-hem", { v: f2(m.hemCm), p: f2(m.hemBeforeCm), f: f2(m.seams.frontCm), b: f2(m.seams.backCm) }));
    lines.push(i18n.t("note.sleeve-e.info-redraw", { b: f2(m.redraw.ellChosenCm.Pb), sp: f2(m.redraw.ellChosenCm.SP), f: f2(m.redraw.ellChosenCm.Pf) }));
    var BC = window.bodiceCheckpoint, DS = window.designSleeve, bodice = BC && BC.latest(project);
    var prim = (DS && w.geometry && w.geometry.sleeve) ? DS.capPrimitives(w.geometry.sleeve) : null;
    if (bodice && sewnAH(bodice)) {
      var ah = sewnAH(bodice);
      lines.push(i18n.t("note.sleeve-f.info-ah", { f: f2(ah.front), b: f2(ah.back), t: f2(ah.front + ah.back) }));
      if (prim) {
        var ef = prim.lengths.front - ah.front, eb = prim.lengths.back - ah.back;
        lines.push(i18n.t("note.sleeve-d.info-cap", { f: f2(prim.lengths.front), b: f2(prim.lengths.back), t: f2(prim.lengths.total) }));
        lines.push(i18n.t("note.sleeve-d.info-ease", { f: sgn(ef), b: sgn(eb), t: sgn(ef + eb) }));
      }
    }
    return lines;
  }

  window.sleeveEApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
