// ══════════════════════════════════════════════
// i18nT.js — 테스트 전용(2026-11-30 다국어 2b): 실제 js/i18n.js 의 t() 를 ko 사전으로 돌려준다.
//   앱 파일(storage.js · projectFile.js)을 vm 에 올리는 하네스는 브라우저처럼 전역 t 가 있어야 한다 —
//   sandbox 에 { t: require("./i18nT").t } 로 넣는다. 언어 = ko 고정(저장값·브라우저 언어 무관) · 실제 localStorage 무접촉.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

function boot(lang) {
  const el = { setAttribute() {} };
  const sb = {
    window: {}, navigator: { languages: [lang || "ko"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: el, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, createElement: () => ({}), head: { appendChild(s) { if (s.onerror) s.onerror(); } } }
  };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(read("js/locales/ko.js"), sb, { filename: "ko.js" });
  vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  return sb.window.i18n;
}
const I = boot("ko");
module.exports = { t: I.t, i18n: I, boot };
