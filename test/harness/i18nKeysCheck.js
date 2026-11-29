// ══════════════════════════════════════════════
// i18nKeysCheck.js — 다국어 1단계(2026-11-29): 번역 틀(사전·t()·언어 메뉴·저장) 점검
//   §1 ko 의 모든 키가 en/ja 에 있다          §2 언어마다 {자리표시자} 이름 집합이 같다
//   §3 en/ja 에만 있는 키(오타)가 없다          §4 소스의 t("…")·data-i18n="…" 키가 모두 ko 에 있다
//   §5 ko 값 = 원문(이번 단계는 언어 메뉴 문구)  §6 같은 입력의 일반·AAMA DXF 가 ko/en/ja·i18n 없음에서 바이트 동일
//   §7 새 js 의 ?v= 토큰 · i18n.js·locales/ko.js 가 state.js 앞
//   §8 t() 동작(대체 순서·자리표시자·복수형) · 언어 결정(저장값 → 브라우저 언어) · 메뉴 자리
//   node test/harness/i18nKeysCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), os = require("os"), cp = require("child_process");
const V = require("./versionHelper");
const ROOT = path.join(__dirname, "..", "..");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const LANGS = ["ko", "en", "ja"];
// 이후 단계에서 아직 번역하지 않은 키를 허용할 목록(언어:키). 1단계는 비어 있어야 한다.
const allowMissing = [];

function loadLocales() {
  const sb = { window: {} }; sb.globalThis = sb; vm.createContext(sb);
  LANGS.forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb, { filename: l + ".js" }));
  return sb.window.DOROBO_LOCALES;
}
const D = loadLocales();
const keys = l => Object.keys(D[l] || {});
const holders = s => [...new Set((String(s).match(/\{([A-Za-z0-9_]+)\}/g) || []))].sort().join(",");
const base = k => k.replace(/_(zero|one|two|few|many|other)$/, "");

// §1 · §3
LANGS.slice(1).forEach(l => {
  const miss = keys("ko").filter(k => !(k in D[l]) && allowMissing.indexOf(l + ":" + k) < 0);
  ok(miss.length === 0, "1: ko 의 모든 키가 " + l + " 에 있다" + (miss.length ? " — 없음: " + miss.join(", ") : ""));
  const extra = keys(l).filter(k => !(k in D.ko) && !(base(k) in D.ko));
  ok(extra.length === 0, "3: " + l + " 에만 있는 키 없음" + (extra.length ? " — " + extra.join(", ") : ""));
});
ok(allowMissing.length === 0, "1: 1단계 allowMissing 은 비어 있다");
// §2
LANGS.slice(1).forEach(l => {
  const bad = keys("ko").filter(k => k in D[l] && holders(D.ko[k]) !== holders(D[l][k]));
  ok(bad.length === 0, "2: " + l + " 자리표시자 이름 = ko" + (bad.length ? " — " + bad.join(", ") : ""));
});
ok(LANGS.every(l => keys(l).every(k => typeof D[l][k] === "string" && D[l][k].length > 0)), "2: 모든 값은 빈 문자열이 아닌 글자");
ok(keys("ko").every(k => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(base(k))), "2: 키 이름 = 영역.화면/모듈.항목 (소문자·점·하이픈)");

