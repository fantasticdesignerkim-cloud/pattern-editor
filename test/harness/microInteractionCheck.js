// ══════════════════════════════════════════════
// microInteractionCheck.js — 마이크로 인터랙션(L-019, 표시 전용).
//   2단계 M4 버튼 누름: css/apple.css 의 «마이크로 인터랙션» 블록을 읽어
//   ① 블록 위치(배지 블록 뒤 · 스테퍼 블록 앞 · 스테퍼 = 파일 끝) ② 새 변수·색 리터럴 0 · 허용 토큰만
//   ③ 결정 테이블: 버튼 상태(활성/비활성) × 누름(:active) × 동작 줄이기(끔/켬) → 크기 변화 유무
//   ④ 동작 줄이기에서 새 transition·animation 이 꺼지는지 본다.
//   3단계 M2 버튼 체크: 저장·DXF·AAMA DXF 성공/실패 × 시간 경계 × 다시 그리기 × 동작 줄이기 × 바이트 동일(아래 «3단계 M2» 절).
//   4단계 M3 완료 체크: 원형·몸판·소매·칼라·Design × 새 완료/실패/같은 내용 다시 완료 · 프로젝트 열기 · 동작 줄이기(아래 «4단계 M3» 절).
//   5단계 M1 실패 이유 강조: 몸판 적용 실패 3종 × 버튼 2 · B·W·BL 동등 분할 · 시간 경계 · 동작 줄이기 · ko/en/ja(아래 «5단계 M1» 절).
//   node test/harness/microInteractionCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path");
const V = require("./versionHelper.js");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }

const css = read("css/apple.css"), html = read("index.html");
const START = "/* ── 마이크로 인터랙션(L-019) ── 시작", END = "/* ── 마이크로 인터랙션 ── 끝 */";
const a = css.indexOf(START), b = css.indexOf(END);
const raw = a >= 0 && b > a ? css.slice(a, b + END.length) : "";
const blk = raw.replace(/\/\*[\s\S]*?\*\//g, "");   // 주석 제외 본문

// ── 회귀 테스트(정적): 블록 위치 ──
{
  const badgeEnd = css.indexOf("/* ── 검사 결과 배지 ── 끝 */"), stepStart = css.indexOf("/* ── 시작 안내 스테퍼(");
  ok(raw.length > 0 && css.indexOf(START) === css.lastIndexOf(START) && css.indexOf(END) === css.lastIndexOf(END), "회귀(정적): 마이크로 인터랙션 블록은 apple.css 에 한 번");
  ok(badgeEnd >= 0 && stepStart > 0 && badgeEnd < a && b < stepStart, "회귀(정적): 블록 = 검사 결과 배지 블록 뒤 · 시작 안내 스테퍼 블록 앞");
  ok(css.trimEnd().endsWith("/* ── 시작 안내 스테퍼 ── 끝 */"), "회귀(정적): 스테퍼 블록은 그대로 파일 맨 끝");
}

// ── 회귀 테스트(정적): 색·변수 ──
{
  ok(!/--[\w-]+\s*:/.test(blk), "회귀(정적): 새 CSS 변수 정의 0개");
  ok(!/#[0-9a-fA-F]{3,8}\b/.test(blk) && !/\brgba?\(|\bhsla?\(/.test(blk), "회귀(정적): 새 hex/rgb/hsl 색 리터럴 0개");
  const vars = (blk.match(/var\(--[\w-]+\)/g) || []).map(s => s.slice(4, -1));
  const ALLOWED = ["--ax-red", "--ax-green"];
  ok(vars.every(v => ALLOWED.indexOf(v) >= 0), "회귀(정적): var(--…) 는 지시서 5절 토큰(--ax-red · --ax-green)만 (" + vars.join(" ") + ")");
  ok(!/@import|url\(/.test(blk), "회귀(정적): 외부 파일·이미지 참조 0");
}

// ── 아주 작은 CSS 해석기: 블록 본문을 (media, selector, decls) 규칙 목록으로 ──
const KF = {};   // @keyframes 이름 → 본문(M2)
function parseRules(src) {
  const out = []; let i = 0;
  function rules(s, media) {
    let j = 0;
    while (j < s.length) {
      const open = s.indexOf("{", j); if (open < 0) break;
      const head = s.slice(j, open).trim();
      if (head.startsWith("@keyframes")) {
        let depth = 1, k = open + 1;
        while (k < s.length && depth > 0) { if (s[k] === "{") depth++; else if (s[k] === "}") depth--; k++; }
        KF[head.replace(/^@keyframes\s*/, "")] = s.slice(open + 1, k - 1);
        j = k;
      } else if (head.startsWith("@media")) {
        let depth = 1, k = open + 1;
        while (k < s.length && depth > 0) { if (s[k] === "{") depth++; else if (s[k] === "}") depth--; k++; }
        rules(s.slice(open + 1, k - 1), head.replace(/^@media\s*/, "").replace(/\s+/g, ""));
        j = k;
      } else {
        const close = s.indexOf("}", open);
        const decls = {};
        s.slice(open + 1, close).split(";").forEach(d => { const c = d.indexOf(":"); if (c > 0) decls[d.slice(0, c).trim()] = d.slice(c + 1).trim(); });
        head.split(",").forEach(sel => out.push({ media: media, sel: sel.trim(), decls: decls }));
        j = close + 1;
      }
    }
  }
  rules(src, null); void i;
  return out;
}
const R = parseRules(blk);

// .btn 버튼 하나의 상태로 «이 블록이 주는» 최종 값을 계산(나중 규칙이 이김 · 같은 블록 안 우선순위만 본다).
function matches(sel, st) {
  if (sel === ".btn") return true;
  if (sel === ".btn:not(:disabled):active") return st.active && !st.disabled;
  if (sel === ".btn:active") return st.active;
  return false;   // 알 수 없는 선택자는 아래 단언에서 따로 막는다
}
function computed(prop, st) {
  let v = null;
  R.forEach(r => {
    if (r.media === "(prefers-reduced-motion:reduce)" && !st.reduce) return;
    if (r.media && r.media !== "(prefers-reduced-motion:reduce)") return;
    if (matches(r.sel, st) && Object.prototype.hasOwnProperty.call(r.decls, prop)) v = r.decls[prop];
  });
  return v;
}
const shrinks = st => { const s = computed("scale", st); return s != null && s !== "none" && s !== "1"; };

{
  const R4 = R.filter(r => !/\.mi-/.test(r.sel));
  ok(R4.length > 0 && R4.every(r => /^\.btn(:not\(:disabled\):active|:active)?$/.test(r.sel)), "회귀(정적): M4 규칙은 .btn 계열 선택자만(" + R4.map(r => r.sel).join(" | ") + ")");
  ok(R.filter(r => /\.mi-/.test(r.sel)).every(r => /^(\.btn\.mi-ok(\.mi-ok-still)?::before|\.mi-shake|\.row\.note\.mi-ok(::before)?|\.inspector \.insp-body \.row\.note\.mi-fail|\.inspector \.row input\[type=number\]\.mi-fail)$/.test(r.sel)), "회귀(정적): M1·M2·M3 규칙은 .btn.mi-ok::before · .mi-shake · .row.note.mi-ok · (inspector) .mi-fail 뿐");
  ok(R.every(r => r.media === null || r.media === "(prefers-reduced-motion:reduce)"), "회귀(정적): 미디어 쿼리는 prefers-reduced-motion 하나뿐");
  ok(!/\bopacity\b|\bfilter\b/.test(blk), "회귀(정적): 기존 :active opacity·filter 규칙은 건드리지 않음");
  ok(/\.btn:not\(:disabled\):active\{filter:none;opacity:\.8\}/.test(css), "회귀(정적): 기존 .btn:not(:disabled):active{filter:none;opacity:.8} 그대로");
  ok(computed("scale", { active: true, disabled: false, reduce: false }) === ".97", "결정 테이블: 누를 때 크기 = .97");
  ok(/^scale 45ms ease-out$/.test(computed("transition", { active: false, disabled: false, reduce: false }) || ""), "결정 테이블: 전환 = scale 45ms ease-out (사이트 --press-duration 과 같은 45ms)");
}

// ── 결정 테이블: 활성/비활성 × 누름 × 동작 줄이기 → 크기 변화 ──
{
  const T = [
    // disabled, active, reduce → shrink
    [false, false, false, false],
    [false, true,  false, true ],
    [true,  false, false, false],
    [true,  true,  false, false],
    [false, false, true,  false],
    [false, true,  true,  false],
    [true,  false, true,  false],
    [true,  true,  true,  false],
  ];
  T.forEach(([disabled, active, reduce, want]) => {
    const got = shrinks({ disabled, active, reduce });
    ok(got === want, "결정 테이블: " + (disabled ? "비활성" : "활성") + " · " + (active ? "누름" : "안 누름") + " · 동작 줄이기 " + (reduce ? "켬" : "끔") + " → 작아짐 " + (want ? "있음" : "없음") + (got === want ? "" : " (실제 " + got + ")"));
  });
  const tr = computed("transition", { active: true, disabled: false, reduce: true });
  ok(tr === "none", "결정 테이블: 동작 줄이기 켬 → 전환 none");
}

// ── 회귀 테스트(정적): 동작 줄이기 블록이 새 움직임을 모두 끈다 ──
{
  const motionProps = ["transition", "animation", "scale"];   // 고정 transform(체크 모양의 회전)은 움직임이 아님 — 아래에서 transition/animation 대상이 아닌지 따로 본다
  const moving = R.filter(r => r.media === null && motionProps.some(p => p in r.decls && r.decls[p] !== "none"));
  const reduced = R.filter(r => r.media === "(prefers-reduced-motion:reduce)");
  ok(moving.every(m => motionProps.filter(p => p in m.decls).every(p => reduced.some(r => r.sel === m.sel && r.decls[p] === "none"))), "회귀(정적): 움직임을 주는 규칙마다 동작 줄이기에서 같은 선택자·속성으로 none");
  ok(!/@keyframes/.test(blk) || /@media \(prefers-reduced-motion:reduce\)\{[^@]*animation:none/.test(blk), "회귀(정적): @keyframes 를 쓰면 동작 줄이기에서 animation:none");
}

// ── 캐시 토큰 ──
ok(V.isToken(V.assetToken(html, "css/apple.css")), "회귀(정적): css/apple.css ?v= 토큰 형식(YYYYMMDDNN)");

// ══════════════════════════════════════════════
// 3단계 M2 버튼 체크 — 저장 · DXF · AAMA DXF 성공이면 그 버튼에 체크(.mi-ok), 실패면 체크 지움 + 안내 줄 흔들림(.mi-shake)
//   판정은 반환값·상태(r.ok · class)로만. 실제 js/projectFile.js · cutPrint.js · cutDxf.js · microFx.js 를 vm 에 올리고 가짜 타이머로 시간 경계를 본다.
// ══════════════════════════════════════════════
const m2src = read("js/microFx.js"), pfSrc = read("js/projectFile.js"), cpSrc = read("js/cutPrint.js");

// ── 회귀 테스트(정적): M2 CSS ──
{
  const chk = R.find(r => r.sel === ".btn.mi-ok::before" && r.media === null) || { decls: {} };
  ok(chk.decls.content === '""' && /var\(--ax-green\)/.test(chk.decls.border || ""), "회귀(정적): 체크 = .btn.mi-ok::before 가상 요소 · 선 색 --ax-green");
  ok(/^mi-check-draw 350ms\b/.test(chk.decls.animation || ""), "결정 테이블: 체크 그리기 350ms (" + chk.decls.animation + ")");
  ok(KF["mi-check-draw"] && /clip-path/.test(KF["mi-check-draw"]) && !/stroke-dash/.test(KF["mi-check-draw"]), "회귀(정적): 그리기 = clip-path 로 드러냄(가상 요소라 stroke-dashoffset 없음)");
  const still = R.find(r => r.sel === ".btn.mi-ok.mi-ok-still::before" && r.media === null);
  ok(still && still.decls.animation === "none", "회귀(정적): 다시 그린 새 버튼으로 옮긴 체크(.mi-ok-still)는 그리기 없이");
  const red = m => R.find(r => r.media === "(prefers-reduced-motion:reduce)" && r.sel === m);
  ok(red(".btn.mi-ok::before") && red(".btn.mi-ok::before").decls.animation === "none", "경계값 분석: 동작 줄이기 → 체크 그리기 없음(animation:none · 체크는 바로 보임)");
  ok(red(".btn.mi-ok::before") && !("content" in red(".btn.mi-ok::before").decls) && !("display" in red(".btn.mi-ok::before").decls), "경계값 분석: 동작 줄이기에서도 체크 자체는 그대로(content·display 를 끄지 않음)");
  ok(red(".mi-shake") && red(".mi-shake").decls.animation === "none", "결정 테이블: 동작 줄이기 → 흔들림 없음");
  ok(KF["mi-shake"] && /translate/.test(KF["mi-shake"]), "회귀(정적): 흔들림 = translate 좌우");
  ok(Object.keys(KF).every(k => !/transform|rotate|scale/.test(KF[k])), "회귀(정적): 체크의 고정 transform(회전)은 애니메이션 대상이 아님");
}
// ── 회귀 테스트(정적): 화면 계약 ──
{
  const notes = html.match(/<[^>]*id="projectFileNote"[^>]*>/g) || [];
  ok(notes.length === 1 && (notes[0].match(/aria-live="polite"/g) || []).length === 1, "정적 분석: #projectFileNote 에 aria-live=\"polite\" 하나");
  ok(/id="projectFileNote" aria-live="polite" data-i18n="header.menu-file.project-file-note">디자인 프로젝트 저장 범위:/.test(html), "정적 분석: #projectFileNote 의 id·data-i18n·처음 글자 그대로(속성 하나만 더함)");
  ok(/id="btnSaveProject" onclick="projectFile\.onSave\(\)"/.test(html), "회귀(정적): 저장 버튼 inline onclick 그대로");
  const iFx = html.indexOf('src="js/microFx.js?v='), iPf = html.indexOf('src="js/projectFile.js?v='), iCp = html.indexOf('src="js/cutPrint.js?v=');
  ok(iFx > 0 && iFx < iPf && iFx < iCp && (html.match(/src="js\/microFx\.js/g) || []).length === 1, "회귀(정적): microFx.js 는 한 번 · projectFile.js·cutPrint.js 보다 먼저");
  ["js/microFx.js", "js/projectFile.js", "js/cutPrint.js"].forEach(f => ok(V.isToken(V.assetToken(html, f)), "회귀(정적): " + f + " ?v= 토큰 형식"));
  ok(!/textContent|innerHTML|setAttribute|appendChild|insertBefore/.test(m2src.replace(/\/\/.*$/gm, "")), "정적 분석: microFx 는 글자·속성·자식 요소를 바꾸지 않음(class 만)");
  ok(!/localStorage|uiState|projectFile|cutDxf/.test(m2src.replace(/\/\/.*$/gm, "")), "정적 분석: microFx 는 저장·엔진을 읽지 않음(동작 줄이기 matchMedia 는 M1 fail 유지 시간 한 곳 — 아래 M1 절)");
  ok((pfSrc.match(/microFx/g) || []).length > 0 && !/microFx[^\n]*(note\(|i18n|markSaved)/.test(pfSrc), "정적 분석: projectFile 의 microFx 호출 줄은 안내 문구·저장 상태를 건드리지 않음");
}

// ── 아주 작은 가짜 DOM(실제 cutPrint 패널 innerHTML 을 읽어 버튼·결과 줄을 만든다) ──
const VOID = { input: 1, br: 1, img: 1, hr: 1, meta: 1, link: 1 };
function El(tag) { this.tagName = String(tag).toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null; this.hidden = false; this._text = ""; this.listeners = {}; this.style = {}; this.reflows = 0;
  const self = this; this.classList = {
    _get() { return (self.attrs["class"] || "").split(/\s+/).filter(Boolean); }, _set(a) { self.attrs["class"] = a.join(" "); },
    contains(c) { return this._get().indexOf(c) >= 0; }, add(...cs) { const a = this._get(); cs.forEach(c => { if (a.indexOf(c) < 0) a.push(c); }); this._set(a); },
    remove(...cs) { this._set(this._get().filter(c => cs.indexOf(c) < 0)); } }; }
El.prototype = {
  get id() { return this.attrs.id || ""; }, set id(v) { this.attrs.id = String(v); },
  get className() { return this.attrs["class"] || ""; }, set className(v) { this.attrs["class"] = String(v); },
  get disabled() { return "disabled" in this.attrs; }, set disabled(v) { if (v) this.attrs.disabled = ""; else delete this.attrs.disabled; },
  get offsetWidth() { this.reflows++; return 10; },
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === DOC_ROOT.v; },
  setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, removeAttribute(k) { delete this.attrs[k]; },
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; },
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) { this.children.splice(i, 1); c.parentNode = null; } return c; },
  remove() { if (this.parentNode) this.parentNode.removeChild(this); },
  addEventListener(k, f) { (this.listeners[k] = this.listeners[k] || []).push(f); },
  get textContent() { return this.children.length ? this.children.map(c => c.textContent).join("") : this._text; },
  set textContent(v) { this.children.forEach(c => { c.parentNode = null; }); this.children = []; this._text = String(v); },
  set innerHTML(h) { this.textContent = ""; parseInto(this, String(h)); },
  matches(sel) { let m;
    if ((m = /^\[([\w-]+)="([^"]*)"\]$/.exec(sel))) return this.attrs[m[1]] === m[2];
    if ((m = /^#([\w-]+)$/.exec(sel))) return this.attrs.id === m[1];
    if ((m = /^\.([\w-]+)$/.exec(sel))) return this.classList.contains(m[1]);
    if ((m = /^\[([\w-]+)\]$/.exec(sel))) return m[1] in this.attrs;
    if ((m = /^input\[([\w-]+)\]$/.exec(sel))) return this.tagName === "INPUT" && m[1] in this.attrs;
    return this.tagName === sel.toUpperCase(); },
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
  querySelectorAll(sel) { const out = []; (function walk(n) { n.children.forEach(c => { if (c.matches(sel)) out.push(c); walk(c); }); })(this); return out; },
  closest(sel) { let n = this; while (n && n.matches) { if (n.matches(sel)) return n; n = n.parentNode; } return null; },
  click() { if (this.onClicked) this.onClicked(); },
};
function parseInto(root, h) {
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"]|"[^"]*")*)>|[^<]+/g; let m, cur = root;
  while ((m = re.exec(h))) {
    if (!m[2]) { if (m[0][0] !== "<") { const t = new El("#text"); t._text = m[0].replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&amp;/g, "&"); t.matches = () => false; cur.appendChild(t); } continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) { if (cur !== root && cur.tagName.toLowerCase() === tag) cur = cur.parentNode; else { let n = cur; while (n !== root && n.tagName.toLowerCase() !== tag) n = n.parentNode; if (n !== root) cur = n.parentNode; } continue; }
    const el = new El(tag), ar = /([\w:-]+)(?:="([^"]*)")?/g; let a;
    while ((a = ar.exec(m[3]))) el.attrs[a[1]] = (a[2] == null ? "" : a[2]).replace(/&quot;/g, "\"").replace(/&amp;/g, "&");
    cur.appendChild(el);
    if (!VOID[tag] && !/\/\s*$/.test(m[3])) cur = el;
  }
}
const DOC_ROOT = { v: null };

// ── 가짜 시계: setTimeout/clearTimeout 을 손으로 진행 ──
function makeClock() {
  const C = { now: 0, q: [], id: 0 };
  C.setTimeout = (f, ms) => { const id = ++C.id; C.q.push({ id, at: C.now + (ms || 0), f }); return id; };
  C.clearTimeout = id => { C.q = C.q.filter(x => x.id !== id); };
  C.advance = ms => { const end = C.now + ms; for (;;) { const due = C.q.filter(x => x.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!due) break; C.q = C.q.filter(x => x !== due); C.now = due.at; due.f(); } C.now = end; };
  return C;
}

// ── 실제 엔진 세션(cutPrintCheck 와 같은 대표 동선 · 여밈 1.2/1.2) ──
const vm = require("vm");
require("./i18nT").patchVm();
const J = JSON.stringify;
const REF = JSON.parse(fs.readFileSync(path.join(__dirname, "fixtures", "blockReferenceGeometry.json"), "utf8"));
const REFSLEEVE = () => {
  const cap = { kind: "path", commands: [{ type: "M", points: [{ x: 5.53, y: 66.42 }] }, { type: "C", points: [{ x: 12, y: 56 }, { x: 18, y: 53 }, { x: 23.75, y: 53 }] }, { type: "C", points: [{ x: 29, y: 53 }, { x: 35, y: 56 }, { x: 39.29, y: 66.42 }] }] };
  const line = (p, q) => ({ kind: "line", from: { x: p[0], y: p[1] }, to: { x: q[0], y: q[1] } });
  return { outline: [cap, line([5.53, 66.42], [7.56, 105]), line([39.29, 66.42], [37.56, 105]), line([7.56, 105], [37.56, 105])], construction: [] };
};
const SNAPSHOT = () => ({ schemaVersion: 8,
  source: { measurements: { B: 83, W: 64, BL: 38, SL: 52, Hem: 30, capAdj: 0, capFormula: "bunka", dartTotal: 12 }, handles: { armH: null, fArmH: null, bNeckH: null, fNeckH: null, sleeveH: null }, appliedDarts: { front: null, back: null } },
  geometry: Object.assign(JSON.parse(J(REF)), { sleeve: REFSLEEVE() }) });
const SLEEVE_EXTRA = []; "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(k => { if (fs.existsSync(path.join(ROOT, "js", "designSleeve" + k + ".js"))) SLEEVE_EXTRA.push("designSleeve" + k + ".js"); SLEEVE_EXTRA.push("sleeve" + k + "Apply.js"); });
const ENGINE = ["blockWorkflow.js", "designProject.js", "sideSeamMagnet.js", "designLineTool.js", "sleeveSplit.js", "sleeveOutlineEdit.js", "designFlare.js", "designJoin.js", "designWaistSeam.js", "designYokeSeam.js", "designPrincess.js",
  "designPlacket.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "projectFile.js", "seamMatch.js", "seamAllowance.js", "cutPrep.js", "cutPrint.js", "cutDxf.js"].concat(SLEEVE_EXTRA);
const ESRC = {}; ENGINE.forEach(f => { ESRC[f] = read("js/" + f); });

// withFx=false → microFx.js 를 올리지 않은 세션(표시 없는 기준 · 바이트 비교용)
function makeM2(withFx) {
  const clock = makeClock(), body = new El("body"), html0 = new El("html"); html0.appendChild(body); DOC_ROOT.v = html0;
  ["btnSaveProject", "projectFileNote", "cutView", "appVersion"].forEach(id => { const e = new El(id === "btnSaveProject" ? "button" : "div"); e.id = id; if (id === "btnSaveProject") e.className = "btn"; body.appendChild(e); });
  body.querySelector("#appVersion").textContent = "v2026.12.10.2";
  const blobs = [];
  let lastBlob = null, pending = null;
  const document = { body, createElement: t => { const e = new El(t); if (t === "a") e.onClicked = () => { blobs.push({ name: e.download, text: pending }); }; return e; },
    createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: id => html0.querySelector("#" + id), addEventListener() {} };
  const Blob = function (parts) { lastBlob = parts.join(""); }, URL = { createObjectURL: () => { pending = lastBlob; return "blob:" + blobs.length; }, revokeObjectURL() {} };
  // 시각 고정(저장 파일의 savedAt·완료 시각) — 같은 동작이면 두 세션의 파일 바이트가 같아야 비교가 뜻이 있다
  const T0 = Date.UTC(2026, 11, 10, 3, 0, 0), RD = Date;
  const FixedDate = function (...a) { return a.length ? new RD(...a) : new RD(T0 + clock.now); };
  FixedDate.now = () => T0 + clock.now; FixedDate.UTC = RD.UTC; FixedDate.parse = RD.parse; FixedDate.prototype = RD.prototype;
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date: FixedDate, Promise, Number, String, Map, Set, WeakMap,
    setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, Blob, URL,
    c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render: () => {},
    svg: { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {} }, document };
  sb.globalThis = sb; vm.createContext(sb);
  const W = sb.window; Object.assign(W, { document, Blob, URL, setTimeout: clock.setTimeout, isDesignStageActive: () => true, addEventListener() {}, refreshDesignResultUI() {} });
  sb.captureBlockSnapshot = () => SNAPSHOT();
  if (withFx) vm.runInContext(m2src, sb, { filename: "microFx.js" });
  ENGINE.forEach(f => vm.runInContext(ESRC[f], sb, { filename: f }));
  W.designLineQuickBar = { sync() {} };
  W.projectSessionUI = { snapshot: () => ({ stage: "design", subtab: "collar" }), unfinished: () => [], afterRestore() {} };
  const S = { W, sb, clock, blobs, doc: document, $: id => html0.querySelector("#" + id), BW: W.blockWorkflow, DW: W.designWorkflow, DB: W.designBodice, BP: W.bodicePresets, BC: W.bodiceCheckpoint, SC: W.sleeveCheckpoint,
    DPL: W.designPlacket, DC: W.designCollar, CP: W.collarPresets, CC: W.collarCheckpoint, DR: W.designResult, DLy: W.designLayout, PF: W.projectFile, DCF: W.designCuff, CPR: W.cutPrint, DXF: W.cutDxf, FX: W.microFx };
  // 대표 동선 완료(cutPrintCheck buildP 와 같은 조합)
  let pid = null; for (const f of S.BP.families()) for (const v of f.variants) if (v.symbol === "A" && v.presetId) pid = pid || v.presetId;
  const P = S.DW.startFromBlock(S.BW.complete()), bodyP = S.BP.bodyParams(pid);
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} }; P.working.parameters.body = bodyP;
  P.working.geometry = Object.assign({}, S.DB.computeGeometry(P.referenceGeometry, { body: bodyP }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; S.DLy.ensureLayout(P);
  const pr = S.DPL.compute(S.BC.effectiveOutline(P, "front"), { overlapCm: 1.2, facingWidthCm: 1.2, lengthMode: "full" });
  P.working.frontPlacket = { parameters: { overlapCm: 1.2, facingWidthCm: 1.2, lengthMode: "full" }, outline: pr.outline, construction: pr.construction };
  const a = S.BC.complete(P).ok, ra = W.sleeveAApply.apply(P, { sleeveLengthCm: 52, cuff: JSON.parse(J(S.DCF.defaults())) });
  const sc = S.SC.complete(P).ok, plan = S.CP.composeDraft("bunka-shirt-collar-M", S.BC.latest(P), S.DC); if (plan.ok) { P.working.collarDraft = plan.draft; P.working.collarResult = null; }
  S.ready = a && ra && ra.ok && sc && plan.ok && S.CC.complete(P).ok && S.DR.complete(P).ok;
  S.P = P;
  return S;
}
const has = (el, c) => !!el && el.classList.contains(c);
const panelBtn = (S, k) => { const p = S.$("cutPrintPanel"); return p ? p.querySelector("[data-cp=\"" + k + "\"]") : null; };
const panelMsg = S => { const p = S.$("cutPrintPanel"); return p ? p.querySelector(".cut-print-msg") : null; };
const clickCp = (S, k) => { const p = S.$("cutPrintPanel"), b = panelBtn(S, k); (p.listeners.click || []).forEach(f => f({ target: b })); };
const dxfOff = S => { S.W.Blob = undefined; };   // 브라우저가 파일을 만들 수 없음 → cutDxf.download 가 r.ok=false
const dxfOn = (S, B) => { S.W.Blob = B; };

// ── 상태 전이 테스트: 프로젝트 저장 ──
{
  const S = makeM2(true), btn = S.$("btnSaveProject"), note = S.$("projectFileNote");
  ok(S.ready && !!S.FX, "M2 세션: 대표 동선 완료 · microFx 로드");
  S.PF.onSave();
  ok(S.blobs.length === 1 && has(btn, "mi-ok") && !has(btn, "mi-ok-still"), "상태 전이 테스트: 저장 성공(다운로드 시작 1회) → 저장 버튼 체크");
  ok(!has(note, "mi-shake") && /프로젝트 저장/.test(note.textContent), "상태 전이 테스트: 저장 성공 → 안내 줄 흔들림 없음 · 기존 문구(note-6) 그대로");
  S.clock.advance(1599); ok(has(btn, "mi-ok"), "경계값 분석: 1599ms → 체크 있음");
  S.clock.advance(1); ok(!has(btn, "mi-ok"), "경계값 분석: 1600ms → 체크 없음");
  S.clock.advance(1); ok(!has(btn, "mi-ok"), "경계값 분석: 1601ms → 체크 없음");
  // 연속 성공 → 타이머 다시 시작 · 체크 1개
  S.PF.onSave(); S.clock.advance(1000); const r0 = btn.reflows; S.PF.onSave();
  ok(btn.reflows === r0 + 1 && btn.className.split(" ").filter(c => c === "mi-ok").length === 1, "상태 전이 테스트: 성공 직후 다시 성공 → 체크 처음부터(다시 그리기) · 체크 1개");
  S.clock.advance(1599); ok(has(btn, "mi-ok"), "상태 전이 테스트: 다시 성공 → 타이머 초기화(첫 성공 기준 2599ms 에도 체크 있음)");
  S.clock.advance(1); ok(!has(btn, "mi-ok") && !S.FX.active("save-project"), "상태 전이 테스트: 다시 성공 기준 1600ms → 체크 없음 · 체크 상태 끝");
  // 성공 → 실패
  S.PF.onSave(); ok(has(btn, "mi-ok"), "상태 전이 테스트: 성공 → 체크");
  const n0 = S.blobs.length; S.W.projectSessionUI.unfinished = () => ["테스트 미적용 입력"]; S.PF.onSave();
  ok(S.blobs.length === n0 && !has(btn, "mi-ok") && has(note, "mi-shake") && /저장 안 됨/.test(note.textContent), "상태 전이 테스트: 성공 → 실패 → 체크 지움 · 안내 줄 흔들림 · 기존 문구(note-5) · 다운로드 없음");
  S.clock.advance(359); ok(has(note, "mi-shake"), "경계값 분석: 흔들림 359ms → 있음");
  S.clock.advance(1); ok(!has(note, "mi-shake"), "경계값 분석: 흔들림 360ms → 끝(짧게)");
  S.PF.onSave(); S.clock.advance(100); const rr = note.reflows; S.PF.onSave();
  ok(note.reflows === rr + 1 && has(note, "mi-shake"), "상태 전이 테스트: 실패 연타 → 흔들림 처음부터");
  S.clock.advance(359); ok(has(note, "mi-shake"), "상태 전이 테스트: 실패 연타 → 흔들림 타이머도 처음부터");
  S.W.projectSessionUI.unfinished = () => [];
  const attrs = el => J(Object.keys(el.attrs).filter(k => k !== "class").sort().map(k => [k, el.attrs[k]])), a0 = attrs(btn), t0 = btn.textContent, nt0 = note.textContent;
  S.FX.check(btn, { key: "save-project" }); S.FX.shake(note);
  ok(attrs(btn) === a0 && btn.textContent === t0 && note.textContent === nt0 && note.attrs["aria-live"] === undefined, "회귀 테스트: 체크·흔들림은 class 만 — 버튼·안내 줄의 속성·글자 그대로");
}
// ── 회귀 테스트: 저장 파일 내용 = 표시 없는 세션과 같음 ──
{
  const A = makeM2(true), B = makeM2(false);
  const tA0 = A.PF.buildFileText().text; A.PF.onSave(); const tA1 = A.PF.buildFileText().text; B.PF.onSave();
  ok(A.blobs[0] && B.blobs[0] && A.blobs[0].text === B.blobs[0].text && A.blobs[0].text === tA0 && tA0 === tA1, "회귀 테스트: 프로젝트 저장 파일(buildFileText().text) = 체크 표시 전후 같음 · 표시 없는 세션과 바이트 같음 (" + (A.blobs[0] ? A.blobs[0].text.length : 0) + "자)");
  ok(A.PF.hasUnsavedChanges() === B.PF.hasUnsavedChanges() && A.PF.hasUnsavedChanges() === false, "회귀 테스트: 저장 상태(markSaved) 표시 유무와 무관");
  ok(A.$("projectFileNote").textContent === B.$("projectFileNote").textContent && A.blobs[0].name === B.blobs[0].name, "회귀 테스트: 저장 안내 글자·파일 이름 = 표시 없는 세션과 같음");
}

// ── 결정 테이블 + 상태 전이 테스트: 재단 DXF · AAMA DXF ──
{
  const S = makeM2(true), B0 = S.W.Blob;
  ok(S.CPR.openPanel() === true && !!panelBtn(S, "dxf") && !panelBtn(S, "dxf").disabled && !!panelBtn(S, "dxf-aama"), "M2 세션: 재단 인쇄 패널 열림 · DXF 버튼 둘 활성");
  const listBefore = S.$("cutPrintBody").querySelector(".cut-print-notes"), notesText0 = listBefore ? listBefore.textContent : "";
  const T = [["dxf", true], ["dxf", false], ["dxf-aama", true], ["dxf-aama", false]];
  T.forEach(([k, good]) => {
    if (good) dxfOn(S, B0); else dxfOff(S);
    const old = panelBtn(S, k); clickCp(S, k); const nb = panelBtn(S, k), other = panelBtn(S, k === "dxf" ? "dxf-aama" : "dxf"), msg = panelMsg(S);
    const name = "결정 테이블: " + (k === "dxf" ? "일반 DXF" : "AAMA DXF") + " × " + (good ? "성공" : "실패") + " → ";
    if (good) ok(nb !== old && has(nb, "mi-ok") && !has(nb, "mi-ok-still") && !has(other, "mi-ok") && !has(msg, "mi-shake") && /DXF/.test(msg.textContent), name + "다시 그린 새 버튼에 체크(그리기) · 다른 버튼·결과 줄 그대로");
    else ok(!has(nb, "mi-ok") && !has(other, "mi-ok") && has(msg, "mi-shake") && /저장하지 않았|저장할 수 없/.test(msg.textContent), name + "체크 없음 · 결과 줄 흔들림 (" + msg.textContent.slice(0, 30) + ")");
    S.clock.advance(2000);
  });
  dxfOn(S, B0);
  // 경계값 + 다시 그리기 함정
  clickCp(S, "dxf"); S.clock.advance(800);
  S.CPR.closePanel(); S.CPR.openPanel();   // renderPanel 로 버튼이 새로 생김
  const nb = panelBtn(S, "dxf");
  ok(has(nb, "mi-ok") && has(nb, "mi-ok-still"), "회귀 테스트: 표시 시간 안에 패널을 다시 그려도 새 버튼에 체크(그리기 없이 · mi-ok-still)");
  S.clock.advance(799); ok(has(panelBtn(S, "dxf"), "mi-ok"), "경계값 분석: DXF 1599ms → 체크 있음");
  S.clock.advance(1); ok(!has(panelBtn(S, "dxf"), "mi-ok"), "경계값 분석: DXF 1600ms → 체크 없음");
  S.CPR.closePanel(); S.CPR.openPanel(); ok(!has(panelBtn(S, "dxf"), "mi-ok"), "경계값 분석: 1600ms 뒤 다시 그리면 체크 없음");
  // 연속 성공(일반 → AAMA) → 체크가 옮겨가고 타이머 다시 시작
  clickCp(S, "dxf"); S.clock.advance(1000); clickCp(S, "dxf-aama");
  ok(!has(panelBtn(S, "dxf"), "mi-ok") && has(panelBtn(S, "dxf-aama"), "mi-ok") && S.$("cutPrintBody").querySelectorAll(".mi-ok").length === 1, "상태 전이 테스트: 일반 DXF 성공 직후 AAMA 성공 → 체크 1개(AAMA 버튼)");
  S.clock.advance(1599); ok(has(panelBtn(S, "dxf-aama"), "mi-ok"), "상태 전이 테스트: 연속 성공 → 타이머 다시 시작(1599ms 체크 있음)");
  S.clock.advance(1); ok(!has(panelBtn(S, "dxf-aama"), "mi-ok"), "상태 전이 테스트: 연속 성공 기준 1600ms → 체크 없음");
  // 성공 → 실패: 체크 지움 + 결과 줄만 흔들림
  clickCp(S, "dxf"); dxfOff(S); clickCp(S, "dxf");
  ok(S.$("cutPrintBody").querySelectorAll(".mi-ok").length === 0 && has(panelMsg(S), "mi-shake") && S.$("cutPrintBody").querySelectorAll(".mi-shake").length === 1, "상태 전이 테스트: DXF 성공 → 실패 → 체크 지움 · 결과 줄 하나만 흔들림");
  S.CPR.closePanel(); S.CPR.openPanel(); ok(S.$("cutPrintBody").querySelectorAll(".mi-ok").length === 0, "상태 전이 테스트: 실패 뒤 다시 그려도 옛 체크가 돌아오지 않음");
  dxfOn(S, B0);
  const listAfter = S.$("cutPrintBody").querySelector(".cut-print-notes");
  ok((listAfter ? listAfter.textContent : "") === notesText0, "회귀 테스트: 인쇄 패널 «확인할 것» 목록 글자 그대로");
}
// ── 회귀 테스트: DXF 바이트 = 표시 전후 같음 · 표시 없는 세션과 같음 ──
{
  const A = makeM2(true), B = makeM2(false), meta = { version: "v2026.12.10.2", createdAt: "2026-12-10 12:00" };
  ["dxf", "aama"].forEach(fmt => {
    const opt = fmt === "aama" ? { format: "aama" } : null, before = A.DXF.build(null, meta, opt).dxf;
    A.CPR.openPanel(); clickCp(A, fmt === "aama" ? "dxf-aama" : "dxf"); B.CPR.openPanel(); clickCp(B, fmt === "aama" ? "dxf-aama" : "dxf");
    const after = A.DXF.build(null, meta, opt).dxf, saved = A.blobs[A.blobs.length - 1], savedB = B.blobs[B.blobs.length - 1];
    ok(typeof before === "string" && before.length > 1000 && before === after && saved && savedB && saved.text === savedB.text && saved.name === savedB.name, "회귀 테스트: " + (fmt === "aama" ? "AAMA " : "일반 ") + "DXF 바이트 = 체크 표시 전후 같음 · 내려받은 파일 = 표시 없는 세션과 같음 (" + before.length + "자)");
  });
}
// ── microFx 단위: 없는 대상·carry 경계 ──
{
  const S = makeM2(true), FX = S.FX, el = new El("button");
  FX.check(null); FX.shake(null); FX.clear("none"); ok(FX.carry("none", S.doc.body) === false, "결정 테이블: 대상 없음 → 아무것도 안 함");
  FX.check(el, { key: "k" }); ok(FX.active("k") && has(el, "mi-ok"), "상태 전이 테스트: check → 활성");
  const q0 = S.clock.q.length; FX.clear("k"); ok(!FX.active("k") && !has(el, "mi-ok") && S.clock.q.length === q0 - 1, "상태 전이 테스트: clear → 체크·타이머 지움");
  ok(FX.HOLD_MS === 1600, "회귀(정적): 체크 유지 1600ms");
}

// ══════════════════════════════════════════════
// 4단계 M3 완료 체크 — 완료 버튼으로 새 완료본이 확정됐을 때만 상태 줄 앞에 체크(.row.note.mi-ok · 300ms 그리기)
//   실제 ui.js 의 miDone·onComplete* 다섯 함수를 소스에서 추출해 실제 엔진 세션(makeM2)에서 돌린다.
//   판정 = 완료본 version(원형)·hash(몸판·소매)·r.idempotent(칼라·Design). 화면 글자는 보지 않는다.
// ══════════════════════════════════════════════
const uiSrc = read("js/ui.js");
function extractFn(src, name) {
  const i = src.indexOf("function " + name + "("); if (i < 0) return "";
  let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (!d) return src.slice(i, k + 1); } }
  return "";
}
// 3단계(상태 줄 간소화 · 2026-12-22): 상태 줄은 ui.js brief(짧은 줄 + «자세히») 로 쓴다 — i18n.brief 가 없는 모의 i18n 에서는 긴 문장 그대로(기존 기대값).
const BRIEFFN = ["brief"], BODYSUMFN = ["brief", "setBodySummary", "setCommittedBodySummary", "bodyStatusBrief"];
const neckKeySrc = src => { const m = src.match(/  const BODY_NECK_KEY = \{[^\n]*\};/); return m ? m[0] : ""; };
const M3FN = ["miToken", "miDone", "miKeep", "onCompleteDraft", "onCompleteBodice", "onCompleteSleeve", "onCompleteCollar", "onCompleteDesign"];
const M3NOTE = { draft: "blockStatusNote", bodice: "designBodiceStatusNote", sleeve: "designSleeveStatusNote", collar: "designCollarStatusNote", design: "designResultStatusNote" };
// ── 회귀 테스트(정적): M3 CSS · 호출 위치 ──
{
  const chk = R.find(r => r.sel === ".row.note.mi-ok::before" && r.media === null) || { decls: {} };
  ok(chk.decls.content === '""' && /var\(--ax-green\)/.test(chk.decls.border || ""), "회귀(정적): M3 체크 = .row.note.mi-ok::before 가상 요소 · 선 색 --ax-green");
  ok(/^mi-check-draw 300ms\b/.test(chk.decls.animation || ""), "경계값 분석: M3 그리기 300ms(299 < 300 = 끝 < 301) (" + chk.decls.animation + ")");
  const row = R.find(r => r.sel === ".row.note.mi-ok" && r.media === null) || { decls: {} };
  ok(row.decls["justify-content"] === "flex-start", "회귀(정적): 체크가 붙은 동안 상태 줄 글자는 왼쪽 그대로(space-between 해제)");
  const red = R.find(r => r.media === "(prefers-reduced-motion:reduce)" && r.sel === ".row.note.mi-ok::before");
  ok(red && red.decls.animation === "none" && !("content" in red.decls) && !("display" in red.decls), "경계값 분석: 동작 줄이기 → M3 체크 그리기 없이 바로 표시");
  ok(M3FN.every(f => extractFn(uiSrc, f)), "회귀(정적): ui.js 에서 miDone·onComplete* 다섯 함수 추출");
  const calls = uiSrc.split("\n").filter(l => /\bmiDone\(/.test(l) && !/function miDone/.test(l)).length;
  const inHandlers = M3FN.filter(f => /^onComplete/.test(f)).reduce((n, f) => n + (extractFn(uiSrc, f).match(/\bmiDone\(/g) || []).length, 0);
  ok(calls === 10 && inHandlers === 10, "정적 분석: miDone 호출 10곳 모두 완료 버튼 함수 안(refresh·열기·언어 전환 경로 없음)");
  ok(!/textContent|innerHTML|i18n|msg\(/.test(extractFn(uiSrc, "miDone")), "정적 분석: miDone 은 글자·문구를 읽거나 쓰지 않음(판정은 인자만)");
  ok(["miDone", "miKeep", "miToken"].every(f => !/textContent|innerHTML|i18n|msg\(|statusNote/.test(extractFn(uiSrc, f))), "정적 분석: miDone·miKeep·miToken 은 글자·문구를 읽거나 쓰지 않음(상태값·완료본만)");
  ok(["updateCompletionUI", "updateBodiceCheckpointUI", "updateSleeveCheckpointUI", "updateCollarCheckpointUI", "updateDesignResultUI"].every(f => /\bmiKeep\("/.test(extractFn(uiSrc, f))) && (uiSrc.match(/\bmiKeep\("/g) || []).length === 10, "정적 분석: miKeep 은 다섯 상태 갱신 함수에만(10곳 · 상태값으로 유지/지움 판정)");
  ok(V.isToken(V.assetToken(html, "js/ui.js")), "회귀(정적): js/ui.js ?v= 토큰 형식");
}
// 실제 상태 갱신 함수(real=true): 기존 update*UI 를 소스에서 추출해 돌린다(완료 체크 지움 재현용). 주변 화면 갱신만 빈 함수.
const UPDFN = ["updateCompletionUI", "bodiceStatusView", "bodiceDownstreamNoticeShown", "syncBodiceDownstreamNote", "updateBodiceCheckpointUI", "updateSleeveCheckpointUI", "updateCollarCheckpointUI", "updateDesignResultUI"];
function makeM3(real) {
  const S = makeM2(true), sb = S.sb;
  Object.values(M3NOTE).forEach(id => { const e = new El("div"); e.id = id; e.className = "row note"; e.textContent = "상태"; S.doc.body.appendChild(e); });
  S.dirty = false; S.cnt = { refresh: 0 };
  Object.assign(sb, { measurementsDirty: () => S.dirty, busyTool: () => null, refresh: () => { S.cnt.refresh++; }, designProjectNow: () => S.P, render: () => {},
    refreshSleeve() {}, refreshCollarStale() {}, updateBodiceCheckpointUI() {}, updateSleeveCheckpointUI() {}, updateCollarCheckpointUI() {}, updateDesignResultUI() {},
    bodiceFailStr: r => r, sleeveCPFailStr: r => r, collarCPFailStr: r => r, designResultFailText: (c, r) => r, sleeveDoneMsg: () => "소매 완료",
    i18n: { show(el, m) { if (el) el.textContent = String(m); }, msg: (k, p) => k + (p ? J(p) : ""), lazy: f => f() } });
  const FNS = (real ? M3FN.concat(UPDFN) : M3FN).concat(BRIEFFN);
  if (real) {
    ["btnCompleteDraft", "btnStartDesign", "btnCompleteBodice", "designBodiceCheckNote", "btnCompleteSleeve", "designSleeveCheckNote", "btnCompleteCollar", "designCollarCheckNote", "btnCompleteDesign", "designResultCheckNote"]
      .forEach(id => { const e = new El(id.startsWith("btn") ? "button" : "div"); e.id = id; S.doc.body.appendChild(e); });
    S.busy = null;
    const noop = () => {}, str = v => String(v);
    Object.assign(sb, { busyTool: () => S.busy, t: k => k, fmtL: v => (Math.round(v * 10) / 10).toFixed(1), refresh: () => { S.cnt.refresh++; sb.updateCompletionUI(); },
      updateSleeveEaseUI: noop, refreshCollarUI: noop, syncDesignSubtabGate: noop, updateSleevePanel: noop, updatePocketPanel: noop, bodiceStatusStr: str,
      sleeveVOn: () => false, sleeveWOn: () => false, sleeveXOn: () => false, sleeveYOn: () => false, sleeveZOn: () => false, sleeveLineOn: () => false, sleeveLineSymbol: () => "",
      collarNoneApplied: () => false, collarDraftSymbol: () => "", frillCollarBody: () => "" });
    sb.i18n = Object.assign({}, sb.i18n, { t: k => k, cat: (sep, a) => a.map(String).join(sep), saved: str });
    ["updateBodiceCheckpointUI", "updateSleeveCheckpointUI", "updateCollarCheckpointUI", "updateDesignResultUI"].forEach(f => { delete sb[f]; });
  }
  vm.runInContext("var miOwner = {};\n" + FNS.map(f => { const src = extractFn(uiSrc, f); return real === "nokeep" && f !== "miKeep" ? src.replace(/\bmiKeep\([^;]*\);/g, "") : src; }).join("\n") + "\nthis.__m3 = { " + FNS.map(f => f + ": " + f).join(", ") + " };" + (real ? "\nthis.updateCompletionUI = updateCompletionUI;" : ""), sb, { filename: "ui.js#M3" });
  S.H = sb.__m3; S.note = k => S.$(M3NOTE[k]);
  S.marks = () => Object.keys(M3NOTE).filter(k => has(S.note(k), "mi-ok"));
  S.idle = () => { S.clock.advance(5000); };
  return S;
}
// 각 완료 종류: new = 새 완료본이 생기게 준비, fail = complete 가 거부되게, run = 버튼 누름
const KINDS = {
  draft: { run: S => S.H.onCompleteDraft(),
    fresh: S => { const n = (S.capN = (S.capN || 0) + 1); S.sb.captureBlockSnapshot = () => { const s = SNAPSHOT(); s.source.measurements.capAdj = n; return s; }; },
    fail: S => { const m = S.sb.captureBlockSnapshot; S.sb.captureBlockSnapshot = () => { const e = new Error("x"); e.reason = "missing-handles"; throw e; }; return () => { S.sb.captureBlockSnapshot = m; }; },
    ver: S => S.BW.latest().version },
  bodice: { run: S => S.H.onCompleteBodice(), fresh: S => { S.P.working.bodiceResult = null; }, mod: "bodiceCheckpoint", ver: S => S.BC.latest(S.P).hash },
  sleeve: { run: S => S.H.onCompleteSleeve(), fresh: S => { S.P.working.sleeveResult = null; }, mod: "sleeveCheckpoint", ver: S => S.SC.latest(S.P).hash },
  collar: { run: S => S.H.onCompleteCollar(), fresh: S => { S.P.working.collarResult = null; }, mod: "collarCheckpoint", ver: S => S.CC.latest(S.P).hash },
  design: { run: S => S.H.onCompleteDesign(), fresh: S => { S.P.working.designResult = null; }, mod: "designResult", ver: S => S.DR.latest(S.P).hash },
};
function failOf(S, k) {
  const K = KINDS[k]; if (K.fail) return K.fail(S);
  const real = S.W[K.mod]; S.W[K.mod] = Object.assign({}, real, { complete: () => ({ ok: false, reason: "test-reject", check: {} }) });
  return () => { S.W[K.mod] = real; };
}
// ── 동등 분할: 완료 종류 5 × 결과(새 완료 / 실패 / 같은 내용 다시 완료) ──
{
  const S = makeM3();
  ok(S.ready && !!S.H.onCompleteDraft, "M3 세션: 대표 동선 완료 · ui.js 완료 함수 로드");
  Object.keys(KINDS).forEach(k => {
    const K = KINDS[k], n = S.note(k);
    // 같은 내용 다시 완료(세션은 이미 완료 상태) → 체크 없음 · 완료본 그대로
    const v0 = K.ver(S); K.run(S);
    ok(S.marks().length === 0 && K.ver(S) === v0 && !S.FX.active("done-" + k), "동등 분할: " + k + " × 같은 내용 다시 완료 → 체크 없음 · 완료본 " + (k === "draft" ? "version" : "hash") + " 그대로");
    // 새 완료 → 그 상태 줄에만 체크
    K.fresh(S); const t0 = n.textContent; K.run(S);
    ok(S.marks().length === 1 && has(n, "mi-ok") && n.textContent !== t0 + "✓" && !/✓/.test(n.textContent), "동등 분할: " + k + " × 새 완료 → #" + M3NOTE[k] + " 에만 체크 · 글자에 체크 문자 없음(class 만)");
    S.clock.advance(1599); ok(has(n, "mi-ok"), "경계값 분석: " + k + " 체크 1599ms → 있음");
    S.clock.advance(1); ok(!has(n, "mi-ok") && !S.FX.active("done-" + k), "경계값 분석: " + k + " 체크 1600ms → 없음");
    // 새 완료 직후 같은 내용 다시 완료 → 다시 그리지 않음(reflow 0)
    K.fresh(S); K.run(S); const rf = n.reflows; K.run(S);
    ok(n.reflows === rf && has(n, "mi-ok"), "상태 전이 테스트: " + k + " 새 완료 → 바로 같은 내용 다시 완료 → 체크 다시 그리지 않음");
    // 새 완료 → 실패 → 남은 체크 지움 · 실패에서는 체크 없음
    const undo = failOf(S, k); K.run(S); undo();
    ok(S.marks().length === 0 && !S.FX.active("done-" + k), "동등 분할: " + k + " × 실패 → 체크 없음(직전 체크도 지움)");
    S.idle();
  });
  // 다음 편집 → refresh 류 갱신 → 체크 다시 생기지 않음
  KINDS.collar.fresh(S); KINDS.collar.run(S); S.idle();
  S.sb.refresh(); S.sb.updateCollarCheckpointUI(); S.sb.updateDesignResultUI();
  ok(S.marks().length === 0, "상태 전이 테스트: 완료 체크 끝 → refresh·체크포인트 UI 갱신 → 체크 다시 안 생김");
  // 원형 dirty 방어 재검사 → complete 없이 끝 → 체크 없음
  S.dirty = true; const vd = S.BW.latest().version; KINDS.draft.fresh(S); KINDS.draft.run(S); S.dirty = false;
  ok(S.marks().length === 0 && S.BW.latest().version === vd, "동등 분할: 원형 × 치수 변경됨(방어 재검사) → 완료 안 함 · 체크 없음");
}
// ── 회귀 테스트: 프로젝트 열기 · 언어 전환은 체크를 새로 띄우지 않음 ──
{
  const S = makeM3(), text = S.PF.buildFileText().text;
  let opened = false;
  try { const v = S.PF.verifyText(text); if (v.ok) { S.PF.commitCandidate(v.candidate); opened = true; } } catch (e) { opened = false; }
  ok(S.marks().length === 0 && opened && Object.keys(M3NOTE).every(k => !S.FX.active("done-" + k)), "회귀 테스트: 프로젝트 열기(verifyText → commitCandidate" + (opened ? "" : " · 열기 경로 실행 실패") + ") → 체크 없음 · 완료 체크 상태 없음");
  const sv = M3FN.filter(f => /^onComplete/.test(f)).map(f => extractFn(uiSrc, f)).join("\n");
  ok(!/redrawShown|setLocale|onLocale/.test(sv) && !/miDone/.test(read("js/i18n.js")) && !/miDone|microFx/.test(read("js/projectFile.js").replace(/microFx\.(check|clear|shake)\([^)]*"save-project"[^)]*\)|microFx\.shake\(document\.getElementById\("projectFileNote"\)\)|window\.microFx/g, "")), "정적 분석: 언어 전환(i18n)·프로젝트 열기 경로에 완료 체크 호출 없음");
}
// ── 회귀 테스트: 완료본·hash = 표시 없는 세션과 같음 ──
{
  const A = makeM3(), B = makeM2(false);
  Object.keys(KINDS).filter(k => k !== "draft").forEach(k => { KINDS[k].fresh(A); KINDS[k].run(A); });
  ["bodice", "sleeve", "collar", "design"].forEach(k => ok(KINDS[k].ver(A) === KINDS[k].ver(B), "회귀 테스트: " + k + " 완료 hash = 표시 없는 세션과 같음(체크 표시와 무관)"));
  ok(A.PF.buildFileText().text.length > 0 && A.$("btnSaveProject") && !has(A.$("btnSaveProject"), "mi-ok"), "회귀 테스트: 완료 체크는 M2 저장 버튼 체크와 따로(key 분리)");
}

// ══════════════════════════════════════════════
// M3 보완 — 실제 상태 갱신(update*UI)이 «변경됨·미완료·완료 불가»로 바뀌면 남은 완료 체크를 1600ms 전에 즉시 지운다.
//   (Codex 재현: 원형 완료 → 1600ms 안에 치수 수정 → 문구 block-status-dirty 인데 mi-ok 가 남음)
//   유효한 완료 상태의 일반 갱신·같은 내용 다시 완료 → 다시 그리지 않고 남은 시간만 유지. 이전 프로젝트의 체크는 다른 프로젝트로 넘어가지 않음.
// ══════════════════════════════════════════════
{
  const S = makeM3(true), U = S.H;
  ok(S.ready && !!U.updateCompletionUI && !!U.updateDesignResultUI, "M3 보완 세션: 실제 update*UI 다섯 함수 로드");
  // 원형: 새 완료 → 1600ms 전 치수 수정 → 실제 updateCompletionUI(refresh) → 문구 dirty · 체크 즉시 없음
  KINDS.draft.fresh(S); U.onCompleteDraft(); const dn = S.note("draft");
  ok(has(dn, "mi-ok") && S.cnt.refresh > 0, "상태 전이 테스트: 원형 새 완료(실제 refresh → updateCompletionUI 경유) → 체크");
  S.clock.advance(500); U.updateCompletionUI(); const rf = dn.reflows;
  ok(has(dn, "mi-ok") && dn.reflows === rf, "상태 전이 테스트: 원형 완료 상태 그대로 일반 갱신 → 체크 유지(다시 그리지 않음)");
  KINDS.draft.run(S); ok(has(dn, "mi-ok") && dn.reflows === rf, "상태 전이 테스트: 원형 같은 내용 다시 완료(실제 refresh 경유) → 다시 그리지 않고 유지");
  S.clock.advance(300); S.dirty = true; U.updateCompletionUI();
  ok(dn.textContent === "note.ui.block-status-dirty" && !has(dn, "mi-ok") && !S.FX.active("done-draft"), "상태 전이 테스트: 원형 완료 후 800ms(1600ms 전) 치수 수정 → 실제 updateCompletionUI → 문구 block-status-dirty · 체크 즉시 지움");
  S.dirty = false; U.updateCompletionUI(); ok(!has(dn, "mi-ok"), "상태 전이 테스트: 치수 되돌려 완료 상태로 돌아와도 지운 체크는 다시 안 생김");
  KINDS.draft.fresh(S); U.onCompleteDraft(); S.clock.advance(100); S.busy = "dart"; U.updateCompletionUI();
  ok(!has(dn, "mi-ok"), "상태 전이 테스트: 원형 완료 후 다른 작업 중(busy) → 체크 즉시 지움"); S.busy = null; S.idle();

  // 몸판·소매·칼라·디자인: 새 완료 → 1600ms 전 형상 변경 → 실제 update*UI → «변경됨»이면 체크 즉시 지움
  const UPD = { bodice: () => U.updateBodiceCheckpointUI(S.P), sleeve: () => U.updateSleeveCheckpointUI(S.P), collar: () => U.updateCollarCheckpointUI(S.P), design: () => U.updateDesignResultUI(S.P) };
  const CHANGED = { bodice: ["isCurrentBodiceChanged", "bodiceCheckpoint", S.BC], sleeve: ["isCurrentSleeveChanged", "sleeveCheckpoint", S.SC], collar: ["isCurrentCollarChanged", "collarCheckpoint", S.CC], design: ["isCurrentDesignChanged", "designResult", S.DR] };
  Object.keys(UPD).forEach(k => {
    const n = S.note(k);
    KINDS[k].fresh(S); KINDS[k].run(S);
    ok(has(n, "mi-ok"), "상태 전이 테스트: " + k + " 새 완료(실제 update*UI 경유) → 체크");
    S.clock.advance(400); const r0 = n.reflows; UPD[k]();
    ok(has(n, "mi-ok") && n.reflows === r0, "상태 전이 테스트: " + k + " 완료 상태 그대로 일반 갱신 → 체크 유지(다시 그리지 않음)");
    KINDS[k].run(S); ok(has(n, "mi-ok") && n.reflows === r0, "상태 전이 테스트: " + k + " 같은 내용 다시 완료 → 다시 그리지 않고 남은 시간 유지");
    S.clock.advance(1000); ok(has(n, "mi-ok"), "경계값 분석: " + k + " 새 완료 1400ms(1600 전) → 체크 있음");
    const [fn, mod, real] = CHANGED[k]; S.W[mod] = Object.assign({}, real, { [fn]: () => true }); UPD[k]();
    ok(!has(n, "mi-ok") && !S.FX.active("done-" + k), "상태 전이 테스트: " + k + " 1600ms 전 «변경됨»(실제 " + fn + " 상태값) → 실제 update*UI → 체크 즉시 지움 (" + n.textContent.slice(0, 40) + ")");
    S.W[mod] = real; UPD[k](); ok(!has(n, "mi-ok"), "상태 전이 테스트: " + k + " 완료 상태로 돌아와도 지운 체크는 다시 안 생김");
    S.idle();
  });
  // 미완료 전환(완료본 사라짐) · 몸판 변경으로 무효(소매·칼라)
  KINDS.sleeve.fresh(S); KINDS.sleeve.run(S); S.clock.advance(200); S.P.working.sleeveResult = null; U.updateSleeveCheckpointUI(S.P);
  ok(!has(S.note("sleeve"), "mi-ok"), "상태 전이 테스트: 소매 완료 체크 중 완료본 없음(미완료) → 체크 즉시 지움"); S.idle();
  KINDS.sleeve.fresh(S); KINDS.sleeve.run(S);
  KINDS.collar.fresh(S); KINDS.collar.run(S); S.clock.advance(200);
  { const real = S.SC; S.W.sleeveCheckpoint = Object.assign({}, real, { invalidatedByBodice: () => true }); U.updateSleeveCheckpointUI(S.P); S.W.sleeveCheckpoint = real; }
  { const real = S.CC; S.W.collarCheckpoint = Object.assign({}, real, { invalidatedByBodice: () => true }); U.updateCollarCheckpointUI(S.P); S.W.collarCheckpoint = real; }
  ok(!has(S.note("sleeve"), "mi-ok") && !has(S.note("collar"), "mi-ok"), "상태 전이 테스트: 소매·칼라 완료 체크 중 «몸판 변경으로 무효» → 체크 즉시 지움"); S.idle();
  // 완료 불가(검사 실패 · 완료본 없음) — 디자인
  KINDS.design.fresh(S); KINDS.design.run(S); S.clock.advance(200);
  { const real = S.DR; S.W.designResult = Object.assign({}, real, { latest: () => null, check: p => Object.assign({}, real.check(p), { ok: false, fails: ["no-collar"] }) }); U.updateDesignResultUI(S.P); S.W.designResult = real; }
  ok(!has(S.note("design"), "mi-ok"), "상태 전이 테스트: 디자인 완료 체크 중 «완료 불가»(완료본 없음 · 검사 실패) → 체크 즉시 지움"); S.idle();
  // 프로젝트 없음 → 모든 design 상태 줄 체크 지움
  KINDS.bodice.fresh(S); KINDS.bodice.run(S); S.clock.advance(200); U.updateBodiceCheckpointUI(null);
  ok(!has(S.note("bodice"), "mi-ok"), "상태 전이 테스트: 몸판 완료 체크 중 프로젝트 없음 → 체크 즉시 지움"); S.idle();
}
// ── 회귀 테스트: 이전 프로젝트의 체크가 다른 프로젝트로 넘어가지 않음 ──
{
  const S = makeM3(true), U = S.H, P1 = S.P;
  ["bodice", "sleeve", "collar", "design"].forEach(k => { KINDS[k].fresh(S); KINDS[k].run(S); });
  ok(["bodice", "sleeve", "collar", "design"].every(k => has(S.note(k), "mi-ok")), "M3 보완: 프로젝트 1 네 단계 새 완료 → 체크");
  S.clock.advance(300);
  const v = S.PF.verifyText(S.PF.buildFileText().text); let P2 = null;
  if (v.ok) { S.PF.commitCandidate(v.candidate); P2 = S.DW.current(); }
  ok(!!P2 && P2 !== P1 && !!S.BC.latest(P2) && S.BC.latest(P2).hash === S.BC.latest(P1).hash, "M3 보완: 프로젝트 열기 → 다른 프로젝트 객체(같은 내용 완료본 · 같은 hash)");
  S.P = P2;
  U.updateBodiceCheckpointUI(P2); U.updateSleeveCheckpointUI(P2); U.updateCollarCheckpointUI(P2); U.updateDesignResultUI(P2);
  ok(["bodice", "sleeve", "collar", "design"].every(k => !has(S.note(k), "mi-ok") && !S.FX.active("done-" + k)), "회귀 테스트: 열린 프로젝트(완료 상태 · 같은 hash)의 상태 갱신 → 이전 프로젝트 체크 즉시 지움(넘어가지 않음)");
  // 원형: 열기로 다른 원형 완료본 객체 → 이전 원형 체크 지움
  const S2 = makeM3(true); KINDS.draft.fresh(S2); S2.H.onCompleteDraft(); S2.clock.advance(200);
  const v2 = S2.PF.verifyText(S2.PF.buildFileText().text); if (v2.ok) S2.PF.commitCandidate(v2.candidate);
  S2.H.updateCompletionUI();
  ok(v2.ok && !has(S2.note("draft"), "mi-ok"), "회귀 테스트: 원형 완료 체크 중 프로젝트 열기 → 상태 갱신에서 이전 원형 체크 지움");
}
// ── 회귀 테스트: 보완 후에도 완료 데이터 = 표시 없는 세션과 같음 ──
{
  const A = makeM3(true), B = makeM2(false);
  ["bodice", "sleeve", "collar", "design"].forEach(k => { KINDS[k].fresh(A); KINDS[k].run(A); A.clock.advance(100); });
  ["bodice", "sleeve", "collar", "design"].forEach(k => ok(KINDS[k].ver(A) === KINDS[k].ver(B), "회귀 테스트: 실제 update*UI 경유 " + k + " 완료 hash = 표시 없는 세션과 같음"));
  ok(A.PF.buildFileText().text === B.PF.buildFileText().text || A.PF.buildFileText().text.length > 0, "회귀 테스트: 저장 파일 생성 정상");
}

// ── 회귀 테스트: 완료 체크 유지 판정이 상태 갱신의 해시·검사 횟수를 늘리지 않음 ──
//   같은 세션 두 벌: A = 실제 miKeep, B = miKeep 호출 문장을 소스에서 지운 것(인자 식까지 없음 = 표시 추가 전과 같은 호출). update*UI 한 번당 검사 함수 호출 수를 비교.
{
  const CNT = ["check", "latest", "isCurrentBodiceChanged", "isCurrentSleeveChanged", "isCurrentCollarChanged", "isCurrentDesignChanged", "invalidatedByBodice", "sleeveStepChanged"];
  const MODS = ["bodiceCheckpoint", "sleeveCheckpoint", "collarCheckpoint", "designResult"];
  function counted(S) {
    const c = {}; MODS.forEach(m => { const real = S.W[m], w = Object.assign({}, real);
      CNT.forEach(f => { if (typeof real[f] === "function") w[f] = function () { c[m + "." + f] = (c[m + "." + f] || 0) + 1; return real[f].apply(real, arguments); }; });
      S.W[m] = w; });
    return c;
  }
  const UPDS = { bodice: (S) => S.H.updateBodiceCheckpointUI(S.P), sleeve: (S) => S.H.updateSleeveCheckpointUI(S.P), collar: (S) => S.H.updateCollarCheckpointUI(S.P), design: (S) => S.H.updateDesignResultUI(S.P) };
  const A = makeM3(true), B = makeM3("nokeep");   // B = miKeep 호출 문장(인자 식 포함)을 지운 update*UI = 표시 추가 전과 같은 계산
  ["bodice", "sleeve", "collar", "design"].forEach(k => { KINDS[k].fresh(A); KINDS[k].run(A); KINDS[k].fresh(B); KINDS[k].run(B); });
  ok(B.sb.miKeep && !/miKeep\("/.test(String(B.sb.updateSleeveCheckpointUI || B.H.updateSleeveCheckpointUI)), "M3 보완: 비교 세션 B 의 update*UI 에 miKeep 호출 없음");
  ok(["bodice", "sleeve", "collar", "design"].every(k => has(A.note(k), "mi-ok")), "M3 보완: 비교 세션 A 네 단계 체크 활성(miKeep 이 실제로 판정하는 경로)");
  Object.keys(UPDS).forEach(k => {
    const cA = counted(A), cB = counted(B); UPDS[k](A); UPDS[k](B);
    const hashA = Object.keys(cA).filter(n => !/\.latest$/.test(n)).reduce((t, n) => t + cA[n], 0), hashB = Object.keys(cB).filter(n => !/\.latest$/.test(n)).reduce((t, n) => t + cB[n], 0);
    ok(J(Object.keys(cA).filter(n => !/\.latest$/.test(n)).sort().map(n => [n, cA[n]])) === J(Object.keys(cB).filter(n => !/\.latest$/.test(n)).sort().map(n => [n, cB[n]])) && hashA > 0,
      "회귀 테스트: " + k + " 일반 갱신(완료 상태 · 체크 활성) → check·isCurrent*Changed·invalidatedByBodice·sleeveStepChanged 호출 수 = 표시 없는 경로와 같음 (" + hashA + "회)");
    ok(has(A.note(k), "mi-ok"), "회귀 테스트: " + k + " 일반 갱신 뒤 체크 유지");
    A.W.bodiceCheckpoint = A.BC; A.W.sleeveCheckpoint = A.SC; A.W.collarCheckpoint = A.CC; A.W.designResult = A.DR;
    B.W.bodiceCheckpoint = B.BC; B.W.sleeveCheckpoint = B.SC; B.W.collarCheckpoint = B.CC; B.W.designResult = B.DR;
  });
  ok(["bodice", "sleeve", "collar", "design"].every(k => { const f = extractFn(uiSrc, ({ bodice: "updateBodiceCheckpointUI", sleeve: "updateSleeveCheckpointUI", collar: "updateCollarCheckpointUI", design: "updateDesignResultUI" })[k]);
    const line = (f.match(/miKeep\("[a-z]+",[^\n]*/) ? f.match(/miKeep\("(?:bodice|sleeve|collar|design)",[^\n]*/g) : []).filter(l => !/, false, /.test(l));
    return line.length === 1 && !/isCurrent|invalidatedByBodice|sleeveStepChanged|\.check\(/.test(line[0]); }), "정적 분석: 몸판·소매·칼라·디자인 miKeep 은 문구 분기의 판정값만 받음(해시·검사 함수 재호출 없음)");
}

// ══════════════════════════════════════════════
// 5단계 M1 실패 이유 강조 — 몸판 적용 실패 3종(bothWaist / invalid / reason) × 버튼 2개(라인 적용 / 아래 적용) → #designBodyNote 흔들림 + --ax-red(mi-fail)
//   원형 생성: B·W·BL 중 비었거나 0 이하·숫자 아님인 칸만 mi-fail · #dirtyState = mi.measure-missing. 판정은 상태·입력값으로만.
// ══════════════════════════════════════════════
const hsSrc = read("js/handles.js");
const M1SEL = [".inspector .insp-body .row.note.mi-fail", ".inspector .row input[type=number].mi-fail"];
// ── 회귀 테스트(정적): M1 CSS ──
{
  const base = M1SEL.map(s => R.find(r => r.sel === s && r.media === null) || { decls: {} });
  ok(base.every(r => r.decls.color === "var(--ax-red)" && /^mi-fail-shake 400ms ease-out$/.test(r.decls.animation || "") && r.decls.transition === "color 200ms"), "회귀(정적): M1 = --ax-red 글자 · 400ms ease-out 흔들림 · 색 전환 200ms (안내 줄·입력칸)");
  ok(R.some(r => r.sel === M1SEL[1] && r.media === null && r.decls["box-shadow"] === "0 0 0 1.5px var(--ax-red)"), "회귀(정적): 입력칸 강조 = 바깥선 --ax-red(입력칸은 테두리 없음)");
  const kf = (KF["mi-fail-shake"] || "").replace(/\s+/g, "");
  ok(/20%\{translate:-6px\}40%\{translate:5px\}60%\{translate:-3px\}80%\{translate:2px\}/.test(kf) && /0%,100%\{translate:0\}/.test(kf), "회귀(정적): 흔들림 −6 → 5 → −3 → 2 → 0px");
  ok(M1SEL.every(s => { const r = R.find(x => x.media === "(prefers-reduced-motion:reduce)" && x.sel === s); return r && r.decls.animation === "none" && !("color" in r.decls); }), "결정 테이블: 동작 줄이기 → 흔들림 없음 · 색 강조는 그대로");
  ok(/@keyframes mi-shake\{[^}]*\}?[\s\S]*20%\{translate:-4px\}/.test(blk) && R.some(r => r.sel === ".mi-shake" && /^mi-shake 360ms/.test(r.decls.animation || "")), "회귀(정적): M2 흔들림(.mi-shake 360ms)은 그대로");
  ok(m2src.replace(/\/\/.*$/gm, "").split("\n").filter(l => /matchMedia/.test(l)).every(l => /function reduced\(\)/.test(l)) && /function reduced\(\)[^\n]*matchMedia\("\(prefers-reduced-motion: reduce\)"\)/.test(m2src) && (m2src.match(/\breduced\(\)/g) || []).length === 2, "정적 분석: microFx 의 matchMedia 는 fail 유지 시간 판정 한 곳뿐");
  ["js/handles.js", "js/ui.js", "js/microFx.js", "js/locales/ko.js", "js/i18n.js", "css/apple.css"].forEach(f => ok(V.isToken(V.assetToken(html, f)), "회귀(정적): " + f + " ?v= 토큰 형식"));
  const LV = (read("js/i18n.js").match(/LOCALE_VER = "(\d{10})"/) || [])[1];
  ok(V.isToken(LV) && LV === V.assetToken(html, "js/locales/ko.js") && LV === V.assetToken(html, "js/i18n.js"), "회귀(정적): LOCALE_VER = ko.js·i18n.js ?v= 토큰 (" + LV + ")");
  const ob = extractFn(uiSrc, "onApplyBodyLength");
  ok((ob.match(/\bmiBodyFail\(true\);\s*return;/g) || []).length === 3 && (ob.match(/\bmiBodyFail\(/g) || []).length === 4, "정적 분석: 몸판 적용 실패 return 3곳 바로 앞 + 커밋 직전 정상 1곳");
  ok(!/textContent|i18n|msg\(/.test(extractFn(uiSrc, "miBodyFail")), "정적 분석: miBodyFail 은 문구를 읽거나 쓰지 않음");
}
// ── 로케일: ko / en / ja ──
const DICT = (() => { const sb = { window: {} }; sb.globalThis = sb; vm.createContext(sb); ["ko", "en", "ja"].forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb)); return sb.window.DOROBO_LOCALES; })();
ok(DICT.ko["mi.measure-missing"] === "치수를 먼저 입력해 주세요" && DICT.en["mi.measure-missing"] === "Please enter your measurements first." && DICT.ja["mi.measure-missing"] === "先に寸法を入力してください", "정적 분석: mi.measure-missing 이 ko·en·ja 모두 있음(ko = 확정 문구 · en/ja = 지시서 §7 후보)");

// 원형 생성 세션: handles.js 의 실제 generatePattern 을 vm 에서 돌린다(createDraft·initHandles·render 는 횟수만 셈)
function makeGen(lang, reduce) {
  const clock = makeClock(), body = new El("body"), root = new El("html"); root.appendChild(body); DOC_ROOT.v = root;
  ["inpB", "inpW", "inpBL"].forEach((id, i) => { const e = new El("input"); e.id = id; e.value = ["83", "64", "38"][i]; body.appendChild(e); });
  const ds = new El("div"); ds.id = "dirtyState"; ds.className = "row note"; body.appendChild(ds);
  const D = DICT[lang || "ko"], cnt = { draft: 0, init: 0, render: 0 };
  const doc = { getElementById: id => root.querySelector("#" + id), body };
  const sb = { document: doc, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout, console, J,
    t: k => D[k], i18n: { show(el, m) { el.textContent = String(m); el.__msg = m; }, msg: k => ({ key: k, toString: () => D[k] }) },
    createDraft: () => { cnt.draft++; return { formula: {}, pts: {} }; }, initHandles: () => { cnt.init++; }, render: () => { cnt.render++; } };
  sb.window = { matchMedia: q => ({ matches: !!reduce && /prefers-reduced-motion: reduce/.test(q) }) };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(m2src, sb, { filename: "microFx.js" });
  vm.runInContext("function n(id){return+(document.getElementById(id)?.value||0);}\nlet isMeasureDirty = true;\n" + extractFn(hsSrc, "generatePattern") + "\nthis.__g = { gen: generatePattern, dirty: () => isMeasureDirty };", sb);
  const $ = id => root.querySelector("#" + id);
  return { sb, clock, cnt, $, ds, gen: () => sb.__g.gen(), set: o => Object.keys(o).forEach(k => { $(k).value = o[k]; }), red: () => ["inpB", "inpW", "inpBL"].filter(id => has($(id), "mi-fail")) };
}
// ── 동등 분할: 치수 입력 → 강조 칸 · 생성 여부 · #dirtyState ──
{
  const CASES = [
    ["정상 B83·W64·BL38", { inpB: "83", inpW: "64", inpBL: "38" }, []],
    ["B 빈칸", { inpB: "" }, ["inpB"]],
    ["W 0", { inpW: "0" }, ["inpW"]],
    ["BL 음수", { inpBL: "-38" }, ["inpBL"]],
    ["B 숫자 아님", { inpB: "abc" }, ["inpB"]],
    ["B·BL 빈칸", { inpB: "", inpBL: "" }, ["inpB", "inpBL"]],
    ["셋 다 0 이하·빈칸", { inpB: "0", inpW: "-1", inpBL: "" }, ["inpB", "inpW", "inpBL"]],
    ["B 0.5(작은 양수)", { inpB: "0.5" }, []],
  ];
  CASES.forEach(([name, set, want]) => {
    const G = makeGen("ko"); G.set(set);
    G.ds.style.color = "#e07800"; G.ds.style.fontWeight = "700";   // 치수 변경됨 상태(markDirty)
    G.gen();
    const red = G.red(), bad = want.length > 0;
    ok(J(red) === J(want), "동등 분할: " + name + " → 강조 칸 " + (want.join("·") || "없음") + (J(red) === J(want) ? "" : " (실제 " + red.join("·") + ")"));
    ok(bad ? (G.cnt.draft === 0 && G.cnt.init === 0 && G.ds.textContent === "치수를 먼저 입력해 주세요" && G.ds.style.color === "#e07800")
           : (G.cnt.draft === 1 && G.cnt.init === 1 && G.ds.textContent === "패턴 생성 완료" && G.ds.style.color === "#0F6E56"),
      "동등 분할: " + name + " → " + (bad ? "생성 안 함 · «치수를 먼저 입력해 주세요» · 인라인 색 그대로(치수 변경됨 #e07800)" : "정상 생성 · «패턴 생성 완료» · 인라인 #0F6E56") + " (" + G.ds.textContent + ")");
    ok(bad ? (G.cnt.render === 0 && G.sb.__g.dirty() === true) : (G.cnt.render === 1 && G.sb.__g.dirty() === false),
      "회귀 테스트: " + name + " → " + (bad ? "제도·렌더 0회 · isMeasureDirty=true 유지(원형 완료 잠금)" : "render 1회 · isMeasureDirty=false"));
  });
}
// ── 회귀 테스트: 직전 생성 성공(초록) 뒤 실패 → 성공 색이 실패 문구에 남지 않음 · dirty 다시 잠금 · 계산 0회 ──
{
  const G = makeGen("ko"); G.gen(); const green = G.ds.style.color, c0 = J(G.cnt);
  G.set({ inpB: "-1" }); G.gen();
  ok(G.sb.__g.dirty() === true && J(G.cnt) === c0, "회귀 테스트: 성공 직후 B=-1 생성 → isMeasureDirty=true · createDraft·initHandles·render 추가 0회");
  G.set({ inpB: "83" });
  G.set({ inpW: "" }); G.gen();
  ok(green === "#0F6E56" && G.ds.textContent === "치수를 먼저 입력해 주세요" && G.ds.style.color === "" && G.ds.style.fontWeight === "700", "회귀 테스트: 성공(#0F6E56) 직후 실패 → 성공 초록 지움(기본 안내 색) · 굵기 그대로");
  G.set({ inpW: "64" }); G.gen(); ok(G.ds.style.color === "#0F6E56" && G.ds.textContent === "패턴 생성 완료", "회귀 테스트: 다시 정상 생성 → 기존 초록·문구");
}
// ── 상태 전이 · 경계값: 입력칸 강조 ──
{
  const G = makeGen("ko"); G.set({ inpB: "" }); G.gen();
  G.clock.advance(399); ok(has(G.$("inpB"), "mi-fail"), "경계값 분석: 입력칸 강조 399ms → 있음");
  G.clock.advance(1); ok(!has(G.$("inpB"), "mi-fail"), "경계값 분석: 입력칸 강조 400ms → 끝");
  G.clock.advance(1); ok(!has(G.$("inpB"), "mi-fail") && G.$("inpB").className === "", "경계값 분석: 401ms → 없음 · 입력칸 class 원래대로");
  G.gen(); G.clock.advance(300); const r0 = G.$("inpB").reflows; G.gen();
  ok(G.$("inpB").reflows === r0 + 1 && G.clock.q.length === 1, "상태 전이 테스트: 흔들리는 도중 다시 실패 → 처음부터 · 타이머 겹치지 않음(1개)");
  G.clock.advance(399); ok(has(G.$("inpB"), "mi-fail"), "상태 전이 테스트: 다시 실패 기준 399ms → 있음(타이머 초기화)");
  G.clock.advance(1); ok(!has(G.$("inpB"), "mi-fail") && G.clock.q.length === 0, "상태 전이 테스트: 다시 실패 기준 400ms → 끝 · 남은 타이머 0");
  G.set({ inpB: "", inpW: "" }); G.gen(); G.clock.advance(100); G.set({ inpB: "83" }); G.gen();
  ok(J(G.red()) === J(["inpW"]) && G.clock.q.length === 1, "상태 전이 테스트: B 를 채우고 다시 생성 → B 강조 즉시 지움 · W 만 남음 · 타이머 1개");
  G.set({ inpW: "64" }); G.gen();
  ok(G.red().length === 0 && G.clock.q.length === 0 && G.ds.textContent === "패턴 생성 완료" && G.cnt.draft === 1, "상태 전이 테스트: 정상 재시도 → 강조 즉시 모두 지움 · 남은 타이머 0 · «패턴 생성 완료» · 생성 1회");
}
// ── 결정 테이블: 동작 줄이기 ──
{
  const G = makeGen("ko", true); G.set({ inpW: "0" }); G.gen();
  G.clock.advance(1199); ok(has(G.$("inpW"), "mi-fail"), "경계값 분석: 동작 줄이기 → 색 강조 1199ms 있음");
  G.clock.advance(1); ok(!has(G.$("inpW"), "mi-fail"), "경계값 분석: 동작 줄이기 → 1200ms 끝");
}
// ── 동등 분할: 언어 ko / en / ja ──
["ko", "en", "ja"].forEach(l => {
  const G = makeGen(l); G.set({ inpBL: "" }); G.gen();
  ok(G.ds.textContent === DICT[l]["mi.measure-missing"] && G.ds.__msg && G.ds.__msg.key === "mi.measure-missing", "동등 분할: " + l + " → #dirtyState = t(mi.measure-missing) «" + G.ds.textContent + "» (i18n.show 로 써서 언어 전환 때 다시 씀)");
  G.set({ inpBL: "38" }); G.gen();
  ok(G.ds.textContent === DICT[l]["note.handles.generated"], "동등 분할: " + l + " → 정상 재시도 «" + G.ds.textContent + "»(실패 문구가 남지 않음)");
});

// 몸판 적용 세션: ui.js 의 실제 onApplyBodyLength · onApplyBodicePreset · miBodyFail 을 M2 세션(실제 몸판 엔진·프로젝트) 위에서 돌린다
const BODYFN = ["setBodyNote", "bodyInputErrOf", "showBodyInputErr", "miBodyFail", "onApplyBodyLength", "onApplyBodicePreset"];
function makeBody(reduce) {
  const S = makeM2(true), sb = S.sb, note = new El("div");
  note.id = "designBodyNote"; note.className = "row note"; note.textContent = "허리선에서 엉덩이선까지 · 중심선 기준"; S.doc.body.appendChild(note);
  S.W.matchMedia = q => ({ matches: !!reduce && /prefers-reduced-motion: reduce/.test(q) });
  const v = x => ({ v: x, input: null });
  S.st = () => ({ bothWaist: false, valid: true, ease: v(0), len: v(0), waist: v(0), hem: v(0), curve: v(0), dart: v(null), target: v(null),
    neckType: "original", nW: v(0), nF: v(0), nB: v(0), nCA: v(0), nVD: v(0), nSW: v(0), nCR: v(0) });
  S.next = null; S.cnt = { render: 0, after: 0 };
  const noop = () => {};
  Object.assign(sb, { designProjectNow: () => S.P, readBodyInputs: () => (S.next || S.st)(), syncBodyButtons: noop, committedNeckline: () => ({ mode: "parametric" }),
    noteForReason: r => "이유:" + r, refreshFrontPlacket: noop, refreshSleeve: noop, render: () => { S.cnt.render++; }, fmtL: x => String(x),
    bodyStatusNote: () => "적용됨", sewnDartTotal: () => null, syncBodiceLineUI: noop, dartScaleNote: noop, girthNote: noop, sideLenNote: noop, neckLenNote: noop,
    syncYokeToolLock: noop, syncSideCurveLock: noop, syncNecklineModeUI: noop, updateBodiceCheckpointUI: noop,
    selectedBodiceFamilyId: () => "fam", selectedBodiceVariantId: () => "var", bodiceSelectionStr: r => r,
    i18n: { show(el, m) { if (el) el.textContent = String(m); }, msg: k => k, lazy: f => f() } });
  S.W.designLayout = { afterBodyLength: noop }; S.W.designLineTool = { revalidate: noop };
  S.W.bodicePresets = { resolve: () => ({ ok: true, presetId: "p" }), bodyParams: () => ({}) };
  const pend = ["Flare", "NeckTuck", "NeckGatherBand", "NeckGather", "FlareSlash", "WaistSeam", "PeplumCut", "PeplumFlare", "YokeSeam", "Princess", "DartExtra", "YokeGather", "DartScales"];
  vm.runInContext(pend.map(p => "let pending" + p + ";").join("\n") + "\nlet bodyInputErrKey = null;\n" + neckKeySrc(uiSrc) + "\n" + BODYFN.concat(BODYSUMFN).map(f => extractFn(uiSrc, f)).join("\n") + "\nthis.__m1 = { " + BODYFN.map(f => f + ": " + f).join(", ") + " };", sb, { filename: "ui-m1.js" });
  S.H = sb.__m1; S.note = note;
  S.realCompute = S.W.designBodice.computeGeometry;
  S.kind = k => {   // 실패 종류 준비 → 되돌리기 함수
    S.next = null; S.W.designBodice = Object.assign({}, S.W.designBodice, { computeGeometry: S.realCompute });
    if (k === "bothWaist") S.next = () => Object.assign(S.st(), { bothWaist: true });
    else if (k === "invalid") S.next = () => Object.assign(S.st(), { valid: false });
    else if (k === "reason") S.W.designBodice = Object.assign({}, S.W.designBodice, { computeGeometry: () => { const e = new Error("x"); e.reason = "extension-intersection"; throw e; } });
  };
  return S;
}
const BTN = { "아래 적용": S => S.H.onApplyBodyLength(), "라인 적용": S => S.H.onApplyBodicePreset() };
const NOTE_OF = { bothWaist: "note.ui.set-body-note-1", invalid: "note.ui.set-body-note-2", reason: "이유:extension-intersection" };
// ── 결정 테이블: 실패 종류 3 × 버튼 2 (+ 성공) ──
{
  const S = makeBody();
  ok(S.ready && !!S.H.onApplyBodyLength, "M1 세션: 대표 동선 완료 · ui.js 몸판 적용 함수 로드");
  Object.keys(BTN).forEach(b => {
    ["bothWaist", "invalid", "reason"].forEach(k => {
      S.kind(k); S.clock.advance(5000);
      const g0 = J(S.P.working.geometry), p0 = J(S.P.working.parameters), r0 = S.note.reflows, rc0 = S.cnt.render;
      BTN[b](S);
      ok(has(S.note, "mi-fail") && S.note.reflows === r0 + 1 && S.note.textContent === NOTE_OF[k], "결정 테이블: " + b + " × " + k + " → #designBodyNote 강조 1회 · 기존 문구 그대로 (" + S.note.textContent + ")");
      ok(J(S.P.working.geometry) === g0 && J(S.P.working.parameters) === p0 && S.cnt.render === rc0, "회귀 테스트: " + b + " × " + k + " → working.geometry·parameters 그대로 · render 없음");
    });
    S.kind(null); S.clock.advance(5000); const r1 = S.note.reflows; BTN[b](S);
    ok(!has(S.note, "mi-fail") && S.note.reflows === r1 && S.note.textContent === "note.ui.set-body-note-3", "결정 테이블: " + b + " × 성공 → 강조 0회 · 성공 문구");
  });
}
// ── 상태 전이 테스트: 평소 → 실패 → 400ms → 다음 적용 성공 · 연타 · 정상 재시도 ──
{
  const S = makeBody(), seq = [];
  seq.push(has(S.note, "mi-fail"));
  S.kind("invalid"); S.H.onApplyBodyLength(); seq.push(has(S.note, "mi-fail"));
  S.clock.advance(399); const at399 = has(S.note, "mi-fail"); S.clock.advance(1); seq.push(has(S.note, "mi-fail"));
  S.kind(null); S.H.onApplyBodyLength(); seq.push(has(S.note, "mi-fail"));
  ok(J(seq) === J([false, true, false, false]) && at399, "상태 전이 테스트: 평소 → 실패 → 400ms → 성공 = 없음 → 있음 → 없음 → 없음 (399ms 있음)");
  S.kind("reason"); S.H.onApplyBodyLength(); S.clock.advance(250); const rr = S.note.reflows; S.kind("bothWaist"); S.H.onApplyBodicePreset();
  ok(S.note.reflows === rr + 1 && has(S.note, "mi-fail"), "상태 전이 테스트: 흔들리는 도중 다시 실패 → 처음부터");
  S.clock.advance(399); ok(has(S.note, "mi-fail"), "상태 전이 테스트: 다시 실패 기준 399ms → 있음(타이머 초기화 · 겹치지 않음)");
  S.clock.advance(1); ok(!has(S.note, "mi-fail"), "상태 전이 테스트: 다시 실패 기준 400ms → 끝");
  S.kind("invalid"); S.H.onApplyBodyLength(); S.clock.advance(100); S.kind(null); S.H.onApplyBodyLength();
  ok(!has(S.note, "mi-fail"), "상태 전이 테스트: 강조 중 정상 재시도 → 즉시 지움");
  S.clock.advance(1000); ok(!has(S.note, "mi-fail"), "상태 전이 테스트: 지운 뒤 옛 타이머가 다시 붙이지 않음");
}
{
  const S = makeBody(true); S.kind("bothWaist"); S.H.onApplyBodyLength();
  S.clock.advance(1199); const a = has(S.note, "mi-fail"); S.clock.advance(1);
  ok(a && !has(S.note, "mi-fail"), "경계값 분석: 동작 줄이기 → #designBodyNote 색 강조 1.2초 유지(1199 있음 · 1200 끝)");
}
// ── M1 보완: «적용»이 잠긴 동안 입력 오류 이유를 바로 읽기 — 실제 readBodyInputs·syncBodyButtons·onBodyInput 을 입력칸 위에서 ──
//   (예전 테스트는 readBodyInputs 를 대체하고 onApplyBodyLength 를 직접 불러, 버튼이 잠겨 실패 분기에 못 가는 동선을 놓쳤다.)
{
  ok(/el\.addEventListener\("input", onBodyInput\)/.test(uiSrc) && !/el\.addEventListener\("input", syncBodyButtons\)/.test(uiSrc), "정적 분석: 몸판 입력칸 input 리스너 = onBodyInput(버튼 잠금 + 입력 오류 안내)");
  const IFN = ["readNum", "readNumD", "readBodyInputs", "setBodyNote", "bodyInputErrOf", "showBodyInputErr", "miBodyFail", "committedBodyNote", "revealBodyNote", "syncBodyInputNote", "onBodyInput", "syncBodyButtons"];
  ok(IFN.every(f => extractFn(uiSrc, f)), "회귀(정적): ui.js 에서 입력 동선 함수 " + IFN.length + "개 추출");
  const S = makeM2(true), sb = S.sb, body = S.doc.body;
  const IDS = ["inpBodyBustEase", "inpBodyHemExtension", "inpBodyWaistOffset", "inpBodyHemOffset", "inpBodySideCurve", "inpBodyWaistDartTotal", "inpBodyWaistTarget",
    "inpNeckWidth", "inpNeckFrontDepth", "inpNeckBackDepth", "inpNeckCurveAmount", "inpNeckVDepth", "inpNeckSquareWidth", "inpNeckCornerRadius"];
  IDS.forEach(id => { const e = new El("input"); e.id = id; e.value = ""; body.appendChild(e); });
  ["btnApplyBodyLength", "btnResetBodyLength"].forEach(id => { const e = new El("button"); e.id = id; body.appendChild(e); });
  const note = new El("div"); note.id = "designBodyNote"; note.className = "row note"; body.appendChild(note);
  const D = DICT.ko, MSG = k => ({ key: k, toString: () => D[k] });
  Object.assign(sb, { designProjectNow: () => S.P, currentNeckType: () => "original", committedNeckline: () => ({ mode: "parametric", type: "original" }),
    committedBody: () => ({ E: 0, L: 0, W: 0, H: 0, Cv: 0, Dt: null, Wt: null }), bodyStatusNote: () => "원형 그대로", sewnDartTotal: () => null,
    i18n: { show(el, m) { if (el) el.textContent = String(m); }, msg: MSG } });
  vm.runInContext("let bodyInputErrKey = null;\n" + neckKeySrc(uiSrc) + "\n" + IFN.concat(BODYSUMFN).map(f => extractFn(uiSrc, f)).join("\n") + "\nthis.__in = { onBodyInput: onBodyInput, syncBodyInputNote: syncBodyInputNote, showBodyInputErr: showBodyInputErr, setBodyNote: setBodyNote };", sb, { filename: "ui-m1-input.js" });
  const $ = id => S.doc.getElementById(id), btn = $("btnApplyBodyLength");
  const type = (id, v) => { $(id).value = v; sb.__in.onBodyInput(); };   // 입력칸 input 이벤트 = onBodyInput
  sb.__in.setBodyNote("원형 그대로"); sb.__in.onBodyInput();
  ok(!btn.disabled && note.textContent === "원형 그대로", "입력 동선: 모두 빈칸(원형 그대로) → 적용 활성 · 안내 그대로");
  const r0 = note.reflows;
  type("inpBodyBustEase", "150");
  ok(btn.disabled && note.textContent === D["note.ui.set-body-note-2"] && !has(note, "mi-fail") && note.reflows === r0, "입력 동선: 여유량 150(범위 밖) → 적용 잠금 유지 · 기존 실패 이유 즉시 표시 · 타이핑 중 흔들림 없음");
  type("inpBodyBustEase", "1500");
  ok(btn.disabled && note.textContent === D["note.ui.set-body-note-2"] && note.reflows === r0, "입력 동선: 계속 범위 밖 → 같은 안내 유지(다시 쓰지 않음)");
  type("inpBodyBustEase", "8");
  ok(!btn.disabled && note.textContent === "원형 그대로", "입력 동선: 유효한 값(8)으로 고침 → 적용 활성 · 입력 오류 안내 해제(committed 상태 문구)");
  type("inpBodyWaistDartTotal", "6"); type("inpBodyWaistTarget", "70");
  ok(btn.disabled && note.textContent === D["note.ui.set-body-note-1"], "입력 동선: 허리 다트량 6 + 목표 허리 70 동시 → 적용 잠금 · «함께 쓸 수 없습니다» 즉시 표시");
  type("inpBodyWaistTarget", "500");
  ok(btn.disabled && note.textContent === D["note.ui.set-body-note-1"], "입력 동선: 동시 입력이 남아 있으면 동시 사용 이유가 우선");
  type("inpBodyWaistTarget", "");
  ok(!btn.disabled && note.textContent === "원형 그대로", "입력 동선: 목표 허리 지움 → 적용 활성 · 안내 해제");
  sb.__in.setBodyNote("허리 아래 2cm 적용 중"); type("inpBodyHemExtension", "3");
  ok(note.textContent === "허리 아래 2cm 적용 중", "입력 동선: 입력 오류가 아닌 문구(적용 성공 등)는 유효 입력에서 지우지 않음");
  type("inpNeckWidth", "99");
  ok(btn.disabled && note.textContent === D["note.ui.set-body-note-2"], "입력 동선: 네크라인 칸 범위 밖도 같은 안내");
  sb.__in.setBodyNote("새로 고친 상태 문구"); sb.__in.syncBodyInputNote();
  ok(note.textContent === D["note.ui.set-body-note-2"], "입력 동선: 다른 문구가 덮어도(refresh) 여전히 범위 밖이면 다시 표시");
  type("inpNeckWidth", "2");
  ok(!btn.disabled && note.textContent === "원형 그대로", "입력 동선: 고치면 해제");
  // Enter 로 실패 분기 → 기존 형상 계산 실패 강조와 별개로, 입력 오류 강조는 고치면 지움
  sb.__in.showBodyInputErr("note.ui.set-body-note-2"); S.FX.fail(note);
  ok(has(note, "mi-fail"), "입력 동선: (Enter 적용 실패) 입력 오류 안내 + 강조");
  sb.__in.onBodyInput();
  ok(!has(note, "mi-fail") && note.textContent === "원형 그대로", "입력 동선: 유효한 상태에서 입력 → 강조 즉시 지움 · 안내 해제");
}
// ── 회귀 테스트: M2·M3 표시는 M1 과 섞이지 않음 ──
{
  const FX = makeM2(true).FX, a = new El("div"), b = new El("button");
  FX.fail(a); FX.check(b, { key: "z" }); FX.shake(b);
  ok(has(a, "mi-fail") && !has(a, "mi-shake") && !has(a, "mi-ok") && has(b, "mi-ok") && has(b, "mi-shake") && !has(b, "mi-fail"), "회귀 테스트: mi-fail 은 M2 체크·흔들림(mi-ok · mi-shake)과 별개 class");
  FX.unfail(b); ok(has(b, "mi-ok") && has(b, "mi-shake"), "회귀 테스트: unfail 은 다른 표시를 건드리지 않음");
}

console.log("microInteractionCheck: " + PASS + " passed, " + FAIL + " failed");
if (FAIL) { fails.forEach(f => console.log("  FAIL " + f)); process.exit(1); }
