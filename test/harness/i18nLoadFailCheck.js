// ══════════════════════════════════════════════
// i18nLoadFailCheck.js — 언어 사전(en/ja) 로딩 실패(2026-12-17)
//   §A 사전 요청 실패 → 지금 언어·html[lang]·언어 버튼 유지 · 저장값 불변 · 짧은 안내 · 콘솔에 원인 · 실패 기록
//   §B 같은 언어 다시 누르기(이번엔 성공) → 그 언어로 바뀌고 버튼·저장값 일치 · 안내 숨김
//   §C 스크립트는 읽혔으나 사전이 등록되지 않음 → 실패(단계 register)로 같게 처리
//   §D 첫 화면에서 저장된 언어 사전 실패 → ko 로 표시 · 버튼 ko · 저장값은 그대로(다음에 다시 시도)
//   §E 사전을 기다리는 사이 다른 언어를 고르면 늦게 온 사전이 언어를 바꾸지 않는다
//   §F 언어 전환 중 화면 갱신 콜백(onChange · render)이 실패해도 나머지는 돌고, 어느 단계인지 콘솔·기록에 남는다
//   en/ja 각각 · 실제 js/i18n.js + 실제 사전 · Node VM(실제 localStorage 무접촉)
//   node test/harness/i18nLoadFailCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const KEY = "dorobo.ui.lang";
const NAME = { ko: "한국어", en: "English", ja: "日本語" };

function mkEl(tag) {
  return { tagName: tag, attrs: {}, style: {}, hidden: false, textContent: "", isConnected: true, parentNode: null, handlers: {},
    setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return this.attrs[k] === undefined ? null : this.attrs[k]; },
    addEventListener(t, f) { (this.handlers[t] = this.handlers[t] || []).push(f); } };
}
// net[lang] = "ok"(사전 실행 후 onload) | "error"(onerror) | "empty"(onload 만 · 사전 없음) · hold = 응답을 붙잡아 두었다가 release()
function makeEnv(opts) {
  opts = opts || {};
  const store = new Map(opts.saved ? [[KEY, opts.saved]] : []);
  const errors = [], timers = [], pending = [], docH = {}, scripts = [];
  const net = Object.assign({}, opts.net || {});
  const root = mkEl("html");
  const btns = ["ko", "en", "ja"].map(l => { const b = mkEl("button"); b.attrs["data-lang-pref"] = l; return b; });
  const grp = mkEl("div"); grp.id = "axLang";
  const byId = { axLang: grp };
  const header = { kids: [grp], insertBefore(n, ref) { this.kids.push(n); n.parentNode = this; if (n.id) byId[n.id] = n; return n; }, appendChild(n) { return this.insertBefore(n, null); } };
  grp.parentNode = header;
  const head = {
    appendChild(s) {
      s.parentNode = head; scripts.push(s);
      const m = /locales\/(\w+)\.js/.exec(s.src || ""); const lang = m && m[1];
      const fire = () => {
        const mode = net[lang];
        if (mode === "ok") { vm.runInContext(read("js/locales/" + lang + ".js"), sb, { filename: lang + ".js" }); if (s.onload) s.onload({ type: "load" }); }
        else if (mode === "empty") { if (s.onload) s.onload({ type: "load" }); }
        else if (s.onerror) s.onerror({ type: "error" });
      };
      if (opts.hold) pending.push(fire); else fire();
      return s;
    },
    removeChild(s) { s.parentNode = null; return s; }
  };
  const document = {
    documentElement: root, readyState: "loading", head,
    addEventListener(t, f) { (docH[t] = docH[t] || []).push(f); },
    querySelectorAll(sel) { return /data-lang-pref/.test(sel) ? btns : []; },
    getElementById: id => byId[id] || null,
    createElement: tag => mkEl(tag)
  };
  const sb = {
    window: {}, navigator: { languages: [opts.browser || "ko-KR"] }, Intl, Object, Array, String, Number, Math, isFinite, Date, Error,
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => { store.set(k, String(v)); }, removeItem: k => { store.delete(k); } },
    console: { error: (...a) => errors.push(a.map(x => (x && x.message) ? x.message : String(x)).join(" ")), warn() {}, log() {} },
    setTimeout: f => { timers.push(f); return timers.length; }, clearTimeout() {},
    document
  };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(read("js/locales/ko.js"), sb, { filename: "ko.js" });
  if (opts.render) sb.window.render = opts.render;
  vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  document.readyState = "interactive";
  (docH.DOMContentLoaded || []).forEach(f => f());
  document.readyState = "complete";
  const I = sb.window.i18n;
  const click = l => { const b = btns.find(x => x.attrs["data-lang-pref"] === l); grp.handlers.click.forEach(f => f({ target: { closest: () => b } })); };
  const checked = () => btns.filter(b => b.attrs["aria-checked"] === "true").map(b => b.attrs["data-lang-pref"]).join(",");
  const note = () => byId.axLangNote || null;
  const release = () => { while (pending.length) pending.shift()(); };
  const fails = () => (typeof I.failures === "function" ? I.failures() : []);
  return { sb, I, store, errors, root, btns, click, checked, note, net, release, scripts, fails, timers };
}
const koText = (lang) => { const env = makeEnv(); return env.I.t("header.ax-lang.load-failed", { lang: NAME[lang] }); };

