// collarInspectorCheck.js — 칼라 설정 그룹(DOROBO-INSPECTOR-COLLAR-01): 배치(index.html) · 그룹 표시(ui.js syncCollarGroups 실제 실행)
//   §1 그룹 순서·기본 펼침·id 위치   §2 미적용/잠김/무효/칼라 없음 안내   §3 내부 사유 코드 비노출 · 3개 언어 문구
//   node test/harness/collarInspectorCheck.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ok " + m); } else { fail++; console.log("  FAIL " + m); } }
const html = read("index.html"), UI = read("js/ui.js");
const panel = html.slice(html.indexOf('<div class="subtab-panel" data-subtab="collar"'), html.indexOf("<!-- /subtab collar -->"));

// ── §1 — 태그 스택으로 id → 가장 가까운 바깥 그룹
const where = {}, order = [], openOf = {}, kindOf = {};
{
  const stack = []; let m; const re = /<!--[\s\S]*?-->|<(\/?)([a-z]+)((?:"[^"]*"|[^">])*)>/g, VOID = { input: 1, br: 1 };
  while ((m = re.exec(panel))) {
    if (!m[2]) continue;
    if (m[1]) { while (stack.length && stack.pop().tag !== m[2]); continue; }
    const at = n => (new RegExp("\\b" + n + '="([^"]*)"').exec(m[3]) || [])[1];
    const g = at("data-ig") || (at("data-ig-foot") ? "foot" : null);
    if (at("data-ig")) { order.push(g); openOf[g] = /\sopen(\s|$)/.test(m[3]); kindOf[g] = at("data-collar-kind"); }
    const id = at("id"), box = [...stack].reverse().find(x => x.g);
    if (id) { ok(!(id in where), "1: id 한 번만 " + id); where[id] = box ? box.g : null; }
    if (!VOID[m[2]]) stack.push({ tag: m[2], g: g });
  }
  ok(stack.length <= 1, "1: 태그 짝이 맞는다");
}
ok(order.join() === "collar-type,collar-apply,collar-body,collar-edit,collar-ref", "1: 그룹 순서 (" + order.join() + ")");
ok(["collar-type", "collar-apply", "collar-body", "collar-edit"].every(g => openOf[g]) && !openOf["collar-ref"], "1: 기본 펼침 = 종류·적용·본체·직접 수정 / 접힘 = 제도 정보");
ok(kindOf["collar-body"] === "two-piece" && kindOf["collar-edit"] === "two-piece" && !kindOf["collar-apply"], "1: 본체·직접 수정은 두 장 칼라에서만");
const IN = { selCollarFamily: "collar-type", selCollarPreset: "collar-type", designCollarCatalogNote: "collar-type",
  inpHoodHead: "collar-apply", inpHoodMeasure: "collar-apply", inpCollarStandHeight: "collar-apply", inpCollarFrontRise: "collar-apply", btnApplyCollar: "collar-apply", btnResetCollar: "collar-apply", designCollarNote: "collar-apply",
  inpCollarBodyWidth: "collar-body", inpCollarBodyFrontWidth: "collar-body", inpCollarBodyProjection: "collar-body", inpCollarBodyBow: "collar-body", btnApplyCollarBody: "collar-body", btnResetCollarBody: "collar-body", designCollarBodyNote: "collar-body",
  btnCollarBodyManual: "collar-edit", btnCollarBodyRevert: "collar-edit", chkCollarDraftDims: "collar-ref", collarDraftModeNote: "collar-ref", collarDraftInputs: "collar-ref", collarDraftResults: "collar-ref",
  collarPendingNote: "foot", designCollarCheckNote: "foot", btnCompleteCollar: "foot", designCollarStatusNote: "foot" };
Object.keys(IN).forEach(id => ok(where[id] === IN[id], "1: " + id + " → " + IN[id]));

