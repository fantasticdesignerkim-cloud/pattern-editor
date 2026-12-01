// ══════════════════════════════════════════════
// i18nLogicTextCheck.js — 다국어 0단계(2026-11-29): 화면 글자로 동작을 판정하던 22곳 점검
//   §1 바꾼 곳: 화면 글자 판정이 소스에서 사라졌는지 · 대신 상태값/코드로 판정하는지
//   §2 바꾼 함수 단위 동작(소스에서 함수만 떼어 실행 — 화면 글자를 바꿔도 판정이 같은지)
//   §3 보류한 곳: layer.js 치수 분류(#4)는 아직 글자 판정임을 기록 — 바뀌면 이 검사와 보고를 고친다.
//      #6~13(소매 제도 공식 파일 1015~1060행)은 보호 파일이라 이 단계에서 바꾸지 않았다(김님 승인 절차 필요) — 여기서는 읽지 않는다.
//   node test/harness/i18nLogicTextCheck.js
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();   // 앱 파일의 전역 t() — sandbox 에 t 가 없으면 ko t 를 넣는다(2b 뒷부분 ①)
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const SRC = f => fs.readFileSync(path.join(ROOT, "js", f), "utf8");
// 소스에서 이름 붙은 함수 하나를 중괄호 짝으로 떼어 낸다.
function fnSrc(src, name) {
  const i = src.indexOf("function " + name + "("); if (i < 0) return null;
  let k = src.indexOf("{", i), d = 0;
  for (let j = k; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}") { d--; if (!d) return src.slice(i, j + 1); } }
  return null;
}
function fakeEl(text) {
  return { textContent: text || "", style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } };
}

const UI = SRC("ui.js"), DM = SRC("dartMove.js"), RD = SRC("render.js"), DX = SRC("cutDxf.js"), PR = SRC("cutPrint.js"), CP = SRC("cutPrep.js"), SS = SRC("sleeveSplit.js"), DL = SRC("designLineTool.js"), LY = SRC("layer.js");

