// ══════════════════════════════════════════════
// noteBriefCheck.js — 상태 줄 간소화(DOROBO-OUTLINE-1222 3단계 · 2026-12-22)
//   §1 i18n.brief 구조: 요소·id 그대로 · 짧은 줄(.nb-s) + <details class="nb-more"><summary>자세히</summary><div class="nb-l">긴 문장</div></details>
//   §2 다시 써도 같은 노드(펼침 유지) · 긴 문장 없으면 «자세히» 숨김 · 둘 다 비면 요소를 비움(:empty) · 색 = data-tone
//   §3 언어 전환 → 짧은 줄·긴 문장·«자세히» 모두 다시 그림 · DOM 을 못 만드는 요소는 show(긴 문장) 그대로 · briefText = 긴 문장
//   §4 소스: 대상 note 6개 + 미적용 줄 + 재완료 경고가 brief 로 쓰이고, 접혀도 보여야 할 것(차단 사유·재완료·입력 오류·적용 실패)은 짧은 줄에 있다
//   §5 사전: note.brief.* 키가 ko·en·ja 에 모두 있다 · LOCALE_VER 갱신
//   실제 js/i18n.js 를 vm 에 올린다(최소 DOM 모의) · 실제 localStorage·제품 origin 무접촉.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ok " + m); } else { fail++; console.log("  FAIL " + m); } }

// ── 최소 DOM: children · className · hidden · attribute · textContent(자식 글자 합 · 쓰면 자식 전부 교체) · querySelector(":scope > a > b")
class El {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.ownerDocument = doc; this.children = []; this.className = ""; this.hidden = false; this.attrs = {}; this.text = ""; this.isConnected = true; this.parentNode = null; }
  get textContent() { return this.children.length ? this.children.map(c => c.textContent).join("") : this.text; }
  set textContent(v) { this.children.forEach(c => { c.parentNode = null; c.isConnected = false; }); this.children = []; this.text = String(v); }
  appendChild(c) { c.parentNode = this; this.children.push(c); this.text = ""; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  querySelector(sel) {
    const steps = sel.replace(/^:scope\s*>\s*/, "").split(/\s*>\s*/);
    const match = (e, s) => s[0] === "." ? (" " + e.className + " ").indexOf(" " + s.slice(1) + " ") >= 0 : e.tagName === s.toUpperCase();
    let cur = [this];
    steps.forEach(s => { cur = [].concat(...cur.map(e => e.children.filter(c => match(c, s)))); });
    return cur[0] || null;
  }
}
function boot(withEn) {
  const root = { setAttribute() {} };
  const doc = { documentElement: root, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], getElementById: () => null, head: { appendChild(s) { if (s.onload) s.onload(); } } };
  doc.createElement = tag => new El(tag, doc);
  const sb = { window: {}, navigator: { languages: ["ko"] }, Intl, Object, Array, String, Number, Math, isFinite,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, document: doc };
  sb.globalThis = sb; vm.createContext(sb);
  vm.runInContext(read("js/locales/ko.js"), sb, { filename: "ko.js" });
  if (withEn) vm.runInContext(read("js/locales/en.js"), sb, { filename: "en.js" });
  vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  return { I: sb.window.i18n, doc, sb };
}
const { I, doc } = boot(true);
const note = () => { const e = new El("div", doc); e.className = "row note"; e.id = "designResultStatusNote"; return e; };
const parts = e => ({ s: e.querySelector(":scope > .nb-s"), d: e.querySelector(":scope > .nb-more"), sm: e.querySelector(":scope > .nb-more > summary"), l: e.querySelector(":scope > .nb-more > .nb-l") });

