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
require("./i18nT").patchVm();   // 앱 파일의 전역 t() — sandbox 에 t 가 없으면 ko t 를 넣는다(2b 뒷부분 ①)
const fs = require("fs"), path = require("path"), vm = require("vm"), os = require("os"), cp = require("child_process");
const V = require("./versionHelper");
const ROOT = path.join(__dirname, "..", "..");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const LANGS = ["ko", "en", "ja"];
// 아직 번역하지 않은 키(언어:키)는 allowMissing 으로 허용한다. 2a(2026-11-29): index.html 정적 글자 키는 ko 만 있다(영·일 번역 = 3단계).
//   규칙: 번역을 끝낸 영역(DONE · 3단계에서 묶음마다 늘린다) 밖의 ko 키는 en/ja 에서 빠져도 된다 — 빠진 개수를 출력한다.
//   3-1(2026-12-01) 화면 틀 = head · header · canvas · inspector · cut · dialog.
//   3-2(2026-12-01) 안내 = note.* 중 2c 이전 751키. 2c 에서 생긴 92키(NOTE_2C)는 3-4 묶음에서 채운다.
//   3-3(2026-12-01) 오류 ① = err.sleeve* 369키.
//   3-4(2026-12-01) 남은 err.* 836 + 2c 키 92 = 모든 영역이 끝났다(allowMissing 0).
const DONE = { test: () => true };
const allowMissing = [];

function loadLocales() {
  const sb = { window: {} }; sb.globalThis = sb; vm.createContext(sb);
  LANGS.forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb, { filename: l + ".js" }));
  return sb.window.DOROBO_LOCALES;
}
const D = loadLocales();
Object.keys(D.ko).filter(k => !DONE.test(k)).forEach(k => ["en", "ja"].forEach(l => { if (!(k in D[l])) allowMissing.push(l + ":" + k); }));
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
ok(Object.keys(D.ko).filter(k => DONE.test(k)).length >= 2539 && Object.keys(D.ko).filter(k => DONE.test(k)).every(k => k in D.en && k in D.ja), "1: 번역을 끝낸 영역의 키는 모두 en/ja 에 있다");
console.log("i18nKeysCheck: ko 키 " + keys("ko").length + "개 · allowMissing en " + allowMissing.filter(x => /^en:/.test(x)).length + " · ja " + allowMissing.filter(x => /^ja:/.test(x)).length);
// §2
LANGS.slice(1).forEach(l => {
  const bad = keys("ko").filter(k => k in D[l] && holders(D.ko[k]) !== holders(D[l][k]));
  ok(bad.length === 0, "2: " + l + " 자리표시자 이름 = ko" + (bad.length ? " — " + bad.join(", ") : ""));
});
ok(LANGS.every(l => keys(l).every(k => typeof D[l][k] === "string" && D[l][k].length > 0)), "2: 모든 값은 빈 문자열이 아닌 글자");
ok(keys("ko").every(k => /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(base(k))), "2: 키 이름 = 영역.화면/모듈.항목 (소문자·점·하이픈)");

// §2 (3단계 · 2026-12-01) 번역 값: 복수형 갈래도 같은 자리표시자 · ko 의 갈래는 en/ja 에도 · 태그 없음 · 줄 수 같음 · ko 순서 · 한글 잔여 없음
//   한글을 남기는 곳: 언어 이름 «한국어» 버튼 · 책 이름 [패턴학교] · «…» 로 인용한 책 원문(BOOK_QUOTE — 출처 인용은 번역하지 않는다).
const PLURAL = /_(zero|one|two|few|many|other)$/;
const BOOK_QUOTE = ["치수는 적당하게", "적당히", "소매 아랫점 위치를 변경해서 조정", "원래 암홀 둘레에 연결", "SP 가 각지지 않도록 완만하게 수정",
  "5 정도", "소매산점", "5.5 정도", "9 정도", "3.5 정도", "2 정도", "(2 정도)", "직선 쪽이 편하다", "Ⓣ 와 같이", "소매 달림 치수가 같도록", "다트 끝", "SP 가 각지지 않도록", "반소매의 변형", "각 파트로 분리할 때: WL", "칼라의 SNP와 뒤 중심",
  "예는 몸판 Ⓐ", "예: 소매 Ⓥ", "아래 예는 몸판 Ⓐ 를 사용", "같은 치수 안에서 곡선 모양이나 소매 아랫점 위치를 변경",
  "수량 미정", "식서 보류", "식서 미정"];   // 끝의 셋 = 인쇄 도면에 한국어 고정으로 찍히는 글자(화면 안내가 그 글자를 인용)
