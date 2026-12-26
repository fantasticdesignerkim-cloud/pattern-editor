// ══════════════════════════════════════════════
// js/cutPrep.js — 재단 준비 1단계(2026-11-13 김님 승인 «순서대로 작업 이어가자»).
//
// 무엇: 유효한 Design 완료본(designResult)에서 **읽기 전용으로** 재단 조각 목록·외곽을 파생해 보여 준다.
//   ★ (처음 단계 기록) 시접 전 — 완성선(봉제선) 그대로. 이후 시접·너치·수량·식서가 차례로 붙었다(아래 각 절). 배치 최적화·출력은 아직 없다.
//
// 계약(저장·엔진 무변경):
//   · 권위 = designResult(.latest · .check · .isCurrentDesignChanged · .finalBodiceOf). 새 판정 원리·새 차단 없음
//     (맞춤 길이 카드의 차이로 막지 않는다).
//   · 새 스냅샷·새 저장 키·새 stage 없음. uiState.stage 는 그대로 "design" 이고, 재단 화면은 그 위의 오버레이다.
//     → 프로젝트 파일에는 stage "design" 으로 저장되고 열면 디자인 단계로 열린다(재단 화면은 다시 «재단»을 누른다).
//   · 조각 좌표는 완료본의 새 복사본(정규화: path → cubic/line)이다. 원본·완료본·hash 를 바꾸지 않는다.
//     화면 배치는 표시 offset(transform)일 뿐 조각 좌표에 넣지 않는다.
//   · 매번 다시 파생한다(캐시된 옛 조각을 그리지 않는다). Design 이 바뀌면 «변경됨 · 다시 완료» 만 보이고 조각은 없다.
//   · 조각 = 완료 패키지가 실제로 담고 있는 폐곡선만: 몸판(최종 몸판 = 소매 파생 몸판 ∥ bodiceResult, 분리 조각이 있으면
//     그 조각들로 대체 — 원본+파생 이중 노출 금지) · 소매(여러 장이면 장마다) · 커프스 · 카라 종류별 조각.
//     없는 조각(여밈 합성 외곽·트임 덧단 등)은 «아직 재단 조각 아님 + 이유» 로 적는다. 대체 직사각형을 만들지 않는다.
//   · 종이 위 검사 = 유한 좌표 + designCollar.validateClosedOutline(연속·폐곡선·자기교차·면적 — 기존 검증 재사용).
// ══════════════════════════════════════════════
(function () {
  "use strict";

  function W() { return (typeof window !== "undefined") ? window : {}; }
  function project() { var dw = W().designWorkflow; return (dw && dw.current && dw.current()) || null; }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; } return (h >>> 0).toString(16); }
  function r4(v) { return Math.round(v * 1e4) / 1e4; }
  function pt(p) { return { x: p.x, y: p.y }; }
  function deepFreeze(o) { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.keys(o).forEach(function (k) { deepFreeze(o[k]); }); Object.freeze(o); } return o; }

  // ── 실패 사유(designResult.check fails) → 글 · 돌아갈 곳(디자인 서브탭) ──
  var FAIL_TEXT = {
    get "no-project"() { return t("err.cut-prep.no-project"); }, get "no-module"() { return t("err.cut-prep.no-module"); },
    get "no-bodice"() { return t("err.cut-prep.no-bodice"); }, get "bodice-changed"() { return t("err.cut-prep.bodice-changed"); },
    get "no-sleeve"() { return t("err.cut-prep.no-sleeve"); }, get "sleeve-changed"() { return t("err.cut-prep.sleeve-changed"); },
    get "sleeve-bodice-mismatch"() { return t("err.cut-prep.sleeve-bodice-mismatch"); }, get "sleeve-source-mismatch"() { return t("err.cut-prep.sleeve-bodice-mismatch"); },
    get "no-collar"() { return t("err.cut-prep.no-collar"); }, get "collar-changed"() { return t("err.cut-prep.collar-changed"); },
    get "collar-bodice-mismatch"() { return t("err.cut-prep.collar-bodice-mismatch"); }, get "collar-source-mismatch"() { return t("err.cut-prep.collar-bodice-mismatch"); },
    get "collar-sleeve-order"() { return t("err.cut-prep.collar-sleeve-order"); },
    get "cut-invalid-on-final-bodice"() { return t("err.cut-prep.cut-invalid-on-final-bodice"); },
    get "pocket-invalid"() { return t("err.cut-prep.pocket-invalid"); },
    get "buttons-invalid"() { return t("err.cut-prep.buttons-invalid"); }
  };
  var TAB_LABEL = { body: "몸판", sleeve: "소매", collar: "카라", detail: "디테일" };
  // 화면 표시용 탭 이름(지금 언어) — ko 는 TAB_LABEL 과 같다.
  function tabLabel(k) { var K = { body: "canvas.main.mode-body", sleeve: "canvas.main.mode-sleeve", collar: "note.cut-prep.tab-collar", detail: "inspector.design-subtabs.button-3" }; return K[k] ? globalThis.t(K[k]) : String(k); }
  function returnTabOf(fail) {
    if (!fail) return "collar";
    if (fail === "pocket-invalid") return "detail";
    if (fail === "buttons-invalid") return "body";
    if (/bodice/.test(fail) && !/^(sleeve|collar)-/.test(fail)) return "body";
    if (fail === "cut-invalid-on-final-bodice") return "body";
    if (/^(no-sleeve|sleeve-)/.test(fail)) return "sleeve";
    return "collar";
  }

  // ── 세그먼트 정규화(새 객체) — line·cubic·path(M/C/L/Z) 만. 그 밖은 null(추측하지 않는다) ──
  function normSeg(s) {
    if (!s || typeof s !== "object") return null;
    if (s.kind === "line" && s.from && s.to) return [{ kind: "line", from: pt(s.from), to: pt(s.to) }];
    if (s.kind === "cubic" && s.from && s.c1 && s.c2 && s.to) return [{ kind: "cubic", from: pt(s.from), c1: pt(s.c1), c2: pt(s.c2), to: pt(s.to) }];
    if (s.kind === "path" && Array.isArray(s.commands)) {
      var out = [], cur = null, start = null;
      for (var i = 0; i < s.commands.length; i++) {
        var c = s.commands[i], P = c.points || [];
        if (c.type === "M") { cur = start = P[0]; continue; }
        if (!cur) return null;
        if (c.type === "C" && P.length >= 3) { out.push({ kind: "cubic", from: pt(cur), c1: pt(P[0]), c2: pt(P[1]), to: pt(P[2]) }); cur = P[2]; }
        else if (c.type === "L" && P.length >= 1) { out.push({ kind: "line", from: pt(cur), to: pt(P[0]) }); cur = P[0]; }
        else if (c.type === "Z") { if (start) out.push({ kind: "line", from: pt(cur), to: pt(start) }); cur = start; }
        else return null;
      }
      return out;
    }
    return null;
  }
  function normOutline(outline) {
    if (!Array.isArray(outline) || !outline.length) return { ok: false, reason: t("err.cut-prep.norm-outline-1") };
    var segs = [];
    for (var i = 0; i < outline.length; i++) { var n = normSeg(outline[i]); if (!n) return { ok: false, reason: t("err.cut-prep.norm-outline-2", { key: outline[i] && outline[i].kind }) }; segs = segs.concat(n); }
    return { ok: true, segs: segs };
  }
  function segPts(s) { return s.kind === "cubic" ? [s.from, s.c1, s.c2, s.to] : [s.from, s.to]; }
  function allFinite(segs) { return segs.every(function (s) { return segPts(s).every(function (p) { return p && isFinite(p.x) && isFinite(p.y); }); }); }
  function cubicAt(s, t) { var u = 1 - t; return { x: u * u * u * s.from.x + 3 * u * u * t * s.c1.x + 3 * u * t * t * s.c2.x + t * t * t * s.to.x, y: u * u * u * s.from.y + 3 * u * u * t * s.c1.y + 3 * u * t * t * s.c2.y + t * t * t * s.to.y }; }
  function sample(segs, n) { var out = []; segs.forEach(function (s) { if (s.kind === "line") { out.push(s.from); return; } for (var k = 0; k < n; k++) out.push(cubicAt(s, k / n)); }); return out; }
  function measure(segs) {
    var pts = sample(segs, 48), minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, per = 0, area = 0;
    pts.forEach(function (p, i) {
      minX = Math.min(minX, p.x); minY = Math.min(minY, p.y); maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
      var q = pts[(i + 1) % pts.length]; per += Math.hypot(q.x - p.x, q.y - p.y); area += p.x * q.y - q.x * p.y;
    });
    return { bbox: { minX: r4(minX), minY: r4(minY), maxX: r4(maxX), maxY: r4(maxY) }, widthCm: r4(maxX - minX), heightCm: r4(maxY - minY), perimeterCm: r4(per), areaCm2: r4(Math.abs(area) / 2) };
  }
  function canon(segs) { return JSON.stringify(segs.map(function (s) { return segPts(s).map(function (p) { return [r4(p.x), r4(p.y)]; }); })); }

  // 종이 위 검사: 유한 좌표 → 기존 폐곡선 검증(designCollar.validateClosedOutline: 연속·닫힘·자기교차·면적).
  var CHECK_TEXT = { "empty": function () { return globalThis.t("cut.model.check-empty"); }, "not-closed": function () { return globalThis.t("cut.model.check-not-closed"); }, "self-intersection": function () { return globalThis.t("cut.model.check-self"); }, "degenerate-area": function () { return globalThis.t("cut.model.check-area"); } };
  function paperCheck(segs) {
    if (!allFinite(segs)) return { ok: false, reason: t("err.cut-prep.paper-check-1") };
    var DC = W().designCollar;
    if (!DC || typeof DC.validateClosedOutline !== "function") return { ok: false, reason: t("err.cut-prep.paper-check-2") };
    var v = DC.validateClosedOutline(segs);
    if (!v.ok) { var key = String(v.reason || "").split(":")[0]; return { ok: false, reason: (CHECK_TEXT[key] ? CHECK_TEXT[key]() : null) || (t("err.cut-prep.paper-check-3", { reason: v.reason })) }; }
    return { ok: true };
  }

  // ── 순서 없는 외곽 집합 → 한 바퀴 ring(새 객체) ──
  //   ① 외곽만으로 닫히면 그대로(뒤집기만) ② 끝이 둘 남으면(열린 다트 입구) 기존 designLineTool.buildPieceRing 이
  //   construction 의 다트 다리로 닫는다(= 디자인 «파트 분리»와 같은 폐곡선) ③ 그 밖은 실패(이유 그대로 — 추측해 잇지 않는다).
  var JOIN = 1e-4;
  function near(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) <= JOIN; }
  function rev(s) { return s.kind === "cubic" ? { kind: "cubic", from: pt(s.to), c1: pt(s.c2), c2: pt(s.c1), to: pt(s.from) } : { kind: "line", from: pt(s.to), to: pt(s.from) }; }
  function chainClosed(segs) {
    var n = segs.length, used = new Array(n).fill(false), out = [segs[0]], cur = segs[0].to; used[0] = true;
    for (var step = 1; step < n; step++) {
      var f = -1, o = null;
      for (var j = 0; j < n; j++) { if (used[j]) continue; if (near(segs[j].from, cur)) { f = j; o = segs[j]; break; } if (near(segs[j].to, cur)) { f = j; o = rev(segs[j]); break; } }
      if (f < 0) return null;
      used[f] = true; out.push(o); cur = o.to;
    }
    return near(cur, out[0].from) ? out : null;
  }
  function ringOf(segs, construction) {
    if (!segs.length) return { ok: false, reason: t("err.cut-prep.norm-outline-1") };
    var closed = chainClosed(segs);
    if (closed) return { ok: true, segs: closed, legs: 0 };
    var DLT = W().designLineTool, cons = (construction || []).filter(function (c) { return c && c.kind === "line" && c.from && c.to; });
    if (DLT && typeof DLT.buildPieceRing === "function" && cons.length) {
      var r = DLT.buildPieceRing(segs, cons);
      if (r.ok) return { ok: true, legs: r.ring.filter(function (x) { return x.source === "dartleg"; }).length, segs: r.ring.map(function (x) { return x.seg.kind === "cubic" ? { kind: "cubic", from: pt(x.seg.from), c1: pt(x.seg.c1), c2: pt(x.seg.c2), to: pt(x.seg.to) } : { kind: "line", from: pt(x.seg.from), to: pt(x.seg.to) }; }) };
    }
    return { ok: false, reason: openReason(segs) };
  }
  // 닫히지 않은 이유를 실측으로(열린 끝 수 · 가장 작은 틈). 틈을 메우지 않는다.
  function openReason(segs) {
    var E = []; segs.forEach(function (s, i) { E.push({ i: i, p: s.from }); E.push({ i: i, p: s.to }); });
    var free = E.filter(function (e) { return !E.some(function (x) { return x.i !== e.i && near(x.p, e.p); }); });
    var gap = Infinity;
    for (var a = 0; a < free.length; a++) for (var b = a + 1; b < free.length; b++) gap = Math.min(gap, Math.hypot(free[a].p.x - free[b].p.x, free[a].p.y - free[b].p.y));
    return globalThis.t("cut.model.open-ends", { n: free.length, gap: isFinite(gap) ? globalThis.t("cut.model.open-ends-gap", { cm: gap < 0.01 ? gap.toExponential(1) : gap.toFixed(2) }) : "" });
  }

  // ── 파생 몸판 읽기 어댑터(재단 표시 전용 · 완료본·hash 무변경 · 새 허용 공차 없음) ──
  //   ① 다트 다리 상속: 파생 조각 외곽이 원래 몸판(bodiceResult) 같은 조각 외곽과 **완전히 같으면**(복제 — Ⓣ·Ⓤ 뒤판 «그대로»)
  //      그 조각의 열린 다트 입구 다리는 원래 몸판 construction 에 있다 → 그것을 그대로 읽는다(외곽이 하나라도 다르면 상속 없음).
  //   ② 진동 아랫점 정합: 원래 몸판에서 진동(armhole) 끝 A 가 옆선(side-seam) 끝 S 를 소수 셋째 자리로 반올림한 값과 같으면(곡선 앵커는
  //      3자리로 저장 — 같은 설계점의 두 표기) 파생 조각에 **그 두 좌표가 그대로 남은 경우에만** 진동 끝 A 를 S 로 맞춘다. 근접 병합 아님.
  function endsOf(s) {
    if (s && s.kind === "path" && s.commands && s.commands.length) { var c = s.commands, lp = c[c.length - 1].points; return [c[0].points[0], lp[lp.length - 1]]; }
    return s && s.from && s.to ? [s.from, s.to] : [];
  }
  function same(a, b) { return !!a && !!b && Math.abs(a.x - b.x) <= 1e-9 && Math.abs(a.y - b.y) <= 1e-9; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function underarmPair(orig) {
    if (!orig || !Array.isArray(orig.outline)) return null;
    var arm = [], side = [];
    orig.outline.forEach(function (s) { if (s.edge === "armhole") arm = arm.concat(endsOf(s)); else if (s.edge === "side-seam") side = side.concat(endsOf(s)); });
    for (var i = 0; i < arm.length; i++) for (var j = 0; j < side.length; j++) {
      var A = arm[i], Sd = side[j];
      if (!near(A, Sd) && same(A, { x: r3(Sd.x), y: r3(Sd.y) })) return { a: A, s: Sd };
    }
    return null;
  }
  function adaptDerived(piece, orig) {
    var out = { outline: piece && piece.outline, construction: piece && piece.construction, notes: [] };
    if (!piece || !Array.isArray(piece.outline)) return out;
    if (!(piece.construction && piece.construction.some(function (c) { return c && c.dart; })) && orig && Array.isArray(orig.construction)
        && JSON.stringify(piece.outline) === JSON.stringify(orig.outline)) {
      out.construction = orig.construction;
      out.notes.push(t("note.cut-prep.note-1"));
    }
    var pr = underarmPair(orig);
    if (pr) {
      var ends = []; piece.outline.forEach(function (s, i) { endsOf(s).forEach(function (p) { ends.push({ i: i, p: p }); }); });
      var atA = ends.filter(function (e) { return same(e.p, pr.a); }), atS = ends.filter(function (e) { return same(e.p, pr.s); });
      var arm = atA.length === 1 && piece.outline[atA[0].i].edge === "armhole" ? atA[0].i : -1;
      var dangling = arm >= 0 && !ends.some(function (e) { return e.i !== arm && near(e.p, pr.a); });   // 이미 이어진 끝이면 손대지 않음
      if (dangling && atS.length === 1 && piece.outline[atS[0].i].edge === "side-seam") {
        var sg = JSON.parse(JSON.stringify(piece.outline[arm])), S0 = { x: pr.s.x, y: pr.s.y };
        if (sg.kind === "path") { var c = sg.commands, lp = c[c.length - 1].points; if (same(lp[lp.length - 1], pr.a)) lp[lp.length - 1] = S0; else c[0].points[0] = S0; }
        else if (same(sg.to, pr.a)) sg.to = S0; else sg.from = S0;
        out.outline = piece.outline.slice(); out.outline[arm] = sg;
        out.notes.push(t("note.cut-prep.notes-1", { um: (Math.hypot(pr.a.x - pr.s.x, pr.a.y - pr.s.y) * 1e4).toFixed(1) }));
      }
    }
    return out;
  }

  // ── 완료 패키지 → 조각 후보(순수) ──
  var COLLAR_PIECES = {
    "shirt-two-piece": [["stand", "밴드"], ["body", "칼라"]],
    "shirt-one-piece": [["onePiece", "한 장 셔츠 칼라"]], "shirt-open-collar": [["openCollar", "오픈 칼라"]],
    "shirt-wing-collar": [["stand", "밴드"], ["tip", "윙 칼라 끝"]], "shirt-band-one-piece": [["joined", "밴드·위 칼라 한 장"]],
    "flat-collar": [["flat", "플랫 칼라"]], "flat-collar-overlap": [["flat", "플랫 칼라"]], "sailor-collar": [["sailor", "세일러 칼라"]],
    "bow-collar": [["bow", "보 칼라"]], "frill-collar": [["frill", "프릴 칼라"]], "hood": [["hood", "후드"]],
    "tailored-collar": [["tailored", "테일러드 칼라"]], "shawl-collar": [["shawl", "숄 칼라"]], "stand-collar": [["standalone", "스탠드 칼라"]]
  };
  var SLEEVE_PIECE_LABEL = { back: "뒤 소매", front: "앞 소매", sleeve: "소매", gusset: "덧천(무)" };
  // ── 앞 여밈·컷온 안단을 앞판과 한 장으로(읽기 전용 · 재단 표시 파생만 · 완료본 무변경) ──
  //   근거 = designPlacket 의 확정 규칙: 앞중심(CF) ─ +여밈분 → 완성 앞단선·접는선 ─ +안단 폭 → 안단 끝(재단선),
  //   윗변·아랫변은 목-CF 점·밑단-CF 점에서 수평 연장. 여기서는 그 영역을 **새로 만들지 않고** 완료본의 placket.outline 을 그대로 쓴다:
  //   앞판 ring 의 앞중심 변(placket 의 공유 경계와 좌표가 같은 것만)을 빼고 placket 의 나머지 세 변으로 바꾼다.
  //   앞중심 변이 placket 과 안 맞으면(나뉜/바뀐 앞판) 합치지 않고 이유만 돌려준다 — 추측해 잇지 않는다.
  //   접힘 검산: 접는선에서 안단을 몸판 쪽으로 접었을 때 안단 윗변·아랫변이 그 자리의 실제 외곽(여밈 윗변 또는 목선/밑단)과
  //   얼마나 어긋나는지 실측한다(안단 ≤ 여밈분이면 여밈 사각형 위라 0). 어긋나도 형상은 확정 규칙 그대로 두고 숫자로만 알린다.
  var PL_EPS = 1e-6, FOLD_TOL = 0.05;
  // 앞중심 허리선 y — 완료본 외곽의 앞중심 선 중 경계 root 가 «X» 와 «X-extension» 으로 나뉘는 이음점(notchesOf ① 과 같은 기준).
  //   합친 앞판은 앞중심 변이 외곽에서 빠지므로 합치기 전 외곽에서 읽어 둔다. 몸판을 허리 아래로 늘이지 않아 이음점이 없으면 null.
  function centerWaistY(outline, cfX) {
    var cs = (outline || []).filter(function (s) { return s && s.edge === "center" && s.kind === "line" && s.boundary && typeof s.boundary.root === "string" && Math.abs(s.from.x - cfX) <= PL_EPS && Math.abs(s.to.x - cfX) <= PL_EPS; });
    for (var i = 0; i < cs.length; i++) for (var j = 0; j < cs.length; j++) {
      var ta = cs[i].boundary.root.split("/").pop(), tb = cs[j].boundary.root.split("/").pop();
      if (tb !== ta + "-extension") continue;
      var pa = [cs[i].from, cs[i].to], pb = [cs[j].from, cs[j].to];
      for (var u = 0; u < 2; u++) for (var v = 0; v < 2; v++) if (Math.hypot(pa[u].x - pb[v].x, pa[u].y - pb[v].y) <= PL_EPS) return pa[u].y;
    }
    return null;
  }
  function composePlacket(ring, placket) {
    var pm = placket && placket.parameters, po = placket && placket.outline;
    if (!pm || !Array.isArray(po) || po.length !== 4 || !po.every(function (s) { return s && s.kind === "line" && s.from && s.to; })) return { ok: false, reason: t("err.cut-prep.compose-placket-1") };
    var ov = pm.overlapCm, fc = pm.facingWidthCm;
    if (!(typeof ov === "number" && isFinite(ov) && ov >= 0 && typeof fc === "number" && isFinite(fc) && fc >= 0) || (ov === 0 && fc === 0)) return { ok: false, reason: t("err.cut-prep.compose-placket-2") };
    if (pm.lengthMode && pm.lengthMode !== "full") return { ok: false, reason: t("err.cut-prep.compose-placket-3") };
    var cfX = po[0].from.x, topY = po[0].from.y, cutX = po[0].to.x, botY = po[1].to.y, foldX = cfX + ov;
    if (!allFinite(po) || Math.abs(cutX - (cfX + ov + fc)) > PL_EPS || Math.abs(po[1].from.x - cutX) > PL_EPS || Math.abs(po[2].to.x - cfX) > PL_EPS || Math.abs(po[2].to.y - botY) > PL_EPS || !(botY - topY > PL_EPS))
      return { ok: false, reason: t("err.cut-prep.compose-placket-4") };
    var isCF = function (s) { return s.kind === "line" && Math.abs(s.from.x - cfX) <= PL_EPS && Math.abs(s.to.x - cfX) <= PL_EPS; };
    var n = ring.length, flags = ring.map(isCF), cnt = flags.filter(Boolean).length;
    if (!cnt || cnt === n) return { ok: false, reason: t("err.cut-prep.compose-placket-5") };
    var st = -1; for (var i = 0; i < n; i++) if (flags[i] && !flags[(i + n - 1) % n]) { if (st >= 0) return { ok: false, reason: t("err.cut-prep.compose-placket-6") }; st = i; }
    var run = [], rest = []; for (var k = 0; k < n; k++) { var sg = ring[(st + k) % n]; (k < cnt ? run : rest).push(sg); }
    var a = run[0].from, z = run[cnt - 1].to, len = 0; run.forEach(function (s) { len += Math.abs(s.to.y - s.from.y); });
    var down = a.y < z.y, top = down ? a : z, bot = down ? z : a;
    if (Math.abs(top.y - topY) > PL_EPS || Math.abs(bot.y - botY) > PL_EPS || Math.abs(len - (botY - topY)) > PL_EPS) return { ok: false, reason: t("err.cut-prep.compose-placket-7") };
    var over = 0; sample(rest, 24).forEach(function (p) { if (p.x - cfX > over) over = p.x - cfX; });
    if (over > PL_EPS) return { ok: false, reason: t("err.cut-prep.compose-placket-8", { over: r4(over) }) };
    var d = fc - ov, mirX = cfX + 2 * ov, trimmed = fc > 0 && d > PL_EPS, wa = null, wz = null, segs, facingZone;
    if (!trimmed) {
      var c1 = { x: cutX, y: a.y }, c2 = { x: cutX, y: z.y };
      segs = rest.concat([{ kind: "line", from: pt(a), to: c1 }, { kind: "line", from: pt(c1), to: c2 }, { kind: "line", from: pt(c2), to: pt(z) }]);
      facingZone = fc > 0 ? rectSegs(foldX, cutX, topY, botY) : null;
    } else {
      // 안단 > 여밈분(김님 확정 2026-11-14): 접은 상태에서 목선/밑단에 맞춰 자르고 펼친 모양 = 접는선 기준 반사 복사.
      //   접힌 안단 중 앞중심 안쪽으로 넘어간 폭 d 만큼, 앞중심 점에서 몸판 외곽을 따라가(정확한 line/cubic 분할) 그 구간을 접는선에 대해 뒤집는다.
      //   따라가는 구간이 x 로 한 방향이 아니거나(복수 교차) 폭 d 에 닿기 전에 끝나면 정의할 수 없다 → 거부(선을 늘이지 않는다).
      wa = walkIn(rest.slice().reverse().map(rev), cfX, d); wz = walkIn(rest, cfX, d);
      if (!wa.ok || !wz.ok) return { ok: false, reason: !wa.ok ? down ? t("err.cut-prep.compose-placket-9", { fc: fc, ov: ov, v: !wa.ok ? wa.reason : wz.reason }) : t("err.cut-prep.compose-placket-10", { fc: fc, ov: ov, v: !wa.ok ? wa.reason : wz.reason }) : down ? t("err.cut-prep.compose-placket-10", { fc: fc, ov: ov, v: !wa.ok ? wa.reason : wz.reason }) : t("err.cut-prep.compose-placket-9", { fc: fc, ov: ov, v: !wa.ok ? wa.reason : wz.reason }) };
      var mir = function (q) { return { x: 2 * foldX - q.x, y: q.y }; }, mseg = function (g) { return g.kind === "cubic" ? { kind: "cubic", from: mir(g.from), c1: mir(g.c1), c2: mir(g.c2), to: mir(g.to) } : { kind: "line", from: mir(g.from), to: mir(g.to) }; };
      var ma = wa.parts.map(mseg), mz = wz.parts.map(mseg), ea = ma[ma.length - 1].to, ez = mz[mz.length - 1].to;
      if (!((down ? ez.y - ea.y : ea.y - ez.y) > PL_EPS)) return { ok: false, reason: t("err.cut-prep.compose-placket-11") };
      var edge = ma.concat([{ kind: "line", from: pt(ea), to: pt(ez) }], mz.slice().reverse().map(rev));   // (mirX,a.y) → … → (mirX,z.y)
      var pre = ov > 0 ? [{ kind: "line", from: pt(a), to: { x: mirX, y: a.y } }] : [], post = ov > 0 ? [{ kind: "line", from: { x: mirX, y: z.y }, to: pt(z) }] : [];
      segs = rest.concat(pre, edge, post);
      facingZone = [{ kind: "line", from: { x: foldX, y: a.y }, to: { x: mirX, y: a.y } }].concat(edge, [{ kind: "line", from: { x: mirX, y: z.y }, to: { x: foldX, y: z.y } }, { kind: "line", from: { x: foldX, y: z.y }, to: { x: foldX, y: a.y } }]).filter(function (g) { return Math.hypot(g.to.x - g.from.x, g.to.y - g.from.y) > PL_EPS; });
    }
    var topW = trimmed ? (down ? wa : wz) : null, botW = trimmed ? (down ? wz : wa) : null;
    var fm = fc > 0 ? foldMeasure(segs, foldX) : { ok: false, reason: t("err.cut-prep.compose-placket-12"), maxDevCm: null, checked: 0 };
    return { ok: true, segs: segs, info: { overlapCm: ov, facingWidthCm: fc, cfX: cfX, foldX: foldX, cutX: cutX, topY: topY, botY: botY, facingZone: facingZone,
      fold: { applies: fc > 0, ok: fc > 0 && fm.ok, maxDevCm: fm.maxDevCm, checked: fm.checked, reason: fm.ok ? null : fm.reason, trimmed: trimmed, insideCm: trimmed ? r4(d) : 0, neckEndY: topW ? r4(topW.end.y) : null, hemEndY: botW ? r4(botW.end.y) : null } } };
  }
  // 접힘 검산(독립 실측 · 생성 과정을 되풀이하지 않는다): **완성된 외곽만** 보고, 접는선 바깥(안단) 쪽 점을 접는선에 대해 뒤집어
  //   접는선 안쪽 외곽(몸판 목선·밑단·여밈 윗변)까지의 거리를 잰다. 안단 끝(세로 자유단)은 조각 안에 놓이는지만 본다.
  //   잴 점이 없거나 기준 외곽이 없으면 «미검증»(녹색 표시 금지). 허용 편차 = FOLD_TOL.
  function foldMeasure(segs, foldX) {
    var N = 48, dense = segs.map(function (g) { var o = []; for (var k = 0; k <= N; k++) { var t = k / N; o.push(g.kind === "cubic" ? cubicAt(g, t) : { x: g.from.x + (g.to.x - g.from.x) * t, y: g.from.y + (g.to.y - g.from.y) * t }); } return o; });
    var xmax = -Infinity; dense.forEach(function (o) { o.forEach(function (q) { if (q.x > xmax) xmax = q.x; }); });
    if (!(xmax > foldX + PL_EPS)) return { ok: false, reason: t("err.cut-prep.fold-measure-1"), maxDevCm: null, checked: 0 };
    var ref = [], poly = []; dense.forEach(function (o) { for (var k = 0; k < N; k++) { poly.push(o[k]); if (o[k].x <= foldX + PL_EPS && o[k + 1].x <= foldX + PL_EPS) ref.push([o[k], o[k + 1]]); } });
    if (!ref.length) return { ok: false, reason: t("err.cut-prep.fold-measure-2"), maxDevCm: null, checked: 0 };
    var dseg = function (q, a, b) { var vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / l2)) : 0; return Math.hypot(q.x - a.x - vx * t, q.y - a.y - vy * t); };
    var dref = function (q) { var m = Infinity; for (var i = 0; i < ref.length; i++) { var dd = dseg(q, ref[i][0], ref[i][1]); if (dd < m) m = dd; } return m; };
    var inside = function (q) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; };
    var worst = 0, n = 0, free = 0, freeBad = 0;
    segs.forEach(function (g, i) {
      var isFree = g.kind === "line" && Math.abs(g.from.x - g.to.x) <= PL_EPS && Math.abs(g.from.x - xmax) <= PL_EPS;
      dense[i].forEach(function (q, k) {
        if (!(q.x > foldX + PL_EPS)) return;
        var m = { x: 2 * foldX - q.x, y: q.y };
        if (isFree) { if (k > 0 && k < N) { free++; if (!inside(m) && dref(m) > FOLD_TOL) freeBad++; } return; }
        var dd = dref(m); n++; if (dd > worst) worst = dd;
      });
    });
    if (!n) return { ok: false, reason: t("err.cut-prep.fold-measure-3"), maxDevCm: null, checked: 0 };
    if (freeBad) return { ok: false, reason: t("err.cut-prep.fold-measure-4", { freeBad: freeBad }), maxDevCm: r4(worst), checked: n };
    if (worst > FOLD_TOL) return { ok: false, reason: t("err.cut-prep.fold-measure-5", { worst: r4(worst), FOLD_TOL: FOLD_TOL }), maxDevCm: r4(worst), checked: n };
    return { ok: true, maxDevCm: r4(worst), checked: n };
  }
  // 앞중심 점에서 외곽을 따라 안쪽으로 폭 d 까지: 걸친 선은 정확히 나눈다(line = 비례 · cubic = de Casteljau, t 는 x 이분법).
  function splitAt(g, t) {
    if (g.kind === "line") return { kind: "line", from: pt(g.from), to: { x: g.from.x + (g.to.x - g.from.x) * t, y: g.from.y + (g.to.y - g.from.y) * t } };
    var L = function (p, q) { return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t }; }, p01 = L(g.from, g.c1), p12 = L(g.c1, g.c2), p23 = L(g.c2, g.to), p012 = L(p01, p12), p123 = L(p12, p23);
    return { kind: "cubic", from: pt(g.from), c1: p01, c2: p012, to: L(p012, p123) };
  }
  function xAt(g, t) { return g.kind === "cubic" ? cubicAt(g, t).x : g.from.x + (g.to.x - g.from.x) * t; }
  //   단조 검사는 **실제로 반사 복사에 쓰는 구간(앞중심 점 → 폭 d 에 처음 닿는 점)** 만 본다. 그 뒤에서 외곽이 되돌아오는 것은 정상 곡선이다.
  //   쓰는 구간 안에서 x 가 되돌아가면(접힌 안단과 여러 번 만남) 거부한다.
  function walkIn(chain, cfX, d) {
    var target = cfX - d, parts = [], N = 64;
    for (var i = 0; i < chain.length; i++) {
      var g = chain[i], prev = xAt(g, 0);
      for (var k = 1; k <= N; k++) {
        var x = xAt(g, k / N);
        if (x <= target + PL_EPS) {   // 폭 d 에 처음 닿음 → 여기서 자른다
          if (k === N && Math.abs(x - target) <= PL_EPS) { parts.push(g); return { ok: true, parts: parts, end: g.to }; }
          var lo = (k - 1) / N, hi = k / N; for (var n = 0; n < 60; n++) { var m = (lo + hi) / 2; if (xAt(g, m) > target) lo = m; else hi = m; }
          var part = splitAt(g, (lo + hi) / 2); parts.push(part); return { ok: true, parts: parts, end: part.to };
        }
        if (x > prev + 1e-9) return { ok: false, reason: t("err.cut-prep.walk-in-1") };
        prev = x;
      }
      if (Math.hypot(g.to.x - g.from.x, g.to.y - g.from.y) > PL_EPS) parts.push(g);
    }
    return { ok: false, reason: t("err.cut-prep.walk-in-2") };
  }
  function vline(x, y0, y1) { return { kind: "line", from: { x: x, y: y0 }, to: { x: x, y: y1 } }; }
  function rectSegs(x0, x1, y0, y1) { return [{ kind: "line", from: { x: x0, y: y0 }, to: { x: x1, y: y0 } }, vline(x1, y0, y1), { kind: "line", from: { x: x1, y: y1 }, to: { x: x0, y: y1 } }, vline(x0, y1, y0)]; }
  // ── 소매 트임 ④ 덧단(P.91) 재단 조각 — 시접 전 · 읽기 전용 파생 ──
  //   근거: 완성 덧단 윤곽 = designCuff vent.placket(권위). 책에는 완성 치수뿐이라 아래 셋은 김님 확정(2026-11-14):
  //     ① 가위집 길이 = 덧단 길이 − 뾰족 끝 − 고정 박음 칸 1.5(P.91 ④ 도해 «1.5») → 기본 10−1−1.5 = 7.5
  //     ② 앞쪽 덧단 = 한 장 접기 · 양쪽 뾰족: 완성 윤곽을 접는선(세로 가장자리) 기준으로 반사 → 펼친 폭 = 완성 폭 × 2
  //     ③ 뒤쪽 바이어스 = 접어 감싸기: 완성 1(P.91 ④ 단면 «1») → 펼친 폭 2 × 가위집 길이, 가운데 접는선
  //   완성 윤곽이 입력 치수와 어긋나거나 가위집 길이가 0 이하이면 만들지 않는다(사유 반환 · 추측 없음).
  var VENT_BOX_CM = 1.5, VENT_BIAS_CM = 1;
  function c2s(v) { return (Math.round(v * 100) / 100).toString(); }
  function ventPieces(v) {
    var no = function (r) { return { ok: false, reason: r }; };
    var pl = v && v.placket, n = pl && normOutline(pl);
    if (!n || !n.ok || n.segs.length !== 4 || !allFinite(n.segs) || n.segs.some(function (g) { return g.kind !== "line"; })) return no(t("err.cut-prep.vent-pieces-1"));
    var p0 = n.segs[0].from, p1 = n.segs[0].to, p2 = n.segs[1].to, p3 = n.segs[2].to, p4 = n.segs[3].to, E = 1e-6;
    for (var i = 1; i < 4; i++) if (Math.hypot(n.segs[i].from.x - n.segs[i - 1].to.x, n.segs[i].from.y - n.segs[i - 1].to.y) > E) return no(t("err.cut-prep.vent-pieces-2"));
    var w = Math.abs(p4.x - p0.x), len = p0.y - p2.y, tip = p1.y - p2.y;
    if (Math.abs(p1.x - p0.x) > E || Math.abs(p3.x - p4.x) > E || Math.abs(p0.y - p4.y) > E || Math.abs(p1.y - p3.y) > E || Math.abs(p2.x - (p0.x + p4.x) / 2) > E || !(w > E) || !(len > E) || tip < -E)
      return no(t("err.cut-prep.vent-pieces-3"));
    if (Math.abs(w - v.placketWidthCm) > E || Math.abs(len - v.lengthCm) > E || Math.abs(tip - v.tipCm) > E) return no(t("err.cut-prep.vent-pieces-4"));
    var slitCm = len - tip - VENT_BOX_CM;
    if (!(slitCm > E)) return no(t("err.cut-prep.vent-pieces-5", { len: c2s(len), tip: c2s(tip), VENT_BOX_CM: c2s(VENT_BOX_CM) }));
    var fx = p4.x, mx = function (p) { return { x: 2 * fx - p.x, y: p.y }; }, ln = function (a, b) { return { kind: "line", from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y } }; };
    var q2 = mx(p2), q1 = mx(p1), q0 = mx(p0);
    var bw = VENT_BIAS_CM * 2;
    return {
      ok: true, slitCm: slitCm,
      finished: n.segs.concat([ln(p4, p0)]),
      slit: ln(p0, { x: p0.x, y: p0.y - slitCm }),
      placket: { outline: [ln(p0, p1), ln(p1, p2), ln(p2, p3), ln(p3, q2), ln(q2, q1), ln(q1, q0), ln(q0, p0)], fold: ln(p3, p4),
        info: { kind: "placket", finishedWidthCm: w, openWidthCm: 2 * w, lengthCm: len, tipCm: tip, slitCm: slitCm, boxCm: VENT_BOX_CM, foldX: fx } },
      bias: { outline: rectSegs(0, bw, 0, slitCm), fold: vline(VENT_BIAS_CM, 0, slitCm),
        info: { kind: "bias", finishedWidthCm: VENT_BIAS_CM, openWidthCm: bw, lengthCm: slitCm, slitCm: slitCm, foldX: VENT_BIAS_CM } }
    };
  }
  // 합친 앞판 위 표시: 연장 영역 2칸(여밈분·안단) + 앞중심선 + 접는선. 안단 끝선은 외곽 자체.
  function placketMarks(q) {
    var m = [];
    if (q.overlapCm > 0) m.push({ kind: "zone-overlap", segs: rectSegs(q.cfX, q.foldX, q.topY, q.botY) });
    if (q.facingZone) m.push({ kind: "zone-facing", segs: q.facingZone });
    m.push({ kind: "cf", segs: [vline(q.cfX, q.topY, q.botY)], label: "앞중심 · 단추선" });
    if (q.overlapCm > 0 && q.facingWidthCm > 0) m.push({ kind: "fold", segs: [vline(q.foldX, q.topY, q.botY)], label: "완성 앞단 · 접는선" });
    return m;
  }

  // 단춧구멍 표시(완료본 buttons.holes → 조각 표시선). 합친 앞판 정보(pc.info)로 다시 검산: 앞중심 가운데 · 수평 · 목~밑단 안 · 끝이 완성 앞단(접는선 = 앞중심 + 여밈분)을 넘지 않음.
  //   일반 INTERNAL / AAMA 8 로 나가는 내부 봉제 표시 — 재단선·너치가 아니다. side = 착용자 오른쪽(왼앞판에는 반사 복제하지 않는다).
  function buttonholeMarks(bt, q) {
    var hs = bt && bt.holes, L = bt && bt.holeLengthCm;   // bt = 동결된 designResult.buttonholes
    if (!Array.isArray(hs) || !hs.length || !(typeof L === "number" && isFinite(L) && L > 0)) return { ok: false, reason: t("note.cut-prep.why-hole-1") };
    var DBv = W().designButtons;
    if (DBv && DBv.validateSpec) { var vs = DBv.validateSpec(bt, { parameters: { overlapCm: q.overlapCm }, construction: [{}, { from: { x: q.cfX, y: q.topY }, to: { x: q.cfX, y: q.botY } }] }); if (!vs.ok) return { ok: false, reason: vs.reason }; }
    var T = 1e-3, marks = [], i, h;
    for (i = 0; i < hs.length; i++) {
      h = hs[i];
      if (!h || !h.a || !h.b || !allFinite([{ kind: "line", from: h.a, to: h.b }])) return { ok: false, reason: t("note.cut-prep.why-hole-2") };
      if (Math.abs(h.a.y - h.b.y) > T) return { ok: false, reason: t("note.cut-prep.why-hole-3") };
      if (Math.abs((h.a.x + h.b.x) / 2 - q.cfX) > T || Math.abs(Math.abs(h.b.x - h.a.x) - L) > T) return { ok: false, reason: t("note.cut-prep.why-hole-4") };
      if (!(h.a.y > q.topY + 1e-6 && h.a.y < q.botY - 1e-6)) return { ok: false, reason: t("note.cut-prep.why-hole-5") };
      if (!(Math.max(h.a.x, h.b.x) < q.foldX - 1e-6)) return { ok: false, reason: t("note.cut-prep.why-hole-6") };
      marks.push({ kind: "buttonhole", outline: [{ kind: "line", from: { x: h.a.x, y: h.a.y }, to: { x: h.b.x, y: h.b.y } }], side: "right" });
    }
    return { ok: true, marks: marks.map(function (m) { var mn = normOutline(m.outline); return { kind: m.kind, segs: mn.segs, side: m.side }; }), lengthCm: L };
  }

  function sleeveSym(res) { var o = res && res.origin; return (o && (o.symbol || o.sym)) || null; }

  // 소매 파생 앞판 위 여밈(Ⓣ 전용 · 읽기 전용): 완료본 여밈 매개변수 → 파생 앞판에서 다시 산출. 앞중심·목/밑단 앞중심 점이 원래 여밈과 다르면 거부(단춧구멍 기준선 보존).
  var PLACKET_SLEEVE_OK = { "bunka-sleeve-T": 1 };
  function derivedPlacket(R, fin, pl) {
    var o = R.sleeve && R.sleeve.origin, DP = W().designPlacket;
    if (!o || !PLACKET_SLEEVE_OK[o.presetId]) return { ok: false, reason: t("err.cut-prep.candidates-1") };
    if (!DP || !DP.compute) return { ok: false, reason: t("err.cut-prep.derived-placket-1", { why: "designPlacket" }) };
    var pm = pl.parameters || {}, po = pl.outline, front = fin.front && fin.front.outline;
    var r = DP.compute(front, { overlapCm: pm.overlapCm, facingWidthCm: pm.facingWidthCm, lengthMode: pm.lengthMode });
    if (!r.ok) return { ok: false, reason: t("err.cut-prep.derived-placket-1", { why: r.reason }) };
    var o0 = Array.isArray(po) && po[0] && po[0].from, ob = Array.isArray(po) && po[1] && po[1].to;
    if (!o0 || !ob || Math.abs(r.cfX - o0.x) > PL_EPS || Math.abs(r.topY - o0.y) > PL_EPS || Math.abs(r.botY - ob.y) > PL_EPS) return { ok: false, reason: t("err.cut-prep.derived-placket-2") };
    return { ok: true, placket: { parameters: pm, outline: r.outline, construction: r.construction, source: "designResult.bodice.placket → designPlacket.compute(designResult.sleeve.derivedBodice.front)" } };
  }

  function candidates(R) {
    var out = [], missing = [], info = [], holeWhy = [], DR = W().designResult;   // holeWhy = 단춧구멍을 내보내지 못한 사유(막는 문제가 아니라 알림 — 구멍만 빠진다)
    function add(group, id, label, source, outline, extra) { out.push(Object.assign({ group: group, id: id, label: label, source: source, outline: outline }, extra || {})); }
    // 몸판 — 최종 몸판(designResult.finalBodiceOf 권위)
    var b = R.bodice, fin = DR && DR.finalBodiceOf ? DR.finalBodiceOf(R) : null;
    if (fin && fin.source === "sleeve-derived") {
      [["front", "앞판"], ["back", "뒤판"]].forEach(function (e) {
        var a = adaptDerived(fin[e[0]], b && b[e[0]]);
        add("bodice", e[0], e[1], "designResult.sleeve.derivedBodice." + e[0], a.outline,
          { note: a.notes.length ? t("note.cut-prep.piece-note-2", { notes: a.notes.join(" · ") }) : t("note.cut-prep.piece-note-1"), construction: a.construction, labelSuffix: "" });
      });
      info.push(globalThis.t("cut.model.info-derived"));
      // 소매 Ⓡ~Ⓩ 엔진은 여밈 붙은 몸판을 받지 않는다(bodice-not-a) — 단, 승인된 조합 Ⓣ + 몸판 Ⓐ 전체 길이 여밈은 Ⓣ 엔진이 받는다:
      //   완료본 placket 기록(매개변수)으로 **현재 파생 앞판** 위에 같은 규칙(designPlacket.compute)으로 여밈을 다시 산출해 합성 대상으로 넘긴다
      //   (합성·폐곡선·교차 검사 = buildPieces 의 composePlacket·paperCheck 그대로). 다른 소매 라인은 종전대로 이유만.
      var dpl = b && b.placket ? derivedPlacket(R, fin, b.placket) : null;
      if (dpl && dpl.ok) out.forEach(function (c) { if (c.id === "front") { c.placket = dpl.placket; if (R.buttonholes) c.buttons = R.buttonholes; } });
      else {
        if (dpl) missing.push({ id: "placket", label: "앞 여밈·컷온 안단", reason: dpl.reason });
        if (R.buttonholes) holeWhy.push(t("note.cut-prep.why-hole-derived"));
      }
    } else if (b) {
      var yoke = !!(b.frontYoke && b.frontBody && b.backYoke && b.backBody), sYoke = !!(b.shoulderYoke && b.frontBody && b.backBody),
        princess = !!(b.frontCenter && b.frontSide && b.backCenter && b.backSide), peplum = !!(b.frontPeplum || b.backPeplum);
      var modes = [yoke, sYoke, princess, peplum].filter(Boolean).length;
      var bp = function (key, label, suffix) { add("bodice", key, label, "designResult.bodice." + key, b[key] && b[key].outline, suffix == null ? { construction: b[key] && b[key].construction } : { construction: b[key] && b[key].construction, labelSuffix: suffix }); };   // suffix = 조각 이름(앞판) 뒤에 붙는 말 — 좌우 쌍 이름(오른앞판…)을 글자 분석 없이 만든다
      if (modes > 1) missing.push({ id: "bodice-mixed", label: "몸판", reason: t("err.cut-prep.candidates-2") });
      else if (yoke) { bp("frontYoke", "앞 요크"); bp("frontBody", "앞판(요크 아래)"); bp("backYoke", "뒤 요크"); bp("backBody", "뒤판(요크 아래)"); info.push(globalThis.t("cut.model.info-yoke")); }
      else if (sYoke) { bp("shoulderYoke", "어깨 요크"); bp("frontBody", "앞판(요크 아래)"); bp("backBody", "뒤판(요크 아래)"); info.push(globalThis.t("cut.model.info-shoulder-yoke")); }
      else if (princess) { bp("frontCenter", "앞 중심판"); bp("frontSide", "앞 옆판"); bp("backCenter", "뒤 중심판"); bp("backSide", "뒤 옆판"); info.push(globalThis.t("cut.model.info-princess")); }
      else if (peplum) { bp("front", "앞판(허리 위)", "(허리 위)"); bp("back", "뒤판(허리 위)"); if (b.frontPeplum) bp("frontPeplum", "앞 페플럼"); if (b.backPeplum) bp("backPeplum", "뒤 페플럼"); }
      else { bp("front", "앞판", ""); bp("back", "뒤판"); }
      if (b.placket) {
        if (!modes) out.forEach(function (c) { if (c.id === "front") { c.placket = b.placket; if (R.buttonholes) c.buttons = R.buttonholes; } });   // 나뉘지 않은 앞판 한 장 = 합성 대상(buildPieces) · 단춧구멍은 동결된 designResult.buttonholes 에서만, 합친 앞단 위에만
        else {
          if (R.buttonholes) holeWhy.push(t("note.cut-prep.why-hole-split"));
          missing.push({ id: "placket", label: "앞 여밈·컷온 안단", reason: peplum ? t("err.cut-prep.candidates-3", { overlapCm: b.placket.parameters.overlapCm, facingWidthCm: b.placket.parameters.facingWidthCm }) : t("err.cut-prep.candidates-4", { overlapCm: b.placket.parameters.overlapCm, facingWidthCm: b.placket.parameters.facingWidthCm }) });
          if (peplum) out.forEach(function (c) { if (c.id === "front") c.marks = [{ kind: "placket", outline: b.placket.outline }]; });
        }
      }
    } else missing.push({ id: "bodice", label: "몸판", reason: t("err.cut-prep.candidates-5") });

    // 소매
    var s = R.sleeve, g = s && s.geometry, sym = sleeveSym(s);
    if (!g) missing.push({ id: "sleeve", label: "소매", reason: t("err.cut-prep.candidates-6") });
    else if (Array.isArray(g.pieces) && g.pieces.length > 1) {
      g.pieces.forEach(function (name) {
        var segs = (g.outline || []).filter(function (x) { return x && x.piece === name; });
        add("sleeve", "sleeve-" + name, SLEEVE_PIECE_LABEL[name] || ("소매 " + name), "designResult.sleeve.geometry(piece=" + name + ")", segs);
      });
      var stray = (g.outline || []).filter(function (x) { return !x || g.pieces.indexOf(x.piece) < 0; }).length;
      if (stray) missing.push({ id: "sleeve-stray", label: "소매", reason: t("err.cut-prep.candidates-7", { stray: stray }) });
    } else if (Array.isArray(g.outline) && g.outline.length) {
      var nm = (Array.isArray(g.pieces) && g.pieces.length === 1) ? g.pieces[0] : "sleeve";
      var sRef = sleeveRefMarks(g.construction, g.outline), sPid = s.origin && s.origin.presetId;
      // 기준선이 없는 이유를 숨기지 않는다(추측해 선을 만들지 않음 · 저장본 형상 불변) — 2026-11-24
      if (!sPid && !sRef.length) info.push(globalThis.t("cut.model.info-no-sleeve-ref"));
      else if (sPid === "bunka-sleeve-A" && !sRef.some(function (m) { return m.kind === "sleeve-elbow"; }))
        info.push(globalThis.t("cut.model.info-no-el"));
      add("sleeve", "sleeve-" + nm, SLEEVE_PIECE_LABEL[nm] || "소매", "designResult.sleeve.geometry", g.outline, { note: nm === "sleeve" && Array.isArray(g.pieces) ? t("note.cut-prep.note-2") : null, construction: g.construction,
        edgeNames: (s.origin && s.origin.presetId === "bunka-sleeve-A" && g.outline.length === 4) ? SLEEVE_A_EDGES : null,
        marks: sRef });   // 소매 Ⓐ 외곽 순서 계약 [소매산, 뒤 옆선, 앞 옆선, 소맷부리]
    } else if (g.sleevePiece === false) info.push(globalThis.t("cut.model.info-no-sleeve-piece", { sym: sym ? "(" + sym + ")" : "" }));
    else missing.push({ id: "sleeve", label: "소매", reason: t("err.cut-prep.candidates-8") });
    if (s && s.cuff && s.cuff.piece) {
      add("sleeve", "cuff", "커프스", "designResult.sleeve.cuff.piece", s.cuff.piece.outline,
        { marks: (s.cuff.piece.construction || []).filter(function (c) { return c && c.kind === "line" && c.role === "fold-line" && c.from && c.to; }).slice(0, 1).map(function (c) { return { kind: "cuff-fold", outline: [{ kind: "line", from: { x: c.from.x, y: c.from.y }, to: { x: c.to.x, y: c.to.y } }], label: "커프스 접는선" }; }) });
      if (s.cuff.vent) {
        var vp = ventPieces(s.cuff.vent), sl = out.filter(function (p) { return p.group === "sleeve" && p.id !== "cuff"; });
        if (vp.ok && sl.length === 1) {
          add("sleeve", "vent-placket", "소매 트임 덧단(앞쪽)", "designResult.sleeve.cuff.vent.placket → 접는선 반사", vp.placket.outline,
            { vent: vp.placket.info, marks: [{ kind: "fold", outline: [vp.placket.fold], label: "접는선" }] });
          add("sleeve", "vent-bias", "소매 트임 바이어스(뒤쪽)", "designResult.sleeve.cuff.vent(가위집 길이)", vp.bias.outline,
            { vent: vp.bias.info, marks: [{ kind: "fold", outline: [vp.bias.fold], label: "접는선" }] });
          (sl[0].marks = sl[0].marks || []).push({ kind: "vent-placket", outline: vp.finished }, { kind: "vent-slit", outline: [vp.slit], label: "가위집 " + c2s(vp.slitCm) });
        } else missing.push({ id: "sleeve-vent", label: "소매 트임 덧단", reason: vp.ok ? t("err.cut-prep.candidates-9") : t("err.cut-prep.candidates-10", { reason: vp.reason }) });
      }
    }

    // 카라
    var c = R.collar, map = c && COLLAR_PIECES[c.type];
    if (!c) { if (R.collarChoice !== "none") missing.push({ id: "collar", label: "카라", reason: t("err.cut-prep.candidates-11") }); }   // 명시 «카라 없음» = 누락 아님
    else if (!map) missing.push({ id: "collar", label: "카라", reason: t("err.cut-prep.candidates-12", { type: c.type }) });
    else map.forEach(function (m) {
      var part = c[m[0]];
      if (!part || !part.geometry) { if (!(c.type === "shirt-two-piece" && m[0] === "body")) missing.push({ id: "collar-" + m[0], label: m[1], reason: t("err.cut-prep.candidates-13") }); return; }
      add("collar", "collar-" + m[0], m[1], "designResult.collar." + m[0] + ".geometry", part.geometry.outline,
        { note: c.symmetry === "half-cb-fold" ? t("note.cut-prep.note-3") : null });
    });

    // 디테일 — 셔츠 앞 주머니(오각 패치 1장 · designResult.pocket 이 있을 때만). 독립 조각 + 해당 앞판 위 달림선(비재단 표시).
    //   입구 접어박기 분량 = 앱 초깃값(교재 수치 아님 · 설정에서 조정). 다른 변은 기존 시접 규칙.
    if (R.pocket) {
      var DPk = W().designPocket, pm = DPk && DPk.cutModel ? DPk.cutModel(R.pocket, R) : { ok: false, reason: t("err.cut-prep.candidates-14") };
      var frontC = out.filter(function (p) { return p.group === "bodice" && p.id === "front"; })[0];
      if (!pm.ok) missing.push({ id: "pocket", label: "앞 주머니", reason: t("err.cut-prep.candidates-10", { reason: pm.reason }) });
      else if (!frontC) missing.push({ id: "pocket", label: "앞 주머니", reason: t("err.cut-prep.candidates-15") });
      else {
        add("detail", "pocket", "앞 주머니(오각 패치)", "designResult.pocket → [패턴학교] P.100 ③ 오각 패치(폭·높이·밑각) + 앱 입구 접어박기", pm.outline,
          { note: pm.side === "left" ? t("note.cut-prep.piece-note-3", { cm: c2s(pm.mouthFoldCm) }) : t("note.cut-prep.piece-note-4", { cm: c2s(pm.mouthFoldCm) }),
            pocket: { side: pm.side, mouthFoldCm: pm.mouthFoldCm, widthCm: pm.info.widthCm, heightCm: pm.info.heightCm, tipDepthCm: pm.info.tipDepthCm },
            marks: [{ kind: "pocket-fold", outline: [pm.fold], label: "입구 접는선" }] });
        (frontC.marks = frontC.marks || []).push({ kind: "pocket-attach", outline: pm.attach, label: "주머니 달림선(재단 아님)", side: pm.side });
      }
    }

    // 절개선(structuralLines.cut) — 분리하지 않는다. 해당 조각 위에 점선으로만.
    var cuts = (R.structuralLines && R.structuralLines.cut) || [];
    if (cuts.length) {
      cuts.forEach(function (ct) {
        var host = out.filter(function (p) { return p.id === ct.piece || (ct.piece === "sleeve" && p.group === "sleeve" && p.id !== "cuff"); })[0];
        if (host) (host.marks = host.marks || []).push({ kind: "cut", outline: ct.segments });
      });
      missing.push({ id: "cuts", label: globalThis.t("cut.model.miss-cuts", { n: cuts.length }), reason: t("err.cut-prep.candidates-16") });
    }
    return { pieces: out, missing: missing, info: info, holeWhy: holeWhy };
  }

  // 소매 기준선(자르지 않는 내부선): 실제 제도 construction 의 role center-line(소매 중심선) · elbow-line(EL)만 읽는다.
  //   없으면 만들지 않는다(짧은 소매 등 EL 없는 조각 — 추측 금지). 선분(line)만 · 조각 외곽 y 범위 안일 때만(제도 밖으로 튀는 선 제외).
  function sleeveRefMarks(cons, outline) {
    var out = [], ys = [], T = 1e-6;
    (outline || []).forEach(function (sg) { normSeg(sg).forEach(function (q) { segPts(q).forEach(function (pp) { ys.push(pp.y); }); }); });
    if (!ys.length || !Array.isArray(cons)) return out;
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), seen = {};
    cons.forEach(function (c) {
      if (!c || c.kind !== "line" || !c.from || !c.to || (c.role !== "center-line" && c.role !== "elbow-line") || seen[c.role]) return;
      var a = c.from, b = c.to; if (![a.x, a.y, b.x, b.y].every(isFinite)) return;
      if (Math.min(a.y, b.y) < y0 - T || Math.max(a.y, b.y) > y1 + T) return;
      seen[c.role] = 1;
      out.push({ kind: c.role === "center-line" ? "sleeve-center" : "sleeve-elbow", outline: [{ kind: "line", from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y } }], label: c.role === "center-line" ? "소매 중심선" : "EL(팔꿈치선)" });
    });
    return out;
  }
  // ── 조각 확정(정규화·검사·중복 제거) — 순수 ──
  function buildPieces(R, withEdges, ssOn) {   // ssOn = 옆선 다트 새 정리 방식을 적용한 다트 키 표(readDart 결과의 darts) · 없으면 예전 그대로
    var cand = candidates(R), pieces = [], seenRef = [], seenHash = {}, sameShape = [], excluded = [], missing = cand.missing.slice(), holeWhy = cand.holeWhy.slice();
    cand.pieces.forEach(function (c) {
      if (c.outline && seenRef.indexOf(c.outline) >= 0) { excluded.push({ id: c.id, label: c.label, reason: t("err.cut-prep.build-pieces-1") }); return; }
      if (c.outline) seenRef.push(c.outline);
      var n = normOutline(c.outline);
      var rec = { id: c.id, label: c.label, group: c.group, source: c.source, note: c.note || null };
      if (typeof c.labelSuffix === "string") Object.defineProperty(rec, "labelSuffix", { value: c.labelSuffix, writable: true, enumerable: false });   // 열거 안 함 — 조각 데이터(JSON·지문)는 종전 바이트 그대로, 좌우 쌍 이름에만 쓴다
      if (c.vent) rec.vent = c.vent;
      if (c.pocket) rec.pocket = c.pocket;
      if (!n.ok) { rec.check = { ok: false, reason: n.reason }; rec.segs = []; pieces.push(rec); return; }
      var ring = ringOf(n.segs, c.construction);
      if (!ring.ok) { rec.check = { ok: false, reason: ring.reason }; rec.segs = []; pieces.push(rec); return; }
      n.segs = ring.segs; rec.dartLegs = ring.legs;
      var marks = (c.marks || []).map(function (m) { var mn = normOutline(m.outline); if (!mn.ok) return null; var mo = m.label ? { kind: m.kind, segs: mn.segs, label: m.label } : { kind: m.kind, segs: mn.segs }; if (m.side) mo.side = m.side; return mo; }).filter(Boolean);
      if (c.placket) {
        var pc = composePlacket(n.segs, c.placket), pchk = pc.ok ? paperCheck(pc.segs) : null, w0 = measure(n.segs).widthCm;
        if (pc.ok && pchk.ok) {
          n.segs = pc.segs; rec.placket = Object.assign({ widthBeforeCm: w0 }, pc.info, { wlY: centerWaistY(c.outline, pc.info.cfX) }); rec.label = c.label + "(여밈·안단 포함)"; if (typeof rec.labelSuffix === "string") rec.labelSuffix += "(여밈·안단 포함)";
          marks = marks.concat(placketMarks(pc.info));
          if (c.buttons) {   // 단춧구멍: 합친 앞판의 앞중심 가운데 수평선 · 착용자 오른쪽 앞판에만(displayOf 가 좌우 쌍에서 걸러 낸다)
            var bh = buttonholeMarks(c.buttons, pc.info);
            if (bh.ok) { marks = marks.concat(bh.marks); rec.buttonholes = { count: bh.marks.length, lengthCm: bh.lengthCm }; }
            else holeWhy.push(t("note.cut-prep.why-hole-not-output", { reason: bh.reason }));
          }
        } else {
          if (c.buttons) holeWhy.push(t("note.cut-prep.why-hole-placket"));
          var why = pc.ok ? pchk.reason : pc.reason, pn = normOutline(c.placket.outline);
          missing.push({ id: "placket", label: "앞 여밈·컷온 안단", reason: pn.ok ? t("err.cut-prep.build-pieces-2", { why: why }) : t("err.cut-prep.build-pieces-3", { why: why }) });
          if (pn.ok) marks.push({ kind: "placket", segs: pn.segs });
        }
      }
      // 같은 형상이라고 조각을 빼지 않는다(2026-11-15 야간 리뷰 #1): 용도가 다른 같은 모양 조각이 조용히 사라지면 안 된다.
      //   빼는 것은 «같은 외곽 객체를 가리키는 별칭»(위 seenRef)뿐. 형상 일치는 짧은 hash 가 아니라 정규화 원문 전체로 비교하고, 사실만 참고로 적는다.
      var cn = canon(n.segs), h = hashStr(cn);
      if (seenHash[cn]) sameShape.push(globalThis.t("cut.model.same-shape", { a: c.label, b: seenHash[cn] }));
      else seenHash[cn] = c.label;
      rec.segs = n.segs; rec.hash = h; rec.check = paperCheck(n.segs);
      Object.assign(rec, measure(n.segs));
      rec.marks = marks;
      if (withEdges) {
        rec.edges = edgesOf(rec, c, n.segs, ssOn);
        if (rec.pocket) rec.edges.forEach(function (e) { if (e.label === "mouth") e.defaultWidthCm = rec.pocket.mouthFoldCm; });   // 입구 접어박기 = 설정값이 이 변의 기본 시접 폭(직접 지정하면 그 값이 우선)
      }
      pieces.push(rec);
    });
    return { pieces: pieces, missing: missing, info: cand.info.concat(sameShape), excluded: excluded, holeWhy: holeWhy };   // holeWhy: 위 cand.holeWhy 복사본 + 합성 단계 사유
  }

  // ══ 시접(2026-11-14) ══ 변 이름·고정 ID · 설정 소유권(working.cutSpec) · 순수 기하(js/seamAllowance.js)
  //   · 완료본·조각 완성선은 읽기만 한다. 설정은 working.cutSpec 한 곳에만 쓰고, 조각/변 ID + 형상 서명으로 연결한다.
  //   · 변 이름은 완료본 선의 의미(edge·role·part·다트)에서 **형상 일치로** 되찾는다 — 추측해 붙이지 않는다. 못 찾은 선이 있으면 «조각 전체 한 값».
  //   · 골선 가능 = 뒤판 뒤중심(직선) · 카라 뒤중심(cb-fold). 내부 접는선·가위집·부착선은 외곽 변이 아니라서 대상이 아니다.
  var SEAM_DEFAULT_CM = 1, SEAM_MAX_CM = 10;
  var SLEEVE_A_EDGES = ["cap", "back-seam", "front-seam", "hem"];
  var EDGE_NAME = { neckline: "목둘레", shoulder: "어깨", armhole: "진동", "side-seam": "옆선", hem: "밑단", waist: "허리", center: "중심",
    "placket-top": "여밈 윗변", "facing-edge": "안단 끝", cap: "소매산", "back-seam": "뒤 소매 옆선", "front-seam": "앞 소매 옆선",
    "attach-edge": "소매에 다는 변", "end-overlap": "겹침 쪽 끝", "outer-edge": "바깥 변", "end-plain": "반대쪽 끝",
    "neck-seam": "목둘레에 다는 선", "princess-seam": "프린세스 이음선", extension: "여밈분 아래", cf: "앞 끝", "top-extension": "여밈분 위", top: "윗변(칼라 다는 선)", "cb-fold": "뒤중심",
    attach: "밴드에 다는 선", "point-front": "칼라 끝", outer: "칼라 바깥선", all: "조각 전체",
    mouth: "입구(접어박기)", "pocket-side-r": "주머니 오른 옆", "pocket-side-l": "주머니 왼 옆", "pocket-bottom-r": "주머니 오른 아래 사선", "pocket-bottom-l": "주머니 왼 아래 사선" };
  var DART_VERTICAL = { shoulder: 1, waist: 1, neckline: 1, hem: 1 };   // 중심 쪽 다리가 분명한 다트(세로 다트) → 중심 쪽 조각이 위 겹
  var DART_DOWN = { armhole: 1 };   // 진동 가슴 다트(김님 확정 2026-11-15): 봉제 후 아래쪽·허리 방향으로 눕힌다 → 아래쪽 조각이 위 겹. 옆선 다트 등은 답이 없어 정하지 않는다.
  var LABEL_TOL = 2e-3;   // 폐곡선 구성(designLineTool.buildPieceRing)이 끝점을 1e-3 안에서 맞붙이므로 그만큼 허용
  function sameSeg(a, b) {
    if (a.kind !== b.kind) return false;
    var pa = segPts(a), pb = segPts(b), fw = true, bw = true;
    for (var i = 0; i < pa.length; i++) { if (Math.hypot(pa[i].x - pb[i].x, pa[i].y - pb[i].y) > LABEL_TOL) fw = false; var q = pb[pb.length - 1 - i]; if (Math.hypot(pa[i].x - q.x, pa[i].y - q.y) > LABEL_TOL) bw = false; }
    return fw || bw;
  }
  function edgesOf(rec, c, segs, ssOn) {
    var n = segs.length, src = [], centerX = null, i, pend = [];
    (c.outline || []).forEach(function (s, k) {
      var lab = (c.edgeNames && c.edgeNames[k]) || (s && (s.edge || s.role || s.part)) || null, ns = normSeg(s) || [];
      if (s && s.edge === "center" && s.kind === "line" && Math.abs(s.from.x - s.to.x) < 1e-9) centerX = s.from.x;
      // 소매 파생 앞판(Ⓣ 등)은 옆선 가슴 다트를 제도선이 아니라 외곽 선 자체(edge "dart-leg" + dart)에 단다 → 다트로 읽는다(master 확정 2026-12-16 · 앞판 옆선 다트만)
      //   단 새 Ⓣ 적용(또는 사용자 «적용»)으로 working.cutDart 에 항목이 있을 때만 — 예전에 저장한 파일은 재단선을 조용히 바꾸지 않는다(예전 그대로 · 적용 대기 표시)
      var sd = rec.id === "front" && lab === "dart-leg" && s && s.dart && typeof s.dart.id === "string" && s.dart.boundary === "side-seam" ? { id: s.dart.id, boundary: "side-seam" } : null;
      if (sd && !(ssOn && ssOn[rec.id + "|" + sd.id])) { if (pend.indexOf(sd.id) < 0) pend.push(sd.id); sd = null; }
      ns.forEach(function (g) { src.push({ g: g, v: sd ? { dart: sd } : { lab: lab, root: s && s.boundary && typeof s.boundary.root === "string" ? s.boundary.root : null } }); });
    });
    if (pend.length) Object.defineProperty(rec, "sideDartPending", { value: pend, writable: true, enumerable: false });   // 열거 안 함 — 조각 데이터(JSON·지문)는 예전 바이트 그대로
    (c.construction || []).forEach(function (s) { if (s && s.kind === "line" && s.dart && s.dart.id && s.from && s.to) { src.push({ g: { kind: "line", from: s.from, to: s.to }, v: { dart: s.dart } }); } });
    var it = segs.map(function (g) {   // 외곽 선의 이름이 먼저(같은 자리에 겹친 다트 보조선보다) · 이름이 하나로 정해질 때만
      var m = src.filter(function (x) { return sameSeg(g, x.g); }), o = m.filter(function (x) { return x.v.lab; }), dd = m.filter(function (x) { return x.v.dart; });
      if (o.length) return o.every(function (x) { return x.v.lab === o[0].v.lab; }) ? o[0].v : null;
      return dd.length === 1 ? dd[0].v : null;
    });
    if (rec.placket) {   // 합성으로 새로 생긴 선(여밈 윗변 · 안단 끝 · 밑단 연장) — 합성 결과의 자리로만 이름 붙인다
      var q = rec.placket, un = []; for (i = 0; i < n; i++) if (!it[i] && Math.min(segs[i].from.x, segs[i].to.x) >= q.cfX - 1e-6) un.push(i);
      var vi = -1; un.forEach(function (k) { var g = segs[k]; if (g.kind === "line" && Math.abs(g.from.x - g.to.x) < 1e-9 && Math.abs(g.from.x - q.cutX) < 1e-6) vi = k; });
      if (vi >= 0) un.forEach(function (k) {
        if (k === vi) { it[k] = { lab: "facing-edge" }; return; }
        var my = (segs[k].from.y + segs[k].to.y) / 2; it[k] = { lab: Math.abs(my - q.topY) < Math.abs(my - q.botY) ? "placket-top" : "hem" };
      });
    }
    var whole = function (why) {
      var darts = [];
      for (var k = 0; k < n; k++) { var a = it[k], b = it[(k + 1) % n]; if (a && b && a.dart && b.dart && a.dart.id === b.dart.id) darts.push(dartOf(k)); }
      var ix = []; for (var j = 0; j < n; j++) ix.push(j);
      return [mk("all", "all", ix, darts, false, why)];
    };
    function dartOf(k) {
      var d = it[k].dart, mA = segs[k].from, mB = segs[(k + 1) % n].to, top = null;
      if (DART_VERTICAL[d.boundary] && centerX != null && Math.abs(Math.abs(mA.x - centerX) - Math.abs(mB.x - centerX)) > 1e-6) top = Math.abs(mA.x - centerX) < Math.abs(mB.x - centerX);
      else if (DART_DOWN[d.boundary] && Math.abs(mA.y - mB.y) > 1e-6) top = mA.y > mB.y;   // 도안 y 는 아래(밑단)로 갈수록 크다
      return { legs: [k, (k + 1) % n], id: d.id, boundary: d.boundary || null, topFirst: top };
    }
    function mk(id, lab, ix, darts, positional, wholeWhy) {
      var es = ix.map(function (k) { return segs[k]; }), straight = es.every(function (g) { return g.kind === "line"; });
      if (straight) { var d0 = { x: es[0].to.x - es[0].from.x, y: es[0].to.y - es[0].from.y }; straight = es.every(function (g) { return Math.abs(d0.x * (g.to.y - g.from.y) - d0.y * (g.to.x - g.from.x)) < 1e-7; }); }
      var foldable = !darts.length && straight && (lab === "cb-fold" || (lab === "center" && rec.group === "bodice" && /^back/.test(rec.id)));
      var name = lab === "center" ? (/^back/.test(rec.id) ? "뒤중심" : "앞중심") : (EDGE_NAME[lab] || lab);
      var e = { roots: ix.map(function (k) { return it[k] && it[k].root || null; }), id: id, label: lab, name: name, segs: ix, darts: darts, positional: !!positional, foldCapable: foldable, defaultKind: foldable ? "fold" : "seam", sig: hashStr(canon(es)) };
      if (wholeWhy) { e.whole = true; e.wholeReason = wholeWhy; }
      if (lab === "center" && rec.group === "bodice" && /^back/.test(rec.id) && !foldable) e.noFoldWhy = darts.length ? t("note.cut-prep.why-nofold-dart") : !straight ? t("note.cut-prep.why-nofold-curve") : t("note.cut-prep.why-nofold-other");
      return e;
    }
    for (i = 0; i < n; i++) if (!it[i]) return whole(globalThis.t("cut.model.whole-unknown"));
    var tag = new Array(n), dartAt = {};
    for (i = 0; i < n; i++) if (!it[i].dart) tag[i] = it[i].lab;
    for (i = 0; i < n; i++) {
      if (!it[i].dart || tag[i]) continue;
      var j = (i + 1) % n, p = (i + n - 1) % n, nx = (i + 2) % n;
      if (it[p].dart) continue;   // 두 번째 다리(앞 다리에서 처리)
      if (!(it[j].dart && it[j].dart.id === it[i].dart.id && !it[p].dart && !it[nx].dart && it[p].lab && it[p].lab === it[nx].lab)) return whole(globalThis.t("cut.model.whole-dart"));
      tag[i] = tag[j] = it[p].lab; dartAt[i] = dartOf(i);
    }
    for (i = 0; i < n; i++) if (!tag[i]) return whole(globalThis.t("cut.model.whole-unnamed"));
    var st = -1; for (i = 0; i < n; i++) if (tag[i] !== tag[(i + n - 1) % n]) { st = i; break; }
    var runs = [];
    if (st < 0) { var ixa = [], da = []; for (i = 0; i < n; i++) { ixa.push(i); if (dartAt[i]) da.push(dartAt[i]); } runs.push({ lab: tag[0], ix: ixa, darts: da }); }
    else for (var k = 0; k < n; k++) { var id = (st + k) % n, last = runs[runs.length - 1]; if (!last || last.lab !== tag[id]) { last = { lab: tag[id], ix: [], darts: [] }; runs.push(last); } last.ix.push(id); if (dartAt[id]) last.darts.push(dartAt[id]); }
    var count = {}; runs.forEach(function (r) { count[r.lab] = (count[r.lab] || 0) + 1; });
    var seen = {}, used = {};
    return runs.map(function (r) {
      if (count[r.lab] === 1) return mk(r.lab, r.lab, r.ix, r.darts, false);
      var root = it[r.ix[0]].root, tail = root ? root.split("/").pop() : null, id1 = tail ? r.lab + "@" + tail : null;
      if (id1 && !used[id1]) { used[id1] = 1; return mk(id1, r.lab, r.ix, r.darts, false); }
      seen[r.lab] = (seen[r.lab] || 0) + 1;
      return mk(r.lab + "#" + seen[r.lab], r.lab, r.ix, r.darts, true);   // 순서로만 구분되는 변 — 형상 서명이 같을 때만 설정을 잇는다
    });
  }

  // 저장된 설정 읽기 — 엄격 검증(모르는 키·유한하지 않은 폭·모르는 종류 = 통째로 «읽을 수 없음», 고쳐 쓰지 않는다)
  function readSpec(proj) {
    var s = proj && proj.working ? proj.working.cutSpec : null, none = { state: "none", defaultCm: SEAM_DEFAULT_CM, edges: {} };
    if (s == null) return none;
    var bad = function (r) { return { state: "invalid", reason: r, defaultCm: SEAM_DEFAULT_CM, edges: {} }; };
    if (typeof s !== "object" || Array.isArray(s)) return bad(t("err.cut-prep.read-spec-1"));
    if (Object.keys(s).sort().join(",") !== "defaultCm,edges,schema") return bad(t("err.cut-prep.read-spec-2"));
    if (s.schema !== 1) return bad(t("err.cut-prep.read-spec-3", { schema: s.schema }));
    if (s.defaultCm !== SEAM_DEFAULT_CM) return bad(t("err.cut-prep.read-spec-4", { defaultCm: s.defaultCm }));
    if (!s.edges || typeof s.edges !== "object" || Array.isArray(s.edges)) return bad(t("err.cut-prep.read-spec-5"));
    var ks = Object.keys(s.edges);
    for (var i = 0; i < ks.length; i++) {
      var e = s.edges[ks[i]];
      if (!/^[^|]+\|[^|]+$/.test(ks[i]) || !e || typeof e !== "object" || Array.isArray(e)) return bad(t("err.cut-prep.read-spec-6", { key: ks[i] }));
      if (!Object.keys(e).every(function (k) { return k === "kind" || k === "widthCm" || k === "sig" || k === "label"; })) return bad(t("err.cut-prep.read-spec-7", { key: ks[i] }));
      if (typeof e.sig !== "string" || typeof e.label !== "string") return bad(t("err.cut-prep.read-spec-8", { key: ks[i] }));
      if (e.kind !== undefined && e.kind !== "fold" && e.kind !== "seam") return bad(t("err.cut-prep.read-spec-9", { key: ks[i] }));
      if (e.widthCm !== undefined && !(typeof e.widthCm === "number" && isFinite(e.widthCm) && e.widthCm >= 0 && e.widthCm <= SEAM_MAX_CM)) return bad(t("err.cut-prep.read-spec-10", { max: SEAM_MAX_CM, key: ks[i] }));
      if (e.kind === undefined && e.widthCm === undefined) return bad(t("err.cut-prep.read-spec-11", { key: ks[i] }));
    }
    return { state: "ok", defaultCm: SEAM_DEFAULT_CM, edges: s.edges };
  }
  function edgeKey(pieceId, edgeId) { return pieceId + "|" + edgeId; }
  // 한 변의 현재 값. explicit = 사용자가 직접 지정한 값(저장됨) / 아니면 형태별 자동값(골선 0 · 그 밖 1cm)
  function resolveEdge(piece, edge, sp) {
    var dw = typeof edge.defaultWidthCm === "number" ? edge.defaultWidthCm : sp.defaultCm;   // 변 자체 기본 폭(주머니 입구 접어박기 등) · 없으면 공통 기본 1cm
    var ent = sp.edges[edgeKey(piece.id, edge.id)], auto = { kind: edge.defaultKind, widthCm: edge.defaultKind === "fold" ? 0 : dw, explicit: false };
    if (!ent) return auto;
    if (edge.positional && ent.sig !== edge.sig) return Object.assign(auto, { orphan: globalThis.t("cut.model.orphan-shape") });
    if (ent.kind === "fold" && !edge.foldCapable) return Object.assign(auto, { orphan: globalThis.t("cut.model.orphan-fold") });
    var kind = edge.foldCapable ? (ent.kind || edge.defaultKind) : "seam";
    return { kind: kind, widthCm: kind === "fold" ? 0 : (typeof ent.widthCm === "number" ? ent.widthCm : dw), explicit: true, keptWidthCm: typeof ent.widthCm === "number" ? ent.widthCm : null };
  }
  // ══ 다트 입구 정리 — working.cutDart 판 1 (2026-11-16 master 확정 · 지원 대상 한정) ══
  //   지원: 앞판(front) 진동 다트 · 뒤판(back) 어깨 다트 **뿐**. 그 밖(허리·옆선·곡선 어깨·요크/프린세스 조각의 다트)은 예전 방식 그대로(오적용 금지).
  //   방식: up-extend = 위(어깨)로 접고 아래 겹 진동선을 입구 너머로 곧게 이어 정리 · down-legacy = 아래(허리)로 눕혀 그대로 본뜸(2026-11-15 방식)
  //         center-chord = 중심 쪽 윗겹으로 접고 목옆점~어깨끝을 직선으로 정리 · center-legacy = 중심 쪽 윗겹 · 그대로 본뜸.
  //   **working.cutDart 가 없는 프로젝트(이전에 만든·저장한 것) = 전부 예전 방식**(결과를 조용히 바꾸지 않는다). 새 프로젝트는 만들 때 { schema:1, darts:{} } 가 들어가 기본 = up-extend · center-chord.
  //   항목 = 고친 다트만 { "조각id|다트id": { mode } }. 예전 프로젝트에서 한 다트를 고치면 나머지 지원 다트는 예전 방식으로 **명시해 고정**한다.
  var DART_MODES = { ah: ["up-extend", "down-legacy"], sh: ["center-chord", "center-legacy"], ss: ["down-chord", "down-legacy"] };
  var DART_MODE_LABEL = { "down-chord": "아래(밑단)로 접기 · 겨드랑이점~허리선 직선으로 정리", "up-extend": "위(어깨)로 접어 입구 정리 — 아래 겹 진동선을 곧게 연장", "down-legacy": "아래(허리)로 눕혀 그대로 본뜸(예전 방식)", "center-chord": "중심 쪽 윗겹 · 목옆점~어깨끝 직선으로 정리", "center-legacy": "중심 쪽 윗겹 · 그대로 본뜸(예전 방식)" };
  var DART_KEY = /^[a-z][a-z0-9-]{0,39}\|[A-Za-z0-9][A-Za-z0-9_.:#-]{0,79}$/;
  function dartKind(p, d) { return !p || !d ? null : p.id === "front" && d.boundary === "armhole" ? "ah" : p.id === "back" && d.boundary === "shoulder" ? "sh" : p.id === "front" && d.boundary === "side-seam" ? "ss" : null; }
  function readDart(proj) {
    var s = proj && proj.working ? proj.working.cutDart : null;
    if (s == null) return { state: "none", darts: {} };
    var bad = function (r) { return { state: "invalid", reason: r, darts: {} }; };
    if (typeof s !== "object" || Array.isArray(s) || Object.keys(s).sort().join(",") !== "darts,schema") return bad(t("err.cut-prep.read-dart-1"));
    if (s.schema !== 1) return bad(t("err.cut-prep.read-dart-2", { schema: s.schema }));
    if (!s.darts || typeof s.darts !== "object" || Array.isArray(s.darts)) return bad(t("err.cut-prep.read-dart-3"));
    var ks = Object.keys(s.darts);
    for (var i = 0; i < ks.length; i++) { var k = ks[i], v = s.darts[k]; if (!DART_KEY.test(k)) return bad(t("err.cut-prep.read-dart-4", { k: k }));
      if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).join(",") !== "mode" || !DART_MODE_LABEL[v.mode]) return bad(t("err.cut-prep.read-dart-5", { k: k })); }
    return { state: "ok", darts: s.darts };
  }
  // 다트 한 개의 계획: 접는 방향(topFirst) + 정리 방식(method · 없으면 예전 그대로 본뜸). ds = readDart 결과.
  function dartPlan(p, d, ds) {
    var kind = dartKind(p, d), key = p.id + "|" + d.id, base = { key: key, id: d.id, kind: kind, boundary: d.boundary || null, topFirst: d.topFirst, method: null, mode: null, explicit: false, supported: !!kind, legacyProject: ds.state !== "ok", why: null };
    if (!kind) return base;
    if (kind === "ss") { var sA = p.segs[d.legs[0]], sB = p.segs[d.legs[1]]; base.topFirst = sA && sB ? sA.from.y > sB.to.y : null; }   // 아래(밑단)로 접기 = 아래쪽 입구 쪽 조각이 위 겹(도안 y 는 아래로 갈수록 큼)
    if (ds.state !== "ok") { base.mode = DART_MODES[kind][1]; return base; }
    var ent = ds.darts[key], mode = ent ? ent.mode : DART_MODES[kind][0];
    if (DART_MODES[kind].indexOf(mode) < 0) { base.mode = DART_MODES[kind][1]; base.why = t("err.cut-prep.dart-plan-1", { mode: mode }); return base; }
    base.mode = mode; base.explicit = !!ent;
    if (mode === "up-extend") { if (d.topFirst !== true && d.topFirst !== false) { base.why = t("err.cut-prep.dart-plan-2"); return base; } base.topFirst = !d.topFirst; base.method = "extend-lower"; }
    else if (mode === "down-chord") {
      var n2 = p.segs.length, a2 = p.segs[(d.legs[0] + n2 - 1) % n2], b2 = p.segs[(d.legs[1] + 1) % n2];
      if (!a2 || !b2 || a2.kind !== "line" || b2.kind !== "line" || base.topFirst == null) { base.mode = "down-legacy"; base.why = t("err.cut-prep.dart-plan-ss"); return base; }
      base.method = "chord";
    }
    else if (mode === "center-chord") {
      var n = p.segs.length, a = p.segs[(d.legs[0] + n - 1) % n], b = p.segs[(d.legs[1] + 1) % n];
      if (!a || !b || a.kind !== "line" || b.kind !== "line") { base.mode = "center-legacy"; base.why = t("err.cut-prep.dart-plan-3"); return base; }
      base.method = "chord";
    }
    return base;
  }
  function dartsOf(d, proj) {   // 지금 조각들의 다트 계획 목록(화면·검사용)
    var ds = readDart(proj || project()), out = { state: ds.state, reason: ds.reason || null, list: [] };
    if (!d || d.state !== "ready") return out;
    d.pieces.forEach(function (p) { if (!p.check.ok || !p.edges) return; p.edges.forEach(function (e) { e.darts.forEach(function (x) { out.list.push(Object.assign({ pieceId: p.id, pieceLabel: p.label, edgeId: e.id }, dartPlan(p, x, ds))); }); }); });
    return out;
  }
  function setDartMode(pid, dartId, mode, proj) {
    proj = proj || project(); var ds = readDart(proj); if (ds.state === "invalid") return { ok: false, reason: t("err.cut-prep.set-dart-mode-1", { reason: ds.reason }) };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var all = dartsOf(d, proj).list, me = all.filter(function (x) { return x.pieceId === pid && x.id === dartId; })[0];
    if (!me) return { ok: false, reason: t("err.cut-prep.set-dart-mode-2") };
    if (!me.kind) return { ok: false, reason: t("err.cut-prep.set-dart-mode-3") };
    if (DART_MODES[me.kind].indexOf(mode) < 0) return { ok: false, reason: t("err.cut-prep.set-dart-mode-4") };
    if (!DART_KEY.test(me.key)) return { ok: false, reason: t("err.cut-prep.set-dart-mode-5") };
    var pinned = 0;
    if (ds.state === "none") {   // 예전 프로젝트: 다른 지원 다트가 새 기본으로 조용히 바뀌지 않게 예전 방식으로 고정
      proj.working.cutDart = { schema: 1, darts: {} };
      all.forEach(function (x) { if (x.kind && x.key !== me.key && DART_KEY.test(x.key)) { proj.working.cutDart.darts[x.key] = { mode: DART_MODES[x.kind][1] }; pinned++; } });
    }
    proj.working.cutDart.darts[me.key] = { mode: mode };
    return { ok: true, pinned: pinned, wasLegacyProject: ds.state === "none" };
  }

  // 옆선 다트(소매 파생 앞판) — 새 정리 방식은 기록이 있을 때만(master 확정 2026-12-16 · 예전에 저장한 Ⓣ 파일의 재단선을 조용히 바꾸지 않는다)
  //   adoptSideDart: Ⓣ 를 새로 적용할 때(ui.js applySleeveT) — cutDart 판이 있고 이 다트 항목이 없을 때만 기본(down-chord) 기록. 사용자가 고른 방식은 덮지 않는다.
  //   applySideDart: 예전 파일에서 사용자가 «옆선 다트 정리 적용»을 눌렀을 때. cutDart 가 없는 더 예전 파일은 다른 지원 다트를 예전 방식으로 고정(setDartMode 와 같은 규칙).
  var SIDE_DART_ID = "front-side-dart";
  function adoptSideDart(proj) {
    proj = proj || project(); var ds = readDart(proj), key = "front|" + SIDE_DART_ID;
    if (ds.state !== "ok" || ds.darts[key]) return false;
    proj.working.cutDart.darts[key] = { mode: DART_MODES.ss[0] }; return true;
  }
  function applySideDart(pid, dartId, proj) {
    proj = proj || project(); var ds = readDart(proj); if (ds.state === "invalid") return { ok: false, reason: t("err.cut-prep.set-dart-mode-1", { reason: ds.reason }) };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var pc = d.pieces.filter(function (p) { return p.id === pid; })[0], key = pid + "|" + dartId;
    if (!pc || !pc.sideDartPending || pc.sideDartPending.indexOf(dartId) < 0 || !DART_KEY.test(key)) return { ok: false, reason: t("err.cut-prep.side-dart-none") };
    var pinned = 0;
    if (ds.state === "none") {
      proj.working.cutDart = { schema: 1, darts: {} };
      dartsOf(d, proj).list.forEach(function (x) { if (x.kind && DART_KEY.test(x.key)) { proj.working.cutDart.darts[x.key] = { mode: DART_MODES[x.kind][1] }; pinned++; } });
    }
    proj.working.cutDart.darts[key] = { mode: DART_MODES.ss[0] };
    return { ok: true, pinned: pinned, wasLegacyProject: ds.state === "none" };
  }

  // 시접 모델(읽기 전용 파생). d = derive(proj, true) 결과.
  function seamOf(d, proj) {
    var SA = W().seamAllowance, sp = readSpec(proj || project()), out = { state: "ready", spec: { state: sp.state, reason: sp.reason || null }, pieces: {}, orphans: [], done: 0, total: 0 };
    if (!d || d.state !== "ready") { out.state = "blocked"; return out; }
    if (!SA) { out.state = "no-module"; return out; }
    out.pairing = pairingOf(d, proj || project());
    var dsp = readDart(proj || project()); out.dartSpec = { state: dsp.state, reason: dsp.reason || null };
    var hit = {}, nsp = readNotchSpec(proj || project()), un = nsp.state === "ok" ? userNotchesOf(d, nsp) : { list: [], orphans: [] };
    out.notchSpec = { state: nsp.state, reason: nsp.reason || null, split: nsp.split };
    out.notchOrphans = un.orphans; out.armhole = d.notches ? d.notches.armhole : null;
    var allNotches = (d.notches ? d.notches.list : []).concat(un.list);
    d.pieces.forEach(function (p) {
      if (!p.check.ok || !p.edges) return;
      out.total++;
      var es = p.edges.map(function (e) { var r = resolveEdge(p, e, sp); if (!r.orphan && sp.edges[edgeKey(p.id, e.id)]) hit[edgeKey(p.id, e.id)] = 1; return Object.assign({ id: e.id, name: e.name, foldCapable: e.foldCapable, whole: !!e.whole, wholeReason: e.wholeReason || null, dartCount: e.darts.length }, r); });
      var plans = [];
      var res = SA.build({ ring: p.segs, edges: p.edges.map(function (e, k) { return { id: e.id, segs: e.segs, widthCm: es[k].widthCm, darts: e.darts.map(function (x) { var pl = dartPlan(p, x, dsp); plans.push(Object.assign({ edgeId: e.id }, pl)); return pl.method ? { legs: x.legs, topFirst: pl.topFirst, method: pl.method } : { legs: x.legs, topFirst: pl.topFirst }; }) }; }) });
      if (res.ok) out.done++;
      out.pieces[p.id] = { notches: allNotches.filter(function (n) { return n.pieceId === p.id; }).map(function (n) { var ne = n.user ? es.filter(function (x) { return x.id === n.edgeId; })[0] : null;
        if (ne && seamNarrow(ne.widthCm)) { var at0 = pointAtArc(sewnChain(p, p.edges.filter(function (x) { return x.id === n.edgeId; })[0]), n.atCm); return Object.assign({}, n, { from: at0 ? at0.pt : null, sewnAt: at0 ? at0.pt : null, to: null, held: true, heldNarrow: true, heldWhy: narrowWhy(ne.widthCm, ne.kind), why: narrowWhy(ne.widthCm, ne.kind) }); }   // 시접 3mm 이하: 사용자 너치 보류(삭제·이동 없음)
        var h = truedHold(p, n, res.trued); return h ? Object.assign({}, n, { from: h.pt, sewnAt: h.pt, to: null, held: true, heldWhy: h.why, why: h.why, heldDevCm: h.devCm, heldDevDeg: h.devDeg }) : Object.assign({}, n, notchLine(p, n, { ok: res.ok, edges: es, edgePaths: res.edgePaths })); }), edges: es, ok: res.ok, points: res.points, edgePaths: res.edgePaths, refusals: res.refusals, darts: res.darts, stats: res.stats, trued: res.trued || null, dartPlans: plans };
    });
    Object.keys(sp.edges).forEach(function (k) {
      if (hit[k]) return;
      var ent = sp.edges[k], pid = k.split("|")[0], eid = k.split("|")[1], pc = d.pieces.filter(function (p) { return p.id === pid; })[0], ed = pc && pc.edges && pc.edges.filter(function (e) { return e.id === eid; })[0];
      var why = !pc ? t("err.cut-prep.seam-of-1") : !ed ? t("err.cut-prep.seam-of-2") : (ed.positional && ent.sig !== ed.sig) ? t("err.cut-prep.seam-of-3") : t("err.cut-prep.seam-of-4");
      out.orphans.push({ key: k, label: ent.label, kind: ent.kind || null, widthCm: typeof ent.widthCm === "number" ? ent.widthCm : null, why: why });
    });
    return out;
  }
  // 사용자 지정 쓰기 — working.cutSpec 에만 쓴다(완료본·디자인 hash 와 무관). 성공해야 쓴다.
  function setEdge(pieceId, edgeId, val, proj) {
    proj = proj || project();
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var sp = readSpec(proj); if (sp.state === "invalid") return { ok: false, reason: t("err.cut-prep.set-edge-1", { reason: sp.reason }) };
    var pc = d.pieces.filter(function (p) { return p.id === pieceId; })[0], ed = pc && pc.edges && pc.edges.filter(function (e) { return e.id === edgeId; })[0];
    if (!ed) return { ok: false, reason: t("err.cut-prep.set-edge-2") };
    var kind = val && val.kind ? val.kind : (ed.foldCapable ? null : "seam");
    if (kind !== "fold" && kind !== "seam") return { ok: false, reason: t("err.cut-prep.set-edge-3") };
    if (kind === "fold" && !ed.foldCapable) return { ok: false, reason: t("err.cut-prep.set-edge-4") };
    var w = val ? val.widthCm : undefined;
    if (kind === "seam" && !(typeof w === "number" && isFinite(w) && w >= 0 && w <= SEAM_MAX_CM)) return { ok: false, reason: t("err.cut-prep.set-edge-5", { max: SEAM_MAX_CM }) };
    if (!proj.working.cutSpec) proj.working.cutSpec = { schema: 1, defaultCm: SEAM_DEFAULT_CM, edges: {} };
    var key = edgeKey(pieceId, edgeId), prev = proj.working.cutSpec.edges[key], ent = {};
    if (ed.foldCapable) ent.kind = kind;
    if (kind === "seam") ent.widthCm = r4(w); else if (prev && typeof prev.widthCm === "number") ent.widthCm = prev.widthCm;   // 골선으로 바꿔도 전에 적은 폭은 남긴다
    ent.sig = ed.sig; ent.label = pc.label + " · " + ed.name;
    proj.working.cutSpec.edges[key] = ent;
    return { ok: true, key: key };
  }
  function clearOrphans(proj) {
    proj = proj || project();
    var d = derive(proj, true), sp = readSpec(proj); if (d.state !== "ready" || sp.state !== "ok") return { ok: false, removed: 0 };
    var o = seamOf(d, proj).orphans; o.forEach(function (x) { delete proj.working.cutSpec.edges[x.key]; });
    return { ok: true, removed: o.length };
  }

  // ── 진입점 ── 매번 새로 파생. 반환은 동결(소비자가 바꿀 수 없다).
  // ══ 맞춤 표시(너치) 1차(2026-11-15) ══ 읽기 전용 파생 · 저장 없음 · 형상/시접/완료 hash 무변경
  //   근거가 확실한 것만 기본으로 만든다(등분·픽셀 추정 없음). 위치 권위 = 완성선 위 경로 위치(변 시작에서 잰 호 길이).
  //   표시 = 그 점에서 완성선에 직각으로 시접선(재단선)까지([패턴학교] P.164 «바깥쪽으로 내는 치수는 시접 폭이 기준»). 시접 폭을 바꿔도 위치는 그대로.
  //   · WL: 몸판 옆선·중심선이 허리선에서 나뉘는 점(완료본 경계 root «…» ↔ «…-extension») — [패턴학교] P.164 «각 파트로 분리할 때: WL»
  //   · 소매산점: 소매 형상의 앞/뒤 분할점(designSleeve.capPrimitives.splitPoint · 소매산 길이 측정과 같은 권위) — P.164 «소매산점»
  //   · 밴드 SNP: 밴드 달림선 위, 뒤중심에서 몸판 뒤 목둘레 길이(완료본 necklineLengths.back)만큼 — P.164 «칼라의 SNP와 뒤 중심»
  var NOTCH_JOIN = 1e-6;
  function segLenOf(g) { if (g.kind !== "cubic") return Math.hypot(g.to.x - g.from.x, g.to.y - g.from.y); var L = 0, p = g.from; for (var k = 1; k <= 200; k++) { var q = cubicAt(g, k / 200); L += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return L; }
  function edgeChain(p, e) { return e.segs.map(function (i) { return p.segs[i]; }); }
  function chainLen(ch) { return ch.reduce(function (t, g) { return t + segLenOf(g); }, 0); }
  // 변 위 호 길이 s 의 점·접선(시작 쪽에서). 곡선은 200 등분 점열로 잰다(측정 해상도 ≤ 0.01cm 수준).
  function pointAtArc(ch, s) {
    var acc = 0;
    for (var i = 0; i < ch.length; i++) {
      var g = ch[i], L = segLenOf(g);
      if (s <= acc + L + 1e-9 || i === ch.length - 1) {
        var r = Math.max(0, Math.min(1, L > 0 ? (s - acc) / L : 0));
        if (r >= 1 - 1e-12) return { pt: { x: g.to.x, y: g.to.y }, tan: g.kind === "cubic" ? { x: g.to.x - g.c2.x, y: g.to.y - g.c2.y } : { x: g.to.x - g.from.x, y: g.to.y - g.from.y } };
        if (r <= 1e-12) return { pt: { x: g.from.x, y: g.from.y }, tan: g.kind === "cubic" ? { x: g.c1.x - g.from.x, y: g.c1.y - g.from.y } : { x: g.to.x - g.from.x, y: g.to.y - g.from.y } };
        if (g.kind !== "cubic") return { pt: { x: g.from.x + (g.to.x - g.from.x) * r, y: g.from.y + (g.to.y - g.from.y) * r }, tan: { x: g.to.x - g.from.x, y: g.to.y - g.from.y } };
        var a2 = 0, prev = g.from, t = 0;
        for (var k = 1; k <= 200; k++) { var q = cubicAt(g, k / 200), d = Math.hypot(q.x - prev.x, q.y - prev.y); if (a2 + d >= r * L) { t = (k - 1 + (d > 0 ? (r * L - a2) / d : 0)) / 200; break; } a2 += d; prev = q; t = 1; }
        var p0 = cubicAt(g, Math.max(0, t - 1e-4)), p1 = cubicAt(g, Math.min(1, t + 1e-4));
        return { pt: cubicAt(g, t), tan: { x: p1.x - p0.x, y: p1.y - p0.y } };
      }
      acc += L;
    }
    return null;
  }
  // 점이 변 위 어디(호 길이)인지 — 선분 끝점과 정확히 맞는 경우만(맞춤점은 완료본 선의 꼭짓점이어야 한다)
  function arcAtVertex(ch, q) {
    var acc = 0;
    for (var i = 0; i < ch.length; i++) {
      if (Math.hypot(ch[i].from.x - q.x, ch[i].from.y - q.y) <= NOTCH_JOIN) return acc;
      acc += segLenOf(ch[i]);
      if (Math.hypot(ch[i].to.x - q.x, ch[i].to.y - q.y) <= NOTCH_JOIN) return acc;
    }
    return null;
  }
  // 점이 변 위 어디(호 길이)인지 — 직선 위의 점(꼭짓점이 아니어도 됨). 곡선 위는 다루지 않는다(null).
  function arcAtPoint(ch, q) {
    var acc = 0;
    for (var i = 0; i < ch.length; i++) {
      var g = ch[i], L = segLenOf(g);
      if (g.kind === "line" && L > 0) {
        var vx = g.to.x - g.from.x, vy = g.to.y - g.from.y, tt = ((q.x - g.from.x) * vx + (q.y - g.from.y) * vy) / (L * L);
        if (tt >= -1e-9 && tt <= 1 + 1e-9 && Math.hypot(g.from.x + vx * tt - q.x, g.from.y + vy * tt - q.y) <= 1e-6) return acc + Math.max(0, Math.min(1, tt)) * L;
      }
      acc += L;
    }
    return null;
  }
  // 책 이즈 배분(구간별 비율 · 합 100): 뒤 [아래, 가운데, 위] · 앞 [위, 가운데, 아래] — [패턴학교] P.165 «여유분 줄임의 배분 방법»
  var EASE_BOOK = Object.freeze({ back: Object.freeze([6, 18, 35]), front: Object.freeze([32, 9, 0]) });
  // 봉제 경로 = 변의 선 중 다트 다리를 뺀 것(다트를 닫으면 다리는 봉제선에 들어가지 않는다)
  function sewnChain(p, e) { var legs = {}; (e.darts || []).forEach(function (d) { legs[d.legs[0]] = legs[d.legs[1]] = 1; }); return e.segs.filter(function (i) { return !legs[i]; }).map(function (i) { return p.segs[i]; }); }
  function notchesOf(R, pieces, split) {
    var list = [], todo = [], P = function (id) { return pieces.filter(function (x) { return x.id === id && x.check.ok && x.edges; })[0]; };
    var E = function (p, id) { return p ? p.edges.filter(function (e) { return e.id === id; })[0] : null; };
    var add = function (p, e, s, o) { var ch = sewnChain(p, e), L = chainLen(ch); list.push(Object.assign({ pieceId: p.id, edgeId: e.id, atCm: s, edgeLenCm: L, sig: e.sig }, o)); };
    // 변을 위쪽 끝(도안 y 가 작은 쪽)에서 잰 호 길이로 바꾼다 — 옆선의 짝 비교용(겨드랑이 쪽에서 잼)
    var fromTop = function (p, e, s) { var ch = edgeChain(p, e), L = chainLen(ch), a = ch[0].from, z = ch[ch.length - 1].to; return a.y <= z.y ? s : L - s; };
    // ① WL — 변 안에서 경계 root 가 «X» → «X-extension» 으로 바뀌는 꼭짓점
    var wl = {};
    ["front", "back"].forEach(function (pid) {
      var p = P(pid); if (!p) return;
      p.edges.forEach(function (e) {
        if (!e.roots || (e.label !== "side-seam" && e.label !== "center")) return;
        var acc = 0;
        for (var k = 0; k + 1 < e.segs.length; k++) {
          acc += segLenOf(p.segs[e.segs[k]]);
          var a = e.roots[k], b = e.roots[k + 1]; if (!a || !b) continue;
          var ta = a.split("/").pop(), tb = b.split("/").pop();
          if ((tb === ta + "-extension") || (ta === tb + "-extension")) {
            var pid2 = e.label === "side-seam" ? "wl-side" : null;
            add(p, e, acc, { id: pid + "-" + e.id + "-wl", kind: "wl", name: "WL", pairId: pid2, side: pid === "front" ? "앞" : "뒤",
              basis: t("note.cut-prep.basis-4", { a: ta, b: tb }), fromTopCm: r4(fromTop(p, e, acc)) });
            if (pid2) wl[pid] = list[list.length - 1];
          }
        }
      });
    });
    if (P("front") && P("back")) { if (!(wl.front && wl.back)) todo.push({ what: globalThis.t("cut.model.todo-side-wl"), why: t("err.cut-prep.notches-of-1") }); }
    else todo.push({ what: globalThis.t("cut.model.todo-bodice-wl"), why: t("err.cut-prep.notches-of-2") });
    if (wl.front && wl.back) { var dd = wl.back.fromTopCm - wl.front.fromTopCm; wl.front.pair = wl.back.pair = { a: globalThis.t("cut.model.pair-wl-front", { cm: c2s(wl.front.fromTopCm) }), b: globalThis.t("cut.model.pair-wl-back", { cm: c2s(wl.back.fromTopCm) }), diffCm: r4(dd) }; }
    // ①-2 여밈·안단 합친 앞판의 앞단 너치(master 확정 2026-12-16): 앞중심은 외곽이 아니므로 앞중심 WL 대신
    //   안단 끝 외곽에 허리선 높이 WL(접어도 높이가 같아 허리선과 맞음) + 접는선(완성 앞단) 목 쪽·밑단 쪽 끝. 세 선 모두 수직이라 높이를 그대로 옮긴다.
    var pf = P("front"), fq = pf && pf.placket, fcWl = false;
    if (fq && fq.overlapCm > 0 && fq.facingWidthCm > 0) {
      var onEdge = function (lab, x, y) { var es = pf.edges.filter(function (e) { return e.label === lab; }); for (var i = 0; i < es.length; i++) { var s = arcAtPoint(edgeChain(pf, es[i]), { x: x, y: y }); if (s != null) return { e: es[i], s: s }; } return null; };
      if (typeof fq.wlY === "number") {
        var hw = onEdge("facing-edge", fq.cutX, fq.wlY);
        if (hw) { fcWl = true; add(pf, hw.e, hw.s, { id: "front-facing-wl", kind: "wl", name: "WL", pairId: null, side: "앞", basis: t("note.cut-prep.basis-facing-wl") }); }
        else todo.push({ what: globalThis.t("cut.model.todo-cf-wl"), why: t("note.cut-prep.facing-wl-off") });
      }
      [["top", fq.topY, "placket-top"], ["bottom", fq.botY, "hem"]].forEach(function (k) {
        var h = onEdge(k[2], fq.foldX, k[1]);
        if (h) add(pf, h.e, h.s, { id: "front-fold-" + k[0], kind: "fold", name: k[0] === "top" ? "접는선 위" : "접는선 아래", pairId: null, side: "앞", basis: t("note.cut-prep.basis-fold-" + k[0]) });
        else todo.push({ what: globalThis.t("cut.term.n-fold-" + k[0]), why: t("note.cut-prep.fold-notch-off") });
      });
    }
    var fc = E(P("front"), "center"); if (P("front") && !fc && !(fq && fq.overlapCm > 0 && fq.facingWidthCm > 0)) todo.push({ what: globalThis.t("cut.model.todo-cf-wl"), why: t("err.cut-prep.notches-of-3") });
    // ② 소매산점
    var sl = P("sleeve-sleeve"), cap = E(sl, "cap"), DS = W().designSleeve;
    if (sl && cap && DS && typeof DS.capPrimitives === "function") {
      var pr = null; try { pr = DS.capPrimitives(R.sleeve.geometry); } catch (x) { pr = null; }
      var s0 = pr ? arcAtVertex(edgeChain(sl, cap), pr.splitPoint) : null, AH = R.bodice && R.bodice.armholeLengths;
      if (s0 == null) todo.push({ what: globalThis.t("cut.model.todo-cap"), why: t("err.cut-prep.notches-of-4") });
      else add(sl, cap, s0, { id: "sleeve-cap-top", kind: "cap-top", name: "소매산점", pairId: "cap-sp", side: "소매",
        basis: t("note.cut-prep.basis-1"),
        pair: AH && pr ? { a: globalThis.t("cut.model.pair-cap-a"), b: globalThis.t("cut.model.pair-cap-b", { cb: c2s(r4(pr.lengths.back)), cf: c2s(r4(pr.lengths.front)), ab: c2s(AH.back), af: c2s(AH.front) }), diffCm: r4(pr.lengths.total - AH.front - AH.back), diffText: globalThis.t("cut.model.diff-ease-total") } : null });
    } else if (R.sleeve && R.sleeve.geometry) todo.push({ what: globalThis.t("cut.model.todo-cap"), why: t("err.cut-prep.notches-of-5") });
    // ③ 밴드 SNP
    var st = P("collar-stand"), ns = E(st, "neck-seam"), cb = E(st, "cb-fold"), back = R.bodice && R.bodice.necklineLengths && R.bodice.necklineLengths.back;
    if (st && ns && cb && typeof back === "number") {
      var ch = edgeChain(st, ns), L = chainLen(ch), cbPts = edgeChain(st, cb), cbEnds = [cbPts[0].from, cbPts[cbPts.length - 1].to];
      var startAtCB = cbEnds.some(function (q) { return Math.hypot(q.x - ch[0].from.x, q.y - ch[0].from.y) <= NOTCH_JOIN; }), endAtCB = cbEnds.some(function (q) { return Math.hypot(q.x - ch[ch.length - 1].to.x, q.y - ch[ch.length - 1].to.y) <= NOTCH_JOIN; });
      if (!(startAtCB || endAtCB) || !(back > 0 && back < L)) todo.push({ what: globalThis.t("cut.model.todo-band-snp"), why: t("err.cut-prep.notches-of-6") });
      else add(st, ns, startAtCB ? back : L - back, { id: "collar-stand-snp", kind: "snp", name: "SNP", pairId: "neck-snp", side: "밴드",
        basis: t("note.cut-prep.basis-5", { cm: c2s(back) }),
        pair: { a: globalThis.t("cut.model.pair-snp-a"), b: globalThis.t("cut.model.pair-snp-b", { len: c2s(r4(L)), half: c2s(R.bodice.necklineLengths.half) }), diffCm: r4(L - R.bodice.necklineLengths.half), diffText: globalThis.t("cut.model.diff-snp") } });
    } else if (R.collar) todo.push({ what: globalThis.t("cut.model.todo-band-snp"), why: t("err.cut-prep.notches-of-7") });
    if (P("collar-body")) todo.push({ what: globalThis.t("cut.model.todo-collar-snp"), why: t("err.cut-prep.notches-of-8") });
    // ④ 진동 둘레 · 소매산 너치([패턴학교] P.165 · 김님 확정 2026-11-15 «몸판이 먼저고 그걸 가지고 소매에 적용»)
    //   몸판(현재 완료 몸판 · 다트를 닫은 봉제 진동 = 다트 다리는 길이에 넣지 않음): 위 = 어깨점(SP)에서 6 · 아래 = 진동 아랫점(옆선 끝)에서 뒤 6.5 / 앞 5.
    //   소매(위 몸판 위치에서 파생): 위 = 소매산점에서 6 + 그 구간 이즈 · 아래 = 소매 아랫점에서 6.5 + 그 구간 이즈(뒤) / 5 + 그 구간 이즈(앞).
    //   이즈 = 전체 이즈(소매산 − 몸판 봉제 진동) × 구간 비율 — 구간별 비율(합 100): 뒤 아래 6 · 뒤 가운데 18 · 뒤 위 35 · 앞 위 32 · 앞 가운데 9 · 앞 아래 0.
    //   각 구간 이즈는 책대로 소수 둘째 자리에서 반올림(0.1 단위). 가운데 구간은 너치를 두지 않으므로 나머지(실제 앞/뒤 이즈 − 위 − 아래)를 그대로 흡수한다.
    var sp = split || EASE_BOOK, sl2 = P("sleeve-sleeve"), cap2 = E(sl2, "cap"), AH2 = R.bodice && R.bodice.armholeLengths, DS2 = W().designSleeve;
    var ahWhy = !(P("front") && P("back")) ? globalThis.t("cut.model.ah-why-split") : !(sl2 && cap2) ? globalThis.t("cut.model.ah-why-sleeve") : !(AH2 && AH2.front > 0 && AH2.back > 0) ? globalThis.t("cut.model.ah-why-len") : null;
    var pr2 = null; if (!ahWhy) { try { pr2 = DS2.capPrimitives(R.sleeve.geometry); } catch (x) { pr2 = null; } if (!pr2) ahWhy = t("err.cut-prep.notches-of-9"); }
    var ah = { ok: false, split: sp, book: sp === EASE_BOOK };
    if (!ahWhy) {
      var sides = {}, bad = null;
      ["front", "back"].forEach(function (pid) {
        var p = P(pid), e = E(p, "armhole"); if (!e) { bad = t("err.cut-prep.notches-of-10"); return; }
        var ch = sewnChain(p, e), L = chainLen(ch), sh = E(p, "shoulder"), sd = E(p, "side-seam");
        if (!sh || !sd) { bad = t("err.cut-prep.notches-of-11"); return; }
        var endPt = ch[ch.length - 1].to, startPt = ch[0].from, touch = function (q, ed) { return edgeChain(p, ed).some(function (g) { return Math.hypot(g.from.x - q.x, g.from.y - q.y) <= NOTCH_JOIN || Math.hypot(g.to.x - q.x, g.to.y - q.y) <= NOTCH_JOIN; }); };
        var spAtEnd = touch(endPt, sh) && touch(startPt, sd), spAtStart = touch(startPt, sh) && touch(endPt, sd);
        if (!(spAtEnd || spAtStart)) { bad = t("err.cut-prep.notches-of-12"); return; }
        if (Math.abs(L - AH2[pid]) > 0.02) { bad = (pid === "front" ? t("err.cut-prep.notches-of-13", { L: c2s(r4(L)), recorded: c2s(AH2[pid]) }) : t("err.cut-prep.notches-of-14", { L: c2s(r4(L)), recorded: c2s(AH2[pid]) })); return; }
        sides[pid] = { p: p, e: e, L: L, spAtEnd: spAtEnd };
      });
      if (bad) ahWhy = bad;
      var capCh = !ahWhy ? edgeChain(sl2, cap2) : null, capL = capCh ? chainLen(capCh) : 0, s0c = capCh ? arcAtVertex(capCh, pr2.splitPoint) : null;
      if (!ahWhy && s0c == null) ahWhy = t("err.cut-prep.notches-of-15");
      if (!ahWhy) {
        var backFirst = Math.abs(s0c - pr2.lengths.back) < Math.abs(s0c - pr2.lengths.front);   // 소매산 선이 뒤쪽 아랫점에서 시작하는가
        var BOD = { back: { up: 6, low: 6.5 }, front: { up: 6, low: 5 } };
        var tot = (pr2.lengths.back + pr2.lengths.front) - (AH2.back + AH2.front), r1 = function (v) { return Math.round(v * 10) / 10; };
        var eB = { low: r1(tot * sp.back[0] / 100), mid: r1(tot * sp.back[1] / 100), up: r1(tot * sp.back[2] / 100) }, eF = { up: r1(tot * sp.front[0] / 100), mid: r1(tot * sp.front[1] / 100), low: r1(tot * sp.front[2] / 100) };
        var capLenSide = { back: pr2.lengths.back, front: pr2.lengths.front }, EZ = { back: eB, front: eF };
        ah = { ok: true, split: sp, book: sp === EASE_BOOK, totalEaseCm: r4(tot), sides: {} };
        ["back", "front"].forEach(function (k) {
          var sd = sides[k], kn = k === "back" ? "뒤" : "앞", ez = EZ[k], sideEase = capLenSide[k] - AH2[k], midRest = sideEase - ez.up - ez.low;
          var bUp = sd.spAtEnd ? sd.L - BOD[k].up : BOD[k].up, bLow = sd.spAtEnd ? BOD[k].low : sd.L - BOD[k].low;
          // 소매: 소매산점에서 위 너치까지(6 + 이즈) · 소매 아랫점에서 아래 너치까지
          var sUpFromTop = BOD[k].up + ez.up, sLowFromU = BOD[k].low + ez.low;
          var sUp = (k === "back") === backFirst ? s0c - sUpFromTop : s0c + sUpFromTop, sLow = (k === "back") === backFirst ? sLowFromU : capL - sLowFromU;
          var midBody = AH2[k] - BOD[k].up - BOD[k].low, midSleeve = capLenSide[k] - sUpFromTop - sLowFromU;
          ah.sides[k] = { bodyCm: r4(AH2[k]), capCm: r4(capLenSide[k]), sideEaseCm: r4(sideEase), ease: ez, midEaseCm: r4(midRest), midBodyCm: r4(midBody), midSleeveCm: r4(midSleeve) };
          if (!(midBody > 0) || !(midSleeve > 0)) { todo.push({ what: globalThis.t(k === "back" ? "cut.model.todo-ah-back" : "cut.model.todo-ah-front"), why: t("err.cut-prep.notches-of-16", { midBody: c2s(r4(midBody)), midSleeve: c2s(r4(midSleeve)) }) }); return; }
          var pct = k === "back" ? { up: sp.back[2], low: sp.back[0] } : { up: sp.front[0], low: sp.front[2] };
          var note = " · " + (midRest < -0.005 ? t("note.cut-prep.mid-ease-2", { cm: c2s(r4(midRest)) }) : t("note.cut-prep.mid-ease-1", { cm: c2s(r4(midRest)) }));
          var src = globalThis.t("cut.model.ah-src", { tot: c2s(r4(tot)) });
          add(sd.p, sd.e, bUp, { id: k + "-ah-up", kind: "ah", name: kn + " 진동 위", pairId: k + "-ah-up", side: kn + "판", basis: src, ref: globalThis.t("cut.model.ref-ah-up", { cm: c2s(BOD[k].up) }),
            pair: { a: globalThis.t("cut.model.pair-from-sp", { cm: c2s(BOD[k].up) }), b: globalThis.t("cut.model.pair-cap-ease", { cm: c2s(BOD[k].up), ez: c2s(ez.up), pct: pct.up, res: c2s(r4(sUpFromTop)) }), diffCm: ez.up, diffText: globalThis.t("cut.model.diff-ease") } });
          add(sd.p, sd.e, bLow, { id: k + "-ah-low", kind: "ah", name: kn + " 진동 아래", pairId: k + "-ah-low", side: kn + "판", basis: src, ref: globalThis.t("cut.model.ref-ah-low", { cm: c2s(BOD[k].low) }),
            pair: { a: globalThis.t("cut.model.pair-from-ah-low", { cm: c2s(BOD[k].low) }), b: globalThis.t("cut.model.pair-low-ease", { cm: c2s(BOD[k].low), ez: c2s(ez.low), pct: pct.low, res: c2s(r4(sLowFromU)) }), diffCm: ez.low, diffText: globalThis.t("cut.model.diff-ease") } });
          add(sl2, cap2, sUp, { id: "sleeve-" + k + "-up", kind: "cap", name: kn + " 소매산 위", pairId: k + "-ah-up", side: "소매", basis: src + note, ref: globalThis.t(k === "back" ? "cut.model.ref-cap-up-back" : "cut.model.ref-cap-up-front", { cm: c2s(r4(sUpFromTop)) }),
            pair: { a: globalThis.t("cut.model.pair-from-sp", { cm: c2s(BOD[k].up) }), b: globalThis.t("cut.model.pair-cap-from", { cm: c2s(r4(sUpFromTop)) }), diffCm: ez.up, diffText: globalThis.t("cut.model.diff-ease") } });
          add(sl2, cap2, sLow, { id: "sleeve-" + k + "-low", kind: "cap", name: kn + " 소매산 아래", pairId: k + "-ah-low", side: "소매", basis: src + note, ref: globalThis.t(k === "back" ? "cut.model.ref-low-back" : "cut.model.ref-low-front", { cm: c2s(r4(sLowFromU)) }),
            pair: { a: globalThis.t("cut.model.pair-from-ah-low", { cm: c2s(BOD[k].low) }), b: globalThis.t("cut.model.pair-low-from", { cm: c2s(r4(sLowFromU)) }), diffCm: ez.low, diffText: globalThis.t("cut.model.diff-ease") } });
        });
      }
    }
    if (ahWhy) todo.push({ what: globalThis.t("cut.model.todo-ah"), why: ahWhy });
    todo.push({ what: t("err.cut-prep.notches-of-17"), why: t("err.cut-prep.notches-of-18") });
    return { list: list, todo: todo, armhole: ah };
  }
  // ── 다트 입구 정리 뒤 너치 확인(2026-11-17 Codex 검토) ──
  //   너치 위치는 원래 완성선(정리 전) 기준 호 길이다. 정리 외곽이 그 자리에서 바뀌었으면(점이 외곽 위에 없거나 방향이 다르면) 옛 자리를 정상 너치로 내지 않는다:
  //   보류(이유 표시) · 인쇄·DXF 에서 뺀다 · 위치를 옮기지 않는다 · 저장값 그대로. 영향 없는 너치는 그대로 둔다(같은 자리·같은 방향이면 보류 안 함).
  var HOLD_POS_CM = 0.002, HOLD_DEG = 0.1;
  var NOTCH_MAX_CM = 0.3;   // 맞춤 표시 선 최대 길이 3mm(재단선에서 안으로 · 2026-11-20 김님: Optitex 검수 후 7→3mm)
  // 2026-11-28 master 확정: 시접 3mm 이하(3mm 포함 · 0 포함)인 변 = 사용자 너치 추가·위치 지정 금지 · 저장된 사용자 너치는 삭제 없이 보류(미출력) · 뒤 어깨 자동 다트 너치 미생성.
  //   3mm 초과 = 기존 규칙. 기본(자동) 맞춤점(WL·진동 등)은 이 규칙의 범위 밖(그대로).
  var NOTCH_MIN_SEAM_CM = 0.3;   // 이 값 이하(같음 포함)면 좁은 시접 — NOTCH_MAX_CM 과 값만 같고 뜻이 다름(길이 vs 시접 폭)
  function seamNarrow(w) { return typeof w === "number" && isFinite(w) && w <= NOTCH_MIN_SEAM_CM + 1e-9; }
  function narrowWhy(w, kind) { return kind === "fold" ? t("err.cut-prep.narrow-why-1") : t("err.cut-prep.narrow-why-2", { w: c2s(r4(w * 10)) }); }
  function edgeSeamOf(d, proj, pid, eid) { var p = d.pieces.filter(function (x) { return x.id === pid && x.check.ok && x.edges; })[0], e = p && p.edges.filter(function (x) { return x.id === eid; })[0]; return e ? resolveEdge(p, e, readSpec(proj)) : null; }
  function nearestOnRing(ring, q) {
    var best = [];
    ring.forEach(function (g) {
      if (g.kind !== "cubic") { var vx = g.to.x - g.from.x, vy = g.to.y - g.from.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((q.x - g.from.x) * vx + (q.y - g.from.y) * vy) / l2)) : 0;
        best.push({ d: Math.hypot(q.x - g.from.x - vx * t, q.y - g.from.y - vy * t), tan: { x: vx, y: vy } }); return; }
      var N = 64, bi = 0, bd = Infinity, k; for (k = 0; k <= N; k++) { var c = cubicAt(g, k / N), dd = Math.hypot(c.x - q.x, c.y - q.y); if (dd < bd) { bd = dd; bi = k; } }
      var lo = Math.max(0, (bi - 1) / N), hi = Math.min(1, (bi + 1) / N), f = function (t) { var c = cubicAt(g, t); return Math.hypot(c.x - q.x, c.y - q.y); };
      for (k = 0; k < 60; k++) { var m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3; if (f(m1) < f(m2)) hi = m2; else lo = m1; }
      var t2 = (lo + hi) / 2, u = 1 - t2;
      best.push({ d: f(t2), tan: { x: 3 * u * u * (g.c1.x - g.from.x) + 6 * u * t2 * (g.c2.x - g.c1.x) + 3 * t2 * t2 * (g.to.x - g.c2.x), y: 3 * u * u * (g.c1.y - g.from.y) + 6 * u * t2 * (g.c2.y - g.c1.y) + 3 * t2 * t2 * (g.to.y - g.c2.y) } });
    });
    return best;
  }
  function truedHold(p, n, trued) {
    if (!trued || !trued.ring) return null;
    var e = p.edges.filter(function (x) { return x.id === n.edgeId; })[0], at = e && pointAtArc(sewnChain(p, e), n.atCm); if (!at) return null;
    var cand = nearestOnRing(trued.ring, at.pt), dmin = Infinity; cand.forEach(function (c) { if (c.d < dmin) dmin = c.d; });
    var tl = Math.hypot(at.tan.x, at.tan.y), ang = Infinity;
    cand.forEach(function (c) { if (c.d > dmin + 1e-7) return; var cl = Math.hypot(c.tan.x, c.tan.y); if (!cl || !tl) return; var a = Math.asin(Math.min(1, Math.abs(at.tan.x * c.tan.y - at.tan.y * c.tan.x) / (tl * cl))) * 180 / Math.PI; if (a < ang) ang = a; });
    if (dmin <= HOLD_POS_CM && ang <= HOLD_DEG) return null;
    return { devCm: r4(dmin), devDeg: Math.round(ang * 100) / 100, pt: at.pt,
      why: t("err.cut-prep.trued-hold-1", { dmin: c2s(r4(dmin)), v: Math.round(ang * 100) / 100 }) };
  }
  // 표시 선: 완성선 점에서 바깥 법선으로 그 변의 시접선(재단선)까지. 시접 폭 0·시접 미완이면 선 없음 + 사유.
  function notchLine(p, n, sm) {
    var e = p.edges.filter(function (x) { return x.id === n.edgeId; })[0], at = e && pointAtArc(sewnChain(p, e), n.atCm);
    if (!at) return { why: globalThis.t("err.cut-prep.notch-line-1") };
    var se = sm.edges.filter(function (x) { return x.id === n.edgeId; })[0], tl = Math.hypot(at.tan.x, at.tan.y);
    if (!se) return { why: globalThis.t("err.cut-prep.notch-line-2") };
    if (se.widthCm === 0) return { from: at.pt, sewnAt: at.pt, to: null, why: se.kind === "fold" ? globalThis.t("err.cut-prep.notch-line-3") : globalThis.t("err.cut-prep.notch-line-4") };
    var path = sm.edgePaths && sm.edgePaths[n.edgeId]; if (!sm.ok || !path) return { from: at.pt, sewnAt: at.pt, to: null, why: globalThis.t("err.cut-prep.notch-line-5") };
    var nx = at.tan.y / tl, ny = -at.tan.x / tl, best = null;
    for (var sgn = -1; sgn <= 1; sgn += 2) for (var i = 0; i + 1 < path.length; i++) {
      var a = path[i], b = path[i + 1], rx = b.x - a.x, ry = b.y - a.y, dx = nx * sgn, dy = ny * sgn, den = dx * ry - dy * rx; if (Math.abs(den) < 1e-12) continue;
      var wx = a.x - at.pt.x, wy = a.y - at.pt.y, t = (wx * ry - wy * rx) / den, u = (wx * dy - wy * dx) / den;
      if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && (!best || t < best.t)) best = { t: t, x: at.pt.x + dx * t, y: at.pt.y + dy * t };
    }
    if (!best) return { from: at.pt, sewnAt: at.pt, to: null, why: globalThis.t("err.cut-prep.notch-line-6") };
    // ⑧ 표시 규격(2026-11-19): 위치(완성선 위 호 길이 · 직각 방향)는 그대로. 선은 재단선(to)에서 안쪽으로 최대 NOTCH_MAX_CM(3mm) 곧은 I자 한 줄.
    //   시접이 7mm 보다 좁으면 완성선(봉제선)에서 멈춘다(from = 완성선 위 점) — 봉제선을 넘지 않는다. 시접 0·골선·보류·미완은 위 분기 그대로(점/없음).
    var len = Math.min(NOTCH_MAX_CM, best.t), ux = (best.x - at.pt.x) / best.t, uy = (best.y - at.pt.y) / best.t;
    var inner = best.t <= NOTCH_MAX_CM ? at.pt : { x: best.x - ux * len, y: best.y - uy * len };
    return { from: inner, sewnAt: at.pt, to: { x: best.x, y: best.y }, lenCm: r4(len), seamCm: r4(best.t), narrow: best.t < NOTCH_MAX_CM };
  }

  // ══ 사용자 맞춤 표시 · 이즈 배분 저장(working.cutNotches · 판 1 · 김님 승인 2026-11-15) ══
  //   { schema:1, easeSplit?: { back:[아래,가운데,위], front:[위,가운데,아래] }, notches: { "u1": { piece, edge, atCm, sig, label, pair? } } }
  //   · 시접 설정(cutSpec)과 따로 둔다(그쪽 엄격 검증·값 무변경). 완료본·hash 와 무관. 항목이 없으면 기본(책 배분 · 사용자 너치 없음).
  //   · 엄격 검증: 모르는 키·판·유한하지 않은 값·음수·합 ≠ 100·짝 불일치 = 통째로 «읽을 수 없음»(고쳐 쓰지 않음 · 수정 잠금).
  //   · atCm = 변 «시작 끝»에서 잰 봉제 경로 거리(다트 다리 제외). 변이 사라지거나 모양(서명)이 바뀌거나 길이를 넘으면 «연결 끊김»으로 보류(삭제·자동 이동 없음).
  var NOTCH_ID = /^u[1-9][0-9]{0,5}$/;
  function readNotchSpec(proj) {
    var s = proj && proj.working ? proj.working.cutNotches : null, none = { state: "none", split: null, notches: {} };
    if (s == null) return none;
    var bad = function (r) { return { state: "invalid", reason: r, split: null, notches: {} }; };
    if (typeof s !== "object" || Array.isArray(s)) return bad(t("err.cut-prep.read-spec-1"));
    var ks = Object.keys(s);
    if (!ks.every(function (k) { return k === "schema" || k === "easeSplit" || k === "notches"; }) || ks.indexOf("schema") < 0 || ks.indexOf("notches") < 0) return bad(t("err.cut-prep.read-notch-spec-1"));
    if (s.schema !== 1) return bad(t("err.cut-prep.read-spec-3", { schema: s.schema }));
    var split = null;
    if (s.easeSplit !== undefined) { var v = validSplit(s.easeSplit); if (!v.ok) return bad(t("err.cut-prep.read-notch-spec-2", { reason: v.reason })); split = s.easeSplit; }
    if (!s.notches || typeof s.notches !== "object" || Array.isArray(s.notches)) return bad(t("err.cut-prep.read-notch-spec-3"));
    var ids = Object.keys(s.notches), pairs = {};
    for (var i = 0; i < ids.length; i++) {
      var n = s.notches[ids[i]];
      if (!NOTCH_ID.test(ids[i]) || !n || typeof n !== "object" || Array.isArray(n)) return bad(t("err.cut-prep.read-notch-spec-4", { key: ids[i] }));
      if (!Object.keys(n).every(function (k) { return ["piece", "edge", "atCm", "sig", "label", "pair"].indexOf(k) >= 0; })) return bad(t("err.cut-prep.read-notch-spec-5", { key: ids[i] }));
      if (typeof n.piece !== "string" || typeof n.edge !== "string" || typeof n.sig !== "string" || typeof n.label !== "string" || /\|/.test(n.piece + n.edge)) return bad(t("err.cut-prep.read-notch-spec-6", { key: ids[i] }));
      if (!(typeof n.atCm === "number" && isFinite(n.atCm) && n.atCm >= 0 && n.atCm <= 500)) return bad(t("err.cut-prep.read-notch-spec-7", { key: ids[i] }));
      if (n.pair !== undefined) { if (typeof n.pair !== "string" || !NOTCH_ID.test(n.pair) || n.pair === ids[i]) return bad(t("err.cut-prep.read-notch-spec-8", { key: ids[i] })); pairs[ids[i]] = n.pair; }
    }
    var pk = Object.keys(pairs);
    for (var j = 0; j < pk.length; j++) { var o = pairs[pk[j]]; if (pairs[o] !== pk[j]) return bad(t("err.cut-prep.read-notch-spec-9", { j: pk[j], o: o })); if (s.notches[o].piece === s.notches[pk[j]].piece && s.notches[o].edge === s.notches[pk[j]].edge) return bad(t("err.cut-prep.read-notch-spec-10", { j: pk[j] })); }
    return { state: "ok", split: split, notches: s.notches };
  }
  function validSplit(sp) {
    if (!sp || typeof sp !== "object" || Array.isArray(sp) || Object.keys(sp).sort().join(",") !== "back,front") return { ok: false, reason: t("err.cut-prep.valid-split-1") };
    var all = [];
    for (var k in { back: 1, front: 1 }) { var a = sp[k]; if (!Array.isArray(a) || a.length !== 3 || !a.every(function (v) { return typeof v === "number" && isFinite(v) && v >= 0 && v <= 100; })) return { ok: false, reason: k === "back" ? t("err.cut-prep.valid-split-2") : t("err.cut-prep.valid-split-3") }; all = all.concat(a); }
    var sum = all.reduce(function (t, v) { return t + v; }, 0);
    if (Math.abs(sum - 100) > 1e-9) return { ok: false, reason: t("err.cut-prep.valid-split-4", { v: Math.round(sum * 1000) / 1000 }) };
    return { ok: true };
  }
  function notchStore(proj) {
    var sp = readNotchSpec(proj); if (sp.state === "invalid") return { err: t("err.cut-prep.notch-store-1", { reason: sp.reason }) };
    if (!proj.working.cutNotches) proj.working.cutNotches = { schema: 1, notches: {} };
    return { s: proj.working.cutNotches };
  }
  function findEdge(d, pid, eid) { var p = d.pieces.filter(function (x) { return x.id === pid && x.check.ok && x.edges; })[0], e = p && p.edges.filter(function (x) { return x.id === eid; })[0]; return e ? { p: p, e: e, L: chainLen(sewnChain(p, e)) } : null; }
  function addNotch(pid, eid, atCm, proj) {
    proj = proj || project(); var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var f = findEdge(d, pid, eid); if (!f) return { ok: false, reason: t("err.cut-prep.set-edge-2") };
    var sw = edgeSeamOf(d, proj, pid, eid); if (sw && seamNarrow(sw.widthCm)) return { ok: false, code: "seam-narrow", reason: narrowWhy(sw.widthCm, sw.kind) };
    if (!(typeof atCm === "number" && isFinite(atCm) && atCm >= 0 && atCm <= f.L)) return { ok: false, reason: t("err.cut-prep.add-notch-1", { L: c2s(r4(f.L)) }) };
    var st = notchStore(proj); if (st.err) return { ok: false, reason: st.err };
    var n = 1; Object.keys(st.s.notches).forEach(function (k) { n = Math.max(n, Number(k.slice(1)) + 1); });
    var id = "u" + n; st.s.notches[id] = { piece: pid, edge: eid, atCm: r4(atCm), sig: f.e.sig, label: f.p.label + " · " + f.e.name };
    return { ok: true, id: id };
  }
  function moveNotch(id, atCm, proj) {
    proj = proj || project(); var sp = readNotchSpec(proj); if (sp.state === "invalid") return { ok: false, reason: t("err.cut-prep.notch-store-1", { reason: sp.reason }) };
    var n = sp.notches[id]; if (!n) return { ok: false, reason: t("err.cut-prep.move-notch-1") };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var f = findEdge(d, n.piece, n.edge); if (!f) return { ok: false, reason: t("err.cut-prep.move-notch-2") };
    var sw = edgeSeamOf(d, proj, n.piece, n.edge); if (sw && seamNarrow(sw.widthCm)) return { ok: false, code: "seam-narrow", reason: t("err.cut-prep.move-notch-3", { why: narrowWhy(sw.widthCm, sw.kind) }) };
    if (!(typeof atCm === "number" && isFinite(atCm) && atCm >= 0 && atCm <= f.L)) return { ok: false, reason: t("err.cut-prep.add-notch-1", { L: c2s(r4(f.L)) }) };
    n.atCm = r4(atCm); n.sig = f.e.sig;   // 사용자가 지금 변 위에서 정했다 = 지금 모양에 다시 연결
    return { ok: true };
  }
  function removeNotch(id, proj) {
    proj = proj || project(); var sp = readNotchSpec(proj); if (sp.state === "invalid") return { ok: false, reason: t("err.cut-prep.notch-store-1", { reason: sp.reason }) };
    var n = sp.notches[id]; if (!n) return { ok: false, reason: t("err.cut-prep.move-notch-1") };
    if (n.pair && sp.notches[n.pair]) delete sp.notches[n.pair].pair;
    delete sp.notches[id]; return { ok: true };
  }
  function pairNotches(a, b, proj) {
    proj = proj || project(); var sp = readNotchSpec(proj); if (sp.state === "invalid") return { ok: false, reason: t("err.cut-prep.notch-store-1", { reason: sp.reason }) };
    var A = sp.notches[a]; if (!A) return { ok: false, reason: t("err.cut-prep.move-notch-1") };
    if (b == null) { if (A.pair && sp.notches[A.pair]) delete sp.notches[A.pair].pair; delete A.pair; return { ok: true }; }
    var B = sp.notches[b]; if (!B || a === b) return { ok: false, reason: t("err.cut-prep.pair-notches-1") };
    if (A.piece === B.piece && A.edge === B.edge) return { ok: false, reason: t("err.cut-prep.pair-notches-2") };
    [A, B].forEach(function (x) { if (x.pair && sp.notches[x.pair]) delete sp.notches[x.pair].pair; });
    A.pair = b; B.pair = a; return { ok: true };
  }
  // 프린세스 상대 이음선(2026-12-08): 앞 중심판↔앞 옆판 · 뒤 중심판↔뒤 옆판 — 화면 이동·짝 후보 순서에만 쓴다(자동 너치·길이 차이 배분 없음)
  var MATE_EDGES = { "princess-seam": { frontCenter: "frontSide", frontSide: "frontCenter", backCenter: "backSide", backSide: "backCenter" } };
  function mateEdgeOf(d, pid, eid) {
    var m = Object.prototype.hasOwnProperty.call(MATE_EDGES, eid) ? MATE_EDGES[eid] : null, other = m ? m[baseOf(pid)] : null;
    if (!other || !d || d.state !== "ready") return null;
    var f = findEdge(d, other, eid); return f ? { piece: other, id: eid, label: f.p.label, name: f.e.name } : null;
  }
  function setEaseSplit(split, proj) {
    proj = proj || project();
    if (split !== null) { var v = validSplit(split); if (!v.ok) return { ok: false, reason: v.reason }; }
    var st = notchStore(proj); if (st.err) return { ok: false, reason: st.err };
    if (split === null) delete st.s.easeSplit; else st.s.easeSplit = { back: split.back.slice(), front: split.front.slice() };
    return { ok: true };
  }
  // 사용자 맞춤 표시 해석(조각·변·서명·길이) → 표시 목록 + 연결 끊김
  function userNotchesOf(d, sp) {
    var list = [], orphans = [];
    Object.keys(sp.notches).sort(function (a, b) { return Number(a.slice(1)) - Number(b.slice(1)); }).forEach(function (id) {
      var n = sp.notches[id], f = findEdge(d, n.piece, n.edge), why = !f ? (d.pieces.some(function (p) { return p.id === n.piece; }) ? globalThis.t("cut.model.un-edge-gone") : globalThis.t("cut.model.un-piece-gone"))
        : f.e.sig !== n.sig ? globalThis.t("cut.model.un-shape") : n.atCm > f.L + 1e-9 ? globalThis.t("cut.model.un-short", { at: c2s(n.atCm), len: c2s(r4(f.L)) }) : null;
      if (why) { orphans.push({ id: id, label: n.label, atCm: n.atCm, pair: n.pair || null, why: why, canReconnect: !!f && n.atCm <= f.L + 1e-9 }); return; }
      list.push({ id: id, pieceId: n.piece, edgeId: n.edge, atCm: n.atCm, edgeLenCm: f.L, sig: n.sig, user: true, name: "맞춤 " + id.slice(1), pairId: n.pair || null, side: f.p.label, basis: t("note.cut-prep.basis-6", { cm: c2s(n.atCm) }), ref: t("note.cut-prep.ref-1", { cm: c2s(n.atCm) }) });
    });
    // 짝 설명(서로의 위치를 양 끝에서) — 자동 이즈 판단은 하지 않는다
    list.forEach(function (n) {
      if (!n.pairId) return; var o = list.filter(function (x) { return x.id === n.pairId; })[0];
      n.pair = o ? { a: globalThis.t("cut.model.pair-user", { side: n.side, a: c2s(n.atCm), b: c2s(r4(n.edgeLenCm - n.atCm)) }), b: globalThis.t("cut.model.pair-user", { side: o.side, a: c2s(o.atCm), b: c2s(r4(o.edgeLenCm - o.atCm)) }), diffCm: null } : { a: n.side, b: globalThis.t("cut.model.pair-broken", { id: n.pairId }), diffCm: null };
    });
    return { list: list, orphans: orphans };
  }
  function reconnectNotch(id, proj) {
    proj = proj || project(); var sp = readNotchSpec(proj); if (sp.state === "invalid") return { ok: false, reason: t("err.cut-prep.notch-store-1", { reason: sp.reason }) };
    var n = sp.notches[id]; if (!n) return { ok: false, reason: t("err.cut-prep.move-notch-1") };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var f = findEdge(d, n.piece, n.edge); if (!f) return { ok: false, reason: t("err.cut-prep.reconnect-notch-1") };
    if (n.atCm > f.L + 1e-9) return { ok: false, reason: t("err.cut-prep.reconnect-notch-2") };
    n.sig = f.e.sig; return { ok: true };
  }

  // ══ 재단 화면 표시 모델(2026-11-15 · 순수 · 원본·시접·너치 설정 무변경) ══
  //   · 골선(시접 설정 kind = fold)인 변이 있으면 그 골선에 대해 **반사해 펼친 한 장**으로 보여 준다(뒤판 뒤중심 · 밴드·위 칼라 뒤중심).
  //     외곽 = 골선 아닌 선(골선 끝 B → 다른 끝 A) + 그 반사를 거꾸로(A → B) — 골선 자체는 외곽이 아니라 안쪽 «골» 점선. 시접도 같은 방식(골선 위 점에서 이어 붙임).
  //     반사 쪽 변·너치는 원래 변 id 를 그대로 가진다 → 눌러도 원래 변의 시접·너치를 편집(복제 아님). 골 → 봉제선으로 바꾸면 반쪽 표시로 돌아간다.
  //   · BL(가슴선) = bodiceCheckpoint.bustLineY 와 같은 규칙: 옆선 변의 위 끝 y. 앞·뒤판을 이 높이에 맞춰 놓는다(위 끝 맞춤 아님).
  function mirrorFn(A, B) {
    var dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy;
    return function (q) { var t = ((q.x - A.x) * dx + (q.y - A.y) * dy) / L2, px = A.x + dx * t, py = A.y + dy * t; return { x: 2 * px - q.x, y: 2 * py - q.y }; };
  }
  function mirSeg(g, M) { return g.kind === "cubic" ? { kind: "cubic", from: M(g.from), c1: M(g.c1), c2: M(g.c2), to: M(g.to) } : { kind: "line", from: M(g.from), to: M(g.to) }; }
  function unfoldOf(p, e, sm) {
    var n = p.segs.length, F = e.segs, last = F[F.length - 1], start = (last + 1) % n, N = [];
    for (var k = 0; k < n - F.length; k++) N.push(p.segs[(start + k) % n]);
    var A = p.segs[F[0]].from, B = p.segs[last].to;
    if (!N.length || Math.hypot(B.x - A.x, B.y - A.y) < 1e-6) return { ok: false, why: t("note.cut-prep.why-fold-zero") };
    var M = mirrorFn(A, B), mirRev = N.slice().reverse().map(function (g) { return mirSeg(rev(g), M); });
    var out = { ok: true, A: A, B: B, M: M, outline: N.concat(mirRev), seam: null, seamWhy: null };
    if (sm && sm.ok && sm.points) {
      var pts = sm.points, m = pts.length, dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
      var on = pts.map(function (q) { return Math.abs((q.x - A.x) * dy - (q.y - A.y) * dx) / L < 1e-6; }), s = -1;
      for (var i = 0; i < m; i++) if (on[i] && !on[(i + 1) % m]) { if (s >= 0) { s = -2; break; } s = i; }
      if (s < 0) out.seamWhy = t("err.cut-prep.unfold-of-1");
      else {
        var path = [pts[s]], j = (s + 1) % m; while (!on[j]) { path.push(pts[j]); j = (j + 1) % m; } path.push(pts[j]);
        var cnt = 0; for (var c = 0; c < m; c++) if (on[c]) cnt++;
        if (cnt + path.length - 2 !== m) out.seamWhy = t("err.cut-prep.unfold-of-2");
        else out.seam = path.concat(path.slice(1, -1).reverse().map(M));
      }
    } else out.seamWhy = sm && !sm.ok ? t("err.cut-prep.unfold-of-3") : null;
    return out;
  }
  function blYOf(p) {
    var e = (p.edges || []).filter(function (x) { return x.label === "side-seam"; })[0]; if (!e) return null;
    var ys = []; e.segs.forEach(function (i) { ys.push(p.segs[i].from.y, p.segs[i].to.y); });
    return Math.min.apply(null, ys);
  }
  function bboxOf(segLists, pointLists) {
    var b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }, addP = function (q) { if (q.x < b.minX) b.minX = q.x; if (q.x > b.maxX) b.maxX = q.x; if (q.y < b.minY) b.minY = q.y; if (q.y > b.maxY) b.maxY = q.y; };
    segLists.forEach(function (segs) { sample(segs, 24).forEach(addP); segs.forEach(function (g) { addP(g.to); }); });
    pointLists.forEach(function (pl) { (pl || []).forEach(addP); });
    return b;
  }
  // ══ ⑦ 앞판 좌우 한 쌍 — 투영 계층(2026-11-19 · 순수 · 원본 조각·hash·저장 시접/너치/식서/수량 id 무변경) ══
  //   기본 셔츠 앞판 «front»(기본 수량 2)를 «왼앞판 1장 + 오른앞판 1장» 실제 거울상으로 보여 준다. 원본 조각 id «front» 는 그대로 한쪽이고,
  //   거울 쪽은 표시 전용 id «front~m» 로 둔다(저장 키가 아님 — 시접·너치·식서·수량 설정은 전부 원본 조각 id 에 그대로 연결, 두 조각이 같은 설정을 읽는다).
  //   거울 = 세로 축(x = 0) 반사: 곡선 조절점·다트·여밈·안단·너치·식서(각도 θ → 180−θ)·부착 표시를 모두 같은 변환으로 옮긴다. 글자는 뒤집지 않는다.
  //   쌍으로 펼치는 조건(전부 검증 · 어긋나면 아무것도 바꾸지 않고 사유만 남긴다): 조각 «front» 가 있고 · 외곽 검사 통과 · 다른 «front…» 조각이 없음(이미 분리/비대칭 아님) ·
  //   저장 수량 읽기 가능 · 지금 수량이 정확히 2 · 앞중심이 세로 직선으로 확인됨. 사용자가 수량을 2 가 아닌 값으로 바꿨으면 그 의미를 추정하지 않고 기존 한 조각 표시.
  //   좌우 이름 = 착용자 기준: 앞중심이 조각의 오른쪽 끝에 있으면 그 조각은 겉에서 정면으로 볼 때 화면 왼쪽 = 착용자의 오른쪽 몸판(오른앞판).
  //   2026-11-20 일반화: 같은 투영을 소매(sleeve-…)·커프스(cuff)에도 쓴다. 쌍 조건의 «수량» = 1(기본 · 한 쌍) — 사용자가 1 이 아닌 값을 정했으면 쌍으로 펼치지 않고 그 수량 그대로 한 조각.
  var PAIR_BASE = "front", PAIR_MIRROR = "front~m";
  function baseOf(id) { return String(id).replace(/~m$/, ""); }
  function isPairable(p) { return p.id === "front" || p.id === "cuff" || p.id === "vent-placket" || p.id === "vent-bias" || (p.group === "sleeve" && /^sleeve-/.test(p.id)); }
  //   좌우 쌍 조각의 읽는 이름(앞판·커프스·트임 덧단·트임 바이어스·소매) — 소매 트임은 소매마다 한 장씩이라 소매와 같은 쌍(2026-11-21).
  function pairKindName(base) { return base === "front" ? "앞판" : base === "cuff" ? "커프스" : base === "vent-placket" ? "트임 덧단" : base === "vent-bias" ? "트임 바이어스" : "소매"; }
  function sideName(side, base) { var w = side === "R" ? "오른" : "왼"; return w + pairKindName(!base ? "front" : base); }
  // 앞판 쌍 이름 = «오른/왼앞판» + 조각 이름 뒤에 붙은 말(labelSuffix · 조각을 만들 때 기록). 화면 글자(«앞판»으로 시작하는지)로 판정하지 않는다(i18n 0단계).
  //   suffix 를 모르는 앞판(지금 경로엔 없음)은 «오른앞판 · 라벨» 로 — 이름을 잃지 않는 쪽.
  function sideLabel(p, side, base) { var nm = sideName(side, base), label = p.label; return base === "front" && typeof p.labelSuffix === "string" ? nm + p.labelSuffix : (nm + " · " + label); }
  function pairOne(d, proj, base, q) {
    var out = { active: false, base: base, mirrorId: base + "~m", reason: null }, no = function (r) { out.reason = r; return out; };
    var p = (d.pieces || []).filter(function (x) { return x.id === base; })[0]; if (!p) return out;
    var nm = pairKindName(base);
    if (!p.check.ok || !p.edges) return no(t("note.cut-prep.why-pair-check", { nm: nm }));
    if (base === "front") {
      var other = (d.pieces || []).filter(function (x) { return x.id !== base && /^front/i.test(x.id); })[0];
      if (other) return no(t("note.cut-prep.why-pair-split", { label: other.label }));
    }
    var n = q.pieces[base] != null ? q.pieces[base] : defaultQty(base, false);
    if (n !== 1) return no(t("note.cut-prep.why-pair-qty", { nm: nm, n: n }));
    var cfX = null, bb = bboxOf([p.segs], []);
    if (base === "front") {
      if (p.placket) cfX = p.placket.cfX;
      else {
        var ce = p.edges.filter(function (e) { return e.label === "center"; });
        if (ce.length === 1) { var cs = ce[0].segs.map(function (i) { return p.segs[i]; }); if (cs.every(function (g) { return g.kind === "line" && Math.abs(g.from.x - g.to.x) < 1e-6 && Math.abs(g.from.x - cs[0].from.x) < 1e-6; })) cfX = cs[0].from.x; }
      }
      if (cfX == null || !isFinite(cfX)) return no(t("note.cut-prep.why-pair-cf"));
    }
    // 앞판: 앞중심이 오른쪽 끝 = 오른앞판. 소매·커프스: 원본 = 오른쪽 · 반사 = 왼쪽(제도 기준 관례 — 모양이 거울상일 뿐 재단·봉제는 두 장이 한 쌍으로 같다)
    var origSide = base === "front" ? (cfX > (bb.minX + bb.maxX) / 2 ? "R" : "L") : "R", mirSide = origSide === "R" ? "L" : "R";
    out.active = true; out.origSide = origSide; out.mirrorSide = mirSide; out.cfX = cfX; out.qtyExplicit = q.pieces[base] != null;
    out.labels = {}; out.labels[base] = sideLabel(p, origSide, base); out.labels[out.mirrorId] = sideLabel(p, mirSide, base);
    out.viewerLeftFirst = origSide === "R";
    out.order = origSide === "R" ? [base, out.mirrorId] : [out.mirrorId, base];
    return out;
  }
  // 반환 = 앞판의 쌍 정보(기존 호환) + .all = { 원본 id: 쌍 정보 } (앞판·소매·커프스)
  function pairingOf(d, proj) {
    var q = readQty(proj), all = {}, head = null, reasons = [];
    (d.pieces || []).filter(isPairable).forEach(function (p) {
      if (q.state === "invalid") { all[p.id] = { active: false, base: p.id, mirrorId: p.id + "~m", reason: t("err.cut-prep.pairing-of-1", { reason: q.reason }) }; return; }
      all[p.id] = pairOne(d, proj, p.id, q);
    });
    head = all[PAIR_BASE] || { active: false, base: PAIR_BASE, mirrorId: PAIR_MIRROR, reason: null };
    var out = Object.assign({}, head); out.all = all;
    Object.keys(all).forEach(function (k) { if (k !== PAIR_BASE && all[k].reason) reasons.push(all[k].reason); });
    out.otherReasons = reasons;
    return out;
  }
  function mirrorDisp(r, pr) {
    var Mx = function (q) { return q ? { x: q.x === 0 ? 0 : -q.x, y: q.y } : q; }, Ms = function (g) { return mirSeg(g, Mx); }, o = Object.assign({}, r);
    o.id = pr.mirrorId; o.base = pr.base; o.instMirrored = true; o.pair = null; o.pairRole = "mirror"; o.side = pr.mirrorSide; o.label = pr.labels[pr.mirrorId];
    o.outline = r.outline.map(Ms); o.seam = r.seam ? r.seam.map(Mx) : r.seam; o.seamParts = (r.seamParts || []).map(function (pl) { return pl.map(Mx); });
    o.edges = (r.edges || []).map(function (e) { return { id: e.id, parts: e.parts.map(function (ps) { return ps.map(Ms); }), fold: e.fold }; });
    o.notches = (r.notches || []).map(function (n) { var c = { id: n.id, from: Mx(n.from), to: n.to ? Mx(n.to) : null }; if (n.dart) c.dart = true; return c; });
    o.heldNotches = (r.heldNotches || []).map(function (n) { return { id: n.id, name: n.name, at: n.at ? Mx(n.at) : null, why: n.why }; });   // 좌표 없는 보류(at:null)도 사유는 그대로 넘김 · 반사만 건너뜀
    o.marks = (r.marks || []).map(function (mk) { var c = { kind: mk.kind, segs: mk.segs.map(Ms) }; if (mk.label) c.label = mk.label; if (mk.side) c.side = mk.side; return c; });
    o.guides = (r.guides || []).map(function (gd) { return Object.assign({}, gd, { a: Mx(gd.a), b: Mx(gd.b), tx: -gd.tx === 0 ? 0 : -gd.tx }); });
    o.trued = r.trued ? r.trued.map(Ms) : null;
    if (r.draftOutline) o.draftOutline = r.draftOutline.map(Ms);
    o.dartLegs = (r.dartLegs || []).map(function (l) { return Object.assign({}, l, { a: Mx(l.a), b: Mx(l.b) }); });
    o.truedDarts = (r.truedDarts || []).map(function (q) { return Object.assign({}, q, { cap: q.cap.map(Mx), apex: Mx(q.apex) }); });
    o.mirror = { A: { x: 0, y: 0 }, B: { x: 0, y: 1 } };   // 눌린 점을 원본 좌표로 되돌릴 때(clickArc) 쓰는 같은 축
    o.bbox = bboxOf([o.outline], [o.seam].concat(o.seamParts));
    return o;
  }
  // ══ 기본 표시선(자르지 않는 선) — 2026-11-20 ══
  //   앞판 앞중심 «C.F» · 뒤판 뒤중심 «C.B» · 앞·뒤판 가슴선(BL = 옆선 위끝 높이 = blYOf) · 허리선(WL = 원형 기준 형상 outline 의 waist 변 높이 · derive 가 refY 로 싣는다 — 새로 계산하지 않는다).
  //   모델은 조각 좌표의 {kind, a, b, line, ko, en, tx, ty, th} — 화면·인쇄·DXF 가 같은 값을 읽는다(글자 중심 tx,ty · 높이 th cm). 중심선은 이미 그려지는 선(여밈 «앞중심» 표시 · 골선)이 있으면 line:false(글자만).
  var GUIDE_TEXT_CM = 0.4, CENTER_TEXT_CM = 0.9;   // 앞중심·뒤중심 글자는 Optitex 에서 읽기 좋게 크게(실척 9mm)
  function hChord(pts, y) { var xs = []; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if ((a.y - y) * (b.y - y) < 0 || (a.y === y && b.y !== y)) { var t = (y - a.y) / (b.y - a.y); xs.push(a.x + (b.x - a.x) * t); } } return xs.length >= 2 ? { x0: Math.min.apply(null, xs), x1: Math.max.apply(null, xs) } : null; }
  // 수평선 y 가 닫힌 외곽 안쪽에 드는 구간들(교차점 정렬 → 짝). hChord 와 달리 오목한 외곽에서 바깥을 건너지 않는다.
  function hSpans(pts, y) {
    var xs = []; for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if ((a.y - y) * (b.y - y) < 0 || (a.y === y && b.y !== y)) xs.push(a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)); }
    xs.sort(function (u, v) { return u - v; });
    var out = []; for (var k = 0; k + 1 < xs.length; k += 2) out.push({ x0: xs[k], x1: xs[k + 1] });
    return xs.length % 2 ? [] : out;   // 홀수 교차 = 외곽 판정 불가 → 지어내지 않음
  }
  // 프린세스 Ⓔ·Ⓕ 네 조각: 원형 기준 형상의 가슴선·허리선 높이(앞 = front · 뒤 = back)를 그 조각의 최종 완성 외곽(r.outline · 골 펼침이면 펼친 한 장) 안쪽 구간에만.
  //   조각마다 따로 계산하므로 다른 조각으로 건너가는 선은 생기지 않는다. 같은 쪽 중심판·옆판은 같은 y 를 읽는다.
  var PRINCESS_SIDE = { frontCenter: "front", frontSide: "front", backCenter: "back", backSide: "back" };
  function princessGuidesOf(p, r, pg) {
    var out = [], k = PRINCESS_SIDE[p.id], th = GUIDE_TEXT_CM; if (!k || !r || !p.check || !p.check.ok) return out;
    var pts = sample(r.outline, 24);
    [["bust", pg.bust && pg.bust[k], "가슴선", "BUST LINE"], ["waist", pg.waist && pg.waist[k], "허리선", "WAIST LINE"]].forEach(function (g) {
      if (g[1] == null || !isFinite(g[1])) return;
      hSpans(pts, g[1]).forEach(function (ch) {
        if (!(ch.x1 - ch.x0 > 1)) return;
        out.push({ kind: g[0], a: { x: ch.x0, y: g[1] }, b: { x: ch.x1, y: g[1] }, line: true, ko: g[2], en: g[3], text: g[3], tx: ch.x0 + 0.5 + g[3].length * th * 0.3, ty: g[1] + th * 1.4, th: th });
      });
    });
    return out;
  }
  function guidesOf(p, r, refY, pg) {
    var out = [];
    if (pg && PRINCESS_SIDE[p.id]) return princessGuidesOf(p, r, pg);
    if (r && p.id === "sleeve-sleeve" && p.edges && p.check && p.check.ok) {
      // 소매산 시작선 = 소매산 변(cap)의 양 끝(뒤·앞 진동 밑점)을 잇는 선. 소매 형상(designSleeve)이 이미 가진 두 점뿐이라 새 위치를 만들지 않는다.
      var cp0 = p.edges.filter(function (e) { return e.label === "cap"; })[0];
      if (cp0) { var ca = p.segs[cp0.segs[0]].from, cz = p.segs[cp0.segs[cp0.segs.length - 1]].to, tsz = GUIDE_TEXT_CM;
        if (Math.hypot(cz.x - ca.x, cz.y - ca.y) > 1) out.push({ kind: "capbase", a: { x: ca.x, y: ca.y }, b: { x: cz.x, y: cz.y }, line: true, ko: "소매산 시작선", en: "CAP START LINE", text: "CAP START LINE", tx: (ca.x + cz.x) / 2, ty: Math.min(ca.y, cz.y) - tsz * 0.6, th: tsz }); }
      return out;
    }
    if (!r || (p.id !== "front" && p.id !== "back") || !p.edges || !p.check || !p.check.ok) return out;
    var pts = sample(r.outline, 24), bb = r.bbox, cxm = (bb.minX + bb.maxX) / 2, th = GUIDE_TEXT_CM, cfX = null, y0 = null, y1 = null, hasLine = false;
    if (p.id === "front" && p.placket) { cfX = p.placket.cfX; y0 = p.placket.topY; y1 = p.placket.botY; hasLine = true; }
    else {
      var ce = p.edges.filter(function (e) { return e.label === "center"; });
      if (ce.length === 1) { var cs = ce[0].segs.map(function (i) { return p.segs[i]; }); if (cs.every(function (g) { return g.kind === "line" && Math.abs(g.from.x - g.to.x) < 1e-6 && Math.abs(g.from.x - cs[0].from.x) < 1e-6; })) {
        cfX = cs[0].from.x; y0 = Math.min.apply(null, cs.map(function (g) { return Math.min(g.from.y, g.to.y); })); y1 = Math.max.apply(null, cs.map(function (g) { return Math.max(g.from.y, g.to.y); })); hasLine = r.foldEdge === ce[0].id; } }
    }
    if (cfX != null && isFinite(cfX) && y0 != null && y1 > y0) {
      var inw = Math.abs(cxm - cfX) < 0.5 ? 1 : (cxm < cfX ? -1 : 1), nm = p.id === "front" ? "C.F" : "C.B";
      out.push({ kind: p.id === "front" ? "cf" : "cb", a: { x: cfX, y: y0 }, b: { x: cfX, y: y1 }, line: !hasLine, ko: p.id === "front" ? "앞중심" : "뒤중심", en: nm, text: nm, tx: cfX + inw * (0.35 + nm.length * CENTER_TEXT_CM * 0.32), ty: y0 + (y1 - y0) * 0.55, th: CENTER_TEXT_CM });
    }
    var bust = blYOf(p), waist = refY && refY[p.id] != null ? refY[p.id] : null;
    [["bust", bust, "가슴선", "BUST LINE"], ["waist", waist, "허리선", "WAIST LINE"]].forEach(function (g) {
      if (g[1] == null || !isFinite(g[1])) return;
      var ch = hChord(pts, g[1]); if (!ch) return;
      if (cfX != null) { if (cfX > cxm) ch.x1 = Math.min(ch.x1, cfX); else if (cfX < cxm) ch.x0 = Math.max(ch.x0, cfX); }
      if (!(ch.x1 - ch.x0 > 1)) return;
      out.push({ kind: g[0], a: { x: ch.x0, y: g[1] }, b: { x: ch.x1, y: g[1] }, line: true, ko: g[2], en: g[3], text: g[3], tx: ch.x0 + 0.5 + g[3].length * th * 0.3, ty: g[1] + th * 1.4, th: th });
    });
    return out;
  }
  // ══ 뒤 어깨 다트(center-chord) 최종 재단선 모델 — 2026-11-27 master 확정(수정 후 Optitex 사진) ══
  //   정리한 완성 외곽(trued)이 곧 최종 봉제 외곽이다 → 수정 전 어깨선(원래 입구까지 긴 V)은 출력에서 뺀다.
  //   다트 봉제선 = 기존 꼭짓점(apex) → 정리된 봉제선 위 새 입구점(newMouthA/B) 두 다리.
  //   너치 = 각 다리의 연장선(apex→새 입구 방향)이 재단선(시접 바깥선)과 처음 만나는 점에서 다리 방향을 따라 안으로 I자 3mm(시접이 3mm 보다 좁으면 새 입구점에서 멈춤).
  //   순수 기하(반직선 × 재단 다각형). 만나지 않으면 너치를 만들지 않고 이유를 남긴다(지어내지 않음).
  function rayHitPoly(o, dir, poly) {
    var best = null, n = poly.length;
    for (var i = 0; i < n; i++) { var a = poly[i], b = poly[(i + 1) % n], rx = b.x - a.x, ry = b.y - a.y, den = dir.x * ry - dir.y * rx; if (Math.abs(den) < 1e-12) continue;
      var wx = a.x - o.x, wy = a.y - o.y, t = (wx * ry - wy * rx) / den, u = (wx * dir.y - wy * dir.x) / den;
      if (t > 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 && (!best || t < best.t)) best = { t: t, pt: { x: o.x + dir.x * t, y: o.y + dir.y * t } }; }
    return best;
  }
  function chordDartFinal(q, seamPts, skipNotch) {   // skipNotch = 시접 3mm 이하 — 다리만 만들고 너치·시접 사유는 넣지 않음(사유는 부르는 쪽이 코드로 붙임)
    var legs = [], notches = [], why = [];
    [["A", q.newMouthA], ["B", q.newMouthB]].forEach(function (lg) {
      var m = lg[1], vx = m.x - q.apex.x, vy = m.y - q.apex.y, L = Math.hypot(vx, vy);
      if (!(L > 1e-6)) { why.push(t("err.cut-prep.chord-dart-final-1", { lg: lg[0] })); return; }
      var dir = { x: vx / L, y: vy / L }, id = "dart:" + q.edgeId + ":" + (q.legs || []).join("-") + ":" + lg[0];
      legs.push({ id: id, a: pt(q.apex), b: pt(m) });
      if (skipNotch) return;
      if (!seamPts || seamPts.length < 3) { why.push(t("err.cut-prep.chord-dart-final-2")); return; }
      var hit = rayHitPoly(m, dir, seamPts); if (!hit) { why.push(t("err.cut-prep.chord-dart-final-3", { lg: lg[0] })); return; }
      var len = Math.min(NOTCH_MAX_CM, hit.t), inner = hit.t <= NOTCH_MAX_CM ? pt(m) : { x: hit.pt.x - dir.x * len, y: hit.pt.y - dir.y * len };
      notches.push({ id: id, from: inner, to: hit.pt, dart: true, lenCm: r4(len), seamCm: r4(hit.t) });
    });
    return { legs: legs, notches: notches, why: why };
  }
  // 조각별 표시 데이터. d = derive(proj, true) · m = seam(d, proj)
  function displayOf(d, m) {
    var out = {};
    (d.pieces || []).forEach(function (p) {
      if (!p.check.ok) return;
      var sm = m && m.pieces ? m.pieces[p.id] : null, fe = null;
      if (sm && p.edges) p.edges.forEach(function (e, k) { if (!fe && sm.edges[k] && sm.edges[k].kind === "fold") fe = e; });
      var u = fe ? unfoldOf(p, fe, sm) : null, unf = !!(u && u.ok);
      var r = { id: p.id, unfolded: unf, foldEdge: fe ? fe.id : null, foldWhy: fe && !unf ? u.why : null, outline: unf ? u.outline : p.segs,
        seam: unf ? u.seam : (sm && sm.ok ? sm.points : null), seamParts: [], edges: [], notches: [], marks: [], fold: null, blY: blYOf(p), mirror: unf ? { A: u.A, B: u.B } : null };
      if (unf && u.seamWhy) r.seamWhy = u.seamWhy;
      // 반쪽 재단 이유(뒤판): 골로 펼치려면 뒤중심선이 «한 직선 · 다트 없음 · 골선으로 지정» 이어야 한다. 아니면 어느 조건이 막았는지 남긴다(출력·화면 안내용 · 형상 무변경).
      r.halfWhy = null;
      if (!unf && !fe && p.id === "back" && p.edges) { var ce0 = p.edges.filter(function (e) { return e.label === "center"; })[0];
        if (ce0) r.halfWhy = ce0.noFoldWhy || (ce0.foldCapable ? t("note.cut-prep.why-half-seam") : null); }
      // 접어 정리한 완성 외곽(역할: 정리 외곽) — 원래 완성선(r.outline · 열린 다트 긴 V)과 따로 든다. 골 펼친 조각은 같은 방식으로 반사해 한 장.
      r.trued = null; r.truedDarts = [];
      if (sm && sm.trued) { var tu = unf ? unfoldOf({ segs: sm.trued.ring }, fe, null) : null; r.trued = unf ? (tu && tu.ok ? tu.outline : null) : sm.trued.ring;
        sm.trued.darts.forEach(function (q) { var cap = [q.newMouthA, q.peak, q.newMouthB]; r.truedDarts.push({ edgeId: q.edgeId, method: q.method, cap: cap, apex: q.apex }); if (unf) r.truedDarts.push({ edgeId: q.edgeId, method: q.method, cap: cap.map(u.M), apex: u.M(q.apex), mirrored: true }); }); }
      // 뒤 어깨 다트 최종 재단선(center-chord): 정리 외곽 = 최종 완성선(수정 전 어깨선 제외) · 두 다리 봉제선 · 다리 연장 I자 너치 2개.
      var fq = sm && sm.trued ? sm.trued.darts.filter(function (q) { return q.method === "chord"; }) : [], fin = fq.length && r.trued && sm.trued.darts.every(function (q) { return q.method === "chord"; });
      var fRing = fin ? sm.trued.ring : null, dartNotches = [];
      r.dartLegs = []; r.dartWhy = [];
      if (fin) {
        r.finalTrued = true; r.draftOutline = r.outline; r.outline = r.trued; r.trued = null;
        fq.forEach(function (q) { var qe = (sm.edges || []).filter(function (x) { return x.id === q.edgeId; })[0], nar = qe && seamNarrow(qe.widthCm), f = chordDartFinal(q, sm.ok && !nar ? sm.points : null, nar);
          if (nar) { f.notches = []; f.why = f.why.concat([t("err.cut-prep.display-of-1", { why: narrowWhy(qe.widthCm, qe.kind) })]); }   // 시접 미완 사유는 애초에 안 만든다(글자로 걸러내지 않음 · i18n 0단계)
          f.legs.forEach(function (l) { r.dartLegs.push(l); if (unf) r.dartLegs.push({ id: l.id, a: u.M(l.a), b: u.M(l.b), mirrored: true }); });
          f.notches.forEach(function (n) { dartNotches.push(n); if (unf) dartNotches.push(Object.assign({}, n, { from: u.M(n.from), to: u.M(n.to), mirrored: true })); });
          f.why.forEach(function (w) { r.dartWhy.push(w); }); });
      }
      if (sm && !sm.ok) Object.keys(sm.edgePaths || {}).forEach(function (k) { r.seamParts.push(sm.edgePaths[k]); if (unf && k !== fe.id) r.seamParts.push(sm.edgePaths[k].map(u.M)); });
      (p.edges || []).forEach(function (e) {
        var segs = e.segs.map(function (i) { return fRing ? fRing[i] : p.segs[i]; });   // 최종 정리 조각: 변 선도 정리 외곽 기준(같은 순서·같은 개수)
        if (unf && e.id === fe.id) { r.fold = { edgeId: e.id, segs: segs }; r.edges.push({ id: e.id, parts: [segs], fold: true }); return; }
        r.edges.push({ id: e.id, parts: unf ? [segs, segs.map(function (g) { return mirSeg(g, u.M); })] : [segs] });
      });
      r.heldNotches = [];
      (sm && sm.notches || []).forEach(function (n) {
        if (n.held) { r.heldNotches.push({ id: n.id, name: n.name, at: n.from || null, why: n.heldWhy }); if (unf && n.edgeId !== fe.id && n.from) r.heldNotches.push({ id: n.id, name: n.name, at: u.M(n.from), why: n.heldWhy, mirrored: true }); return; }   // 보류 = 출력 모델에 넣지 않는다
        r.notches.push({ id: n.id, from: n.from, to: n.to });
        if (unf && n.edgeId !== fe.id && n.from) r.notches.push({ id: n.id, from: u.M(n.from), to: n.to ? u.M(n.to) : null, mirrored: true });
      });
      dartNotches.forEach(function (n) { r.notches.push(n); });
      (p.marks || []).forEach(function (mk) { r.marks.push(mk); if (unf) r.marks.push({ kind: mk.kind, segs: mk.segs.map(function (g) { return mirSeg(g, u.M); }), label: mk.label, side: mk.side, mirrored: true }); });
      r.bbox = bboxOf([r.outline], [r.seam].concat(r.seamParts));
      out[p.id] = r;
    });
    // 기본 표시선(자르지 않음): 앞중심 C.F · 뒤중심 C.B · 가슴선 · 허리선 — 거울 쪽은 같은 변환으로 옮긴다
    (d.pieces || []).forEach(function (p) { if (out[p.id]) out[p.id].guides = guidesOf(p, out[p.id], d.refY, d.princessGuideY); });
    var prs = m && m.pairing && m.pairing.all;   // ⑦ 좌우 한 쌍(앞판·소매·커프스 — 조건은 pairOne · 어긋나면 아무것도 하지 않는다)
    Object.keys(prs || {}).forEach(function (bk) {
      var pr = prs[bk];
      if (!(pr && pr.active && out[pr.base] && !out[pr.base].unfolded && out[pr.base].seam)) return;
      var o0 = out[pr.base]; o0.base = pr.base; o0.pairRole = "orig"; o0.side = pr.origSide; o0.label = pr.labels[pr.base];
      o0.pair = { mirrorId: pr.mirrorId, viewerLeftFirst: pr.viewerLeftFirst };
      out[pr.mirrorId] = mirrorDisp(o0, pr);
      // 앞 주머니 달림선(착용자 기준 한쪽)은 그 쪽 앞판에만 — 반대쪽 거울상에 복사하지 않는다.
      [[pr.base, pr.origSide], [pr.mirrorId, pr.mirrorSide]].forEach(function (e) {
        var rr = out[e[0]], want = e[1] === "R" ? "right" : "left";
        rr.marks = rr.marks.filter(function (mk) { return (mk.kind !== "pocket-attach" && mk.kind !== "buttonhole") || mk.side === want; });   // 단춧구멍도 착용자 오른쪽 앞판에만 — 왼쪽 거울상에 복사하지 않는다
      });
    });
    // 단춧구멍은 좌우 쌍으로 오른앞판을 확인한 경우에만 나간다 — 쌍이 아니거나 골로 펼친 앞판이면 어느 쪽인지 알 수 없어 전부 뺀다(사유는 r.buttonholeWhy · 참고 문구).
    Object.keys(out).forEach(function (id) {
      var rr = out[id]; if (id.slice(-2) === "~m" || !rr.marks || !rr.marks.some(function (mk) { return mk.kind === "buttonhole"; })) return;
      var paired = !!(rr.pair && out[rr.pair.mirrorId]);
      if (paired && !rr.unfolded) return;
      rr.marks = rr.marks.filter(function (mk) { return mk.kind !== "buttonhole"; });
      var pr0 = prs && prs[id];
      rr.buttonholeWhy = rr.unfolded ? t("note.cut-prep.why-side-unfolded") : (pr0 && pr0.reason) || t("note.cut-prep.why-side-unpaired");
    });
    return out;
  }
  // 화면에서 누른 점(조각 좌표) → 그 변 위 봉제 경로 위치(호 길이). 반사 쪽 경로를 눌렀으면(mirrored) 먼저 골선에 대해 되돌린다.
  //   반사 여부는 «눌린 경로가 반사 쪽으로 그린 것인가»로만 정한다(축 위 점·부동소수점 판정에 기대지 않는다).
  // 시접 띠 클릭 → 가장 가까운 변(표시 좌표 q). 두 변이 거의 같은 거리(모서리 · 5% 이내)면 고르지 않는다 — 엉뚱한 변에 붙이지 않고 조각 선택으로 둔다.
  function seamBandEdge(r, q) {
    if (!r || !r.edges || !q) return null;
    var best = null, second = Infinity;
    r.edges.forEach(function (e) {
      e.parts.forEach(function (segs, pi) {
        var pts = sample(segs, 24), d = Infinity; if (segs.length) pts.push(segs[segs.length - 1].to);
        for (var i = 0; i + 1 < pts.length; i++) { var a = pts[i], b = pts[i + 1], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / l2)) : 0; d = Math.min(d, Math.hypot(q.x - a.x - vx * t, q.y - a.y - vy * t)); }
        if (!best || d < best.d) { if (best && best.id !== e.id) second = Math.min(second, best.d); best = { id: e.id, mirrored: pi === 1 || !!r.instMirrored, d: d }; }
        else if (e.id !== best.id) second = Math.min(second, d);
      });
    });
    if (!best || !isFinite(best.d) || (isFinite(second) && second - best.d < Math.max(0.05, best.d * 0.05))) return null;
    return best;
  }
  function clickArc(p, r, eid, q, mirrored) {
    if (mirrored && r && r.mirror) q = mirrorFn(r.mirror.A, r.mirror.B)(q);
    var e = p && p.edges && p.edges.filter(function (x) { return x.id === eid; })[0]; if (!e) return null;
    var ch = sewnChain(p, e), acc = 0, best = null;
    ch.forEach(function (g) { var L = segLenOf(g), N = g.kind === "cubic" ? 200 : 1, prev = g.from, a = acc;
      for (var k = 1; k <= N; k++) { var cur = g.kind === "cubic" ? cubicAt(g, k / N) : g.to, vx = cur.x - prev.x, vy = cur.y - prev.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((q.x - prev.x) * vx + (q.y - prev.y) * vy) / l2)) : 0, dd = Math.hypot(q.x - prev.x - vx * t, q.y - prev.y - vy * t), sl = Math.sqrt(l2);
        if (!best || dd < best.d) best = { d: dd, s: a + sl * t }; a += sl; prev = cur; }
      acc += L; });
    return best ? Math.max(0, Math.min(acc, best.s)) : null;
  }
  // 배치: 1줄 = 뒤판 → 앞판(몸판 · BL 높이 맞춤) → 소매 · 2줄 = 작은 부속(커프스·트임·카라 등). 간격은 시접 포함 테두리 기준.
  var ROW_RANK = function (p) {
    if (p.group === "bodice") return /^back|Back$/.test(p.id) || /^back/.test(p.id) ? 0 : 1;
    if (p.group === "sleeve" && /^sleeve-/.test(p.id)) return 2;
    return 3;
  };
  function orderOf(pieces) {
    return pieces.map(function (p, i) { return { p: p, r: ROW_RANK(p), i: i }; }).sort(function (a, b) { return a.r - b.r || a.i - b.i; }).map(function (x) { return x.p; });
  }
  function layoutOf(pieces, disp) {
    var shown = [], pos = {}, G = 6;
    orderOf(pieces.filter(function (p) { return p.check.ok && disp[p.id]; })).forEach(function (p) {   // ⑦ 쌍으로 펼친 앞판 = 화면 왼쪽(착용자 오른쪽) → 오른쪽 순으로 나란히
      var pr = disp[p.id].pair, mp = pr && disp[pr.mirrorId] ? Object.assign({}, p, { id: pr.mirrorId, label: disp[pr.mirrorId].label }) : null;
      if (!mp) { shown.push(p); return; }
      if (pr.viewerLeftFirst) shown.push(p, mp); else shown.push(mp, p);
    });
    var row1 = shown.filter(function (p) { return ROW_RANK(p) < 3; }), row2 = shown.filter(function (p) { return ROW_RANK(p) === 3; });
    var bod = row1.filter(function (p) { return p.group === "bodice"; }), blOK = bod.length > 0 && bod.every(function (p) { return disp[p.id].blY != null; });
    var lift = blOK ? Math.max.apply(null, bod.map(function (p) { return disp[p.id].blY - disp[p.id].bbox.minY; })) : 0;   // 줄 위끝 → BL
    var x = 0, h1 = 0;
    row1.forEach(function (p) {
      var b = disp[p.id].bbox, w = b.maxX - b.minX, dy = (blOK && p.group === "bodice") ? lift - disp[p.id].blY : -b.minY;
      pos[p.id] = { dx: x - b.minX, dy: dy, x: x, y: b.minY + dy };
      x += w + G; h1 = Math.max(h1, b.maxY + dy);
    });
    var rowW = Math.max(120, x - G), y = row1.length ? h1 + G + 4 : 0, x2 = 0, rh = 0;
    row2.forEach(function (p) {
      var b = disp[p.id].bbox, w = b.maxX - b.minX, h = b.maxY - b.minY;
      if (x2 > 0 && x2 + w > rowW) { x2 = 0; y += rh + G; rh = 0; }
      pos[p.id] = { dx: x2 - b.minX, dy: y - b.minY, x: x2, y: y };
      x2 += w + G; rh = Math.max(rh, h);
    });
    return { pos: pos, width: Math.max(rowW, 10), height: row2.length ? y + rh : h1, blY: blOK ? lift : null, blAligned: blOK, order: shown.map(function (p) { return p.id; }) };
  }

  // ══ 재단 수량(working.cutQty · 판 1 · 2026-11-15 master 확정 기본값) ══
  //   (2026-11-20 이전 기본 «앞판 2·소매 2·칼라 골 2…» 는 폐기 — 아래 defaultQty 가 현재 규칙: 전부 1. 칼라·밴드는 1장이고 겉감·안감 각각 재단은 안내 문구로만 말한다.) 그 밖 조각 = 기본 없음(직접 입력).
  //   펼친 한 장은 한 장 — 거울 표시로 수량을 두 배로 하지 않는다. 사용자가 고친 값만 저장. 엄격 검증(모르는 키·판·정수 1~99 아님 = 읽지 않음 · 잠금).
  var QTY_ID = /^[a-z][A-Za-z0-9-]{0,40}$/;
  function readQty(proj) {
    var s = proj && proj.working ? proj.working.cutQty : null;
    if (s == null) return { state: "none", pieces: {} };
    var bad = function (r) { return { state: "invalid", reason: r, pieces: {} }; };
    if (typeof s !== "object" || Array.isArray(s) || Object.keys(s).sort().join(",") !== "pieces,schema") return bad(t("err.cut-prep.read-qty-1"));
    if (s.schema !== 1) return bad(t("err.cut-prep.read-dart-2", { schema: s.schema }));
    if (!s.pieces || typeof s.pieces !== "object" || Array.isArray(s.pieces)) return bad(t("err.cut-prep.read-qty-2"));
    var ks = Object.keys(s.pieces);
    for (var i = 0; i < ks.length; i++) { var v = s.pieces[ks[i]]; if (!QTY_ID.test(ks[i])) return bad(t("err.cut-prep.read-qty-3", { key: ks[i] })); if (!(typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 99)) return bad(t("err.cut-prep.read-qty-4", { key: ks[i] })); }
    return { state: "ok", pieces: s.pieces };
  }
  //   2026-11-20 김님 확정: 모든 재단 수량 기본 1. 좌우가 있는 조각(앞판·소매·커프스)은 «왼 1 + 오른 1» 거울 쌍으로 보이고(수량 1 = 한 쌍), 골로 쓰는 조각(뒤판·칼라·밴드)은 골 1장.
  //   칼라 조각별 기본 수량·겉안 분리 — 확정 근거가 있는 것만 여기 한 곳에 둔다(수량·화면 문구·DXF 겉/안 분리가 이 표를 읽는다).
  //   확정(2026-11-24 김님): 밴드·위 칼라(shirt-two-piece 의 stand·body) = 겉 1 + 안 1(총 2).
  //   근거 없어 보류(기본값 없음/일반 칼라 문구 유지 — 새 근거 생기면 이 표에만 추가): 한 장 셔츠(onePiece)·오픈(openCollar)·윙 끝(tip)·밴드 한 장(joined)·플랫(flat)·세일러 등 그 밖 전부.
  var COLLAR_FACED_QTY = { "collar-stand": { total: 2, outer: 1, inner: 1 }, "collar-body": { total: 2, outer: 1, inner: 1 } };
  function facedCollar(id) { return Object.prototype.hasOwnProperty.call(COLLAR_FACED_QTY, id) ? COLLAR_FACED_QTY[id] : null; }
  function defaultQty(id, folded) {
    if (facedCollar(id)) return facedCollar(id).total;   // 2026-11-24: 밴드·위 칼라 = 겉 1 + 안 1(총 2). 재단·DXF 는 기본일 때 겉·안 별도 조각으로 나눈다
    if (id === "back" || id === "front" || id === "pocket" || id === "cuff" || id === "vent-placket" || id === "vent-bias" || /^sleeve-/.test(id)) return 1;
    return null;
  }
  function qtyOf(d, disp, proj) {
    var q = readQty(proj), out = { state: q.state, reason: q.reason || null, pieces: {}, stale: [] };
    (d.pieces || []).forEach(function (p) {
      if (!p.check.ok) return;
      var folded = !!(disp[p.id] && disp[p.id].unfolded), def = defaultQty(p.id, folded), mine = q.pieces[p.id];
      out.pieces[p.id] = { qty: mine != null ? mine : def, explicit: mine != null, def: def, folded: folded,
        how: folded ? "골 · 펼친 한 장" : "" };
      if (facedCollar(p.id)) out.pieces[p.id].how = mine != null ? (folded ? "골 · 직접 지정 " + mine + "장(겉·안 구분 없음)" : "직접 지정 " + mine + "장(겉·안 구분 없음)") : (folded ? "겉 1장 + 안 1장(총 2 · 골 펼친 한 장씩)" : "겉 1장 + 안 1장(총 2)");
      else if (/^collar-/.test(p.id)) out.pieces[p.id].how = folded ? "골 1장 · 겉감·안감은 각각 재단" : "1장 · 겉감·안감은 각각 재단";   // 수량 1 = 조각 한 장(2026-11-21 김님: 수량은 1 로 두고 몇 장 자를지는 안내·재단 단계가 정한다)
    });
    Object.keys(q.pieces).forEach(function (k) { if (!out.pieces[k]) out.stale.push(k); });
    // ⑦ 쌍으로 펼친 앞판: 저장 수량(원본 id · 2)은 그대로 두고, 보이는 두 조각은 각 1장. out.inst = 조각 «표시 id» 별 재단 장 수(인쇄·DXF·화면 글자가 읽는다).
    out.inst = {};
    Object.keys(disp).forEach(function (id) {
      var r = disp[id]; if (!r || !r.pair || !out.pieces[id] || disp[r.pair.mirrorId] == null) return;
      var b = out.pieces[id]; b.how = (b.how ? b.how + " · " : "") + sideName("L", r.base) + " 1장 + " + sideName("R", r.base) + " 1장(거울상 쌍)"; b.paired = true;
      [id, r.pair.mirrorId].forEach(function (k) { out.inst[k] = { qty: 1, explicit: b.explicit, def: 1, folded: false, how: "착용자 기준 " + sideName(disp[k].side, disp[k].base) + " 1장 · 거울상 쌍", paired: true, side: disp[k].side }; });
    });
    return out;
  }
  function setQty(pid, n, proj) {
    proj = proj || project(); var q = readQty(proj); if (q.state === "invalid") return { ok: false, reason: t("err.cut-prep.set-qty-1", { reason: q.reason }) };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    if (!d.pieces.some(function (p) { return p.id === pid && p.check.ok; })) return { ok: false, reason: t("err.cut-prep.set-qty-2") };
    if (n !== null && !(typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 99)) return { ok: false, reason: t("err.cut-prep.set-qty-3") };
    if (!proj.working.cutQty) proj.working.cutQty = { schema: 1, pieces: {} };
    if (n === null) delete proj.working.cutQty.pieces[pid]; else proj.working.cutQty.pieces[pid] = n;
    return { ok: true };
  }

  // ══ 식서(올 방향) 표시 — working.cutGrain 판 1 (2026-11-16 master 승인) ══
  //   근거: [패턴학교] P.169 «시접 포함 패턴의 완성 예»(셔츠) — 뒤·앞 = 중심선과 평행 · 소매 = 소매 중심선과 평행 · 위 칼라·칼라 밴드·커프스 = 길이 방향 ·
  //         덧단 = 길이 방향. 트임 바이어스 = 45°(P.91 «바이어스»). 그 밖 조각(요크·프린세스·두 장 소매 등)은 근거 미확인 → 기본 없음(직접 지정).
  //   각도 = 조각 좌표의 가로축 기준(가로 0° · 세로 90° · 0 ≤ 각도 < 180). 위치 = 화살표 가운데(조각 좌표 cm). 길이는 저장하지 않는다 —
  //   가운데에서 양쪽으로 «처음 만나는 외곽»까지만 재서 여백을 두고 그리므로 오목한 조각에서도 조각 밖으로 나가지 않는다. 골을 펼친 조각에도 하나만.
  //   사용자가 고친 값만 저장. 엄격 검증(모르는 키·판·범위 밖 = 읽지 않음 · 잠금). 원본 조각·완료 hash·시접·너치·수량 무변경.
  var GRAIN_CAP_CM = 10, GRAIN_MARGIN_CM = 0.5, GRAIN_SIDE_CM = 0.3, GRAIN_MIN_CM = 1.2;   // 근거 글자 = 사전 cut.model.grain-ref «[패턴학교] P.169 완성 예»(책 이름·쪽은 그대로)
  var GRAIN_AT_CACHE = {};
  function normAngle(a) { a = ((a % 180) + 180) % 180; a = Math.round(a * 1e4) / 1e4; return a >= 180 ? 0 : a; }
  function angleOfDir(dx, dy) { return normAngle(Math.atan2(dy, dx) * 180 / Math.PI); }
  // 조각 서명 = 원본 완성 외곽(p.segs)만. 시접 폭·수량·골 펼침(표시)은 들어가지 않는다 → 그것만 바뀌면 서명은 그대로.
  //   식서 각도·자리는 형상에 딸린 값이라, 저장할 때의 서명과 지금 서명이 다르면 그 설정은 «보류»(적용 안 함 · 지우지 않음).
  var GRAIN_SIG = /^n\d{1,4}-[0-9a-f]{1,8}-[0-9a-f]{1,8}$/;
  function grainSig(p) {
    var r3 = function (v) { var x = Math.round(v * 1e3); return x === 0 ? 0 : x; }, pt = function (q) { return r3(q.x) + "," + r3(q.y); }, segs = p.segs || [];
    var t = segs.map(function (g) { return g.kind === "cubic" ? "C" + pt(g.from) + ";" + pt(g.c1) + ";" + pt(g.c2) + ";" + pt(g.to) : "L" + pt(g.from) + ";" + pt(g.to); }).join("|");
    var h2 = 5381; for (var i = 0; i < t.length; i++) h2 = ((h2 * 33) ^ t.charCodeAt(i)) | 0;
    return "n" + segs.length + "-" + hashStr(t) + "-" + (h2 >>> 0).toString(16);
  }
  function readGrain(proj) {
    var s = proj && proj.working ? proj.working.cutGrain : null;
    if (s == null) return { state: "none", pieces: {} };
    var bad = function (r) { return { state: "invalid", reason: r, pieces: {} }; }, num = function (v) { return typeof v === "number" && Number.isFinite(v); };
    if (typeof s !== "object" || Array.isArray(s) || Object.keys(s).sort().join(",") !== "pieces,schema") return bad(t("err.cut-prep.read-qty-1"));
    if (s.schema !== 1) return bad(t("err.cut-prep.read-dart-2", { schema: s.schema }));
    if (!s.pieces || typeof s.pieces !== "object" || Array.isArray(s.pieces)) return bad(t("err.cut-prep.read-qty-2"));
    var ks = Object.keys(s.pieces);
    for (var i = 0; i < ks.length; i++) {
      var k = ks[i], v = s.pieces[k]; if (!QTY_ID.test(k)) return bad(t("err.cut-prep.read-grain-1", { k: k }));
      if (!v || typeof v !== "object" || Array.isArray(v)) return bad(t("err.cut-prep.read-grain-2", { k: k }));
      var vk = Object.keys(v); if (vk.length < 2 || vk.some(function (x) { return x !== "angleDeg" && x !== "at" && x !== "sig"; })) return bad(t("err.cut-prep.read-grain-3", { k: k }));
      if (!(typeof v.sig === "string" && GRAIN_SIG.test(v.sig))) return bad(t("err.cut-prep.read-grain-4", { k: k }));
      if ("angleDeg" in v && !(num(v.angleDeg) && v.angleDeg >= 0 && v.angleDeg < 180)) return bad(t("err.cut-prep.read-grain-5", { k: k }));
      if ("at" in v && !(v.at && typeof v.at === "object" && !Array.isArray(v.at) && Object.keys(v.at).sort().join(",") === "x,y" && num(v.at.x) && num(v.at.y) && Math.abs(v.at.x) <= 10000 && Math.abs(v.at.y) <= 10000)) return bad(t("err.cut-prep.read-grain-6", { k: k }));
    }
    return { state: "ok", pieces: s.pieces };
  }
  function edgeDir(p, e) { var a = p.segs[e.segs[0]].from, b = p.segs[e.segs[e.segs.length - 1]].to; return { dx: b.x - a.x, dy: b.y - a.y }; }
  function defaultGrain(p) {
    var id = p.id, E = function (re) { return (p.edges || []).filter(function (e) { return re.test(e.id); })[0]; }, no = function (w) { return { angleDeg: null, why: w }; };
    if (id === "front" || id === "back") return { angleDeg: 90, basis: t("err.cut-prep.default-grain-1", { ref: globalThis.t("cut.model.grain-ref") }) };
    if (id === "sleeve-sleeve") return { angleDeg: 90, basis: t("note.cut-prep.grain-basis-1", { ref: globalThis.t("cut.model.grain-ref") }) };
    if (id === "pocket") return { angleDeg: 90, basis: t("note.cut-prep.basis-2"), basisKind: "app" };
    if (id === "cuff") { var ce = E(/^attach-edge$/); if (!ce) return no(t("err.cut-prep.default-grain-2")); var cd = edgeDir(p, ce); return { angleDeg: angleOfDir(cd.dx, cd.dy), basis: t("note.cut-prep.grain-basis-2", { ref: globalThis.t("cut.model.grain-ref") }) }; }
    if (id === "collar-stand" || id === "collar-body") { var cb = E(/^cb(-|$)/); if (!cb) return no(t("err.cut-prep.default-grain-3")); var d = edgeDir(p, cb); if (Math.hypot(d.dx, d.dy) < 1e-6) return no(t("err.cut-prep.default-grain-4"));
      return { angleDeg: angleOfDir(-d.dy, d.dx), basis: t("note.cut-prep.grain-basis-3", { ref: globalThis.t("cut.model.grain-ref") }) }; }
    if (id === "vent-placket" || id === "vent-bias") { var fm = (p.marks || []).filter(function (m) { return m.kind === "fold"; })[0], g = fm && fm.segs && fm.segs[0]; if (!g) return no(t("err.cut-prep.default-grain-5"));
      var fa = angleOfDir(g.to.x - g.from.x, g.to.y - g.from.y);
      return id === "vent-placket" ? { angleDeg: fa, basis: t("note.cut-prep.grain-basis-4", { ref: globalThis.t("cut.model.grain-ref") }) } : { angleDeg: normAngle(fa - 45), basis: t("note.cut-prep.basis-3") }; }
    return no(t("err.cut-prep.default-grain-6"));
  }
  function polyOf(segs) { var o = sample(segs, 24); return o; }
  function inPolyPt(q, poly) { var c = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var a = poly[i], b = poly[j]; if ((a.y > q.y) !== (b.y > q.y) && q.x < (b.x - a.x) * (q.y - a.y) / (b.y - a.y) + a.x) c = !c; } return c; }
  // 가운데 c 에서 각도 방향 양쪽으로 «처음 만나는 외곽»까지의 구간 안에서만 그린다 → 조각 밖을 지나지 않는다.
  function grainLine(poly, c, angleDeg) {
    if (!poly || poly.length < 3 || !inPolyPt(c, poly)) return { ok: false, why: globalThis.t("err.cut-prep.grain-line-1") };
    var th = angleDeg * Math.PI / 180, ux = Math.cos(th), uy = Math.sin(th), tn = -Infinity, tp = Infinity;
    for (var i = 0; i < poly.length; i++) {
      var a = poly[i], b = poly[(i + 1) % poly.length], ex = b.x - a.x, ey = b.y - a.y, den = ux * ey - uy * ex; if (Math.abs(den) < 1e-12) continue;
      var t = ((a.x - c.x) * ey - (a.y - c.y) * ex) / den, w = ((a.x - c.x) * uy - (a.y - c.y) * ux) / den; if (w < -1e-9 || w > 1 + 1e-9) continue;
      if (t < 0 && t > tn) tn = t; if (t >= 0 && t < tp) tp = t;
    }
    if (!Number.isFinite(tn) || !Number.isFinite(tp)) return { ok: false, why: globalThis.t("err.cut-prep.grain-line-2") };
    var half = Math.min(-tn - GRAIN_MARGIN_CM, tp - GRAIN_MARGIN_CM, GRAIN_CAP_CM / 2);
    if (half * 2 < GRAIN_MIN_CM) return { ok: false, why: globalThis.t("err.cut-prep.grain-line-3") };
    for (var k = -2; k <= 2; k++) if (clearOf({ x: c.x + ux * half * k / 2, y: c.y + uy * half * k / 2 }, poly) < GRAIN_SIDE_CM) return { ok: false, why: globalThis.t("err.cut-prep.grain-line-4") };
    return { ok: true, from: { x: c.x - ux * half, y: c.y - uy * half }, to: { x: c.x + ux * half, y: c.y + uy * half }, lenCm: half * 2, roomCm: tp - tn };
  }
  function clearOf(q, poly) { var m = Infinity; for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / l2)) : 0, dd = Math.hypot(q.x - a.x - vx * t, q.y - a.y - vy * t); if (dd < m) m = dd; } return m; }
  function clearOpen(q, pts) { var m = Infinity; for (var i = 0; i + 1 < pts.length; i += 2) { var a = pts[i], b = pts[i + 1], vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy, t = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.y - a.y) * vy) / l2)) : 0, dd = Math.hypot(q.x - a.x - vx * t, q.y - a.y - vy * t); if (dd < m) m = dd; } return m; }
  // 기본 자리: 원래(반쪽) 조각 안의 격자점 가운데 — 화살표가 길게 들어가고 · 외곽에서 떨어지고 · 조각 이름 글자와 겹치지 않는 곳. 펼친 조각도 원래 쪽에 하나.
  function defaultGrainAt(halfPoly, dispPoly, angleDeg, labelBox, markPts) {
    var b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }; halfPoly.forEach(function (q) { b.minX = Math.min(b.minX, q.x); b.maxX = Math.max(b.maxX, q.x); b.minY = Math.min(b.minY, q.y); b.maxY = Math.max(b.maxY, q.y); });
    var N = 24, best = null, mx = (b.minX + b.maxX) / 2, my = (b.minY + b.maxY) / 2;
    for (var i = 1; i < N; i++) for (var j = 1; j < N; j++) {
      var c = { x: b.minX + (b.maxX - b.minX) * i / N, y: b.minY + (b.maxY - b.minY) * j / N }; if (!inPolyPt(c, halfPoly)) continue;
      var g = grainLine(dispPoly, c, angleDeg); if (!g.ok) continue;
      var hit = labelBox && Math.max(g.from.x, g.to.x) >= labelBox.x0 && Math.min(g.from.x, g.to.x) <= labelBox.x1 && Math.max(g.from.y, g.to.y) >= labelBox.y0 && Math.min(g.from.y, g.to.y) <= labelBox.y1;
      var onMark = markPts && markPts.length > 1 && clearOpen(c, markPts) < 0.5;   // 접는선·앞중심선 위에 겹쳐 놓지 않는다
      var sc = g.lenCm + 1.5 * Math.min(clearOf(c, dispPoly), 3) - (hit ? 4 : 0) - (onMark ? 3 : 0) - 0.02 * Math.hypot(c.x - mx, c.y - my);
      if (!best || sc > best.sc + 1e-9) best = { sc: sc, c: c };
    }
    return best ? { x: r4(best.c.x), y: r4(best.c.y) } : null;
  }
  // d = derive(proj, true) · disp = displayOf(d, m)
  function grainOf(d, disp, proj) {
    var q = readGrain(proj), out = { state: q.state, reason: q.reason || null, pieces: {}, stale: [], held: [] };
    (d.pieces || []).forEach(function (p) {
      if (!p.check.ok || !disp[p.id]) return;
      var r = disp[p.id], saved = q.pieces[p.id] || null, sig = grainSig(p), held = !!saved && saved.sig !== sig, mine = saved && !held ? saved : {}, def = defaultGrain(p), ang = "angleDeg" in mine ? mine.angleDeg : def.angleDeg;
      var o = { held: held, heldAngleDeg: held && "angleDeg" in saved ? saved.angleDeg : null, heldAt: held && saved.at ? { x: saved.at.x, y: saved.at.y } : null, tempDefault: held && ang != null,
        heldWhy: held ? t("err.cut-prep.held-why") : null, ok: false, angleDeg: ang, defAngleDeg: def.angleDeg, basis: def.basis || null, basisKind: def.basis ? (def.basisKind || "book") : null, why: def.why || null, explicitAngle: "angleDeg" in mine, explicitAt: "at" in mine, atStale: false, unfolded: !!r.unfolded };
      out.pieces[p.id] = o; if (held) out.held.push(p.id);
      if (ang == null) { o.why = def.why; return; }
      var dispPoly = polyOf(r.outline), halfPoly = r.unfolded ? polyOf(p.segs) : dispPoly, g = null;
      if (mine.at) { g = grainLine(dispPoly, mine.at, ang); if (g.ok) o.at = { x: mine.at.x, y: mine.at.y }; else { o.atStale = true; g = null; } }
      if (!g) {
      var bb = r.bbox, cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2, fs = Math.max(1.2, Math.min(2.4, (bb.maxX - bb.minX) / 9)), hw = (String(p.label).length + 3) * fs * 0.5;
        var mk = []; (p.marks || []).forEach(function (m0) { if (/^zone-/.test(m0.kind)) return; m0.segs.forEach(function (sg) { if (sg.kind === "line") mk.push(sg.from, sg.to); }); });
        if (r.fold) r.fold.segs.forEach(function (sg) { mk.push(sg.from, sg.to); });
        var ck = [d.resultHash, sig, p.id, r.unfolded ? r.foldEdge : "-", ang, r4(bb.minX), r4(bb.maxX), r4(bb.minY), r4(bb.maxY)].join("|"), at;   // 기본 자리 찾기는 무겁다 → 같은 모양·각도면 다시 찾지 않는다
        if (ck in GRAIN_AT_CACHE) at = GRAIN_AT_CACHE[ck];
        else { at = defaultGrainAt(halfPoly, dispPoly, ang, { x0: cx - hw, x1: cx + hw, y0: cy - fs * 0.9, y1: cy + fs * 1.3 }, mk); if (Object.keys(GRAIN_AT_CACHE).length > 300) GRAIN_AT_CACHE = {}; GRAIN_AT_CACHE[ck] = at; }
        if (!at) { o.why = t("err.cut-prep.grain-of-1"); return; }
        g = grainLine(dispPoly, at, ang); o.at = at;
      }
      o.ok = true; o.from = g.from; o.to = g.to; o.lenCm = g.lenCm; o.why = null;
    });
    Object.keys(q.pieces).forEach(function (k) { if (!out.pieces[k]) out.stale.push(k); });
    // ⑦ 쌍의 거울 쪽 식서: 같은 설정을 세로 축 반사(위치 x → −x · 각도 θ → 180−θ). 저장 키는 원본 조각 id 하나 — 거울 쪽은 읽기 전용 파생.
    Object.keys(disp).forEach(function (id) {
      var r = disp[id], o = r && r.pair && out.pieces[id]; if (!o) return;
      var Mx = function (c) { return c ? { x: c.x === 0 ? 0 : -c.x, y: c.y } : c; };
      out.pieces[r.pair.mirrorId] = Object.assign({}, o, { mirroredFrom: id, from: Mx(o.from), to: Mx(o.to), at: Mx(o.at), angleDeg: o.angleDeg == null ? null : normAngle(180 - o.angleDeg), heldAt: Mx(o.heldAt) });
    });
    return out;
  }
  // patch ={ angleDeg: 숫자 | null(기본으로) , at: {x,y} | null(기본 자리로) } — 적은 것만 바꾼다. 조각 밖·들어가지 않는 자리는 거부(저장 안 함).
  function setGrain(pid, patch, proj) {
    proj = proj || project(); var q = readGrain(proj); if (q.state === "invalid") return { ok: false, reason: t("err.cut-prep.set-grain-1", { reason: q.reason }) };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var p = d.pieces.filter(function (x) { return x.id === pid && x.check.ok; })[0]; if (!p) return { ok: false, reason: t("err.cut-prep.set-qty-2") };
    if (!patch || typeof patch !== "object") return { ok: false, reason: t("err.cut-prep.set-grain-2") };
    var sig = grainSig(p), saved = q.pieces[pid] || null, wasHeld = !!saved && saved.sig !== sig, cur = saved && !wasHeld ? saved : {}, next = {}, num = function (v) { return typeof v === "number" && Number.isFinite(v); };
    if ("angleDeg" in cur) next.angleDeg = cur.angleDeg; if ("at" in cur) next.at = { x: cur.at.x, y: cur.at.y };
    if ("angleDeg" in patch) { if (patch.angleDeg === null) delete next.angleDeg; else if (!num(patch.angleDeg) || patch.angleDeg < 0 || patch.angleDeg > 180) return { ok: false, reason: t("err.cut-prep.set-grain-3") }; else next.angleDeg = normAngle(patch.angleDeg); }
    if ("at" in patch) { if (patch.at === null) delete next.at; else if (!patch.at || !num(patch.at.x) || !num(patch.at.y)) return { ok: false, reason: t("err.cut-prep.set-grain-4") }; else next.at = { x: r4(patch.at.x), y: r4(patch.at.y) }; }
    var disp = displayOf(d, seamOf(d, proj))[pid], ang = "angleDeg" in next ? next.angleDeg : defaultGrain(p).angleDeg;
    if (ang == null && next.at) return { ok: false, reason: t("err.cut-prep.set-grain-5") };
    if (ang != null && disp) {
      var poly = polyOf(disp.outline);
      if (next.at) { var g = grainLine(poly, next.at, ang); if (!g.ok) return { ok: false, reason: t("err.cut-prep.set-grain-6", { why: g.why }) }; }
      else if (!defaultGrainAt(disp.unfolded ? polyOf(p.segs) : poly, poly, ang, null)) return { ok: false, reason: t("err.cut-prep.set-grain-7") };
    }
    if (!proj.working.cutGrain) proj.working.cutGrain = { schema: 1, pieces: {} };
    if (Object.keys(next).length) { var ent = { sig: sig }; if ("angleDeg" in next) ent.angleDeg = next.angleDeg; if ("at" in next) ent.at = next.at; proj.working.cutGrain.pieces[pid] = ent; } else delete proj.working.cutGrain.pieces[pid];
    return { ok: true, replacedHeld: wasHeld };   // 보류 중에 사용자가 직접 고치면 그 값이 지금 외곽에 대한 새 설정이 된다(예전 값은 이어 쓰지 않음)
  }
  // 보류된 설정을 지금 외곽에 다시 연결(사용자가 누를 때만). 지금 외곽에 들어가지 않으면 거부 — 저장값은 그대로 둔다.
  function relinkGrain(pid, proj) {
    proj = proj || project(); var q = readGrain(proj); if (q.state === "invalid") return { ok: false, reason: t("err.cut-prep.set-grain-1", { reason: q.reason }) };
    var d = derive(proj, true); if (d.state !== "ready") return { ok: false, reason: d.reason };
    var p = d.pieces.filter(function (x) { return x.id === pid && x.check.ok; })[0]; if (!p) return { ok: false, reason: t("err.cut-prep.set-qty-2") };
    var saved = q.pieces[pid], sig = grainSig(p); if (!saved || saved.sig === sig) return { ok: false, reason: t("err.cut-prep.relink-grain-1") };
    var ang = "angleDeg" in saved ? saved.angleDeg : defaultGrain(p).angleDeg, disp = displayOf(d, seamOf(d, proj))[pid];
    if (ang == null) return { ok: false, reason: t("err.cut-prep.relink-grain-2") };
    if (!disp) return { ok: false, reason: t("err.cut-prep.relink-grain-3") };
    var poly = polyOf(disp.outline);
    if (saved.at) { var g = grainLine(poly, saved.at, ang); if (!g.ok) return { ok: false, reason: t("err.cut-prep.relink-grain-4", { why: g.why }) }; }
    else if (!defaultGrainAt(disp.unfolded ? polyOf(p.segs) : poly, poly, ang, null)) return { ok: false, reason: t("err.cut-prep.relink-grain-5") };
    saved.sig = sig; return { ok: true };
  }

  // 가벼운 상태 확인(조각을 만들지 않는다) — 탭 활성·안내용. derive 와 같은 판정·같은 문구.
  function peek(proj) {
    var d = gate(proj || project());
    return d.latest ? deepFreeze({ state: "ready", resultHash: d.latest.hash }) : d;
  }
  function derive(proj, withEdges) {
    var d = gate(proj || project()); if (!d.latest) return d;
    proj = proj || project(); var ds0 = readDart(proj);
    var latest = d.latest, b = buildPieces(latest, !!withEdges, ds0.state === "ok" ? ds0.darts : null), bad = b.pieces.filter(function (p) { return !p.check.ok; }).length;
    proj = proj || project();
    var out = {
      state: "ready", resultHash: latest.hash, completedAt: latest.completedAt || null,
      sourceBlock: { version: latest.sourceBlock ? latest.sourceBlock.version : null },
      pieces: b.pieces, missing: b.missing, excluded: b.excluded, info: b.info, holeWhy: b.holeWhy || [], failedPieces: bad,
      previewPartsIgnored: !!(proj.working && Array.isArray(proj.working.parts) && proj.working.parts.length)
    };
    var rg = proj && proj.referenceGeometry, ry = {};   // 허리선 높이 = 원형 기준 형상 앞·뒤 outline 의 waist 변 y(그대로 읽는다)
    ["front", "back"].forEach(function (k) { var o = rg && rg[k] && Array.isArray(rg[k].outline) ? rg[k].outline : [], w = o.filter(function (g) { return g && g.edge === "waist" && g.from && g.to && isFinite(g.from.y) && Math.abs(g.from.y - g.to.y) < 1e-6; })[0]; if (w) ry[k] = w.from.y; });
    out.refY = ry;
    // 프린세스 Ⓔ·Ⓕ 가슴선 높이 = 원형 기준 형상 앞·뒤 outline 의 side-seam 변 위끝 y(= 일반 몸판 blYOf 와 같은 정의 · 그대로 읽는다). 프린세스일 때만 싣는다(일반 몸판 출력 무변경).
    var bpr = latest.bodice && latest.bodice.princess, four = ["frontCenter", "frontSide", "backCenter", "backSide"].every(function (k) { return b.pieces.some(function (p) { return p.id === k; }); });
    var pvar = bpr && bpr.variant != null ? bpr.variant : "E";   // 변형 표식이 없는 저장본 = designPrincess.split 기본값 Ⓔ
    if (four && (pvar === "E" || pvar === "F")) {
      var rbl = {};
      ["front", "back"].forEach(function (k) { var o = rg && rg[k] && Array.isArray(rg[k].outline) ? rg[k].outline : [], ys = [];
        o.forEach(function (g) { if (g && g.edge === "side-seam" && g.from && g.to && isFinite(g.from.y) && isFinite(g.to.y)) ys.push(g.from.y, g.to.y); });
        if (ys.length) rbl[k] = Math.min.apply(null, ys); });
      out.princessGuideY = { variant: pvar, bust: rbl, waist: ry };
    }
    if (withEdges) { var nsp = readNotchSpec(proj); out.notches = notchesOf(latest, b.pieces, nsp.split); }   // 맞춤 표시는 요청할 때만(기본 derive 출력은 그대로)
    return deepFreeze(out);
  }
  function gate(proj) {
    var DR = W().designResult;
    if (!proj) return deepFreeze({ state: "no-project", reason: t("err.cut-prep.gate-1", { reason: FAIL_TEXT["no-project"] }), returnTab: null });
    if (!DR) return deepFreeze({ state: "no-project", reason: FAIL_TEXT["no-module"], returnTab: null });
    var latest = DR.latest(proj);
    if (!latest) {
      var c0 = DR.check(proj), f0 = c0.ok ? null : c0.fails[0];
      return deepFreeze({ state: "incomplete", fail: f0, returnTab: returnTabOf(f0),
        reason: c0.ok ? t("err.cut-prep.gate-2") : t("err.cut-prep.gate-3", { f0: FAIL_TEXT[f0] || f0 }) });
    }
    if (DR.isCurrentDesignChanged(proj)) {
      var c1 = DR.check(proj), f1 = c1.ok ? null : c1.fails[0];
      return deepFreeze({ state: "changed", fail: f1, returnTab: returnTabOf(f1), resultHash: latest.hash,
        reason: c1.ok ? t("err.cut-prep.gate-4") : t("err.cut-prep.gate-5", { f1: FAIL_TEXT[f1] || f1 }) });
    }
    return { latest: latest };
  }

  // 선택 위치 드러내기(2026-11-15): 화면 px 기준. 가시 영역 vis(캔버스 ∩ 창 − 카드) 안에 «선택 위치»가 들도록 필요한 최소 이동(px)만 돌려준다.
  //   pt(실제로 누른 점 · 골 반사 쪽이면 반사 쪽 점)가 있으면 그것이 기준: 이미 보이면 {0,0}, 가려졌으면 그 점 둘레 ±22px 가 보일 만큼만.
  //   pt 가 없으면 변 bbox(box) 기준 — 이미 다 보이면 {0,0}, 가시 영역보다 크면 위·왼쪽을 맞춘다. 배율은 다루지 않는다(호출자는 이동만).
  function revealShift(box, pt, vis, margin) {
    var m = margin == null ? 8 : margin;
    if (!vis || !(vis.bottom - vis.top > 2 * m) || !(vis.right - vis.left > 2 * m)) return { dx: 0, dy: 0, fits: false };
    var V = { left: vis.left + m, top: vis.top + m, right: vis.right - m, bottom: vis.bottom - m }, R = 22;
    var T = pt ? (pt.x >= V.left && pt.x <= V.right && pt.y >= V.top && pt.y <= V.bottom ? null : { left: pt.x - R, top: pt.y - R, right: pt.x + R, bottom: pt.y + R }) : box;
    if (!T) return { dx: 0, dy: 0, fits: true };
    var ax = function (lo, hi, a, b) { if (b - a > hi - lo) return lo - a; if (a < lo) return lo - a; if (b > hi) return hi - b; return 0; };
    return { dx: ax(V.left, V.right, T.left, T.right), dy: ax(V.top, V.bottom, T.top, T.bottom), fits: T.right - T.left <= V.right - V.left && T.bottom - T.top <= V.bottom - V.top };
  }
  // 선택 조각 보기(2026-11-17 master 승인) — 순수. box = 조각 테두리(시트 cm · 시접·골 펼침·보류 표시 포함) · rect = 캔버스 화면 사각형(px) ·
  //   vis = 실제로 보이는 곳(px · 화면 ∩ 하단 카드 위). 조각이 vis 안에 여백 padPx 를 두고 들어가게 하는 카메라(캔버스 비율 그대로).
  //   최대 확대 = 캔버스 폭이 minWcm 보다 좁아지지 않음(작은 부속도 선·식서를 잡을 만큼만). 보이는 곳이 너무 좁으면 이유를 돌려준다.
  function pieceCam(box, rect, vis, opt) {
    opt = opt || {}; var pad = opt.padPx == null ? 16 : opt.padPx, minW = opt.minWcm == null ? 8 : opt.minWcm;
    if (!box || !(box.maxX > box.minX) || !(box.maxY > box.minY)) return { why: t("err.cut-prep.piece-cam-1") };
    if (!rect || !(rect.width > 0 && rect.height > 0)) return { why: t("err.cut-prep.piece-cam-2") };
    var vw = vis.right - vis.left - 2 * pad, vh = vis.bottom - vis.top - 2 * pad;
    if (!(vw > 40 && vh > 40)) return { why: t("err.cut-prep.piece-cam-3") };
    var bw = box.maxX - box.minX, bh = box.maxY - box.minY, s = Math.max(bw / vw, bh / vh), limited = false;
    if (s * rect.width < minW) { s = minW / rect.width; limited = true; }
    var cx = (box.minX + box.maxX) / 2, cy = (box.minY + box.maxY) / 2, vcx = (vis.left + vis.right) / 2 - rect.left, vcy = (vis.top + vis.bottom) / 2 - rect.top;
    return { cam: { x: cx - vcx * s, y: cy - vcy * s, w: s * rect.width, h: s * rect.height }, cmPerPx: s, limited: limited };
  }
  var model = { facedCollar: facedCollar, COLLAR_FACED_QTY: COLLAR_FACED_QTY, seamBandEdge: seamBandEdge, pairingOf: pairingOf, baseOf: baseOf, NOTCH_MAX_CM: NOTCH_MAX_CM, pieceCam: pieceCam, readDart: readDart, dartsOf: dartsOf, setDartMode: setDartMode, adoptSideDart: adoptSideDart, applySideDart: applySideDart, DART_MODES: DART_MODES, DART_MODE_LABEL: DART_MODE_LABEL, readGrain: readGrain, grainOf: grainOf, setGrain: setGrain, relinkGrain: relinkGrain, grainSig: grainSig, defaultGrain: defaultGrain, grainLine: grainLine, revealShift: revealShift, clickArc: clickArc,displayOf: displayOf, layoutOf: layoutOf, orderOf: orderOf, readQty: readQty, qtyOf: qtyOf, setQty: setQty, defaultQty: defaultQty, readNotchSpec: readNotchSpec, addNotch: addNotch, moveNotch: moveNotch, removeNotch: removeNotch, pairNotches: pairNotches, mateEdgeOf: mateEdgeOf, setEaseSplit: setEaseSplit, reconnectNotch: reconnectNotch, EASE_BOOK: EASE_BOOK, sewnChain: sewnChain, notchesOf: notchesOf, peek: peek, foldMeasure: foldMeasure, edgesOf: edgesOf, readSpec: readSpec, seam: seamOf, setEdge: setEdge, clearOrphans: clearOrphans, SEAM_DEFAULT_CM: SEAM_DEFAULT_CM, ventPieces: ventPieces, composePlacket: composePlacket, ringOf: ringOf, derive: derive, candidates: candidates, buildPieces: buildPieces, normOutline: normOutline, paperCheck: paperCheck, FAIL_TEXT: FAIL_TEXT, TAB_LABEL: TAB_LABEL };

  // ══ 화면(읽기 전용 오버레이) ══ ─────────────────────────────────────
  var NS = "http://www.w3.org/2000/svg", GAP = 6;
  var view = { showWidths: false, open: false, proj: null, data: null, sel: null, cam: null, layout: null, notice: "", seam: null, edge: null, cardMsg: "", sideDartDone: null, more: {}, fold: {}, itemErr: null };   // more = 사용자가 직접 여닫은 조각 상세(없으면 고른 조각만 열림) · fold = 카드·참고 접힘 · itemErr = 거부 이유를 보일 조각(모두 화면 전용)
  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, text) { var e = document.createElementNS(NS, tag); Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (text != null) e.textContent = text; return e; }
  function fmt(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function pathD(segs) {
    if (!segs.length) return "";
    var d = "M" + segs[0].from.x + " " + segs[0].from.y, cur = segs[0].from;
    segs.forEach(function (s) {
      if (Math.hypot(s.from.x - cur.x, s.from.y - cur.y) > 1e-6) d += " M" + s.from.x + " " + s.from.y;
      d += s.kind === "cubic" ? " C" + s.c1.x + " " + s.c1.y + " " + s.c2.x + " " + s.c2.y + " " + s.to.x + " " + s.to.y : " L" + s.to.x + " " + s.to.y;
      cur = s.to;
    });
    return d;
  }
  function polyD(pts, close) { return pts.map(function (q, i) { return (i ? "L" : "M") + q.x + " " + q.y; }).join(" ") + (close ? " Z" : ""); }
  function stageNow() { return (document.documentElement && document.documentElement.dataset.workspaceStage) || "draft"; }

  function fit() {
    var L = view.layout, svg = $("cutCv"); if (!L || !svg) return;
    var r = svg.getBoundingClientRect(), aspect = (r.width > 0 && r.height > 0) ? r.width / r.height : 1.5;
    var pad = 8, w = L.width + pad * 2, h = L.height + pad * 2 + 10;
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    view.cam = { x: L.width / 2 - w / 2, y: (L.height + 10) / 2 - h / 2, w: w, h: h };
    applyCam();
  }
  function applyCam() { var svg = $("cutCv"), c = view.cam; if (svg && c) svg.setAttribute("viewBox", c.x + " " + c.y + " " + c.w + " " + c.h); sizeLabels(); }
  // 기준선 이름 글자 크기: 화면에서 약 LABEL_PX 로 보이게(축소해도 읽히게) 하되, 실물 0.78cm 보다 작아지지 않고 이웃 기준선과 겹치지 않는 상한까지만.
  var LABEL_CM = 0.78, LABEL_PX = 10, LABEL_CAP_CM = 2.4;
  function sizeLabels() {
    var svg = $("cutCv"), c = view.cam; if (!svg || !c || !svg.querySelectorAll) return;
    var r = svg.getBoundingClientRect(); if (!(r.width > 0)) return;
    var want = LABEL_PX * c.w / r.width;
    svg.querySelectorAll("text[data-cap]").forEach(function (t) { t.setAttribute("font-size", Math.max(LABEL_CM, Math.min(want, Number(t.getAttribute("data-cap"))))); });
  }
  function zoom(f, cx, cy) {
    var c = view.cam; if (!c) return;
    var nw = Math.min(Math.max(c.w * f, 8), 2000), k = nw / c.w;
    if (cx == null) { cx = c.x + c.w / 2; cy = c.y + c.h / 2; }
    view.cam = { x: cx - (cx - c.x) * k, y: cy - (cy - c.y) * k, w: nw, h: c.h * k }; applyCam();
  }

  // 3-5(2026-12-02): en/ja 조각 이름은 한국어보다 길어 이웃 조각을 덮는다 — ko 가 아닐 때만, 조각 폭을 넘으면 글자를 줄인다(최소 55%). ko 화면은 그대로.
  function fitPieceLabel(t, w, fs) {
    var I = window.i18n; if (!t || !(w > 0) || !I || !I.lang || I.lang() === "ko" || !t.getComputedTextLength) return;
    var L = 0; try { L = t.getComputedTextLength(); } catch (e) { return; }
    if (L > w * 0.96) t.setAttribute("font-size", Math.max(fs * 0.55, fs * w * 0.96 / L));
  }
  function drawCanvas() {
    var svg = $("cutCv"); if (!svg) return;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var d = view.data; if (!d || d.state !== "ready") return;
    var D = view.disp = displayOf(d, view.seam);
    view.layout = layoutOf(d.pieces, D);
    var Q = view.qty = qtyOf(d, D, view.proj);
    view.grain = grainOf(d, D, view.proj);
    view.layout.order.forEach(function (pid) {
      var p = d.pieces.filter(function (x) { return x.id === baseOf(pid); })[0], r = D[pid], pos = view.layout.pos[pid]; if (!p || !r || !pos) return;
      var plabel = r.label || p.label, sgn = r.instMirrored ? -1 : 1;   // 쌍의 거울 쪽: data-piece 는 원본 조각 id(같은 설정) · data-inst 가 보이는 조각
      var g = el("g", { "class": "cut-piece" + (view.sel === p.id ? " is-sel" : "") + (r.unfolded ? " is-unfolded" : "") + (r.instMirrored ? " is-pair-mirror" : ""), "data-piece": p.id, "data-inst": pid, transform: "translate(" + pos.dx + " " + pos.dy + ")" });
      if (r.seam) g.appendChild(el("path", { "class": "cut-seam", d: polyD(r.seam, true) }));
      if (r.trued) g.appendChild(el("path", { "class": "cut-trued", d: pathD(r.trued) + " Z" }));   // 접어 정리한 완성 외곽(다트 긴 V 는 변 선으로 그대로 그린다)
      g.appendChild(el("path", { "class": "cut-piece-outline", d: pathD(r.outline) + " Z" }));
      (r.dartLegs || []).forEach(function (l) { g.appendChild(el("path", { "class": "cut-dart-leg", "data-dart-leg": l.id, d: "M" + l.a.x + " " + l.a.y + " L" + l.b.x + " " + l.b.y })); });   // 뒤 어깨 다트 봉제선(꼭짓점 → 새 입구점)
      r.seamParts.forEach(function (pl) { g.appendChild(el("path", { "class": "cut-seam cut-seam-part", d: polyD(pl, false) })); });
      r.marks.forEach(function (m) { g.appendChild(el("path", { "class": (m.kind.indexOf("zone-") === 0 ? "cut-zone cut-" : "cut-mark cut-mark-") + m.kind, d: pathD(m.segs) + (m.kind.indexOf("zone-") === 0 ? " Z" : "") })); });
      r.marks.forEach(function (m) {   // 주머니 표시 이름: 가로로(입구 접는선 = 윗변 위 · 달림선 = 오각형 가운데)
        if (!m.label || m.mirrored || (m.kind !== "pocket-fold" && m.kind !== "pocket-attach")) return;
        var xs = [], ys = []; m.segs.forEach(function (g) { xs.push(g.from.x, g.to.x); ys.push(g.from.y, g.to.y); });
        var mx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, my = m.kind === "pocket-fold" ? Math.min.apply(null, ys) - 0.35 : (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
        g.appendChild(el("text", { "class": "cut-mark-label cut-mark-label-" + m.kind, x: mx, y: my, "text-anchor": "middle", "font-size": LABEL_CM, "data-cap": LABEL_CAP_CM }, uiText(m.label)));
      });
      r.marks.forEach(function (m) {   // 세로 기준선 이름(반사 쪽은 이름 생략 — 같은 선)
        if (!m.label || m.mirrored || m.kind === "pocket-fold" || m.kind === "pocket-attach") return; var s0 = m.segs[0], ly = s0.from.y + (s0.to.y - s0.from.y) * (m.kind === "cf" ? 0.3 : 0.62), lx = s0.from.x - 0.22 * sgn;
        var cap =m.kind === "fold" ? (p.placket ? p.placket.overlapCm : p.vent ? p.vent.finishedWidthCm : 0) : 0;
        g.appendChild(el("text", { "class": "cut-mark-label cut-mark-label-" + m.kind, x: lx, y: ly, "font-size": LABEL_CM, "data-cap": cap > 0 ? Math.max(LABEL_CM, cap * 0.8) : LABEL_CAP_CM, transform: "rotate(-90 " + lx + " " + ly + ")" }, uiText(m.label)));
      });
      if (p.placket && p.placket.facingWidthCm > 0) { var ex = (r.instMirrored ? -p.placket.cutX : p.placket.cutX) + 0.75 * sgn, ey =p.placket.topY + (p.placket.botY - p.placket.topY) * 0.46;
        g.appendChild(el("text", { "class": "cut-mark-label", x: ex, y: ey, "font-size": 0.78, transform: "rotate(-90 " + ex + " " + ey + ")" }, globalThis.t("cut.ui.facing-edge-outline"))); }
      (r.guides || []).forEach(function (gd) {   // 기본 표시선(자르지 않음): C.F · C.B · 가슴선 · 허리선 — 글자 위치는 인쇄·DXF 와 같은 모델 값
        if (gd.line) g.appendChild(el("path", { "class": "cut-guide cut-guide-" + gd.kind, "data-guide": gd.kind, d: "M" + gd.a.x + " " + gd.a.y + " L" + gd.b.x + " " + gd.b.y }));
        g.appendChild(el("text", { "class": "cut-guide-label cut-guide-label-" + gd.kind, "data-guide-label": gd.kind, x: gd.tx, y: gd.ty, "text-anchor": "middle", "font-size": gd.th }, gd.kind === "bust" || gd.kind === "waist" ? uiText(gd.ko) : gd.text));
      });
      var bb = r.bbox, cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2, fs = Math.max(1.2, Math.min(2.4, (bb.maxX - bb.minX) / 9)), qq = (Q.inst && Q.inst[pid]) || Q.pieces[pid];
      var plEl = el("text", { "class": "cut-piece-label", x: cx, y: cy, "font-size": fs }, uiText(plabel) + (qq && qq.qty ? " ×" + qq.qty : "")); g.appendChild(plEl);
      g.appendChild(el("text", { "class": "cut-piece-size", x: cx, y: cy + fs * 1.15, "font-size": fs * 0.72 }, fmt(p.widthCm) + " × " + fmt(p.heightCm) + " cm" + (r.unfolded ? globalThis.t("cut.ui.size-half", { w: fmt(bb.maxX - bb.minX) }) : "")));
      r.notches.forEach(function (n) {
        if (n.to) g.appendChild(el("path", { "class": "cut-notch", "data-notch": n.id, d: "M" + n.from.x + " " + n.from.y + " L" + n.to.x + " " + n.to.y }));
        else if (n.from) g.appendChild(el("circle", { "class": "cut-notch-dot", "data-notch": n.id, cx: n.from.x, cy: n.from.y, r: 0.25 }));
        if (view.newNotch && n.id === view.newNotch && n.from) g.appendChild(el("circle", { "class": "cut-notch-new", "data-notch-new": n.id, cx: n.from.x, cy: n.from.y, r: 0.9 }));   // 방금 추가한 너치(표시 전용 · 2026-11-24)
      });
      (r.heldNotches || []).forEach(function (n) { if (!n.at) return; var hc = el("circle", { "class": "cut-notch-held", "data-notch-held": n.id, cx: n.at.x, cy: n.at.y, r: 0.35 }); hc.appendChild(el("title", {}, globalThis.t("cut.ui.held-title", { why: n.why }))); g.appendChild(hc); });
      var gr = view.grain && view.grain.pieces[pid];
      if (gr && gr.ok) {   // 식서: 양끝 화살표 하나(펼친 조각에도 하나) · 끌어서 옮김
        var gattrs = { "class": "cut-grain" + (gr.explicitAngle || gr.explicitAt ? " is-explicit" : "") + (gr.held ? " is-held" : "") }; if (!r.instMirrored) gattrs["data-grain"] = p.id;   // 거울 쪽은 표시만(끌기는 원본 쪽 — 같은 설정이 반사되어 따라온다)
        var gg = el("g", gattrs);
        gg.appendChild(el("path", { "class": "cut-grain-line", d: grainD(gr.from, gr.to) }));
        if (!r.instMirrored) gg.appendChild(el("path", { "class": "cut-grain-hit", d: "M" + gr.from.x + " " + gr.from.y + " L" + gr.to.x + " " + gr.to.y }));
        g.appendChild(gg);
      }
      var sm = view.seam && view.seam.pieces[p.id];
      r.edges.forEach(function (e) {   // 변: 골선 표시 · 선택 강조 · 누르는 자리(반사 쪽도 같은 변 id → 같은 설정)
        var se = sm && sm.edges.filter(function (x) { return x.id === e.id; })[0], on = view.edge && view.edge.piece === p.id && view.edge.id === e.id;
        e.parts.forEach(function (segs, pi) {
          var ed = pathD(segs);
          if (se && se.kind === "fold") { g.appendChild(el("path", { "class": "cut-edge-fold" + (r.unfolded ? " is-inner" : ""), d: ed }));
            var a = segs[0].from, z = segs[segs.length - 1].to, mx = (a.x + z.x) / 2, my = (a.y + z.y) / 2, vert = Math.abs(a.x - z.x) < Math.abs(a.y - z.y);
            g.appendChild(el("text", { "class": "cut-mark-label cut-edge-fold-label", x: mx, y: my, "font-size": LABEL_CM, "data-cap": LABEL_CAP_CM, transform: vert ? "rotate(-90 " + mx + " " + my + ") translate(0 -0.3)" : "translate(0 -0.3)" }, r.unfolded ? globalThis.t("cut.ui.fold-open-center") : globalThis.t("cut.ui.fold-line"))); }
          if (on) g.appendChild(el("path", { "class": "cut-edge-sel", d: ed }));
          var hitAttrs = { "class": "cut-edge-hit", "data-edge": e.id, d: ed }; if (pi === 1 || r.instMirrored) hitAttrs["data-mirrored"] = "1";   // 반사 쪽 경로 표시(원래 쪽 판별은 이것으로만)
          g.appendChild(el("path", hitAttrs));
          if (view.showWidths && se) {   // ⑤ 구간별 실제 적용 시접을 한꺼번에: 골선 0 · 직접 지정 값에는 * · 나머지 = 기본값
            var wch = segs.filter(function (s) { return s.kind === "cubic" || Math.hypot(s.to.x - s.from.x, s.to.y - s.from.y) > 1e-9; }), wlen = chainLen(wch), wm = wlen > 0 ? pointAtArc(wch, wlen / 2) : null;
            if (wm) g.appendChild(el("text", { "class": "cut-width-label" + (se.kind === "fold" ? " is-fold" : se.explicit ? " is-explicit" : ""), x: wm.pt.x, y: wm.pt.y, "font-size": LABEL_CM, "data-cap": LABEL_CAP_CM, "data-edge-w": e.id }, (se.kind === "fold" ? globalThis.t("cut.ui.fold-zero") : c2s(se.widthCm)) + (se.explicit && se.kind !== "fold" ? "*" : "")));
          }
        });
      });
      svg.appendChild(g); fitPieceLabel(plEl, bb.maxX - bb.minX, fs);
    });
    var by = view.layout.height + 6, sb = el("g", { "class": "cut-scale" });
    sb.appendChild(el("path", { d: "M0 " + by + " L10 " + by + " M0 " + (by - 0.6) + " L0 " + (by + 0.6) + " M10 " + (by - 0.6) + " L10 " + (by + 0.6) }));
    sb.appendChild(el("text", { x: 11, y: by + 0.5, "font-size": 1.6 }, globalThis.t("cut.ui.scale") + (view.layout.blAligned ? globalThis.t("cut.ui.scale-bl") : "")));
    svg.appendChild(sb);
    sizeLabels();
  }

  // 식서 화살표 경로: 가운데 선 + 양 끝 화살촉(조각 좌표 cm)
  function grainD(a, b) {
    var L = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / L, uy = (b.y - a.y) / L, h = Math.min(0.8, L * 0.25), w = h * 0.35;   // 화살촉 반폭 ≤ 0.28 < 옆 여백 0.3
    var head = function (t, sx) { return "M" + (t.x - sx * ux * h - uy * w) + " " + (t.y - sx * uy * h + ux * w) + " L" + t.x + " " + t.y + " L" + (t.x - sx * ux * h + uy * w) + " " + (t.y - sx * uy * h - ux * w); };
    return "M" + a.x + " " + a.y + " L" + b.x + " " + b.y + " " + head(b, 1) + " " + head(a, -1);
  }
  function grainMsg(r, okMsg, pid) { if (!r.ok && pid) view.itemErr = { pid: pid, text: globalThis.t("note.cut-prep.grain-msg-1", { reason: r.reason }) }; var t = r.ok ? okMsg : globalThis.t("note.cut-prep.grain-msg-1", { reason: r.reason }); reseam(t); setNote(i18n.msg("note.cut-prep.set-note-2", { msg: t })); }
  // 각도 칸에서 고칠 수 없는 값(빈칸 · 숫자 아님 · 범위 밖 · 그 각도로 안 들어감) = 저장 설정·자리·hash 를 건드리지 않고 칸 옆에 이유를 적는다.
  //   칸에 친 글자는 그대로 둔다(고쳐 쓸 수 있게) — 저장·화면·인쇄·DXF 는 지금 값을 계속 쓴다는 것을 함께 적는다. 기본으로 돌리기는 «기본값» 단추만.
  function grainInputError(input, pid, reason) {
    var gq = view.grain && view.grain.pieces[pid], tail = globalThis.t("cut.ui.grain-err-tail");
    var now = !gq ? globalThis.t("cut.ui.grain-err-now-none") : gq.held ? globalThis.t("cut.ui.grain-err-now-held", { how: gq.tempDefault && gq.angleDeg != null ? globalThis.t("cut.ui.grain-err-temp", { deg: gq.angleDeg }) : globalThis.t("cut.ui.grain-err-noline") })
      : gq.angleDeg == null ? globalThis.t("cut.ui.grain-err-now-undecided") : globalThis.t("cut.ui.grain-err-now-keep", { deg: gq.angleDeg, kind: gq.explicitAngle ? globalThis.t("cut.ui.set-by-user") : globalThis.t("cut.ui.default") });
    var msg = globalThis.t("cut.ui.grain-err", { reason: reason, now: now, tail: tail });
    if (input) { input.setAttribute("aria-invalid", "true"); var row = input.closest(".ci-grain"), sp = row && row.querySelector(".ci-grain-err");
      if (row && !sp) { sp = document.createElement("span"); sp.className = "ci-grain-err"; sp.setAttribute("role", "alert"); row.appendChild(sp); }
      if (sp) sp.textContent = msg; }
    setNote(globalThis.t("cut.ui.grain-note", { msg: msg }));
    return { ok: false, reason: reason };
  }
  // 수량 거부: 마지막 유효 수량을 칸에 되돌리고 이유를 그 칸 바로 아래에(다시 그리지 않음 · 저장값 그대로)
  function qtyInputError(input, pid, reason) {
    var q = view.qty && view.qty.pieces[pid], now = q && q.qty != null ? q.qty : null, row = input.closest(".ci-qty"), sp = row && row.querySelector(".ci-qty-err");
    var msg = globalThis.t("cut.ui.qty-err", { reason: reason, now: now == null ? globalThis.t("cut.ui.setup-unset") : globalThis.t("cut.ui.setup-qty", { n: now }) });
    input.value = now == null ? "" : String(now);
    if (row && !sp) { sp = document.createElement("span"); sp.className = "ci-qty-err"; sp.id = "cutQtyErr-" + pid; sp.setAttribute("role", "alert"); row.insertBefore(sp, row.children[1] || null); }
    if (sp) { sp.textContent = msg; input.setAttribute("aria-describedby", sp.id); }
  }
  function grainAngle(pid, v, input) {
    var r = setGrain(pid, { angleDeg: v }, view.proj), moved = false;
    if (!r.ok && v !== null && typeof v === "number" && Number.isFinite(v) && view.grain && view.grain.pieces[pid] && view.grain.pieces[pid].explicitAt) { var r2 = setGrain(pid, { angleDeg: v, at: null }, view.proj); if (r2.ok) { r = r2; moved = true; } }
    if (!r.ok && input) return grainInputError(input, pid, r.reason);   // 칸에서 친 값이 안 맞으면 칸을 그대로 두고 이유만(다시 그려 지우지 않음)
    grainMsg(r, globalThis.t("cut.ui.grain-angle-changed") + (r.replacedHeld ? globalThis.t("cut.ui.grain-replaced-held") : "") + (moved ? globalThis.t("cut.ui.grain-moved-default") : "") + globalThis.t("cut.ui.save-tail"), pid);
    return r;
  }
  function li(cls, html) { var e = document.createElement("li"); if (cls) e.className = cls; e.innerHTML = html; return e; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  // 화면 표시 전용 이름 번역(2026-12-02 · 다국어 3-5): 조각·변·표시선·너치 이름과 수량 설명은 DXF·인쇄·저장(시접/너치 설정 label)과 같은
  //   한국어 값이라 모델에서는 그대로 둔다. 화면에 그릴 때만 사전 «cut.term.*» 의 ko 값을 지금 언어 값으로 바꾼다(통째로 같으면 그 값 ·
  //   아니면 두 글자 이상 이름을 긴 것부터 바꿔 «오른앞판(여밈·안단 포함)» 같은 조합도 옮긴다). ko 이거나 한국어가 없으면 그대로.
  var termCache = { lang: null, exact: null, list: null };
  function uiText(s) {
    var I = window.i18n, lang = I && I.lang ? I.lang() : "ko";
    if (lang === "ko" || typeof s !== "string" || !/[\uAC00-\uD7A3]/.test(s)) return s;
    if (termCache.lang !== lang) {
      var ko = (window.DOROBO_LOCALES || {}).ko || {}, exact = Object.create(null), list = [];
      for (var k in ko) if (k.indexOf("cut.term.") === 0 && typeof ko[k] === "string") { var v = I.t(k); if (v === ko[k]) continue; exact[ko[k]] = v; if (ko[k].length >= 2) list.push([ko[k], v]); }
      list.sort(function (a, b) { return b[0].length - a[0].length; });
      termCache = { lang: lang, exact: exact, list: list };
    }
    if (s === "카라") s = "칼라";   // 묶음·탭 이름의 옛 표기(ko 화면 글자는 그대로) — 사전에는 옛 표기를 두지 않는다(i18nKeysCheck §5)
    if (termCache.exact[s] != null) return termCache.exact[s];
    for (var i = 0; i < termCache.list.length && /[\uAC00-\uD7A3]/.test(s); i++) if (s.indexOf(termCache.list[i][0]) >= 0) s = s.split(termCache.list[i][0]).join(termCache.list[i][1]);
    return s;
  }
  var GROUP_LABEL = { bodice: "몸판", sleeve: "소매·커프스", collar: "카라", detail: "디테일" };

  // 합친 앞판 설명: 폭 전후 · 세 기준선 · 접힘 검산(숫자 그대로) · 목둘레 길이와 무관함
  function placketHtml(p) {
    var q = p.placket, f = q.fold, c2 = function (v) { return (Math.round(v * 100) / 100).toString(); }, t = "";
    t += "<span class=\"ci-pl\">" + globalThis.t("cut.ui.placket-desc", { o: c2(q.overlapCm), f: c2(q.facingWidthCm), w0: fmt(q.widthBeforeCm), w1: fmt(p.widthCm) }) + "</span>";
    t += "<span class=\"ci-legend\"><span class=\"lg-i\"><i class=\"lg lg-cf\"></i>" + globalThis.t("cut.ui.lg-cf") + "</span>" + (q.overlapCm > 0 && q.facingWidthCm > 0 ? "<span class=\"lg-i\"><i class=\"lg lg-fold\"></i>" + globalThis.t("cut.ui.lg-fold-edge") + "</span>" : "") + "<span class=\"lg-i\"><i class=\"lg lg-edge\"></i>" + (q.facingWidthCm > 0 ? globalThis.t("cut.ui.lg-facing-outline") : globalThis.t("cut.ui.lg-front-outline")) + "</span></span>";
    if (!f.applies) t += "<span class=\"ci-note\">" + globalThis.t("cut.ui.no-facing") + "</span>";
    else if (!f.ok) t += "<span class=\"ci-bad\">" + globalThis.t("cut.ui.fold-unverified", { reason: esc(f.reason || globalThis.t("cut.ui.cannot-measure")) }) + "</span>";
    else if (!f.trimmed) t += "<span class=\"ci-ok\">" + globalThis.t("cut.ui.fold-measured", { dev: c2(f.maxDevCm), n: f.checked }) + "</span>";
    else t += "<span class=\"ci-ok\">" + globalThis.t("cut.ui.fold-trimmed", { in: c2(f.insideCm), dev: c2(f.maxDevCm), n: f.checked }) + "</span>";
    t += "<span class=\"ci-note\">" + globalThis.t("cut.ui.placket-top-note") + "</span>";
    return t;
  }

  function ventHtml(p) {
    var q = p.vent, t = "";
    if (q.kind === "placket") {
      t += "<span class=\"ci-pl\">" + globalThis.t("cut.ui.vent-placket-desc", { w: c2s(q.finishedWidthCm), l: c2s(q.lengthCm), tip: c2s(q.tipCm), ow: c2s(q.openWidthCm) }) + "</span>";
      t += "<span class=\"ci-legend\"><span class=\"lg-i\"><i class=\"lg lg-fold\"></i>" + globalThis.t("cut.term.fold-line") + "</span><span class=\"lg-i\"><i class=\"lg lg-edge\"></i>" + globalThis.t("cut.ui.lg-outline-finished") + "</span></span>";
      t += "<span class=\"ci-ok\">" + globalThis.t("cut.ui.vent-fold-check") + "</span>";
      t += "<span class=\"ci-note\">" + globalThis.t("cut.ui.vent-slit-note", { slit: c2s(q.slitCm), box: c2s(q.boxCm) }) + "</span>";
    } else {
      t += "<span class=\"ci-pl\">" + globalThis.t("cut.ui.vent-bias-desc", { w: c2s(q.finishedWidthCm), ow: c2s(q.openWidthCm), l: c2s(q.lengthCm) }) + "</span>";
      t += "<span class=\"ci-legend\"><span class=\"lg-i\"><i class=\"lg lg-fold\"></i>" + globalThis.t("cut.term.fold-line") + "</span><span class=\"lg-i\"><i class=\"lg lg-edge\"></i>" + globalThis.t("cut.ui.lg-outline-finished") + "</span></span>";
      t += "<span class=\"ci-note\">" + globalThis.t("cut.ui.vent-bias-note") + "</span>";
    }
    return t;
  }

  function seamHtml(p) {
    var sm = view.seam && view.seam.pieces[p.id]; if (!sm) return "";
    var ex = sm.edges.filter(function (e) { return e.explicit; }).length, t = "";
    if (sm.ok) t += "<span class=\"ci-ok\">" + globalThis.t("cut.ui.seam-done", { how: ex ? globalThis.t("cut.ui.seam-done-user", { n: ex }) : globalThis.t("cut.ui.seam-done-default") }) + "</span>";
    else t += "<span class=\"ci-bad\">" + globalThis.t("cut.ui.seam-incomplete") + esc(sm.refusals.map(function (r) { var nm = r.edgeIds.map(function (id) { var e = sm.edges.filter(function (x) { return x.id === id; })[0]; return e ? uiText(e.name) : id; }).join("·"); return (nm ? nm + ": " : "") + r.reason; }).join(" / ")) + "</span>";
    if (sm.edges.length === 1 && sm.edges[0].whole) t += "<span class=\"ci-note\">" + esc(sm.edges[0].wholeReason) + globalThis.t("cut.ui.whole-one-value") + "</span>";
    if (sm.notches && sm.notches.length) t += "<span class=\"ci-notch\">" + globalThis.t("cut.ui.notch-count", { n: sm.notches.length }) + esc(sm.notches.map(function (n) { return uiText(n.name) + (n.held ? globalThis.t("cut.ui.held-paren") : n.to ? "" : globalThis.t("cut.ui.no-cut-line")); }).join(" · ")) + "</span>";
    sm.notches.filter(function (n) { return n.held; }).forEach(function (n) { t += "<span class=\"ci-bad\">" + esc(globalThis.t("cut.ui.notch-held", { name: uiText(n.name), why: n.heldWhy })) + "</span>"; });
    // 실제 출력 너치(화면·인쇄·DXF 가 읽는 같은 표시 모델) 수·길이 + 막힌 이유 — 2026-11-28
    var dp = (view.disp && view.disp[p.id]) || (view.data ? displayOf(view.data, view.seam)[p.id] : null);
    if (dp) {
      var outN = (dp.notches || []).filter(function (n) { return !n.mirrored && n.to; }), dotN = (dp.notches || []).filter(function (n) { return !n.mirrored && !n.to && n.from; }).length, dN = outN.filter(function (n) { return n.dart; });
      var lens = {}; outN.forEach(function (n) { var L = c2s(r4(Math.hypot(n.to.x - n.from.x, n.to.y - n.from.y) * 10)) + "mm"; lens[L] = (lens[L] || 0) + 1; });
      t += "<span class=\"ci-notch\" data-notch-out=\"" + outN.length + "\">" + globalThis.t("cut.ui.out-notches", { n: outN.length }) + (outN.length ? globalThis.t("cut.ui.out-notches-i") + Object.keys(lens).map(function (k) { return k + " × " + lens[k]; }).join(" · ") + ")" : "") + (dotN ? globalThis.t("cut.ui.dot-marks", { n: dotN }) : "") + (dp.unfolded ? globalThis.t("cut.ui.half-basis") : "") + "</span>";
      if (dp.finalTrued) t += dN.length ? "<span class=\"ci-notch\" data-dart-notch=\"" + dN.length + "\">" + globalThis.t("cut.ui.dart-notches", { n: dN.length }) + dN.map(function (n) { return c2s(r4(n.lenCm * 10)) + "mm"; }).join(" · ") + "</span>" : "";
      (dp.dartWhy || []).forEach(function (w) { t += "<span class=\"ci-bad\" data-dart-notch-why=\"1\">" + esc(w) + "</span>"; });
    }
    var lockD = view.seam && view.seam.dartSpec && view.seam.dartSpec.state === "invalid";
    (sm.dartPlans || []).forEach(function (pl) {
      var tq = (sm.trued ? sm.trued.darts : []).filter(function (q) { return q.legs && pl.kind && q.edgeId === pl.edgeId; }), lq = sm.darts.filter(function (q) { return q.edgeId === pl.edgeId; })[0];
      if (!pl.kind) { t += "<span class=\"ci-note\">" + globalThis.t(pl.boundary === "armhole" ? "cut.ui.dart-fixed-down" : "cut.ui.dart-fixed-center") + "</span>"; return; }
      var opts = DART_MODES[pl.kind].map(function (m) { return "<option value=\"" + m + "\"" + (m === pl.mode ? " selected" : "") + ">" + esc(globalThis.t("cut.ui.dart-mode-" + m)) + "</option>"; }).join("");
      t += "<span class=\"ci-note ci-dart\"><label>" + globalThis.t(pl.kind === "ah" ? "cut.ui.dart-ah-finish" : pl.kind === "ss" ? "cut.ui.dart-ss-finish" : "cut.ui.dart-sh-finish") + " <select data-dart-mode=\"" + esc(p.id) + "\" data-dart-id=\"" + esc(pl.id) + "\"" + (lockD ? " disabled" : "") + ">" + opts + "</select></label>" +
        (pl.legacyProject ? " <em>" + globalThis.t("cut.ui.dart-legacy") + "</em>" : pl.explicit ? " <em>" + globalThis.t("cut.ui.dart-explicit") + "</em>" : " <em>" + globalThis.t("cut.ui.dart-default") + "</em>") +
        (pl.method === "extend-lower" ? globalThis.t("cut.ui.dart-extend-note") : "") + (pl.method === "chord" ? (function () { var tq0 = (sm.trued ? sm.trued.darts : []).filter(function (q) { return q.edgeId === pl.edgeId && q.method === "chord"; })[0]; return globalThis.t(pl.kind === "ss" ? "cut.ui.dart-chord-note-ss" : "cut.ui.dart-chord-note-1") + (tq0 && tq0.mouthShiftCm > 0.0005 ? globalThis.t("cut.ui.dart-chord-shift", { cm: c2s(r4(tq0.mouthShiftCm)) }) : "") + globalThis.t("cut.ui.dart-chord-note-2"); })() : "") + (pl.why ? " · " + esc(pl.why) : "") +
        (lq && lq.legMismatchCm > 0.005 ? globalThis.t("cut.ui.dart-leg-mismatch", { cm: c2s(lq.legMismatchCm) }) : "") + "</span>" +
        (pl.kind === "ss" && view.sideDartDone && view.sideDartDone.pid === p.id && view.sideDartDone.id === pl.id ? "<span class=\"ci-ok\" data-side-dart-done=\"" + esc(pl.id) + "\">" + esc(view.sideDartDone.text) + "</span>" : "");   // «옆선 다트 정리 적용» 완료 — 버튼이 있던 자리(방식 선택 칸 바로 옆)
    });
    if (p.sideDartPending && p.sideDartPending.length) p.sideDartPending.forEach(function (id) { t += "<span class=\"ci-note ci-dart\" data-side-dart-pending=\"" + esc(id) + "\">" + globalThis.t("cut.ui.side-dart-pending") + " <button type=\"button\" data-side-dart=\"" + esc(p.id) + "\" data-dart-id=\"" + esc(id) + "\"" + (lockD ? " disabled" : "") + ">" + globalThis.t("cut.ui.side-dart-apply") + "</button></span>"; });   // 예전에 저장한 Ⓣ 파일 — 명시 적용만(master 확정 2026-12-16)
    if (lockD) t += "<span class=\"ci-bad\">" + globalThis.t("cut.ui.dart-spec-bad") + esc(view.seam.dartSpec.reason) + "</span>";
    return t;
  }
  // ── 조각 목록(DOROBO-INSPECTOR-CUT-01 · 표시 전용): 접힌 줄 = 이름 · 확인할 것 · 식서·수량·쌍·골선·시접. 나머지는 «상세·설정» 안.
  function isMore(pid) { return pid in view.more ? view.more[pid] : view.sel === pid; }
  function flagsOf(p, qq, gq) {   // 이미 계산된 값만 읽는다(판정 없음). 이유 전문은 상세 안 · 검사 실패 이유는 접힌 줄에
    var o = [], add = function (k, x) { o.push(globalThis.t("cut.ui.flag-" + k, x)); }; if (!p.check.ok) { add("failed"); return o; }
    var sm = view.seam && view.seam.pieces[p.id], dp = view.disp && view.disp[p.id], held = sm ? (sm.notches || []).filter(function (n) { return n.held; }).length : 0;
    if (sm && !sm.ok) add("seam");
    if (qq && qq.qty == null) add("qty");
    if (gq) { if (gq.held) add("grain-held"); else if (gq.angleDeg == null) add("grain-none"); else if (!gq.ok) add("grain-unfit"); }
    if (held) add("notch-held", { n: held });
    if (dp && (dp.dartWhy || []).length) add("dart");
    if (p.sideDartPending && p.sideDartPending.length) add("dart-pending");
    return o;
  }
  function syncChecks() {   // 상단 건수 = 출력 사전 점검(cutPrint.preflight) 결과 그대로
    var c = $("cutChecks"), PR = W().cutPrint, pf = view.data && view.data.state === "ready" && PR && PR.preflight ? PR.preflight(view.proj) : null;
    if (c) { c.hidden = !pf;
      if (pf) { var a = pf.attention.length, w = pf.warnings.length, s = [pf.ok ? globalThis.t("cut.ui.check-ready") : globalThis.t("cut.ui.check-blocked", { n: pf.blockers.length })];
        if (a) s.push(globalThis.t("cut.ui.check-attn", { n: a })); if (w) s.push(globalThis.t("cut.ui.check-warn", { n: w }));
        c.textContent = s.join(" · "); c.dataset.state = !pf.ok ? "blocked" : a || w ? "warn" : "ok"; } }
    return pf;
  }
  function syncItems(pid) {   // 선택 표시·상세 열림을 다시 그리지 않고 맞춘다. pid 를 주면 그 조각을 목록에서 보이게 한다
    var box = $("cutList"); if (!box) return;
    box.querySelectorAll(".cut-item-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.piece === view.sel)); });
    box.querySelectorAll("details[data-more]").forEach(function (m) { m.open = isMore(m.dataset.more); });
    var b0 = pid && box.querySelector(".cut-item-btn[data-piece=\"" + pid + "\"]"), it = b0 && b0.closest(".cut-item"), side = box.closest(".cut-side"); if (!it || !side) return;
    var r = it.getBoundingClientRect(), s = side.getBoundingClientRect();
    if (r.top < s.top || r.bottom > s.bottom) side.scrollTop += r.top - s.top - 8;
  }
  function drawList() {
    var box = $("cutList"), st = $("cutStatus"), msg = $("cutBlocked"), d = view.data; if (!box || !d) return;
    box.innerHTML = "";
    var pf = syncChecks();
    if (d.state !== "ready") {
      if (st) { st.textContent = globalThis.t(d.state === "changed" ? "cut.ui.status-changed" : "cut.ui.status-not-ready"); st.dataset.state = "blocked"; }
      if (msg) {
        msg.hidden = false;
        $("cutBlockedText").textContent = d.reason + (view.notice ? " · " + view.notice : "");
        var b = $("btnCutReturnTo");
        if (b) { b.hidden = !d.returnTab; b.textContent = d.returnTab ? globalThis.t("cut.ui.return-to", { tab: uiText(TAB_LABEL[d.returnTab]) }) : ""; }
      }
      return;
    }
    if (msg) msg.hidden = true;
    if (st) { st.textContent = d.failedPieces ? globalThis.t("cut.ui.status-failed", { n: d.failedPieces }) : globalThis.t("cut.ui.status-pieces", { n: view.disp ? Object.keys(view.disp).length : d.pieces.length }) + (view.seam && view.seam.state === "ready" ? globalThis.t("cut.ui.status-seams", { done: view.seam.done, total: view.seam.total }) : "");
      // 도안 = 화면에 보이는 조각(앞판 좌우 포함) · 시접 N/M종 = 검사 단위(저장 조각 종류)
      st.dataset.state = d.failedPieces || (view.seam && view.seam.done < view.seam.total) ? "warn" : "ok";
    }
    if (st) view.baseStatus = st.textContent;
    if (pf && pf.blockers.length) {   // 누락 조각을 포함한 출력 막힘 = 목록 맨 위 · 사유 전문
      box.appendChild(li("cut-list-h", globalThis.t("cut.ui.check-blocked", { n: pf.blockers.length })));
      pf.blockers.forEach(function (s) { box.appendChild(li("cut-miss is-block", esc(uiText(s)))); });
    }
    ["bodice", "sleeve", "collar", "detail"].forEach(function (gk) {
      var ps = orderOf(d.pieces.filter(function (p) { return p.group === gk; })); if (!ps.length) return;
      var h = document.createElement("li"); h.className = "cut-list-h"; h.textContent = uiText(GROUP_LABEL[gk]); box.appendChild(h);
      ps.forEach(function (p) {
        var item = li("cut-item", "");
        var btn = document.createElement("button"); btn.type = "button"; btn.className = "cut-item-btn"; btn.dataset.piece = p.id;
        btn.setAttribute("aria-pressed", String(view.sel === p.id));
        var qq = view.qty && view.qty.pieces[p.id], gq = view.grain && view.grain.pieces[p.id];
        btn.innerHTML = "<span class=\"ci-top\"><span class=\"ci-name\">" + esc(uiText(p.label)) + "</span>" + flagsOf(p, qq, gq).map(function (f) { return "<span class=\"ci-flag\">" + esc(f) + "</span>"; }).join("") + "</span>" +
          (p.check.ok ? "" : "<span class=\"ci-bad\">" + globalThis.t("cut.ui.display-held") + esc(p.check.reason) + "</span>");
        var info = !p.check.ok ? "" : ("<span class=\"ci-size\">" + fmt(p.widthCm) + " × " + fmt(p.heightCm) + globalThis.t("cut.ui.perimeter", { cm: fmt(p.perimeterCm) }) + "</span>" +
            "<span class=\"ci-ok\">" + globalThis.t("cut.ui.check-ok") + "</span>") +
          (p.note ? "<span class=\"ci-note\">" + esc(p.note) + "</span>" : "") + (p.placket ? placketHtml(p) : "") + (p.vent ? ventHtml(p) : "") + seamHtml(p);
        if (!p.check.ok) btn.disabled = true;
        if (p.check.ok) {   // 모든 조각: 식서·수량 지정값/미정을 접힌 줄에서 바로(입력·저장은 상세 안 기존 칸 그대로)
          var gSet = !!(gq && gq.angleDeg != null), qSet = !!(qq && qq.qty != null), su = document.createElement("span"); su.className = "ci-setup";
          su.dataset.setup = p.id; su.dataset.grain = gSet ? "set" : "unset"; su.dataset.qty = qSet ? "set" : "unset";
          su.textContent = globalThis.t("cut.ui.setup-summary", { grain: gSet ? gq.angleDeg + "°" : globalThis.t("cut.ui.setup-unset"), qty: !qSet ? globalThis.t("cut.ui.setup-unset") : qq.paired ? globalThis.t("cut.ui.setup-pair") : globalThis.t("cut.ui.setup-qty", { n: qq.qty }) }) +
            (qq && qq.folded ? " · " + globalThis.t("cut.ui.setup-fold") : "") + (view.seam && view.seam.pieces[p.id] && view.seam.pieces[p.id].ok ? " · " + globalThis.t("cut.ui.setup-seam-ok") : "");
          btn.appendChild(su);
        }
        item.appendChild(btn);
        var more = null, inner = null;
        if (p.check.ok) {
          more = document.createElement("details"); more.className = "ci-more"; more.dataset.more = p.id; more.open = isMore(p.id);
          var ms = document.createElement("summary"); ms.textContent = globalThis.t("cut.ui.more"); ms.setAttribute("aria-label", globalThis.t("cut.ui.more-aria", { label: uiText(p.label) })); more.appendChild(ms);
          inner = document.createElement("div"); inner.className = "ci-body"; more.appendChild(inner); item.appendChild(more);
          if (view.itemErr && view.itemErr.pid === p.id) { var ie = document.createElement("span"); ie.className = "ci-bad"; ie.setAttribute("role", "alert"); ie.textContent = view.itemErr.text; inner.appendChild(ie); }
        }
        if (qq && inner) {   // 재단 수량(버튼 밖 · 입력은 목록 위임 리스너가 받는다)
          var qd = document.createElement("div"); qd.className = "ci-qty";
          qd.innerHTML = "<label>" + globalThis.t("cut.ui.qty-label") + " <input type=\"number\" inputmode=\"numeric\" min=\"1\" max=\"99\" step=\"1\" data-qty=\"" + esc(p.id) + "\" value=\"" + (qq.qty == null ? "" : qq.qty) + "\"" + (view.qty.state === "invalid" ? " disabled" : "") + "> " + globalThis.t("cut.ui.qty-unit") + "</label>" +
            "<span class=\"ci-qty-how\">" + esc(uiText(qq.how || "")) + (qq.explicit ? globalThis.t("cut.ui.qty-explicit", { def: qq.def == null ? globalThis.t("cut.ui.none") : qq.def }) : qq.def == null ? globalThis.t("cut.ui.qty-no-default") : globalThis.t("cut.ui.qty-is-default")) + "</span>" +
            (qq.explicit ? "<button type=\"button\" class=\"btn ci-qty-reset\" data-qty-reset=\"" + esc(p.id) + "\">" + globalThis.t("cut.ui.default-btn") + "</button>" : "");
          inner.appendChild(qd);
        }
        if (gq && inner) {   // 식서(올 방향) — 각도는 여기서, 자리는 화면의 화살표를 끌어서
          var glock = view.grain.state === "invalid" ? " disabled" : "", gd = document.createElement("div"); gd.className = "ci-qty ci-grain";
          var gheld = gq.held ? globalThis.t("cut.ui.grain-held", { why: gq.heldWhy, what: (gq.heldAngleDeg == null ? "" : globalThis.t("cut.ui.grain-held-angle", { deg: gq.heldAngleDeg })) + (gq.heldAngleDeg != null && gq.heldAt ? " · " : "") + (gq.heldAt ? globalThis.t("cut.ui.grain-held-at") : "") }) + (gq.tempDefault ? globalThis.t("cut.ui.grain-temp") : "") : "";
          var gst = gheld + (gq.angleDeg == null ? globalThis.t("cut.ui.grain-undecided", { why: gq.why || globalThis.t("cut.ui.set-by-user") }) : !gq.ok ? globalThis.t("cut.ui.grain-not-shown", { why: gq.why || "" }) : (gq.explicitAngle ? globalThis.t("cut.ui.grain-explicit", { def: gq.defAngleDeg == null ? globalThis.t("cut.ui.none") : gq.defAngleDeg + "°" }) : globalThis.t("cut.ui.grain-default-basis", { basis: uiText(gq.basis || "") })) + (gq.explicitAt ? globalThis.t("cut.ui.grain-at-moved") : "") + (gq.atStale ? globalThis.t("cut.ui.grain-at-stale") : "") + (gq.unfolded ? globalThis.t("cut.ui.grain-one-per-open") : ""));
          gd.innerHTML = "<label>" + globalThis.t("cut.ui.grain-label") + " <input type=\"number\" inputmode=\"decimal\" min=\"0\" max=\"180\" step=\"1\" data-grain-angle=\"" + esc(p.id) + "\" value=\"" + (gq.angleDeg == null ? "" : gq.angleDeg) + "\"" + glock + "> °</label>" +
            "<button type=\"button\" class=\"btn\" data-grain-set=\"90\" data-pid=\"" + esc(p.id) + "\"" + glock + ">" + globalThis.t("cut.ui.grain-vertical") + "</button><button type=\"button\" class=\"btn\" data-grain-set=\"0\" data-pid=\"" + esc(p.id) + "\"" + glock + ">" + globalThis.t("cut.ui.grain-horizontal") + "</button><button type=\"button\" class=\"btn\" data-grain-set=\"45\" data-pid=\"" + esc(p.id) + "\"" + glock + ">" + globalThis.t("cut.ui.grain-bias") + "</button>" +
            (gq.held ? "<button type=\"button\" class=\"btn\" data-grain-relink=\"" + esc(p.id) + "\"" + glock + ">" + globalThis.t("cut.ui.grain-relink-btn") + "</button>" : "") +
            (gq.held || gq.explicitAngle || gq.explicitAt ? "<button type=\"button\" class=\"btn ci-qty-reset\" data-grain-reset=\"" + esc(p.id) + "\"" + glock + ">" + globalThis.t("cut.ui.default-btn") + "</button>" : "") +
            "<span class=\"ci-qty-how\">" + esc(gst) + (gq.ok ? globalThis.t("cut.ui.grain-drag-hint") : "") + "</span>";
          inner.appendChild(gd);
        }
        if (inner) { var inf = document.createElement("div"); inf.className = "ci-info"; inf.innerHTML = info; inner.appendChild(inf); }
        box.appendChild(item);
      });
    });
    if (!pf && d.missing.length) {   // 사전 점검 모듈이 없을 때만(있으면 맨 위 «출력 막힘»에 이미 있다)
      box.appendChild(li("cut-list-h", globalThis.t("cut.ui.not-pieces")));
      d.missing.forEach(function (m) { box.appendChild(li("cut-miss", "<b>" + esc(uiText(m.label)) + "</b> " + esc(m.reason))); });
    }
    var sv = view.seam;
    if (sv && sv.spec.state === "invalid") box.appendChild(li("cut-miss", "<b>" + globalThis.t("cut.ui.seam-spec-bad") + "</b> " + esc(sv.spec.reason) + globalThis.t("cut.ui.seam-spec-bad-tail")));
    if (sv && sv.orphans.length) {
      box.appendChild(li("cut-list-h", globalThis.t("cut.ui.seam-orphans", { n: sv.orphans.length })));
      sv.orphans.forEach(function (o) { box.appendChild(li("cut-miss", "<b>" + esc(uiText(o.label)) + "</b> " + (o.kind === "fold" ? globalThis.t("cut.ui.fold-line") : (o.widthCm != null ? c2s(o.widthCm) + "cm" : "")) + " — " + esc(o.why) + globalThis.t("cut.ui.seam-orphan-tail"))); });
      var ob = li("cut-item", ""), bb = document.createElement("button"); bb.type = "button"; bb.className = "btn"; bb.dataset.act = "clear-orphans"; bb.textContent = globalThis.t("cut.ui.clear-orphans"); ob.appendChild(bb); box.appendChild(ob);
    }
    if (view.qty && view.qty.state === "invalid") box.appendChild(li("cut-miss", "<b>" + globalThis.t("cut.ui.qty-spec-bad") + "</b> " + esc(view.qty.reason) + globalThis.t("cut.ui.qty-spec-bad-tail")));
    if (view.qty && view.qty.stale.length) box.appendChild(li("cut-info", globalThis.t("cut.ui.qty-stale", { n: view.qty.stale.length, ids: esc(view.qty.stale.join(", ")) })));
    if (sv && sv.notchSpec && sv.notchSpec.state === "invalid") box.appendChild(li("cut-miss", "<b>" + globalThis.t("cut.ui.notch-spec-bad") + "</b> " + esc(sv.notchSpec.reason) + globalThis.t("cut.ui.notch-spec-bad-tail")));
    if (sv && sv.notchOrphans && sv.notchOrphans.length) {
      box.appendChild(li("cut-list-h", globalThis.t("cut.ui.notch-orphans", { n: sv.notchOrphans.length })));
      sv.notchOrphans.forEach(function (o) { var it2 = li("cut-miss", "<b>" + esc(uiText(o.label)) + " · " + esc(globalThis.t("cut.ui.notch-user-name", { n: o.id.slice(1) })) + "</b> " + globalThis.t("cut.ui.notch-orphan-at", { cm: c2s(o.atCm) }) + esc(o.why) + globalThis.t("cut.ui.notch-orphan-tail"));
        if (o.canReconnect) { var rb = document.createElement("button"); rb.type = "button"; rb.className = "btn"; rb.dataset.act = "nrecon"; rb.dataset.id = o.id; rb.textContent = globalThis.t("cut.ui.reconnect"); it2.appendChild(rb); }
        var db = document.createElement("button"); db.type = "button"; db.className = "btn"; db.dataset.act = "norph-del"; db.dataset.id = o.id; db.textContent = globalThis.t("cut.ui.erase"); it2.appendChild(db); box.appendChild(it2); });
    }
    var refs = [];   // 접힌 «참고»: 아직 만들지 않은 맞춤 표시 + 참고(막힘·주의가 아닌 설명)
    if (d.notches && d.notches.todo.length) {
      refs.push("<p class=\"cut-list-h\">" + globalThis.t("cut.ui.todo-head") + "</p>");
      d.notches.todo.forEach(function (t) { refs.push("<p class=\"cut-miss\"><b>" + esc(t.what) + "</b> " + esc(t.why) + "</p>"); });
    }
    var notes = d.info.concat(d.excluded.map(function (x) { return uiText(x.label) + ": " + x.reason; }));
    if (sv && sv.pairing && sv.pairing.all) {
      var pall = sv.pairing.all, act = Object.keys(pall).filter(function (k) { return pall[k].active; });
      if (act.length) notes.push(t("note.cut-prep.info-1", { kinds: act.map(pairKindName).join("·") }));
      Object.keys(pall).forEach(function (k) { if (!pall[k].active && pall[k].reason) notes.push(t("note.cut-prep.info-2", { kind: pairKindName(k), reason: pall[k].reason })); });
    }
    (d.pieces || []).forEach(function (p) {   // 단춧구멍(내부 봉제 표시 · 오른앞판에만): 나가는지 안 나가는지 사유와 함께
      if (!p.buttonholes) return;
      var pa = sv && sv.pairing && sv.pairing.all && sv.pairing.all[p.id], on = !!(pa && pa.active);
      notes.push(on ? t(pa.origSide === "R" ? "note.cut-prep.info-3" : "note.cut-prep.info-4", { n: p.buttonholes.count, mm: c2s(p.buttonholes.lengthCm * 10) })
        : pa && pa.reason ? t("note.cut-prep.info-6", { reason: pa.reason }) : t("note.cut-prep.info-5"));
    });
    (d.holeWhy || []).forEach(function (t) { notes.push(globalThis.t("note.cut-prep.hole-skipped", { reason: t })); });
    if (d.previewPartsIgnored) notes.push(t("note.cut-prep.note-4"));
    if (notes.length) { refs.push("<p class=\"cut-list-h\">" + globalThis.t("cut.ui.notes") + "</p>"); notes.forEach(function (t) { refs.push("<p class=\"cut-info\">" + esc(uiText(t)) + "</p>"); }); }
    if (refs.length) box.appendChild(li("cut-refs", "<details data-fold=\"refs\"" + (view.fold.refs ? " open" : "") + "><summary>" + globalThis.t("cut.ui.refs-count", { n: notes.length + (d.notches ? d.notches.todo.length : 0) }) + "</summary>" + refs.join("") + "</details>"));
    var src = $("cutSource");
    if (src) src.textContent = globalThis.t("cut.ui.source", { hash: d.resultHash }) + (d.sourceBlock.version != null ? globalThis.t("cut.ui.source-block", { v: d.sourceBlock.version }) : "") + globalThis.t("cut.ui.source-tail");
  }

  function select(id) {
    view.sel = (view.sel === id) ? null : id; if (view.sel && view.more[view.sel] === false) delete view.more[view.sel];
    var svg = $("cutCv");
    if (svg) svg.querySelectorAll(".cut-piece").forEach(function (g) { g.classList.toggle("is-sel", g.getAttribute("data-piece") === view.sel); });
    syncItems(view.sel);
    syncFitSel();
  }

  function curEdge() {
    var ed = view.edge, d = view.data, sv = view.seam; if (!ed || !d || d.state !== "ready" || !sv) return null;
    var p = d.pieces.filter(function (x) { return x.id === ed.piece; })[0], sm = sv.pieces[ed.piece]; if (!p || !sm) return null;
    var e = sm.edges.filter(function (x) { return x.id === ed.id; })[0]; return e ? { piece: p, sm: sm, e: e } : null;
  }
  function syncCard() {
    var card = $("cutSeamCard"); if (!card) return;
    var c = curEdge(); if (!c) { card.hidden = true; view.edge = null; return; }
    card.hidden = false;
    var e = c.e, kw = $("cutSeamKindWrap"), ks = $("cutSeamKind"), wi = $("cutSeamWidth"), ap = $("btnCutSeamApply"), locked = view.seam.spec.state === "invalid";
    $("cutSeamName").textContent = uiText(c.piece.label) + " · " + uiText(e.name);
    kw.hidden = !e.foldCapable; ks.value = e.kind;
    wi.value = e.kind === "fold" ? "0" : String(e.widthCm); wi.disabled = e.kind === "fold" || locked; ks.disabled = locked; ap.disabled = locked;
    card.dataset.kept = e.keptWidthCm != null ? String(e.keptWidthCm) : String(SEAM_DEFAULT_CM);
    var why = c.sm.refusals.filter(function (r) { return !r.edgeIds.length || r.edgeIds.indexOf(e.id) >= 0; }).map(function (r) { return r.reason; });
    var parts = [e.explicit ? globalThis.t("cut.ui.seam-explicit") : (e.kind === "fold" ? globalThis.t("cut.ui.seam-default-fold") : globalThis.t("cut.ui.seam-default-cm", { cm: c2s(e.widthCm) }))];
    if (e.whole) parts.push(e.wholeReason);
    if (why.length) parts.push(globalThis.t("cut.ui.seam-incomplete-why", { why: why.join(" / ") }));
    if (locked) parts.push(globalThis.t("cut.ui.seam-locked"));
    if (view.cardMsg) parts.push(view.cardMsg);
    $("cutSeamMsg").textContent = parts.join(" · ");
    var ni = $("cutNotchInfo"), all = (c.sm.notches || []).filter(function (n) { return n.edgeId === e.id; }), defs = all.filter(function (n) { return !n.user; }), users = all.filter(function (n) { return n.user; });
    var pe = c.piece.edges, k0 = pe.map(function (x) { return x.id; }).indexOf(e.id), endA = uiText(pe[(k0 - 1 + pe.length) % pe.length].name), endB = uiText(pe[(k0 + 1) % pe.length].name);
    if (ni) { ni.hidden = !defs.length; var line = function (n) {   // 재단선이 없거나 보류·좁은 시접인 너치의 사유는 바로 보이고, 정상 너치 설명만 접는다
      return globalThis.t("cut.ui.notch-default", { name: uiText(n.name), ref: uiText(n.ref) || globalThis.t("cut.ui.from-edge-start", { cm: c2s(n.atCm) }), a: endA, at: c2s(n.atCm), b: endB, bt: c2s(n.edgeLenCm - n.atCm) }) + (n.to ? globalThis.t("cut.ui.notch-inward", { cm: c2s(n.lenCm) }) + (n.narrow ? globalThis.t("cut.ui.notch-narrow-stop") : "") : " · " + n.why) +
        (n.pair ? globalThis.t("cut.ui.pair-prefix") + uiText(n.pair.a) + " ↔ " + uiText(n.pair.b) + (n.pair.diffCm != null ? " (" + (n.pair.diffText || globalThis.t("cut.ui.diff")) + " " + c2s(n.pair.diffCm) + ")" : "") : globalThis.t("cut.ui.no-pair")) + globalThis.t("cut.ui.basis-prefix") + uiText(n.basis);
    }, bad = defs.filter(function (n) { return !n.to || n.held || n.narrow; }), fine = defs.filter(function (n) { return bad.indexOf(n) < 0; });
      ni.innerHTML = esc(bad.map(line).join("\n")) + (fine.length ? "<details data-fold=\"defs\"" + (view.fold.defs ? " open" : "") + "><summary>" + globalThis.t("cut.ui.notch-defaults", { n: fine.length }) + "</summary>" + esc(fine.map(line).join("\n")) + "</details>" : ""); }
    var ne = $("cutNotchEdit");
    if (ne && ni && ne.parentNode === ni.parentNode && ne.nextElementSibling !== ni) ni.parentNode.insertBefore(ne, ni);   // «너치 추가»를 긴 기본 너치 설명보다 먼저 보이게(2026-11-24)
    if (ne) {
      var nlock = view.seam.notchSpec.state === "invalid", L = c.sm.edges && (function () { var f = c.piece.edges.filter(function (x) { return x.id === e.id; })[0]; return chainLen(sewnChain(c.piece, f)); })();
      var others = []; Object.keys(view.seam.pieces).forEach(function (pid) { (view.seam.pieces[pid].notches || []).forEach(function (n) { if (n.user) others.push(n); }); });
      var narrow = seamNarrow(e.widthCm), nTip = narrow ? narrowWhy(e.widthCm, e.kind) : "";   // 이 변의 좁은 시접 판정 — 한 번만 계산
      var mate = mateEdgeOf(view.data, c.piece.id, e.id), mf = view.mateFrom, mBack = !!(mate && mf && mf.piece === mate.piece && mf.id === mate.id);
      var isMate = function (o) { return !!mate && o.pieceId === mate.piece && o.edgeId === mate.id; }, mateName = mate ? uiText(mate.label) + " · " + uiText(mate.name) : "";
      var mh = mate ? "<div class=\"cne-mate\" data-mate=\"" + esc(mate.piece + "|" + mate.id) + "\"><button type=\"button\" class=\"btn\" data-act=\"mate\" data-piece=\"" + esc(mate.piece) + "\" data-edge=\"" + esc(mate.id) + "\"" + (mBack ? " data-back=\"1\"" : "") + ">" +
        esc(globalThis.t(mBack ? "cut.ui.mate-back" : "cut.ui.mate-go", { name: mateName })) + "</button>" +
        (users.length && !others.some(isMate) ? "<span class=\"cne-note\" data-mate-empty=\"1\">" + esc(globalThis.t("cut.ui.mate-empty", { name: mateName })) + "</span>" : "") + "</div>" : "";
      var h = mh + "<div class=\"cne-head\"><b>" + globalThis.t("cut.ui.user-notches") + "</b><button type=\"button\" class=\"btn\" data-act=\"nadd\" title=\"" + (narrow ? esc(nTip) : globalThis.t("cut.ui.notch-add-title")) + "\"" + (nlock || narrow ? " disabled aria-disabled=\"true\"" : "") + ">" + globalThis.t("cut.ui.notch-add") + "</button></div>";
      if (narrow) h += "<p class=\"cne-note\" data-notch-narrow=\"1\">" + esc(nTip) + globalThis.t("cut.ui.notch-narrow-block") + "</p><p class=\"cne-note\" data-notch-scope=\"1\">" + globalThis.t("cut.ui.notch-narrow-scope") + "</p>";
      if (nlock) h += "<p class=\"cne-note\">" + globalThis.t("cut.ui.notch-locked") + esc(view.seam.notchSpec.reason) + "</p>";
      users.forEach(function (n) {
        var cand = others.filter(function (o) { return o.id !== n.id && !(o.pieceId === n.pieceId && o.edgeId === n.edgeId); }), opt = function (o) { return "<option value=\"" + o.id + "\"" + (n.pairId === o.id ? " selected" : "") + ">" + esc(uiText(o.name) + " · " + uiText(o.side)) + "</option>"; };
        var mc = cand.filter(isMate), rest = cand.filter(function (o) { return !isMate(o); });   // 상대 이음선 후보를 먼저(묶음으로) — 나머지 후보도 그대로 고를 수 있다
        var opts = "<option value=\"\">" + globalThis.t("cut.ui.pair-none") + "</option>" + (mate && mc.length ? "<optgroup label=\"" + esc(globalThis.t("cut.ui.mate-group", { name: mateName })) + "\" data-mate-group=\"1\">" + mc.map(opt).join("") + "</optgroup>" + (rest.length ? "<optgroup label=\"" + esc(globalThis.t("cut.ui.other-group")) + "\">" + rest.map(opt).join("") + "</optgroup>" : "") : cand.map(opt).join(""));
        h += "<div class=\"cne-row\" data-id=\"" + n.id + "\"><b>" + esc(uiText(n.name)) + "</b><label>" + globalThis.t("cut.ui.from-end", { end: esc(endA) }) + " <input type=\"number\" inputmode=\"decimal\" step=\"0.1\" min=\"0\" max=\"" + r4(L) + "\" value=\"" + n.atCm + "\" data-act=\"nmove\"" + (nlock || narrow ? " disabled aria-disabled=\"true\"" + (narrow ? " title=\"" + esc(nTip) + "\"" : "") : "") + "> cm</label>" +
          "<span class=\"cne-note\">" + globalThis.t("cut.ui.from-end", { end: esc(endB) }) + " " + c2s(r4(L - n.atCm)) + " · " + (n.to ? globalThis.t("cut.ui.inward", { cm: c2s(n.lenCm) }) + (n.narrow ? globalThis.t("cut.ui.notch-narrow-stop") : "") : esc(n.why || "")) + "</span>" +
          "<label>" + globalThis.t("cut.ui.pair") + " <select data-act=\"npair\"" + (nlock ? " disabled" : "") + ">" + opts + "</select></label><button type=\"button\" class=\"btn\" data-act=\"ndel\"" + (nlock ? " disabled" : "") + ">" + globalThis.t("cut.ui.delete") + "</button>" +
          (n.pair ? "<span class=\"cne-note\">" + globalThis.t("cut.ui.pair-user-note", { a: esc(uiText(n.pair.a)), b: esc(uiText(n.pair.b)) }) + "</span>" : "") + "</div>";
      });
      var A = view.seam.armhole;
      if (A && A.ok && (e.id === "armhole" || e.id === "cap")) {
        var sp = A.split, inp = function (key, v, lab) { return "<label>" + lab + " <input type=\"number\" inputmode=\"decimal\" step=\"1\" min=\"0\" max=\"100\" value=\"" + v + "\" data-ek=\"" + key + "\"" + (nlock ? " disabled" : "") + ">%</label>"; };
        h += "<details class=\"cne-ease\" data-fold=\"ease\"" + (view.fold.ease ? " open" : "") + "><summary><b>" + globalThis.t("cut.ui.ease-title") + "</b> " + globalThis.t(A.book ? "cut.ui.ease-book" : "cut.ui.ease-user") + globalThis.t("cut.ui.ease-total", { cm: c2s(A.totalEaseCm) }) + "</summary><div class=\"cne-ease-body\">" +
          inp("b0", sp.back[0], globalThis.t("cut.ui.ease-b0")) + inp("b1", sp.back[1], globalThis.t("cut.ui.ease-b1")) + inp("b2", sp.back[2], globalThis.t("cut.ui.ease-b2")) + inp("f0", sp.front[0], globalThis.t("cut.ui.ease-f0")) + inp("f1", sp.front[1], globalThis.t("cut.ui.ease-f1")) + inp("f2", sp.front[2], globalThis.t("cut.ui.ease-f2")) +
          "<button type=\"button\" class=\"btn\" data-act=\"esave\"" + (nlock ? " disabled" : "") + ">" + globalThis.t("cut.ui.ease-apply") + "</button><button type=\"button\" class=\"btn\" data-act=\"ebook\"" + (nlock || A.book ? " disabled" : "") + ">" + globalThis.t("cut.ui.ease-book") + "</button>" +
          "<span class=\"cne-note\">" + globalThis.t("cut.ui.ease-note", { b: c2s(A.sides.back.midEaseCm), f: c2s(A.sides.front.midEaseCm) }) + "</span></div></details>";
      }
      ne.innerHTML = h; ne.hidden = false;
    }
    card.dataset.state = why.length || locked ? "warn" : "ok";
  }
  function notchAct(t) {
    var act = t.getAttribute("data-act"), row = t.closest(".cne-row"), id = row && row.getAttribute("data-id"), r = null, c = curEdge(); if (!c) return;
    if (act !== "nadd") view.newNotch = null;
    if (act === "nadd") {
      var ca = view.clickAt, at = ca && ca.piece === c.piece.id && ca.edge === c.e.id && ca.at != null ? ca.at : null;
      if (at == null) { var f = c.piece.edges.filter(function (x) { return x.id === c.e.id; })[0]; at = chainLen(sewnChain(c.piece, f)) / 2; }
      r = addNotch(c.piece.id, c.e.id, at, view.proj); view.newNotch = r.ok ? r.id : null;
      var pe0 = c.piece.edges, k1 = pe0.map(function (x) { return x.id; }).indexOf(c.e.id), endA0 = k1 >= 0 ? uiText(pe0[(k1 - 1 + pe0.length) % pe0.length].name) : "";
      reseam(r.ok ? globalThis.t("cut.ui.notch-added", { end: endA0, cm: c2s(r4(at)), where: globalThis.t(ca && ca.at != null && ca.piece === c.piece.id && ca.edge === c.e.id ? "cut.ui.notch-at-pressed" : "cut.ui.notch-at-middle") }) : globalThis.t("cut.ui.notch-not-added", { reason: r.reason })); return;
    }
    if (act === "mate") { var back = t.getAttribute("data-back") === "1", from = { piece: c.piece.id, id: c.e.id };
      selectEdge(t.getAttribute("data-piece"), t.getAttribute("data-edge"), { mateFrom: back ? null : from }); return; }
    if (act === "ndel") { r = removeNotch(id, view.proj); reseam(r.ok ? globalThis.t("cut.ui.notch-deleted") : globalThis.t("cut.ui.notch-not-deleted", { reason: r.reason })); return; }
    if (act === "nmove") { var v = t.value === "" ? NaN : Number(t.value); r = moveNotch(id, v, view.proj); reseam(r.ok ? globalThis.t("cut.ui.notch-moved") : globalThis.t("cut.ui.notch-not-moved", { reason: r.reason })); return; }
    if (act === "npair") { r = pairNotches(id, t.value || null, view.proj); reseam(r.ok ? (t.value ? globalThis.t("cut.ui.paired") : globalThis.t("cut.ui.unpaired")) : globalThis.t("cut.ui.pair-not-changed", { reason: r.reason })); return; }
    if (act === "ebook") { r = setEaseSplit(null, view.proj); reseam(r.ok ? globalThis.t("cut.ui.ease-booked") : globalThis.t("cut.ui.not-changed", { reason: r.reason })); return; }
    if (act === "esave") {
      var box = t.closest(".cne-ease"), val = function (k) { var x = box.querySelector("[data-ek=\"" + k + "\"]").value; return x === "" ? NaN : Number(x); };
      r = setEaseSplit({ back: [val("b0"), val("b1"), val("b2")], front: [val("f0"), val("f1"), val("f2")] }, view.proj);
      reseam(r.ok ? globalThis.t("cut.ui.ease-changed") : globalThis.t("cut.ui.ease-not-changed", { reason: r.reason })); return;
    }
  }
  function selectEdge(pid, eid, opt) {
    view.edge = { piece: pid, id: eid }; view.sel = pid; view.cardMsg = ""; view.manual = false; view.mateFrom = (opt && opt.mateFrom) || null;   // mateFrom = 상대 이음선 단추로 왔을 때 돌아갈 변
    if (view.more[pid] === false) delete view.more[pid];
    drawCanvas(); syncFitSel(); syncCard(); revealSel(); syncItems(pid);
  }
  // ── 선택 조각 보기 · 전체 보기로 돌아가기(누를 때만 · 자동으로 따라 움직이지 않음) ──
  function visArea() {
    var svg = $("cutCv"); if (!svg || !svg.getBoundingClientRect) return null;
    var r = svg.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return null;
    var vis = { left: Math.max(r.left, 0), top: Math.max(r.top, 0), right: Math.min(r.right, window.innerWidth || r.right), bottom: Math.min(r.bottom, window.innerHeight || r.bottom) };
    var card = $("cutSeamCard"); if (card && !card.hidden) { var cr = card.getBoundingClientRect(); if (cr.height > 0 && cr.left < vis.right && cr.right > vis.left && cr.top < vis.bottom && cr.bottom > vis.top) vis.bottom = Math.min(vis.bottom, cr.top); }
    return { rect: r, vis: vis };
  }
  function selBox(pid) {
    var r0 = view.disp && view.disp[pid], ids = r0 && r0.pair ? [pid, r0.pair.mirrorId] : [pid], b = null;   // 쌍으로 펼친 조각은 보이는 두 조각을 함께
    ids.forEach(function (id) {
      var r = view.disp && view.disp[id], pos = view.layout && view.layout.pos[id]; if (!r || !r.bbox || !pos) return;
      var c = { minX: r.bbox.minX + pos.dx, minY: r.bbox.minY + pos.dy, maxX: r.bbox.maxX + pos.dx, maxY: r.bbox.maxY + pos.dy };
      (r.heldNotches || []).forEach(function (n) { if (!n.at) return; c.minX = Math.min(c.minX, n.at.x + pos.dx - 0.4); c.maxX = Math.max(c.maxX, n.at.x + pos.dx + 0.4); c.minY = Math.min(c.minY, n.at.y + pos.dy - 0.4); c.maxY = Math.max(c.maxY, n.at.y + pos.dy + 0.4); });
      b = b ? { minX: Math.min(b.minX, c.minX), minY: Math.min(b.minY, c.minY), maxX: Math.max(b.maxX, c.maxX), maxY: Math.max(b.maxY, c.maxY) } : c;
    });
    return b;
  }
  function syncFitSel() {
    var b = $("btnCutFitSel"); if (!b) return;
    var d = view.data, p = view.sel && d && d.pieces ? d.pieces.filter(function (x) { return x.id === view.sel; })[0] : null, why = !view.sel ? t("err.cut-prep.sync-fit-sel-1") : !p ? t("err.cut-prep.sync-fit-sel-2") : !p.check.ok ? globalThis.t("cut.ui.fit-check-failed", { label: uiText(p.label) }) : null;
    b.disabled = !!why; if (why) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
    b.title = why || t("note.cut-prep.fit-sel-title", { label: uiText(p.label) });
    b.setAttribute("aria-label", why ? t("note.cut-prep.fit-sel-aria-1", { why: why }) : t("note.cut-prep.fit-sel-aria-2", { label: uiText(p.label) }));
  }
  function fitSel() {
    var d = view.data, p = view.sel && d && d.pieces ? d.pieces.filter(function (x) { return x.id === view.sel; })[0] : null;
    if (!p) { view.fitMsg = globalThis.t("cut.ui.fit-pick-first"); return { ok: false, reason: view.fitMsg }; }
    if (!p.check.ok) { view.fitMsg = t("err.cut-prep.fit-sel-1", { label: uiText(p.label) }); return { ok: false, reason: view.fitMsg }; }
    var a = visArea(), box = selBox(p.id); if (!a || !box) { view.fitMsg = globalThis.t("cut.ui.fit-no-area"); return { ok: false, reason: view.fitMsg }; }
    var r = pieceCam(box, a.rect, a.vis, { padPx: 16, minWcm: 8 }); if (r.why) { view.fitMsg = r.why; return { ok: false, reason: r.why }; }
    view.cam = r.cam; view.manual = true; applyCam(); view.fitMsg = globalThis.t("cut.ui.fit-msg", { label: uiText(p.label), max: r.limited ? globalThis.t("cut.ui.fit-max") : "" });
    var st = $("cutStatus"); if (st) st.textContent = view.fitMsg;
    return { ok: true, piece: p.id, limited: r.limited, cmPerPx: r.cmPerPx };
  }
  // 선택한 변(골 반사 쪽을 눌렀으면 그 반사 쪽)이 하단 카드에 가리면 화면을 최소한으로 옮긴다 — 배율 그대로, 이미 보이면 이동 0.
  //   부르는 곳: 변 선택 직후 1회 · 카드 크기가 바뀔 때(사용자가 그 뒤 끌기·핀치·휠·확대 버튼·맞춤을 하지 않았을 때만) 1회.
  //   매 그리기·끌기 중에는 부르지 않는다(따라다니지 않음).
  function revealSel() {
    syncAspect();
    var svg = $("cutCv"), card = $("cutSeamCard"), ed = view.edge, c = view.cam; if (!svg || !card || card.hidden || !ed || !c || !svg.getBoundingClientRect) return null;
    var r = svg.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return null;
    var vis = { left: Math.max(r.left, 0), top: Math.max(r.top, 0), right: Math.min(r.right, window.innerWidth || r.right), bottom: Math.min(r.bottom, window.innerHeight || r.bottom) };
    var cr = card.getBoundingClientRect();
    if (cr.height > 0 && cr.left < vis.right && cr.right > vis.left && cr.top < vis.bottom && cr.bottom > vis.top) vis.bottom = Math.min(vis.bottom, cr.top);
    var ca = view.clickAt && view.clickAt.piece === ed.piece && view.clickAt.edge === ed.id && view.clickAt.cm ? view.clickAt : null, box = null;
    svg.querySelectorAll(".cut-piece[data-piece=\"" + ed.piece + "\"] .cut-edge-hit[data-edge=\"" + ed.id + "\"]").forEach(function (h) {
      if (ca && (h.getAttribute("data-mirrored") === "1") !== !!ca.mirrored) return;   // 누른 쪽(원래/반사)만
      var b = h.getBoundingClientRect(); if (!(b.width > 0 || b.height > 0)) return;
      box = box ? { left: Math.min(box.left, b.left), top: Math.min(box.top, b.top), right: Math.max(box.right, b.right), bottom: Math.max(box.bottom, b.bottom) } : { left: b.left, top: b.top, right: b.right, bottom: b.bottom };
    });
    var pt = ca ? { x: r.left + (ca.cm.x - c.x) / c.w * r.width, y: r.top + (ca.cm.y - c.y) / c.h * r.height } : null;
    var sh = revealShift(box, pt, vis, 8);
    if (sh.dx || sh.dy) { view.cam = { x: c.x - sh.dx * c.w / r.width, y: c.y - sh.dy * c.h / r.height, w: c.w, h: c.h }; applyCam(); }
    view.lastReveal = { dx: sh.dx, dy: sh.dy, fits: sh.fits, n: (view.lastReveal ? view.lastReveal.n : 0) + (sh.dx || sh.dy ? 1 : 0) };
    return sh;
  }
  // 카드 내용이 바뀐 직후(시접 적용·너치 추가/이동/삭제·이즈 배분) 1회 — 사용자가 선택 뒤 직접 옮겼으면 하지 않는다.
  function cardChanged() { if (view.open && view.edge && !view.manual) revealSel(); }
  function clearEdge() { if (!view.edge) return; view.edge = null; view.mateFrom = null; view.cardMsg = ""; drawCanvas(); syncCard(); syncAspect(); }
  // 도면 칸의 가로세로비가 바뀌면(좁은 화면에서 카드·선 구분을 여닫음) 배율·가운데는 그대로 두고 보이는 높이만 맞춘다 — 안 맞추면 누른 자리와 실물 좌표가 어긋난다.
  function syncAspect() {
    var svg = $("cutCv"), c = view.cam; if (!svg || !c || !svg.getBoundingClientRect) return;
    var r = svg.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return;
    var h = c.w * r.height / r.width; if (Math.abs(h - c.h) <= c.h * 0.002) return;
    view.cam = { x: c.x, y: c.y + (c.h - h) / 2, w: c.w, h: h }; applyCam();
  }
  function refreshDisp() { if (view.data && view.data.state === "ready") { view.disp = displayOf(view.data, view.seam); view.qty = qtyOf(view.data, view.disp, view.proj); view.grain = grainOf(view.data, view.disp, view.proj); } }
  function reseam(msg) { var nd = derive(view.proj, true); if (nd.state === "ready" && nd.resultHash === view.data.resultHash) view.data = nd; view.seam = seamOf(view.data, view.proj); refreshDisp(); view.cardMsg = msg || ""; drawList(); drawCanvas(); syncCard(); syncFitSel(); cardChanged(); }
  function applyEdge() {
    var c = curEdge(); if (!c) return;
    var kind = c.e.foldCapable ? $("cutSeamKind").value : "seam", raw = $("cutSeamWidth").value, w = raw === "" ? NaN : Number(raw);
    var r = setEdge(view.edge.piece, view.edge.id, { kind: kind, widthCm: w }, view.proj);
    if (!r.ok) { view.cardMsg = globalThis.t("cut.ui.not-applied", { reason: r.reason }); syncCard(); cardChanged(); return; }
    reseam(globalThis.t("cut.ui.applied"));
  }
  function setOpenAttr(on) { if (on) document.documentElement.setAttribute("data-cut-view", "open"); else document.documentElement.removeAttribute("data-cut-view"); }
  function syncTabs() {
    if (typeof window.updateContextActions === "function") window.updateContextActions();   // 디자인 탭 aria-selected(ui.js 가 isOpen 을 읽는다)
    var t = $("stageCut"); if (t) t.setAttribute("aria-selected", String(view.open));
  }

  function openView() {
    var ui = window.projectSessionUI, un = ui && ui.unfinished ? ui.unfinished() : [];
    if (un.length) { setNote(i18n.msg("note.cut-prep.set-note-3", { item: un[0] })); return false; }
    if (stageNow() !== "design" && typeof window.setWorkspaceStage === "function") window.setWorkspaceStage("design");
    if (stageNow() !== "design") return false;
    var d = derive(null, true); if (d.state !== "ready") { setNote(i18n.msg("note.cut-prep.set-note-4", { reason: d.reason })); return false; }
    var DLT = window.designLineTool; if (DLT && DLT.getMode && DLT.getMode() !== "off" && DLT.setMode) DLT.setMode("off");
    view.open = true; view.proj = project(); view.data = d; view.notice = ""; view.sel = null; view.edge = null; view.cardMsg = ""; view.sideDartDone = null; view.more = {}; view.fold = {}; view.itemErr = null; view.seam = seamOf(d, view.proj);
    var sec = $("cutView"); if (sec) sec.hidden = false;
    setOpenAttr(true); syncTabs();
    refreshDisp(); drawList(); drawCanvas(); fit(); syncCard(); syncFitSel(); schedule();   // 안내 문구도 지금 상태로(이전 «다시 열어 닫음» 문구를 남기지 않음)
    return true;
  }
  function closeView() {
    if (!view.open) return;
    view.open = false; view.data = null; view.layout = null; view.proj = null; view.seam = null; view.edge = null;
    var card = $("cutSeamCard"); if (card) card.hidden = true; view.clickAt = null;
    var sec = $("cutView"); if (sec) sec.hidden = true;
    var svg = $("cutCv"); if (svg) while (svg.firstChild) svg.removeChild(svg.firstChild);
    setOpenAttr(false); syncTabs();
    if (typeof window.render === "function") window.render();
  }
  function returnTo(tab) {
    closeView();
    var b = tab && document.querySelector('[data-subtab-btn="' + tab + '"]');
    if (b && !b.disabled) b.click();
  }
  // 조각 하나로 확대(UI 파일럿 2 · 2026-12-04 · 검사 결과 배지가 부른다) — 기존 «선택 조각 보기»와 같은 동작을 밖에서 한 번에.
  //   닫혀 있으면 openView(거부되면 {ok:false, reason}) → 그 조각이 이미 선택돼 있지 않을 때만 select(같은 id 를 다시 부르면 해제되는 토글 함정)
  //   → 기존 «조각 보기» 단추를 누른다(확대는 그 단추 한 길로만 — cutLayoutCheck §6) → 단추가 받은 결과 그대로.
  //   읽기·화면 이동만: 저장·hash·완료본을 바꾸지 않는다. 쌍 조각(~m)은 기본 id 로(selBox 가 쌍을 함께 잡는다).
  function focusPiece(pid) {
    if (pid == null || pid === "") return { ok: false, reason: t("err.cut-prep.sync-fit-sel-2") };
    var id = baseOf(pid);
    if (!view.open && !openView()) { var nt = $("cutPrepNote"); return { ok: false, reason: (nt && (i18n.briefText ? i18n.briefText(nt) : nt.textContent)) || t("err.cut-prep.sync-fit-sel-2") }; }
    var d = view.data, has = d && d.pieces ? d.pieces.some(function (x) { return x.id === id; }) : false;
    if (!has) return { ok: false, reason: t("err.cut-prep.sync-fit-sel-2") };
    if (view.sel !== id) select(id);
    var b = $("btnCutFitSel"); if (!b) return { ok: false, reason: t("err.cut-prep.sync-fit-sel-2") };
    if (b.disabled) return { ok: false, reason: b.title || t("err.cut-prep.sync-fit-sel-2") };
    view.lastFit = null; b.click();
    return view.lastFit || { ok: false, reason: view.fitMsg || "" };
  }
  function setNote(t) { i18n.show($("cutPrepNote"), t); }
  function setBrief(short, long, tone) { var el = $("cutPrepNote"); if (i18n.brief) i18n.brief(el, short, long, tone); else i18n.show(el, long); }

  // 탭·안내 상태 갱신(디자인 갱신 신호마다 · trailing 150ms). 열린 재단 화면은 다시 파생해 즉시 무효화한다.
  var timer = null;
  function schedule() { if (timer) return; timer = setTimeout(tick, 150); }
  if (window.i18n && window.i18n.onChange) window.i18n.onChange(function () { relang(); schedule(); });   // 언어를 바꾸면 재단 준비 안내 줄과 열린 재단 화면을 다시 쓴다
  function relang() {   // 3-5(2026-12-02): 파생 결과의 안내 글자도 언어를 따르므로 같은 완료본을 다시 파생해 그린다 — 선택·카메라·저장값 그대로 · 일회성 안내(cardMsg·fitMsg)는 지운다
    if (!view.open || !view.proj) return;
    var nd = derive(view.proj, true); if (nd.state === "ready" && view.data && nd.resultHash === view.data.resultHash) view.data = nd;
    view.seam = seamOf(view.data, view.proj); view.cardMsg = ""; view.fitMsg = ""; view.sideDartDone = null; view.itemErr = null; refreshDisp(); drawList(); drawCanvas(); syncCard(); syncFitSel();
  }
  function tick() {
    timer = null;
    var DLT = window.designLineTool;
    if (DLT && DLT.isEditDragging && DLT.isEditDragging()) { timer = setTimeout(tick, 150); return; }
    var p = project(), t = $("stageCut");
    if (view.open && p !== view.proj) {   // 프로젝트 열기·교체 → 재단 화면은 저장되지 않으므로 닫고 알린다
      closeView(); view.notice = globalThis.t("cut.ui.reopened");
    }
    var d = p ? peek(p) : null;   // 탭·안내는 상태만 본다 — 조각 계산은 화면을 열 때와 열린 화면의 완료본이 바뀔 때만
    var ready = !!(d && d.state === "ready");
    if (t) {
      t.disabled = !ready; if (ready) t.removeAttribute("aria-disabled"); else t.setAttribute("aria-disabled", "true");
      t.title = ready ? globalThis.t("note.cut-prep.stage-cut-title") : (d ? d.reason : globalThis.t("err.cut-prep.tick-1"));
    }
    // 짧은 줄(DOROBO-OUTLINE-1222 3단계 · 표시 전용): «✓ 재단 가능» + «자세히»(기존 문장). 막힌 때는 사유·돌아갈 곳 전문이 짧은 줄(접힌 채로 읽힌다 · Design 완료 뒤에만 보임 = apple.css). i18n.brief 가 없으면 기존처럼 전문.
    if (p) setBrief(ready ? globalThis.t("note.brief.cut-ready") : globalThis.t("note.cut-prep.set-note-4", { reason: d.reason + (d.returnTab ? globalThis.t("note.cut-prep.return-tab", { tab: tabLabel(d.returnTab) }) : "") }),
      ready ? globalThis.t("err.cut-prep.tick-2", { v: view.notice ? " · " + view.notice : "" }) : "", ready ? "ok" : "warn");
    if (view.open) {
      var cur = view.data;
      if (!d || d.state !== "ready" || !cur || cur.resultHash !== d.resultHash) {
        view.data = (d && d.state === "ready") ? derive(p, true) : d; view.sel = null; view.edge = null; view.cardMsg = ""; view.sideDartDone = null; view.seam = (d && d.state === "ready") ? seamOf(view.data, p) : null;
        refreshDisp(); drawList(); drawCanvas(); syncCard(); syncFitSel(); if (d && d.state === "ready") fit(); }
    }
    syncTabs();
  }

  function bindView() {
    var t = $("stageCut"); if (!t) return;
    t.addEventListener("click", function () { if (!t.disabled) { if (view.open) return; openView(); } });
    document.querySelectorAll("[data-stage]").forEach(function (b) { b.addEventListener("click", function () { if (view.open) closeView(); }); });
    var on = function (id, fn) { var e = $(id); if (e) e.addEventListener("click", fn); };
    on("btnCutBack", function () { returnTo(null); });
    on("btnCutReturnTo", function () { returnTo(view.data && view.data.returnTab); });
    on("btnCutFit", function () { view.manual = true; fit(); var st = $("cutStatus"); if (st && view.fitMsg && view.baseStatus != null) st.textContent = view.baseStatus; view.fitMsg = ""; });
    on("btnCutFitSel", function () { var r = fitSel(); view.lastFit = r; if (!r.ok) { var st = $("cutStatus"); if (st) st.textContent = r.reason; } });
    on("btnCutWidths", function () {   // ⑤ 시접 폭 보기 전환(화면 표시만 — 저장·계산 없음)
      view.showWidths = !view.showWidths; var wb = $("btnCutWidths"); if (wb) { wb.setAttribute("aria-pressed", String(view.showWidths)); wb.classList.toggle("is-on", view.showWidths); }
      drawCanvas(); });
    on("btnCutZoomIn", function () { view.manual = true; zoom(1 / 1.25); });
    on("btnCutZoomOut", function () { view.manual = true; zoom(1.25); });
    var list = $("cutList");
    if (list) list.addEventListener("click", function (e) {
      var sm1 = e.target.closest("details[data-more] summary"); if (sm1) { var md = sm1.closest("details[data-more]"); view.more[md.dataset.more] = !md.open; return; }   // 상세 여닫기는 조각 선택과 따로(여닫기 자체는 브라우저 기본 동작)
      view.itemErr = null;
      var sdb = e.target.closest("button[data-side-dart]"); if (sdb && !sdb.disabled) { var sr = applySideDart(sdb.getAttribute("data-side-dart"), sdb.getAttribute("data-dart-id"), view.proj);
        view.sideDartDone = sr.ok ? { pid: sdb.getAttribute("data-side-dart"), id: sdb.getAttribute("data-dart-id"), text: globalThis.t("cut.ui.side-dart-done") + (sr.wasLegacyProject && sr.pinned ? " · " + globalThis.t("note.cut-prep.card-msg-2", { n: sr.pinned }) : globalThis.t("cut.ui.save-tail")) } : null;
        if (!sr.ok) view.itemErr = { pid: sdb.getAttribute("data-side-dart"), text: globalThis.t("note.cut-prep.card-msg-3", { reason: sr.reason }) };
        reseam(sr.ok ? (sr.wasLegacyProject && sr.pinned ? globalThis.t("note.cut-prep.card-msg-2", { n: sr.pinned }) : globalThis.t("note.cut-prep.side-dart-applied")) : globalThis.t("note.cut-prep.card-msg-3", { reason: sr.reason })); if (!sr.ok) setNote(i18n.msg("note.cut-prep.set-note-5", { reason: sr.reason })); return; }
      var o = e.target.closest("[data-act=\"clear-orphans\"]"); if (o) { var cr = clearOrphans(view.proj); reseam(cr.ok ? "" : ""); return; }
      var qr = e.target.closest("[data-qty-reset]"); if (qr) { var rq = setQty(qr.getAttribute("data-qty-reset"), null, view.proj); reseam(rq.ok ? globalThis.t("cut.ui.qty-default") : rq.reason); return; }
      var gs = e.target.closest("[data-grain-set]"); if (gs && !gs.disabled) { grainAngle(gs.getAttribute("data-pid"), Number(gs.getAttribute("data-grain-set"))); return; }
      var gl0 = e.target.closest("[data-grain-relink]"); if (gl0 && !gl0.disabled) { grainMsg(relinkGrain(gl0.getAttribute("data-grain-relink"), view.proj), globalThis.t("cut.ui.grain-relinked") + globalThis.t("cut.ui.save-tail"), gl0.getAttribute("data-grain-relink")); return; }
      var gx = e.target.closest("[data-grain-reset]"); if (gx && !gx.disabled) { grainMsg(setGrain(gx.getAttribute("data-grain-reset"), { angleDeg: null, at: null }, view.proj), globalThis.t("cut.ui.grain-default"), gx.getAttribute("data-grain-reset")); return; }
      if (e.target.closest(".ci-qty")) return;   // 수량 칸을 누른 것은 조각 선택이 아님
      var nr = e.target.closest("[data-act=\"nrecon\"],[data-act=\"norph-del\"]");
      if (nr) { var rr = nr.dataset.act === "nrecon" ? reconnectNotch(nr.dataset.id, view.proj) : removeNotch(nr.dataset.id, view.proj); reseam(rr.ok ? "" : rr.reason); return; }
      var b = e.target.closest(".cut-item-btn"); if (b && !b.disabled) { clearEdge(); select(b.dataset.piece); }
    });
    on("btnCutSeamApply", applyEdge);
    if (list) list.addEventListener("input", function (e) { var t = e.target; if (!t.matches || !t.matches("input[data-qty]")) return; var er = t.closest(".ci-qty").querySelector(".ci-qty-err"); if (er) { er.remove(); t.removeAttribute("aria-describedby"); } });
    [list, $("cutSeamCard")].forEach(function (x) { if (x) x.addEventListener("toggle", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-fold"); if (k) view.fold[k] = !!e.target.open; }, true); });   // 카드·참고를 다시 그려도 접힘 유지
    if (list) list.addEventListener("change", function (e) { var t = e.target; view.itemErr = null;
      if (t.matches && t.matches("select[data-dart-mode]")) { view.sideDartDone = null; var dr = setDartMode(t.getAttribute("data-dart-mode"), t.getAttribute("data-dart-id"), t.value, view.proj);
        if (!dr.ok) view.itemErr = { pid: t.getAttribute("data-dart-mode"), text: globalThis.t("note.cut-prep.card-msg-3", { reason: dr.reason }) };
        reseam(dr.ok ? (dr.wasLegacyProject && dr.pinned ? globalThis.t("note.cut-prep.card-msg-2", { n: dr.pinned }) : globalThis.t("note.cut-prep.card-msg-1")) : globalThis.t("note.cut-prep.card-msg-3", { reason: dr.reason })); if (!dr.ok) setNote(i18n.msg("note.cut-prep.set-note-5", { reason: dr.reason })); return; }
      if (t.matches && t.matches("input[data-grain-angle]")) {   // 빈칸·숫자 아님 = 기본 복귀가 아니다(예전엔 빈칸이 저장 설정·보류 설정을 지웠다 — 야간 리뷰 재현 2026-11-17)
        var gpid = t.getAttribute("data-grain-angle"), graw = String(t.value).trim(), gv = Number(graw);
        if (t.validity && t.validity.badInput) { grainInputError(t, gpid, globalThis.t("err.cut-prep.bind-view-1")); return; }
        if (graw === "") { grainInputError(t, gpid, globalThis.t("err.cut-prep.bind-view-2")); return; }
        if (!Number.isFinite(gv)) { grainInputError(t, gpid, globalThis.t("err.cut-prep.bind-view-1")); return; }
        grainAngle(gpid, gv, t); return; }
      if (!t.matches || !t.matches("input[data-qty]")) return;
      var v = t.value.trim() === "" ? NaN : Number(t.value), r = setQty(t.getAttribute("data-qty"), v, view.proj); if (r.ok) { reseam(globalThis.t("cut.ui.qty-changed")); return; }
      qtyInputError(t, t.getAttribute("data-qty"), r.reason); setNote(i18n.msg("note.cut-prep.set-note-6", { reason: r.reason })); });
    var nedit = $("cutNotchEdit");
    if (nedit) {
      nedit.addEventListener("click", function (e) { var b = e.target.closest("button[data-act]"); if (b && !b.disabled) notchAct(b); });
      nedit.addEventListener("change", function (e) { var t = e.target; if (t.matches && t.matches("[data-act=\"nmove\"],[data-act=\"npair\"]")) notchAct(t); });
    }
    on("btnCutSeamClose", clearEdge);
    var ksel = $("cutSeamKind"); if (ksel) ksel.addEventListener("change", function () { var wi = $("cutSeamWidth"), card = $("cutSeamCard"), fold = ksel.value === "fold"; wi.disabled = fold; wi.value = fold ? "0" : card.dataset.kept; });
    var win = $("cutSeamWidth"); if (win) win.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); applyEdge(); } });
    var svg = $("cutCv"); if (!svg) return;
    var drag = null;
    var toCm = function (e) { var r = svg.getBoundingClientRect(), c = view.cam; return { x: c.x + (e.clientX - r.left) / r.width * c.w, y: c.y + (e.clientY - r.top) / r.height * c.h }; };
    // 두 손가락(2026-11-15): 가운데가 움직이면 이동, 벌리면 확대 — 시작할 때 두 손가락 가운데 아래 있던 실물 점이 계속 가운데 아래에 있도록.
    //   두 번째 손가락이 닿으면 한 손가락 끌기·누르기는 취소한다(선택이 잘못 눌리지 않게). 캔버스는 touch-action:none 이라 브라우저 확대는 일어나지 않는다.
    var pts = {}, pinch = null, gdrag = null;   // gdrag = 식서 화살표 끌기(화면 이동 아님)
    var two = function () { var k = Object.keys(pts); return k.length === 2 ? [pts[k[0]], pts[k[1]]] : null; };
    svg.addEventListener("pointerdown", function (e) {
      if (!view.cam) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var t = two();
      if (t) { if (gdrag) { gdrag = null; drawCanvas(); } drag = null; pinch = { d: Math.max(1, Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y)), cx: (t[0].x + t[1].x) / 2, cy: (t[0].y + t[1].y) / 2, cam: Object.assign({}, view.cam) }; return; }
      if (Object.keys(pts).length > 2) { drag = null; pinch = null; return; }
      var gh = e.target.closest && e.target.closest(".cut-grain-hit"), gpid = gh && gh.parentNode.getAttribute("data-grain"), gcur = gpid && view.grain && view.grain.state !== "invalid" && view.grain.pieces[gpid];
      if (gcur && gcur.ok && view.disp && view.disp[gpid]) { drag = null; gdrag = { pid: gpid, x: e.clientX, y: e.clientY, id: e.pointerId, at0: gcur.at, at: null, ang: gcur.angleDeg, poly: polyOf(view.disp[gpid].outline), node: gh.parentNode, moved: false }; return; }
      drag = { x: e.clientX, y: e.clientY, cam: Object.assign({}, view.cam), moved: false, id: e.pointerId };
    });
    svg.addEventListener("pointermove", function (e) {
      if (pts[e.pointerId]) pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var t = pinch && two();
      if (t) {
        var rr = svg.getBoundingClientRect(), c0 = pinch.cam, dn = Math.max(1, Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y)), cx = (t[0].x + t[1].x) / 2, cy = (t[0].y + t[1].y) / 2;
        var nw = Math.min(Math.max(c0.w * pinch.d / dn, 8), 2000), k = nw / c0.w, nh = c0.h * k;
        var ax = c0.x + (pinch.cx - rr.left) / rr.width * c0.w, ay = c0.y + (pinch.cy - rr.top) / rr.height * c0.h;
        view.manual = true; view.cam = { x: ax - (cx - rr.left) / rr.width * nw, y: ay - (cy - rr.top) / rr.height * nh, w: nw, h: nh }; applyCam();
        return;
      }
      if (gdrag && e.pointerId === gdrag.id) {   // 조각 안에 들어가는 자리로만 따라온다(밖으로는 그리지 않음)
        var gr0 = svg.getBoundingClientRect(), gc = view.cam;
        if (!gdrag.moved && Math.hypot(e.clientX - gdrag.x, e.clientY - gdrag.y) < 4) return;
        if (!gdrag.moved) { gdrag.moved = true; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } }
        var nat = { x: gdrag.at0.x + (e.clientX - gdrag.x) / gr0.width * gc.w, y: gdrag.at0.y + (e.clientY - gdrag.y) / gr0.height * gc.h }, gl = grainLine(gdrag.poly, nat, gdrag.ang);
        if (gl.ok) { gdrag.at = nat; var ps = gdrag.node.querySelectorAll("path"); ps[0].setAttribute("d", grainD(gl.from, gl.to)); ps[1].setAttribute("d", "M" + gl.from.x + " " + gl.from.y + " L" + gl.to.x + " " + gl.to.y); }
        return;
      }
      if (!drag || e.pointerId !== drag.id) return;
      var r = svg.getBoundingClientRect(), dx = (e.clientX - drag.x) / r.width * drag.cam.w, dy = (e.clientY - drag.y) / r.height * drag.cam.h;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
      if (!drag.moved) { drag.moved = true; view.manual = true; try { svg.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } }
      view.cam = { x: drag.cam.x - dx, y: drag.cam.y - dy, w: drag.cam.w, h: drag.cam.h }; applyCam();
    });
    var end = function (e) {
      delete pts[e.pointerId]; if (pinch) { pinch = null; drag = null; gdrag = null; return; }
      if (gdrag) { var gd0 = gdrag; gdrag = null; if (e.pointerId !== gd0.id) return;
        if (gd0.moved && gd0.at) { var gsr = setGrain(gd0.pid, { at: gd0.at }, view.proj); grainMsg(gsr, globalThis.t("cut.ui.grain-moved") + (gsr.replacedHeld ? globalThis.t("cut.ui.grain-replaced-held") : "") + globalThis.t("cut.ui.save-tail")); } else if (gd0.moved) drawCanvas(); else { clearEdge(); select(gd0.pid); }
        return; }
      if (!drag) return;
      if (!drag.moved) {
        var g = e.target.closest && e.target.closest(".cut-piece"), h = e.target.closest && e.target.closest("[data-edge]"), sm0 = null;
        // 시접 띠(붉은 재단선 ~ 완성선 사이 · 붉은 선 자체)를 눌렀을 때: 가장 가까운 «한 변»으로만 연결한다(완성선 위 누르는 자리는 그대로 · 조각 안쪽 채움은 조각 선택 그대로).
        if (g && !h && e.target.closest(".cut-seam")) { var cmS = toCm(e), posS = view.layout && view.layout.pos[g.getAttribute("data-inst") || g.getAttribute("data-piece")]; sm0 = posS ? seamBandEdge(view.disp && view.disp[g.getAttribute("data-inst") || g.getAttribute("data-piece")], { x: cmS.x - posS.dx, y: cmS.y - posS.dy }) : null; }
        if (g && (h || sm0)) { var pid0 = g.getAttribute("data-piece"), iid0 = g.getAttribute("data-inst") || pid0, eid0 = h ? h.getAttribute("data-edge") : sm0.id, pos0 = view.layout && view.layout.pos[iid0], cm0 = toCm(e);
          var q0 = pos0 ? { x: cm0.x - pos0.dx, y: cm0.y - pos0.dy } : null, pc0 = view.data && view.data.pieces.filter(function (x) { return x.id === pid0; })[0];
          var mir0 = h ? h.getAttribute("data-mirrored") === "1" : sm0.mirrored;
          view.clickAt = q0 && pc0 ? { piece: pid0, edge: eid0, at: clickArc(pc0, view.disp && view.disp[iid0], eid0, q0, mir0), cm: cm0, mirrored: mir0, inst: iid0 } : null;
          selectEdge(pid0, eid0);
          // 손가락·펜으로 누른 경우: 바로 뜬 카드가 손가락 아래에 오면, 브라우저가 이어 보내는 «클릭»이 카드의 단추(«적용» 등)를 누른다(실측 390 · 2026-11-17).
          //   그 한 번의 뒤따르는 클릭만 삼킨다(같은 자리 근처 · 짧은 시간) — 사용자가 일부러 누르는 다음 클릭은 그대로.
          if (e.pointerType && e.pointerType !== "mouse") ghostGuard = { x: e.clientX, y: e.clientY, until: Date.now() + 700 }; }
        else { var ambig = !!(g && !h && !sm0 && e.target.closest(".cut-seam")); clearEdge(); select(g ? g.getAttribute("data-piece") : view.sel);
          if (ambig) setNote(i18n.msg("note.cut-prep.set-note-1")); }
      }
      drag = null;
    };
    var ghostGuard = null;
    window.addEventListener("click", function (e) {
      var gg = ghostGuard; if (!gg) return; ghostGuard = null;
      if (Date.now() > gg.until || Math.hypot(e.clientX - gg.x, e.clientY - gg.y) > 24) return;
      var tg = e.target; if (!tg || !tg.closest || !tg.closest("#cutSeamCard")) return;   // 카드 안을 누른 뒤따르는 클릭만
      e.preventDefault(); e.stopPropagation();
    }, true);
    svg.addEventListener("pointerup", end); svg.addEventListener("pointercancel", function (e) { delete pts[e.pointerId]; pinch = null; drag = null; if (gdrag) { gdrag = null; drawCanvas(); } });
    // 캔버스 밖에서 손가락을 떼면 캔버스는 pointerup 을 못 받는다 → 그 손가락이 «눌린 채» 남아 다음 핀치·탭이 먹히지 않는다(2026-11-15 실측 재현).
    //   화면 어디서 떼든 받아 정리한다. 캔버스 안에서 뗀 것은 위 end 가 처리하므로 건드리지 않는다.
    var lift = function (e) {
      if (!pts[e.pointerId] || (e.target && svg.contains(e.target))) return;
      delete pts[e.pointerId];
      if (drag && drag.id === e.pointerId) drag = null;
      if (gdrag && gdrag.id === e.pointerId) { gdrag = null; drawCanvas(); }
      if (!Object.keys(pts).length) { pinch = null; drag = null; }
    };
    window.addEventListener("pointerup", lift, true); window.addEventListener("pointercancel", lift, true);
    svg.addEventListener("wheel", function (e) { if (!view.cam) return; e.preventDefault(); view.manual = true; var p = toCm(e); zoom(e.deltaY > 0 ? 1.12 : 1 / 1.12, p.x, p.y); }, { passive: false });
    window.addEventListener("resize", function () { if (view.open) fit(); });
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(function () { if (view.open) syncAspect(); }).observe(svg);
    // 카드 높이가 바뀌면(너치 추가·더보기·안내 문구) 가려졌을 때만 한 번 보정 — 사용자가 직접 옮겼으면 건드리지 않는다.
    var cardEl = $("cutSeamCard");
    if (cardEl && typeof ResizeObserver !== "undefined") { var lastH = -1; new ResizeObserver(function () { var hh = cardEl.hidden ? 0 : cardEl.getBoundingClientRect().height; if (Math.abs(hh - lastH) < 1) return; lastH = hh; cardChanged(); }).observe(cardEl); }
    document.addEventListener("keydown", function (e) { if (view.open && e.key === "Escape") { if (view.edge) clearEdge(); else returnTo(null); } });
    var sig = $("designResultCheckNote");
    if (sig && typeof MutationObserver !== "undefined") new MutationObserver(schedule).observe(sig, { childList: true, characterData: true, subtree: true });
    if (typeof MutationObserver !== "undefined") new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["data-workspace-stage"] });
    schedule();
  }

  W().cutPrep = Object.freeze(Object.assign({}, model, {
    uiText: uiText,
    isOpen: function () { return view.open; },
    focusPiece: function (pid) { return typeof document !== "undefined" && document.querySelector ? focusPiece(pid) : { ok: false, reason: "" }; },   // UI 파일럿 2(배지): 조각 확대
    returnTabOf: returnTabOf, tabLabel: tabLabel,   // UI 파일럿 2(배지): 디자인 fail → 돌아갈 탭 · 번역된 탭 이름(읽기 전용)
    open: function () { return typeof document !== "undefined" && document.querySelector ? openView() : false; },
    close: function () { if (typeof document !== "undefined" && document.querySelector) closeView(); },
    viewState: function () { return { manual: !!view.manual, lastReveal: view.lastReveal || null, cam: view.cam ? Object.assign({}, view.cam) : null, open: view.open, sel: view.sel, edge: view.edge ? view.edge.piece + "|" + view.edge.id : null, seam: view.seam ? view.seam.done + "/" + view.seam.total : null, state: view.data && view.data.state, resultHash: view.data && view.data.resultHash, pieces: view.data && view.data.pieces ? view.data.pieces.map(function (p) { return p.id; }) : [] }; }
  }));

  if (typeof document !== "undefined" && document.querySelector && document.addEventListener) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bindView); else bindView();
  }
})();
