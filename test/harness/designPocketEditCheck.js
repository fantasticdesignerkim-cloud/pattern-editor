// ══════════════════════════════════════════════
// designPocketEditCheck.js — 도면에서 앞 주머니 위치·모양 직접 편집(js/designPocketEdit.js) 회귀.
//   세션 구성(박시 Ⓐ 셔츠 · 몸판/소매/카라 완료)은 designPocketCheck.js 의 makeSession/buildShirt 를 그대로 읽어 쓴다(복붙 표류 방지).
//   §1 끈 양 → 설정(순수): 앞중심 방향 부호 · 폭 대칭(2×) · 높이 · 밑점(높이 동반) · 0.1cm · 범위 고정
//   §2 place() = evaluate() 의 부착선(유효할 때 같은 좌표) · 걸릴 때도 모양을 돌려줌
//   §3 실제 이벤트 흐름(캡처 리스너): 누름 → 끌기(적용값 불변 · 미리보기) → 놓기 = applyFromDrag 한 번
//   §4 무효 놓기 = 적용 안 함 · 사유 안내 · 마지막 적용값 유지 / Esc · pointercancel · 핀치 취소
//   §5 게이트: Space · 패턴선 도구 · 디테일 탭 밖 · 주머니 없음 = 편집층 없음
//   §6 좌우(side)·확대(SC*viewZ)·배치 offset: 같은 화면 끌기 → 같은 cm 이동
//   §8 입력칸 미적용 값(좌우·치수·빈칸) = 끌기 시작 안 함 + 안내 · 끄는 중 생기면 놓아도 적용 안 함 · 적용/되돌린 뒤 정상 끌기
//   node test/harness/designPocketEditCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
const V = require("./versionHelper");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
process.on("uncaughtException", e => { console.log("designPocketEditCheck: 예외 — " + (e && e.stack || e).toString().split("\n").slice(0, 5).join(" | ")); fails.slice(0, 20).forEach(f => console.log("  ✗ " + f)); process.exit(1); });
const ROOT0 = path.join(__dirname, "..", "..");
const base = fs.readFileSync(path.join(__dirname, "designPocketCheck.js"), "utf8");
let head = base.slice(base.indexOf("const J = JSON.stringify"), base.indexOf("function hashStr"));
head = head.replace("  return S;\n}", "  S.sb = sb; return S;\n}");
if (head.indexOf("S.sb = sb") < 0) { console.log("designPocketEditCheck: designPocketCheck 세션 구성을 읽지 못함"); process.exit(1); }
const { makeSession, buildShirt } = new Function("vm", "fs", "path", "__dirname", "V", head + "\nreturn { makeSession, buildShirt };")(vm, fs, path, __dirname, V);
const EDIT_SRC = fs.readFileSync(path.join(ROOT0, "js", "designPocketEdit.js"), "utf8");
const near = (a, b, e) => Math.abs(a - b) <= (e == null ? 1e-6 : e);

