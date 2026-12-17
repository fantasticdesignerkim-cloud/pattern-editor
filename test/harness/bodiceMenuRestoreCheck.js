// ══════════════════════════════════════════════
// bodiceMenuRestoreCheck.js — 파일 열기 뒤 몸판 라인 메뉴 되살리기(2026-12-14)
//   문제: 프로젝트를 열어도 메뉴가 기본(박시 · Ⓐ)으로 남아 «라인 적용»이 Ⓔ/Ⓕ 를 박시로 바꿨다(옛·새 저장본 모두).
//   §1 bodicePresets.selectionForBody — 프리셋 body 정확 일치 1개 → 그 선택 · 프린세스 E/F 는 값이 바뀌어도 그 변형 · 그 밖 null
//   §2 ui.js 배선 — afterRestore(디자인) 에서 동기화 · 표시 전용 · 실패 롤백 시 세부 목록 재생성
//   node test/harness/bodiceMenuRestoreCheck.js
// ══════════════════════════════════════════════
require("./i18nT").patchVm();
const vm = require("vm"), fs = require("fs"), path = require("path");
let PASS = 0, FAIL = 0; const fails = [];
function ok(c, n) { if (c) PASS++; else { FAIL++; fails.push(n); } }
const J = JSON.stringify, ROOT = path.join(__dirname, "..", "..");
const sb = { window: {}, Math, JSON, Object, Array, isFinite, structuredClone, console };
sb.window = sb; vm.createContext(sb);
["designBodice.js", "bodicePresets.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, "js", f), "utf8"), sb, { filename: f }));
const BP = sb.window.bodicePresets;

// §1
{
  const all = []; BP.families().forEach(f => f.variants.forEach(v => { if (v.availability === "available" && v.presetId) all.push({ f: f.id, v: v.id, pid: v.presetId }); }));
  ok(all.length >= 20, "1: 사용 가능한 프리셋 " + all.length + "개");
  const byBody = {}; all.forEach(x => { const k = J(BP.bodyParams(x.pid)); (byBody[k] = byBody[k] || []).push(x); });
  all.forEach(x => {
    const s = BP.selectionForBody(BP.bodyParams(x.pid)), same = byBody[J(BP.bodyParams(x.pid))].length;
    if (same === 1) ok(s && s.familyId === x.f && s.variantId === x.v, "1: " + x.pid + " body → " + x.f + "/" + x.v + " (" + J(s) + ")");
    else ok(s === null, "1: " + x.pid + " body 가 다른 프리셋과 같음 → 추정하지 않음(null)");
  });
  const E = BP.bodyParams("bunka-bodice-E"), F = BP.bodyParams("bunka-bodice-F");
  const sel = b => { const s = BP.selectionForBody(b); return s ? s.familyId + "/" + s.variantId : null; };
  ok(sel(E) === "princess-line/bunka-bodice-E" && sel(F) === "princess-line/bunka-bodice-F", "1: Ⓔ·Ⓕ 저장 body = 프린세스 라인 E·F");
  const Er = {}; Object.keys(E).reverse().forEach(k => { Er[k] = E[k]; });
  ok(sel(Er) === "princess-line/bunka-bodice-E", "1: 키 순서가 달라도 같은 body");
  const before = J(E), Ee = Object.assign(JSON.parse(J(E)), { bustEaseCm: 3 }), Fe = Object.assign(JSON.parse(J(F)), { hemExtensionBelowWaistCm: 25 });
  ok(sel(Ee) === "princess-line/bunka-bodice-E" && sel(Fe) === "princess-line/bunka-bodice-F", "1: 프린세스 값을 직접 고쳐도 조각이 라인을 말한다 → E·F");
  ok(J(E) === before, "1: 입력 body 를 바꾸지 않는다");
  const Ae = Object.assign(BP.bodyParams("bunka-bodice-A"), { bustEaseCm: 7.25 });
  ok(sel(Ae) === null && sel(null) === null && sel(undefined) === null && sel({}) === null && sel({ princess: "Z" }) === null, "1: 직접 고친 일반 body·빈 값 = null(메뉴 그대로)");
}

// §2
{
  const U = fs.readFileSync(path.join(ROOT, "js", "ui.js"), "utf8");
  const ar = U.split("afterRestore(u) {")[1].split("\n    }\n  });")[0];
  const design = ar.split('if (u.stage === "design") {')[1].split("} else {")[0];
  ok(/syncBodiceMenuFromProject\(designProjectNow\(\)\)/.test(design) && design.indexOf("syncBodiceMenuFromProject") < design.lastIndexOf("refresh();"), "2: afterRestore(디자인) = 메뉴 동기화 뒤 refresh");
  const draft = ar.split('if (u.stage === "design") {')[1].split("} else {")[1];
  ok(/syncBodiceMenuFromProject\(window\.designWorkflow && window\.designWorkflow\.current\(\)\)/.test(draft) && draft.indexOf("syncBodiceMenuFromProject") > draft.indexOf("setDesignSubtab(u.subtab)"), "2: afterRestore(원형 화면) = 디자인 프로젝트로 메뉴 동기화(원형 화면 유지 · designProjectNow 아님)");
  ok(!/setWorkspaceStage\("design"\)/.test(draft), "2: 원형 화면 복원은 디자인으로 넘어가지 않는다");
  const fn = U.split("function syncBodiceMenuFromProject(project) {")[1].split("\n  }\n")[0];
  ok(/selectionForBody/.test(fn) && !/if \(!s\) return;/.test(fn) && !/project\.working(\.\w+)* =|\.value = fmtL|setBodyNote|onApplyBodicePreset|pending\w+ =/.test(fn), "2: 동기화 = 표시 전용(프로젝트·입력칸·미적용 상태 무변경)");
  ok(/else \{ fam\.value = BP\.DEFAULT_FAMILY_ID; vr\.value = ""; rebuildBodiceVariantOptions\(\); \}/.test(fn), "2: 프리셋과 안 맞는 몸판 → 메뉴 기본값(기본 종류 · 첫 사용 가능 세부)");
  ok(/fam\.value = s\.familyId; rebuildBodiceVariantOptions\(\); vr\.value = s\.variantId;/.test(fn), "2: 종류 → 세부 목록 재생성 → 세부 순서");
  const rb = U.split("function rollbackSessionUI(c) {")[1].split("\n  }\n")[0];
  ok(/x\.el\.id === "selBodicePreset"/.test(rb) && /rebuildBodiceVariantOptions\(\); vx\.el\.value = vx\.value;/.test(rb), "2: 열기 실패 롤백 = 종류 복원 뒤 세부 목록 재생성 · 세부 값 복원");
  const H = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ok(require("./versionHelper").tokensOk(H, ["js/bodicePresets.js", "js/ui.js"]), "2: 캐시 토큰(bodicePresets·ui)");
}

console.log("══════════════════════════════════════════════");
if (FAIL) { console.log("실패 목록:"); fails.forEach(f => console.log("  ✗ " + f)); }
console.log(`bodiceMenuRestoreCheck: ${PASS} PASS / ${FAIL} FAIL`);
process.exit(FAIL ? 1 : 0);
