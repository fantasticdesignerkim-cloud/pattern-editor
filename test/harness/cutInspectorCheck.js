// ══════════════════════════════════════════════
// cutInspectorCheck.js — 재단 설정바(DOROBO-INSPECTOR-CUT-01) 화면 동작
//   §1 접힌 조각 줄 요약 · §2 도면 변 → 목록 선택·상세 열림 · §3 상세 여닫기와 선택은 따로 · §4 접힌 상태의 확인 표시
//   §5 상단 건수 = 출력 사전 점검 그대로(시접 5/5종과 출력 막힘이 함께) · 막힘 사유는 목록 맨 위 · §6 출력 창 등급 구분·버튼
//   §7 시접 카드: 접히는 것은 설명뿐 · §8 화면 조작이 저장값·완료본을 바꾸지 않음 · §9 마크업
//   수량 거부·다트 선택 해제는 cutPanelUiCheck §5·§6. 크기·가림은 브라우저 확인.
//   node test/harness/cutInspectorCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), J = JSON.stringify;
const { open } = require("./cutUiDom"), T = require("./i18nT").t;
let PASS = 0; const fails = []; const ok = (c, n) => { if (c) PASS++; else fails.push(n); };
const S = open(), { P, W, $ } = S; ok(S.ready, "준비: 셔츠 완료 → 재단 화면");
const btn = id => S.q(".cut-item-btn[data-piece=\"" + id + "\"]"), more = id => S.q("details[data-more=\"" + id + "\"]"), flags = id => btn(id).querySelectorAll(".ci-flag").map(f => f.textContent), openIds = () => S.qa("details[data-more]").filter(d => d.open).map(d => d.dataset.more);
const hashes = () => J([P.working.bodiceResult.hash, P.working.sleeveResult.hash, P.working.collarResult.hash, P.working.designResult.hash]), h0 = hashes(), w0 = J(P.working);

// §1
ok(S.qa("details[data-more]").length === 5 && openIds().length === 0, "1: 처음엔 조각 5개 모두 접힘");
const fs0 = btn("front").querySelector(".ci-setup").textContent, bk0 = btn("back").querySelector(".ci-setup").textContent;
ok(/90°/.test(fs0) && /좌우 각 1장/.test(fs0) && /시접 완료/.test(fs0), "1: 앞판 = 식서·좌우 쌍·시접");
ok(/1장/.test(bk0) && /골선/.test(bk0) && !/좌우/.test(bk0), "1: 뒤판 = 수량·골선");
ok(S.qa(".ci-flag").length === 0 && $("cutChecks").textContent === "출력 가능" && $("cutChecks").dataset.state === "ok", "1: 정상본 = 확인 표시 없음 · «출력 가능»");
ok(!!more("back").querySelector(".ci-size") && !btn("back").querySelector(".ci-size"), "1: 치수·둘레는 상세 안");

// §2
S.tapEdge("collar-body", "attach");
ok(S.edge() === "collar-body|attach" && S.sel() === "collar-body" && btn("collar-body").getAttribute("aria-pressed") === "true" && J(openIds()) === J(["collar-body"]), "2: 도면에서 칼라 변 → 목록 선택·상세 열림");
{ const side = S.q(".cut-side"), it = S.item("back"); side.rect = { top: 100, bottom: 500, left: 0, right: 300, width: 300, height: 400 }; it.rect = { top: 900, bottom: 1000, left: 0, right: 300, width: 300, height: 100 }; side.scrollTop = 0;
  S.tapEdge("back", "hem"); ok(side.scrollTop === 792, "2: 목록 밖 조각이면 그 조각까지 스크롤");
  it.rect = { top: 150, bottom: 250, left: 0, right: 300, width: 300, height: 100 }; side.scrollTop = 40; S.tapEdge("back", "side-seam"); ok(side.scrollTop === 40, "2: 이미 다 보이면 움직이지 않음"); }
btn("front").click();
ok(S.sel() === "front" && S.edge() === null && $("cutSeamCard").hidden && J(openIds()) === J(["front"]), "2: 목록에서 다른 조각 → 카드 닫힘 · 선택과 상세가 같은 조각");

