// ══════════════════════════════════════════════
// outlinePickerCheck.js — 설정바 윤곽선 선택 UI(js/outlinePicker.js · handoff DOROBO-OUTLINE-1222)
//   ① 그림: 몸판·소매·칼라 catalog 의 모든 family + 원형 소매 기준 + 카라 없음 + 네크라인 7개가 각자 다른 윤곽선 그림을 가진다
//   ② 표시 전용: 모듈은 저장소·엔진·출력 API 를 부르지 않는다 · CSS 는 음영(그라데이션·그림자 필터·채움) 없음
//   ③ 동작(작은 가짜 DOM): select 값·비활성·글자 ↔ 타일 aria-checked·disabled·이름 · 클릭/화살표 = select.value + change 1회
//      · 비활성 family/잠긴 select 는 못 고름 · 접기 = 선택 하나만 · 네크라인 카드 글자가 다시 쓰여도 그림 복원 · aria-pressed 무변경
//   ④ ui.js 연결은 모듈이 있을 때만 init(없으면 무동작) · 기존 select/카드 id 그대로
//   node test/harness/outlinePickerCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }

const SRC = read("js/outlinePicker.js"), UI = read("js/ui.js"), CSS = read("css/apple.css"), HTML = read("index.html");

// ── 아주 작은 가짜 DOM ──
function matches(el, sel) {
  const m = /^([a-z]*)((?:\.[\w-]+)*)((?:\[[\w-]+(?:=['"][^'"]*['"])?\])*)$/i.exec(sel.trim()); if (!m) throw new Error("selector " + sel);
  if (m[1] && el.tagName !== m[1].toUpperCase()) return false;
  const cls = m[2] ? m[2].split(".").filter(Boolean) : [];
  if (!cls.every(c => el.classList.contains(c))) return false;
  const attrs = m[3] ? m[3].match(/\[[^\]]+\]/g) : [];
  return attrs.every(a => { const x = /\[([\w-]+)(?:=['"]([^'"]*)['"])?\]/.exec(a); const v = el.getAttribute(x[1]); return x[2] === undefined ? v != null : v === x[2]; });
}
class CL { constructor(el) { this.el = el; } get list() { return (this.el.getAttribute("class") || "").split(/\s+/).filter(Boolean); }
  contains(c) { return this.list.indexOf(c) >= 0; } add(c) { if (!this.contains(c)) this.el.setAttribute("class", this.list.concat(c).join(" ")); }
  remove(c) { this.el.setAttribute("class", this.list.filter(x => x !== c).join(" ")); } toggle(c, on) { if (on === undefined) on = !this.contains(c); on ? this.add(c) : this.remove(c); return on; } }
class El {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null; this.listeners = {}; this._text = ""; this.classList = new CL(this); this.disabled = false; this.hidden = false; this.tabIndex = 0; this.title = ""; }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attrs, k) ? this.attrs[k] : null; }
  get id() { return this.getAttribute("id") || ""; } set id(v) { this.setAttribute("id", v); }
  get className() { return this.getAttribute("class") || ""; } set className(v) { this.setAttribute("class", v); }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); doc._touch(this); return c; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); doc._touch(this); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  replaceChildren(...cs) { this.children.slice().forEach(c => this.removeChild(c)); cs.forEach(c => this.appendChild(c)); }
  get firstChild() { return this.children[0] || null; }
  get textContent() { return this._text + this.children.map(c => c.textContent).join(""); }
  set textContent(v) { this.children.slice().forEach(c => this.removeChild(c)); this._text = String(v); doc._touch(this); }
  walk(f) { this.children.forEach(c => { f(c); c.walk(f); }); }
  querySelectorAll(s) { const out = []; this.walk(c => { if (matches(c, s)) out.push(c); }); return out; }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
  closest(s) { let e = this; while (e && e.tagName) { if (matches(e, s)) return e; e = e.parentNode; } return null; }
  contains(x) { while (x) { if (x === this) return true; x = x.parentNode; } return false; }
  addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
  dispatchEvent(ev) { ev.target = ev.target || this; let e = this; while (e) { (e.listeners[ev.type] || []).forEach(f => f(ev)); if (!ev.bubbles) break; e = e.parentNode; } return true; }
  focus() { doc.activeElement = this; }
}
class Sel extends El {
  get options() { return this.children.filter(c => c.tagName === "OPTION"); }
  get value() { const o = this.options[this._idx == null ? 0 : this._idx]; return o ? o.getAttribute("value") : ""; }
  set value(v) { const i = this.options.findIndex(o => o.getAttribute("value") === String(v)); this._idx = i; }
  get selectedIndex() { return this._idx == null ? 0 : this._idx; } set selectedIndex(i) { this._idx = i; }
}
class Opt extends El { get value() { return this.getAttribute("value") || ""; } set value(v) { this.setAttribute("value", v); } }
const doc = {
  activeElement: null, _observers: [],
  _touch(el) { this._observers.forEach(o => { if (o.target.contains(el) && !o.busy) { o.busy = true; try { o.cb([]); } finally { o.busy = false; } } }); },
  documentElement: new El("html"),
  createElement(t) { return t === "select" ? new Sel(t) : t === "option" ? new Opt(t) : new El(t); },
  createElementNS(ns, t) { return new El(t); },
  body: null,
  getElementById(id) { let f = null; this.body.walk(c => { if (!f && c.id === id) f = c; }); return f; }
};
doc.body = new El("body");
doc.documentElement.setAttribute("lang", "ko");
class MO { constructor(cb) { this.cb = cb; } observe(t) { this.target = t; doc._observers.push(this); } }
class Ev { constructor(type, o) { this.type = type; this.bubbles = !!(o && o.bubbles); } preventDefault() { this.defaultPrevented = true; } }

