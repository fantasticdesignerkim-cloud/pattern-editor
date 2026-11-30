// ══════════════════════════════════════════════
// i18nSavedBytesCheck.js — 저장 데이터가 언어와 무관한가(2026-11-30 · 김님 승인 «저장하는 자리는 i18n.ko · 화면만 번역»).
//   projectFileCheck 를 (ko) · (en + 모든 키 표지) 두 번 돌려 저장 파일 · 지문 그래프 · 완료 hash 4개 · 소매 Ⓐ~Ⓩ 상태를
//   372b994 에서 뽑은 기준(i18n-saved-baseline.json = sha256)과 바이트로 비교한다(시각과 integrity 만 정규화).
//   기준은 저장 내용이 «의도해서» 바뀔 때만 I18N_SAVED_UPDATE=1 로 갱신한다(사유를 커밋 메시지에).
// ══════════════════════════════════════════════
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process"), crypto = require("crypto");
const BASE = path.join(__dirname, "i18n-saved-baseline.json"), sha = s => crypto.createHash("sha256").update(s, "utf8").digest("hex").slice(0, 24);
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("  FAIL " + m); } };
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "i18n-saved-"));
function run(mark) {
  const f = path.join(dir, mark ? "en.json" : "ko.json"), env = Object.assign({}, process.env, { PROJECT_DUMP: f }); delete env.I18N_MARK; if (mark) env.I18N_MARK = "1";
  spawnSync(process.execPath, [path.join(__dirname, "projectFileCheck.js")], { env, maxBuffer: 1 << 26 });
  return JSON.parse(fs.readFileSync(f, "utf8"));
}
function digest(d) {
  const o = { file: sha(d.file), graph: sha(d.graph), hashes: d.hashes, sleeves: {} };
  Object.keys(d.sleeves).forEach(L => { const r = d.sleeves[L]; o.sleeves[L] = { complete: r.complete, state: sha(JSON.stringify([r.bodice, r.applied, r.complete, r.rejected, r.g1, r.rederived, r.g2])) }; });
  return o;
}
const strip = d => JSON.stringify(Object.assign({}, d, { sleeves: Object.keys(d.sleeves).map(L => { const r = Object.assign({}, d.sleeves[L]); delete r.lines; delete r.screen; return r; }) }));
const ko = run(false), en = run(true);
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
const leak = [...new Set((strip(en).match(/§[a-z0-9.\-]+§/g) || []))];
ok(leak.length === 0, "en 표지가 저장 데이터에 없다" + (leak.length ? " — " + leak.slice(0, 5).join(" ") : ""));
// 화면: 저장은 ko, 보일 때만 번역(Ⓡ·Ⓢ·Ⓣ·Ⓤ 정보 줄의 «미확인»·«출처 구분»)
["R", "S", "T", "U"].forEach(L => {
  const a = ko.sleeves[L].screen.join("\n"), b = en.sleeves[L].screen.join("\n");
  ok(!/§/.test(a) && /§note\.design-sleeve-[rt]\./.test(b), L + ": 화면 줄은 en 표지로 보이고 ko 는 원문");
});
console.log("i18nSavedBytesCheck: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
