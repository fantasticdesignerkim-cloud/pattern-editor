// ══════════════════════════════════════════════
// i18nSavedBytesCheck.js — 저장 데이터가 언어와 무관한가(2026-11-30 · 김님 승인 «저장하는 자리는 i18n.ko · 화면만 번역»).
//   projectFileCheck 를 (ko) · (en + 모든 키 표지) 두 번 돌려 저장 파일 · 지문 그래프 · 완료 hash 4개 · 소매 Ⓐ~Ⓩ 상태를
//   372b994 에서 뽑은 기준(칼라 종류·주머니·재단 설정은 a096f6a 에서 추가)(i18n-saved-baseline.json = sha256)과 바이트로 비교한다(시각과 integrity 만 정규화).
//   기준은 저장 내용이 «의도해서» 바뀔 때만 I18N_SAVED_UPDATE=1 로 갱신한다(사유를 커밋 메시지에).
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process"), crypto = require("crypto");
const BASE = path.join(__dirname, "i18n-saved-baseline.json"), sha = s => crypto.createHash("sha256").update(s, "utf8").digest("hex").slice(0, 24);
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL " + m); } };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-saved-"));
function run(mark, lang) {
  const f = path.join(dir, lang ? "real-" + lang + ".json" : mark ? "en.json" : "ko.json"), env = Object.assign({}, process.env, { PROJECT_DUMP: f }); delete env.I18N_MARK; delete env.I18N_LANG; if (lang) env.I18N_LANG = lang; else if (mark) env.I18N_MARK = "1";
  const r = spawnSync(process.execPath, [path.join(__dirname, "projectFileCheck.js")], { env, maxBuffer: 1 << 26, encoding: "utf8" });
  if (!fs.existsSync(f)) { console.log("  FAIL 덤프 없음(" + (lang ? "실제 " + lang : mark ? "en 표지" : "ko") + ") status=" + r.status + " signal=" + r.signal + "\n" + String(r.stdout || "").slice(-1500) + String(r.stderr || "").slice(-1500)); process.exit(1); }
  return JSON.parse(fs.readFileSync(f, "utf8"));
}
function digest(d) {
  const o = { file: sha(d.file), graph: sha(d.graph), hashes: d.hashes, sleeves: {} };
  Object.keys(d.sleeves).forEach(L => { const r = d.sleeves[L]; o.sleeves[L] = { complete: r.complete, state: sha(JSON.stringify([r.bodice, r.applied, r.complete, r.rejected, r.g1, r.rederived, r.g2])) }; });
  o.collars = {}; Object.keys(d.collars).forEach(k => { const c = d.collars[k]; o.collars[k] = { preset: c.preset, hash: c.hash, design: c.design, graph: sha(c.graph) }; });
  const c = d.cut; o.cut = { steps: c.steps, hash: c.hash, state: c.state, rejected: c.rejected, pocketBad: c.pocketBad, working: c.working, printWarn: c.printWarn, print: c.print && sha(c.print), graph: sha(c.graph) };
  return o;
}
const strip = d => JSON.stringify(Object.assign({}, d, { cut: Object.assign({}, d.cut, { screenWhy: null }), sleeves: Object.keys(d.sleeves).map(L => { const r = Object.assign({}, d.sleeves[L]); delete r.lines; delete r.screen; return r; }) }));
const ko = run(false), en = run(true);
// 2c 마(2026-12-01): 안내 쪽 «확인할 것» 목록(제목 포함)만 화면 언어를 따른다 — en 인쇄의 그 목록을 ko 목록으로 바꿔 놓으면 기준과 같은 바이트여야 한다.
const LIST = /<h2 class="cp-warn"[^>]*>[\s\S]*?<\/ul>/, koList = (LIST.exec(ko.cut.print || "") || [""])[0], enList = (LIST.exec(en.cut.print || "") || [""])[0];
ok(/확인할 것/.test(koList) && !/§/.test(koList) && /§note\.cut-print\.check-title§/.test(enList) && koList.split("<li>").length === enList.split("<li>").length, "인쇄 «확인할 것» 목록: ko 는 원문 · en 표지는 같은 줄 수의 사전 값");
if (en.cut.print) en.cut.print = en.cut.print.replace(LIST, () => koList);
if (process.env.I18N_SAVED_UPDATE) { fs.writeFileSync(BASE, JSON.stringify(digest(ko), null, 1) + "\n"); console.log("기준을 새로 썼다: " + BASE); }
const base = JSON.parse(fs.readFileSync(BASE, "utf8"));
[["ko", ko], ["en 표지", en]].forEach(([nm, d]) => {
  const g = digest(d);
  ok(g.file === base.file, nm + ": 프로젝트 저장 JSON = 기준");
  ok(g.graph === base.graph, nm + ": 지문 그래프 = 기준");
  ok(g.hashes.length === 4 && g.hashes.every(h => h) && JSON.stringify(g.hashes) === JSON.stringify(base.hashes), nm + ": 몸판·소매·칼라·디자인 완료 hash 4개 = 기준 " + g.hashes.join(" "));
  const Ls = Object.keys(g.sleeves), bad = Ls.filter(L => JSON.stringify(g.sleeves[L]) !== JSON.stringify(base.sleeves[L]));
  ok(Ls.length === 26 && Ls.every(L => g.sleeves[L].complete) && bad.length === 0, nm + ": 소매 Ⓐ~Ⓩ 상태·완료 hash = 기준" + (bad.length ? " — 다름 " + bad.join("") : ""));
  ok(d.sleeves.C.rejected && d.sleeves.C.rederived && d.sleeves.C.rejected.text, nm + ": 차단 상태(거부·재파생)가 비교에 들어 있다");
});
// 2b-4b: 칼라 종류 · 주머니 · 재단 설정
[["ko", ko], ["en 표지", en]].forEach(([nm, d]) => {
  const g = digest(d), ks = Object.keys(g.collars), bad = ks.filter(k => JSON.stringify(g.collars[k]) !== JSON.stringify(base.collars[k]));
  ok(ks.length >= 3 && ks.every(k => g.collars[k].hash) && ks.length === Object.keys(base.collars).length && !bad.length, nm + ": 칼라 " + ks.join("·") + " 저장 그래프·완료 hash = 기준" + (bad.length ? " — 다름 " + bad : "") + " " + JSON.stringify(d.collarWhy));
  ok(["pocket", "design", "seam", "notch", "notch2", "qty", "grain", "ease"].every(k => g.cut.steps[k]) && g.cut.state === "ready" && g.cut.rejected.every(x => x === false) && g.cut.pocketBad === false, nm + ": 주머니·재단 설정 적용(시접·너치·이즈·수량·식서)과 거부가 실제로 일어났다 " + JSON.stringify(g.cut.steps));
  ok(g.cut.print && g.cut.printWarn >= 1 && g.cut.print === base.cut.print, nm + ": 인쇄 HTML(«확인할 것» " + g.cut.printWarn + "줄 포함) = 기준");
  ok(JSON.stringify(g.cut) === JSON.stringify(base.cut), nm + ": 주머니·재단 설정 저장 그래프·Design hash = 기준 (" + g.cut.working.join("·") + ")");
});
ok(!/§/.test(ko.cut.screenWhy) && (process.env.I18N_SAVED_UPDATE || /§err\.cut-prep\./.test(en.cut.screenWhy)), "재단 거부 사유는 화면에서만 번역된다");
const leak = [...new Set((strip(en).match(/§[a-z0-9.\-]+§/g) || []))];
ok(leak.length === 0, "en 표지가 저장 데이터에 없다" + (leak.length ? " — " + leak.slice(0, 5).join(" ") : ""));
// 화면: 저장은 ko, 보일 때만 번역(Ⓡ·Ⓢ·Ⓣ·Ⓤ 정보 줄의 «미확인»·«출처 구분»)
["R", "S", "T", "U"].forEach(L => {
  const a = ko.sleeves[L].screen.join("\n"), b = en.sleeves[L].screen.join("\n");
  ok(!/§/.test(a) && /§note\.design-sleeve-[rt]\./.test(b), L + ": 화면 줄은 en 표지로 보이고 ko 는 원문");
});
// 3단계(2026-12-01): 실제 en/ja 사전으로 저장해도 기준과 같은 바이트(인쇄는 «확인할 것» 목록만 화면 언어)
["en", "ja"].forEach(l => {
  const d = run(false, l);
  ok(!!d.cut.print && LIST.test(d.cut.print), "실제 " + l + ": 인쇄 HTML 이 있고 «확인할 것» 목록이 들어 있다");
  if (d.cut.print) d.cut.print = d.cut.print.replace(LIST, () => koList);
  ok(JSON.stringify(digest(d)) === JSON.stringify(digest(ko)), "실제 " + l + " 사전: 저장 JSON·지문·완료 hash·소매·칼라·재단·인쇄 = ko");
});
console.log("i18nSavedBytesCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
