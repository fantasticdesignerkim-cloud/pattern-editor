// ══════════════════════════════════════════════
// sleeveInspectorCheck.js — 소매 설정 그룹(DOROBO-INSPECTOR-SLEEVE-01 · 2026-12-23)
//   §1 마크업: 그룹 순서·기본 펼침 · 입력이 맞는 그룹 안 · 세 적용 버튼 위치 · 소매 id 보존·중복 없음
//   §2 syncSleeveGroups 실행(실제 소스 · 가짜 DOM): 미적용(비율 0.75→0.8 포함)·입력 오류·버튼별 안내·직접 수정·라인 켜짐 잠금
//   §3 차단 사유: Ⓡ~Ⓥ 도 코드가 아니라 문구 · 사전 ko·en·ja
//   실제 localStorage·제품 origin 무접촉.
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ok " + m); } else { fail++; console.log("  FAIL " + m); } }
const html = read("index.html"), UI = read("js/ui.js");
const panel = html.slice(html.indexOf('<div class="subtab-panel" data-subtab="sleeve"'), html.indexOf("<!-- /subtab sleeve -->"));

// ── §1 — 태그 스택으로 id → 가장 가까운 바깥 그룹
const where = {}, order = [], openOf = {};
{
  const stack = []; let m; const re = /<!--[\s\S]*?-->|<(\/?)([a-z]+)((?:"[^"]*"|[^">])*)>/g, VOID = { input: 1, br: 1 };
  while ((m = re.exec(panel))) {
    if (!m[2]) continue;
    if (m[1]) { while (stack.length && stack.pop().tag !== m[2]); continue; }
    const at = n => (new RegExp("\\b" + n + '="([^"]*)"').exec(m[3]) || [])[1];
    const g = at("data-ig") || (at("data-ig-foot") ? "foot" : null);
    if (at("data-ig")) { order.push(g); openOf[g] = /\sopen(\s|$)/.test(m[3]); }
    const id = at("id"), box = [...stack].reverse().find(x => x.g);
    if (id) { ok(!(id in where), "1: id 한 번만 " + id); where[id] = box ? box.g : null; }
    if (!VOID[m[2]]) stack.push({ tag: m[2], g: g });
  }
  ok(stack.length <= 1, "1: 태그 짝이 맞는다");
}
ok(order.join() === "sleeve-line,sleeve-size,sleeve-type,sleeve-cap,sleeve-cap-edit,sleeve-ease,sleeve-ref", "1: 그룹 순서 (" + order.join() + ")");
ok(["sleeve-line", "sleeve-size", "sleeve-type", "sleeve-cap"].every(g => openOf[g]) && ["sleeve-cap-edit", "sleeve-ease", "sleeve-ref"].every(g => !openOf[g]), "1: 기본 펼침 = 라인·치수·유형별·소매산 / 접힘 = 직접 수정·이세·참고");
const IN = { btnApplySleevePreset: "sleeve-line", inpSleeveLength: "sleeve-size", inpSleeveCuff: "sleeve-size", selSleeveSide: "sleeve-size", inpSleevePalm: "sleeve-size", inpSleeveUpperArm: "sleeve-size",
  chkSleeveCuff: "sleeve-type", inpSleeveTuck: "sleeve-type", inpSleeveT_cuffRatio: "sleeve-type", inpSleeveNCut: "sleeve-type", btnApplyCap: "sleeve-cap", inpSleeveBicep: "sleeve-cap", sleeveCapLockNote: "sleeve-cap",
  btnSleeveCapManual: "sleeve-cap-edit", btnSleeveCapRevert: "sleeve-cap", designSleeveEaseNote: "sleeve-ease", designSleeveAInfo: "sleeve-ease", axSleeveCompare: "sleeve-ref", chkSleeveRef: "sleeve-ref",
  btnApplySleeve: "foot", btnCompleteSleeve: "foot", btnResetSleeve: "foot", designSleeveNote: "foot", sleevePendingNote: "foot", sleeveApplyTarget: "foot", designSleeveCheckNote: "foot", designSleeveStatusNote: "foot" };
Object.keys(IN).forEach(id => ok(where[id] === IN[id], "1: " + id + " → " + IN[id]));

