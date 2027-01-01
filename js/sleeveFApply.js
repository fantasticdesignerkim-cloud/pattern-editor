// ══════════════════════════════════════════════
// sleeveFApply.js — 소매 Ⓕ(designSleeveF, P.43 턱트 슬리브 «소매 중심선과 평행으로 절개선을 넣고 소맷부리를 기준점으로 잘라서 벌린다»)를
// design 프로젝트 상태에 연결한다. DOM·storage 미접근(ui.js 가 호출).
//
// sleeveEApply 와 같은 구조다. 완성된 bodiceResult 를 **읽기 전용으로** Ⓐ 로 제도(draftSleeveA)하고, 그 결과를 Ⓕ 의 출발 원형으로 draftSleeveF 에 넘긴다.
//   · working.sleeveF (프리셋 id·출처 hash·입력(소매길이·턱 분량)·확인용 meta·경고·차단 사유)
//   · working.geometry.sleeve (render/layout 미러 — 재단선 outline + 표시용 construction(중심선·턱 접는 선·맞출 선))
// bodiceResult·sourceBlock·referenceGeometry·working.sleeveDraft·working.sleeveResult·working.sleeveA~E 는 건드리지 않는다(라인 배타는 ui.js).
// ★ 입력: 소매길이 + 턱 분량(각 턱, 기본 1.5 · 최대 3cm — 김님 확정). 지배 ease = **턱을 접은(봉제 후) 소매산 길이** − AH(김님 ③),
//   최종 geometry 에서 designSleeveF.capLengthsOf 로 실측한다(재단선 길이와 구분).
// ★ 실패하면 이전 상태를 그대로 두고 사유만 낸다. 이미 Ⓕ 가 켜져 있을 때의 실패는 `blocked` 로 남겨 완료를 막는다.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-F";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "tuck-fold": 1, "tuck-place": 1 };   // tuck-mid(접혀 숨는 안쪽 꺾임)는 meta 에만
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-f.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-width": i18n.ko("err.sleeve.invalid-width"),
    "invalid-tuck": i18n.ko("err.sleeve-f.invalid-tuck"),
    "width-too-narrow": i18n.ko("err.sleeve-f.width-too-narrow"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "tuck-too-large": i18n.ko("err.sleeve-f.tuck-too-large"),
    "tuck-too-deep": i18n.ko("err.sleeve-f.tuck-too-deep"),
    "tuck-direction": i18n.ko("err.sleeve.tuck-direction"),
    "fold-mismatch": i18n.ko("err.sleeve-f.fold-mismatch"),
    "fold-layer-mismatch": i18n.ko("err.sleeve-f.fold-layer-mismatch"),
    "folded-cap-kink": i18n.ko("err.sleeve-f.folded-cap-kink"),
    "hem-opened": i18n.ko("err.sleeve-f.hem-opened"),
    "cap-unmeasured": i18n.ko("err.sleeve.cap-unmeasured"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection-2"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-f.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓕ", code: r.reason }));
  }
  function fail(r, stage) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; if (r.outOfSupportedRange) o.outOfSupportedRange = true; if (stage) o.stage = stage; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveF); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveF && w.sleeveF.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, sleeveLengthCm, tuckCm) {
    var SA = window.designSleeveA, SF = window.designSleeveF, SAA = window.sleeveAApply;
    if (!SA || !SF || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SF.draftSleeveF(a, { tuckCm: tuckCm });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function stateOf(r, sleeveLengthCm, tuckCm) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: { sleeveLengthCm: sleeveLengthCm, tuckCm: tuckCm }, meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var len = params && params.sleeveLengthCm, tk = params && params.tuckCm;
    var r = draft(project, len, tk);
    if (!r.ok) return r;
    w.sleeveF = stateOf(r, len, tk);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveF };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveF) return false;
    w.sleeveF.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveF) return { ok: true, active: false };
    var p = w.sleeveF.parameters;
    var r = draft(project, p.sleeveLengthCm, p.tuckCm);
    if (!r.ok) { w.sleeveF.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveF = stateOf(r, p.sleeveLengthCm, p.tuckCm);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveF };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveF = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  // 화면 표시용 줄(패턴명 · 턱 분량·실제 벌림 · 턱 방향 · 소매폭/소맷부리 · AH/봉제 소매산/재단 소매산/이세 geometry 실측).
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveF; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-f.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, tk = m.tuck, op = tk.tucks;
    lines.push(i18n.t("note.sleeve-f.info-tuck", { v: f2(tk.perTuckCm), t: f2(tk.totalCm), bo: f2(op["back-outer"].openedCm), bi: f2(op["back-inner"].openedCm), fi: f2(op["front-inner"].openedCm), fo: f2(op["front-outer"].openedCm) }));
    lines.push(i18n.t("note.sleeve-f.info-direction"));
    lines.push(i18n.t("note.sleeve-f.info-width", { w: f2(m.widthCm), wa: f2(m.widthAfterCm), l: f2(m.sleeveLengthCm) }));
    lines.push(i18n.t("note.sleeve-f.info-hem", { v: f2(m.hemCm), a: f2(m.hem.sleeveACm), d: (m.hem.diffFromSleeveACm >= 0 ? "+" : "") + m.hem.diffFromSleeveACm.toFixed(4) }));
    if (s.warnings.indexOf("inner-tuck-layers-overlap") >= 0) lines.push(i18n.t("note.sleeve-f.info-overlap"));
    var BC = window.bodiceCheckpoint, SF = window.designSleeveF, bodice = BC && BC.latest(project);
    var lens = (SF && w.geometry && w.geometry.sleeve) ? SF.capLengthsOf(w.geometry.sleeve) : null;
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

  window.sleeveFApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