// §1
ok(typeof I.brief === "function" && typeof I.briefText === "function", "1: i18n.brief · i18n.briefText 공개");
{
  const e = note();
  I.brief(e, I.msg("note.brief.ready"), I.msg("note.ui.design-status-ready"), "ok");
  const p = parts(e);
  ok(e.id === "designResultStatusNote" && e.className === "row note", "1: 요소·id·class 그대로");
  ok(e.children.length === 2 && p.s && p.d && p.d.tagName === "DETAILS" && p.sm && p.l, "1: 짧은 줄 + details(summary · 긴 문장) 두 자식");
  ok(p.s.textContent === "완료 가능" && p.sm.textContent === "자세히" && p.l.textContent === "Design 완료 가능 · 세션 전용", "1: 짧은 줄 «완료 가능» · «자세히» · 긴 문장 = 기존 문장 그대로");
  ok(e.getAttribute("data-tone") === "ok" && !p.s.hidden && !p.d.hidden, "1: 색 = data-tone(ok) · 두 칸 보임");
  ok(I.briefText(e) === "Design 완료 가능 · 세션 전용", "1: briefText = 긴 문장");
}
// §2
{
  const e = note();
  I.brief(e, "짧음", "긴 문장 A", "warn");
  const p0 = parts(e); p0.d.open = true;
  I.brief(e, "짧음 2", "긴 문장 B", null);
  const p1 = parts(e);
  ok(p1.s === p0.s && p1.d === p0.d && p1.d.open === true && p1.l.textContent === "긴 문장 B" && p1.s.textContent === "짧음 2", "2: 다시 써도 같은 노드 · 펼침 유지 · 글자만 바뀜");
  ok(e.getAttribute("data-tone") === null, "2: tone 없음 → data-tone 제거");
  I.brief(e, "오류 전문", "", "err");
  ok(parts(e).d.hidden === true && parts(e).s.hidden === false && I.briefText(e) === "오류 전문", "2: 긴 문장 없음 → «자세히» 숨김 · 짧은 줄만(briefText = 짧은 줄)");
  I.brief(e, "", "");
  ok(e.children.length === 0 && e.textContent === "", "2: 둘 다 비면 요소를 비운다(.row.note:empty 로 숨음)");
  e.textContent = "앱이 직접 쓴 글자";
  I.brief(e, "다시", "긴 문장");
  ok(e.children.length === 2 && parts(e).s.textContent === "다시", "2: 다른 경로가 글자로 덮은 뒤에도 다시 짧은 줄 + 자세히로 만든다");
}
// §3
{
  const e = note();
  I.brief(e, I.msg("note.brief.check-n", { n: 2 }), I.msg("note.ui.status-check", { why: I.lazy(() => I.t("note.brief.cut-ready")) }), "warn");
  ok(parts(e).s.textContent === "확인 필요 2건", "3: ko 짧은 줄");
  I.setLang("en", false);
  const p = parts(e);
  ok(p.s.textContent === "2 to check" && p.sm.textContent === "More" && /✓ Ready to cut/.test(p.l.textContent), "3: en 전환 → 짧은 줄·«자세히»·긴 문장 모두 다시 그림 (" + p.s.textContent + " / " + p.sm.textContent + " / " + p.l.textContent + ")");
  I.setLang("ko", false);
  ok(parts(e).s.textContent === "확인 필요 2건" && parts(e).sm.textContent === "자세히", "3: ko 로 돌리면 원래대로");
  const fake = { textContent: "", isConnected: true };   // DOM 을 못 만드는 요소(테스트용 가짜) → show(긴 문장)
  I.brief(fake, "짧음", I.msg("note.ui.design-status-ready"), "ok");
  ok(fake.textContent === "Design 완료 가능 · 세션 전용", "3: DOM 없는 요소 → 긴 문장 그대로(옛 동작)");
  const fake2 = { textContent: "", isConnected: true }; I.brief(fake2, "짧음만", "");
  ok(fake2.textContent === "짧음만", "3: DOM 없는 요소 · 긴 문장 없음 → 짧은 줄");
}