// ══ §1 바꾼 곳 — 소스 ══
ok(!/text\("btnDartMove"\)\s*===\s*"취소"/.test(UI) && /if \(dartBtnBusy\(\)\) return true;/.test(UI), "1#1: ui.js 다트 이동 중 판정 = data-state(«취소» 글자 아님)");
ok(!/textContent\.trim\(\)\s*===\s*"취소"/.test(UI) && /const label = dartBtnBusy\(\) \?/.test(UI), "1#2: ui.js 다트 버튼 aria 라벨 = data-state");
ok(!/===\s*"편집 종료"/.test(UI) && /state\.armEditMode \|\| state\.neckEditMode \|\| state\.sleeveEditMode/.test(UI), "1#3: ui.js 곡선 편집 중 = state 편집 모드 값(«편집 종료» 글자 아님)");
ok((DM.match(/setBtn\(t\("note\.dart-move\.btn-cancel"\), "#cc3333", true\)/g) || []).length === 2 && (DM.match(/setBtn\(t\("canvas\.main\.btn-dart-move"\), ""\)/g) || []).length === 2, "1#1: dartMove.js setBtn — «취소» 2곳만 busy=true");
ok(!/const isGuideText/.test(RD) && /if\(!isDimText\) el\.remove\(\);/.test(RD) &&!/다트시작\|다트끝\|안내점/.test(RD), "1#5: render.js 안내 글자 이름 정규식 제거");
ok(!/앱 기본값/.test(DX) && (DX.match(/row\.grain\.basisKind === "app"/g) || []).length === 2, "1#14·15: cutDxf.js 식서 APP/BOOK = basisKind");
ok(!/앱 기본값/.test(PR) && (PR.match(/grain\.basisKind === "app"/g) || []).length === 3 && /basisKind: g\.basisKind \|\| null/.test(PR), "1#16~18: cutPrint.js 식서 «앱 기본» = basisKind");
ok(/basisKind: "app" \}/.test(CP) && /basisKind: def\.basis \? \(def\.basisKind \|\| "book"\) : null/.test(CP), "1#14~18: cutPrep.js 식서 근거에 basisKind(app/book) 같이 담음");
ok(!/\/\^앞판\//.test(CP) && /typeof p\.labelSuffix === "string" \? nm \+ p\.labelSuffix/.test(CP), "1#19: cutPrep.js 앞판 쌍 이름 = labelSuffix(«앞판»으로 시작하는지 보지 않음)");
ok(!/\/\^시접 미완\//.test(CP) && /chordDartFinal\(q, sm\.ok && !nar \? sm\.points : null, nar\)/.test(CP), "1#20: cutPrep.js 다트 너치 좁은 시접 = 처음부터 시접 미완 사유를 만들지 않음(글자 거르기 없음)");
ok(!/\/다트 다리 위\//.test(SS) && !/\/다트를 포함\//.test(SS) && /c === "end-on-dartleg"/.test(SS) && /c === "arc-has-dart"/.test(SS), "1#21·22: sleeveSplit.js 사유 = designLineTool 거부 code");
ok(/code: "end-on-dartleg", reason: t\("err\.design-line-tool\.boundary-plan-4"\)/.test(DL) && /code: "arc-has-dart", reason: t\("err\.design-line-tool\.boundary-plan-7"\)/.test(DL) && require("./i18nT").t("err.design-line-tool.boundary-plan-4") === "대체선 끝점이 다트 다리 위 — 후속 지원" && require("./i18nT").t("err.design-line-tool.boundary-plan-7") === "대체 arc 가 다트를 포함 — 후속 지원", "1#21·22: designLineTool 거부에 code 추가(사유 ko 글자 그대로)");

// ══ §2 함수 단위 동작 ══
{ // setBtn → data-state · 글자 그대로
  const b = fakeEl("다트이동 시작"), sb = { document: { getElementById: id => id === "btnDartMove" ? b : null } };
  vm.runInNewContext(fnSrc(DM, "setBtn") + "; setBtn('취소', '#cc3333', true); var s1 = document.getElementById('btnDartMove').getAttribute('data-state'), t1 = document.getElementById('btnDartMove').textContent; setBtn('다트이동 시작', ''); var s2 = document.getElementById('btnDartMove').getAttribute('data-state');", sb);
  ok(sb.s1 === "busy" && sb.t1 === "취소" && sb.s2 === "idle" && b.textContent === "다트이동 시작", "2#1: setBtn — busy/idle 를 data-state 로 · 버튼 글자는 그대로");
}
{ // dartBtnBusy — 글자가 무엇이든 data-state 로만
  const b = fakeEl("Cancel"), sb = { document: { getElementById: () => b } };
  const f = fnSrc(UI, "dartBtnBusy");
  b.attrs["data-state"] = "busy"; const r1 = vm.runInNewContext(f + "; dartBtnBusy()", sb);
  b.textContent = "취소"; b.attrs["data-state"] = "idle"; const r2 = vm.runInNewContext(f + "; dartBtnBusy()", sb);
  delete b.attrs["data-state"]; const r3 = vm.runInNewContext(f + "; dartBtnBusy()", sb);
  ok(r1 === true && r2 === false && r3 === false, "2#1·2: dartBtnBusy — 글자(Cancel/취소)와 무관 · data-state 로만 판정 · 속성 없으면 idle");
}
{ // sideLabel — 조각 이름 뒤에 붙은 말(labelSuffix)로
  const f = fnSrc(CP, "sideLabel"), sb = { sideName: (s, base) => (s === "R" ? "오른" : "왼") + (base === "front" ? "앞판" : "소매") };
  vm.runInNewContext(f, sb);
  const L = (label, sfx, side, base) => sb.sideLabel(sfx == null ? { label } : { label, labelSuffix: sfx }, side, base);
  ok(L("앞판", "", "R", "front") === "오른앞판" && L("앞판(허리 위)", "(허리 위)", "L", "front") === "왼앞판(허리 위)" && L("앞판(여밈·안단 포함)", "(여밈·안단 포함)", "R", "front") === "오른앞판(여밈·안단 포함)",
    "2#19: sideLabel — 앞판/앞판(허리 위)/앞판(여밈·안단 포함) 이름이 예전과 같음");
  ok(L("Front (above waist)", " (above waist)", "R", "front") === "오른앞판 (above waist)" && L("소매", null, "R", "sleeve-sleeve") === "오른소매 · 소매", "2#19: sideLabel — 라벨 글자가 달라도(번역) 같은 규칙 · 다른 조각은 종전대로");
}
{ // _bndReason — code 로만
  const f = fnSrc(SS, "_bndReason"); const sb = {}; vm.runInNewContext(f, sb);
  const a = sb._bndReason({ code: "end-on-dartleg", reason: "x" }), b = sb._bndReason({ code: "arc-has-dart", reason: "y" }), c = sb._bndReason({ reason: "대체선 끝점이 다트 다리 위 — 후속 지원" });
  ok(/V 다리 위/.test(a) && /V 를 품음/.test(b) && c === "대체선 끝점이 다트 다리 위 — 후속 지원", "2#21·22: _bndReason — code 로 사유 선택 · code 없으면 원래 사유 그대로");
}
{ // chordDartFinal(skipNotch) — 다리는 그대로, 너치·시접 사유 없음
  const f = fnSrc(CP, "chordDartFinal"), sb = { NOTCH_MAX_CM: 0.3, pt: p => ({ x: p.x, y: p.y }), r4: x => Math.round(x * 1e4) / 1e4, rayHitPoly: () => null };
  vm.runInNewContext(f, sb);
  const q = { edgeId: "shoulder", legs: [1, 2], apex: { x: 0, y: 0 }, newMouthA: { x: 1, y: -5 }, newMouthB: { x: -1, y: -5 } };
  const s1 = sb.chordDartFinal(q, null, true), s0 = sb.chordDartFinal(q, null, false);
  ok(s1.legs.length === 2 && s1.notches.length === 0 && s1.why.length === 0 && s0.why.length === 2 && /^시접 미완/.test(s0.why[0]), "2#20: chordDartFinal — 좁은 시접(skipNotch)이면 다리 2·너치 0·사유 없음 · 아니면 종전 사유");
}

// ══ §3 보류 ══
ok(/뒤암홀\|앞암홀\|총이세\|뒤이세\|앞이세\|뒤AH\|앞AH\|EL\|SL/.test(LY), "3#4: 보류 — layer.js 치수 분류는 아직 글자 정규식(그 글자를 만드는 쪽이 보호 파일)");

console.log("i18nLogicTextCheck: " + PASS + " passed, " + FAIL + " failed");
fails.forEach(f => console.log("  FAIL " + f));
process.exit(FAIL ? 1 : 0);
