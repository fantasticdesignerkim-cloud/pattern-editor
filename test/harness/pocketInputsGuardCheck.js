// ══════════════════════════════════════════════
// pocketInputsGuardCheck.js — 디테일 앞 주머니 «적용하지 않은 입력» 판정·경고·«입력 되돌리기»(2026-12-05 후속 보완).
//   ui.js 의 실제 함수 본문(POCKET_INPUTS ~ onPocketRevertInputs)을 소스에서 잘라 실제 i18n.js + ko/en/ja 사전 + 실제 designPocket.js 로 실행한다.
//   §1 미적용 판정: 같음 = 없음 · 좌우 · 치수 · 빈칸 · 잘못된 값(글자) · 주머니 없음 = 판정 안 함
//   §2 저장·재단 진입 경고 한 줄(projectUnfinished 가 쓰는 pocketUnappliedLine) + 좌우 필드명 = ko/en/ja(en/ja 에 한글 없음)
//   §3 «입력 되돌리기»: 미적용 값이 있을 때만 보임 · 누르면 입력칸만 마지막 적용값으로(적용본 바이트 불변) · 그 뒤 숨김
//   §4 projectUnfinished 가 이 함수를 쓴다(옛 한국어 고정 문구 없음) · index.html 버튼(기본 hidden) · 캐시
//   node test/harness/pocketInputsGuardCheck.js
// ══════════════════════════════════════════════
"use strict";
const vm = require("vm"), fs = require("fs"), path = require("path");
const V = require("./versionHelper");
const ROOT = path.join(__dirname, "..", ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const HANGUL = /[가-힣]/;

const UI_SRC = read("js/ui.js");
const cut = (from, to) => { const a = UI_SRC.indexOf(from), b = UI_SRC.indexOf(to, a); return (a >= 0 && b > a) ? UI_SRC.slice(a, b) : ""; };
const BODY = cut("  const POCKET_INPUTS", "  function updatePocketPanel(");
ok(/function pocketUnappliedLine/.test(BODY) && /function syncPocketRevert/.test(BODY) && /function onPocketRevertInputs/.test(BODY), "0: ui.js 에서 주머니 입력 함수 본문 추출");

const ELS = {};
const mk = (id, v) => (ELS[id] = { id, value: v, hidden: false, textContent: "", setAttribute() {}, removeAttribute() {}, getAttribute() { return null; } });
const el = { setAttribute() {}, getAttribute() { return null; } };
const sb = { Intl, Object, Array, String, Number, Math, JSON, isFinite, console,
  navigator: { languages: ["ko"] }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: id => ELS[id] || null, createElement: () => ({}), head: { appendChild() {} } } };
sb.window = sb; sb.globalThis = sb; vm.createContext(sb);
["ko", "en", "ja"].forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb, { filename: l + ".js" }));
vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
vm.runInContext(read("js/designPocket.js"), sb, { filename: "designPocket.js" });
const I = sb.i18n, DP = sb.designPocket;
let PROJ = null;
vm.runInContext("function designProjectNow() { return this.__proj(); }\n" + BODY +
  "\nthis.__un = pocketInputsUnapplied; this.__line = pocketUnappliedLine; this.__sync = syncPocketRevert; this.__revert = onPocketRevertInputs; this.__fill = fillPocketInputs;", sb, { filename: "ui.js#pocket" });
sb.__proj = () => PROJ;

[["inpPocketW", "15"], ["inpPocketH", "16"], ["inpPocketTip", "3"], ["inpPocketCx", "11"], ["inpPocketTop", "2"], ["inpPocketFold", "3"], ["selPocketSide", "left"], ["btnPocketRevertInputs", ""], ["pocketNote", ""]].forEach(([i, v]) => mk(i, v));
ELS.btnPocketRevertInputs.hidden = true;
const applied = DP.defaultSpec();
PROJ = { working: { pocket: JSON.parse(JSON.stringify(applied)) } };
const keep = JSON.stringify(PROJ.working.pocket);