// §4 소스
const UI = read("js/ui.js"), CP = read("js/cutPrep.js");
const body = (src, name) => { const i = src.indexOf("function " + name + "("); if (i < 0) return ""; let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (!d) return src.slice(i, k + 1); } } return ""; };
{
  const upd = body(UI, "updateDesignResultUI"), bc = body(UI, "updateBodiceCheckpointUI"), view = body(UI, "bodiceStatusView");
  ok(!/i18n\.show\((checkNote|statusNote)/.test(upd + bc + body(UI, "onCompleteBodice") + body(UI, "onCompleteDesign")), "4: Design·몸판 결과/상태 줄은 brief 로만 쓴다(i18n.show 직접 없음)");
  ok(/brief\(checkNote, why0, i18n\.msg\("note\.ui\.status-check", \{ why: why0 \}\), "warn"\)/.test(upd), "4: Design 검사 걸림 = 짧은 줄이 첫 사유 자체(주황) · 자세히 = 기존 «완료 전 검사» 문장");
  ok(/note\.brief\.check-ok-none/.test(upd) && /c\._collarNone/.test(upd), "4: 칼라 없음 통과 = 짧은 줄 «칼라 없음»");
  ok(/note\.brief\.check-n", \{ n: c\.fails\.length \}/.test(upd) && /note\.brief\.changed"/.test(upd) && /note\.brief\.design-done"/.test(upd) && /note\.brief\.ready"/.test(upd), "4: Design 상태 = 완료 가능 / 확인 필요 N건 / 변경됨 · 다시 완료 / ✓ Design 완료");
  ok(/note\.brief\.check-n-why", why\)/.test(view) && /note\.brief\.changed-why", why\)/.test(view) && /note\.brief\.bodice-done"/.test(view), "4: 몸판 완료 차단 사유(why.v)는 짧은 줄에 남는다(미완료·변경됨 모두)");
  ok(/canComplete: ok, text: text, short: short, tone: tone, done: hasLatest && !changed/.test(view), "4: bodiceStatusView 버튼 활성(canComplete)·완료 판정(done) 그대로 · 짧은 줄만 추가");
  ok(/brief\(statusNote, view\.short, view\.text, view\.tone\)/.test(bc) && /btn\.disabled = !view\.canComplete/.test(bc), "4: 몸판 상태 줄 = 짧은 줄 + 기존 문장 · 완료 버튼 = canComplete");
  ok(/note\.ui\.status-cannot"[^;]*"", "err"\)/.test(body(UI, "onCompleteBodice")) && /note\.ui\.status-cannot"[^;]*"", "err"\)/.test(body(UI, "onCompleteDesign")), "4: 완료 실패(완료 불가: 사유)는 짧은 줄 전문(빨강)");
  ok(/brief\(el, i18n\.msg\("note\.brief\.downstream"\), i18n\.msg\("note\.ui\.bodice-downstream-notice"\), "warn"\)/.test(body(UI, "syncBodiceDownstreamNote")), "4: 뒤 단계 재완료 경고 = 짧은 줄(주황) + 기존 문장");
  ok(/function setBodyNote\(txt\) \{ bodyInputErrKey = null; brief\(document\.getElementById\("designBodyNote"\), txt, "", "err"\); \}/.test(UI), "4: 입력 오류·적용 실패(setBodyNote) = 짧은 줄 전문(빨강)");
  ok(/setBodySummary\(i18n\.msg\("note\.brief\.body-restored"\), i18n\.msg\("note\.ui\.set-body-note-3"\)\)/.test(body(UI, "onApplyBodyLength")) && /setCommittedBodySummary\(project\)/.test(body(UI, "updateDesignBodyPanel")), "4: 적용 상태 = 짧은 줄(N항목/조정 없음/복원) + 기존 요약 문장");
  ok(/note\.brief\.pending"/.test(body(UI, "syncBodyGroups")) && /note\.brief\.input-error"/.test(body(UI, "syncBodyGroups")), "4: 미적용·입력 오류 그룹 이름은 짧은 줄에 남는다");
  ok(/note\.brief\.side"/.test(bc) && /note\.ui\.bc-side-unmeasured"/.test(bc) && /note\.brief\.legacy-hem"/.test(bc), "4: 몸판 검사 줄 = 옆선 판정 + 옛 밑단 안내 표시 · 계측값은 자세히");
  ok(/setBrief\(ready \? globalThis\.t\("note\.brief\.cut-ready"\) : globalThis\.t\("note\.cut-prep\.set-note-4"/.test(CP) && /i18n\.briefText \? i18n\.briefText\(nt\)/.test(CP), "4: 재단 준비 줄 = «✓ 재단 가능» / 막힌 사유 전문(접혀도 보임) · focusPiece 사유 = 긴 문장");
}
{
  const html = read("index.html");
  ["designResultCheckNote", "designResultStatusNote", "cutPrepNote", "designBodiceCheckNote", "designBodiceStatusNote", "designBodyNote", "bodyPendingNote"]
    .forEach(id => ok(new RegExp('id="' + id + '"[^>]*aria-live="polite"').test(html), "4: #" + id + " 요소·aria-live 그대로"));
  const css = read("css/apple.css");
  ok(/\.row\.note\[data-tone="ok"\]>\.nb-s\{color:var\(--ax-green\)\}/.test(css) && /\.row\.note\[data-tone="warn"\]>\.nb-s\{color:var\(--ax-orange\)\}/.test(css) && /\.row\.note\[data-tone="err"\]>\.nb-s\{color:var\(--ax-red\)\}/.test(css), "4: 색 = data-tone(초록·주황·빨강) — 글자와 함께");
  ok(/\.nb-more\[open\]\{flex-basis:100%\}/.test(css), "4: «자세히» 펼치면 한 줄 전체");
  // 배포 전 보완(2026-12-23): 상단 고정 검사 줄의 걸림 사유(예: 칼라 완료 필요 · «칼라 없음 적용»)는 접힌 채로 끝까지 읽힌다 — 말줄임은 통과(ok)일 때만.
  {
    const sel = '.insp[data-panel="design-body"] .insp-top>#designResultCheckNote';
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const ellRules = css.split("}").filter(r => /text-overflow:ellipsis/.test(r) && r.indexOf("#designResultCheckNote") >= 0);
    ok(ellRules.length > 0 && ellRules.every(r => r.indexOf('#designResultCheckNote[data-tone="ok"]>.nb-s') >= 0), "4: 검사 줄 말줄임은 통과(data-tone=ok)일 때만");
    ok(new RegExp(esc(sel + ':not([data-tone="ok"])') + "\\{[^}]*flex-basis:100%").test(css), "4: 걸림 사유 검사 줄은 한 줄 전체를 쓴다");
    ok(new RegExp(esc(sel + ':not([data-tone="ok"])>.nb-s') + "\\{[^}]*white-space:normal").test(css), "4: 걸림 사유 짧은 줄은 줄바꿈(접혀도 끝까지)");
  }
}
// §5 사전
{
  const keysOf = f => { const sb = { window: {} }; vm.createContext(sb); vm.runInContext(read("js/locales/" + f), sb); const L = sb.window.DOROBO_LOCALES; return L[Object.keys(L)[0]]; };
  const ko = keysOf("ko.js"), en = keysOf("en.js"), ja = keysOf("ja.js");
  const bk = Object.keys(ko).filter(k => /^note\.brief\./.test(k));
  ok(bk.length >= 20, "5: note.brief.* 키 " + bk.length + "개");
  ok(bk.every(k => typeof en[k] === "string" && en[k] && typeof ja[k] === "string" && ja[k]), "5: en·ja 에 모두 있다");
  const used = new Set((UI + CP + read("js/i18n.js")).match(/note\.brief\.[a-z-]+/g));
  ok(bk.every(k => used.has(k)), "5: 쓰지 않는 키 없음");
  ok([...used].every(k => ko[k]), "5: 코드가 쓰는 키는 ko 에 있다");
  ok(ko["note.brief.check-ok-none"].indexOf("칼라 없음") >= 0 && ko["note.brief.downstream"].indexOf("다시 완료") >= 0 && ko["note.brief.changed"].indexOf("다시 완료") >= 0, "5: ko 짧은 줄이 «칼라 없음»·«다시 완료» 를 말한다");
  const lv = (/var LOCALE_VER = "(\d+)"/.exec(read("js/i18n.js")) || [])[1];
  ok(lv === "2026122901", "5: LOCALE_VER = 2026122901");
}

console.log("══════════════════════════════════════════════");
console.log("noteBriefCheck: " + pass + " passed, " + fail + " failed");
process.exitCode = fail ? 1 : 0;
