// ══════════════════════════════════════════════
// sleeveAApply.js — 소매 Ⓐ(designSleeveA)를 design 프로젝트 상태에 연결한다. DOM·storage 미접근(ui.js 가 호출).
//
// 한 가지만 한다: 완성된 bodiceResult 를 **읽기 전용으로** draftSleeveA 에 넘기고, 결과를
//   · working.sleeveA   (프리셋 id·출처 hash·소매길이·확인용 meta·차단 사유)
//   · working.geometry.sleeve (render/layout 미러 — render.js 무변경, 기존 소매와 같은 자리)
// 에 쓴다. bodiceResult·sourceBlock·referenceGeometry·working.sleeveDraft·working.sleeveResult 는 건드리지 않는다.
//
// ★ 기존 소매 경로(designSleeve 파생·소매산 편집)와 **별개**다. 소매 모양 완료는 sleeveCheckpoint 가 `working.sleeveA` 를 보고
//   Ⓐ 전용 분기(origin·inputs·meta 를 든 완료본)로 처리하고, 거기서 `draft()` 로 현재 geometry 를 재검증한다.
// ★ 실패하면 이전 상태를 그대로 둔다. 지원하지 않는 몸판에 추측 폴백(기본 소매·다른 규칙)을 쓰지 않고 사유만 낸다.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var PRESET_ID = "bunka-sleeve-A";
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sgn(v) { return (v >= 0 ? "+" : "") + f2(v); }
  function pieceKo(p) { return p === "front" ? "앞" : p === "back" ? "뒤" : ""; }

  // 사유 → 한글. 엔진 reason 을 그대로 두고(코드 분기용) 화면용 문장만 만든다.
  var REASONS = {
    "no-project": i18n.ko("err.sleeve.no-project"),
    "no-bodice": i18n.ko("err.sleeve-a.no-bodice"),
    "invalid-armhole-length": i18n.ko("err.sleeve-a.invalid-armhole-length"),
    "no-armhole": i18n.ko("err.sleeve-a.no-armhole"),
    "ambiguous-shoulder-point": i18n.ko("err.sleeve-a.ambiguous-shoulder-point"),
    "ambiguous-underarm": i18n.ko("err.sleeve-a.ambiguous-underarm"),
    "armhole-chain-unsupported": i18n.ko("err.sleeve-a.armhole-chain-unsupported"),
    "armhole-dart-missing": i18n.ko("err.sleeve-a.armhole-dart-missing"),
    "armhole-dart-unclosable": i18n.ko("err.sleeve-a.armhole-dart-unclosable"),
    "shoulder-dart-missing": i18n.ko("err.sleeve-a.shoulder-dart-missing"),
    "shoulder-dart-unclosable": i18n.ko("err.sleeve-a.shoulder-dart-unclosable"),
    "armhole-underarm-mismatch": i18n.ko("err.sleeve-a.armhole-underarm-mismatch"),
    "armhole-placement-unverified": i18n.ko("err.sleeve-a.armhole-placement-unverified"),
    "armhole-restore-unverified": i18n.ko("err.sleeve-a.armhole-restore-unverified"),
    "armhole-restore-ambiguous": i18n.ko("err.sleeve-a.armhole-restore-ambiguous"),
    "invalid-shoulder-height": i18n.ko("err.sleeve-a.invalid-shoulder-height"),
    "invalid-sleeve-length": i18n.ko("err.sleeve-a.invalid-sleeve-length"),
    "invalid-elbow-length": i18n.ko("err.sleeve-a.invalid-elbow-length"),
    "cap-height-exceeds-line": i18n.ko("err.sleeve-a.cap-height-exceeds-line"),
    "adjust-exceeds-curve": i18n.ko("err.sleeve-a.adjust-exceeds-curve"),
    "self-intersection": i18n.ko("err.sleeve.self-intersection-2"),
    "cap-apex-not-sp": i18n.ko("err.sleeve-a.cap-apex-not-sp"),
    "no-module": i18n.ko("err.sleeve-a.no-module")
  };
  function failText(r) {
    if (!r) return "";
    var base = REASONS[r.reason] || (i18n.ko("err.sleeve.cannot-make", { sym: "Ⓐ", code: r.reason }));
    var pc = r.piece ? pieceKo(r.piece) : "";
    var det = "";
    if (fin(r.detail)) det = " · " + f2(r.detail);
    else if (r.reason === "armhole-underarm-mismatch" && r.detail && fin(r.detail.front) && fin(r.detail.back)) det = " · 앞 " + f2(r.detail.front) + " / 뒤 " + f2(r.detail.back);
    else if (r.reason === "armhole-restore-unverified" && r.detail && r.detail.why) det = " · " + r.detail.why;
    else if (r.reason === "armhole-placement-unverified" && r.detail && fin(r.detail.underarmBlockY) && fin(r.detail.bustPointY)) det = " · 다트 회전을 되돌린 아랫점 높이 " + f2(r.detail.underarmBlockY) + " / BP(가슴둘레선) " + f2(r.detail.bustPointY);
    return (pc ? pc + "판: " : "") + base + det;
  }

  function work(project) { return project && project.working ? project.working : null; }
  function isActive(project) { var w = work(project); return !!(w && w.sleeveA); }
  function isBlocked(project) { var w = work(project); return !!(w && w.sleeveA && w.sleeveA.blocked); }

  // 읽기 전용 입력으로 제도만 한다(상태 변경 없음). → draftSleeveA 결과 | { ok:false, reason, text }
  //   elbowLengthCm(SP→팔꿈치선 · 선택) 이 있으면 Ⓐ 엔진이 elbow-line 을 construction 에 더한다(외곽·소매산·봉제 길이는 EL 과 무관 — 같은 값).
  function draft(project, sleeveLengthCm, elbowLengthCm) {
    var SA = (typeof window !== "undefined") && window.designSleeveA, BC = window.bodiceCheckpoint;
    if (!SA || !BC) { var m = { ok: false, reason: "no-module" }; m.text = failText(m); return m; }
    var bodice = project && BC.latest(project);
    if (!bodice) { var n = { ok: false, reason: "no-bodice" }; n.text = failText(n); return n; }
    var r = SA.draftSleeveA(bodice, fin(elbowLengthCm) ? { sleeveLengthCm: sleeveLengthCm, elbowLengthCm: elbowLengthCm } : { sleeveLengthCm: sleeveLengthCm });
    if (!r.ok) r.text = failText(r);
    return r;
  }

  // 커프스·트임(P.91 ④ — designCuff, 김님 확정 2026-11-10) 포함 제도. params = { sleeveLengthCm, cuff? }.
  //   cuff 없음 → draft(len) 그대로(기존 경로와 비트 동일). cuff 있음 → 입력 소매길이 = 커프스 포함 → 본체 = 입력 − 완성 폭으로 Ⓐ 제도 →
  //   그 geometry 를 읽기 전용으로 designCuff.draft. 어느 쪽이든 실패하면 사유만(자동 보정 없음).
  //   → { ok, sleeve: draftSleeveA 결과, cuff: designCuff 결과 | null } | { ok:false, reason, text, stage }
  //   팔꿈치선 EL(params.elbowLengthCm · 선택): 본체 길이 안(소매산 높이 < EL < 본체 길이)에 들어갈 때만 쓴다. 짧은 소매처럼 들어가지 않으면
  //   EL 선만 빼고(= EL 없는 Ⓐ 와 같은 형상) 제도하고 결과에 elbowOmitted 를 싣는다 — 소매 자체를 막지 않는다(추측해 EL 을 옮기지 않음).
  function draftBody(project, bodyLen, elbow) {
    if (!fin(elbow)) return draft(project, bodyLen);
    var r = draft(project, bodyLen, elbow);
    if (!r.ok && r.reason === "invalid-elbow-length") { var r2 = draft(project, bodyLen); if (r2.ok) r2.elbowOmitted = elbow; return r2; }
    return r;
  }
  function draftWith(project, params) {
    var len = params && params.sleeveLengthCm, cuff = params && params.cuff, elbow = params && params.elbowLengthCm;
    if (!cuff) { var r0 = draftBody(project, len, elbow); return r0.ok ? { ok: true, sleeve: r0, cuff: null } : r0; }
    var DCF = (typeof window !== "undefined") && window.designCuff;
    if (!DCF) { var m = { ok: false, reason: "no-module", stage: "cuff" }; m.text = i18n.ko("err.sleeve-a.cuff-no-module"); return m; }
    var v = DCF.validate(cuff); if (!v.ok) return { ok: false, reason: "cuff-" + v.reason, stage: "cuff", detail: v.detail, text: i18n.ko("err.sleeve-a.cuff", { text: v.text }) };
    var body = DCF.bodyLengthOf(len, cuff);
    if (body == null) return { ok: false, reason: "cuff-body-length-nonpositive", stage: "cuff", text: i18n.ko("err.sleeve-a.cuff", { text: DCF.TEXT["body-length-nonpositive"] }) };
    var r = draftBody(project, body, elbow); if (!r.ok) return r;
    var c = DCF.draft(r.geometry, cuff);
    if (!c.ok) return { ok: false, reason: "cuff-" + c.reason, stage: "cuff", detail: c.detail, text: i18n.ko("err.sleeve-a.cuff", { text: c.text + cuffDetail(c) }) };
    return { ok: true, sleeve: r, cuff: c };
  }
  function cuffDetail(c) {
    var d = c && c.detail; if (!d || typeof d !== "object") return "";
    if (fin(d.hemCm) && fin(d.attachCm)) return " · 소맷부리 " + f2(d.hemCm) + " / 달림 " + f2(d.attachCm);
    if (fin(d.lengthCm) && fin(d.availableCm)) return " · 트임 " + f2(d.lengthCm) + " / 가능 " + f2(d.availableCm);
    if (fin(d.placketWidthCm) && fin(d.toCenterCm)) return " · 덧단 " + f2(d.placketWidthCm) + " / 중심까지 " + f2(d.toCenterCm);
    return "";
  }

  // cuff 가 없으면 parameters·state 키는 종전 그대로({ sleeveLengthCm } · cuff 키 없음).
  //   elbowLengthCm 키는 EL 선이 실제로 그려졌을 때(meta.elbowLengthCm)만 든다 — EL 없는 옛 저장본·짧은 소매는 키가 없다(완료본 hash 불변).
  function stateOf(r, sleeveLengthCm, cuffInput, cuffRes) {
    var st = { presetId: PRESET_ID, sourceBodiceHash: r.sourceBodiceHash, parameters: { sleeveLengthCm: sleeveLengthCm },
      meta: clone(r.meta), warnings: r.warnings.slice(), blocked: null };
    if (r.meta && fin(r.meta.elbowLengthCm)) st.parameters.elbowLengthCm = r.meta.elbowLengthCm;
    if (fin(r.elbowOmitted)) st.warnings.push("elbow-omitted");
    if (cuffInput) { st.parameters.cuff = clone(cuffInput); st.cuff = clone(cuffRes); }
    return st;
  }

  // 적용: 성공 시 working.sleeveA + working.geometry.sleeve 갱신. 실패 시 아무것도 바꾸지 않는다.
  function apply(project, params) {
    var w = work(project);
    if (!w || !w.geometry) { var e = { ok: false, reason: "no-project" }; e.text = failText(e); return e; }
    var len = params && params.sleeveLengthCm, cuff = (params && params.cuff) || null, elbow = params && params.elbowLengthCm;
    var d = draftWith(project, { sleeveLengthCm: len, cuff: cuff, elbowLengthCm: elbow });
    if (!d.ok) return d;
    w.sleeveA = stateOf(d.sleeve, len, cuff, d.cuff);
    w.geometry.sleeve = clone(d.sleeve.geometry);
    return { ok: true, state: w.sleeveA };
  }

  // body apply·몸판 재완료 뒤 호출(refreshSleeve). Ⓐ 가 꺼져 있으면 아무것도 안 한다.
  //   성공 → 새 몸판 기준으로 재제도. 실패 → sleeveA.blocked 에 사유를 남기고 geometry 는 건드리지 않는다
  //   (body apply 가 덮어 둔 원형 소매가 그대로 보이지만 «차단»으로 표시된다 — 조용히 다른 소매로 바꾸지 않음).
  function rederive(project) {
    var w = work(project); if (!w || !w.sleeveA) return { ok: true, active: false };
    var len = w.sleeveA.parameters.sleeveLengthCm, cuff = w.sleeveA.parameters.cuff || null, elbow = w.sleeveA.parameters.elbowLengthCm;
    var r = draftWith(project, { sleeveLengthCm: len, cuff: cuff, elbowLengthCm: elbow });
    if (!r.ok) {
      w.sleeveA.blocked = { reason: r.reason, piece: r.piece || null, text: r.text };
      return r;
    }
    w.sleeveA = stateOf(r.sleeve, len, cuff, r.cuff);
    w.geometry.sleeve = clone(r.sleeve.geometry);
    return { ok: true, active: true, state: w.sleeveA };
  }

  // Ⓐ 해제. geometry.sleeve 복원은 호출부(기존 소매 파생 경로)가 한다.
  function clear(project) { var w = work(project); if (w) w.sleeveA = null; }

  // 화면 표시용 줄. 패턴명 / 소매산·소매폭·소매길이 / 앞뒤 AH / 목표·실제 이세 / 몸판 다트 닫음 / 경고.
  function infoLines(project) {
    var w = work(project), s = w && w.sleeveA; if (!s) return [];
    var P = window.sleevePresets, v = P && P.variant("straight-sleeve", PRESET_ID);
    var lines = [(v ? "스트레이트 소매 Ⓐ" : "소매 Ⓐ") + " · 완성 몸판 진동둘레 기준 (P.137)"];
    if (s.blocked) { lines.push("⚠ 차단: " + i18n.fromKo(s.blocked.text)); return lines; }
    var m = s.meta, a = m.armholeCm, et = m.easeTarget, ea = m.easeAfter;
    if (s.cuff) lines.push("소매산 높이 " + f2(m.capHeightCm) + " · 소매폭 " + f2(m.bicepCm) + " · 소매길이 " + f2(s.parameters.sleeveLengthCm) + "(커프스 포함) = 본체 " + f2(m.sleeveLengthCm) + " + 커프스 " + f2(s.parameters.cuff.widthCm) + " cm");
    else lines.push("소매산 높이 " + f2(m.capHeightCm) + " · 소매폭 " + f2(m.bicepCm) + " · 소매길이 " + f2(m.sleeveLengthCm) + " cm");
    if (fin(s.parameters.elbowLengthCm)) lines.push("팔꿈치선 EL " + f2(s.parameters.elbowLengthCm) + " (SP 기준 · 표시선 — 외곽·봉제 길이 불변)");
    else if (s.warnings.indexOf("elbow-omitted") >= 0) lines.push("⚠ 팔꿈치선 EL 생략 — 소매 본체 길이 안에 들어가지 않음(짧은 소매)");
    lines.push("AH 앞 " + f2(a.front) + " · 뒤 " + f2(a.back) + " · 총 " + f2(a.front + a.back) + " cm");
    lines.push("목표 이세 앞 " + f2(et.front) + " · 뒤 " + f2(et.back) + " · 총 " + f2(et.total) + " cm");
    lines.push("실제 이세 앞 " + sgn(ea.front) + " · 뒤 " + sgn(ea.back) + " · 총 " + sgn(ea.total) + " cm");
    var closed = [];
    if (m.source.front.dartClosed) closed.push("앞 AH 다트");
    if (m.source.back.shoulderDartClosed) closed.push("뒤 어깨 다트");
    if (closed.length) lines.push("진동선 계산: " + closed.join("·") + " 닫은 봉제 상태");
    // 원형 등가 복원(2026-10-27 김님 확정)이 쓰인 몸판만 — 저장 AH(표시 형상)와 봉제 AH 를 나란히 보인다
    var rsF = m.source.front.restore, rsB = m.source.back.restore;
    if (rsF || rsB) {
      var kind = (rsF || rsB).kind === "flare-slash-undo" ? "플레어 절개 회전 되돌림" : "허리 이음 다트 닫힘 회전 되돌림 · 진동 틈 메움 직선 제외";
      lines.push("원형 기준 측정: " + kind + " · 저장 AH 앞 " + f2(m.source.front.armholeStoredCm) + " / 뒤 " + f2(m.source.back.armholeStoredCm) + " → 봉제 AH 앞 " + f2(a.front) + " / 뒤 " + f2(a.back));
    }
    if (s.warnings.indexOf("ease-adjust-ge-1cm") >= 0) lines.push("⚠ 이세 조정이 1cm 이상 — 책: 치수 오측정 가능, 확인 필요");
    if (s.cuff) {
      var c = s.cuff, ln = c.lengths, ci = c.inputs, vt = c.vent;
      lines.push("커프스(P.91 · 한 장 접기): 가로 " + f2(ln.cuffLengthCm) + " = 손목 " + f2(ci.wristCm) + (ci.wristCm === 16 ? "(책 참고값 P.8 · 실측 아님)" : "") + " + 여밈 " + f2(ci.overlapCm) + " + 여유 " + f2(ci.easeCm) + " · 완성 폭 " + f2(ln.finishedWidthCm) + " · 펼친 폭 " + f2(ln.openWidthCm) + " · 시접 없음");
      lines.push("잠근 둘레 " + f2(ln.closedCircumferenceCm) + "(손목+여유) · 소매 달림 " + f2(ln.attachLengthCm) + "(여밈 포함 · 방법 A)");
      lines.push("셔링 " + f2(ln.shirringCm) + " = 소맷부리 " + f2(ln.sleeveHemCm) + " − 달림 " + f2(ln.attachLengthCm) + " (실측)");
      lines.push("트임 ④ 덧단: 길이 " + f2(vt.lengthCm) + " · 덧단 폭 " + f2(vt.placketWidthCm) + " · 뾰족 끝 " + f2(vt.tipCm) + " · 위치 = 중심→뒤 옆선 " + f2(vt.position.backHalfCm) + " 의 1/2(중심에서 " + f2(vt.position.fromCenterCm) + ")");
      lines.push("덧단·바이어스 재단 조각: 책에 재단 치수 없음 — 만들지 않음(완성선만 표시) · 가위집 끝: 책 표기 없음");
    }
    return lines;
  }

  window.sleeveAApply = Object.freeze({ PRESET_ID: PRESET_ID, isActive: isActive, isBlocked: isBlocked, draft: draft, draftWith: draftWith, apply: apply,
    rederive: rederive, clear: clear, infoLines: infoLines, failText: failText });
})();