// §3
const sm = id => more(id).querySelector("summary");
sm("front").click(); ok(S.sel() === "front" && !more("front").open, "3: 상세를 접어도 선택 유지");
sm("back").click(); ok(S.sel() === "front" && more("back").open, "3: 다른 조각 상세를 열어도 선택 유지");
S.type(S.q('input[data-qty="back"]'), "2"); ok(more("back").open && !more("front").open && S.sel() === "front", "3: 값을 바꿔 다시 그려도 여닫힘·선택 유지");
btn("collar-stand").click(); btn("front").click(); ok(more("front").open && more("back").open, "3: 다시 고르면 상세가 열림 · 직접 연 상세는 그대로");
S.q('[data-qty-reset="back"]').click();

// §4 (보류 너치 · 수량·식서 미정 · 식서 보류 · 시접 미완료)
W.cutPrep.addNotch("front", "side-seam", 10, P); W.cutPrep.setEdge("front", "side-seam", { kind: "seam", widthCm: 0.3 }, P); S.reopen();
ok(J(flags("front")) === J(["너치 보류 1"]) && !more("front").open, "4: 보류 너치가 접힌 줄에 보임");
ok(/3mm 이하라 너치를 넣지 않습니다/.test(more("front").textContent), "4: 보류 사유 전문은 상세 안");
{ const pf = W.cutPrint.preflight(P); ok(pf.attention.length === 1 && $("cutChecks").textContent === "출력 가능 · 주의 1" && $("cutChecks").dataset.state === "warn", "4: 상단 = 사전 점검 주의 1"); }
W.cutPrep.setGrain("back", { angleDeg: 80 }, P); { const g = P.working.cutGrain.pieces.back; g.sig = g.sig.replace(/.$/, c => c === "0" ? "1" : "0"); } S.reopen();   // 모양이 바뀐 뒤의 저장값(서명 불일치)
{ const g = W.cutPrep.grainOf(W.cutPrep.derive(P, true), W.cutPrep.displayOf(W.cutPrep.derive(P, true), W.cutPrep.seam(W.cutPrep.derive(P, true), P)), P); ok(J(flags("back")) === J(["식서 보류"]), "4: 식서 보류 표시"); ok(g.state === "ok", "4: 식서 보류 준비가 유효한 저장값"); }
delete P.working.cutGrain;
{ // 엔진 대신 표시 함수에 «미정» 값을 준다: 기본 수량·식서가 없는 조각(이 셔츠에는 없음)
  const src = fs.readFileSync(path.join(__dirname, "..", "..", "js", "cutPrep.js"), "utf8").replace("function defaultQty(id, folded) {", "function defaultQty(id, folded) { if (id === \"back\") return null;").replace("function defaultGrain(p) {", "function defaultGrain(p) { if (p.id === \"back\") return { angleDeg: null, why: \"근거 없음\" };");
  const U = open({ cutPrep: src }), f = U.q(".cut-item-btn[data-piece=\"back\"]"); ok(J(f.querySelectorAll(".ci-flag").map(x => x.textContent)) === J(["수량 미정", "식서 미정"]) && /식서 미정/.test(f.querySelector(".ci-setup").textContent), "4: 수량·식서 미정 표시");
  ok(U.W.cutPrint.preflight(U.P).attention.length === 2 && U.$("cutChecks").textContent === "출력 가능 · 주의 2", "4: 미정 2건 = 사전 점검 주의 2");
  U.type(U.q('input[data-qty="back"]'), "0"); const e = U.q('input[data-qty="back"]'); ok(e.value === "" && /미정/.test(e.closest(".ci-qty").querySelector('[role="alert"]').textContent), "4: 미정에서 0 → 빈칸 유지 · 이유"); }

// §5
P.working.cutQty = { schema: 9, pieces: {} }; S.reopen();
{ const pf = W.cutPrint.preflight(P), first = $("cutList").children[1];
  ok(/시접 5\/5종/.test($("cutStatus").textContent) && $("cutChecks").textContent.indexOf("출력 막힘 1") === 0 && $("cutChecks").dataset.state === "blocked", "5: «시접 5/5종»과 «출력 막힘 1»이 함께 보임");
  ok(pf.blockers.length === 1 && first.textContent === pf.blockers[0], "5: 막힘 사유 전문 = 목록 맨 위(사전 점검 글자 그대로)");
  W.cutPrint.openPanel(); const b = $("cutPrintBody"); ok(["print", "dxf", "dxf-aama"].every(k => b.querySelector("[data-cp=\"" + k + "\"]").disabled && b.querySelector("[data-cp=\"" + k + "\"]").title === pf.blockers[0]), "5: 막히면 인쇄·DXF 세 버튼 모두 꺼짐 + 사유"); W.cutPrint.closePanel(); }