// §4 소스에서 쓰는 키
{
  const html = read("index.html"), used = new Set();
  (html.match(/data-i18n="([^"]+)"/g) || []).forEach(m => used.add(m.slice(11, -1)));
  (html.match(/data-i18n-attr="([^"]+)"/g) || []).forEach(m => m.slice(16, -1).split(";").forEach(p => { const i = p.indexOf(":"); if (i > 0) used.add(p.slice(i + 1).trim()); }));
  fs.readdirSync(path.join(ROOT, "js")).filter(f => /\.js$/.test(f)).forEach(f => {
    const s = read("js/" + f); let m; const re = /(?:^|[^A-Za-z0-9_$.])(?:i18n\.)?t\(\s*["']([a-z0-9.\-_]+)["']/g;
    while ((m = re.exec(s))) used.add(m[1]);
  });
  const miss = [...used].filter(k => !(k in D.ko) && !(k + "_other" in D.ko));
  ok(used.size > 0 && miss.length === 0, "4: 소스의 t()·data-i18n 키가 모두 ko 에 있다 (" + used.size + "개)" + (miss.length ? " — 없음: " + miss.join(", ") : ""));
}
// §5 ko = 원문
ok(D.ko["header.menu.language"] === "언어" && D.en["header.menu.language"] === "Language" && D.ja["header.menu.language"] === "言語", "5: 언어 메뉴 문구 ko 언어 / en Language / ja 言語");
ok(/<span class="ax-theme-label" data-i18n="header\.menu\.language">언어<\/span>/.test(read("index.html")), "5: 마크업 원문 = ko 값(영어를 골라도 원문은 한국어 그대로 남는다)");

// §6 DXF 바이트: 같은 입력(cutDxfCheck)을 i18n 없이 · ko · en · ja 로 뽑아 비교
{
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "i18nkeys-")), runs = {};
  ["none"].concat(LANGS).forEach(l => {
    const dir = path.join(tmp, l); fs.mkdirSync(dir);
    const env = Object.assign({}, process.env, { CUTDXF_OUT: dir }); delete env.CUTDXF_LANG; if (l !== "none") env.CUTDXF_LANG = l;
    const r = cp.spawnSync(process.execPath, [path.join(__dirname, "cutDxfCheck.js")], { env, encoding: "utf8" });
    runs[l] = { status: r.status, files: fs.readdirSync(dir).filter(f => /\.dxf$/.test(f)).sort(), dir };
  });
  const n = runs.none;
  ok(LANGS.concat("none").every(l => runs[l].status === 0), "6: cutDxfCheck 가 i18n 없음·ko·en·ja 에서 모두 통과");
  ok(n.files.length >= 3 && n.files.some(f => /_AAMA\.dxf$/.test(f)), "6: 일반·AAMA DXF 를 뽑았다 (" + n.files.length + "개)");
  LANGS.forEach(l => {
    const same = runs[l].files.join() === n.files.join() && n.files.every(f => fs.readFileSync(path.join(runs[l].dir, f)).equals(fs.readFileSync(path.join(n.dir, f))));
    ok(same, "6: " + l + " DXF(일반·AAMA) = i18n 없이 뽑은 출력과 바이트 동일");
  });
  fs.rmSync(tmp, { recursive: true, force: true });
  ok(!/i18n|DOROBO_LOCALES|\bt\(/.test(read("js/cutDxf.js").replace(/^\s*\/\/.*$/gm, "")), "6: cutDxf.js 는 사전·t() 를 쓰지 않는다");
}

// §7 토큰 · 순서
{
  const html = read("index.html");
  ok(V.tokenOk(html, "i18n.js") && V.tokenOk(html, "js/locales/ko.js"), "7: i18n.js · locales/ko.js ?v= 토큰");
  ok(V.isToken(V.token(html, "css/apple.css")) && V.isToken(V.token(html, "cutPrint.js")), "7: apple.css · cutPrint.js ?v= 토큰");
  const st = V.pos(html, "state.js"), ko = V.pos(html, "js/locales/ko.js"), i1 = V.pos(html, "i18n.js");
  ok(st > 0 && ko > 0 && i1 > 0 && ko < i1 && i1 < st, "7: locales/ko.js → i18n.js → state.js 순서");
  const lv = /LOCALE_VER = "(\d+)"/.exec(read("js/i18n.js"));
  ok(lv && V.isToken(lv[1]) && /js\/locales\/" \+ lang \+ "\.js\?v=" \+ LOCALE_VER/.test(read("js/i18n.js")), "7: en/ja 를 끼워 넣는 주소에도 ?v= 토큰");
  ok(!/<script src="js\/locales\/(en|ja)\.js/.test(html), "7: en/ja 는 index.html 에서 늘 불러오지 않는다(고른 언어만)");
}

// §8 동작 — 실제 i18n.js 를 가짜 브라우저에 올린다
function boot(opts) {
  const els = {}, added = [];
  const btn = l => ({ attrs: { "data-lang-pref": l }, tabIndex: 0, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = String(v); } });
  const btns = LANGS.map(btn), label = { textContent: "언어", attrs: { "data-i18n": "header.menu.language" }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = String(v); } };
  const grp = { attrs: { "data-i18n-attr": "aria-label:header.menu.language", "aria-label": "언어" }, getAttribute(k) { return this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = String(v); }, H: {}, addEventListener(t, f) { this.H[t] = f; }, querySelectorAll: () => btns };
  const store = Object.assign({}, opts.store || {}), sets = [];
  const DOC_H = {};
  const document = {
    documentElement: { attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); } }, readyState: "loading",
    addEventListener(t, f) { (DOC_H[t] = DOC_H[t] || []).push(f); },
    querySelectorAll(sel) { return sel === "[data-i18n]" ? [label] : sel === "[data-i18n-attr]" ? [grp] : sel === "#axLang [data-lang-pref]" ? btns : []; },
    getElementById: id => (id === "axLang" ? grp : null),
    createElement: () => ({}), head: { appendChild(s) { added.push(s.src); if (opts.noLoad) { if (s.onerror) s.onerror(); return; } const m = /locales\/(\w+)\.js/.exec(s.src); vm.runInContext(read("js/locales/" + m[1] + ".js"), sb); if (s.onload) s.onload(); } }
  };
  let renders = 0;
  const sb = { window: { render() { renders++; } }, document, navigator: opts.nav || { languages: ["ko-KR"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem(k, v) { store[k] = String(v); sets.push(k); }, removeItem(k) { delete store[k]; } } };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(read("js/locales/ko.js"), sb); vm.runInContext(read("js/i18n.js"), sb);
  document.readyState = "complete"; (DOC_H.DOMContentLoaded || []).forEach(f => f());
  const click = l => grp.H.click({ target: { closest: () => btns[LANGS.indexOf(l)] } });
  return { sb, I: sb.window.i18n, root: document.documentElement.attrs, label, grp, btns, store, sets, added, click, renders: () => renders, D: sb.window.DOROBO_LOCALES };
}
{
  const a = boot({ nav: { languages: ["ko-KR", "en-US"] } });
  ok(a.I.lang() === "ko" && a.root.lang === "ko" && a.root["data-lang"] === "ko" && a.added.length === 0 && a.sets.length === 0, "8: 저장값 없음 + 브라우저 ko-KR → ko · 사전 추가 로드 없음 · 저장 안 함");
  const b = boot({ nav: { languages: ["ja-JP"] } });
  ok(b.I.lang() === "ja" && b.root.lang === "ja" && b.label.textContent === "言語" && b.grp.attrs["aria-label"] === "言語" && b.added.length === 1 && /locales\/ja\.js\?v=\d{10}$/.test(b.added[0]) && b.sets.length === 0, "8: 브라우저 ja-JP → ja · ja.js 만 끼워 넣음 · 메뉴 라벨 言語 · 저장 안 함");
  const c = boot({ nav: { languages: ["fr-FR"] } });
  ok(c.I.lang() === "en" && c.label.textContent === "Language" && c.root.hasOwnProperty("data-i18n-ready"), "8: 브라우저 fr-FR → en · 적용 끝에 data-i18n-ready");
  const c2 = boot({ nav: { language: "ko" } });
  ok(c2.I.lang() === "ko", "8: navigator.languages 가 없으면 navigator.language");
  const d = boot({ nav: { languages: ["ja-JP"] }, store: { "dorobo.ui.lang": "en" } });
  ok(d.I.lang() === "en", "8: 저장값(en)이 브라우저 언어(ja)보다 우선");
  const e = boot({ nav: { languages: ["en-US"] }, store: { "dorobo.ui.lang": "xx" } });
  ok(e.I.lang() === "en", "8: 잘못된 저장값은 무시하고 브라우저 언어");
  // 메뉴에서 고르기 → 즉시 반영 · 저장 · render 다시
  const f = boot({ nav: { languages: ["ko-KR"] } });
  f.click("ja");
  ok(f.I.lang() === "ja" && f.root.lang === "ja" && f.label.textContent === "言語" && f.store["dorobo.ui.lang"] === "ja" && f.btns[2].attrs["aria-checked"] === "true" && f.btns[0].attrs["aria-checked"] === "false" && f.renders() === 1, "8: 메뉴 ja → html lang·라벨·선택 상태 즉시 · 저장 · render 1회");
  f.click("ko");
  ok(f.I.lang() === "ko" && f.label.textContent === "언어" && f.store["dorobo.ui.lang"] === "ko", "8: 메뉴 ko → 원문으로 돌아옴 · 저장값 ko");
  // 대체: 선택 언어 → ko → 키 이름
  f.D.ko["test.only-ko"] = "한국어만 {name}"; f.D.ko["test.count_one"] = "{n} 개(하나)"; f.D.ko["test.count_other"] = "{n} 개";
  f.click("en");
  ok(f.I.t("test.only-ko", { name: "앞판" }) === "한국어만 앞판" && f.I.missing().indexOf("en:test.only-ko") >= 0, "8: en 에 없는 키 → 한국어로 보임(missing 에만 기록)");
  ok(f.I.t("no.such.key") === "no.such.key", "8: ko 에도 없는 키 → 키 이름");
  ok(f.I.t("test.only-ko", { other: 1 }) === "한국어만 {name}", "8: 넘기지 않은 자리표시자는 그대로 둔다");
  ok(f.I.t("test.count", { count: 1, n: "1" }) === "1 개(하나)" && f.I.t("test.count", { count: 3, n: "3" }) === "3 개", "8: 복수형 _one/_other 를 받을 수 있다");
  // en.js 를 못 읽어도 한국어로 보이고 숨김이 풀린다
  const g = boot({ nav: { languages: ["en-US"] }, noLoad: true });
  ok(g.I.lang() === "en" && g.label.textContent === "언어" && g.root.hasOwnProperty("data-i18n-ready"), "8: 사전 로드 실패 → 한국어 원문 · data-i18n-ready(숨김 해제)");
}
// §8 마크업·CSS 자리
{
  const html = read("index.html"), css = read("css/apple.css");
  const iT = html.indexOf('id="axTheme"'), iTend = html.indexOf("</div>", iT), iL = html.indexOf('id="axLang"');
  ok(iT > 0 && iL > iTend && html.slice(iTend, iL).replace(/^<\/div>\s*<div class="ax-theme ax-lang"\s*$/, "") === "", "8: 언어 세그먼트 = 화면 모드(#axTheme) 바로 아래");
  ok(/data-lang-pref="ko"[^>]*>한국어<.*data-lang-pref="en"[^>]*>English<.*data-lang-pref="ja"[^>]*>日本語</.test(html) && (html.match(/id="axLang"/g) || []).length === 1, "8: 언어 버튼 한국어 · English · 日本語 · id 하나");
  const head = html.slice(0, html.indexOf("</head>"));
  ok(/localStorage\.getItem\('dorobo\.ui\.lang'\)/.test(head) && /setAttribute\('lang',g\)/.test(head) && !/setItem/.test(head) && /<html lang="ko">/.test(html), "8: <head> 에서 html lang 을 정한다(저장은 안 함) · 마크업 기본 lang=ko");
  ok(/\.ax-lang\{margin-top:0\}/.test(css) && /\[data-workspace-stage="design"\] \[data-menu="view"\] \.ax-lang\{border-top:\.5px solid var\(--ax-sep\)\}/.test(css), "8: 언어 줄 구분선 — 디자인 단계 규칙이 지우지 않음");
  ok(/html\[data-lang\]:not\(\[data-lang="ko"\]\):not\(\[data-i18n-ready\]\) \[data-i18n\]\{visibility:hidden;animation:ax-i18n-show 0s linear 2s forwards\}/.test(css), "8: 영·일 첫 그리기 숨김 + 2초 뒤 원문 표시(대체)");
  ok(/function docLang\(\)/.test(read("js/cutPrint.js")) && /<html lang=\\"" \+ docLang\(\) \+ "\\">/.test(read("js/cutPrint.js")) && /DOROBO 실물 크기 재단 패턴/.test(read("js/cutPrint.js")), "8: 인쇄 문서 <html lang> 만 선택 언어 · 제목 원문 그대로");
}

console.log("i18nKeysCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
