// ══════════════════════════════════════════════
// dartObserverLangCheck.js — 다트이동 버튼 감시(MutationObserver → refresh)와 언어 전환(2026-12-14)
//   ui.js 의 실제 감시 블록 원문 + 실제 i18n.js · ko/en/ja 사전을 vm 에 올린다. DOM 은 최소 가짜(버튼 글자를 바꾸면 감시 콜백이 microtask 로 온다).
//   §1 언어 전환: refresh 는 그대로 돈다(버튼 글자 번역 유지) · refresh 가 소매 안내를 덮어써도 전환 전 안내가 새 언어로 남는다
//   §2 실제 전이(언어 전환 아님): refresh 가 소매 안내를 덮어쓴다(이전 동작 그대로)
//   §3 표지 해제: 버튼을 안 바꾼 전환 뒤에도 다음 실제 전이를 삼키지 않는다 · 기억 안 한 글자(문자열 안내)는 되돌리지 않는다
//   §4 음성 대조: 옛 감시(new MutationObserver(refresh))면 §1 이 실패한다 — 이 하네스가 회귀를 잡는다는 확인
//   node test/harness/dartObserverLangCheck.js
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const HANGUL = /[가-힣]/;
const flush = () => new Promise(r => setTimeout(r, 0));

const UI = read("js/ui.js");
const A0 = UI.indexOf('    const dart = document.getElementById("btnDartMove");'), A1 = UI.indexOf('    const hint = document.getElementById("dartMoveHint");', A0);
const BLOCK = A0 > 0 && A1 > A0 ? UI.slice(A0, A1) : null;
const OLD_BLOCK = `    const dart = document.getElementById("btnDartMove");
    if (dart) {
      new MutationObserver(refresh)
        .observe(dart, { childList: true, characterData: true, subtree: true });
    }
`;

// 한 세션: 가짜 DOM + 실제 i18n + 감시 블록. refresh 는 실제처럼 버튼 하나를 t() 로 다시 쓰고(번역은 refresh 몫) 소매 안내를 상태 안내로 덮어쓴다.
function session(block) {
  const observers = [];
  const mkEl = (id, text) => {
    let tc = text;
    const el = { id, attrs: {}, getAttribute(k) { return this.attrs[k] === undefined ? null : this.attrs[k]; }, setAttribute(k, v) { this.attrs[k] = String(v); }, isConnected: true,
      get textContent() { return tc; },
      set textContent(v) { const ch = String(v) !== tc; tc = String(v); if (ch) observers.filter(o => o.target === el && !o.pending).forEach(o => { o.pending = true; queueMicrotask(() => { o.pending = false; o.cb([]); }); }); } };
    return el;
  };
  const dart = mkEl("btnDartMove", ""), note = mkEl("designSleeveNote", ""), other = mkEl("btnStartDesign", "");
  dart.attrs["data-i18n"] = "canvas.main.btn-dart-move";
  const els = { btnDartMove: dart, designSleeveNote: note, btnStartDesign: other };
  const root = { setAttribute() {}, getAttribute: () => null };
  const sb = {
    window: {}, navigator: { languages: ["ko"] }, Intl, Object, Array, String, Number, Math, isFinite, Promise, queueMicrotask,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    document: { documentElement: root, readyState: "complete", addEventListener() {}, createElement: () => ({}), head: { appendChild() {} },
      getElementById: id => els[id] || null,
      querySelectorAll: sel => sel === "[data-i18n]" ? [dart] : [] },
    MutationObserver: class { constructor(cb) { this.cb = cb; } observe(target) { observers.push({ target, cb: this.cb, pending: false }); } disconnect() {} },
  };
  sb.globalThis = sb; vm.createContext(sb);
  ["ko", "en", "ja"].forEach(L => vm.runInContext(read("js/locales/" + L + ".js"), sb, { filename: L + ".js" }));
  vm.runInContext(read("js/i18n.js"), sb, { filename: "i18n.js" });
  const I = sb.window.i18n; sb.i18n = I; sb.t = I.t;
  dart.textContent = I.t("canvas.main.btn-dart-move");   // 마크업 원문(ko)
  const S = { I, dart, note, other, refreshes: 0 };
  sb.refresh = () => { S.refreshes++; other.textContent = I.t("note.ui.sleeve-base-note"); I.show(note, I.msg("note.ui.sleeve-base-note")); };
  vm.runInContext(block, sb, { filename: "ui.js#btnDartMove-observer" });
  return S;
}
// 소매 적용 실패 즉시 안내(실제 키 · 사유는 lazy) — rejectT 가 쓰는 모양
const REJECT = I => I.msg("note.ui.sleeve-t-reject-unable", { reason: I.lazy(() => I.t("err.sleeve-t.bodice-not-a-view")) });

