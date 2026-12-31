// ══════════════════════════════════════════════
// sleevePApply.js — 소매 Ⓟ(designSleeveP, P.48 반소매 플레어 «소맷부리를 잘라서 벌린다»)를 design 프로젝트 상태에 연결한다.
// DOM·storage 미접근(ui.js 가 호출). 입력: 소매길이(기본 20 — SP → 출발 밑단) · 플레어 계수(기본 0.7). 둘 다 수정 가능 설정값.
//   틈 비율 1:2:4:2:1 은 자동(⊠ 독립 입력 없음). 커프스·위팔·손바닥·상승·개더 입력 없음.
// ★ 화면 검토용 시안. 소맷부리는 최종 곡선 실측이 권위값(산식 W(1 + 계수)는 따로). 소매산 길이·이세 = 최종 곡선 실측(소매산 개더 아님).
// ★ 멈춤 사유는 실제 기하와, 따로 표시하는 설정 한계(회전 수치 가드 45°) — 책 규칙·물리 불가로 표현하지 않는다.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-P";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "cut-center-back": 1, "cut-center-front": 1,
    "cut-axis-back-inner": 1, "cut-edge-back-inner": 1, "cut-axis-back-outer": 1, "cut-edge-back-outer": 1,
    "cut-axis-front-inner": 1, "cut-edge-front-inner": 1, "cut-axis-front-outer": 1, "cut-edge-front-outer": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-p.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-flare-ratio": i18n.ko("err.sleeve-p.invalid-flare-ratio"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "flare-too-large": i18n.ko("err.sleeve.flare-too-large"),
    "rotation-too-large": i18n.ko("err.sleeve-p.rotation-too-large"),
    "flare-direction": i18n.ko("err.sleeve.flare-direction"),
    "redraw-inflection-unavoidable": i18n.ko("err.sleeve.redraw-inflection-unavoidable"),
    "redraw-window-invalid": i18n.ko("err.sleeve.redraw-window-invalid"),
    "redraw-g1-break": i18n.ko("err.sleeve.redraw-g1-break"),
    "cap-top-concave": i18n.ko("err.sleeve.cap-top-concave"),
    "hem-g1-break": i18n.ko("err.sleeve.hem-g1-break"),
    "hem-fair-inflection": i18n.ko("err.sleeve.hem-fair-inflection"),
    "cap-split-failed": i18n.ko("err.sleeve.cap-split-failed"),
    "pieces-overlap": i18n.ko("err.sleeve.pieces-overlap"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-p.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓟ", code: r.reason }));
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
  function isActive(project) { var w = work(project); return !!(w && w.sleeveP); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveP && w.sleeveP.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음). 출발 Ⓐ = 같은 몸판 · 입력 소매길이(기본 20)로 새로 제도.
  function draft(project, p) {
    var SA = window.designSleeveA, SP = window.designSleeveP, SAA = window.sleeveAApply;
    if (!SA || !SP || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, p.sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SP.draftSleeveP(a, { flareRatio: p.flareRatio });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function paramsOf(x) { return { sleeveLengthCm: x && x.sleeveLengthCm, flareRatio: x && x.flareRatio }; }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: paramsOf(p), meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveP = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveP };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveP) return false;
    // attemptedInputs: 거부된 그 입력(입력칸 원문) — 화면이 다른 값으로 바뀌어 다음 적용이 몰래 다른 값으로 가지 않게 ui 가 그대로 되돌려 놓는다.
    w.sleeveP.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true, attemptedInputs: r.attemptedInputs || null };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveP) return { ok: true, active: false };
    var p = w.sleeveP.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveP.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveP = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveP };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveP = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveP; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-p.info-title", { l: f2(s.parameters.sleeveLengthCm) })];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, fo = m.formula, hm = m.hem, op = m.flare.openedCm, fr = hm.fair, rd = m.redraw, ell = rd.ellChosenCm, rt = m.rotationDeg;
    lines.push(i18n.t("note.sleeve-p.info-formula", { w: f2(fo.widthCm), r: fo.ratio, s: f2(fo.spread), u: f2(fo.unit), g: [op.backOuter, op.backInner, op.center, op.frontInner, op.frontOuter].map(f2).join(" · ") }));
    lines.push(i18n.t("note.sleeve-p.info-move", { c: f2(rt.center), bm: f2(rt.backMid), fm: f2(rt.frontMid), bo: f2(rt.backOuterRelative), fo: f2(rt.frontOuterRelative), bt: f2(rt.backOuterTotal), ft: f2(rt.frontOuterTotal) }));
    lines.push(i18n.t("note.sleeve-p.info-hem", { v: f2(hm.lengthCm), w: f2(hm.startWidthCm), f: f2(hm.formulaHemCm), d: sgn(hm.diffFromFormulaCm) }));
    lines.push(i18n.t("note.sleeve-p.info-truing", { c: fr.maxCutCm.toFixed(2), o: fr.maxOutwardCm.toFixed(2), ac: fr.areaCutCm2.toFixed(2), ao: fr.areaAddedCm2.toFixed(2), n: fr.inflections }));
    lines.push(i18n.t("note.sleeve-p.info-redraft", { bo: f2(ell.Pb2), bi: f2(ell.Pb1), sp: f2(ell.SP), fi: f2(ell.Pf1), fo: f2(ell.Pf2) })
      + (rd.concaveDents.length ? " · " + i18n.t("note.sleeve-p.info-dents", { list: rd.concaveDents.join(" · ") }) : ""));
    lines.push(i18n.t("note.sleeve-p.info-length", { l: f2(m.centerLength.inputCm), v: f2(m.centerLength.spreadCm) }));
    var BC = window.bodiceCheckpoint, DS = window.designSleeve, bodice = BC && BC.latest(project);
    var prim = (DS && w.geometry && w.geometry.sleeve) ? DS.capPrimitives(w.geometry.sleeve) : null;
    if (bodice && sewnAH(bodice) && prim) {
      var ah = sewnAH(bodice), tf = prim.lengths.front - ah.front, tb = prim.lengths.back - ah.back;
      lines.push(i18n.t("note.sleeve-p.info-cap", { f: f2(prim.lengths.front), b: f2(prim.lengths.back), t: f2(prim.lengths.total), af: f2(ah.front), ab: f2(ah.back), ef: sgn(tf), eb: sgn(tb), et: sgn(tf + tb) }));
    }
    return lines;
  }

  window.sleevePApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