// 편집 모듈을 세션 sandbox 에 싣는다: svg/document 리스너를 잡아 실제 캡처 핸들러를 부른다.
function withEdit(S, opts) {
  opts = opts || {};
  const sb = S.sb, L = { svg: {}, doc: {}, win: {} }, applied = [], notes = [];
  const reg = bag => (t, f) => { (bag[t] = bag[t] || []).push(f); };
  sb.svg = { addEventListener: reg(L.svg), setPointerCapture() {}, releasePointerCapture() {} };
  sb.document.addEventListener = reg(L.doc);
  sb.window.addEventListener = reg(L.win);
  sb.requestAnimationFrame = f => f();
  sb.SC = opts.SC || 10; sb.viewZ = opts.viewZ || 1;
  let renders = 0; sb.render = () => { renders++; };
  const drawn = []; sb.E = (tag, a) => { const n = { tag, a: a || {}, kids: [], appendChild(c) { this.kids.push(c); } }; drawn.push(n); return n; };
  const st = { tab: "detail", mode: "off", unapplied: [] };
  sb.window.designLineTool = Object.assign({}, sb.window.designLineTool, { getMode: () => st.mode });
  sb.window.designPocketUI = { detailActive: () => st.tab === "detail", note: m => notes.push(m == null ? "" : String(m)), unapplied: () => st.unapplied.slice(),
    applyFromDrag: spec => { applied.push(JSON.parse(JSON.stringify(spec))); const r = S.DP.apply(S.P(), spec); return { ok: r.ok }; } };
  vm.runInContext(EDIT_SRC, sb, { filename: "designPocketEdit.js" });
  const PE = sb.window.designPocketEdit;
  const fire = (bag, type, ev) => { (bag[type] || []).forEach(f => f(ev)); return ev; };
  const target = kind => ({ closest: sel => (kind && /data-pocket-edit/.test(sel)) ? { getAttribute: () => kind } : null });
  const ev = (kind, x, y, extra) => Object.assign({ pointerId: 1, pointerType: "mouse", button: 0, clientX: x, clientY: y, target: target(kind),
    stopped: false, stopPropagation() { this.stopped = true; }, preventDefault() {}, stopImmediatePropagation() { this.stopped = true; } }, extra || {});
  return { PE, L, applied, notes, st, drawn, renders: () => renders, sb,
    down: (kind, x, y, extra) => fire(L.svg, "pointerdown", ev(kind, x, y, extra)),
    move: (x, y, extra) => fire(L.svg, "pointermove", ev(null, x, y, extra)),
    up: (x, y, extra) => fire(L.svg, "pointerup", ev(null, x, y, extra)),
    cancelPtr: () => fire(L.svg, "pointercancel", ev(null, 0, 0)),
    key: k => fire(L.doc, "keydown", { key: k, preventDefault() {}, stopPropagation() {} }),
    layer: () => { drawn.length = 0; const root = sb.E("svg"); PE.appendLayer(root, S.P(), S.DLy.ensureLayout(S.P()), sb.SC * sb.viewZ); return root.kids[0] || null; } };
}