async function scenario1(block) {
  const S = session(block), I = S.I;
  I.show(S.note, REJECT(I)); const koNote = S.note.textContent;
  I.setLang("en", false); await flush();
  const en = { note: S.note.textContent, dart: S.dart.textContent, other: S.other.textContent, refreshes: S.refreshes };
  I.setLang("ja", false); await flush();
  const ja = { note: S.note.textContent, dart: S.dart.textContent, other: S.other.textContent, refreshes: S.refreshes };
  return { S, I, koNote, en, ja };
}

(async function main() {
  ok(!!BLOCK && /btnDartMove/.test(BLOCK) && /MutationObserver/.test(BLOCK) && /\.observe\(dart, \{ childList: true, characterData: true, subtree: true \}\)/.test(BLOCK), "0: ui.js 다트이동 버튼 감시 블록 원문 찾음");
  if (!BLOCK) return;

  // ── §1 언어 전환 ──
  {
    const r = await scenario1(BLOCK), I = r.I;
    ok(r.en.refreshes === 1 && r.ja.refreshes === 2, "1: 언어 전환마다 refresh 는 그대로 돈다 (" + r.en.refreshes + "," + r.ja.refreshes + ")");
    ok(r.en.dart === I.t("canvas.main.btn-dart-move") || !HANGUL.test(r.en.dart), "1: 버튼 글자 번역(en)");
    ok(!HANGUL.test(r.en.other) && !HANGUL.test(r.ja.other) && r.en.other !== r.ja.other, "1: refresh 가 t() 로 쓰는 글자는 새 언어로");
    ok(/^Sleeve Ⓣ cannot be applied: /.test(r.en.note) && !HANGUL.test(r.en.note), "1: en 전환 뒤 소매 안내 = 적용 실패 안내 유지(새 언어) [" + r.en.note.slice(0, 50) + "]");
    ok(/^袖 Ⓣ 適用不可: /.test(r.ja.note) && !HANGUL.test(r.ja.note), "1: ja 전환 뒤 소매 안내 = 적용 실패 안내 유지 [" + r.ja.note.slice(0, 30) + "]");
    I.setLang("ko", false); await flush();
    ok(r.S.note.textContent === r.koNote, "1: ko 로 돌리면 원래 ko 안내(바이트 동일)");
  }

  // ── §2 실제 전이 ──
  {
    const S = session(BLOCK), I = S.I;
    I.show(S.note, REJECT(I)); I.setLang("en", false); await flush();
    S.dart.textContent = "Cancel dart move"; await flush();   // 다트 이동 시작·취소처럼 앱이 버튼 글자를 바꾼다
    ok(S.refreshes === 2 && S.note.textContent === I.t("note.ui.sleeve-base-note"), "2: 실제 전이 = refresh 가 소매 안내를 상태 안내로(이전 동작) [" + S.note.textContent.slice(0, 40) + "]");
  }

  // ── §3 표지 해제 · 문자열 안내 ──
  {
    const S = session(BLOCK), I = S.I;
    I.setLang("en", false); await flush(); const n0 = S.refreshes;
    I.show(S.note, REJECT(I));
    I.setLang("en", false); await flush();   // 같은 언어 — 버튼 글자 무변경 → 감시 콜백 없음
    ok(S.refreshes === n0, "3: 버튼 글자가 안 바뀐 전환 = refresh 없음");
    S.dart.textContent = "Cancel dart move"; await flush();
    ok(S.refreshes === n0 + 1 && S.note.textContent === I.t("note.ui.sleeve-base-note"), "3: 그 뒤 실제 전이를 삼키지 않는다(표지 해제)");
    const T = session(BLOCK);
    T.I.show(T.note, "plain"); T.I.setLang("ja", false); await flush();
    ok(T.note.textContent === T.I.t("note.ui.sleeve-base-note"), "3: 기억 안 한 문자열 안내는 되돌리지 않는다(refresh 결과 그대로)");
  }

  // ── §4 음성 대조 ──
  {
    const r = await scenario1(OLD_BLOCK);
    ok(/^Block sleeve values/.test(r.en.note) && /^原型の袖の基準値/.test(r.ja.note), "4: 옛 감시면 en 전환 때 적용 실패 안내가 상태 안내로 덮인다(이 하네스가 회귀를 잡음)");
  }

  // ── §5 다른 거부 경로(Ⓡ · 공용 키 note.ui.sleeve-reject-*) — 유지·번역·ko 바이트·정리 ──
  {
    ok(UI.indexOf('setSleeveNote(i18n.msg(sleeveROn(project) ? "note.ui.sleeve-reject-blocked" : pre ? "note.ui.sleeve-reject-unable" : "note.ui.sleeve-reject-keep", { sym: "Ⓡ", reason: i18n.saved(text) }));') >= 0
      && UI.indexOf("소매 Ⓡ 차단: ") < 0 && UI.indexOf('"소매 Ⓡ 적용 불가: "') < 0, "5: rejectR 공용 키 사용 · 옛 한글 접두 없음");
    const S = session(BLOCK), I = S.I;
    const reasonKo = I.t("note.ui.sleeve-base-note");   // 번역 키가 있는 저장 문구(ko 원문) 대역
    const R = kind => I.msg("note.ui.sleeve-reject-" + kind, { sym: "Ⓡ", reason: I.saved(reasonKo) });
    ok(String(R("unable")) === "소매 Ⓡ 적용 불가: " + reasonKo + " · 이전 소매 유지" && String(R("blocked")) === "소매 Ⓡ 차단: " + reasonKo + " · 완료 불가" && String(R("keep")) === reasonKo + " · 이전 소매 유지", "5: ko 바이트 = 이전 하드코딩 문구");
    I.show(S.note, R("unable")); const ko = S.note.textContent;
    I.setLang("en", false); await flush(); const en = S.note.textContent;
    I.setLang("ja", false); await flush(); const ja = S.note.textContent;
    ok(/^Sleeve Ⓡ cannot be applied: .* · previous sleeve kept$/.test(en) && !HANGUL.test(en), "5: en 전환 뒤 Ⓡ 거부 유지·번역 [" + en.slice(0, 40) + "]");
    ok(/^袖 Ⓡ 適用不可: .* · 以前の袖を保持$/.test(ja) && !HANGUL.test(ja), "5: ja 전환 뒤 Ⓡ 거부 유지·번역 [" + ja.slice(0, 30) + "]");
    I.setLang("ko", false); await flush();
    ok(S.note.textContent === ko, "5: ko 복귀 바이트 동일");
    I.show(S.note, I.msg("note.ui.sleeve-base-note"));   // 정상 적용·리셋은 setSleeveNote 로 새 안내를 쓴다
    I.setLang("en", false); await flush();
    ok(S.note.textContent === I.t("note.ui.sleeve-base-note"), "5: 새 안내로 바뀐 뒤 전환은 옛 거부를 되살리지 않는다(정리)");
  }
})().then(() => {
  console.log(`dartObserverLangCheck: ${PASS} passed, ${FAIL} failed`);
  if (FAIL) { fails.forEach(f => console.log("  ✗ " + f)); process.exitCode = 1; }
}, e => { console.log("dartObserverLangCheck: 예외 — " + (e && e.stack || e)); process.exitCode = 1; });