// ── §2 — 실제 함수 실행
const fnOf = name => { const i = UI.indexOf("function " + name + "("); let d = 0; for (let k = UI.indexOf("{", i); k < UI.length; k++) { if (UI[k] === "{") d++; else if (UI[k] === "}" && !--d) return UI.slice(i, k + 1); } return ""; };
const at0 = UI.indexOf("  const COLLAR_BAND_FIELDS = "), block = UI.slice(at0, UI.indexOf("  function syncCollarGroups(")) + fnOf("syncCollarGroups");
function boot() {
  const ids = {}, sums = {}, flags = {}, title = { textContent: "", attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
  const mk = (id, value, min, max) => (ids[id] = { id, value: value || "", min: min || "", max: max || "", hidden: false, checked: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } });
  mk("inpCollarStandHeight", "3", "1", "8"); mk("inpCollarFrontRise", "1", "0", "10"); mk("inpHoodHead", "57", "30", "80"); mk("inpHoodMeasure", "35", "20", "70");
  mk("inpCollarBodyWidth", "4", "1", "15"); mk("inpCollarBodyFrontWidth", "6", "1", "15"); mk("inpCollarBodyProjection", "1.5", "0", "15"); mk("inpCollarBodyBow", "0", "-2", "2");
  ["btnApplyCollar", "btnApplyCollarBody", "collarPendingNote", "chkCollarDraftDims"].forEach(i => mk(i));
  order.forEach(g => { sums[g] = { textContent: "" }; flags[g] = { hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } }; });
  const P = { working: { collarDraft: null } }, C = { sel: "M", kind: "two-piece", noneOn: false, manual: false, invalid: false, stale: false };
  const root = { querySelector: s => { const m = /data-ig(-sum|-flag)?="([^"]+)"/.exec(s); return m[1] === "-sum" ? sums[m[2]] : m[1] === "-flag" ? flags[m[2]] : title; } };
  const text = (k, p) => k + (p ? ":" + Object.values(p).join(",") : ""), draft = () => P.working.collarDraft;
  const sb = { window: { collarPresets: { displayTitle: f => ({ familyLabel: f }), variant: () => null } }, document: { getElementById: i => ids[i] || null, querySelector: () => root },
    i18n: { t: text }, brief: (e, s, l, tone) => { e.text = s; e.tone = tone; }, presetDisplayName: x => x,
    collarNoneSelected: () => C.sel === "none", collarNoneApplied: () => C.noneOn, activeCollarKind: () => C.kind, resolveCollarSelection: () => ({ ok: true, presetId: C.sel }),
    collarBodyManual: () => C.manual, collarBodyInvalid: () => C.invalid, collarStale: () => C.stale, collarBodyReasonStr: r => "사유(" + r + ")",
    committedCollarBody: () => ({ has: !!(draft() && draft().body), params: draft() && draft().body && draft().body.parameters }),
    collarStandReady: () => !!draft() && !C.stale && C.kind === "two-piece", selectedCollarFamilyId: () => C.sel, selectedCollarVariantId: () => "" };
  vm.createContext(sb); vm.runInContext(fnOf("fmtL") + "\n" + block + "\nthis.sync = syncCollarGroups;", sb);
  const band = (w, id) => { P.working.collarDraft = { presetId: id || "M", parameters: { stand: { bandWidthCm: w, frontRiseCm: 1 } }, body: null }; };
  const body = () => { draft().body = { parameters: { cbWidthCm: 4, pointDiagonalCm: 6, frontProjectionCm: 1.5 } }; };   // 외곽 휨 없음 = 0
  return { ids, sums, flags, title, P, C, band, body, sync: () => sb.sync(P), state: g => flags[g].hidden ? null : flags[g].attrs["data-state"], note: () => ids.collarPendingNote.hidden ? "" : ids.collarPendingNote.text };
}
{
  const B = boot(); B.sync();
  ok(B.state("collar-type") === "pending" && B.state("collar-apply") === "pending" && B.state("collar-body") === "locked", "2: 두 장 칼라 처음 = 밴드 미적용 · 본체 잠김");
  ok(/btn-collar-band/.test(B.note()) && /collar-body-locked/.test(B.note()) && !/btn-apply-collar-body/.test(B.note()), "2: 하단 = «밴드 적용» + 본체가 잠긴 이유(본체 적용은 아직 말하지 않음)");
  ok(B.title.attrs["data-i18n"] === "inspector.ig.collar-band", "2: 두 장 칼라의 적용 그룹 제목 = 1. 밴드");
  B.band(3); B.sync();
  ok(B.state("collar-type") === null && B.state("collar-apply") === null && B.state("collar-body") === "pending" && /btn-apply-collar-body/.test(B.note()) && !/btn-collar-band/.test(B.note()), "2: 밴드 적용 뒤 = 본체 적용만 안내");
  B.body(); B.sync();
  ok(order.every(g => B.state(g) === null) && /^note\.brief\.collar-band-loss$/.test(B.note()) && B.ids.collarPendingNote.tone === null, "2: 밴드·본체 적용 뒤 = 미적용 없음 · 치수가 같아도 밴드 재적용 예고(보통 글자색)");
  B.ids.btnApplyCollar.disabled = true; B.sync();
  ok(B.note() === "", "2: «밴드 적용»을 누를 수 없으면 예고하지 않는다");
  B.ids.btnApplyCollar.disabled = false; B.sync();
  B.band(3.04); B.body(); B.sync();
  ok(B.state("collar-apply") === null, "2: 0.1 반올림 표시값은 같은 값");
  B.ids.inpCollarStandHeight.value = "3.5"; B.sync();
  ok(B.state("collar-apply") === "pending" && B.state("collar-body") === null && /collar-band-loss/.test(B.note()) && B.ids.btnApplyCollar.attrs["data-pending"] === "true" && !B.ids.btnApplyCollarBody.attrs["data-pending"], "2: 밴드만 바꾸면 밴드만 미적용 + 본체 재적용 예고");
  B.ids.inpCollarStandHeight.value = "3"; B.ids.inpCollarBodyWidth.value = "4.5"; B.sync();
  ok(B.state("collar-apply") === null && B.state("collar-body") === "pending" && !B.ids.btnApplyCollar.attrs["data-pending"], "2: 본체만 바꾸면 본체만 미적용");
  B.ids.inpCollarBodyWidth.value = "99"; B.sync();
  ok(B.state("collar-body") === "error" && /input-error/.test(B.note()) && B.ids.collarPendingNote.attrs["data-state"] === "error", "2: 범위 밖 = 입력 오류");
  B.ids.inpCollarBodyWidth.value = "4"; B.C.manual = true; B.sync();
  ok(B.state("collar-edit") === "manual" && B.state("collar-body") === "manual" && /collar-edit-on/.test(B.note()), "2: 직접 수정 중 표시");
  B.C.invalid = true; B.P.working.collarDraft.body.invalidReason = "not-closed"; B.sync();
  ok(B.state("collar-edit") === "invalid" && B.state("collar-body") === "invalid" && /collar-edit-invalid:사유\(not-closed\)/.test(B.note()) && B.ids.collarPendingNote.attrs["data-state"] === "error", "2: 직접 수정 무효 = 사유를 하단에(본체를 접어도 보임)");
  B.C.manual = B.C.invalid = false; B.C.stale = true; B.sync();
  ok(B.state("collar-apply") === "pending" && B.state("collar-body") === "locked", "2: 몸판이 바뀌면 밴드부터 다시");
}
{
  const B = boot(); B.band(3); B.body(); B.C.sel = "none"; B.C.kind = "none"; B.sync();
  ok(B.state("collar-type") === "pending" && /collar-none-pending/.test(B.note()), "2: 칼라 없음 = 고르기만 하면 미적용");
  B.P.working.collarDraft = null; B.C.noneOn = true; B.sync();
  ok(B.state("collar-type") === null && B.note() === "" && B.sums["collar-apply"].textContent === "note.ui.ig-sum-applied", "2: 칼라 없음 적용 뒤 = 적용됨");
  B.C.sel = "H"; B.C.kind = "hood"; B.sync();
  ok(B.state("collar-type") === "pending" && /btn-apply-collar$/.test(B.note().replace("»", "")) && B.title.attrs["data-i18n"] === "inspector.ig.collar-apply", "2: 후드를 고르면 «칼라 적용» 안내 · 제목 복귀");
  B.C.noneOn = false; B.P.working.collarDraft = { presetId: "H", parameters: { hood: { headCircumferenceCm: 57, hoodMeasureCm: 35 } } }; B.sync();
  ok(order.every(g => g === "collar-body" || g === "collar-edit" || B.state(g) === null), "2: 후드 적용 뒤 = 미적용 없음");
  B.ids.inpHoodHead.value = "58"; B.sync();
  ok(B.state("collar-type") === null && B.state("collar-apply") === "pending", "2: 후드 치수만 바꾸면 치수 그룹만 미적용");
}