["en", "ja"].forEach(L => {
  // §A 실패 → 유지
  const e = makeEnv({ net: { [L]: "error" } });
  ok(e.I.lang() === "ko" && e.checked() === "ko", `A0 ${L}: 시작 = ko · 버튼 ko`);
  e.click(L);
  ok(e.I.lang() === "ko", `A1 ${L}: 실패 뒤 i18n.lang() = ko 유지 (지금 ${e.I.lang()})`);
  ok(e.root.attrs.lang === "ko" && e.root.attrs["data-lang"] === "ko", `A2 ${L}: html[lang]·data-lang = ko 유지 (지금 ${e.root.attrs.lang}/${e.root.attrs["data-lang"]})`);
  ok(e.checked() === "ko", `A3 ${L}: 언어 버튼 aria-checked = ko 만 (지금 ${e.checked()})`);
  ok(!e.store.has(KEY), `A4 ${L}: 실패한 언어를 저장하지 않음 (저장값 ${e.store.get(KEY)})`);
  ok(e.errors.some(s => s.indexOf("lang=" + L) >= 0 && /stage=load/.test(s)), `A5 ${L}: 콘솔에 언어·단계(load) 원인 (${JSON.stringify(e.errors)})`);
  const fA = e.fails(); ok(fA.length === 1 && fA[0].lang === L && fA[0].stage === "load", `A6 ${L}: i18n.failures() = [{lang:${L}, stage:load}] (${JSON.stringify(fA)})`);
  const n = e.note();
  ok(n && n.hidden === false && n.textContent === koText(L) && n.textContent.indexOf(NAME[L]) >= 0 && n.attrs.role === "status", `A7 ${L}: 짧은 안내(지금 언어 ko · role=status) (${n && n.textContent})`);
  ok(e.scripts.length === 1 && e.scripts[0].parentNode === null, `A8 ${L}: 실패한 <script> 를 치워 다시 시도할 수 있게`);
  ok(e.timers.length >= 1, `A9 ${L}: 안내는 잠시 뒤 숨김(타이머)`);
  // §B 같은 언어 재시도 → 성공
  e.net[L] = "ok"; const errN = e.errors.length;
  e.click(L);
  ok(e.I.lang() === L && e.root.attrs.lang === L && e.checked() === L, `B1 ${L}: 재시도 성공 → 언어·html·버튼 = ${L} (지금 ${e.I.lang()}/${e.root.attrs.lang}/${e.checked()})`);
  ok(e.store.get(KEY) === L, `B2 ${L}: 성공 뒤에만 저장 (${e.store.get(KEY)})`);
  ok(e.note() && e.note().hidden === true, `B3 ${L}: 성공하면 안내 숨김`);
  ok(e.errors.length === errN && e.fails().length === 1, `B4 ${L}: 성공한 재시도는 새 오류 없음`);
  ok(e.scripts.length === 2, `B5 ${L}: 재시도는 사전을 다시 요청 (요청 ${e.scripts.length})`);
  ok(e.I.t("header.menu.language") === e.sb.window.DOROBO_LOCALES[L]["header.menu.language"], `B6 ${L}: t() 가 ${L} 사전 값`);

  // §C 스크립트는 읽혔으나 사전 없음
  const c = makeEnv({ net: { [L]: "empty" } });
  c.click(L);
  ok(c.I.lang() === "ko" && c.checked() === "ko" && !c.store.has(KEY), `C1 ${L}: 사전 미등록도 실패 → ko 유지`);
  ok(c.fails().length === 1 && c.fails()[0].stage === "register" && c.errors.some(s => /stage=register/.test(s)), `C2 ${L}: 단계 register 로 기록 (${JSON.stringify(c.fails())})`);

  // §D 첫 화면: 저장된 언어 사전 실패
  const d = makeEnv({ saved: L, net: { [L]: "error" } });
  ok(d.I.lang() === "ko" && d.root.attrs.lang === "ko" && d.checked() === "ko", `D1 ${L}: 첫 화면 실패 → ko 표시 · 버튼 ko (지금 ${d.I.lang()}/${d.checked()})`);
  ok(d.store.get(KEY) === L, `D2 ${L}: 저장값은 그대로(다음에 다시 시도)`);
  ok(d.fails().length === 1 && d.fails()[0].stage === "load" && d.note() && d.note().hidden === false, `D3 ${L}: 첫 화면 실패도 기록·안내`);
  d.net[L] = "ok"; d.click(L);
  ok(d.I.lang() === L && d.checked() === L, `D4 ${L}: 첫 화면 실패 뒤 재시도 성공`);

  // §E 기다리는 사이 다른 언어
  const r = makeEnv({ hold: true, net: { [L]: "ok" } });
  r.click(L);
  ok(r.I.lang() === "ko" && r.checked() === "ko", `E1 ${L}: 사전 도착 전에는 지금 언어·버튼 유지`);
  r.click("ko"); r.release();
  ok(r.I.lang() === "ko" && r.root.attrs.lang === "ko" && r.checked() === "ko" && r.store.get(KEY) === "ko", `E2 ${L}: 늦게 온 사전이 언어를 바꾸지 않음 (지금 ${r.I.lang()}/${r.checked()}/${r.store.get(KEY)})`);
  r.click(L);
  ok(r.I.lang() === L && r.checked() === L, `E3 ${L}: 이미 받은 사전이면 바로 전환`);

  // §F 화면 갱신 콜백 실패 진단
  const order = [];
  const f = makeEnv({ net: { [L]: "ok" }, render: function () { order.push("render"); throw new Error("render-boom"); } });
  f.I.onChange(function before() { order.push("before"); });
  f.I.onChange(function badRedraw() { order.push("bad"); throw new Error("cb-boom"); });
  f.I.onChange(function after() { order.push("after"); });
  f.click(L);
  ok(f.I.lang() === L && f.checked() === L && f.store.get(KEY) === L, `F1 ${L}: 콜백이 실패해도 언어 전환은 완료`);
  ok(order.join(",") === "before,bad,after,render", `F2 ${L}: 실패한 콜백 뒤 나머지도 실행 (${order.join(",")})`);
  const ff = f.fails();
  ok(ff.some(x => x.lang === L && /^onChange#1/.test(x.stage) && /badRedraw/.test(x.stage) && x.message === "cb-boom"), `F3 ${L}: onChange 실패 단계·함수 이름·원인 기록 (${JSON.stringify(ff)})`);
  ok(ff.some(x => x.lang === L && x.stage === "render" && x.message === "render-boom"), `F4 ${L}: render 실패 단계 기록`);
  ok(f.errors.some(s => /stage=onChange#1/.test(s) && /cb-boom/.test(s)) && f.errors.some(s => /stage=render/.test(s) && /render-boom/.test(s)), `F5 ${L}: 콘솔에 단계·원인 (${JSON.stringify(f.errors)})`);
  ok(!f.note() || f.note().hidden !== false, `F6 ${L}: 콜백 실패는 사전 실패 안내를 띄우지 않음`);
});

// ── 2026-12-17 독립 검증 후속(추가 전용) ──
//   §G 첫 화면 실패 → 화면이 ko 로 바뀌므로 전용 문구(load-failed-initial) · 그 뒤 일반 실패는 기존 문구
//   §H 첫 로딩 중 같은 언어를 다시 눌러 요청이 합쳐진 뒤 실패 → 기록·콘솔 1건
//   §I 경쟁: 첫 로딩(저장 ja) 중 ko 클릭 → ko 유지 · en 대기 중 ja 클릭 후 ja 실패·en 성공 → ko 유지
const INIT_KO = { en: "English 사전을 불러오지 못해 한국어로 표시합니다.", ja: "日本語 사전을 불러오지 못해 한국어로 표시합니다." };
["en", "ja"].forEach(L => {
  const other = L === "en" ? "ja" : "en";
  const g = makeEnv({ saved: L, net: { [L]: "error", [other]: "error" } });
  ok(g.note() && g.note().hidden === false && g.note().textContent === INIT_KO[L], `G1 ${L}: 첫 화면 실패 → 전용 문구 (${g.note() && g.note().textContent})`);
  ok(g.note() && g.note().textContent === g.I.t("header.ax-lang.load-failed-initial", { lang: NAME[L] }), `G2 ${L}: 문구 키 header.ax-lang.load-failed-initial`);
  g.click(other);
  ok(g.I.lang() === "ko" && g.checked() === "ko" && g.note().textContent === g.I.t("header.ax-lang.load-failed", { lang: NAME[other] }), `G3 ${L}: 그 뒤 일반 실패(${other})는 기존 문구 (${g.note().textContent})`);

  const h = makeEnv({ hold: true, saved: L, net: { [L]: "error" } });
  h.click(L); h.release();
  const hf = h.fails().filter(x => x.lang === L), he = h.errors.filter(s => s.indexOf("lang=" + L) >= 0);
  ok(hf.length === 1 && he.length === 1, `H1 ${L}: 합쳐진 요청 실패 → 기록 ${hf.length}건 · 콘솔 ${he.length}건 (각 1건이어야)`);
  ok(h.I.lang() === "ko" && h.checked() === "ko" && h.root.attrs.lang === "ko" && h.store.get(KEY) === L, `H2 ${L}: 화면·버튼 ko · 저장값 그대로`);
  ok(h.note() && h.note().hidden === false && h.note().textContent === INIT_KO[L], `H3 ${L}: 화면이 ko 로 바뀌었으므로 전용 문구 (${h.note() && h.note().textContent})`);
});
{
  ["ok", "error"].forEach(mode => {
    const i1 = makeEnv({ hold: true, saved: "ja", net: { ja: mode } });
    i1.click("ko"); i1.release();
    ok(i1.I.lang() === "ko" && i1.root.attrs.lang === "ko" && i1.checked() === "ko" && i1.store.get(KEY) === "ko", `I1 ${mode}: 첫 로딩(저장 ja) 중 ko 클릭 → ko 유지 (지금 ${i1.I.lang()}/${i1.checked()}/${i1.store.get(KEY)})`);
    ok(!i1.note() || i1.note().hidden !== false, `I1 ${mode}: 사용자가 ko 를 고른 뒤라 첫 화면 실패 안내 없음`);
  });
  const i2 = makeEnv({ hold: true, net: { en: "ok", ja: "error" } });
  i2.click("en"); i2.click("ja"); i2.release();
  ok(i2.I.lang() === "ko" && i2.root.attrs.lang === "ko" && i2.checked() === "ko" && !i2.store.has(KEY), `I2: en 대기 중 ja 클릭 · ja 실패 · en 성공 → ko 유지 (지금 ${i2.I.lang()}/${i2.checked()}/${i2.store.get(KEY)})`);
  const f2 = i2.fails();
  ok(f2.length === 1 && f2[0].lang === "ja" && i2.note() && i2.note().textContent === i2.I.t("header.ax-lang.load-failed", { lang: NAME.ja }), `I2: ja 실패 1건 · 기존 문구 (${JSON.stringify(f2)})`);
}
["ko", "en", "ja"].forEach(lg => {
  const env = makeEnv(); vm.runInContext(read("js/locales/" + lg + ".js"), env.sb);
  const v = env.sb.window.DOROBO_LOCALES[lg]["header.ax-lang.load-failed-initial"];
  ok(typeof v === "string" && /\{lang\}/.test(v), `K2 ${lg}: header.ax-lang.load-failed-initial 키 · {lang}`);
});

// 사전 키 · 언어 이름 자리표시자
["ko", "en", "ja"].forEach(lg => {
  const env = makeEnv(); vm.runInContext(read("js/locales/" + lg + ".js"), env.sb);
  const v = env.sb.window.DOROBO_LOCALES[lg]["header.ax-lang.load-failed"];
  ok(typeof v === "string" && /\{lang\}/.test(v), `K ${lg}: header.ax-lang.load-failed 키 · {lang}`);
});

console.log(`i18nLoadFailCheck: PASS ${PASS} FAIL ${FAIL}`);
if (FAIL) { fails.forEach(f => console.log("  ✗ " + f)); process.exit(1); }
