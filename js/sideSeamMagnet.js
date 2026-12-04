// ══════════════════════════════════════════════
// sideSeamMagnet.js — 몸판 옆선 «길이 맞춤 자석» + «의도적인 여유량» (2026-11-06 김님 승인 설계 · 순수 엔진)
//
// 이 파일은 **수학만** 한다(DOM·project·render 없음). 길이 자체는 재지 않는다 — 호출자가 넘긴 길이 함수
// (= bodiceCheckpoint 의 옆선 봉제 길이 함수, 완료 게이트와 같은 계측)만 쓴다. 별도 근사 옆선 정의 없음.
//
// ① 여유 의도(봉제 의도 선언 — 실루엣을 바꾸지 않는다)
//    mode: "equal"(같은 길이 · 기본 · 저장하지 않음) | "back-ease"(뒤가 easeCm 더 김) | "front-ease"(앞이 easeCm 더 김)
//    목표 차 D = 뒤 − 앞 = +easeCm | −easeCm | 0. 완료 게이트는 |(뒤 − 앞) − D| 를 기존 0.1/0.3 기준으로 본다.
//    easeCm 범위 0 < e ≤ MAX_EASE_CM(10) — **UI 입력 상한(책 공식 아님)**: 옆선 셔링·이세로 현실적인 범위 밖 입력 거부.
//
// ② 자석(편집 중 한 점·한 핸들의 2 자유도 안에서만)
//    f(Q) = 옆선 봉제 길이(그 점/핸들이 Q 일 때). 커서에서 출발해 Newton 사영(Q ← Q − (f−T)∇f/|∇f|²)을 반복해
//    목표 T 의 등위선 {f = T} 위 점 하나를 얻는다. 이 점은 커서에 가까운 등위선 점의 «근사»다 — 반복 방향이 매번
//    바뀌므로 커서에서 등위선까지의 정확한 최단점을 보장하지 않는다(정확한 것은 길이 f = T 뿐 · SOLVE_TOL).
//    그 점과 커서의 화면 거리가 문턱 안이면 그 점에 붙인다. 배율(pxToCm)이 유한한 양수가 아니면 붙이지 않는다.
//    문턱(px) = UI 설정값(책 공식 아님): 획득 ACQUIRE_PX · 해제 RELEASE_PX(히스테리시스 — 붙은 뒤엔 조금 더 멀어져야 떨어짐).
//    스냅 이동량 ≤ 문턱이므로 실루엣 변형은 커서 근처 몇 px 로 한정된다. 다른 점(진동점·허리점·밑단·기준판)은 건드리지 않는다.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  var ACQUIRE_PX = 10, RELEASE_PX = 16;   // UI 설정값: 화면 px(줌과 무관하게 손 느낌 일정) — 책 공식 아님
  var MAX_EASE_CM = 10;                   // UI 입력 상한(책 공식 아님)
  var MODES = { equal: 1, "back-ease": 1, "front-ease": 1 };
  var NEWTON_MAX = 14, SOLVE_TOL = 1e-7, GRAD_H = 1e-5;

  function round4(v) { return Math.round(v * 1e4) / 1e4; }

  // 입력 → {ok, intent|null(같은 길이 = 저장 안 함), reason}. 거부는 이유 코드와 문구를 함께.
  function normalizeIntent(input) {
    var mode = input && input.mode;
    if (!MODES[mode]) return { ok: false, reason: "intent-mode", text: t("err.side-seam-magnet.normalize-intent-1") };
    if (mode === "equal") return { ok: true, intent: null };
    var raw = input.easeCm;
    var e = (typeof raw === "string") ? (raw.trim() === "" ? NaN : Number(raw)) : raw;
    if (typeof e !== "number" || !isFinite(e)) return { ok: false, reason: "intent-ease-nan", text: t("err.side-seam-magnet.normalize-intent-2") };
    if (e <= 0) return { ok: false, reason: "intent-ease-nonpositive", text: t("err.side-seam-magnet.normalize-intent-3") };
    if (e > MAX_EASE_CM) return { ok: false, reason: "intent-ease-range", text: t("err.side-seam-magnet.ease-range", { max: MAX_EASE_CM }) };
    return { ok: true, intent: { mode: mode, easeCm: round4(e) } };
  }
  // 저장된 값 검증(손상·수기 변경 방지). null/undefined = 같은 길이.
  function validStored(si) {
    if (si === null || si === undefined) return { ok: true, intent: null };
    if (typeof si !== "object") return { ok: false };
    var n = normalizeIntent(si);
    if (!n.ok || !n.intent || n.intent.easeCm !== si.easeCm || Object.keys(si).length !== 2) return { ok: false };
    return n;
  }
  function targetDiff(intent) { return !intent ? 0 : intent.mode === "back-ease" ? intent.easeCm : -intent.easeCm; }   // 뒤 − 앞
  // 편집 판(editPiece)의 목표 길이: 기준판 길이 refLen 고정.
  function targetFor(editPiece, refLen, intent) { var D = targetDiff(intent); return editPiece === "back" ? refLen + D : refLen - D; }
  function intentText(intent) {
    // 화면 표시 전용(저장·판정 무관) — 부르는 순간의 언어. 부호·숫자 형식은 언어와 무관하게 같다.
    if (!intent) return t("note.side-seam-magnet.intent-equal");
    return t(intent.mode === "back-ease" ? "note.side-seam-magnet.intent-back" : "note.side-seam-magnet.intent-front",
      { ease: intent.easeCm.toFixed(2), sign: targetDiff(intent) > 0 ? "+" : "−" });
  }

  function grad(f, q) {
    var h = GRAD_H;
    var fx1 = f({ x: q.x + h, y: q.y }), fx0 = f({ x: q.x - h, y: q.y });
    var fy1 = f({ x: q.x, y: q.y + h }), fy0 = f({ x: q.x, y: q.y - h });
    return { x: (fx1 - fx0) / (2 * h), y: (fy1 - fy0) / (2 * h) };
  }
  // 등위선 {f = T} 위 커서 근처 점(최단점의 근사 — 위 ② 참고). {ok, point, value, reason}
  function projectToLevel(f, T, cursor) {
    var q = { x: cursor.x, y: cursor.y };
    for (var i = 0; i < NEWTON_MAX; i++) {
      var v = f(q) - T;
      if (!isFinite(v)) return { ok: false, reason: "invalid" };
      if (Math.abs(v) <= SOLVE_TOL) return { ok: true, point: q, value: v + T };
      var g = grad(f, q), g2 = g.x * g.x + g.y * g.y;
      if (!(g2 > 1e-12)) return { ok: false, reason: "degenerate" };
      q = { x: q.x - v * g.x / g2, y: q.y - v * g.y / g2 };
    }
    var vEnd = f(q) - T;
    return Math.abs(vEnd) <= 1e-6 ? { ok: true, point: q, value: vEnd + T } : { ok: false, reason: "no-converge" };
  }
  // 한 프레임의 자석 판정.
  //   ctx: { f(Q) → 길이, T, cursor, pxToCm, locked(직전 프레임에 붙어 있었나), valid(Q) → {ok, reason}?, minLen? }
  //   반환 { snapped, point?, value, remain(현재 커서 기준 f − T), reason?, locked }
  function decide(ctx) {
    var cur = ctx.f(ctx.cursor), remain = cur - ctx.T;
    var out = { snapped: false, value: cur, remain: remain, locked: false };
    // 배율이 없거나 0 이하·NaN·무한이면 화면 거리를 잴 수 없다 → 새 스냅 없음(locked 도 풀린다).
    var s = ctx.pxToCm;
    if (typeof s !== "number" || !isFinite(s) || !(s > 0)) { out.reason = "bad-scale"; return out; }
    if (typeof ctx.minLen === "number" && ctx.T < ctx.minLen - 1e-9) { out.reason = "too-short"; return out; }
    var pr = projectToLevel(ctx.f, ctx.T, ctx.cursor);
    if (!pr.ok) { out.reason = pr.reason; return out; }
    var dPx = Math.hypot(pr.point.x - ctx.cursor.x, pr.point.y - ctx.cursor.y) / s;
    var thr = ctx.locked ? RELEASE_PX : ACQUIRE_PX;
    if (dPx > thr) { out.reason = "far"; out.distancePx = dPx; return out; }
    if (ctx.valid) { var vv = ctx.valid(pr.point); if (!vv || !vv.ok) { out.reason = (vv && vv.reason) || "invalid-shape"; return out; } }
    out.snapped = true; out.locked = true; out.point = pr.point; out.value = pr.value; out.distancePx = dPx;
    return out;
  }
  var REASON_TEXT = {
    "too-short": function () { return t("err.side-seam-magnet.too-short"); },
    degenerate: function () { return t("err.side-seam-magnet.degenerate"); },
    "no-converge": function () { return t("err.side-seam-magnet.no-converge"); },
    invalid: function () { return t("err.side-seam-magnet.invalid"); },
    "invalid-shape": function () { return t("err.side-seam-magnet.invalid-shape"); },
    "self-cross": function () { return t("err.side-seam-magnet.self-cross"); },
    "kept-cross": function () { return t("err.side-seam-magnet.kept-cross"); },
    far: function () { return t("err.side-seam-magnet.far"); }
  };
  function reasonText(code) { return REASON_TEXT[code] ? REASON_TEXT[code]() : code || ""; }

  var api = Object.freeze({ ACQUIRE_PX: ACQUIRE_PX, RELEASE_PX: RELEASE_PX, MAX_EASE_CM: MAX_EASE_CM,
    normalizeIntent: normalizeIntent, validStored: validStored, targetDiff: targetDiff, targetFor: targetFor, intentText: intentText,
    projectToLevel: projectToLevel, decide: decide, reasonText: reasonText });
  if (typeof window !== "undefined") window.sideSeamMagnet = api;
})();
