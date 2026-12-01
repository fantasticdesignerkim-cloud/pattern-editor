// ══════════════════════════════════════════════
// sleeveKApply.js — 소매 Ⓚ(designSleeveK, P.45 하단 퍼프 «Ⓙ방법 + 절개선을 넣고, 소매산을 기준점으로 잘라서 벌린다»)를 design 프로젝트 상태에 연결한다.
// DOM·storage 미접근(ui.js 가 호출). 입력: 소매길이 · 손바닥 둘레(기본 21) · 소매산 상승(기본 0.7 — 개더 계수 1.5 와 별개). 커프스 폭 1cm 는 치수 정보만.
// ★ 화면 검토용 시안. 최종 소매산 − AH = 이세 + 개더 총량 — Ⓐ 실측 이세와 추가 개더를 나눠 표시. 소맷부리는 최종 곡선 실측이 권위값(산식 2.5●·1.5● 는 따로 표시).
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-K";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "cut-center-back": 1, "cut-center-front": 1, "cut-axis-back": 1, "cut-axis-front": 1, "cut-edge-back": 1, "cut-edge-front": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-k.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-width": i18n.ko("err.sleeve.invalid-width"),
    "invalid-palm": i18n.ko("err.sleeve.invalid-palm"),
    "invalid-rise": i18n.ko("err.sleeve.invalid-rise"),
    "no-spread": i18n.ko("err.sleeve-k.no-spread"),
    "bridge-inflection-unavoidable": i18n.ko("err.sleeve-k.bridge-inflection-unavoidable"),
    "no-cap-intersection": i18n.ko("err.sleeve.no-cap-intersection"),
    "flare-too-large": i18n.ko("err.sleeve-k.flare-too-large"),
    "rotation-too-large": i18n.ko("err.sleeve-k.rotation-too-large"),
    "flare-direction": i18n.ko("err.sleeve.flare-direction"),
    "redraw-inflection-unavoidable": i18n.ko("err.sleeve-k.redraw-inflection-unavoidable"),
    "redraw-window-invalid": i18n.ko("err.sleeve.redraw-window-invalid"),
    "redraw-g1-break": i18n.ko("err.sleeve.redraw-g1-break"),
    "hem-g1-break": i18n.ko("err.sleeve.hem-g1-break"),
    "hem-fair-inflection": i18n.ko("err.sleeve-k.hem-fair-inflection"),
    "cap-split-failed": i18n.ko("err.sleeve.cap-split-failed"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-k.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓚ", code: r.reason }));
  }
  function fail(r, stage) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; if (r.outOfSupportedRange) o.outOfSupportedRange = true; if (stage) o.stage = stage; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveK); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveK && w.sleeveK.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, p) {
    var SA = window.designSleeveA, SK = window.designSleeveK, SAA = window.sleeveAApply;
    if (!SA || !SK || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, p.sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SK.draftSleeveK(a, { palmCircumferenceCm: p.palmCircumferenceCm, riseCm: p.riseCm });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function paramsOf(x) { return { sleeveLengthCm: x && x.sleeveLengthCm, palmCircumferenceCm: x && x.palmCircumferenceCm, riseCm: x && x.riseCm }; }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: paramsOf(p), meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveK = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveK };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveK) return false;
    w.sleeveK.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveK) return { ok: true, active: false };
    var p = w.sleeveK.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveK.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveK = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveK };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveK = null; }

  function infoLines(project) {
    var w = work(project), s = w && w.sleeveK; if (!s) return [];
    var lines = ["퍼프 소매 Ⓚ (화면 검토용 시안) · 소매 Ⓐ 에 절개 3개 — 가운데 좌우 ∅/6 평행 이동 → 각 반쪽의 바깥 조각만 소매산 기준점에서 회전 (P.45)"];
    if (s.blocked) { lines.push("⚠ 차단: " + i18n.fromKo(s.blocked.text) + " · 화면의 소매는 이전 입력·몸판의 형상이라 완료할 수 없습니다 — 입력·몸판을 확인한 뒤 다시 적용하세요"); return lines; }
    var m = s.meta, fo = m.formula, hm = m.hem, op = m.flare.openedCm, fr = hm.fair, rdw = m.redraw;
    lines.push("커프스 달림 ● = 손바닥 둘레 " + f2(m.cuff.palmCm) + " + 3 = " + f2(m.cuff.lengthCm) + " cm · 폭 " + f2(m.cuff.widthCm) + " cm (치수 정보 — 커프스 조각 없음)");
    lines.push("산식: ■ = Ⓐ 소맷부리 " + f2(m.widthCm) + " − ● = " + f2(fo.square) + " · ∅ = 1.5● − ■ = " + f2(fo.spread) + " · 틈마다 ∅/3 " + f2(fo.perCut) + " (실제 뒤 " + f2(op.back) + " · 가운데 " + f2(op.center) + " · 앞 " + f2(op.front) + ") · 개더 계수 1.5 = 책 설정(Ⓙ 의 0.7 과 다른 값)");
    lines.push("이동: 가운데 = 두 반쪽 좌우 ∅/6 " + f2(fo.parallelEachSideCm) + " 평행(회전 없음) · 바깥 조각 회전 뒤 " + f2(m.rotationDeg.backOuter) + "° · 앞 " + f2(m.rotationDeg.frontOuter) + "°(이동한 기준점 중심) · O·SP 는 중심선 절개로 갈라짐(기준 = 틈 이등분선)");
    lines.push("소맷부리(최종 곡선 실측 — 권위값) " + f2(hm.lengthCm) + " cm · 산식 2.5● " + f2(hm.formulaHemCm) + " · 개더(실측) " + f2(hm.gatherCm) + " cm · 산식 1.5● " + f2(hm.formulaGatherCm) + " (커프스 ● 대비 ×" + f2(1 + hm.gatherRatio) + ") · 도해의 물결 = 개더 표시(재단선 아님)");
    lines.push("소맷부리 truing(시안): 원래 밑단 최대 파임 " + fr.maxCutCm.toFixed(2) + " · 덧댐 " + fr.maxOutwardCm.toFixed(2) + " cm · 면적 파임 " + fr.areaCutCm2.toFixed(2) + " · 덧댐 " + fr.areaAddedCm2.toFixed(2) + " cm² · 변곡 " + fr.inflections + " · 곡률 이음 연속");
    lines.push("소매산 상승 " + f2(m.rise.cm) + " cm(설정값 — 개더 계수와 별개) · 국소 재제도(잠정): 가운데 틈 양쪽 " + f2(rdw.center.ellCm) + " · 기준점 꺾임 뒤 " + f2(rdw.kinks.ellChosenCm.Pb) + " · 앞 " + f2(rdw.kinks.ellChosenCm.Pf) + " cm(그 밖은 원래 소매산 그대로) · 소매길이 입력 " + f2(m.centerLength.inputCm) + " · 꼭대기→소맷부리 " + f2(m.centerLength.spreadCm));
    var BC = window.bodiceCheckpoint, DS = window.designSleeve, bodice = BC && BC.latest(project);
    var prim = (DS && w.geometry && w.geometry.sleeve) ? DS.capPrimitives(w.geometry.sleeve) : null;
    if (bodice && sewnAH(bodice) && prim) {
      var ah = sewnAH(bodice), ca = m.capLengthsA, tf = prim.lengths.front - ah.front, tb = prim.lengths.back - ah.back;
      lines.push("소매산(최종 실측) 앞 " + f2(prim.lengths.front) + " · 뒤 " + f2(prim.lengths.back) + " · 총 " + f2(prim.lengths.total) + " cm · AH 앞 " + f2(ah.front) + " · 뒤 " + f2(ah.back));
      if (ca) {
        lines.push("Ⓐ 실측 이세 앞 " + sgn(ca.front - ah.front) + " · 뒤 " + sgn(ca.back - ah.back) + " · 총 " + sgn(ca.total - ah.front - ah.back) + " + 추가 개더(최종 − Ⓐ 소매산) 앞 " + sgn(prim.lengths.front - ca.front) + " · 뒤 " + sgn(prim.lengths.back - ca.back) + " · 총 " + sgn(prim.lengths.total - ca.total));
      }
      lines.push("최종 소매산 − AH = 이세 + 개더 총량 앞 " + sgn(tf) + " · 뒤 " + sgn(tb) + " · 총 " + sgn(tf + tb) + " cm");
    }
    return lines;
  }

  window.sleeveKApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
