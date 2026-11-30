// ══════════════════════════════════════════════
// i18nMsgCheck.js — 다국어 2b 뒷부분 ②(2026-11-30): 안내 키 기억(i18n.msg · cat · show)
//   §1 msg/cat 글자 = 그때 언어의 t() · 인자 msg 는 그릴 때 같이 · 얼린 객체
//   §2 show = msg 는 기억 · 문자열은 기억을 지움(textContent = 문자열과 같음)
//   §3 언어 전환 → 기억한 요소만 다시 그림 · 앱이 바꾼 글자는 덮지 않음 · DOM 에서 빠진 요소는 잊음
//   §4 소스: 안내 작성 함수가 i18n.show 를 쓴다 · i18n.msg 키는 ko 에 있다(고정 키)
//   실제 js/i18n.js 를 vm 에 올린다 · 실제 localStorage 무접촉.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ok " + m); } else { fail++; console.log("  FAIL " + m); } }

function boot() {
  const el = { setAttribute() {} };
  const sb = {
    window: {}, navigator: { languages: ["ko"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild(s) { if (s.onload) s.onload(); } } }
  };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(read("js/locales/ko.js"), sb, { filename: "ko.js" });
  sb.window.DOROBO_LOCALES.en = { "test.a": "EN-A {n}", "test.b": "EN-B ({inner})", "test.c": "EN-C" };   // 표지 값(테스트 전용)
  sb.window.DOROBO_LOCALES.ko["test.a"] = "가 {n}개"; sb.window.DOROBO_LOCALES.ko["test.b"] = "나({inner})"; sb.window.DOROBO_LOCALES.ko["test.c"] = "다";
  vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  return sb.window.i18n;
}
const I = boot();
const mkEl = () => ({ textContent: "", isConnected: true });

// §1
const a = I.msg("test.a", { n: 3 }), b = I.msg("test.b", { inner: a });
ok(String(a) === "가 3개" && String(b) === "나(가 3개)", "1: msg 글자 = ko t() · 인자 msg 는 같이 그림");
ok(Object.isFrozen(a) && Object.isFrozen(a.params) && a.key === "test.a", "1: msg 는 얼린 {key, params}");
ok(String(I.cat(" · ", [a, "글자", I.msg("test.c")])) === "가 3개 · 글자 · 다", "1: cat = 문자열·msg 를 sep 로 이음");
ok(I.isMsg(a) && I.isMsg(I.cat(" · ", [])) && !I.isMsg("x"), "1: isMsg");

// §2 · §3
const e1 = mkEl(), e2 = mkEl(), e3 = mkEl(), e4 = mkEl(), e5 = mkEl();
I.show(e1, b); I.show(e2, I.cat(" · ", [I.msg("test.c"), "끝"])); I.show(e3, I.msg("test.c")); I.show(e4, I.msg("test.c")); I.show(e5, I.msg("test.c"));
ok(e1.textContent === "나(가 3개)" && e2.textContent === "다 · 끝", "2: show(msg/cat) = String(m)");
I.show(e4, "그냥 글자");
ok(e4.textContent === "그냥 글자" && e4.__i18nMsg === undefined, "2: show(문자열) = 그대로 쓰고 기억 지움");
I.show(null, a); ok(true, "2: show(null) = 아무것도 안 함");
e3.textContent = "앱이 직접 바꾼 글자";   // 앱이 바꾼 글자
e5.isConnected = false;                   // DOM 에서 빠짐
I.setLang("en", false);
ok(I.lang() === "en", "3: 언어 = en");
ok(e1.textContent === "EN-B (EN-A 3)" && e2.textContent === "EN-C · 끝", "3: 기억한 안내는 en 으로 다시 그림(인자 msg 포함)");
ok(e3.textContent === "앱이 직접 바꾼 글자", "3: 앱이 바꾼 글자는 덮지 않음");
ok(e4.textContent === "그냥 글자", "3: 문자열로 쓴 요소는 그대로");
ok(e5.textContent === "다", "3: DOM 에서 빠진 요소는 다시 그리지 않음(잊음)");
I.setLang("ko", false);
ok(e1.textContent === "나(가 3개)" && e2.textContent === "다 · 끝", "3: ko 로 돌리면 원래대로");
ok(e3.textContent === "앱이 직접 바꾼 글자" && e5.textContent === "다", "3: 잊은 요소는 ko 로 돌려도 그대로");

// §4 소스
const SETTERS = [["js/ui.js", ["setBodyNote", "setPlacketNote", "setButtonsNote", "setSleeveNote", "setCollarNote", "setCollarBodyNote", "setPocketNote"]],
  ["js/designLineTool.js", ["setNote", "setSplitNote", "setBoundaryNote", "setComposeNote"]], ["js/cutPrep.js", ["setNote"]], ["js/dartMove.js", ["setHint"]], ["js/projectFile.js", ["note"]]];
SETTERS.forEach(([f, names]) => {
  const s = read(f);
  names.forEach(n => {
    const m = new RegExp("function " + n + "\\([^)]*\\)\\s*\\{([\\s\\S]*?)\\n?\\s*\\}").exec(s);
    ok(m && /i18n\.show\(/.test(m[1]) && !/textContent/.test(m[1]), "4: " + f + " " + n + " = i18n.show");
  });
});
const KO = I.t, koKeys = (() => { const sb = { window: {} }; vm.createContext(sb); vm.runInContext(read("js/locales/ko.js"), sb); return sb.window.DOROBO_LOCALES.ko; })();
let used = 0, missing = [];
fs.readdirSync(path.join(ROOT, "js")).filter(f => f.endsWith(".js")).forEach(f => {
  const s = read("js/" + f);
  for (const m of s.matchAll(/(?:i18n\.msg|globalThis\.t|(?<![\w.$])t)\("(note\.[a-z0-9.-]*[a-z0-9])"/g)) { used++; if (!(m[1] in koKeys)) missing.push(f + ":" + m[1]); }
  // 갈래 번호를 붙이는 키("note.…-" + (… ? "13" : "12")) — 같은 식 안의 번호마다 키가 있어야 한다
  for (const m of s.matchAll(/"(note\.[a-z0-9.-]+-)" \+ (\([^;]{0,200})/g)) for (const d of m[2].matchAll(/"(\d+)"/g)) { used++; if (!((m[1] + d[1]) in koKeys)) missing.push(f + ":" + m[1] + d[1]); }
});
ok(used > 0 && missing.length === 0, "4: 고정 note 키 " + used + "곳이 ko 에 있다" + (missing.length ? " · 없음 " + missing.slice(0, 5).join(" ") : ""));
ok(KO("note.ui.session-only") === "세션 전용", "4: ko t() 동작");

console.log("i18nMsgCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