// ── §3
ok(!/\n    return reason;\n/.test(fnOf("collarCPFailStr")) && !/\|\| reason;/.test(fnOf("collarBodyReasonStr")), "3: 문구 없는 사유를 코드 그대로 내지 않는다");
{
  const st = fnOf("updateCollarCheckpointUI");
  ok(/brief\(statusNote, i18n\.msg\("note\.brief\.collar-none-done"\)/.test(st), "3: «칼라 없음» 적용 = 칼라 완료 불필요를 짧은 줄로");
  ok(/brief\(checkNote, c\.ok \?[^\n]*note\.ui\.status-check/.test(st), "3: 막는 사유는 «자세히»를 접어도 보이는 짧은 줄");
}
{
  const sb = { window: {} }; sb.globalThis = sb; vm.createContext(sb); ["ko", "en", "ja"].forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb));
  const D = sb.window.DOROBO_LOCALES, src = panel + block, keys = [...new Set((src.match(/"((?:note|inspector)\.[a-z0-9.-]+)"/g) || []).map(s => s.slice(1, -1)))];
  ok(keys.length > 40 && keys.every(k => ["ko", "en", "ja"].every(l => D[l][k])), "3: 쓰는 문구가 3개 언어에 모두 있다 (" + keys.length + "개)");
}
console.log("collarInspectorCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