// ── §2 — 실제 함수 실행
const fnOf = name => { const i = UI.indexOf("function " + name + "("); let d = 0; for (let k = UI.indexOf("{", i); k < UI.length; k++) { if (UI[k] === "{") d++; else if (UI[k] === "}" && !--d) return UI.slice(i, k + 1); } return ""; };
const block = UI.slice(UI.indexOf('  const SLEEVE_LETTERS = '), UI.indexOf("  // S1 적용(하부): lower 갱신"));
function boot() {
  const ids = {}, sums = {}, flags = {}, groups = {};
  const mk = (id, o) => (ids[id] = Object.assign({ id, value: "", type: "number", min: "", max: "", disabled: false, hidden: false, checked: false, attrs: {}, grp: null, rowHidden: false,
    row: { hidden: false }, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, closest(s) { return s === ".row" ? this.row : (this.rowHidden ? {} : null); } }, o || {}));
  ["sleeve-size", "sleeve-type", "sleeve-cap", "sleeve-cap-edit"].forEach(g => { groups[g] = { hidden: false, querySelectorAll: () => Object.values(ids).filter(e => e.grp === g), contains: e => e.grp === g }; });
  ["sleeve-line", "sleeve-size", "sleeve-type", "sleeve-cap", "sleeve-ease", "sleeve-ref"].forEach(g => { sums[g] = { textContent: "" }; flags[g] = { hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; } }; });
  mk("inpSleeveLength", { value: "52", min: "10", max: "90", grp: "sleeve-size" }); mk("inpSleeveCuff", { value: "30", min: "8", max: "60", grp: "sleeve-size" }); mk("selSleeveSide", { value: "straight", type: "select" });
  mk("inpSleeveBicep", { value: "33.8", min: "10", max: "80", grp: "sleeve-cap" }); mk("inpSleeveCapHeight", { value: "13.4", min: "3", max: "30", grp: "sleeve-cap" });
  mk("inpSleeveT_cuffRatio", { value: "0.75", grp: "sleeve-type", rowHidden: true });
  ["btnApplySleevePreset", "btnApplySleeve", "btnApplyCap", "sleeveCapLockNote", "sleevePendingNote", "chkSleeveRef"].forEach(i => mk(i)); mk("btnSleeveCapRevert", { hidden: true });
  const P = { working: {} }, C = { on: null, sel: "base", manual: false, edit: false };
  const pick = s => { const m = /data-ig(-sum|-flag)?="([^"]+)"/.exec(s); return m[1] === "-sum" ? sums[m[2]] : m[1] === "-flag" ? flags[m[2]] : groups[m[2]] || null; };
  const text = (k, p) => k + (p ? ":" + Object.values(p).join(",") : "");
  const sb = { window: { sleeveTApply: { PRESET_ID: "T", isActive: () => C.on === "T" }, sleeveOutlineEdit: { isActive: () => C.edit },
      sleevePresets: { resolve: f => ({ ok: true, presetId: f }), displayTitle: f => ({ familyLabel: f }), variant: () => null, get: () => null } },
    document: { getElementById: i => ids[i] || null, querySelector: () => ({ querySelector: pick }) }, SLEEVE_BASE: "base", SLEEVE_N_FIELDS: [], SLEEVE_O_FIELDS: [], CUFF_INPUTS: [],
    i18n: { t: text, msg: text, show: (e, t) => { e.text = t; } }, brief: (e, s) => { e.text = s; }, designProjectNow: () => P, selectedSleeveFamilyId: () => C.sel, selectedSleeveVariantId: () => "", presetDisplayName: x => x,
    sleeveManual: () => C.manual, sleeveCapInvalid: () => false, committedSleeve: () => ({ lower: null, cap: null }), refSleeveVals: () => ({ len: 52, cuff: 30, bicep: 33.84, capH: 13.38 }), sleeveEaseRelation: () => ({ ok: true, ease: { total: 3.2 } }),
    sleeveApplyRoute: () => C.on ? "line-on" : C.sel !== "base" ? "preset" : "base", sleeveLineSymbol: () => "Ⓣ" };
  vm.createContext(sb); vm.runInContext(fnOf("fmtL") + "\n" + block + "\nthis.sync = syncSleeveGroups;", sb);
  return { ids, sums, flags, groups, P, C, sync: sb.sync, state: g => flags[g].hidden ? null : flags[g].attrs["data-state"], note: () => ids.sleevePendingNote.hidden ? "" : ids.sleevePendingNote.text };
}
{
  const B = boot(); B.sync();
  ok(["sleeve-line", "sleeve-size", "sleeve-type", "sleeve-cap"].every(g => B.state(g) === null) && B.note() === "", "2: 처음 = 미적용 없음(0.1 반올림 표시도 같은 값)");
  ok(B.groups["sleeve-type"].hidden === true, "2: 유형별 입력이 없으면 그룹 숨김");
  ok(B.sums["sleeve-ease"].textContent === "note.ui.ig-sum-ease:+3.2", "2: 이세 요약 = 부호 있는 총 이세");
  B.ids.inpSleeveLength.value = "50"; B.ids.inpSleeveCapHeight.value = "14"; B.sync();
  ok(B.state("sleeve-size") === "pending" && B.state("sleeve-cap") === "pending" && /btn-apply-sleeve/.test(B.note()) && /btn-apply-cap/.test(B.note()), "2: 치수 → 소매 적용, 소매산 → 소매산 적용으로 나눠 안내");
  ok(B.ids.btnApplySleeve.attrs["data-pending"] === "true" && B.ids.btnApplyCap.attrs["data-pending"] === "true" && !B.ids.btnApplySleevePreset.attrs["data-pending"], "2: 해당 버튼만 강조");
  B.ids.inpSleeveLength.value = "200"; B.sync();
  ok(B.state("sleeve-size") === "error" && /input-error/.test(B.note()) && B.ids.sleevePendingNote.attrs["data-state"] === "error", "2: 범위 밖 = 입력 오류");
}
{
  const B = boot(); B.C.sel = "T"; B.ids.inpSleeveT_cuffRatio.rowHidden = false; B.ids.inpSleeveLength.value = "20"; B.sync();
  ok(B.state("sleeve-line") === "pending" && /btn-apply-bodice-preset/.test(B.note()) && !/btn-apply-sleeve/.test(B.note()), "2: 라인만 고른 상태 = 라인 적용으로만 안내");
  B.C.on = "T"; B.P.working.sleeveT = { parameters: { sleeveLengthCm: 20, cuffRatio: 0.75 } }; B.sync({ ok: true, ease: { total: -0.1 } });
  ok(B.state("sleeve-line") === null && B.state("sleeve-type") === null && B.note() === "", "2: 적용 뒤 표시 해제");
  ok(B.sums["sleeve-ease"].textContent === "note.ui.ig-sum-ease:-0.1", "2: 음수 이세 부호 유지");
  ok(B.ids.inpSleeveBicep.row.hidden && B.ids.btnApplyCap.row.hidden && !B.ids.sleeveCapLockNote.hidden, "2: 라인이 켜지면 소매산 수치 숨김 + 이유 표시");
  B.ids.inpSleeveT_cuffRatio.value = "0.8"; B.sync();
  ok(B.state("sleeve-type") === "pending" && /btn-apply-sleeve/.test(B.note()), "2: 비율 0.75 → 0.8 도 미적용");
  B.C.sel = "base"; B.sync();
  ok(B.state("sleeve-line") === "pending", "2: 켜진 라인과 다른 선택 = 라인 미적용");
}
{
  const B = boot(); B.C.manual = true; B.ids.btnSleeveCapRevert.hidden = false; B.C.edit = true; B.sync();
  ok(B.state("sleeve-cap") === "manual" && /sleeve-cap-loss/.test(B.note()) && !B.ids.btnSleeveCapRevert.row.hidden, "2: 직접 수정 중 = 제목 표시 · 복귀 버튼 · 사라짐 안내");
  ok(/sleeve-edit-loss/.test(B.note()), "2: 외곽 직접 편집 중 = 재적용하면 해제될 수 있음을 미리 안내");
}
ok(!/\.disabled\s*=|\.apply\(|\.complete\(|localStorage|working\.\w+\s*=/.test(block), "2: 표시 전용 — 버튼 활성·적용·완료·저장을 건드리지 않는다");

// ── §3
{
  const dict = l => { const s = { window: {} }; vm.createContext(s); vm.runInContext(read("js/locales/" + l + ".js"), s); return s.window.DOROBO_LOCALES[l]; };
  const D = { ko: dict("ko"), en: dict("en"), ja: dict("ja") };
  const sb = { t: k => D.ko[k] === undefined ? undefined : D.ko[k], i18n: { t: (k, p) => D.ko[k].replace("{sym}", p.sym) } }; vm.createContext(sb); vm.runInContext(fnOf("sleeveCPFailStr") + "\nthis.f = sleeveCPFailStr;", sb);
  "rstuv".split("").forEach((l, i) => ["blocked", "redraft-failed", "geometry-mismatch"].forEach(k => { const s = sb.f("sleeve-" + l + "-" + k); ok(s.indexOf("ⓇⓈⓉⓊⓋ"[i]) >= 0 && !/sleeve-/.test(s), "3: sleeve-" + l + "-" + k + " → 문구"); }));
  ok(sb.f("sleeve-a-blocked") === D.ko["err.ui.sleeve-a-blocked"], "3: 기존 사유 문구 그대로");
  // 야간 리뷰 12/24 #2: "no-module" 은 빈 문자열(안내 없음)로 정해 뒀다 — || 기본 문구(한국어 고정·빨강)로 바뀌면 안 된다
  const sf = { t: k => D.ko[k] }; vm.createContext(sf); vm.runInContext(fnOf("sleeveFailStr") + "\nthis.f = sleeveFailStr;", sf);
  ok(sf.f("no-module") === "", "3: sleeveFailStr(no-module) = 빈 문자열 (" + JSON.stringify(sf.f("no-module")) + ")");
  ok(sf.f("invalid-length") === D.ko["err.ui.invalid-length"], "3: sleeveFailStr 알려진 사유 = 사전 문구 그대로");
  ok(sf.f("unknown-xyz") === "소매를 적용할 수 없습니다", "3: sleeveFailStr 모르는 사유 = 기존 기본 문구 그대로");
  const keys = [...new Set((block + fnOf("updateSleeveCheckpointUI") + fnOf("syncSleeveApplyTarget") + fnOf("setSleeveNote") + panel).match(/(?:note\.(?:brief|ui)|inspector\.ig)\.[a-z0-9-]*[a-z0-9]"/g))].map(k => k.slice(0, -1));
  ok(keys.length > 20 && keys.every(k => ["ko", "en", "ja"].every(l => D[l][k])), "3: 쓰는 문구 " + keys.length + "개가 ko·en·ja 에 모두 있다 " + keys.filter(k => !["ko", "en", "ja"].every(l => D[l][k])).join());
}
console.log("sleeveInspectorCheck: " + pass + " passed, " + fail + " failed");
process.exitCode = fail ? 1 : 0;