(function main() {
  // ── §1 순수 끌기 계산 ──
  {
    const S = makeSession(); const W = S.W; withEdit(S); const PE = W.designPocketEdit, d0 = S.DP.defaultSpec();
    let s = PE._specFor("body", d0, -1, 2.34, -1.06);
    ok(near(s.cxFromCfCm, 11 - 2.3) && near(s.topBelowBustCm, 2 - 1.1), "1: 위치 — 앞중심이 오른쪽(sign −1)이면 오른쪽으로 끌수록 앞중심에 가까워짐 · 0.1cm");
    s = PE._specFor("body", d0, 1, 2.34, 0); ok(near(s.cxFromCfCm, 13.3), "1: 위치 — sign +1 이면 반대");
    s = PE._specFor("w", d0, -1, 1.5, 9); ok(near(s.widthCm, 18) && s.heightCm === 16 && s.cxFromCfCm === 11, "1: 폭 — 가운데 고정 대칭(2×) · 다른 값 불변");
    s = PE._specFor("h", d0, -1, 9, 2); ok(near(s.heightCm, 18) && s.tipDepthCm === 3 && s.widthCm === 15, "1: 높이 — 밑각 불변");
    s = PE._specFor("tip", d0, -1, 0, 1.5); ok(near(s.tipDepthCm, 4.5) && near(s.heightCm, 17.5), "1: 밑점 — 옆선 끝 고정, 밑각·높이 같이");
    s = PE._specFor("w", d0, -1, -100, 0); ok(s.widthCm === 5, "1: 폭 하한 5 고정");
    s = PE._specFor("h", d0, -1, 0, -100); ok(s.heightCm === 5 && S.DP.normalizeSpec(s).ok, "1: 높이 하한 = max(5, 밑각+1) · 형식 유효");
    s = PE._specFor("tip", d0, -1, 0, -100); ok(near(s.tipDepthCm, 0.5) && near(s.heightCm, 13.5), "1: 밑점 하한 0.5");
    s = PE._specFor("body", d0, -1, 0, -500); ok(s.topBelowBustCm === -10, "1: 위치 범위(가슴선 −10) 고정");
  }

  // ── §2~§6: 완료된 셔츠 + 주머니 적용 ──
  const B = buildShirt(); ok(B.ok, "0: 셔츠 몸판·소매·카라 완료");
  const S = B.S, P = B.P, DP = S.DP;
  const ap = DP.apply(P, DP.defaultSpec()); ok(ap.ok, "0: 기본 주머니 적용");
  const H = withEdit(S), PE = H.PE;
  {
    const ctx = DP.contextOf(P), ev = DP.evaluate(DP.get(P), ctx), pl = DP.place(DP.get(P), ctx);
    ok(pl.ok && JSON.stringify(pl.attach) === JSON.stringify(ev.attach), "2: place() 부착선 = evaluate() 부착선");
    const far = Object.assign(DP.defaultSpec(), { cxFromCfCm: 38 }), pf = DP.place(far, ctx), ef = DP.evaluate(far, ctx);
    ok(!ef.ok && pf.ok && pf.verts.length === 5, "2: 걸리는 자리 — evaluate 는 사유, place 는 모양을 돌려줌");
  }
  // §5 게이트(먼저: 선택 전 편집층)
  {
    const g = H.layer(); ok(!!g && g.kids.length === 1 && g.kids[0].a["data-pocket-edit"] === "body", "5: 디테일 탭·도구 off → 안쪽 hit 만(손잡이 없음)");
    H.st.mode = "draw"; ok(H.layer() === null && !PE.editable(P), "5: 패턴선 도구 켜짐 → 편집층 없음"); H.st.mode = "off";
    H.st.tab = "body"; ok(H.layer() === null, "5: 디테일 탭 밖 → 편집층 없음"); H.st.tab = "detail";
    H.sb.spaceDown = true; const e = H.down("body", 100, 100); ok(!e.stopped && !PE._state().dragging, "5: Space 누른 채 = 화면 이동 우선(끌기 시작 안 함)"); H.sb.spaceDown = false;
    const e2 = H.down(null, 5, 5); ok(!e2.stopped && !PE._state().dragging, "5: 주머니 밖 누름 = 전파 그대로");
  }
  // §3 위치 끌기 → 놓기 = 적용 한 번
  {
    const before = JSON.stringify(DP.get(P)), sign = DP.place(DP.get(P), DP.contextOf(P)).sign;
    const e = H.down("body", 100, 100); ok(e.stopped && PE._state().dragging, "3: 주머니 안쪽 누름 → 끌기 시작 · 전파 막음(배치 드래그·팬으로 안 감)");
    ok(H.layer().kids.length === 1 + 6, "3: 선택되면 손잡이 3종(+넓은 hit) 표시");
    H.move(120, 85);   // +2cm 오른쪽, −1.5cm 위 (SC 10 · viewZ 1)
    ok(JSON.stringify(DP.get(P)) === before, "3: 끄는 동안 적용값 불변");
    const dpv = PE.draftPreview(P); ok(dpv && dpv.ok && dpv.invalid === false, "3: 끄는 중 미리보기 = 사본(유효)");
    H.up(120, 85);
    const cur = DP.get(P);
    ok(H.applied.length === 1, "3: 놓기 = applyFromDrag 한 번");
    ok(near(cur.cxFromCfCm, 11 + sign * 2) && near(cur.topBelowBustCm, 0.5) && cur.widthCm === 15, "3: 적용값 = 앞중심·가슴선 기준 이동");
    ok(!PE._state().dragging && PE.draftPreview(P) === null, "3: 놓은 뒤 미리보기 사본 없음");
  }
  // 손잡이 3종
  {
    const n0 = H.applied.length;
    H.down("w", 0, 0); H.move(10, 0); H.up(10, 0); ok(H.applied.length === n0 + 1 && near(DP.get(P).widthCm, 17), "3: 폭 손잡이 +1cm → 폭 +2(대칭)");
    H.down("h", 0, 0); H.move(0, 10); H.up(0, 10); ok(near(DP.get(P).heightCm, 17) && DP.get(P).tipDepthCm === 3, "3: 높이 손잡이 +1cm");
    H.down("tip", 0, 0); H.move(0, 5); H.up(0, 5); ok(near(DP.get(P).tipDepthCm, 3.5) && near(DP.get(P).heightCm, 17.5), "3: 밑점 손잡이 +0.5cm");
    const n1 = H.applied.length; H.down("w", 0, 0); H.up(0, 0); ok(H.applied.length === n1, "3: 움직임 없는 누름 = 적용 안 함(선택만)");
  }
  // §4 무효 놓기 · 취소
  {
    const keep = JSON.stringify(DP.get(P)), n = H.applied.length; H.notes.length = 0;
    H.down("body", 0, 0); H.move(-400, 0);   // 앞판 밖으로
    ok(PE.draftPreview(P) && PE.draftPreview(P).invalid === true, "4: 걸리는 자리 = 미리보기 invalid");
    ok(H.notes.some(s => s.length > 0), "4: 끄는 중 걸림 사유 안내");
    H.up(-400, 0);
    ok(H.applied.length === n && JSON.stringify(DP.get(P)) === keep, "4: 무효 놓기 = 적용 안 함 · 마지막 적용값 유지");
    ok(H.notes.length > 0 && H.notes[H.notes.length - 1].length > 0, "4: 거부 사유 표시");
    H.down("body", 0, 0); H.move(20, 0); H.key("Escape");
    ok(!PE._state().dragging && JSON.stringify(DP.get(P)) === keep && H.applied.length === n, "4: Esc = 취소 · 값 유지");
    H.up(20, 0); ok(H.applied.length === n, "4: Esc 뒤 손 떼기 = 아무 일 없음");
    H.down("body", 0, 0); H.move(20, 0); H.cancelPtr(); ok(!PE._state().dragging && JSON.stringify(DP.get(P)) === keep, "4: pointercancel = 취소");
    H.down("body", 0, 0); H.move(20, 0); H.st.mode = "select"; H.move(30, 0);
    ok(!PE._state().dragging && JSON.stringify(DP.get(P)) === keep, "4: 끄는 중 도구 전환 = 취소"); H.st.mode = "off";
    H.down("body", 0, 0); H.move(20, 0); PE.onContextChange(); ok(!PE._state().dragging && !PE._state().selected, "4: 탭 전환 = 취소·선택 해제");
    H.up(20, 0); ok(H.applied.length === n, "4: 취소 뒤 적용 없음");
  }
  // §8 입력칸 미적용 값 보호
  {
    const keep = JSON.stringify(DP.get(P)), n = H.applied.length; H.notes.length = 0;
    H.st.unapplied = ["폭"];
    const e = H.down("body", 0, 0);
    ok(e.stopped && !PE._state().dragging, "8: 미적용 값 있음 → 끌기 시작 안 함(누름은 삼켜 배치·팬으로 안 감)");
    ok(H.notes.length && /폭/.test(H.notes[H.notes.length - 1]) && /적용|되돌/.test(H.notes[H.notes.length - 1]), "8: «입력값을 먼저 적용하거나 되돌리세요» + 칸 이름");
    H.move(30, 0); H.up(30, 0); ok(H.applied.length === n && JSON.stringify(DP.get(P)) === keep, "8: 이어진 이동·놓기 = 아무 일 없음");
    H.st.unapplied = ["좌우", "높이"]; H.down("w", 0, 0); ok(!PE._state().dragging, "8: 손잡이도 같은 검사(좌우·빈칸 포함)");
    H.st.unapplied = [];
    H.down("body", 0, 0); H.move(-20, 0); H.st.unapplied = ["폭"]; H.up(-20, 0);
    ok(H.applied.length === n && JSON.stringify(DP.get(P)) === keep, "8: 끄는 중 입력칸을 고치면 놓아도 적용 안 함(입력·적용본 보호)");
    ok(/폭/.test(H.notes[H.notes.length - 1]), "8: 놓기 거부 안내");
    H.st.unapplied = [];   // = «주머니 적용» 또는 «입력 되돌리기» 뒤
    H.down("body", 0, 0); H.move(-20, 0); H.up(-20, 0);
    ok(H.applied.length === n + 1 && JSON.stringify(DP.get(P)) !== keep, "8: 적용/되돌린 뒤 정상 끌기 = 적용 한 번");
  }
  // §6 좌우·확대·배치 offset
  {
    const R = DP.apply(P, Object.assign(DP.defaultSpec(), { side: "right" })); ok(R.ok, "6: 착용자 오른쪽으로 적용");
    const H2 = withEdit(S, { SC: 11, viewZ: 2 }), c0 = DP.get(P).cxFromCfCm, sign = DP.place(DP.get(P), DP.contextOf(P)).sign;
    H2.down("body", 0, 0); H2.move(44, 0); H2.up(44, 0);   // 44px / (11×2) = 2cm
    ok(near(DP.get(P).cxFromCfCm, c0 + sign * 2) && DP.get(P).side === "right", "6: 확대 2× · 오른쪽 앞판에서도 같은 cm 이동 · side 보존");
    const Lay = S.DLy.ensureLayout(P); Lay.front.dx += 7; Lay.front.dy -= 3;
    const g = H2.layer(), tr = g && g.a.transform;
    ok(tr === "translate(" + (Lay.front.dx * 22) + "," + (Lay.front.dy * 22) + ")", "6: 편집층 = 앞판 배치 offset × 배율 동승");
  }
  // 주머니 없음 → 편집층 없음 · 끌기 시작 안 함
  {
    DP.clear(P); const H3 = withEdit(S);
    ok(H3.layer() === null && !H3.PE.editable(P), "5: 주머니 없음 → 편집층 없음");
    const e = H3.down("body", 0, 0); ok(!e.stopped, "5: 주머니 없음 → 누름 전파 그대로");
  }
  // index.html: 스크립트·안내·캐시
  {
    const html = fs.readFileSync(path.join(ROOT0, "index.html"), "utf8");
    const iP = html.indexOf('src="js/designPocket.js?v='), iE = html.indexOf('src="js/designPocketEdit.js?v='), iU = html.indexOf('src="js/ui.js?v=');
    ok(iP > 0 && iP < iE && iE < iU, "7: 스크립트 순서 designPocket → designPocketEdit → ui");
    ok(V.isToken(V.assetToken(html, "js/designPocketEdit.js")), "7: designPocketEdit 캐시 토큰");
    ok(/id="pocketDragHint"[^>]*data-i18n="inspector.insp.pocket-drag-hint"/.test(html), "7: 디테일 패널 끌기 안내");
    const LOC = {}; ["ko", "en", "ja"].forEach(l => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT0, "js", "locales", l + ".js"), "utf8"), { window: w }); LOC[l] = w.DOROBO_LOCALES[l]; });
    ["inspector.insp.pocket-drag-hint", "note.design-pocket-edit.invalid-live", "note.design-pocket-edit.rejected", "note.design-pocket-edit.cancelled"]
      .forEach(k => ok(["ko", "en", "ja"].every(l => typeof LOC[l][k] === "string" && LOC[l][k].length > 0), "7: ko/en/ja 문구 " + k));
  }

  console.log("designPocketEditCheck: " + PASS + " pass, " + FAIL + " fail");
  fails.slice(0, 40).forEach(f => console.log("  ✗ " + f));
  process.exit(FAIL ? 1 : 0);
})();