LANGS.slice(1).forEach(l => {
  const ks = keys(l), src = k => D.ko[k] !== undefined ? D.ko[k] : D.ko[base(k) + "_other"] !== undefined ? D.ko[base(k) + "_other"] : D.ko[base(k)];
  const bad = ks.filter(k => holders(src(k)) !== holders(D[l][k]));
  ok(bad.length === 0, "2: " + l + " 자리표시자(복수형 갈래 포함) = ko" + (bad.length ? " — " + bad.join(", ") : ""));
  const pl = keys("ko").filter(k => PLURAL.test(k) && DONE.test(k) && !(k in D[l]));
  ok(pl.length === 0, "2: ko 의 복수형 갈래가 " + l + " 에도 있다" + (pl.length ? " — " + pl.join(", ") : ""));
  const plx = ks.filter(k => PLURAL.test(k) && !(k in D.ko) && !(base(k) in D.ko && /\{count\}/.test(D.ko[base(k)])) && !(base(k) + "_other" in D.ko));
  ok(plx.length === 0, "2: " + l + " 가 더한 복수형 갈래는 {count} 를 쓰는 키뿐" + (plx.length ? " — " + plx.join(", ") : ""));
  ok(ks.every(k => !/<\/?[a-z]/i.test(D[l][k])), "2: " + l + " 값에 HTML 태그 없음");
  const nl = ks.filter(k => D[l][k].split("\n").length !== src(k).split("\n").length);
  ok(nl.length === 0, "2: " + l + " 줄 수 = ko" + (nl.length ? " — " + nl.join(", ") : ""));
  const han = ks.filter(k => k !== "header.ax-lang.button-1" && /[가-힣]/.test(BOOK_QUOTE.reduce((s, q) => s.split("«" + q + "»").join(""), D[l][k]).split("[패턴학교]").join("")));
  ok(han.length === 0, "2: " + l + " 값에 번역하지 않은 한글 없음(책 인용·언어 이름 제외)" + (han.length ? " — " + han.join(", ") : ""));
  const ord = ks.filter(k => k in D.ko), want = keys("ko").filter(k => k in D[l]);
  ok(ord.join() === want.join(), "2: " + l + " 키 순서 = ko");
});

