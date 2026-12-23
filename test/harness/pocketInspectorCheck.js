// pocketInspectorCheck.js — 주머니 설정 그룹(DOROBO-INSPECTOR-DETAIL-01): 배치(index.html) · 그룹 표시(ui.js syncPocketGroups 실제 실행)
//   §1 그룹 순서·기본 펼침·id 위치   §2 입력 요약·미적용/오류 표시·하단 사유·끌기 안내(실제 designPocket.js·i18n.js·사전)   §3 배선·3개 언어 문구
//   node test/harness/pocketInspectorCheck.js
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
let pass = 0, fail = 0;
function ok(c, m) { if (c) { pass++; console.log("  ok " + m); } else { fail++; console.log("  FAIL " + m); } }
const html = read("index.html"), UI = read("js/ui.js"), HANGUL = /[가-힣]/;
const panel = html.slice(html.indexOf('<div class="subtab-panel" data-subtab="detail"'), html.indexOf("<!-- /subtab detail -->"));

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
    if (!VOID[m[2]]) stack.push({ tag: m[2], g });
  }
  ok(stack.length === 0, "1: 태그 짝이 맞는다");
}
ok(order.join() === "pocket-size,pocket-place,pocket-ref", "1: 그룹 순서 (" + order.join() + ")");
ok(openOf["pocket-size"] && openOf["pocket-place"] && !openOf["pocket-ref"], "1: 기본 펼침 = 치수·부착 위치 / 접힘 = 제작 참고");
const IN = { inpPocketW: "pocket-size", inpPocketH: "pocket-size", inpPocketTip: "pocket-size", selPocketSide: "pocket-place", inpPocketCx: "pocket-place", inpPocketTop: "pocket-place",
  inpPocketFold: "pocket-ref", pocketBookNote: "pocket-ref", btnPocketBook: "pocket-ref", pocketDragHint: null,
  pocketPendingNote: "foot", pocketNote: "foot", btnApplyPocket: "foot", btnClearPocket: "foot", btnPocketRevertInputs: "foot", pocketStatusNote: "foot" };
Object.keys(IN).forEach(id => ok(where[id] === IN[id], "1: " + id + " → " + IN[id]));
ok(Object.keys(where).length === Object.keys(IN).length, "1: 다른 id 없음");
["pocketPendingNote", "pocketNote", "pocketStatusNote"].forEach(id => ok(new RegExp('id="' + id + '"[^>]*aria-live="polite"').test(panel), "1: aria-live " + id));

// ── §2 — 실제 함수 실행
const cut = (a, b) => { const i = UI.indexOf(a), j = UI.indexOf(b, i); return i >= 0 && j > i ? UI.slice(i, j) : ""; };
const block = cut("  const POCKET_INPUTS", "  function onApplyPocket(");
ok(/function syncPocketGroups/.test(block) && /function updatePocketPanel/.test(block), "2: ui.js 에서 주머니 표시 함수 추출");
const mk = o => Object.assign({ textContent: "", hidden: false, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, getAttribute() { return null; } }, o);
const ids = {}, sums = {}, flags = {}; let tool = "off", preview = { ok: true };
Object.keys(IN).forEach(id => { ids[id] = mk({ value: "" }); });
order.forEach(g => { sums[g] = mk(); flags[g] = mk(); });
const root = { querySelector: s => { const m = /data-ig-(sum|flag)="([^"]+)"/.exec(s); return (m[1] === "sum" ? sums : flags)[m[2]]; } };
const docEl = { setAttribute() {}, getAttribute() { return null; } };
const sb = { Intl, console, navigator: { languages: ["ko"] }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: { documentElement: docEl, readyState: "complete", addEventListener() {}, querySelectorAll: () => [], querySelector: s => /subtab="detail"/.test(s) ? root : null, getElementById: i => ids[i] || null, createElement: () => ({}), head: { appendChild() {} } },
  brief: (e, s, l, tone) => { e.short = String(s || ""); e.long = String(l || ""); e.tone = tone; }, sleeveGateOk: () => true, currentDesignSubtab: () => "detail", setDesignSubtab() {} };
sb.window = sb; sb.globalThis = sb; vm.createContext(sb);
["ko", "en", "ja"].forEach(l => vm.runInContext(read("js/locales/" + l + ".js"), sb));
vm.runInContext(read("js/i18n.js"), sb); vm.runInContext(read("js/designPocket.js"), sb);
const RealDP = sb.designPocket;
sb.designPocket = Object.assign({}, RealDP, { previewFor: () => preview });
sb.designLineTool = { getMode: () => tool };
let P = { working: {} }; sb.designProjectNow = () => P;
vm.runInContext(block + "\nthis.sync = syncPocketGroups; this.panel = updatePocketPanel; this.revert = onPocketRevertInputs;", sb);
sb.i18n.setLang("ko", false);
const st = g => flags[g].hidden ? null : flags[g].attrs["data-state"], states = () => order.map(st).join(), note = () => ids.pocketPendingNote.hidden ? "" : ids.pocketPendingNote.short;
const set = (id, v) => { ids[id].value = v; sb.sync(P); };

