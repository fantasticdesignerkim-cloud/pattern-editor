// ══════════════════════════════════════════════
// microInteractionCheck.js — 마이크로 인터랙션(L-019, 표시 전용).
//   2단계 M4 버튼 누름: css/apple.css 의 «마이크로 인터랙션» 블록을 읽어
//   ① 블록 위치(배지 블록 뒤 · 스테퍼 블록 앞 · 스테퍼 = 파일 끝) ② 새 변수·색 리터럴 0 · 허용 토큰만
//   ③ 결정 테이블: 버튼 상태(활성/비활성) × 누름(:active) × 동작 줄이기(끔/켬) → 크기 변화 유무
//   ④ 동작 줄이기에서 새 transition·animation 이 꺼지는지 본다.
//   뒤 단계(M2·M3·M1)는 이 파일에 케이스를 더한다.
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
function parseRules(src) {
  const out = []; let i = 0;
  function rules(s, media) {
    let j = 0;
    while (j < s.length) {
      const open = s.indexOf("{", j); if (open < 0) break;
      const head = s.slice(j, open).trim();
      if (head.startsWith("@media")) {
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
  ok(R.length > 0 && R.every(r => /^\.btn(:not\(:disabled\):active|:active)?$/.test(r.sel)), "회귀(정적): M4 규칙은 .btn 계열 선택자만(" + R.map(r => r.sel).join(" | ") + ")");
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
  const motionProps = ["transition", "animation", "scale", "transform"];
  const moving = R.filter(r => r.media === null && motionProps.some(p => p in r.decls && r.decls[p] !== "none"));
  const reduced = R.filter(r => r.media === "(prefers-reduced-motion:reduce)");
  ok(moving.every(m => motionProps.filter(p => p in m.decls).every(p => reduced.some(r => r.sel === m.sel && r.decls[p] === "none"))), "회귀(정적): 움직임을 주는 규칙마다 동작 줄이기에서 같은 선택자·속성으로 none");
  ok(!/@keyframes/.test(blk) || /@media \(prefers-reduced-motion:reduce\)\{[^@]*animation:none/.test(blk), "회귀(정적): @keyframes 를 쓰면 동작 줄이기에서 animation:none");
}

// ── 캐시 토큰 ──
ok(V.isToken(V.assetToken(html, "css/apple.css")), "회귀(정적): css/apple.css ?v= 토큰 형식(YYYYMMDDNN)");

console.log("microInteractionCheck: " + PASS + " passed, " + FAIL + " failed");
if (FAIL) { fails.forEach(f => console.log("  FAIL " + f)); process.exit(1); }