// §4 소스에서 쓰는 키
{
  const html = read("index.html"), used = new Set();
  (html.match(/data-i18n="([^"]+)"/g) || []).forEach(m => used.add(m.slice(11, -1)));
  (html.match(/data-i18n-attr="([^"]+)"/g) || []).forEach(m => m.slice(16, -1).split(";").forEach(p => { const i = p.indexOf(":"); if (i > 0) used.add(p.slice(i + 1).trim()); }));
  fs.readdirSync(path.join(ROOT, "js")).filter(f => /\.js$/.test(f)).forEach(f => {
    const s = read("js/" + f); let m; const re = /(?:^|[^A-Za-z0-9_$.])(?:(?:i18n\.|globalThis\.)?t|i18n\.(?:msg|ko))\(\s*["']([a-z0-9.\-_]+)["']\s*[,)]/g;
    while ((m = re.exec(s))) used.add(m[1]);
  });
  const miss = [...used].filter(k => !(k in D.ko) && !(k + "_other" in D.ko));
  ok(used.size > 0 && miss.length === 0, "4: 소스의 t()·data-i18n 키가 모두 ko 에 있다 (" + used.size + "개)" + (miss.length ? " — 없음: " + miss.join(", ") : ""));
}
// §5 ko = 원문
ok(D.ko["header.menu.language"] === "언어" && D.en["header.menu.language"] === "Language" && D.ja["header.menu.language"] === "言語", "5: 언어 메뉴 문구 ko 언어 / en Language / ja 言語");
ok(/<span class="ax-theme-label" data-i18n="header\.menu\.language">언어<\/span>/.test(read("index.html")), "5: 마크업 원문 = ko 값(영어를 골라도 원문은 한국어 그대로 남는다)");
// §5 (2a) index.html 정적 글자: 태그를 단 모든 글자·속성의 원문 = ko 값 · 한글 정적 글자는 빠짐없이 키에 연결
{
  const html = read("index.html");
  const un = x => String(x).replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, "\u00a0").replace(/&amp;/g, "&");
  const sp = x => String(x).replace(/\s+/g, " ").trim();
  // 주석·script·style·svg 를 같은 길이 공백으로 지운다
  const blank = m => m.replace(/[^\n]/g, " ");
  const v = html.replace(/<!--[\s\S]*?-->/g, blank).replace(/<script\b[\s\S]*?<\/script>/g, blank).replace(/<style\b[\s\S]*?<\/style>/g, blank).replace(/<svg\b[\s\S]*?<\/svg>/g, blank);
  const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i;
  const attrOf = (tag, a) => { const m = new RegExp("\\s" + a + '="([^"]*)"').exec(tag); return m ? m[1] : null; };
  let textBad = [], attrBad = [], untagged = [], untaggedAttr = [], nText = 0, nAttr = 0;
  const stack = []; let last = 0; const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/g; let m;
  while ((m = re.exec(v))) {
    const txt = v.slice(last, m.index); last = re.lastIndex;
    if (/[가-힣]/.test(txt)) { const top = stack[stack.length - 1]; if (!top || !top.key) untagged.push(sp(un(txt)).slice(0, 30)); else { top.text += txt; } }
    if (m[1]) { const top = stack.pop(); if (top && top.key) { nText++; if (sp(un(top.text)) !== sp(D.ko[top.key])) textBad.push(top.key); } continue; }
    const tag = m[0], key = attrOf(tag, "data-i18n"), ak = attrOf(tag, "data-i18n-attr");
    const map = {}; (ak || "").split(";").forEach(p => { const i = p.indexOf(":"); if (i > 0) map[p.slice(0, i)] = p.slice(i + 1); });
    ["title", "aria-label", "placeholder"].forEach(a => {
      const val = attrOf(tag, a); if (val == null || !/[가-힣]/.test(val)) return;
      if (a === "aria-label" && /id="appVersion"/.test(tag)) return;   // 버전 aria-label 은 versionHelper 가 한국어 형식을 검사 — 옮기지 않는다
      if (!map[a]) { untaggedAttr.push(a + ":" + val.slice(0, 30)); return; }
      nAttr++; if (un(val) !== D.ko[map[a]]) attrBad.push(map[a]);
    });
    if (!VOID.test(m[2]) && !/\/$/.test(m[3])) stack.push({ key, text: "" });
  }
  ok(nText > 300 && textBad.length === 0, "5: data-i18n 글자 원문 = ko 값 (" + nText + "곳)" + (textBad.length ? " — 다름: " + textBad.slice(0, 5).join(", ") : ""));
  ok(nAttr > 150 && attrBad.length === 0, "5: data-i18n-attr 속성 원문 = ko 값 (" + nAttr + "곳)" + (attrBad.length ? " — 다름: " + attrBad.slice(0, 5).join(", ") : ""));
  ok(untagged.length === 0, "5: 한글 정적 글자는 모두 data-i18n 에 연결" + (untagged.length ? " — 빠짐: " + untagged.slice(0, 5).join(" / ") : ""));
  ok(untaggedAttr.length === 0, "5: 한글 title·aria-label·placeholder 는 모두 data-i18n-attr 에 연결(버전 aria-label 제외)" + (untaggedAttr.length ? " — 빠짐: " + untaggedAttr.slice(0, 5).join(" / ") : ""));
  // 표기(2026-11-29 22:45 형건님 결정 · index.html 만): 카라 → 칼라 · BL 등길이 → 등길이 · 폭 자체인 «소매 폭» → 소매통. 합성어(소매 폭선 · 진동…)는 보류
  const vis = v.replace(/<[^>]*>/g, m0 => (m0.match(/\s(title|aria-label|placeholder)="[^"]*"/g) || []).join(" "));
  ok(!/카라/.test(vis) && !/BL 등길이/.test(vis) && !/소매 폭(?!선)/.test(vis) && !/소매폭/.test(vis), "5: index.html 화면 글자에 옛 표기(카라 · BL 등길이 · 폭 자체 «소매 폭») 없음");
  ok(/칼라 본체 적용/.test(vis) && /<label for="inpBL"[^>]*>등길이<|>등길이<\/label>/.test(html) && /소매통/.test(vis), "5: 바꾼 표기(칼라·등길이·소매통)");
  // 합성어(2026-11-29 23:31 형건님 결정 · 2b 앞부분에서 index.html 화면 글자에 반영): 소매 폭선 → 소매통선 · 진동(선·둘레·아랫점·호·합류·접점…) → 암홀
  //   주석·script 안의 «진동» 은 화면 글자가 아니라 그대로 둔다(vis 는 그 부분을 지운 글자). JS 가 만드는 글자의 옛 표기는 2b 뒷부분·2c 범위 — 여기서 검사하지 않는다.
  ok(!/소매 폭선/.test(vis) && !/진동/.test(vis), "5: index.html 화면 글자에 옛 합성어(소매 폭선 · 진동…) 없음");
  ok(/소매통선/.test(vis) && /암홀선/.test(vis) && /암홀 아랫점/.test(vis) && /암홀 호/.test(vis) && /암홀 합류/.test(vis), "5: 바꾼 합성어(소매통선 · 암홀선 · 암홀 아랫점 · 암홀 호 · 암홀 합류)");
  // i18n.ko 로 읽는 키 = 저장·지문·완료본에 들어가는 글자 → 표기를 바꾸지 않는다(바이트 유지 · 2b-4a). 화면에만 쓰는 값만 검사한다.
  const stored = new Set(); fs.readdirSync(path.join(ROOT, "js")).filter(f => /\.js$/.test(f)).forEach(f => { for (const m of read("js/" + f).matchAll(/i18n\.ko\(\s*"([a-z0-9.\-]+)"/g)) stored.add(m[1]); });
  // 3-4b: 소매 입력 칸 이름(sleevePresets inp(칸, "키"))은 sleevePresets.koLabel → i18n.ko 로 저장되는 거부 글자에 들어간다 → 저장 키와 같이 취급.
  for (const m of read("js/sleevePresets.js").matchAll(/\binp\("\w+", "([a-z0-9.\-]+)"/g)) stored.add(m[1]);
  ok(Object.keys(D.ko).filter(k => !stored.has(k)).every(k => !/카라|BL 등길이|소매 폭(?!선)/.test(D.ko[k])), "5: ko 사전 값에도 옛 표기 없음(저장되는 i18n.ko 키 제외)");
}

// §5 (2b 앞부분) 알림·확인 창: storage.js 의 alert 18곳 · projectFile.js 열기 확인 2곳은 사전 키로 만든다(글자 리터럴 없음)
{
  const st = read("js/storage.js"), pf = read("js/projectFile.js");
  const calls = st.match(/\balert\(/g) || [], keyed = st.match(/\balert\(t\('dialog\.storage\.[a-z0-9-]+'/g) || [];
  // 2026-12-21: 수동 저장 «점 누락» 알림 제거(공용 항목 생성 → 검증 실패 알림) · 내보내기 제외 알림 2곳 추가 → 18곳
  ok(calls.length === 18 && keyed.length === 17 && /alert\(msg\)/.test(st) && /let msg = t\('dialog\.storage\.import-done'/.test(st), "5: storage.js alert 18곳 = 사전 키(17 + 가져오기 결과 msg 를 키 문장으로 조립)");
  ok(!/\balert\(\s*['"`]/.test(st) && !/msg \+?= ['"]\\n?[가-힣]/.test(st), "5: storage.js alert 에 한국어 리터럴 없음");
  ok((pf.match(/t\("dialog\.project-file\.open-confirm-(unsaved|replace)", \{ file: desc \}\)/g) || []).length === 2 && !/파일: " \+ desc/.test(pf), "5: projectFile.js 열기 확인 2문장 = 사전 키({file} 자리)");
}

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
  // 저장·hash 데이터: en/ja 값이 있어도 i18n.ko 는 늘 한국어 · 화면 t 는 en/ja 값 · fromKo 는 저장된 ko 글자를 바꾼다(3단계)
  ["en", "ja"].forEach(l => {
    const h = boot({ nav: { languages: ["ko-KR"] }, store: { "dorobo.ui.lang": l } }), kk = Object.keys(h.D.ko);
    ok(h.I.lang() === l && kk.every(k => h.I.ko(k) === h.D.ko[k]), "8: " + l + " 화면에서도 i18n.ko 는 모든 키(" + kk.length + ")에서 한국어");
    const bad = Object.keys(h.D[l]).filter(k => k in h.D.ko && h.I.t(k) !== h.D[l][k]);
    ok(bad.length === 0, "8: " + l + " t() = 사전 값" + (bad.length ? " — " + bad.slice(0, 5).join(", ") : ""));
    ok(h.I.fromKo(h.D.ko["inspector.insp.block-status-note"]) === h.D[l]["inspector.insp.block-status-note"], "8: " + l + " fromKo 는 화면 글자만 바꾼다");
  });
  ok(boot({ nav: { languages: ["en-US"] } }).I.t("dialog.storage.dxf-done", { count: 1 }).indexOf("1 pattern line)") > 0 && boot({ nav: { languages: ["en-US"] } }).I.t("dialog.storage.dxf-done", { count: 3 }).indexOf("3 pattern lines)") > 0 && boot({ nav: { languages: ["ja-JP"] } }).I.t("dialog.storage.dxf-done", { count: 1 }).indexOf("1本") > 0, "8: dxf-done 복수형(en _one) · ja 는 한 갈래");
  // en.js 를 못 읽어도 한국어로 보이고 숨김이 풀린다
  const g = boot({ nav: { languages: ["en-US"] }, noLoad: true });
  ok(g.I.lang() === "ko" && g.root.lang === "ko" && g.btns[0].attrs["aria-checked"] === "true" && g.btns[1].attrs["aria-checked"] === "false" && g.label.textContent === "언어" && g.root.hasOwnProperty("data-i18n-ready") && g.sets.length === 0, "8: 사전 로드 실패 → 한국어 원문 · 언어·버튼 ko(2026-12-17 i18nLoadFailCheck) · 저장 안 함 · data-i18n-ready(숨김 해제)");
}
// §8 마크업·CSS 자리
{
  const html = read("index.html"), css = read("css/apple.css");
  // 2026-12-07: 언어는 보기 메뉴(화면 모드 아래)에서 머리줄 로고 묶음(.brand-block) 끝으로 옮겼다 — 메뉴에는 중복 없음.
  const iB = html.indexOf('<div class="brand-block">'), iBend = html.indexOf('<nav class="stage-bar"'), iL = html.indexOf('id="axLang"');
  const view = (/<details class="pop pop-right" data-menu="view">[\s\S]*?<\/details>/.exec(html) || [""])[0];
  ok(iB > 0 && iL > iB && iL < iBend && html.indexOf('class="brand-sub"') < iL && view.length > 0 && !/data-lang-pref|axLang/.test(view), "8: 언어 세그먼트 = 머리줄 로고 묶음 끝(부제 뒤 · 단계 줄 앞) · 보기 메뉴에는 없음");
  ok(/data-lang-pref="ko"[^>]*aria-label="한국어"[^>]*>한국어</.test(html) && /data-lang-pref="en"[^>]*aria-label="English"[^>]*>English</.test(html) && /data-lang-pref="ja"[^>]*aria-label="日本語"[^>]*>日本語</.test(html), "8: 국기만 보이는 폭에서도 버튼 이름 = 한국어 / English / 日本語(aria-label)");
  ok(/data-lang-pref="ko"[^>]*>한국어<.*data-lang-pref="en"[^>]*>English<.*data-lang-pref="ja"[^>]*>日本語</.test(html) && (html.match(/id="axLang"/g) || []).length === 1, "8: 언어 버튼 한국어 · English · 日本語 · id 하나");
  const head = html.slice(0, html.indexOf("</head>"));
  ok(/localStorage\.getItem\('dorobo\.ui\.lang'\)/.test(head) && /setAttribute\('lang',g\)/.test(head) && !/setItem/.test(head) && /<html lang="ko">/.test(html), "8: <head> 에서 html lang 을 정한다(저장은 안 함) · 마크업 기본 lang=ko");
  const flags = ["ko", "en", "ja"].map(l => (new RegExp('\\.ax-lang \\[data-lang-pref="' + l + '"\\]::before\\{background-image:url\\("data:image/svg\\+xml,([^"]*)"\\)\\}').exec(css) || [])[1] || "");
  ok(flags.every(f => f.length > 100 && !/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(f)) && /\.app-header \.ax-lang \.ax-theme-label\{display:none\}/.test(css) && !/\[data-menu="view"\] \.ax-lang/.test(css), "8: 국기 = data URI SVG 3개(외부 요청 없음 · 이모지 아님) · 머리줄에서는 «언어» 글자 숨김 · 메뉴용 언어 규칙 없음");
  ok(/html\[data-lang\]:not\(\[data-lang="ko"\]\):not\(\[data-i18n-ready\]\) \[data-i18n\]\{visibility:hidden;animation:ax-i18n-show 0s linear 2s forwards\}/.test(css), "8: 영·일 첫 그리기 숨김 + 2초 뒤 원문 표시(대체)");
  ok(/function docLang\(\)/.test(read("js/cutPrint.js")) && /<html lang=\\"" \+ docLang\(\) \+ "\\">/.test(read("js/cutPrint.js")) && /DOROBO 실물 크기 재단 패턴/.test(read("js/cutPrint.js")), "8: 인쇄 문서 <html lang> 만 선택 언어 · 제목 원문 그대로");
}

console.log("i18nKeysCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