delete P.working.cutQty;
{ // 누락 조각: 엔진이 돌려주는 missing 을 그대로 막힘으로
  const src = fs.readFileSync(path.join(__dirname, "..", "..", "js", "cutPrep.js"), "utf8").replace("missing: b.missing,", "missing: [{ id: \"x\", label: \"커프스\", reason: \"아직 만들지 않음\" }],");
  const U = open({ cutPrep: src }), l = U.$("cutList").children; ok(/출력 막힘 1/.test(l[0].textContent) && /커프스/.test(l[1].textContent) && /아직 만들지 않음/.test(l[1].textContent) && U.qa(".cut-miss").filter(x => /커프스/.test(x.textContent)).length === 1, "5: 누락 조각 = 목록 맨 위 한 번만"); }

// §6
P.working.cutQty = { schema: 1, pieces: { ghost: 1, front: 1 } }; S.reopen();
{ const pf = W.cutPrint.preflight(P); W.cutPrint.openPanel(); const b = $("cutPrintBody"), g = k => b.querySelector("[data-grade=\"" + k + "\"]"), items = k => g(k).nextElementSibling.querySelectorAll("li").map(x => x.textContent);
  ok(pf.ok && pf.attention.length >= 1 && pf.warnings.length >= 1, "6 준비: 주의·경고가 모두 있음");
  ok(J(items("attn")) === J(pf.attention) && J(items("warn")) === J(pf.warnings), "6: 주의와 경고를 나눠 원문 전부 표시");
  const bar = b.querySelector(".cut-print-bar"); ok(b.children[b.children.length - 1] === bar && ["print", "dxf", "dxf-aama"].every(k => !bar.querySelector("[data-cp=\"" + k + "\"]").disabled), "6: 인쇄·DXF 버튼은 본문 맨 끝 고정 칸 · 켜짐"); W.cutPrint.closePanel(); }
delete P.working.cutQty; delete P.working.cutNotches; delete P.working.cutSpec; S.reopen();

// §7
S.tapEdge("front", "armhole");
{ const c = $("cutSeamCard"); ok(!c.hidden && !c.querySelector('[data-act="nadd"]').closest("details") && !$("cutSeamWidth").closest("details"), "7: 폭·너치 추가는 바로 보임");
  const e = c.querySelector('details[data-fold="ease"]'), d = c.querySelector('details[data-fold="defs"]'); ok(e && !e.open && d && !d.open, "7: 이즈 배분·정상 너치 설명은 접힘");
  e.querySelector("summary").click(); S.type($("cutSeamWidth"), "1.2"); $("btnCutSeamApply").click(); ok(c.querySelector('details[data-fold="ease"]').open && S.edge() === "front|armhole", "7: 적용해 다시 그려도 펼침·선택 변 유지");
  S.type($("cutSeamWidth"), "0"); $("btnCutSeamApply").click(); const ni = $("cutNotchInfo"), shown = ni.children_.filter(x => x.tagName === "#TEXT").map(x => x.textContent).join(""); ok(/앞 진동 위/.test(shown) && !ni.querySelector("details"), "7: 재단선에 못 들어가는(시접 0) 너치의 사유는 접히지 않음"); }
delete P.working.cutSpec; S.reopen();

// §8
["bodice", "sleeve", "collar", "design"].forEach(k => ok(!!P.working[k + "Result"], "8 준비: " + k));
ok(hashes() === h0, "8: 완료본 해시 그대로");
{ const now = JSON.parse(J(P.working)); ["cutQty", "cutNotches", "cutSpec", "cutGrain"].forEach(k => { delete now[k]; }); const was = JSON.parse(w0); ["cutQty", "cutNotches", "cutSpec", "cutGrain"].forEach(k => { delete was[k]; }); ok(J(now) === J(was), "8: 재단 설정 말고는 작업 자료 무변경(펼침 상태를 저장하지 않음)"); }

// §9
{ const html = fs.readFileSync(path.join(__dirname, "..", "..", "index.html"), "utf8"), lg = html.slice(html.indexOf('id="cutLegend"'), html.indexOf("</details>", html.indexOf('id="cutLegend"')));
  ok(/cut\.cut-view\.legend-fin[\s\S]*cut\.cut-view\.legend-cut[\s\S]*<\/summary>/.test(lg) && /id="cutDefaults"/.test(lg) && !/id="cutLegend"[^>]*open/.test(html), "9: 접힌 범례에서도 완성선·재단선 구분");
  ok(T("cut.cut-view.legend-cut") === "재단선", "9: 문구"); }

