// ══════════════════════════════════════════════
// i18nErrCheck.js — 다국어 2b 뒷부분 ③(2b-4a · 2026-11-30): 오류·사유 문구.
//   §1 i18n.ko = 지금 언어와 무관하게 ko 값  §2 i18n.ko 키 값이 얼려져 있다(저장·지문·완료본에 들어가는 글자 — 바꾸면 저장 바이트가 바뀐다)
//   §3 소매 ?Apply 는 사유에 t()/msg 를 쓰지 않는다(blocked.text 로 저장)  §4 i18n.ko 키는 화면용 t()/msg 로 쓰지 않는다
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const { boot } = require("./i18nT");
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log("  FAIL " + m); } }

const sb = { window: {} }; vm.createContext(sb); vm.runInContext(read("js/locales/ko.js"), sb);
const KO = sb.window.DOROBO_LOCALES.ko, code = f => read(f).replace(/^\s*\/\/.*$/gm, "");

// §1
const en = boot("en"), K = "err.sleeve.no-project";
ok(en.lang() === "en" && en.ko(K) === KO[K] && KO[K] === "디자인 프로젝트 없음", "1: en 에서도 ko 값");
ok(en.ko("err.sleeve.cannot-make", { sym: "Ⓐ", code: "x-y" }) === "소매 Ⓐ 를 만들 수 없음(x-y)" && en.ko("no.such") === "no.such", "1: {자리} · 없는 키 = 키 이름");
// en 사전에 표지 값이 있어도 ko 는 그대로, t 는 표지(차단 사유 저장이 언어를 따라가지 않는다)
{
  const el = { setAttribute() {} }, s2 = { window: {}, navigator: { languages: ["en"] }, Intl, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } } };
  s2.globalThis = s2; vm.createContext(s2); vm.runInContext(read("js/locales/ko.js"), s2);
  s2.window.DOROBO_LOCALES.en = {}; Object.keys(KO).forEach(k => { s2.window.DOROBO_LOCALES.en[k] = "§" + k + "§"; });
  vm.runInContext(read("js/i18n.js"), s2); s2.t = s2.window.t; s2.i18n = s2.window.i18n;
  ok(s2.t(K) === "§" + K + "§" && s2.i18n.ko(K) === KO[K], "1: en 표지 → t = 표지 · ko = 원문");
  let same = 0, n = 0, diff = [];
  const raw = {};
  fs.readdirSync(path.join(ROOT, "js")).filter(f => /^sleeve[A-Z]Apply\.js$/.test(f)).forEach(f => {
    vm.runInContext(read("js/" + f), s2, { filename: f });
    const api = s2.window[f.slice(0, -3)], codes = [...read("js/" + f).matchAll(/^\s*"([a-z0-9-]+)": i18n\.ko\("([a-z0-9.-]+)"\)/gm)];
    codes.forEach(c => { n++; const g = api.failText({ reason: c[1] }); if (g === KO[c[2]]) same++; else diff.push(f + ":" + c[1]); });
    const fb = api.failText({ reason: "zz-unknown" }); n++; if (/^(Ⓡ 단계: )?소매 [Ⓐ-Ⓩ] 를 만들 수 없음\(zz-unknown\)$/.test(fb)) same++; else diff.push(f + ":fallback " + fb);
    raw[f] = codes.length;
  });
  ok(Object.keys(raw).length === 26 && n === same && n > 500, "1: en 표지에서 Apply 26개 failText " + n + "개 = 한국어 원문" + (diff.length ? " — " + diff.slice(0, 5).join(" · ") : ""));
}
// §2
const stored = new Set(), screen = new Set();
fs.readdirSync(path.join(ROOT, "js")).filter(f => /\.js$/.test(f)).forEach(f => {
  const s = code("js/" + f);
  for (const m of s.matchAll(/i18n\.ko\(\s*"([a-z0-9.\-]+)"/g)) stored.add(m[1]);
  for (const m of s.matchAll(/(?:(?<![\w.$])t|globalThis\.t|i18n\.t|i18n\.msg)\(\s*"([a-z0-9.\-]+)"/g)) screen.add(m[1]);
});
const list = [...stored].sort(), hash = crypto.createHash("sha256").update(JSON.stringify(list.map(k => [k, KO[k]]))).digest("hex").slice(0, 16);
ok(list.length === 490 && list.every(k => typeof KO[k] === "string"), "2: i18n.ko 키 " + list.length + "개가 모두 ko 에 있다");
ok(hash === "7aeba0854cb62683", "2: 저장되는 사유·안내 값이 얼려져 있다(" + hash + ") — 값을 바꾸면 저장 파일·지문이 바뀐다. 2b-4b 처럼 키를 더할 때만 이 수와 hash 를 갱신한다");
// §3
fs.readdirSync(path.join(ROOT, "js")).filter(f => /^sleeve[A-Z]Apply\.js$/.test(f)).forEach(f => {
  const s = read("js/" + f), m = /var REASONS = \{([\s\S]*?)\n  \};/.exec(s);
  ok(m && !/[가-힣]/.test(m[1]) && !/(?<![\w.$])t\(|i18n\.msg\(/.test(m[1]), "3: " + f + " REASONS = i18n.ko 만");
});
// §4
const both = list.filter(k => screen.has(k));
ok(both.length === 0, "4: 저장 키를 화면용 t()/msg 로 쓰지 않는다" + (both.length ? " — " + both.join(", ") : ""));

console.log("i18nErrCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
