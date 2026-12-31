// ══════════════════════════════════════════════
// sleeveNApply.js — 소매 Ⓝ(designSleeveN, P.47 반소매 퍼프 «소맷부리를 잘라서 벌린다» · 소맷부리 턱)를 design 프로젝트 상태에 연결한다.
// DOM·storage 미접근(ui.js 가 호출). 입력: 소매길이(기본 20 — SP → 출발 밑단) · 절개 위치(중심선 좌우 각, 기본 2.5) · 가운데 벌림(기본 4) ·
//   양옆 벌림(각, 기본 2) · 박기 끝(소맷부리에서, 기본 1.5). 전부 책 기본 설정값 — 수정 가능, 산식·불변 규칙 아님. 커프스·위팔·손바닥·상승·개더 입력 없음.
// ★ 화면 검토용 시안. 소맷부리 재단(펼친) 길이와 봉제(턱 접은) 길이는 최종 geometry 실측(designSleeveN.hemLengthsOf) — 참고 산식 W + 가운데 + 양옆은 따로.
// ★ 멈춤 사유는 실제 기하와, 따로 표시하는 설정 한계(회전 수치 가드 45° · 이 시안 접힘 모델의 범위) — 책 규칙·물리 불가로 표현하지 않는다.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-N";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "cut-center-back": 1, "cut-center-front": 1, "cut-axis-back": 1, "cut-edge-back": 1, "cut-axis-front": 1, "cut-edge-front": 1,
    "tuck-crease": 1, "tuck-place": 1, "tuck-mid": 1, "tuck-stitch-end": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-n.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-cut-offset": i18n.ko("err.sleeve-n.invalid-cut-offset"),
    "invalid-center-tuck": i18n.ko("err.sleeve-n.invalid-center-tuck"),
    "invalid-side-tuck": i18n.ko("err.sleeve-n.invalid-side-tuck"),
    "invalid-stitch-end": i18n.ko("err.sleeve.invalid-stitch-end"),
    "cut-outside-sleeve": i18n.ko("err.sleeve-n.cut-outside-sleeve"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "spread-too-large": i18n.ko("err.sleeve-n.spread-too-large"),
    "rotation-too-large": i18n.ko("err.sleeve-n.rotation-too-large"),
    "spread-direction": i18n.ko("err.sleeve.spread-direction"),
    "redraw-inflection-unavoidable": i18n.ko("err.sleeve.redraw-inflection-unavoidable"),
    "redraw-window-invalid": i18n.ko("err.sleeve.redraw-window-invalid"),
    "redraw-g1-break": i18n.ko("err.sleeve.redraw-g1-break"),
    "cap-top-concave": i18n.ko("err.sleeve.cap-top-concave"),
    "stitch-end-beyond-pivot": i18n.ko("err.sleeve-n.stitch-end-beyond-pivot"),
    "tuck-layer-exceeds-piece": i18n.ko("err.sleeve-n.tuck-layer-exceeds-piece"),
    "fold-mid-mismatch": i18n.ko("err.sleeve.fold-mid-mismatch"),
    "fold-mismatch": i18n.ko("err.sleeve-n.fold-mismatch"),
    "fold-layer-mismatch": i18n.ko("err.sleeve-n.fold-layer-mismatch"),
    "fold-round-trip": i18n.ko("err.sleeve.fold-round-trip"),
    "folded-hem-gap": i18n.ko("err.sleeve-n.folded-hem-gap"),
    "hem-owner-mismatch": i18n.ko("err.sleeve-n.hem-owner-mismatch"),
    "hem-unmeasured": i18n.ko("err.sleeve.hem-unmeasured"),
    "cap-split-failed": i18n.ko("err.sleeve.cap-split-failed"),
    "pieces-overlap": i18n.ko("err.sleeve.pieces-overlap"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-n.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓝ", code: r.reason }));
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
  function isActive(project) { var w = work(project); return !!(w && w.sleeveN); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveN && w.sleeveN.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음). 출발 Ⓐ = 같은 몸판 · 입력 소매길이(기본 20)로 새로 제도.
  function draft(project, p) {
    var SA = window.designSleeveA, SN = window.designSleeveN, SAA = window.sleeveAApply;
    if (!SA || !SN || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, p.sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SN.draftSleeveN(a, { cutOffsetCm: p.cutOffsetCm, centerTuckCm: p.centerTuckCm, sideTuckCm: p.sideTuckCm, stitchEndCm: p.stitchEndCm });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function paramsOf(x) { return { sleeveLengthCm: x && x.sleeveLengthCm, cutOffsetCm: x && x.cutOffsetCm, centerTuckCm: x && x.centerTuckCm, sideTuckCm: x && x.sideTuckCm, stitchEndCm: x && x.stitchEndCm }; }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: paramsOf(p), meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveN = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveN };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveN) return false;
    // attemptedInputs: 거부된 그 입력(입력칸 원문) — 화면이 다른 값으로 바뀌어 다음 적용이 몰래 다른 값으로 가지 않게 ui 가 그대로 되돌려 놓는다.
    w.sleeveN.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveN) return { ok: true, active: false };
    var p = w.sleeveN.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveN.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveN = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveN };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveN = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveN; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-n.info-title", { l: f2(s.parameters.sleeveLengthCm), o: f2(s.parameters.cutOffsetCm) })];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, st = m.settings, op = m.spread.openedCm, hm = m.hem, rd = m.redraw, rt = m.rotationDeg, fo = m.folded, tk = m.tucks;
    lines.push(i18n.t("note.sleeve-n.info-settings", { o: f2(st.cutOffsetCm), c: f2(st.centerTuckCm), s: f2(st.sideTuckCm), e: f2(st.stitchEndCm) }));
    lines.push(i18n.t("note.sleeve-n.info-move", { c: f2(rt.center), b: f2(rt.backOuterRelative), f: f2(rt.frontOuterRelative), ob: f2(op.back), oc: f2(op.center), of: f2(op.front) }));
    lines.push(i18n.t("note.sleeve-n.info-tuck", { w: ["back-side", "center-back", "center-front", "front-side"].map(function (k) { return f2(tk[k].layerWidthCm); }).join(" / ") }));
    lines.push(i18n.t("note.sleeve-n.info-stitch", { e: f2(st.stitchEndCm) }));
    lines.push(i18n.t("note.sleeve-n.info-hem", { c: f2(hm.cutCm), s: f2(hm.sewnCm), h: f2(hm.hiddenCm), f: f2(hm.formulaCutCm), w: f2(hm.formulaSewnCm) }));
    lines.push(i18n.t("note.sleeve-n.info-folded", { c: f2(fo.cutCm), a: f2(fo.addedCm), k: hm.kinkDeg.filter(function (v) { return v > 1e-6; }).map(f2).join(" / ") }));
    lines.push(i18n.t("note.sleeve-n.info-redraft", { b: f2(rd.ellChosenCm.Pb), sp: f2(rd.ellChosenCm.SP), f: f2(rd.ellChosenCm.Pf) }));
    lines.push(i18n.t("note.sleeve-n.info-length", { l: f2(m.centerLength.inputCm), v: f2(m.centerLength.spreadCm) }));
    var BC = window.bodiceCheckpoint, DS = window.designSleeve, bodice = BC && BC.latest(project);
    var prim = (DS && w.geometry && w.geometry.sleeve) ? DS.capPrimitives(w.geometry.sleeve) : null;
    if (bodice && sewnAH(bodice) && prim) {
      var ah = sewnAH(bodice), tf = prim.lengths.front - ah.front, tb = prim.lengths.back - ah.back;
      lines.push(i18n.t("note.sleeve-p.info-cap", { f: f2(prim.lengths.front), b: f2(prim.lengths.back), t: f2(prim.lengths.total), af: f2(ah.front), ab: f2(ah.back), ef: sgn(tf), eb: sgn(tb), et: sgn(tf + tb) }));
    }
    return lines;
  }

  window.sleeveNApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
