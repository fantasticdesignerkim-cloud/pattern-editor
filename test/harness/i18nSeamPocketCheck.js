// ══════════════════════════════════════════════
// i18nSeamPocketCheck.js — 리뷰 A(2026-12-04): 옆선·주머니·패턴선 선택 팝업 문구의 영·일 표시
//   §1 사전: 이번 키가 ko/en/ja 에 모두 있고, ko 값 = 바꾸기 전 원문(한국어 화면·하네스 무변경)
//   §2 같은 sandbox 에서 ko → en → ja → ko 전환: 옆선 여유 의도(부호 포함) · 주머니 항목/변 이름 · 걸림 사유 ·
//      착용자 좌우 미리보기 · 책 출처 · 선택 팝업(describe) 글자가 지금 언어를 따른다(새로 고침 없음 · en/ja 에 한글 없음)
//   §3 결과·저장 불변: 주머니 설정(working.pocket)·평가 기하는 언어와 무관하게 바이트 동일 · 의도 판정(targetDiff) 무관
//   §4 옆선 자석 UI 비노출 경로(소스): 기본 꺼짐 · 화면에 켜는 컨트롤 없음 · «자석 붙음» 문구는 snapped 일 때만
//   node test/harness/i18nSeamPocketCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const HANGUL = /[가-힣]/;
const noKo = s => !HANGUL.test(String(s).replace(/\[패턴학교\]/g, ""));   // 책 이름 [패턴학교] 는 고유명(번역하지 않음 · 기존 사전 규칙)

// ── sandbox: 실제 i18n.js + ko/en/ja 사전 + 앱 모듈 ──
const el = { setAttribute() {}, getAttribute() { return null; } };
const sb = {
  Intl, Object, Array, String, Number, Math, JSON, isFinite, console,
  navigator: { languages: ["ko"] },
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },   // 실제 저장소 무접촉
  document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } }
};
sb.window = sb; sb.globalThis = sb; vm.createContext(sb);
["ko", "en", "ja"].forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb, { filename: l + ".js" }));
vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
const I = sb.i18n, D = sb.DOROBO_LOCALES;
vm.runInContext(read("js/sideSeamMagnet.js"), sb, { filename: "sideSeamMagnet.js" });
// 주머니: 최소 앞판(닫힌 사각형 · 앞중심 x=0 · 옆선 y 10~50) — 걸림 사유·미리보기를 실제 평가 함수로 낸다.
const L_ = (a, b, edge) => ({ kind: "line", from: a, to: b, edge: edge });
const FRONT = [L_({ x: 0, y: 0 }, { x: 25, y: 0 }, "shoulder"), L_({ x: 25, y: 0 }, { x: 25, y: 10 }, "armhole"), L_({ x: 25, y: 10 }, { x: 25, y: 50 }, "side-seam"),
  L_({ x: 25, y: 50 }, { x: 0, y: 50 }, "hem"), L_({ x: 0, y: 50 }, { x: 0, y: 0 }, "center")];
sb.designResult = { finalBodiceOf: () => ({ source: "bodice", front: { outline: FRONT, construction: [] } }) };
sb.bodiceCheckpoint = { latest: () => ({ hash: "h" }) };
sb.sleeveCheckpoint = { latest: () => null };
vm.runInContext(read("js/designPocket.js"), sb, { filename: "designPocket.js" });
vm.runInContext(read("js/designLineQuickBar.js"), sb, { filename: "designLineQuickBar.js" });
const M = sb.sideSeamMagnet, DP = sb.designPocket, QB = sb.designLineQuickBar;
const SRC = { bodice: { hash: "h" }, sleeve: null };

// §1 사전
const NEW = Object.keys(D.ko).filter(k => /^note\.side-seam-magnet\.intent-|^note\.design-pocket\.(label|edge|preview)-|^note\.ui\.unfinished-seam-fit$|^note\.design-line-tool\.(snap-|role-|seam-live|seam-row|dof-|seam-fit-dropped|handle-|anchor-move)|^err\.design-line-tool\.(seam-fit-all-blocked|apply-seam-fit-[234])$|^note\.design-line-quick-bar\.(?!guide-1|edit-note-1|fail)/.test(k));
ok(NEW.length >= 70, "1: 이번 키 70개 이상 (" + NEW.length + ")");
ok(NEW.every(k => k in D.en && k in D.ja), "1: 이번 키가 en/ja 에 모두 있음");
ok(NEW.every(k => noKo(D.en[k]) && noKo(D.ja[k])), "1: en/ja 값에 한글 없음");
const KO_ORIG = {
  "note.side-seam-magnet.intent-equal": "같은 길이(뒤 − 앞 = 0)",
  "note.design-pocket.preview-left": "주머니 달림선 · 착용자 왼쪽",
  "note.design-line-tool.seam-row": "옆선 앞 {front} · 뒤 {back} · 뒤−앞 {diff}cm{intent}",
  "note.design-line-quick-bar.gate-blocked-empty": "몸판 완료 막힘 · 검사가 사유를 돌려주지 않음 — 오른쪽 몸판 패널에서 확인"
};
ok(Object.keys(KO_ORIG).every(k => D.ko[k] === KO_ORIG[k]), "1: ko 값 = 원문");

