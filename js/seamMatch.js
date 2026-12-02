// seamMatch.js — «맞춤 길이» 카드(읽기 전용 파생 표시 · 2026-11-13 김님 승인 1차).
// ── 목적: 봉제 전에 서로 붙는 선의 실제 길이·차이·비교 기준을 한곳에서 본다. 도움 표시일 뿐이다.
// ── 원칙
//   · 새 제도 계산 없음 · 형상/프로젝트/저장/hash 무변경(읽기만) · 자동 길이 맞춤·완료 차단 없음.
//   · 값은 기존 권위에서만: bodiceCheckpoint(check · effectiveOutline · sideSeamSegLen) · designLineTool.sideSeamLabels ·
//     sleeveCheckpoint.check(capLengths · ease) · collarDraft 형상(밴드·위 칼라 outline part 실측 · 표시 없을 때만 body.attachLenCm) · sleeveA.cuff.lengths.
//     DOM 글자 재파싱·메타 목표값을 실측처럼 쓰지 않는다.
//   · 현재 유효 형상 기준. 몸판이 완료 뒤 바뀌어 소매·카라가 옛 몸판 기준이면 «변경됨»(옛 숫자를 현재 값처럼 싣지 않는다).
//   · 못 재는 조합(소매 파생 몸판 · 여러 조각 몸판 · 1차 범위 밖 카라 등)은 «미측정 + 사유». 0 이나 원본 값으로 대체하지 않는다.
//   · 판정 기준은 코드에 이미 있는 것만(출처 표기). 기준이 없는 조합은 차이만 보여 주고 공차를 지어내지 않는다.
//     - 옆선: bodiceCheckpoint MATCH 0.1 / CHECK 0.3cm(몸판 완료 판정과 같은 status)
//     - 밴드 윗선 ↔ 위 칼라 이음선: collarCheckpoint seam-length-mismatch 0.01cm
//     - 어깨 · 진동↔소매산 · 목둘레↔밴드: 기준 없음(차이·방향만) — 0.00 으로 표시되는 차이(|차| < 0.005)만 «일치».
//   · 갱신: ui.js updateDesignResultUI(입력 적용·외곽 편집·완료·저장 복원이 모두 지나는 흐름)는 매번 #designResultCheckNote 글자를 다시 쓴다.
//     그 쓰기를 MutationObserver 로 받아 schedule() 한다(글자 내용은 읽지 않는다 — «갱신이 있었다»는 신호로만 쓴다 · ui.js 무변경).
//     끌기 도중에는 재계산하지 않고 마지막에 한 번(trailing 150ms). render 매 프레임 계산 없음.
(function () {
  "use strict";
  var EXACT = 0.005;           // 표시 정밀도(소수 둘째 자리)에서 0.00 — 공차가 아니라 표시 반올림
  var COLLAR_SEAM_GATE = 0.01; // js/collarCheckpoint.js seam-length-mismatch
  var STATUS_TEXT = { match: "일치", diff: "차이 있음", ease: "이즈", gather: "셔링", unmeasured: "미측정", changed: "변경됨" };
  // 화면 글자(지금 언어) — ko 값은 STATUS_TEXT·예전 리터럴과 같다(2026-12-02 다국어). 표시 전용(저장·hash 무관).
  function T(k, p) { return t("note.seam-match." + k, p); }

  function num(v) { return typeof v === "number" && isFinite(v); }
  function f2(v) { return v.toFixed(2); }
  function signed(v) { return (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2); }
  function project() { return (window.designWorkflow && window.designWorkflow.current()) || null; }

  function unmeasured(id, group, name, reason, basis) { return { id: id, group: group, name: name, status: "unmeasured", reason: reason, basis: basis || [] }; }
  function changed(id, group, name, reason, basis) { return { id: id, group: group, name: name, status: "changed", reason: reason, basis: basis || [] }; }
  // 두 길이 행. diff = b − a(방향은 diffText 에 글로). status 는 호출자가 정한다.
  function pair(id, group, name, a, b, status, diffText, basis, statusText) {
    return { id: id, group: group, name: name, a: a, b: b, diff: b.cm - a.cm, status: status, statusText: statusText || null, diffText: diffText, basis: basis || [] };
  }
  function dirText(d, longer, shorter) {   // d = b − a · longer/shorter = b·a 의 이름
    if (Math.abs(d) < EXACT) return T("diff-zero");
    return T("dir-longer", { who: d > 0 ? longer : shorter, v: f2(Math.abs(d)) });
  }

  // ── 몸판 다조각/파생 사유(옆선은 designLineTool.sideSeamLabels 가 같은 판정을 이미 한다 — 어깨는 여기서) ──
  function multiPieceReason(g) {
    if (!g) return null;
    if (g.frontYoke || g.backYoke || g.shoulderYoke) return T("split-yoke");
    if (g.frontCenter || g.backCenter) return T("split-princess");
    if (g.frontPeplum || g.backPeplum || g.frontBody || g.backBody) return T("split-multi");
    return null;
  }
  function derivedReason(p, piece) {
    var DLT = window.designLineTool;
    return (DLT && DLT.displayedDerivedPiece && DLT.displayedDerivedPiece(p, piece)) ? T("derived-bodice") : null;
  }

  // 어깨 봉제 길이 = 유효 외곽에서 edge==="shoulder" 로 명시된 구간 합. 다트 다리는 shoulder 가 아니므로 빠진다 = 다트를 닫은 길이.
  function shoulderOf(p, piece) {
    var BC = window.bodiceCheckpoint, g = p.working.geometry;
    var r = derivedReason(p, piece) || multiPieceReason(g); if (r) return { reason: r };
    var o = BC.effectiveOutline(p, piece); if (!o) return { reason: t("err.seam-match.shoulder-of-1") };
    if (o.some(function (s) { return s && s.edgeStatus === "unresolved" && Array.isArray(s.replacedEdges) && s.replacedEdges.indexOf("shoulder") >= 0; }))
      return { reason: t("err.seam-match.shoulder-of-2") };
    var segs = o.filter(function (s) { return s && s.edge === "shoulder"; });
    if (!segs.length) return { reason: t("err.seam-match.shoulder-of-3") };
    // 다트 근거 = 어깨 구간 끝점에 실제로 닿은 «다트 기록(dart.id)» 구간뿐. 구간 수·틈만으로는 다트라 하지 않고, 다른 곳의 다트도 세지 않는다.
    var ends = []; segs.forEach(function (x) { ends.push(segEnd(x, true), segEnd(x, false)); });
    var dart = o.some(function (x) {
      if (!x || !x.dart || !x.dart.id) return false;
      var a = segEnd(x, true), z = segEnd(x, false);
      return ends.some(function (e) { return e && ((a && Math.hypot(a.x - e.x, a.y - e.y) < 1e-6) || (z && Math.hypot(z.x - e.x, z.y - e.y) < 1e-6)); });
    });
    return { cm: segs.reduce(function (t, s) { return t + BC.sideSeamSegLen(s); }, 0), parts: segs.length, dart: dart };
  }
  function segEnd(s, first) {   // 구간의 시작/끝 점(못 구하면 null)
    if (!s) return null;
    if (s.from && s.to) return first ? s.from : s.to;
    var c = s.commands; if (!Array.isArray(c) || !c.length) return null;
    var pts = first ? c[0].points : c[c.length - 1].points; return pts && pts.length ? (first ? pts[0] : pts[pts.length - 1]) : null;
  }

  function sideRow(p, bc, rows) {
    var DLT = window.designLineTool;
    // 1) 옆선
    var lab = DLT && DLT.sideSeamLabels ? DLT.sideSeamLabels(p) : null, ss = bc && bc.sideSeam;
    var sideBasis = [t("note.seam-match.side-basis-1"), t("note.seam-match.side-basis-2")];
    if (!lab || !lab.front || !lab.back) rows.push(unmeasured("side", T("g-body"), T("n-side"), T("side-na"), sideBasis));
    else if (lab.front.length == null || lab.back.length == null) {
      var rs = []; if (lab.front.length == null) rs.push(T("pre-front", { v: lab.front.reason })); if (lab.back.length == null) rs.push(T("pre-back", { v: lab.back.reason }));
      rows.push(unmeasured("side", T("g-body"), T("n-side"), rs.join(" / "), sideBasis));
    } else {
      var d = lab.back.length - lab.front.length, st = "diff", stText = null, basis = sideBasis.slice();
      var intent = ss && ss.intent;
      if (intent && ss.status === "match") { st = "ease"; stText = T("st-intended-ease"); basis.push(intent.mode === "back-ease" ? t("note.seam-match.basis-5", { cm: f2(intent.easeCm) }) : t("note.seam-match.basis-6", { cm: f2(intent.easeCm) })); }
      else if (ss && ss.status === "match" && Math.abs(d) < EXACT) st = "match";
      else if (ss && ss.status === "match") { st = "match"; stText = T("st-match-01"); }
      basis.push(t("note.seam-match.basis-1"));
      rows.push(pair("side", T("g-body"), T("n-side"), { label: T("front"), cm: lab.front.length }, { label: T("back"), cm: lab.back.length }, st, dirText(d, T("back"), T("front")), basis, stText));
    }
  }
  function shoulderRow(p, rows) {
    // 2) 어깨
    var sf = shoulderOf(p, "front"), sb = shoulderOf(p, "back");
    var shBasis = [t("note.seam-match.sh-basis-1")];
    if (!num(sf.cm) || !num(sb.cm)) {
      var rr = []; if (!num(sf.cm)) rr.push(T("pre-front", { v: sf.reason })); if (!num(sb.cm)) rr.push(T("pre-back", { v: sb.reason }));
      rows.push(unmeasured("shoulder", T("g-body"), T("n-shoulder"), rr.join(" / "), shBasis));
    } else {
      var ds = sb.cm - sf.cm, bs = shBasis.slice();
      if (sb.dart) bs.push(T("sh-back-dart", { n: sb.parts }));
      else if (sb.parts > 1) bs.push(T("sh-back-parts", { n: sb.parts }));
      if (sb.dart || sf.dart) bs.push(T("sh-dart-legs"));
      if (sf.dart) bs.push(T("sh-front-dart", { n: sf.parts }));
      else if (sf.parts > 1) bs.push(T("sh-front-parts", { n: sf.parts }));
      bs.push(T("sh-no-criteria"));
      rows.push(pair("shoulder", T("g-body"), T("n-shoulder"), { label: T("front"), cm: sf.cm }, { label: T("back"), cm: sb.cm }, Math.abs(ds) < EXACT ? "match" : "diff", dirText(ds, T("back"), T("front")), bs));
    }
  }

  function bodiceStaleReason(p) {
    var BC = window.bodiceCheckpoint, res = BC.latest(p);
    if (!res) return { kind: "none", text: T("after-bodice") };
    if (BC.isCurrentBodiceChanged(p)) return { kind: "changed", text: T("bodice-changed") };
    return null;
  }

  function sleeveRows(p, rows) {
    var SC = window.sleeveCheckpoint, w = p.working, names = [["ah-front", T("n-ah-front"), "front"], ["ah-back", T("n-ah-back"), "back"], ["ah-total", T("n-ah-total"), "total"]];
    var basis = [t("note.seam-match.basis-2"), t("note.seam-match.basis-3"), t("note.seam-match.basis-4"), t("note.seam-match.basis-ease")];
    var all = function (mk, reason) { names.forEach(function (n) { rows.push(mk(n[0], T("g-sleeve"), n[1], reason, basis)); }); };
    var hasSleeve = !!(w.geometry && w.geometry.sleeve) || !!w.sleeveDraft || Object.keys(w).some(function (k) { return /^sleeve[A-Z]$/.test(k) && w[k]; });
    var stale = bodiceStaleReason(p);
    if (!hasSleeve) return all(unmeasured, stale && stale.kind === "none" ? T("sleeve-after-bodice") : T("no-sleeve"));
    if (stale && stale.kind === "changed") return all(changed, stale.text);
    if (stale) return all(unmeasured, stale.text);
    // Ⓡ~Ⓩ(몸판과 이어지거나 진동을 다시 그리는 소매 · 파생 몸판 소유): check 의 길이·차이가 «원래 몸판 진동 ↔ 소매산» 이라는 보장을 1차에서 확인하지 못했다 → 싣지 않는다.
    var derivedKey = ["R", "S", "T", "U", "V", "W", "X", "Y", "Z"].filter(function (k) { return w["sleeve" + k]; })[0];
    if (derivedKey) return all(unmeasured, T("sleeve-derived"));
    var c; try { c = SC.check(p); } catch (e) { c = null; }
    if (!c) return all(unmeasured, T("sleeve-na"));
    var fails = c.fails || [];
    if (fails.indexOf("bodice-stale") >= 0 || fails.indexOf("source-mismatch") >= 0) return all(changed, T("sleeve-old"));
    if (fails.indexOf("no-sleeve") >= 0) return all(unmeasured, T("no-sleeve"));
    var L = c.capLengths || {}, E = c.ease || {};
    // 앞·뒤·합계는 각자 잴 수 있으면 잰다 — 한쪽 값이 없다고 유효한 다른 쪽을 버리지 않는다.
    var fOk = num(L.front) && num(E.front), bOk = num(L.back) && num(E.back);
    var tot = { front: L.front, back: L.back, total: num(L.total) ? L.total : (fOk && bOk ? L.front + L.back : null) }, et = { front: E.front, back: E.back, total: num(E.total) ? E.total : (fOk && bOk ? E.front + E.back : null) };
    names.forEach(function (n) {
      try {
        var cap = tot[n[2]], ease = et[n[2]];
        if (!num(cap) || !num(ease)) { rows.push(unmeasured(n[0], T("g-sleeve"), n[1], T("sleeve-cannot", { side: n[2] === "front" ? T("front") : n[2] === "back" ? T("back") : T("total") }) + (fails.length ? "(" + fails[0] + ")" : ""), basis)); return; }
        var ah = cap - ease, st, txt, stText = null;
        if (Math.abs(ease) < EXACT) { st = "match"; txt = T("diff-zero"); }
        else if (ease > 0) { st = "ease"; stText = T("st-ease-gather"); txt = T("cap-longer", { v: f2(ease) }); }
        else { st = "diff"; txt = T("cap-shorter", { v: f2(-ease) }); }
        rows.push(pair(n[0], T("g-sleeve"), n[1], { label: T("ah"), cm: ah }, { label: T("cap"), cm: cap }, st, txt, basis, stText));
      } catch (e) { rows.push(unmeasured(n[0], T("g-sleeve"), n[1], T("measure-error"), basis)); }
    });
    // 커프스(소매 Ⓐ 커프스가 있을 때만 — 측정 권위 = sleeveA.cuff.lengths)
    var cuff = null; try { cuff = w.sleeveA && w.sleeveA.cuff && w.sleeveA.cuff.lengths; } catch (e) { rows.push(unmeasured("cuff", T("g-sleeve"), T("n-cuff"), T("measure-error"))); return; }
    try { if (cuff && num(cuff.sleeveHemCm) && num(cuff.attachLengthCm)) {
      var sh = cuff.sleeveHemCm - cuff.attachLengthCm;
      rows.push(pair("cuff", T("g-sleeve"), T("n-cuff"), { label: T("cuff"), cm: cuff.attachLengthCm }, { label: T("sleeve-hem"), cm: cuff.sleeveHemCm },
        sh > EXACT ? "gather" : Math.abs(sh) < EXACT ? "match" : "diff", sh > EXACT ? T("gather-amt", { v: f2(sh) }) : dirText(sh, T("sleeve-hem"), T("cuff")),
        [T("cuff-basis-1"), T("cuff-basis-2"), T("cuff-basis-3")]));
    } } catch (e) { rows.push(unmeasured("cuff", T("g-sleeve"), T("n-cuff"), T("measure-error"))); }
  }

  function roleLen(outline, role) {
    var BC = window.bodiceCheckpoint, segs = (outline || []).filter(function (s) { return s && (s.part || s.role) === role; });
    return segs.length ? segs.reduce(function (t, s) { return t + BC.sideSeamSegLen(s); }, 0) : null;
  }
  function collarRows(p, bc, rows) {
    var w = p.working, cd = w.collarDraft, BC = window.bodiceCheckpoint;
    var N1 = T("n-neck-band"), N2 = T("n-band-collar");
    var half = T("half-note");
    var b1 = [T("b1-1", { half: half }), T("b1-2"), T("no-criteria")];
    var b2 = [T("b2-1", { half: half }), T("b2-2"), T("b2-3")];
    var both = function (mk, reason) { rows.push(mk("neck-band", T("g-collar"), N1, reason, b1)); rows.push(mk("band-collar", T("g-collar"), N2, reason, b2)); };
    var stale = bodiceStaleReason(p);
    if (!cd) return both(unmeasured, w.collarChoice === "none" ? T("collar-none-chosen") : T("no-collar"));
    var oldSource = !!(BC.latest(p) && cd.sourceBodiceHash !== BC.latest(p).hash), oldText = T("collar-old");
    if (cd.type === "shirt-two-piece" && !cd.standGeometry) return both(oldSource ? changed : unmeasured, oldSource ? oldText : T("no-band"));
    if (cd.type !== "shirt-two-piece") return both(unmeasured, T("collar-type-unsupported"));
    if (stale && stale.kind === "changed") rows.push(changed("neck-band", T("g-collar"), N1, stale.text, b1));
    else if (stale) rows.push(unmeasured("neck-band", T("g-collar"), N1, stale.text, b1));
    else if (oldSource) rows.push(changed("neck-band", T("g-collar"), N1, oldText, b1));
    else try {
      var neck = bc && bc.neckline && bc.neckline.ok ? bc.neckline.half : null, seam = roleLen(cd.standGeometry.outline, "neck-seam");
      if (!num(neck)) rows.push(unmeasured("neck-band", T("g-collar"), N1, T("neck-na"), b1));
      else if (!num(seam)) rows.push(unmeasured("neck-band", T("g-collar"), N1, T("band-no-attach"), b1));
      else { var d1 = seam - neck; rows.push(pair("neck-band", T("g-collar"), N1, { label: T("neck"), cm: neck }, { label: T("band"), cm: seam }, Math.abs(d1) < EXACT ? "match" : "diff", dirText(d1, T("band"), T("neck")), b1)); }
    } catch (e) { rows.push(unmeasured("neck-band", T("g-collar"), N1, T("measure-error"), b1)); }
    // 위 칼라 이음선: 현재 위 칼라 형상의 attach 구간을 직접 잰다(직접 수정 뒤에도 지금 형상). 형상에 표시가 없을 때만 카라 기록값(body.attachLenCm).
    try {
    var top = roleLen(cd.standGeometry.outline, "top"), upGeo = cd.body && cd.body.geometry ? roleLen(cd.body.geometry.outline, "attach") : null;
    var up = num(upGeo) ? upGeo : (cd.body ? cd.body.attachLenCm : null);
    if (cd.body && !num(upGeo)) b2 = b2.concat([T("b2-body-record")]);
    if (!cd.body) rows.push(unmeasured("band-collar", T("g-collar"), N2, T("no-top-collar"), b2));
    else if (cd.body.invalid) rows.push(unmeasured("band-collar", T("g-collar"), N2, T("top-collar-invalid"), b2));
    else if (!num(top)) rows.push(unmeasured("band-collar", T("g-collar"), N2, T("band-no-top"), b2));
    else if (!num(up)) rows.push(unmeasured("band-collar", T("g-collar"), N2, T("no-top-seam-len"), b2));
    else { var d2 = up - top; rows.push(pair("band-collar", T("g-collar"), N2, { label: T("band-top"), cm: top }, { label: T("top-collar"), cm: up }, Math.abs(d2) <= COLLAR_SEAM_GATE ? "match" : "diff", dirText(d2, T("top-collar"), T("band-top")), b2, Math.abs(d2) >= EXACT && Math.abs(d2) <= COLLAR_SEAM_GATE ? T("st-match-001") : null)); }
    } catch (e) { rows.push(unmeasured("band-collar", T("g-collar"), N2, T("measure-error"), b2)); }
  }

  // ── 모델: 읽기만 한다. p 를 바꾸지 않는다. ──
  function compute(p) {
    p = p || project();
    var BC = window.bodiceCheckpoint, SC = window.sleeveCheckpoint;
    if (!p || !p.working || !p.working.geometry || !BC || !SC) return { ok: false, rows: [], counts: {} };
    var rows = [], bc = null;
    try { bc = BC.check(p); } catch (e) { bc = null; }
    // 구역이 중간에 실패하면 이미 만든 성공 행은 그대로 두고, 아직 없는 행만 자기 이름으로 «미측정» 한다(중복·누락 없음).
    var guardSection = function (fn, expected) {
      try { fn(); } catch (e) { /* 아래에서 빠진 행만 채운다 */ }
      expected.forEach(function (x) { if (!rows.some(function (r) { return r.id === x[0]; })) rows.push(unmeasured(x[0], x[1], x[2], T("measure-error"))); });
    };
    guardSection(function () { sideRow(p, bc, rows); }, [["side", T("g-body"), T("n-side")]]);       // 옆선·어깨는 원천이 달라 서로 막지 않는다
    guardSection(function () { shoulderRow(p, rows); }, [["shoulder", T("g-body"), T("n-shoulder")]]);
    guardSection(function () { sleeveRows(p, rows); }, [["ah-front", T("g-sleeve"), T("n-ah-front")], ["ah-back", T("g-sleeve"), T("n-ah-back")], ["ah-total", T("g-sleeve"), T("n-ah-total")]]);
    guardSection(function () { collarRows(p, bc, rows); }, [["neck-band", T("g-collar"), T("n-neck-band")], ["band-collar", T("g-collar"), T("n-band-collar")]]);
    var counts = {}; rows.forEach(function (r) { counts[r.status] = (counts[r.status] || 0) + 1; });
    return { ok: true, rows: rows, counts: counts };
  }

  // ── 표시 ──
  var BADGE = { match: "ok", diff: "warn", ease: "info", gather: "info", unmeasured: "mute", changed: "chg" };
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function badge(r) { return '<span class="ax-badge ax-badge-' + BADGE[r.status] + '">' + esc(r.statusText || T("st-" + r.status)) + "</span>"; }
  function rowHtml(r, open) {
    var head = '<span class="sm-name">' + esc(r.name) + "</span>" + badge(r);
    var nums = r.a ? '<span class="sm-nums"><span>' + esc(r.a.label) + " <b>" + f2(r.a.cm) + "</b></span><span>" + esc(r.b.label) + " <b>" + f2(r.b.cm) + '</b></span><span class="sm-diff">' + esc(r.diffText) + "</span></span>"
      : '<span class="sm-nums sm-reason">' + esc(r.reason) + "</span>";
    var det = (r.a ? [T("det-diff", { b: r.b.label, a: r.a.label, v: signed(r.diff) })] : [T("det-reason", { v: r.reason })]).concat(r.basis || []);
    return '<details class="sm-row" data-sm-row="' + r.id + '" data-sm-status="' + r.status + '"' + (open ? " open" : "") + "><summary>" + '<span class="sm-head">' + head + "</span>" + nums + "</summary>" +
      '<ul class="sm-basis">' + det.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></details>";
  }
  function summaryText(m) {
    var order = ["match", "diff", "ease", "gather", "unmeasured", "changed"], parts = [];
    order.forEach(function (k) { if (m.counts[k]) parts.push(T("st-" + k) + " " + m.counts[k]); });
    return parts.join(" · ");
  }
  var lastHtml = null;
  function render() {
    var card = document.getElementById("seamMatchCard"), body = document.getElementById("seamMatchBody"), sum = document.getElementById("seamMatchSummary");
    if (!card || !body || !sum) return;
    var m = compute();
    if (!m.ok) { if (lastHtml !== "") { body.innerHTML = ""; sum.textContent = ""; lastHtml = ""; } card.hidden = true; return; }
    card.hidden = false;
    var open = {}; body.querySelectorAll("details[open]").forEach(function (d) { open[d.getAttribute("data-sm-row")] = 1; });
    var html = "", group = null;
    m.rows.forEach(function (r) { if (r.group !== group) { group = r.group; html += '<div class="sm-group">' + esc(group) + "</div>"; } html += rowHtml(r, open[r.id]); });
    html += '<div class="sm-foot">' + esc(T("foot")) + "</div>";
    if (html !== lastHtml) { body.innerHTML = html; lastHtml = html; }   // 자식에 리스너 없음(네이티브 details 만) · 같은 내용이면 다시 그리지 않는다
    sum.textContent = summaryText(m); sum.title = sum.textContent;   // 영어처럼 제목이 길면 말줄임 — 전체 개수는 툴팁으로
  }
  var timer = null;
  function schedule() {
    if (typeof document === "undefined") return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(function tick() {
      timer = null;
      var DLT = window.designLineTool;
      if (DLT && DLT.isEditDragging && DLT.isEditDragging()) { timer = setTimeout(tick, 150); return; }   // 끌기 중에는 계산하지 않는다
      try { render(); } catch (e) { /* 표시 전용 — 실패해도 작업을 막지 않는다 */ }
    }, 150);
  }

  if (window.i18n && window.i18n.onChange) window.i18n.onChange(function () { schedule(); });   // 언어를 바꾸면 카드 글자를 다시 그린다(값 무변경)
  window.seamMatch = Object.freeze({ compute: compute, render: render, schedule: schedule, STATUS_TEXT: STATUS_TEXT });
  if (typeof document !== "undefined" && document.getElementById) {
    var sig = document.getElementById("designResultCheckNote");
    if (sig && typeof MutationObserver !== "undefined") new MutationObserver(schedule).observe(sig, { childList: true, characterData: true, subtree: true });
    if (typeof MutationObserver !== "undefined" && document.documentElement) new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["data-workspace-stage"] });
    schedule();
  }
})();