// §1
I.setLang("ko", false);
sb.__fill(applied);
ok(sb.__un(PROJ).length === 0 && sb.__line(PROJ) === null, "1: 입력 = 적용값 → 미적용 없음 · 경고 없음");
ELS.selPocketSide.value = "right"; ok(sb.__un(PROJ).join() === "좌우", "1: 좌우만 다름 → «좌우»");
ELS.inpPocketW.value = "17"; ok(sb.__un(PROJ).length === 2 && sb.__un(PROJ)[1] === DP.LABEL.widthCm, "1: 폭도 다름 → 칸 이름 2개");
ELS.inpPocketW.value = ""; ok(sb.__un(PROJ).indexOf(DP.LABEL.widthCm) >= 0, "1: 빈칸 = 미적용");
ELS.inpPocketW.value = "abc"; ok(sb.__un(PROJ).indexOf(DP.LABEL.widthCm) >= 0, "1: 잘못된 값 = 미적용");
ok(sb.__un({ working: {} }).length === 0, "1: 주머니 없음 = 판정 안 함");

// §2 경고 한 줄 · 필드명 = 지금 언어
const LINES = {};
["ko", "en", "ja"].forEach(l => { I.setLang(l, false); LINES[l] = sb.__line(PROJ); });
ok(/주머니 적용/.test(LINES.ko) && /좌우/.test(LINES.ko) && /폭/.test(LINES.ko), "2: ko 경고 = «주머니 적용» · 좌우 · 폭");
ok(/Apply pocket/.test(LINES.en) && /\bSide\b/.test(LINES.en) && !HANGUL.test(LINES.en), "2: en 경고 · Side · 한글 없음 — " + LINES.en);
ok(/ポケットを適用/.test(LINES.ja) && /左右/.test(LINES.ja) && !HANGUL.test(LINES.ja), "2: ja 경고 · 左右 · 한글 없음 — " + LINES.ja);
ok(["ko", "en", "ja"].every(l => !/\{fields\}/.test(LINES[l])), "2: 자리표시 {fields} 가 채워짐");
I.setLang("ko", false);

// §3 되돌리기
sb.__sync(PROJ); ok(ELS.btnPocketRevertInputs.hidden === false, "3: 미적용 값 있음 → «입력 되돌리기» 보임");
sb.__revert();
ok(ELS.inpPocketW.value === "15" && ELS.selPocketSide.value === "left" && sb.__un(PROJ).length === 0, "3: 되돌리기 = 입력칸만 마지막 적용값");
ok(JSON.stringify(PROJ.working.pocket) === keep, "3: 적용본 바이트 불변");
ok(ELS.btnPocketRevertInputs.hidden === true, "3: 되돌린 뒤 숨김");
sb.__sync({ working: {} }); ok(ELS.btnPocketRevertInputs.hidden === true, "3: 주머니 없음 → 숨김");

// §4 배선 · 마크업 · 캐시
const uf = cut("  function projectUnfinished(", "\n  }\n");
ok(/pocketUnappliedLine\(p\)/.test(uf) && !/주머니 적용»하지 않은 값이 있습니다/.test(uf), "4: projectUnfinished 가 지금 언어 경고를 쓴다(한국어 고정 문구 없음)");
ok(/unapplied\(\) \{ return pocketInputsUnapplied\(designProjectNow\(\)\)/.test(UI_SRC) && /pocketInputsUnapplied\(project\)\.length\) return \{ ok: false, blocked: true \}/.test(UI_SRC), "4: 도면 끌기 통로가 같은 판정을 씀(시작·놓기·applyFromDrag)");
const html = read("index.html");
ok(/<button class="btn" id="btnPocketRevertInputs" hidden data-i18n="inspector.insp.btn-pocket-revert-inputs">/.test(html), "4: «입력 되돌리기» 버튼 기본 숨김 · inline handler 없음");
["js/ui.js", "js/designPocketEdit.js", "js/locales/ko.js", "js/i18n.js"].forEach(f => ok(V.isToken(V.assetToken(html, f)), "4: 캐시 토큰 " + f));
const D = sb.DOROBO_LOCALES;
["inspector.insp.btn-pocket-revert-inputs", "note.ui.pocket-inputs-reverted", "note.ui.pocket-field-side", "note.ui.unfinished-pocket", "note.design-pocket-edit.inputs-unapplied"]
  .forEach(k => ok(["ko", "en", "ja"].every(l => typeof D[l][k] === "string" && D[l][k]) && !HANGUL.test(D.en[k]) && !HANGUL.test(D.ja[k]), "4: 사전 " + k));

console.log("pocketInputsGuardCheck: " + PASS + " pass, " + FAIL + " fail");
fails.slice(0, 30).forEach(f => console.log("  ✗ " + f));
process.exit(FAIL ? 1 : 0);
