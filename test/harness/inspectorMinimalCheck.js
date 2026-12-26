// ══════════════════════════════════════════════
// inspectorMinimalCheck.js — 디자인 패널 간결화(DOROBO-INSPECTOR-MINIMAL-01)
//   1단계 «위쪽 상태 한 줄»: 막는 이유가 있으면 검사 줄만 · 통과면 상태 줄만 · 재단 줄은 Design 완료 뒤 막힌 때만(사유 전문) ·
//   «Design 형상 완료»는 누를 수 있을 때만. 숨김은 화면 표시만 — 글자·완료 조건·버튼 동작은 그대로.
//   화면에 실제로 보이는지는 브라우저 확인 몫이고, 여기서는 규칙의 조건과 updateDesignResultUI 의 실행 결과를 본다.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ok " + m); } else { fail++; console.log("  FAIL " + m); } }
const UI = read("js/ui.js"), CP = read("js/cutPrep.js"), css = read("css/apple.css").replace(/\/\*[\s\S]*?\*\//g, "");
const fnOf = name => { const i = UI.indexOf("  function " + name + "("), j = UI.indexOf("\n  }\n", i); return i < 0 || j < 0 ? "" : UI.slice(i, j + 4); };

// §1 표시 규칙
{
  const P = '.insp[data-panel="design-body"] ', hid = css.split("}").filter(r => r.indexOf("clip-path:inset(50%)") >= 0 && r.indexOf(".insp-top") >= 0).map(r => r.split("{")[0].trim()).join(",");
  ok(hid.indexOf(P + '.insp-top>#designResultCheckNote[data-tone="ok"]') >= 0, "1: 검사 통과 줄은 화면에서 숨긴다");
  ok(hid.indexOf(P + '.insp-top:has(>#designResultCheckNote[data-tone="warn"])>#designResultStatusNote') >= 0, "1: 막는 이유가 있으면 상태 줄을 숨긴다(이유 한 줄만)");
  ok(hid.indexOf(P + '.insp-top>#cutPrepNote[data-tone="ok"]:has(>.nb-s)') >= 0 && hid.indexOf(P + '.insp-top:not(:has(>#designResultStatusNote[data-done]))>#cutPrepNote:has(>.nb-s)') >= 0, "1: 재단 줄은 Design 완료 뒤 막힌 때만 · 재단 열기 실패 안내(.nb-s 없음)는 늘 보인다");
  ok(!/#designResultCheckNote(?!\[data-tone="ok"\]|\[data-tone="warn"\]\))/.test(hid), "1: 막는 이유 줄 자체는 숨김 대상이 아니다");
  ok(/\.insp-top>\.design-complete-head:has\(>#btnCompleteDesign:disabled\),/.test(css), "1: 누를 수 없는 «Design 형상 완료»는 자리까지 숨긴다(초점도 안 간다)");
  ok(/\.insp-top:has\(>#designResultStatusNote\[data-done\]\)>\.design-complete-head\{display:none\}/.test(css), "1: «✓ Design 완료»일 때도 버튼을 숨긴다");
  ok(/setBrief\(ready \? globalThis\.t\("note\.brief\.cut-ready"\) : globalThis\.t\("note\.cut-prep\.set-note-4"/.test(CP), "1: 재단이 막힌 이유는 «자세히» 없이 짧은 줄에 전문");
}
// §2 updateDesignResultUI 실행: 완료 표식(data-done) · 버튼 활성 · 숨는 버튼의 초점
{
  const E = {}, doc = { activeElement: null };
  const el = id => E[id] || (E[id] = { id, disabled: false, attrs: {}, short: "", tone: null, setAttribute(k, v) { this.attrs[k] = String(v); }, removeAttribute(k) { delete this.attrs[k]; }, focus() { doc.activeElement = this; } });
  const tab = el("tab");
  doc.getElementById = id => ["designResultCheckNote", "designResultStatusNote", "btnCompleteDesign"].indexOf(id) >= 0 ? el(id) : id === "designSubtabs" ? { querySelector: () => tab } : null;
  const S = { ok: false, latest: null, changed: false };
  const res = { sourceBlock: { version: 1 }, structuralLines: { cut: [] } };
  const sb = { document: doc, i18n: { msg: k => k, lazy: f => f() }, brief: (e, s, l, t) => { e.short = s; e.tone = t; }, updatePocketPanel() {}, miKeep() {}, syncBodiceDownstreamNote() {}, bodiceDownstreamNoticeShown: () => false, designResultFailText: (c, f) => "사유:" + f };
  sb.window = { designResult: { check: () => ({ ok: S.ok, fails: S.ok ? [] : ["a", "b"], _cuts: [] }), latest: () => S.latest, isCurrentDesignChanged: () => S.changed } };
  vm.createContext(sb); vm.runInContext(fnOf("updateDesignResultUI") + "\nthis.run = updateDesignResultUI;", sb);
  const st = el("designResultStatusNote"), ck = el("designResultCheckNote"), btn = el("btnCompleteDesign");
  const go = (o, p) => { Object.assign(S, o); sb.run(p === undefined ? {} : p); };
  go({ ok: false }); ok(ck.short === "사유:a" && ck.tone === "warn" && btn.disabled && !("data-done" in st.attrs), "2: 막힘 = 첫 사유 · 버튼 꺼짐 · 완료 표식 없음");
  go({ ok: true }); ok(ck.tone === "ok" && st.short === "note.brief.ready" && !btn.disabled && !("data-done" in st.attrs), "2: 통과 = 완료 가능 · 버튼 켜짐 · 완료 표식 없음");
  doc.activeElement = btn; go({ latest: res }); ok(doc.activeElement === tab, "2: 완료되어 버튼이 숨으면 초점을 지금 탭으로 옮긴다"); ok(st.short === "note.brief.design-done" && "data-done" in st.attrs, "2: 완료됨 = 완료 표식");
  go({ changed: true }); ok(st.short === "note.brief.changed" && !btn.disabled && !("data-done" in st.attrs), "2: 완료 뒤 변경됨 = «변경됨 · 다시 완료» · 표식 해제");
  doc.activeElement = btn; go({ ok: true }); ok(doc.activeElement === btn, "2: 버튼이 남으면 초점을 옮기지 않는다");
  go({ ok: false }); ok(doc.activeElement === tab, "2: 초점이 있던 버튼이 숨으면 지금 탭으로 옮긴다");
  go({ ok: true, changed: false }); go({}, null); ok(btn.disabled && !("data-done" in st.attrs), "2: 프로젝트 없음 = 표식 해제");
}
// §3 바닥 버튼 하나: 상황 → 상태 · 상태 → 보이는 버튼 · 자리 바뀜 보호
{
  const at = UI.indexOf("  function footStateOf("), to = UI.indexOf("  // ── 몸판 설정 그룹(", at), src = UI.slice(at, to);
  const E = {}, mk = (id, o) => (E[id] = Object.assign({ id, hidden: false, attrs: {}, tagName: "BUTTON", rects: 1, setAttribute(k, v) { this.attrs[k] = String(v); }, getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }, removeAttribute(k) { delete this.attrs[k]; }, getClientRects() { return { length: this.rects }; } }, o));
  const doc = { activeElement: null, getElementById: id => E[id] || null, querySelector: s => { const f = /data-ig-foot="(\w+)"/.exec(s), g = /data-ig-flag="([\w-]+)"/.exec(s); return E[f ? "foot-" + f[1] : "flag-" + g[1]] || null; } };
  ["body", "sleeve", "collar"].map(k => mk("foot-" + k, { contains: () => true, focus() { doc.activeElement = this; } }));
  ["btnApplyBodyLength", "btnApplySleeve", "btnApplySleevePreset", "btnApplyCap", "bodyPendingNote", "sleevePendingNote", "flag-collar-type", "flag-collar-apply", "flag-collar-body"].forEach(id => mk(id));
  const sb = { document: doc, setTimeout: () => 1, clearTimeout() {} }; vm.createContext(sb); vm.runInContext(src + "\nthis.S = syncFoot; this.R = SLEEVE_REAPPLY;", sb);
  const st = (k, v) => { sb.S(k, v); return E["foot-" + k].attrs["data-foot"]; }, is = (k, v, want, m) => { const g = st(k, v); ok(g === want, "3: " + m + " (" + g + ")"); };
  const ap = E.btnApplyBodyLength;
  is("body", null, "blocked", "프로젝트 없음");
  is("body", { ok: false }, "blocked", "몸판 검사 걸림 = 모양 완료(꺼짐)");
  is("body", { ok: true }, "ready", "몸판 통과 = 모양 완료");
  ap.setAttribute("data-pending", "true"); is("body", undefined, "pending", "몸판 미적용 = 적용(통과 상태여도)");
  E.bodyPendingNote.setAttribute("data-state", "error"); is("body", undefined, "error", "몸판 입력 오류 = 적용(꺼짐)");
  E.bodyPendingNote.removeAttribute("data-state");
  doc.activeElement = ap; ap.rects = 0; ap.removeAttribute("data-pending"); is("body", { ok: true }, "ready", "적용 뒤 = 모양 완료");
  ok(doc.activeElement === E["foot-body"] && "data-swap" in E["foot-body"].attrs, "3: 적용 뒤 초점은 바닥 영역(완료 버튼 아님) · 잠깐 누름 막음");
  is("body", { ok: true, done: true, has: true }, "done", "완료됨 = 버튼 없음"); is("body", { ok: true, has: true }, "changed", "완료 뒤 변경됨 = 모양 완료");
  is("sleeve", { ok: false, reapply: true }, "reapply", "소매를 적용해야 풀리는 막힘 = 소매 적용"); is("sleeve", { ok: false }, "blocked", "그 밖의 소매 막힘 = 모양 완료(꺼짐)");
  E.btnApplyCap.setAttribute("data-pending", "true"); is("sleeve", { ok: true }, "group", "소매산만 미적용 = 위 묶음 안내만");
  E.btnApplySleeve.setAttribute("data-pending", "true"); is("sleeve", undefined, "pending", "소매 치수 미적용 = 소매 적용");
  ok(["no-sleeve", "source-mismatch", "sleeve-a-redraft-failed"].every(f => sb.R.test(f)) && ["cap-invalid", "self-intersection", "bodice-stale"].every(f => !sb.R.test(f)), "3: 다시 적용으로 풀리는 사유만 «소매 적용»");
  E["flag-collar-body"].setAttribute("data-state", "locked"); is("collar", { ok: false }, "group", "칼라 밴드 먼저 = 안내만");
  E["flag-collar-body"].setAttribute("data-state", "invalid"); is("collar", { ok: false }, "invalid", "칼라 본체 수정 무효 = 모양 완료(꺼짐)");
  E["flag-collar-body"].setAttribute("data-state", "manual"); is("collar", { ok: true }, "ready", "칼라 직접 수정 중 · 통과 = 모양 완료");
  ok(/\.ig-foot\[data-swap\]>\.row>\.btn\{pointer-events:none\}/.test(css), "3: 자리 바뀐 직후 두 번 누름이 완료로 이어지지 않는다");
  ok(!/\.complete\(|\.disabled\s*=/.test(src), "3: 바닥 표시는 완료 실행·버튼 활성을 건드리지 않는다");
}
// §4 라인 제도 설명: 화면에서 숨김 · 막힌 라인의 사유만 표시 · 번역 값에 ** 없음
{
  const r = css.split("}").filter(x => x.indexOf("#designBodiceLineNote") >= 0 && x.indexOf("#designSleeveLineNote") >= 0);
  ok(r.length === 1 && /:is\(#designBodiceLineNote,#designSleeveLineNote\)\[data-ok="1"\]\{/.test(r[0]) && r[0].indexOf("clip-path:inset(50%)") >= 0, "4: 몸판·소매 라인 설명은 화면에서 숨기고 막힌 사유(data-ok=0)는 남긴다");
  const run = (fn, id, api, avail, fid) => {
    const e = { attrs: {}, textContent: "", setAttribute(k, v) { this.attrs[k] = v; } }, P = { displayTitle: () => ({ familyLabel: "F" }), variant: () => ({ label: "V", availability: avail, blockedBy: "B" }), family: () => ({ familyNote: "설명" }) };
    const sb = { document: { getElementById: i => i === id ? e : null }, i18n: { t: (k, a) => k + (a && a.v ? ":" + a.v : "") }, SLEEVE_BASE: "base", presetDisplayName: x => x };
    ["selectedBodiceFamilyId", "selectedSleeveFamilyId"].forEach(k => { sb[k] = () => fid || "f"; }); ["selectedBodiceVariantId", "selectedSleeveVariantId"].forEach(k => { sb[k] = () => "v"; });
    sb.window = { [api]: P }; vm.createContext(sb); vm.runInContext(fnOf(fn) + "\n" + fn + "();", sb); return e;
  };
  [["bodiceLineNote", "designBodiceLineNote", "bodicePresets", "몸판"], ["sleeveLineNote", "designSleeveLineNote", "sleevePresets", "소매"]].forEach(([fn, id, api, n]) => {
    const a = run(fn, id, api, "available"), b = run(fn, id, api, "pending");
    ok(a.attrs["data-ok"] === "1" && /설명/.test(a.textContent), "4: " + n + " 쓸 수 있는 라인 = 숨김 표식(낭독용 글은 유지)");
    ok(b.attrs["data-ok"] === "0" && /line-blocked:B/.test(b.textContent), "4: " + n + " 막힌 라인 = 사유 표시");
  });
  ok(run("sleeveLineNote", "designSleeveLineNote", "sleevePresets", "pending", "base").attrs["data-ok"] === "1", "4: 원형 소매 기준 안내도 숨김");
  ["ko", "en", "ja"].forEach(l => ok(read("js/locales/" + l + ".js").split("\n").every(x => !/^\s*"[^"]+":/.test(x) || x.indexOf("**") < 0), "4: " + l + " 번역 값에 ** 없음"));
}
// §5 현재 라인 행 · «세부 조정 ›» 화면
{
  const L = { window: {} }; L.window = L; L.t = k => k; L.i18n = { t: k => k }; vm.createContext(L); vm.runInContext(read("js/bodicePresets.js"), L);
  const BP = L.bodicePresets, sel = { f: "boxy-line", v: null };
  const sb = { window: { bodicePresets: BP }, i18n: { t: k => k }, presetDisplayLabels: o => o.map(x => x.label), selectedBodiceFamilyId: () => sel.f, selectedBodiceVariantId: () => sel.v }; vm.createContext(sb); vm.runInContext((UI.match(/const bodyLine(Applied|Opened|Unknown) = [^\n]*/g) || []).join("\n") + "\n" + fnOf("bodyLineEq") + fnOf("bodyLineOf") + fnOf("noteOpenedBodyLine") + fnOf("bodyLineState") + fnOf("bodyLineShown") + "\nthis.open = typeof noteOpenedBodyLine === 'function' ? noteOpenedBodyLine : () => {}; this.shown = typeof bodyLineShown === 'function' ? bodyLineShown : () => null; this.pickNew = p => { if (typeof bodyLineOpened !== 'undefined') bodyLineOpened.delete(p); };" + "\nthis.run = bodyLineState;", sb);
  const pick = f => { sel.f = f; sel.v = BP.variants(f).filter(v => v.availability === "available")[0].id; return BP.bodyParams(BP.variant(f, sel.v).presetId); };
  const at = body => { const r = sb.run({ working: { parameters: { body } } }); return (r.apply ? "버튼" : "없음") + "/" + (r.pending ? "미적용" : "-"); };
  const A = pick("boxy-line"); ok(at(A) === "없음/-", "5: 고른 라인 = 적용된 라인이면 «라인 적용» 숨김 (" + at(A) + ")"); ok(at({}) === "버튼/-", "5: 원형 몸판 + 박시 = 버튼만");
  ok(at(Object.assign({}, A, { bustEaseCm: 3.3 })) === "버튼/-" && at(Object.assign({}, A, { waistDartTotalCm: 9 })) === "버튼/-" && at(Object.assign({}, A, { targetFinishedWaistCm: 70 })) === "버튼/-", "5: 같은 라인에서 치수만 고침 = 미적용 표시 없음 · 다시 채우기 버튼 유지");
  const C = pick("shaped-line"); ok(at(A) === "버튼/미적용", "5: 다른 라인을 고르면 미적용 표시 + 버튼"); ok(at(Object.assign({}, A, { bustEaseCm: 3.3 })) === "버튼/미적용", "5: 치수를 고친 몸판에서 다른 라인 = 미적용"); ok(at(C) === "없음/-", "5: 셰이프트 적용 뒤 = 숨김");
  const B0 = Object.assign({ bustEaseCm: 0, sideSeamCurve: 0 }, A); pick("boxy-line"); const vs = BP.variants("boxy-line").filter(v => v.availability === "available"); if (vs.length > 1) { sel.v = vs[1].id; ok(at(B0) === "버튼/미적용", "5: 같은 라인의 다른 세부 제도 = 미적용"); }
  // 원형 몸판(값 없음·0)에서 세부형을 고르고 적용하지 않음 → 적용 → 치수만 고침 → 다른 세부형 → 초기화 (같은 프로젝트로 이어서)
  {
    const pj = { working: { parameters: { body: {} } } }, on = b => { pj.working.parameters.body = b; const r = sb.run(pj); return (r.apply ? "버튼" : "없음") + "/" + (r.pending ? "미적용" : "-"); };
    const Z = { bustEaseCm: 0, hemExtensionBelowWaistCm: 0, waistSideOffsetCm: 0, hemSideOffsetCm: 0, sideSeamCurve: 0 }, [vA, vB] = BP.variants("boxy-line"), B = Object.assign({}, Z, BP.bodyParams(vB.presetId));
    sel.f = "boxy-line"; sel.v = vA.id; ok(on({}) === "버튼/-", "5: 처음 연 원형 몸판(기본 선택) = 미적용 표시 없음");
    sel.v = vB.id; ok(on({}) === "버튼/미적용" && on(Object.assign({}, Z)) === "버튼/미적용", "5: 원형 몸판 + «밑단에서 1cm 추가» = 미적용");
    ok(on(B) === "없음/-", "5: 적용에 성공하면 표시·버튼 해제");
    ok(on(Object.assign({}, B, { bustEaseCm: 3 })) === "버튼/-" && on(Object.assign({}, B, { bustEaseCm: 3, hemSideOffsetCm: 0 })) === "버튼/-" && on(Object.assign({}, B, { hemSideOffsetCm: 0 })) === "버튼/-", "5: 적용한 라인에서 치수만 고침 = 표시 없음 · «라인 적용»으로 다시 채우기");
    sel.v = vA.id; ok(on(Object.assign({}, B, { bustEaseCm: 3 })) === "버튼/미적용", "5: 치수를 고친 몸판에서 같은 종류의 다른 세부형 = 미적용");
    sel.v = vB.id; on(B); ok(on(Object.assign({}, Z)) === "버튼/미적용" && on(Object.assign({}, Z, { bustEaseCm: 3 })) === "버튼/미적용", "5: 초기화하면 예전에 적용한 기억을 쓰지 않는다");
  }
  // 다시 연 파일: 저장된 body 로 적용 라인을 가린다 · 못 가리면 미확인 · 새로 고르면 그 선택 + 미적용 (메뉴는 기본 박시인 채)
  {
    const Z = { bustEaseCm: 0, hemExtensionBelowWaistCm: 0, waistSideOffsetCm: 0, hemSideOffsetCm: 0, sideSeamCurve: 0 }, [vA, vB] = BP.variants("boxy-line"), full = v => Object.assign({}, Z, BP.bodyParams(v.presetId));
    const def = () => { sel.f = "boxy-line"; sel.v = vA.id; }, reopen = body => { def(); const pj = { working: { parameters: { body } } }; sb.open(pj); return pj; };
    const show = pj => { const st = sb.run(pj), w = sb.shown(pj); return !w ? "선택" + (st.pending ? "/미적용" : "") : w.id ? w.id : "미확인"; };
    const bad = [], badEdited = []; BP.families().forEach(f => f.variants.forEach(v => { if (v.availability !== "available") return; const id = f.id + "/" + v.id;
      const a = show(reopen(full(v))); if (a !== id && !(v === vA && a === "선택")) bad.push(id + "=" + a);
      const b = show(reopen(Object.assign(full(v), { bustEaseCm: 3.3, hemSideOffsetCm: 0.7 }))); if (b !== (f.id === "boxy-line" ? "미확인" : id)) badEdited.push(id + "=" + b); }));
    ok(!bad.length, "5: 프리셋 그대로인 파일을 다시 열면 그 종류·세부형 (" + bad.slice(0, 3) + ")"); ok(!badEdited.length, "5: 치수를 고친 파일 = 저장값으로 가려지는 라인은 표시 · 박시는 미확인 (" + badEdited.slice(0, 3) + ")");
    ok(show(reopen({})) === "미확인", "5: 라인을 적용한 적 없는 파일도 기본 박시로 보이지 않는다");
    const J0 = Object.assign(full(vB), { bustEaseCm: 3 }), pj = reopen(J0), before = JSON.stringify(pj); show(pj);
    sb.pickNew(pj); ok(show(pj) === "선택/미적용", "5: 미확인 상태에서 박시를 직접 골라도 미적용"); sel.v = vB.id; ok(show(pj) === "선택/미적용", "5: 미확인 상태에서 다른 세부형을 골라도 미적용");
    ok(JSON.stringify(pj) === before, "5: 표시 때문에 프로젝트 값(저장 내용)을 바꾸지 않는다"); pj.working.parameters.body = full(vB); ok(show(pj) === "선택", "5: 고른 라인을 적용하면 미적용 해제");
    const C = BP.variants("shaped-line")[0], pc = reopen(Object.assign(full(C), { bustEaseCm: 3 })); show(pc); sb.pickNew(pc); ok(show(pc) === "선택/미적용", "5: 셰이프트 파일에서 박시를 고르면 미적용"); sel.f = "shaped-line"; sel.v = C.id; ok(show(pc) === "선택", "5: 이미 적용된 라인을 다시 고르면 미적용 아님(치수만 다름)");
    ok(/noteOpenedBodyLine\(project\)/.test(fnOf("syncBodiceMenuFromProject")), "5: 파일을 열 때만 다시 연 상태로 표시");
  }
  // 다시 연 파일의 목록 선택 = 확인된 라인(행·«라인 적용»과 같은 값) · 미확인이면 직접 고를 때까지 «라인 적용» 잠금
  {
    const Z = { bustEaseCm: 0, hemExtensionBelowWaistCm: 0, waistSideOffsetCm: 0, hemSideOffsetCm: 0, sideSeamCurve: 0 }, el = () => ({ value: "", hidden: false, disabled: false, textContent: "", setAttribute() {}, removeAttribute() {}, focus() {}, closest: () => null });
    const fam = el(), vr = el(), btn = el(), parts = { sum: el(), flag: el(), sub: el(), pick: el() }, row = el(); btn.closest = () => row; let now = null;
    const box = { querySelector: q => q.indexOf("ig-sum=") >= 0 ? parts.sum : q.indexOf("ig-flag=") >= 0 ? parts.flag : q === ".ig-sub-line" ? parts.sub : q === ".ig-pick" ? parts.pick : null };
    const avail = f => BP.variants(f).filter(v => v.availability === "available").map(v => v.id);
    const mb = { window: { bodicePresets: BP }, i18n: { t: k => k }, document: { activeElement: null, querySelector: () => box, getElementById: id => ({ selBodiceFamily: fam, selBodicePreset: vr, btnApplyBodicePreset: btn })[id] || null }, presetDisplayLabels: o => o.map(x => x.label), selectedBodiceFamilyId: () => fam.value, selectedBodiceVariantId: () => vr.value, designProjectNow: () => now, bodiceLineNote() {}, rebuildBodiceFamilyOptions() {}, rebuildBodiceVariantOptions() { const a = avail(fam.value); if (a.indexOf(vr.value) < 0) vr.value = a[0]; } };
    vm.createContext(mb); vm.runInContext((UI.match(/const bodyLine(Applied|Opened|Unknown) = [^\n]*/g) || []).join("\n") + "\n" + ["bodyLineEq", "bodyLineOf", "noteOpenedBodyLine", "bodyLineState", "bodyLineShown", "pickBodyLine", "syncBodyLineRow", "syncBodiceLineUI", "syncBodiceMenuFromProject"].map(fnOf).join("\n"), mb);
    const open = body => { fam.value = "boxy-line"; vr.value = avail("boxy-line")[0]; now = { working: { parameters: { body } } }; const j = JSON.stringify(now); mb.syncBodiceMenuFromProject(now); if (JSON.stringify(now) !== j) wrote++; return fam.value + "/" + vr.value; }; let wrote = 0;
    const b1 = [], b2 = [], b3 = []; BP.families().forEach(f => f.variants.forEach(v => { if (v.availability !== "available") return; const id = f.id + "/" + v.id, B = Object.assign({}, Z, BP.bodyParams(v.presetId));
      if (open(B) !== id || !row.hidden) b1.push(id); const m = open(Object.assign({}, B, { bustEaseCm: 3.3, hemSideOffsetCm: 0.7 }));
      if (f.id === "boxy-line") { if (!btn.disabled || parts.pick.hidden || row.hidden) b3.push(id); } else if (m !== id || btn.disabled || !parts.pick.hidden || !parts.flag.hidden) b2.push(id + "=" + m); }));
    ok(!b1.length, "5: 프리셋 그대로인 파일 = 목록도 그 종류·세부형 · «라인 적용» 숨김 (" + b1.slice(0, 3) + ")"); ok(!b2.length, "5: 치수만 고친 파일 = 목록도 확인된 라인 → «라인 적용»이 다른 라인으로 바꾸지 않는다 (" + b2.slice(0, 3) + ")");
    ok(!b3.length, "5: 미확인 = «라인 적용» 잠금 + 사유 (" + b3.slice(0, 3) + ")"); open({}); ok(btn.disabled && !parts.pick.hidden, "5: 라인을 적용한 적 없는 파일도 고르기 전에는 잠금");
    mb.syncBodiceLineUI(); ok(btn.disabled, "5: 다시 그려도 잠금 유지"); mb.pickBodyLine(); ok(!btn.disabled && parts.pick.hidden && !parts.flag.hidden, "5: 직접 고르면(같은 박시라도) 잠금 해제 + 미적용"); mb.syncBodiceLineUI(); ok(!btn.disabled, "5: 고른 뒤 다시 그려도 적용 가능");
    now = { working: { parameters: { body: {} } } }; mb.syncBodiceLineUI(); ok(!btn.disabled && parts.pick.hidden, "5: 새로 시작한 몸판은 전처럼 바로 적용 가능"); ok(!wrote, "5: 목록을 맞춰도 프로젝트 값 무변경");
    ok(["ko", "en", "ja"].every(l => /"note\.ui\.body-line-pick-first": "[^"]+"/.test(read("js/locales/" + l + ".js"))) && /aria-describedby/.test(fnOf("initBodyView")), "5: 잠긴 사유 한·영·일 · 버튼과 연결");
  }
  const all = []; BP.families().forEach(f => f.variants.forEach(v => { if (v.availability === "available") { sel.f = f.id; sel.v = v.id; const z = { bustEaseCm: 0, hemExtensionBelowWaistCm: 0, waistSideOffsetCm: 0, hemSideOffsetCm: 0, sideSeamCurve: 0 };   // 실제 적용된 몸판은 0 도 함께 담는다
    if (at(BP.bodyParams(v.presetId)) !== "없음/-" || at(Object.assign(z, BP.bodyParams(v.presetId))) !== "없음/-") all.push(v.id); } })); ok(!all.length, "5: 모든 라인이 적용 직후 숨김 (" + all.join() + ")");
  const hidIn = v => { const r = css.split("}").filter(x => x.indexOf('.insp[data-body-view="' + v + '"] :is(') >= 0)[0] || "", i = r.indexOf('"' + v + '"] :is('); return r.slice(i, r.indexOf(")", i)); }, base = hidIn("base"), det = hidIn("detail");
  ok(["#seamMatchCard", ".ig-tools", "body-neck", "body-side", "body-placket", "body-buttons", "body-measure"].every(k => base.indexOf(k) >= 0) && !/body-line|body-size|LineNote|ig-foot/.test(base), "5: 기본 화면 = 현재 라인·기본 치수·세부 조정·바닥 버튼(막힌 사유 줄 포함)");
  ok(["body-line", "body-size", "#btnBodyDetailOpen"].every(k => det.indexOf(k) >= 0) && !/body-neck|body-side|body-placket|body-buttons|body-measure|seamMatchCard|ig-foot/.test(det), "5: 세부 조정 = 나머지 묶음 + 바닥 버튼");
  ok(/line\.open = false;[^\n]*line\.after\(note\)/.test(fnOf("initBodyView")), "5: 라인 목록은 접힌 채 시작 · 막힌 사유는 접힌 행 밖");
  // 행 표시: 첫 줄 = 종류 · 둘째 줄 = 세부형(접힌 때만 · 줄바꿈) · 돌아가기 버튼의 접근성 이름
  {
    const mk = () => ({ textContent: "", hidden: true, setAttribute() {}, removeAttribute() {} }), E = { sum: mk(), sub: mk(), flag: mk() }, row = {}, btn = { closest: () => row }, S = t => ({ selectedOptions: [{ textContent: t }] });
    const D = { activeElement: null, querySelector: () => ({ querySelector: q => q.indexOf("ig-sum=") >= 0 ? E.sum : q.indexOf("ig-flag") >= 0 ? E.flag : q === ".ig-sub-line" ? E.sub : null }), getElementById: id => ({ btnApplyBodicePreset: btn, selBodiceFamily: S("박시 라인"), selBodicePreset: S("밑단에서 1cm 추가") })[id] };
    const rb = { document: D, i18n: { t: k => k }, bodyLineState: () => ({ apply: true, pending: true }), bodyLineShown: () => shown }; let shown = null; vm.createContext(rb); vm.runInContext(fnOf("syncBodyLineRow") + "\nsyncBodyLineRow({});", rb);
    ok(E.sum.textContent === "박시 라인" && E.sub.textContent === "밑단에서 1cm 추가" && !E.flag.hidden, "5: 라인 행 = 종류 / 세부형 + 미적용");
    shown = { id: null, name: "미확인 글자", detail: "" }; rb.syncBodyLineRow({}); ok(E.sum.textContent === "미확인 글자" && E.sub.textContent === "" && E.flag.hidden, "5: 다시 연 파일의 행 = 메뉴 기본값이 아니라 확인된 상태");
    ok(["ko", "en", "ja"].every(l => /"note\.ui\.body-line-unknown": "[^"]+"/.test(read("js/locales/" + l + ".js"))) && read("js/locales/ko.js").indexOf('"note.ui.body-line-unknown": "적용 라인 미확인"') >= 0, "5: 미확인 글자 한·영·일");
    ok(!/sum\("body-line"/.test(fnOf("syncBodyGroups")), "5: 라인 행 글자는 한 곳에서만 쓴다");
    ok(/\.ig-sub-line\{[^}]*flex:1 0 100%[^}]*white-space:normal/.test(css) && /\.ig\[open\]>summary>\.ig-sub-line/.test(css), "5: 세부형 줄은 접힌 때만 · 줄바꿈 허용");
    ok(/"aria-label:inspector\.body-detail\.back"/.test(fnOf("initBodyView")) && /"btnBodyDetailBack", "canvas\.main\.mode-body"/.test(fnOf("initBodyView")), "5: 돌아가기 버튼 = 화면 «몸판» 유지 + 접근성 이름 따로");
    const want = { ko: "몸판으로 돌아가기", en: "Back to Bodice", ja: "身頃に戻る" }; ok(Object.keys(want).every(l => read("js/locales/" + l + ".js").indexOf('"inspector.body-detail.back": "' + want[l] + '"') >= 0), "5: 접근성 이름 한·영·일");
  }
  ok(/flag\("body-detail"/.test(fnOf("syncBodyGroups")), "5: 안쪽 미적용·오류를 «세부 조정 ›» 행에도 표시");
  // 오가기: 값 무변경 · 초점·스크롤 복원 · 다른 탭 = 기본 화면으로
  let tab = "body"; const D = { activeElement: null }, box = { scrollTop: 37 }, panel = { a: {}, setAttribute(k, v) { this.a[k] = v; }, removeAttribute(k) { delete this.a[k]; } }, B = {};
  ["btnBodyDetailOpen", "btnBodyDetailBack"].forEach(id => { B[id] = { closest: () => box, focus() { D.activeElement = id; } }; });
  D.getElementById = id => B[id] || null; D.querySelector = () => panel;
  const vb = { document: D, currentDesignSubtab: () => tab }; vm.createContext(vb); vm.runInContext("let bodyDetail = false, bodyBaseScroll = 0;\n" + fnOf("syncBodyView") + fnOf("showBodyDetail") + "\nthis.show = showBodyDetail; this.sync = syncBodyView;", vb);
  vb.show(true); ok(panel.a["data-body-view"] === "detail" && D.activeElement === "btnBodyDetailBack" && box.scrollTop === 0, "5: 열기 = 세부 화면 · 초점은 ‹ 몸판");
  box.scrollTop = 90; vb.show(false); ok(panel.a["data-body-view"] === "base" && D.activeElement === "btnBodyDetailOpen" && box.scrollTop === 37, "5: 돌아오기 = 기본 화면 · 이전 초점·스크롤 복원");
  vb.show(true); tab = "sleeve"; vb.sync(); ok(!("data-body-view" in panel.a), "5: 소매 탭에서는 몸판 화면 규칙이 걸리지 않는다"); tab = "body"; vb.sync(); ok(panel.a["data-body-view"] === "base", "5: 다시 몸판 = 기본 화면");
  ok(!/\.value\s*=|\.disabled\s*=/.test(["bodyLineState", "syncBodyLineRow", "syncBodyView", "showBodyDetail", "initBodyView"].map(fnOf).join("")), "5: 화면 전환은 입력값·버튼 활성을 건드리지 않는다");
  ok(/\.row:not\(:focus-within\) \.ax-range\{[^}]*clip-path:inset\(50%\)/.test(css), "5: 입력 범위는 초점이 있을 때만 화면에 표시");
}
console.log("\ninspectorMinimalCheck: PASS=" + pass + " FAIL=" + fail);
process.exit(fail ? 1 : 0);