// §10 수량 오류 글자색: 재단 패널은 어두운 테마에서도 밝은 배경(:root 토큰)이라, 이 문구에 걸리는 모든 색이 그 배경에서 4.5:1 이상이어야 한다. CSS_SRC=<파일> 로 다른 사본을 검사.
{ const css = fs.readFileSync(process.env.CSS_SRC || path.join(__dirname, "..", "..", "css", "apple.css"), "utf8"), bg = (css.match(/--ax-group:(#[0-9A-Fa-f]{6})/) || [])[1];
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (x, y) => { const p = [lum(x), lum(y)].sort((m, n) => n - m); return (p[0] + 0.05) / (p[1] + 0.05); };
  const scope = (css.match(/\[data-theme="dark"\] :is\(([^)]*)\)\{color-scheme:dark/) || [])[1] || "";
  const cols = [...css.matchAll(/^([^\n{}]*\.ci-qty-err[^\n{}]*)\{([^}]*)\}/gm)].map(m => (m[2].match(/(?:^|;)color:(#[0-9A-Fa-f]{6})/) || [])[1]).filter(Boolean);
  ok(!!bg && scope.length > 0 && !/cut-view/.test(scope), "10 준비: 재단 패널은 어두운 색 토큰 범위 밖");
  ok(cols.length > 0 && cols.every(c => ratio(c, bg) >= 4.5), "10: 수량 오류 글자색 명암비 4.5:1 이상 — " + cols.map(c => c + " " + ratio(c, bg).toFixed(2)).join(", ")); }

// §11 출력 창 막힘·주의(경고·표의 미정 칸 포함)·결과 글자색: 출력 창도 어두운 색 토큰 범위 밖이라 밝은 카드(--ax-inspector) 위에 그려진다.
//   막힘 상자는 반투명 빨강을 카드 위에 합성한 색이 배경. 이 문구들에 걸리는 모든 color 가 각자 배경에서 4.5:1 이상. CSS_SRC=<파일> 로 다른 사본.
{ const css = fs.readFileSync(process.env.CSS_SRC || path.join(__dirname, "..", "..", "css", "apple.css"), "utf8");
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => c.map(v => v / 255).map(v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (x, y) => { const p = [lum(x), lum(y)].sort((m, n) => n - m); return (p[0] + 0.05) / (p[1] + 0.05); };
  const card = hex((css.match(/--ax-inspector:(#[0-9A-Fa-f]{6})/) || [])[1] || "#000000"), scope = (css.match(/\[data-theme="dark"\] :is\(([^)]*)\)\{color-scheme:dark/) || [])[1] || "";
  const bm = css.match(/\.cut-print-block\{[^}]*background:rgba\((\d+),(\d+),(\d+),([.\d]+)\)/), blockBg = bm ? [1, 2, 3].map(i => +bm[4] * +bm[i] + (1 - +bm[4]) * card[i - 1]) : card;
  ok(!/cut-print|cut-view/.test(scope) && !!bm, "11 준비: 출력 창은 밝은 카드 · 막힘 배경은 합성색");
  const rows = [...css.matchAll(/^([^\n{}]*)\{([^}]*)\}/gm)].map(m => ({ sel: m[1], c: (m[2].match(/(?:^|;)color:(#[0-9A-Fa-f]{6})/) || [])[1] })).filter(r => r.c);
  const pick = re => rows.filter(r => re.test(r.sel)), all = [["막힘", pick(/\.cut-print-block(?![\w-])/), blockBg], ["주의·경고", pick(/\.cut-print \.is-warn/), card], ["결과", pick(/\.cut-print-msg/), card]];
  all.forEach(([k, list, bg]) => ok(list.length > 0 && list.every(r => ratio(hex(r.c), bg) >= 4.5), "11: 출력 창 " + k + " 글자색 4.5:1 이상 — " + list.map(r => r.c + " " + ratio(hex(r.c), bg).toFixed(2)).join(", "))); }

console.log("cutInspectorCheck: " + PASS + " passed, " + fails.length + " failed"); fails.forEach(f => console.log("  FAIL " + f)); process.exit(fails.length ? 1 : 0);
