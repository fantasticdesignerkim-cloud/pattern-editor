// ══════════════════════════════════════════════
// sleeveOApply.js — 소매 Ⓞ(designSleeveO, P.47 하단 턱트 슬리브 «소매산과 소맷부리를 잘라서 벌린다»)를 design 프로젝트 상태에 연결한다.
// DOM·storage 미접근(ui.js 가 호출). 입력: 소매길이(기본 20 — SP → 출발 밑단) · 안쪽 절개(중심에서 좌우 각, 기본 1.25) · 절개 간격(안쪽 → 바깥, 기본 2.5) ·
//   틈마다 벌림(기본 2) · 소맷부리 박기 끝(기본 1.5). 전부 책 기본 설정값 — 수정 가능, 산식·불변 규칙 아님. 소매산 쪽 박음 길이는 책에 없어 미지정.
// ★ 화면 검토용 시안. 소매산·소맷부리 모두 재단(펼침)과 봉제(턱 접음) 길이를 최종 geometry 에서 따로 실측(designSleeveO.capLengthsOf / hemLengthsOf).
//   이세 = 턱 접은 소매산 − AH. 참고 W + 틈 합 · W 는 따로.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-O";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "tuck-crease-edge": 1, "tuck-place-edge": 1, "tuck-mid": 1, "tuck-crease": 1, "tuck-place": 1, "tuck-stitch-end": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-o.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-inner-offset": i18n.ko("err.sleeve-o.invalid-inner-offset"),
    "invalid-cut-spacing": i18n.ko("err.sleeve-o.invalid-cut-spacing"),
    "invalid-spread": i18n.ko("err.sleeve-o.invalid-spread"),
    "invalid-stitch-end": i18n.ko("err.sleeve.invalid-stitch-end"),
    "cut-outside-sleeve": i18n.ko("err.sleeve-o.cut-outside-sleeve"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "tuck-layer-exceeds-piece": i18n.ko("err.sleeve-o.tuck-layer-exceeds-piece"),
    "stitch-end-beyond-cap": i18n.ko("err.sleeve-o.stitch-end-beyond-cap"),
    "fold-mid-mismatch": i18n.ko("err.sleeve.fold-mid-mismatch"),
    "fold-owner-mismatch": i18n.ko("err.sleeve-o.fold-owner-mismatch"),
    "fold-mismatch": i18n.ko("err.sleeve-o.fold-mismatch"),
    "fold-layer-mismatch": i18n.ko("err.sleeve-o.fold-layer-mismatch"),
    "fold-round-trip": i18n.ko("err.sleeve.fold-round-trip"),
    "folded-gap": i18n.ko("err.sleeve-o.folded-gap"),
    "hem-order": i18n.ko("err.sleeve-o.hem-order"),
    "hem-unmeasured": i18n.ko("err.sleeve.hem-unmeasured"),
    "cap-unmeasured": i18n.ko("err.sleeve.cap-unmeasured"),
    "pieces-overlap": i18n.ko("err.sleeve.pieces-overlap"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-o.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓞ", code: r.reason }));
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
  function isActive(project) { var w = work(project); return !!(w && w.sleeveO); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveO && w.sleeveO.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  function draft(project, p) {
    var SA = window.designSleeveA, SO = window.designSleeveO, SAA = window.sleeveAApply;
    if (!SA || !SO || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, p.sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SO.draftSleeveO(a, { innerOffsetCm: p.innerOffsetCm, cutSpacingCm: p.cutSpacingCm, spreadCm: p.spreadCm, stitchEndCm: p.stitchEndCm });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function paramsOf(x) { return { sleeveLengthCm: x && x.sleeveLengthCm, innerOffsetCm: x && x.innerOffsetCm, cutSpacingCm: x && x.cutSpacingCm, spreadCm: x && x.spreadCm, stitchEndCm: x && x.stitchEndCm }; }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: paramsOf(p), meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveO = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveO };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveO) return false;
    w.sleeveO.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveO) return { ok: true, active: false };
    var p = w.sleeveO.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveO.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveO = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveO };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveO = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveO; if (!s) return [];
    var st0 = s.parameters;
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-o.info-title", { l: f2(st0.sleeveLengthCm), i: f2(st0.innerOffsetCm), o: f2(st0.innerOffsetCm + st0.cutSpacingCm) })];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, st = m.settings, sh = m.spread.shiftCm, hm = m.hem, cp = m.cap, fo = m.folded;
    lines.push(i18n.t("note.sleeve-o.info-settings", { i: f2(st.innerOffsetCm), b: f2(2 * st.innerOffsetCm), g: f2(st.cutSpacingCm), s: f2(st.spreadCm), e: f2(st.stitchEndCm) }));
    lines.push(i18n.t("note.sleeve-o.info-move", { bi: f2(sh.backInner), fi: f2(sh.frontInner), bo: f2(sh.backOuter), fo: f2(sh.frontOuter), w: f2(m.widthCm), wa: f2(m.widthAfterCm) }));
    lines.push(i18n.t("note.sleeve-o.info-tuck", { v: f2(st.spreadCm / 2) }));
    lines.push(i18n.t("note.sleeve-o.info-stitch", { e: f2(st.stitchEndCm) }));
    lines.push(i18n.t("note.sleeve-o.info-cap-cut", { c: f2(cp.cutCm), s: f2(cp.sewnCm), h: f2(cp.hidden.total), a: m.capLengthsA ? f2(m.capLengthsA.total) : "-" }));
    lines.push(i18n.t("note.sleeve-o.info-hem", { c: f2(hm.cutCm), s: f2(hm.sewnCm), f: f2(hm.formulaCutCm), w: f2(hm.formulaSewnCm) }));
    lines.push(i18n.t("note.sleeve-o.info-folded", { c: f2(fo.cutCm), a: f2(fo.addedCm) }));
    lines.push(i18n.t("note.sleeve-o.info-length", { l: f2(m.centerLength.inputCm), v: f2(m.centerLength.spreadCm) }));
    var BC = window.bodiceCheckpoint, bodice = BC && BC.latest(project);
    if (bodice && sewnAH(bodice)) {
      var ah = sewnAH(bodice), tf = cp.sewn.front - ah.front, tb = cp.sewn.back - ah.back;
      lines.push(i18n.t("note.sleeve-o.info-cap", { f: f2(cp.sewn.front), b: f2(cp.sewn.back), af: f2(ah.front), ab: f2(ah.back), ef: sgn(tf), eb: sgn(tb), et: sgn(tf + tb) }));
    }
    return lines;
  }

  window.sleeveOApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
