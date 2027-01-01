// ══════════════════════════════════════════════
// sleeveHApply.js — 소매 Ⓗ(designSleeveH, P.44 퍼프 «EL 아래로 절개선을 넣고, 소맷부리만 잘라서 벌린다»)를 design 프로젝트 상태에 연결한다. DOM·storage 미접근(ui.js 가 호출).
// sleeveEApply 와 같은 구조. 입력: 소매길이 · 팔꿈치 길이 EL(기본 31.4) · 손바닥 둘레(기본 21) · ★ 가운데 내림(기본 3.5) — 김님 확정, 모두 수정 가능.
//   · working.sleeveH (프리셋·출처 hash·입력·meta·경고·차단) · working.geometry.sleeve (재단 외곽 + 표시 construction)
// ★ 화면 검토용 시안(최종 형상 승인 전). 소매산 = Ⓐ(이세 = Ⓐ, capPrimitives 실측) · 소맷부리 개더는 커프스 달림 ● 에 대해 따로 표시. 커프스 조각은 만들지 않는다(치수 정보만).
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 봉제(소매 제도)용 진동 길이 — 저장 AH 에서 확인된 틈 메움 직선만 뺀 값(허리 이음선 Ⓜ·Ⓝ). 그 밖의 몸판은 저장 AH 그대로(2026-10-27).
  //   designSleeveA 가 없는 맥락(소매 Ⓐ 미사용 단독 계산)에서는 빼야 할 틈 기록(waistSeam.closedDart)이 없을 때만 저장 AH 와 같다고 확정할 수 있다 — 있으면 null.
  function sewnAH(b) {
    if (!b) return null; var S = window.designSleeveA; if (S && S.sewnArmholeLengths) return S.sewnArmholeLengths(b);
    var ws = b.waistSeam; return (ws && ((ws.front && ws.front.closedDart) || (ws.back && ws.back.closedDart))) ? null : (b.armholeLengths || null);
  }
  var PRESET_ID = "bunka-sleeve-H";
  var DISPLAY_CONSTRUCTION = { "center-line": 1, "el-line": 1, "drop": 1, "cut-a-back": 1, "cut-a-front": 1, "cut-b-inner-back": 1, "cut-b-outer-back": 1, "cut-b-inner-front": 1, "cut-b-outer-front": 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }

  var REASONS = {
    "no-sleeve-a": i18n.ko("err.sleeve-h.no-sleeve-a"),
    "invalid-sleeve-a": i18n.ko("err.sleeve.invalid-sleeve-a"),
    "invalid-width": i18n.ko("err.sleeve.invalid-width"),
    "invalid-elbow-length": i18n.ko("err.sleeve-h.invalid-elbow-length"),
    "invalid-palm": i18n.ko("err.sleeve.invalid-palm"),
    "invalid-drop": i18n.ko("err.sleeve-h.invalid-drop"),
    "el-out-of-range": i18n.ko("err.sleeve-h.el-out-of-range"),
    "no-spread": i18n.ko("err.sleeve-h.no-spread"),
    "spread-too-large": i18n.ko("err.sleeve-h.spread-too-large"),
    "spread-incompatible": i18n.ko("err.sleeve-h.spread-incompatible"),
    "pieces-overlap": i18n.ko("err.sleeve-h.pieces-overlap"),
    "spread-direction": i18n.ko("err.sleeve.spread-direction"),
    "hem-g1-break": i18n.ko("err.sleeve.hem-g1-break"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection"),
    "discontinuous": i18n.ko("err.sleeve.discontinuous"),
    "invalid-input": i18n.ko("err.sleeve.invalid-input"),
    "no-module": i18n.ko("err.sleeve-h.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var SAA = window.sleeveAApply;
    if (r.stage === "A" && SAA) return "출발 소매 Ⓐ: " + SAA.failText(r);
    return REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓗ", code: r.reason }));
  }
  function fail(r, stage) { var o = { ok: false, reason: r.reason }; if (r.detail !== undefined) o.detail = r.detail; if (r.outOfSupportedRange) o.outOfSupportedRange = true; if (stage) o.stage = stage; o.text = failText(o); return o; }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveH); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveH && w.sleeveH.blocked); }
  function displayGeometry(g) {
    var o = clone(g);
    o.construction = (o.construction || []).filter(function (s) { return DISPLAY_CONSTRUCTION[s.role]; });
    return o;
  }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음).
  function draft(project, p) {
    var SA = window.designSleeveA, SH = window.designSleeveH, SAA = window.sleeveAApply;
    if (!SA || !SH || !SAA) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var a = SAA.draft(project, p.sleeveLengthCm);
    if (!a.ok) return fail(a, "A");
    var d = SH.draftSleeveH(a, { elbowLengthCm: p.elbowLengthCm, palmCircumferenceCm: p.palmCircumferenceCm, dropCm: p.dropCm });
    if (!d.ok) return fail(d);
    return { ok: true, geometry: displayGeometry(d.geometry), meta: d.meta, warnings: d.warnings, sourceBodiceHash: a.sourceBodiceHash, sourceSleeveAHash: d.sourceSleeveAHash };
  }
  function paramsOf(x) { return { sleeveLengthCm: x && x.sleeveLengthCm, elbowLengthCm: x && x.elbowLengthCm, palmCircumferenceCm: x && x.palmCircumferenceCm, dropCm: x && x.dropCm }; }
  function stateOf(r, p) {
    return { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, sourceSleeveAHash: r.sourceSleeveAHash,
      parameters: paramsOf(p), meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
  }
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = i18n.ko("err.sleeve.no-project"); return e; }
    var p = paramsOf(params), r = draft(project, p);
    if (!r.ok) return r;
    w.sleeveH = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, state: w.sleeveH };
  }
  function reject(project, r) {
    var w = work(project); if (!w || !w.sleeveH) return false;
    w.sleeveH.blocked = { reason: r.reason || "invalid-input", text: r.text || failText(r), attempted: true };
    return true;
  }
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveH) return { ok: true, active: false };
    var p = w.sleeveH.parameters, r = draft(project, p);
    if (!r.ok) { w.sleeveH.blocked = { reason: r.reason, text: r.text }; return r; }
    w.sleeveH = stateOf(r, p);
    w.geometry.sleeve = clone(r.geometry);
    return { ok: true, active: true, state: w.sleeveH };
  }
  function clear(project) { var w = work(project); if (w) w.sleeveH = null; }

  // 저장된 차단 사유(한국어)를 지금 언어로: Ⓐ 단계 거부는 failText 가 붙인 머리말을 떼고 Ⓐ 사유를 찾는다(화면 전용 · 저장 글자는 그대로).
  function viewReason(text) {
    var head = "출발 소매 Ⓐ: ";
    if (typeof text === "string" && text.indexOf(head) === 0) return i18n.t("note.sleeve-p.info-a-stage", { reason: i18n.fromKo(text.slice(head.length)) });
    return i18n.fromKo(text);
  }
  // 화면 표시용 줄(패턴명 · 커프스·산식 · 실제 벌림 · 소맷부리 곡선 실측/개더 · 길이 구분 · AH/소매산/이세 geometry 실측).
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveH; if (!s) return [];
    // 화면 전용 — 언어를 바꾸면 renderSleeveAInfo 가 다시 부른다.
    var lines = [i18n.t("note.sleeve-h.info-title")];
    if (s.blocked) { lines.push(i18n.t("note.sleeve-p.info-blocked", { reason: viewReason(s.blocked.text) })); return lines; }
    var m = s.meta, fo = m.formula, hm = m.hem, op = m.openedCm;
    lines.push(i18n.t("note.sleeve-j.info-cuff", { p: f2(m.cuff.palmCm), c: f2(m.cuff.lengthCm), w: f2(m.cuff.widthCm) }));
    lines.push(i18n.t("note.sleeve-h.info-formula", { w: f2(m.widthCm), q: f2(fo.square), s: f2(fo.spread), g: f2(fo.perCut), oa: f2(op.a), ob: f2(op.bBack), of: f2(op.bFront) }));
    var fr2 = hm.fair;
    lines.push(i18n.t("note.sleeve-h.info-hem", { v: f2(hm.lengthCm), f: f2(hm.formulaHemCm), g: f2(hm.gatherCm), r: f2(1 + hm.gatherRatio), d: sgn(fr2.changeFromPreviousCm) }));
    lines.push(i18n.t("note.sleeve-h.info-truing", { c: fr2.maxCutCm.toFixed(2), o: fr2.maxOutwardCm.toFixed(2), ac: fr2.areaCutCm2.toFixed(2), ao: fr2.areaAddedCm2.toFixed(2), n: fr2.inflections }) + (fr2.largeDeviationNote ? " · " + i18n.fromKo(fr2.largeDeviationNote) : ""));   // 안내는 meta 에 한국어로 저장된다 — 보일 때만 지금 언어로
    lines.push(i18n.t("note.sleeve-h.info-move", { e: f2(m.elbowLengthCm), d: f2(m.drop.cm), c: f2(m.rotationDeg.inner), b: f2(m.rotationDeg.outerBack), f: f2(m.rotationDeg.outerFront) }));
    lines.push(i18n.t("note.sleeve-h.info-length", { l: f2(m.centerLength.inputCm), v: m.centerLength.spreadCm === null ? "—" : f2(m.centerLength.spreadCm) }));
    var BC = window.bodiceCheckpoint, DS = window.designSleeve, bodice = BC && BC.latest(project);
    var prim = (DS && w.geometry && w.geometry.sleeve) ? DS.capPrimitives(w.geometry.sleeve) : null;
    if (bodice && sewnAH(bodice) && prim) {
      var ah = sewnAH(bodice), ef = prim.lengths.front - ah.front, eb = prim.lengths.back - ah.back;
      lines.push(i18n.t("note.sleeve-h.info-cap", { f: f2(prim.lengths.front), b: f2(prim.lengths.back), af: f2(ah.front), ab: f2(ah.back), e: sgn(ef + eb) }));
    }
    return lines;
  }

  window.sleeveHApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, apply: apply,
    reject: reject, rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