sb.panel(P);
ok(ids.inpPocketW.value === "15" && ids.inpPocketFold.value === "3", "2: 주머니 없음 = 앱 초깃값 채움");
ok(states() === "pending,pending,pending" && note() === "" && /주머니 적용/.test(ids.pocketStatusNote.short) && ids.pocketDragHint.hidden, "2: 주머니 없음 = 그룹 미적용 · 하단 다음 동작 · 끌기 안내 없음");
ok(/15/.test(sums["pocket-size"].textContent) && /16/.test(sums["pocket-size"].textContent) && /왼쪽/.test(sums["pocket-place"].textContent) && /11/.test(sums["pocket-place"].textContent), "2: 요약 = 입력 치수 · 부착 면·위치");
P.working.pocket = JSON.parse(JSON.stringify(RealDP.defaultSpec())); sb.panel(P);
ok(states() === ",," && note() === "" && !ids.pocketDragHint.hidden && !/잠김/.test(ids.pocketDragHint.short), "2: 적용 뒤 = 미적용 없음 · 끌기 안내 보임");
ok(/왼쪽/.test(ids.pocketStatusNote.short) && ids.pocketStatusNote.tone === "ok" && /접어박기 3cm/.test(ids.pocketStatusNote.long), "2: 상태 = 짧은 줄 + 상세");
const keep = JSON.stringify(P.working.pocket);
set("inpPocketW", "17");
ok(states() === "pending,," && /폭/.test(note()) && /입력 되돌리기/.test(note()) && /주머니 적용/.test(note()) && !ids.pocketDragHint.hidden && /잠김/.test(ids.pocketDragHint.short), "2: 폭만 변경 = 치수만 미적용 · 끌기가 막힌 이유와 다음 동작(안내 자리는 유지)");
ok(/17/.test(sums["pocket-size"].textContent) && /폭 15/.test(ids.pocketStatusNote.short), "2: 요약 = 입력값 17 · 상태 줄 = 도면값 15");
sb.panel(P); ok(ids.inpPocketW.value === "17", "2: 다시 그려도 미적용 입력을 덮지 않는다");
set("inpPocketW", "15"); set("selPocketSide", "right");
ok(states() === ",pending," && /좌우/.test(note()) && /오른쪽/.test(sums["pocket-place"].textContent), "2: 좌우만 변경 = 부착 위치만 미적용");
set("selPocketSide", "left"); set("inpPocketFold", "99");
ok(states() === ",,error" && /99/.test(note()) && /입력 되돌리기/.test(note()) && ids.pocketPendingNote.attrs["data-state"] === "error", "2: 접힌 제작 참고의 오류도 하단에 사유 — " + note());
set("inpPocketFold", ""); ok(st("pocket-ref") === "error" && /숫자/.test(note()) && /—/.test(sums["pocket-ref"].textContent), "2: 빈칸 = 입력 오류");
set("inpPocketFold", "3"); set("inpPocketH", "5"); set("inpPocketTip", "5");
ok(states() === "error,," && /1cm/.test(note()), "2: 밑각 ≤ 높이−1 규칙 = 치수 오류");
sb.revert(); sb.sync(P);
ok(states() === ",," && note() === "" && JSON.stringify(P.working.pocket) === keep, "2: 되돌리기 = 표시 정리 · 적용본 바이트 불변");
tool = "draw"; sb.sync(P); ok(ids.pocketDragHint.hidden, "2: 선 도구가 켜지면 끌기 안내 숨김"); tool = "off";
preview = { ok: false, reason: "걸림 사유" }; sb.panel(P);
ok(ids.pocketStatusNote.tone === "err" && /유효하지 않습니다/.test(ids.pocketStatusNote.short) && ids.pocketStatusNote.long === "" && ids.pocketDragHint.hidden, "2: 몸판과 안 맞으면 사유 전문을 짧은 줄에 · 끌기 안내 없음");
preview = { ok: true };
ids.inpPocketW.value = "17";
["en", "ja"].forEach(l => { sb.i18n.setLang(l, false); sb.sync(P); ok(note() && !HANGUL.test(note() + order.map(g => sums[g].textContent + (flags[g].hidden ? "" : flags[g].textContent)).join("")), "2: " + l + " 한글 없음 — " + note()); });

// ── §3
ok(/setPocketNote\(""\); syncPocketGroups\(designProjectNow\(\)\)/.test(UI) && /onPocketBookValues\(\); const p = designProjectNow\(\); syncPocketRevert\(p\); syncPocketGroups\(p\)/.test(UI), "3: 입력·교재 값 = 표시 갱신");
{
  const D = sb.DOROBO_LOCALES, keys = [...new Set(((panel + block).match(/"((?:note|inspector|err)\.[a-z0-9.-]+)"/g) || []).map(s => s.slice(1, -1)))];
  const miss = keys.filter(k => !["ko", "en", "ja"].every(l => D[l][k]));
  ok(keys.length > 30 && !miss.length, "3: 쓰는 문구가 3개 언어에 모두 있다 (" + keys.length + "개) " + miss.join());
  const kb = D.ko["inspector.insp.pocket-book-note"]; ok(panel.indexOf(kb) > 0, "3: 교재 설명 = index.html 과 사전이 같다");
}
console.log("pocketInspectorCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