// §2 언어 전환(같은 sandbox · 새로 고침 없음)
const BACK = { mode: "back-ease", easeCm: 0.5 }, FRONTI = { mode: "front-ease", easeCm: 0.3 };
const bad = Object.assign(DP.defaultSpec(), { widthCm: 30 });   // 앞중심 밖으로 나감 → 입구 변 걸림
const right = Object.assign(DP.defaultSpec(), { side: "right" });
const selVm = piece => QB.describe({ design: true, mode: "select", sel: { id: "L1", piece: piece, role: "boundary", seam: { show: true, text: "x" }, boundary: { allowed: false, reason: "r" } } });
const drawVm = () => QB.describe({ design: true, mode: "draw", draft: { piece: "collar", n: 1 }, canFinish: false });
const snap = {};
["ko", "en", "ja", "ko"].forEach((lang, step) => {
  I.setLang(lang, false);
  ok(I.lang() === lang, "2: setLang " + lang);
  const s = {
    eq: M.intentText(null), back: M.intentText(BACK), front: M.intentText(FRONTI),
    label: DP.LABEL.cxFromCfCm, src: DP.BOOK.source,
    reason: DP.evaluate(bad, SRC).reason, range: DP.normalizeSpec(Object.assign(DP.defaultSpec(), { mouthFoldCm: 99 })).reason,
    pvL: DP.evaluate(DP.defaultSpec(), SRC).ok && I.t(DP.evaluate(DP.defaultSpec(), SRC).side === "left" ? "note.design-pocket.preview-left" : "x"),
    sel: selVm("front").title, draw: drawVm().title, bnd: selVm("back").boundary.text
  };
  snap[lang + step] = s;
  ok(s.back.indexOf("+0.50") >= 0 && s.front.indexOf("−0.30") >= 0, "2: " + lang + " 여유 의도 부호(뒤 여유 = + · 앞 여유 = −)");
  if (lang !== "ko") ok(Object.keys(s).every(k => noKo(s[k])), "2: " + lang + " 옆선·주머니·팝업 글자에 한글 없음 " + JSON.stringify(Object.keys(s).filter(k => !noKo(s[k]))));
  else ok(/입구/.test(s.reason) && /뒤판 여유/.test(s.back) && /선택한 선 · 앞판/.test(s.sel) && /칼라/.test(s.draw), "2: ko 원문 표시(" + step + ")");
});
ok(snap.en1.reason !== snap.ja2.reason && snap.en1.src !== snap.ja2.src && snap.en1.sel !== snap.ja2.sel, "2: en ↔ ja 전환 시 사유·출처·팝업 제목이 바뀜(새로 고침 없음)");
ok(JSON.stringify(snap.ko0) === JSON.stringify(snap.ko3), "2: ko → en → ja → ko 왕복 후 ko 글자 동일");
ok(/opening/i.test(snap.en1.reason) && /口/.test(snap.ja2.reason), "2: 걸림 사유의 변 이름(입구) 번역");

// §3 결과·저장 불변
const geo = {};
["ko", "en", "ja"].forEach(l => {
  I.setLang(l, false);
  const proj = { working: {} };
  DP.apply(proj, right);   // contextOf 는 checkpoint 스텁 → 같은 앞판
  const ev = DP.evaluate(right, SRC);
  geo[l] = JSON.stringify({ saved: proj.working.pocket, attach: ev.attach, local: ev.local, side: ev.side, info: ev.info }) + "|" + M.targetDiff(BACK) + "|" + M.targetFor("front", 20, FRONTI);
});
ok(geo.ko === geo.en && geo.ko === geo.ja, "3: 주머니 저장값·평가 기하·옆선 목표 길이 = 언어 무관 바이트 동일");
ok(JSON.parse(geo.en.split("|")[0]).saved.side === "right", "3: 착용자 좌우 값(side) = 코드 그대로(right)");
I.setLang("ko", false);

// §4 옆선 자석 비노출(소스 경로 — 직접 클릭 검증 아님)
const DLT = read("js/designLineTool.js"), HTML = read("index.html"), UI = read("js/ui.js"), QBS = read("js/designLineQuickBar.js");
ok(/let seamMagnetOn = false/.test(DLT), "4: 자석 기본 꺼짐");
ok(!/setSeamMagnet|seamMagnet/i.test(HTML.replace(/<!--[\s\S]*?-->/g, "").replace(/sideSeamMagnet\.js/g, "")) && !/setSeamMagnet\(/.test(UI) && !/setSeamMagnet\(/.test(QBS), "4: 화면(index.html·ui.js·팝업)에 자석 켜는 경로 없음");
ok(/snapped: L\.snapped \? T_\("note\.design-line-tool\.seam-live-snapped"\) : ""/.test(DLT), "4: «자석 붙음» 문구는 snapped 일 때만");
ok(/const key = \(window\.i18n && window\.i18n\.lang \? window\.i18n\.lang\(\) : "ko"\) \+ "\|"/.test(DLT), "4: 옆선 행 캐시 키에 언어 포함(전환 시 다시 씀)");
ok(/i18n\.onChange\(\(\) => \{ const p = designProjectNow\(\); if \(p\) updateDesignResultUI\(p\); \}\)/.test(UI), "4: 언어 전환 시 주머니 상태·완료 안내 다시 씀");
ok(/source: i18n\.lazy\(\(\) => DP\.BOOK\.source\)/.test(UI), "4: 책 출처 안내가 언어 전환을 따름");

console.log("i18nSeamPocketCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