// 패널 조립: row(label+select) 3개 + 네크라인 카드 7개
function row(selId, label) {
  const r = doc.createElement("div"); r.className = "row";
  const l = doc.createElement("label"); l.setAttribute("for", selId); l.textContent = label;
  const s = doc.createElement("select"); s.id = selId;
  r.appendChild(l); r.appendChild(s); doc.body.appendChild(r); return s;
}
function opt(sel, v, text, disabled) { const o = doc.createElement("option"); o.setAttribute("value", v); o.textContent = text; o.disabled = !!disabled; sel.appendChild(o); return o; }
const sb = row("selBodiceFamily", "몸판 라인"), ss = row("selSleeveFamily", "소매 라인"), sc = row("selCollarFamily", "칼라 종류");
const NECKS = ["original", "shirt", "stand-f", "round", "v", "square", "boat"];
const neckBox = doc.createElement("div"); neckBox.id = "necklineCards"; neckBox.className = "neck-cards"; doc.body.appendChild(neckBox);
NECKS.forEach((n, i) => { const b = doc.createElement("button"); b.className = "neck-card"; b.setAttribute("data-neck", n); b.setAttribute("aria-pressed", i === 0 ? "true" : "false"); b.textContent = "N" + i; neckBox.appendChild(b); });

// 실제 catalog 로 옵션 채움(ui.js 와 같은 값)
const ctx = { console, navigator: { language: "ko" }, localStorage: { getItem() { return null; }, setItem() {} },
  document: { documentElement: { lang: "ko", getAttribute() { return "ko"; }, setAttribute() {}, dataset: {} }, addEventListener() {}, querySelectorAll() { return []; }, getElementById() { return null; } } };
ctx.window = ctx; vm.createContext(ctx);
["js/locales/ko.js", "js/i18n.js", "js/bodicePresets.js", "js/sleevePresets.js", "js/collarPresets.js"].forEach(f => vm.runInContext(read(f), ctx, { filename: f }));
const fams = k => ctx[k].familyOptions().map(o => ({ value: o.value, label: ctx[k].family(o.value).label, available: o.available }));
const BF = fams("bodicePresets"), SF = fams("sleevePresets"), CF = fams("collarPresets");
BF.forEach(f => opt(sb, f.value, f.label, !f.available)); sb.value = ctx.bodicePresets.DEFAULT_FAMILY_ID;
opt(ss, "base", "원형 소매 기준"); SF.forEach(f => opt(ss, f.value, f.label, !f.available)); ss.value = "base";
opt(sc, "none", "카라 없음"); CF.forEach(f => opt(sc, f.value, f.label + (f.available ? "" : " · 준비 중"), !f.available)); sc.value = ctx.collarPresets.DEFAULT_FAMILY_ID;

