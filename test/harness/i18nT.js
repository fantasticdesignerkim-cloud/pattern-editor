// ══════════════════════════════════════════════
// i18nT.js — 테스트 전용(2026-11-30 다국어 2b): 실제 js/i18n.js 의 t() 를 ko 사전으로 돌려준다.
//   앱 파일(storage.js · projectFile.js)을 vm 에 올리는 하네스는 브라우저처럼 전역 t 가 있어야 한다 —
//   sandbox 에 { t: require("./i18nT").t } 로 넣는다. 언어 = ko 고정(저장값·브라우저 언어 무관) · 실제 localStorage 무접촉.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

let locales = null;   // 마지막 boot 의 사전(표지를 넣어 볼 때)
function boot(lang) {
  const el = { setAttribute() {} };
  const sb = {
    window: {}, navigator: { languages: [lang || "ko"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild(s) { const m = /locales\/(\w+)\.js/.exec(s.src || ""); if (m) vm.runInContext(read("js/locales/" + m[1] + ".js"), sb, { filename: m[1] + ".js" }); if (m && s.onload) s.onload(); else if (s.onerror) s.onerror(); } } }
  };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(read("js/locales/ko.js"), sb, { filename: "ko.js" });
  // I18N_MARK=1 (i18nSavedBytesCheck): en 사전 = 모든 키를 «§키§» 표지로 채우고 언어 = en — 저장값이 언어를 따라가면 표지가 남는다.
  if (process.env.I18N_MARK && lang === "en") { const L = sb.window.DOROBO_LOCALES; L.en = {}; Object.keys(L.ko).forEach(k => { L.en[k] = "§" + k + "§"; }); }
  // I18N_LANG=en|ja (i18nSavedBytesCheck · 3단계): 실제 en/ja 사전을 올리고 그 언어로 — 저장값이 번역을 따라가는지 본다.
  if (process.env.I18N_LANG && lang === process.env.I18N_LANG) vm.runInContext(read("js/locales/" + lang + ".js"), sb, { filename: lang + ".js" });
  vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  locales = sb.window.DOROBO_LOCALES;
  return sb.window.i18n;
}
const I = boot(process.env.I18N_MARK ? "en" : process.env.I18N_LANG || "ko"), L0 = locales;
// patchVm() — 2b 뒷부분 ①(2026-11-30): js 안내 문구가 t() 를 쓰게 되어 앱 파일 대부분이 전역 t 를 부른다.
//   하네스 파일 맨 위에서 한 번 부르면, 이 프로세스의 vm.createContext / runInNewContext 가 받은 sandbox 에
//   t 가 없을 때만 위 ko t 를 넣는다(sandbox 가 t 를 직접 정한 경우는 그대로 · 실제 localStorage 무접촉).
function patchVm() {
  if (vm.__i18nPatched) return; vm.__i18nPatched = true;
  const cc = vm.createContext, rn = vm.runInNewContext;
  // 2b 뒷부분 ②: i18n(msg · cat · show)도 — 앱 파일이 안내를 i18n.show(el, i18n.msg(…)) 로 쓴다. sandbox 가 i18n 을 직접 정했으면 그대로.
  const add = o => { o = o || {}; if (!("t" in o)) o.t = I.t; if (!("i18n" in o)) o.i18n = I; return o; };
  vm.createContext = function (o, ...a) { return cc.call(vm, add(o), ...a); };
  vm.runInNewContext = function (code, o, ...a) { return rn.call(vm, code, add(o), ...a); };
}
module.exports = { t: I.t, i18n: I, locales: L0, boot, patchVm };
