// ══════════════════════════════════════════════
// designPocketEdit.js — 디자인 «디테일»: 도면에서 앞 주머니 위치·모양 직접 편집(UI 전용).
//
// 계약:
//   · 형식·기본값·검사는 designPocket.js 그대로. 여기는 «끄는 동안의 미리보기 사본(draft)»만 들고 있다.
//   · 주머니 안쪽 끌기 = 위치(앞중심에서·가슴선에서) / 손잡이 3종 = 폭(옆 가운데) · 높이(왼 아래 모서리) · 밑점 깊이(밑점).
//     대칭 오각형 유지 — 폭은 가운데 고정 좌우 대칭, 밑점은 가운데 고정.
//   · 놓을 때 유효하면 **숫자 적용과 같은 onApplyPocket 한 번**(window.designPocketUI.applyFromDrag) — 두 번째 적용 경로 없음.
//     걸리면 사유만 보이고 마지막 적용값을 그대로 둔다(자동 이동 없음).
//   · 입력칸에 미적용 값(좌우·치수 · 빈칸/잘못된 값 포함)이 있으면 끌기를 시작하지 않고, 놓기 직전에도 다시 본다 — «입력 적용 또는 되돌리기» 안내.
//   · 켜지는 조건: 디자인 stage · 디테일 탭 · 패턴선 도구 off · 적용된 주머니가 지금 몸판 위에서 유효.
//     Space(화면 이동)·두 손가락(핀치)·Esc·pointercancel·도구/탭 전환 = 취소(마지막 적용값 유지).
//   · 모양은 SVG style 속성으로만 준다(css/style.css 는 UI 파일럿 기준선 해시로 고정 — onboardingStepperCheck·checkBadgeCheck).
//   · 좌표: 앞판 도안 좌표(cm) ↔ 화면은 c2p + 앞판 배치 offset(L.front) · 확대(SC*viewZ). 끄는 양은 px/(SC*viewZ).
//     앞중심 방향(sign)은 designPocket 틀이 정한다. 착용자 좌우(side)는 어느 앞판에 다는지만 정하므로 끌기 계산과 무관.
// ══════════════════════════════════════════════
(function () {
  "use strict";
  const STEP = 0.1;   // 끌기 결과를 0.1cm(1mm)로 맞춘다
  let drag = null, selected = false, hooked = false;

  const DP = () => window.designPocket;
  const UI = () => window.designPocketUI;
  const r1 = v => Math.round(v / STEP) * STEP;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fix = v => Math.round(v * 1e4) / 1e4;
  function project() { const dw = window.designWorkflow; return (dw && dw.current && dw.current()) || null; }
  function inDesign() { return typeof window.isDesignStageActive === "function" && window.isDesignStageActive(); }
  function toolOff() { return !window.designLineTool || window.designLineTool.getMode() === "off"; }
  function detailOn() { const u = UI(); return !!(u && u.detailActive && u.detailActive()); }
  function rerender() { if (typeof render === "function") render(); }

  // 편집 가능 = 디자인 · 디테일 탭 · 선 도구 off · 적용된 주머니가 지금 몸판 위에서 유효(표시 중).
  function editable(p) {
    p = p || project(); const D = DP();
    if (!p || !D || !D.get(p) || !inDesign() || !detailOn() || !toolOff()) return false;
    const pv = D.previewFor(p); return !!(pv && pv.ok);
  }

  // 끈 양(cm) → 새 설정. 범위(LIMITS)·밑점 ≤ 높이−1 안에서만 움직인다(형식 밖으로 끌려가지 않음).
  function specFor(d, dx, dy) {
    const L = DP().LIMITS, s = Object.assign({}, d.spec0);
    if (d.kind === "body") {
      s.cxFromCfCm = fix(clamp(r1(d.spec0.cxFromCfCm + d.sign * dx), L.cxFromCfCm[0], L.cxFromCfCm[1]));
      s.topBelowBustCm = fix(clamp(r1(d.spec0.topBelowBustCm + dy), L.topBelowBustCm[0], L.topBelowBustCm[1]));
    } else if (d.kind === "w") {
      s.widthCm = fix(clamp(r1(d.spec0.widthCm + 2 * dx), L.widthCm[0], L.widthCm[1]));
    } else if (d.kind === "h") {
      s.heightCm = fix(clamp(r1(d.spec0.heightCm + dy), Math.max(L.heightCm[0], d.spec0.tipDepthCm + 1), L.heightCm[1]));
    } else if (d.kind === "tip") {   // 밑점만 내려감/올라감: 옆선 끝은 그대로 → 높이·밑각이 같이 변한다
      const t0 = d.spec0.tipDepthCm, h0 = d.spec0.heightCm;
      const lo = Math.max(L.tipDepthCm[0] - t0, L.heightCm[0] - h0), hi = Math.min(L.tipDepthCm[1] - t0, L.heightCm[1] - h0);
      const k = clamp(r1(dy), lo, hi);
      s.tipDepthCm = fix(t0 + k); s.heightCm = fix(h0 + k);
    }
    return s;
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  function check(p, spec) {
    const D = DP(), ev = D.evaluate(spec, D.contextOf(p));
    return ev.ok ? { ok: true } : { ok: false, reason: ev.reason };
  }

  function unappliedNow() { const u = UI(); return (u && u.unapplied) ? (u.unapplied() || []) : []; }
  function blockedNote() {
    const u = UI(); if (!u) return;
    u.note(i18n.msg("note.design-pocket-edit.inputs-unapplied", { fields: i18n.lazy(() => unappliedNow().join("·")) }));
  }

  function cancel(why) {
    if (!drag) return false;
    const svgEl = typeof svg !== "undefined" ? svg : null;
    try { if (svgEl && drag.pointerId != null && svgEl.releasePointerCapture) svgEl.releasePointerCapture(drag.pointerId); } catch (_) {}
    const moved = drag.moved; drag = null;
    if (moved && UI()) UI().note(i18n.msg("note.design-pocket-edit.cancelled"));
    if (why !== "silent") rerender();
    return true;
  }

  // render.js 의 주머니 표시가 읽는다: 끄는 중이면 draft 모양(걸리면 invalid 표시), 아니면 null(기존 previewFor).
  function draftPreview(p) {
    if (!drag || !drag.moved) return null;
    const D = DP(), pl = D.place(drag.spec, D.contextOf(p));
    if (!pl.ok) return null;
    return { ok: true, side: pl.spec.side, attach: pl.attach, invalid: !drag.valid,
      label: t(pl.spec.side === "left" ? "note.design-pocket.preview-left" : "note.design-pocket.preview-right") };
  }

  // 편집층(디자인 hit layer 위): 주머니 안쪽 hit 다각형 + (선택됐을 때) 손잡이 3종.
  function appendLayer(svgEl, p, Lay, scale) {
    if (!editable(p)) { if (drag) cancel("silent"); selected = false; return; }
    const D = DP(), spec = drag ? drag.spec : D.get(p), pl = D.place(spec, D.contextOf(p));
    if (!pl.ok) return;
    const off = (Lay && Lay.front) ? Lay.front : { dx: 0, dy: 0 };
    const g = E("g", { transform: "translate(" + (off.dx * scale) + "," + (off.dy * scale) + ")", "data-design-root": "pocket-edit", "data-pocket-edit-selected": selected ? "1" : "0" });
    const pts = pl.verts.map(v => c2p(v.x, v.y));
    g.appendChild(E("polygon", { points: pts.map(q => q[0] + "," + q[1]).join(" "), class: "pocket-edit-hit" + (selected ? " is-selected" : ""), "data-pocket-edit": "body",
      style: "pointer-events:all;cursor:move;touch-action:none;" + (selected ? "fill:rgba(124,58,237,.06);stroke:#7C3AED;stroke-width:1" : "fill:transparent;stroke:none") }));
    if (selected) {
      const v = pl.verts;   // 0 입구 왼 · 1 입구 오른 · 2 오른 아래 · 3 밑점 · 4 왼 아래 (앞판 좌표 · x 는 화면 오른쪽으로 +)
      const right = v[1].x >= v[0].x ? [1, 2] : [0, 4], left = right[0] === 1 ? 4 : 2;
      const hs = [
        ["w", (v[right[0]].x + v[right[1]].x) / 2, (v[right[0]].y + v[right[1]].y) / 2],
        ["h", v[left].x, v[left].y],
        ["tip", v[3].x, v[3].y]
      ];
      hs.forEach(([k, x, y]) => {
        const [px, py] = c2p(x, y);
        g.appendChild(E("circle", { cx: px, cy: py, r: 12, class: "pocket-edit-handle-hit", "data-pocket-edit": k,
          style: "fill:transparent;pointer-events:all;touch-action:none;cursor:" + (k === "w" ? "ew-resize" : "ns-resize") }));
        g.appendChild(E("circle", { cx: px, cy: py, r: 5, class: "pocket-edit-handle pocket-edit-handle-" + k, "data-pocket-handle": k,
          style: "fill:#fff;stroke:#7C3AED;stroke-width:2;pointer-events:none" }));
      });
    }
    svgEl.appendChild(g);
  }

  function onDown(e) {
    if (typeof spaceDown !== "undefined" && spaceDown) return;              // Space+끌기 = 화면 이동 우선
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const cp = window.canvasPan; if (cp && (cp.touchCount() > 1 || cp.pinching())) return;
    const el = e.target && e.target.closest && e.target.closest("[data-pocket-edit]");
    if (!el) { if (selected && !drag) { selected = false; requestAnimationFrame(rerender); } return; }
    const p = project(); if (!editable(p)) return;
    // 입력칸에 «주머니 적용»하지 않은 값(빈칸·잘못된 값 포함)이 있으면 끌기를 시작하지 않는다 — 놓을 때 입력칸을 덮게 되므로.
    if (unappliedNow().length) { blockedNote(); e.stopPropagation(); e.preventDefault(); return; }
    if (!hooked && cp && cp.onMultiTouch) { hooked = true; cp.onMultiTouch(() => cancel()); }
    const D = DP(), spec0 = JSON.parse(JSON.stringify(D.get(p))), pl = D.place(spec0, D.contextOf(p));
    if (!pl.ok) return;
    selected = true;
    drag = { kind: el.getAttribute("data-pocket-edit"), pointerId: e.pointerId, x: e.clientX, y: e.clientY, spec0, spec: spec0, sign: pl.sign, moved: false, valid: true, reason: null };
    try { svg.setPointerCapture(e.pointerId); } catch (_) {}
    e.stopPropagation(); e.preventDefault();   // 배치 드래그·패턴선·빈 곳 화면 이동으로 가지 않는다
    rerender();
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.stopPropagation();
    const p = project();
    if (!editable(p) || (typeof spaceDown !== "undefined" && spaceDown)) { cancel(); return; }
    const scale = SC * viewZ; if (!(scale > 0)) return;
    const s = specFor(drag, (e.clientX - drag.x) / scale, (e.clientY - drag.y) / scale);
    if (same(s, drag.spec)) return;
    drag.spec = s; drag.moved = !same(s, drag.spec0);
    const c = check(p, s); drag.valid = c.ok; drag.reason = c.ok ? null : c.reason;
    if (UI()) UI().note(c.ok ? "" : i18n.msg("note.design-pocket-edit.invalid-live", { reason: c.reason }));
    rerender();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.stopPropagation();
    const d = drag, p = project();
    try { svg.releasePointerCapture(e.pointerId); } catch (_) {}
    drag = null;
    if (!d.moved || same(d.spec, d.spec0) || !p) { rerender(); return; }
    if (unappliedNow().length) { blockedNote(); rerender(); return; }   // 끄는 중 입력칸을 고쳤으면 놓아도 적용하지 않는다(입력·적용본 보호)
    const c = check(p, d.spec);   // 놓는 순간 다시 검사(끄는 사이 몸판이 바뀌었을 수 있음)
    if (!c.ok) {
      if (UI()) UI().note(i18n.msg("note.design-pocket-edit.rejected", { reason: i18n.lazy(() => { const q = check(p, d.spec); return q.ok ? c.reason : q.reason; }) }));
      rerender(); return;
    }
    if (UI()) UI().applyFromDrag(d.spec);   // = onApplyPocket 한 번(입력칸·완료 안내·render 포함)
    else rerender();
  }

  function attach() {
    if (typeof svg === "undefined" || !svg) return;
    svg.addEventListener("pointerdown", onDown, true);   // 캡처: 배치 hit rect·패턴선·캔버스 팬보다 먼저
    svg.addEventListener("pointermove", onMove, true);
    svg.addEventListener("pointerup", onUp, true);
    svg.addEventListener("pointercancel", e => { if (drag && e.pointerId === drag.pointerId) { e.stopPropagation(); cancel(); } }, true);
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      if (drag) { e.preventDefault(); e.stopPropagation(); cancel(); return; }
      if (selected) { selected = false; rerender(); }
    }, true);
    window.addEventListener("blur", () => cancel());
    document.addEventListener("visibilitychange", () => { if (document.hidden) cancel(); });
  }
  attach();

  window.designPocketEdit = Object.freeze({
    appendLayer, draftPreview, cancel, editable,
    // 탭·도구 전환 때(ui.js · designLineTool) 진행 중 끌기 취소 + 선택 해제
    onContextChange() { const had = !!drag || selected, p = project(); cancel("silent"); selected = false; if (had || (p && DP() && DP().get(p))) rerender(); },
    // 회귀용(순수): 끈 양(cm) → 새 설정
    _specFor: (kind, spec0, sign, dx, dy) => specFor({ kind, spec0, sign }, dx, dy),
    _state: () => ({ dragging: !!drag, selected, moved: !!(drag && drag.moved), valid: drag ? drag.valid : null })
  });
})();