// 모듈 실행(빈 격리 컨텍스트 — 저장소·엔진 없음)
// 사전 3개(실제 locales 파일) · i18n.t 는 html[lang] 의 사전에서 찾는다
const LOC = (() => { const lc = { window: {} }; lc.window = lc; vm.createContext(lc); ["ko", "en", "ja"].forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), lc)); return lc.DOROBO_LOCALES; })();
const win = { document: doc, MutationObserver: MO, Event: Ev, i18n: { onChange(f) { win._onChange = f; },
  t(k) { const l = doc.documentElement.getAttribute("lang") || "ko"; return (LOC[l] && LOC[l][k]) || LOC.ko[k] || k; } } };
win.window = win;
const mctx = vm.createContext(Object.assign(win, { Object, Array, String }));
vm.runInContext(SRC, mctx, { filename: "js/outlinePicker.js" });
const OP = win.outlinePicker;

// ── ① 그림 커버리지·구별 ──
{
  ok(!!OP && typeof OP.init === "function", "①: window.outlinePicker.init 존재");
  const I = OP.ICONS, sig = a => (a || []).join(" ");
  ok(BF.every(f => I.bodice[f.value]), "①: 몸판 family 전부 그림 (" + BF.filter(f => !I.bodice[f.value]).map(f => f.value) + ")");
  ok(SF.every(f => I.sleeve[f.value]) && I.sleeve.base, "①: 소매 family 전부 + 원형 소매 기준 그림");
  ok(CF.every(f => I.collar[f.value]) && I.collar.none, "①: 칼라 family 전부 + 카라 없음 그림");
  ok(NECKS.every(n => I.neck[n]), "①: 네크라인 7개 그림");
  ["bodice", "sleeve", "collar", "neck"].forEach(k => {
    const vals = Object.keys(I[k]).map(id => sig(I[k][id]));
    ok(new Set(vals).size === vals.length, "①: " + k + " 그림이 family 마다 서로 다름");
  });
  ok(Object.keys(I).length === 4 && Object.keys(I.bodice).length === BF.length && Object.keys(I.collar).length === CF.length + 1 && Object.keys(I.sleeve).length === SF.length + 1, "①: 그림 키 = catalog family(+catalog 밖 1개) — 남는 키 없음");
}
// ── ② 표시 전용·윤곽선만 ──
{
  ok(!/localStorage|sessionStorage|indexedDB|draft\.|designBodice|dxf|saveProject|\.geometry\b/i.test(SRC.replace(/\/\/.*$/gm, "")), "②: 모듈 코드는 저장소·엔진·출력·형상 참조 없음");
  const a = CSS.indexOf("/* ── 윤곽선 선택("), b = CSS.indexOf("/* ── 윤곽선 선택 ── 끝 */");
  const blk = a >= 0 && b > a ? CSS.slice(a, b).replace(/\/\*[\s\S]*?\*\//g, "") : "";
  ok(blk.length > 0 && CSS.indexOf("/* ── 윤곽선 선택(") === CSS.lastIndexOf("/* ── 윤곽선 선택("), "②: apple.css 윤곽선 블록 한 번");
  ok(!/gradient|drop-shadow|filter\s*:|url\(/.test(blk) && /\.ol-svg\{[^}]*fill:none/.test(blk), "②: 음영(그라데이션·필터)·이미지 없음 · 그림 채움 없음");
  ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(blk), "②: 새 색 리터럴 없음(토큰만)");
  ok(/\.ol-tile\[aria-checked="true"\]\{[^}]*var\(--ax-accent-soft\)[^}]*var\(--ax-accent\)/.test(blk), "②: 선택 = 연파랑 바탕 + 파란 선");
  ok(/\.neck-cards\.ol-neck \.neck-card\[aria-pressed="true"\]\{background:var\(--ax-accent-soft\);color:var\(--ax-accent\);box-shadow:inset 0 0 0 1\.5px var\(--ax-accent\)\}/.test(blk), "②: 네크라인 선택 파란 선 + 연파랑 = 선택기가 붙은 영역(.ol-neck)에서만");
  ok(/(^|\})\.neck-card\[aria-pressed="true"\]\{background:var\(--ax-accent\);color:#fff\}/m.test(CSS), "②: 선택기 밖 기존 네크라인 선택 스타일 그대로");
  ok(!/(^|\})\s*\.neck-card:disabled/m.test(blk), "②: 비활성 카드 흐림도 .ol-neck 안에서만");
  ok(CSS.trimEnd().endsWith("/* ── 시작 안내 스테퍼 ── 끝 */"), "②: 스테퍼 블록은 파일 끝 그대로");
}
// ── ③ 동작 ──
{
  let changes = { sb: 0, ss: 0, sc: 0 };
  sb.addEventListener("change", () => changes.sb++); ss.addEventListener("change", () => changes.ss++); sc.addEventListener("change", () => changes.sc++);
  OP.init(); OP.init();   // 두 번 불러도 한 번만 붙는다
  const pick = id => doc.body.querySelectorAll(".ol-pick").filter(p => p.getAttribute("data-ol-for") === id);
  ok(["selBodiceFamily", "selSleeveFamily", "selCollarFamily"].every(id => pick(id).length === 1), "③: select 마다 그림 목록 정확히 1개");
  const P = pick("selBodiceFamily")[0], grid = P.querySelector(".ol-grid"), tilesOf = p => p.querySelectorAll(".ol-tile");
  ok(grid.getAttribute("role") === "radiogroup" && grid.getAttribute("aria-labelledby") === doc.body.querySelector("label[for='selBodiceFamily']").id, "③: radiogroup · 기존 라벨로 이름");
  ok(tilesOf(P).length === BF.length && tilesOf(P).every(t => t.getAttribute("role") === "radio" && t.querySelector(".ol-svg")), "③: 타일 = family 수 · role=radio · 그림");
  ok(tilesOf(P).map(t => t.querySelector(".ol-name").textContent).join("|") === BF.map(f => f.label).join("|"), "③: 이름 = 기존 option 글자 그대로");
  const checked = p => tilesOf(p).filter(t => t.getAttribute("aria-checked") === "true").map(t => t.getAttribute("data-value"));
  ok(checked(P).join() === sb.value, "③: 처음 선택 = select 값");
  ok(sb.getAttribute("aria-hidden") === "true" && sb.getAttribute("tabindex") === "-1" && sb.id === "selBodiceFamily", "③: 원래 select 는 id 유지 · 화면/탭 순서에서만 빠짐");
  // 클릭
  const t2 = tilesOf(P).find(t => t.getAttribute("data-value") === "princess-line");
  t2.dispatchEvent(Object.assign(new Ev("click", { bubbles: true }), { target: t2 }));
  ok(sb.value === "princess-line" && changes.sb === 1 && checked(P).join() === "princess-line", "③: 클릭 = select.value + change 1회 + 선택 표시");
  t2.dispatchEvent(Object.assign(new Ev("click", { bubbles: true }), { target: t2 }));
  ok(changes.sb === 1, "③: 같은 타일 다시 클릭 = change 없음");
  // 프로그램이 value 를 바꿈(프로젝트 열기 등 · 이벤트 없음)
  sb.value = "flare-line";
  ok(checked(P).join() === "flare-line" && changes.sb === 1, "③: 이벤트 없이 value 를 바꿔도 타일이 따라감");
  // 키보드
  const cur = tilesOf(P).find(t => t.getAttribute("data-value") === "flare-line"); cur.focus();
  ok(tilesOf(P).filter(t => t.tabIndex === 0).length === 1 && cur.tabIndex === 0, "③: 로빙 tabindex — 선택 타일 하나만 탭");
  const key = k => { const e = Object.assign(new Ev("keydown"), { key: k }); grid.dispatchEvent(e); return e; };
  key("ArrowRight");
  const nextVal = BF[BF.findIndex(f => f.value === "flare-line") + 1].value;
  ok(sb.value === "flare-line" && changes.sb === 1 && doc.activeElement.getAttribute("data-value") === nextVal, "③: 오른쪽 화살표 = 포커스만 다음 family(선택·change 없음)");
  ok(doc.activeElement.tabIndex === 0 && tilesOf(P).filter(t => t.tabIndex === 0).length === 1, "③: 로빙 tabindex 가 포커스를 따라감");
  ok(checked(P).join() === "flare-line", "③: 포커스 이동 중에도 선택 표시는 그대로");
  key("Home");
  ok(sb.value === "flare-line" && changes.sb === 1 && doc.activeElement.getAttribute("data-value") === BF[0].value, "③: Home = 포커스만 첫 family");
  key("End");
  ok(sb.value === "flare-line" && changes.sb === 1 && doc.activeElement.getAttribute("data-value") === BF[BF.length - 1].value, "③: End = 포커스만 마지막 family");
  ok(!key("Enter").defaultPrevented && !key(" ").defaultPrevented, "③: Enter·Space 는 막지 않음(버튼 기본 동작 = click)");
  const fc = doc.activeElement; fc.dispatchEvent(Object.assign(new Ev("click", { bubbles: true }), { target: fc }));   // 브라우저가 Enter·Space 에서 보내는 click
  ok(sb.value === BF[BF.length - 1].value && changes.sb === 2, "③: Enter·Space(click) = 선택 확정 · change 1회");
  key("Home"); const f0 = doc.activeElement; f0.dispatchEvent(Object.assign(new Ev("click", { bubbles: true }), { target: f0 }));
  ok(sb.value === BF[0].value && changes.sb === 3, "③: Home 뒤 확정 = 첫 family");
  // 비활성 family(하이넥 · 준비 중)
  const PC = pick("selCollarFamily")[0], hn = tilesOf(PC).find(t => t.getAttribute("data-value") === "high-neck");
  ok(hn && hn.disabled && hn.getAttribute("aria-disabled") === "true" && /준비 중/.test(hn.title), "③: 비활성 family = disabled · 사유 글자 그대로(툴팁)");
  const before = sc.value; hn.dispatchEvent(Object.assign(new Ev("click", { bubbles: true }), { target: hn }));
  ok(sc.value === before && changes.sc === 0, "③: 비활성 family 클릭 무시");
  // select 잠금(게이트) → 전부 비활성
  sc.disabled = true; sc.setAttribute("disabled", ""); OP.syncAll();
  ok(tilesOf(PC).every(t => t.disabled) && PC.querySelector(".ol-grid").getAttribute("aria-disabled") === "true", "③: select 가 잠기면 타일 전부 비활성");
  const ht = tilesOf(PC).find(t => t.getAttribute("data-value") === "hood"); ht.dispatchEvent(Object.assign(new Ev("click", { bubbles: true }), { target: ht }));
  ok(sc.value === before && changes.sc === 0, "③: 잠긴 동안 클릭 무시");
  sc.disabled = false; OP.syncAll();
  ok(tilesOf(PC).filter(t => !t.disabled).length === CF.filter(f => f.available).length + 1, "③: 잠금 해제 = 사용 가능 family 만 다시 활성");
  // 언어 전환(option 글자 교체) → 이름 갱신
  sc.options[0].textContent = "No collar"; OP.syncAll();
  ok(tilesOf(PC)[0].querySelector(".ol-name").textContent === "No collar", "③: option 글자가 바뀌면(언어 전환) 이름도 바뀜");
  // 소매: 옵션이 나중에 생겨도(observer) 타일 생성
  const PS = pick("selSleeveFamily")[0];
  ok(tilesOf(PS).length === SF.length + 1 && tilesOf(PS)[0].querySelector(".ol-svg").getAttribute("data-ol-icon") === "sleeve:base", "③: 소매 = 원형 소매 기준 + family");
  // 접기
  const tg = P.querySelector(".ol-toggle");
  const FOLD = "note.ui.outline-picker-fold", OPEN = "note.ui.outline-picker-open";
  ok(["ko", "en", "ja"].every(l => LOC[l][FOLD] && LOC[l][OPEN]), "③: 접기·모두 보기 글자 = ko·en·ja 사전 키");
  ok(!/목록 접기|모두 보기|Collapse list|Show all|一覧をたたむ|すべて表示/.test(SRC), "③: 모듈 안에 글자 하드코딩 없음");
  ok(tg.getAttribute("aria-expanded") === "true" && tg.textContent === LOC.ko[FOLD] && tg.getAttribute("aria-controls") === grid.id, "③: 접기 버튼 aria-expanded·controls");
  tg.dispatchEvent(new Ev("click"));
  ok(P.classList.contains("is-collapsed") && tg.getAttribute("aria-expanded") === "false" && tg.textContent === LOC.ko[OPEN] && sb.value === BF[0].value, "③: 접기 = 선택 하나만(값 무변경)");
  tg.dispatchEvent(new Ev("click"));
  ok(!P.classList.contains("is-collapsed"), "③: 다시 펼치기");
  ["en", "ja"].forEach(l => { doc.documentElement.setAttribute("lang", l); OP.syncAll(); ok(tg.textContent === LOC[l][FOLD], "③: 접기 글자 " + l + " 사전 따라감"); });
  doc.documentElement.setAttribute("lang", "ko"); OP.syncAll();
  // 네크라인
  const cards = neckBox.querySelectorAll(".neck-card");
  ok(cards.every(c => c.querySelector(".ol-svg") && c.querySelector(".ol-svg").getAttribute("data-ol-icon") === "neck:" + c.getAttribute("data-neck")), "③: 네크라인 카드 7개 각자 그림");
  ok(cards.map(c => c.getAttribute("aria-pressed")).join() === "true,false,false,false,false,false,false" && cards.every(c => c.textContent.indexOf("N") === 0), "③: 카드 aria-pressed·글자 그대로");
  cards[3].textContent = "Round";   // i18n applyDom 이 textContent 로 다시 씀
  ok(cards[3].querySelector(".ol-svg") && cards[3].textContent === "Round", "③: 글자가 다시 쓰여도 그림 복원");
  ok(cards.every(c => c.querySelectorAll(".ol-svg").length === 1), "③: 그림 중복 없음");
}
// ── ④ 연결 ──
{
  ok(/if \(window\.outlinePicker && typeof window\.outlinePicker\.init === "function"\) window\.outlinePicker\.init\(\);/.test(UI), "④: ui.js = 모듈 있을 때만 init");
  ["selBodiceFamily", "selSleeveFamily", "selCollarFamily", "necklineCards"].forEach(id => ok(new RegExp('id="' + id + '"').test(HTML), "④: 기존 id " + id));
  ok(NECKS.every(n => HTML.indexOf('data-neck="' + n + '"') > 0), "④: 네크라인 카드 7개 그대로");
  const tok = f => { const m = new RegExp('<script src="js/' + f.replace(/\./g, "\\.") + '\\?v=(\\d{10})"></script>').exec(HTML); return m ? { v: m[1], at: m.index } : null; };
  const op = tok("outlinePicker.js"), uj = tok("ui.js");
  ok(!!op && !!uj && op.at < uj.at, "④: index.html 이 outlinePicker.js(?v= 토큰)를 ui.js 보다 먼저 불러온다");
}
// ── ⑤ 실제 ui.js 칼라 종류 옵션 생성 경로: 준비 중 family = option 비활성 ──
//   위 ③ 의 가짜 select 는 처음부터 비활성으로 만들어 이 경로의 누락을 잡지 못한다 — ui.js 의 그 코드를 그대로 실행한다.
{
  const a = UI.indexOf('const famSel = document.getElementById("selCollarFamily"), presetSel');
  const b = a >= 0 ? UI.indexOf("fopts.forEach((o, i) => {", a) : -1;
  const c = b >= 0 ? UI.indexOf("\n      });", b) : -1;
  ok(a >= 0 && b > a && c > b, "⑤: ui.js 칼라 종류 옵션 생성 코드 찾음");
  if (c > b) {
    const block = UI.slice(b, c + "\n      });".length);
    const CPx = ctx.collarPresets, fopts = CPx.familyOptions(), fnames = fopts.map(o => CPx.family(o.value).label);
    const fam = doc.createElement("select");
    new Function("fopts", "fnames", "famSel", "document", "window", block)(fopts, fnames, fam, doc, { collarPresets: CPx });
    const byV = v => fam.options.find(o => o.getAttribute("value") === v || o.value === v);
    const pend = fopts.filter(o => !o.available), avail = fopts.filter(o => o.available);
    ok(fam.options.length === fopts.length && pend.length > 0, "⑤: family 수만큼 option (준비 중 " + pend.length + "개)");
    ok(pend.every(o => byV(o.value) && byV(o.value).disabled === true), "⑤: 준비 중 family option = disabled (" + pend.filter(o => !(byV(o.value) && byV(o.value).disabled)).map(o => o.value) + ")");
    ok(avail.every(o => byV(o.value) && !byV(o.value).disabled), "⑤: 사용 가능 family option = 활성");
    ok(pend.every(o => new RegExp(CPx.PENDING_SHORT).test(byV(o.value).textContent)), "⑤: 준비 중 사유 글자 그대로(타일 이름·툴팁)");
  }
}

console.log(`outlinePickerCheck: PASS ${PASS} / FAIL ${FAIL}`);
if (FAIL) { fails.forEach(f => console.log("  ✗ " + f)); process.exit(1); }
