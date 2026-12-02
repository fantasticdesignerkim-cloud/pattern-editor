// ══════════════════════════════════════════════
// i18nPresetCheck.js — 다국어 3-3b(2026-12-01): 몸판·칼라·소매 프리셋 글자가 파일을 읽을 때 굳지 않는가.
//   읽은 뒤 언어를 바꾸면 목록·레코드·안내 글자가 지금 언어로 나오고, ko 로 돌아오면 처음과 같다.
//   프리셋 값(키·수치·동결)은 언어와 무관하다. ui.js 는 언어를 바꿀 때 옵션을 다시 만들지 않고 글자만 다시 쓴다.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL " + m); } };
const FILES = ["bodicePresets", "collarPresets", "sleevePresets"];
const sb = {
  console, structuredClone, Intl, navigator: { languages: ["ko"] }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { documentElement: { setAttribute() {} }, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild() {} } }
};
sb.window = sb; vm.createContext(sb);
["js/locales/ko.js", "js/i18n.js"].concat(FILES.map(n => "js/" + n + ".js")).forEach(f => vm.runInContext(read(f), sb, { filename: f }));
// en·ja = 모든 키 표지(사전을 다 채우지 않아도 어느 칸이 따라오는지 본다)
["en", "ja"].forEach(l => { const d = sb.DOROBO_LOCALES[l] = {}; Object.keys(sb.DOROBO_LOCALES.ko).forEach(k => { d[k] = "§" + l + ":" + k + "§"; }); });
function snap(n) {
  const P = sb[n], fam = P.families();
  return JSON.stringify({ fam, opt: P.familyOptions(), vo: fam.map(f => P.variantOptions(f.id)), note: P.PENDING_NOTE, short: P.PENDING_SHORT,
    rec: fam.map(f => f.variants.map(v => v.presetId ? P.get(v.presetId) : null)) });
}
const KEY = /\bt\("([^"]+)"\)/g;
FILES.forEach(n => {
  const src = read("js/" + n + ".js"), keys = [...new Set([...src.matchAll(KEY)].map(m => m[1]))];
  const ko = snap(n);
  ok(!/§/.test(ko), n + ": ko 는 원문");
  ["en", "ja"].forEach(l => {
    sb.i18n.setLang(l, false);
    const s = snap(n), seen = keys.filter(k => s.indexOf("§" + l + ":" + k + "§") >= 0), other = l === "en" ? "ja" : "en";
    ok(seen.length >= 30 && s.indexOf("§" + other + ":") < 0, n + " " + l + ": 글자 " + seen.length + "/" + keys.length + " 칸이 지금 언어");
    // 보류 슬롯용 함수(지금 쓰는 슬롯이 없는 것)만 목록에 안 나올 수 있다
    const un = keys.filter(k => seen.indexOf(k) < 0);
    const fnOnly = un.filter(k => src.indexOf('return t("' + k + '")') >= 0);
    ok(un.length === fnOnly.length, n + " " + l + ": 안 나온 키는 전부 함수·getter 안 — " + un.join(" "));
    // 글자를 뺀 값은 같다
    const K = JSON.parse(ko), T = JSON.parse(s), strip = o => JSON.stringify(o, (k, v) => typeof v === "string" && !/^[a-z0-9:.()_\- ]+$/i.test(v) ? "" : v === null || typeof v !== "string" ? v : /§/.test(v) ? "" : v);
    ok(strip(K.rec.map(r => r.map(x => x && Object.assign({}, x, { description: 0, source: 0 })))) === strip(T.rec.map(r => r.map(x => x && Object.assign({}, x, { description: 0, source: 0 })))), n + " " + l + ": 레코드 수치·식별자 같음");
  });
  sb.i18n.setLang("ko", false);
  ok(snap(n) === ko, n + ": ko 로 돌아오면 처음과 같다");
  ok(sb[n].families().every(f => Object.isFrozen(f) && Object.isFrozen(f.variants) && f.variants.every(v => Object.isFrozen(v))), n + ": 목록 동결");
  // 최상위 var 에 t() 결과를 담지 않는다 · 객체 칸에 바로 넣지 않는다
  ok(!/var \w+ = t\("/.test(src) && !/\w+: t\("/.test(src) && !/\.\w+ = t\("/.test(src), n + ": t() 를 읽을 때 굳히는 자리가 없다");
});
// 3-4b: 소매 입력 칸 이름 — 화면은 지금 언어, 저장되는 거부 글자용 koLabel 은 언어와 무관하게 ko(고치기 전과 같은 글자)
{ const SP = sb.sleevePresets, ins = () => SP.families().flatMap(f => f.variants).filter(v => v.presetId).flatMap(v => SP.get(v.presetId).inputs);
  sb.i18n.setLang("ko", false); const k0 = ins().map(f => f.label);
  ["en", "ja"].forEach(l => { sb.i18n.setLang(l, false); const fs2 = ins();
    ok(k0.length > 100 && fs2.every((f, i) => SP.koLabel(f) === k0[i] && f.label !== k0[i]), "sleevePresets " + l + ": 입력 칸 " + k0.length + "개 — 화면 이름은 " + l + " · koLabel 은 ko"); });
  sb.i18n.setLang("ko", false); }
const ui = read("js/ui.js"), body = (/function redrawPresetTexts\(\) \{[\s\S]*?\n  \}\n/.exec(ui) || [""])[0], rel = (/function relabelPresetOptions\([\s\S]*?\n  \}\n/.exec(ui) || [""])[0];
ok(/i18n\.onChange\(redrawPresetTexts\)/.test(ui) && body && ["selBodiceFamily", "selBodicePreset", "selSleeveFamily", "selSleevePreset", "selCollarFamily", "selCollarPreset"].every(id => body.indexOf('"' + id + '"') >= 0), "ui: 언어를 바꾸면 선택 목록 6개를 다시 쓴다");
ok(rel && !/replaceChildren|innerHTML|createElement|appendChild|\.value = |disabled/.test(rel + body), "ui: 옵션을 다시 만들거나 선택값·비활성을 바꾸지 않는다");
console.log("i18nPresetCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
