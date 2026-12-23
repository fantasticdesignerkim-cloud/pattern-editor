// ══════════════════════════════════════════════
// cutUiDom.js — 재단 화면 동작 검사용 작은 DOM(검사 도구 · 제품 코드 아님)
//   index.html 의 실제 #cutView 마크업을 읽어 만들고, 실제 엔진·cutPrep.js·cutPrint.js 원문을 VM 에서 돌린다.
//   배치(px)는 없다 — 크기·가림은 브라우저에서 확인한다. 저장소(localStorage)는 두지 않는다.
//   open({ cutPrep, cutPrint }) 로 다른 원문(옛 코드)을 넣어 음성 대조를 할 수 있다.
// ══════════════════════════════════════════════
"use strict";
require("./i18nT").patchVm();
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8"), J = JSON.stringify;
const VOID = { input: 1, br: 1, img: 1, hr: 1, meta: 1, link: 1, path: 0 };
const unesc = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&amp;/g, "&");

function matchOne(n, sel) {   // tag#id.class[attr="v"] 묶음 하나
  if (!n.tagName || n.tagName === "#TEXT") return false;
  const re = /^([a-zA-Z][\w-]*|\*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g; let s = sel, m;
  while (s) { re.lastIndex = 0; m = re.exec(s); if (!m || m.index !== 0) throw new Error("cutUiDom: 지원하지 않는 선택자 " + sel);
    if (m[1] && m[1] !== "*" && n.tagName.toLowerCase() !== m[1].toLowerCase()) return false;
    if (m[2] && n.id !== m[2]) return false;
    if (m[3] && !n.classList.contains(m[3])) return false;
    if (m[4] && (!(m[4] in n.attrs) || (m[5] != null && n.attrs[m[4]] !== m[5]))) return false;
    s = s.slice(m[0].length); }
  return true;
}
function matches(n, sel, scope) {
  return sel.split(",").some(one => {
    const parts = one.trim().replace(/\s*>\s*/g, " > ").split(/\s+/); let i = parts.length - 1, cur = n;
    if (!matchOne(cur, parts[i])) return false; i--;
    while (i >= 0) {
      if (parts[i] === ">") { cur = cur.parentNode; i--; if (!cur || !(parts[i] === ":scope" ? cur === scope : matchOne(cur, parts[i]))) return false; i--; }
      else { cur = cur.parentNode; while (cur && !matchOne(cur, parts[i])) cur = cur.parentNode; if (!cur) return false; i--; }
    }
    return true; });
}
class El {
  constructor(tag, doc) { this.tagName = String(tag).toUpperCase(); this.attrs = {}; this.children_ = []; this.parentNode = null; this._t = ""; this.ls = []; this.style = {}; this.ownerDocument = doc; this.scrollTop = 0;
    const self = this;
    this.dataset = new Proxy({}, { get: (o, k) => typeof k === "string" ? self.attrs["data-" + k.replace(/[A-Z]/g, c => "-" + c.toLowerCase())] : undefined, set: (o, k, v) => { self.attrs["data-" + k.replace(/[A-Z]/g, c => "-" + c.toLowerCase())] = String(v); return true; } });
    this.classList = { a: () => (self.attrs["class"] || "").split(/\s+/).filter(Boolean), contains(c) { return this.a().includes(c); }, add(c) { if (!this.contains(c)) self.attrs["class"] = this.a().concat(c).join(" "); }, remove(c) { self.attrs["class"] = this.a().filter(x => x !== c).join(" "); }, toggle(c, on) { const w = on === undefined ? !this.contains(c) : on; w ? this.add(c) : this.remove(c); return w; } }; }
  get id() { return this.attrs.id || ""; } set id(v) { this.attrs.id = String(v); }
  get className() { return this.attrs["class"] || ""; } set className(v) { this.attrs["class"] = String(v); }
  get children() { return this.children_.filter(c => c.tagName !== "#TEXT"); }
  get firstChild() { return this.children_[0] || null; }
  get nextElementSibling() { const s = this.parentNode ? this.parentNode.children : []; return s[s.indexOf(this) + 1] || null; }
  get value() { if (this._v != null) return this._v; if (this.tagName === "SELECT") { const o = this.querySelectorAll("option"), s = o.find(x => "selected" in x.attrs) || o[0]; return s ? s.attrs.value : ""; } return this.attrs.value || ""; }
  set value(v) { this._v = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  insertBefore(c, ref) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children_.indexOf(ref) : -1; if (i < 0) this.children_.push(c); else this.children_.splice(i, 0, c); return c; }
  appendChild(c) { return this.insertBefore(c, null); }
  removeChild(c) { const i = this.children_.indexOf(c); if (i >= 0) { this.children_.splice(i, 1); c.parentNode = null; } return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  get textContent() { return this.tagName === "#TEXT" ? this._t : this.children_.map(c => c.textContent).join(""); }
  set textContent(v) { this.children_.forEach(c => { c.parentNode = null; }); this.children_ = []; if (String(v)) { const t = new El("#text", this.ownerDocument); t._t = String(v); this.appendChild(t); } }
  get innerHTML() { return this._html || ""; }
  set innerHTML(h) { this.textContent = ""; this._html = String(h); parseInto(this, String(h)); }
  matches(sel) { return matches(this, sel, null); }
  querySelectorAll(sel) { const out = [], scope = this; (function w(n) { n.children_.forEach(c => { if (c.tagName !== "#TEXT") { if (matches(c, sel, scope)) out.push(c); w(c); } }); })(this); out.forEach = Array.prototype.forEach; return out; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) { let n = this; while (n) { if (matches(n, sel, null)) return n; n = n.parentNode; } return null; }
  contains(n) { while (n) { if (n === this) return true; n = n.parentNode; } return false; }
  addEventListener(k, f, cap) { this.ls.push([k, f, !!cap]); }
  getBoundingClientRect() { return this.rect || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  setPointerCapture() {} focus() {}
  fire(type, extra) { const e = Object.assign({ type, target: this, defaultPrevented: false, _s: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this._s = true; } }, extra || {});
    for (let n = this; n && !e._s; n = n.parentNode) n.ls.filter(l => l[0] === type && (type !== "toggle" || n === this || l[2])).forEach(l => l[1](e));
    return e; }
  click() { if (this.disabled) return; const e = this.fire("click"), s = this.closest("summary"); if (s && !e.defaultPrevented && s.parentNode.tagName === "DETAILS") { s.parentNode.open = !s.parentNode.open; s.parentNode.fire("toggle"); } }
}
["disabled", "hidden", "open"].forEach(k => Object.defineProperty(El.prototype, k, { get() { return k in this.attrs; }, set(v) { if (v) this.attrs[k] = ""; else delete this.attrs[k]; } }));
["title", "type"].forEach(k => Object.defineProperty(El.prototype, k, { get() { return this.attrs[k] || ""; }, set(v) { this.attrs[k] = String(v); } }));
function parseInto(root, h) {
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:[^>"]|"[^"]*")*)>|[^<]+/g; let m, cur = root;
  while ((m = re.exec(h))) {
    if (!m[2]) { if (m[0][0] !== "<") { const t = new El("#text", root.ownerDocument); t._t = unesc(m[0]); cur.appendChild(t); } continue; }
    const tag = m[2].toLowerCase();
    if (m[1]) { let n = cur; while (n !== root && n.tagName.toLowerCase() !== tag) n = n.parentNode; if (n !== root) cur = n.parentNode; continue; }
    const e = new El(tag, root.ownerDocument), ar = /([\w:-]+)(?:="([^"]*)")?/g; let a;
    while ((a = ar.exec(m[3]))) e.attrs[a[1]] = a[2] == null ? "" : unesc(a[2]);
    cur.appendChild(e); if (!VOID[tag] && !/\/\s*$/.test(m[3])) cur = e;
  }
}

const REF = JSON.parse(read("test/harness/fixtures/blockReferenceGeometry.json"));
const line = (p, q) => ({ kind: "line", from: { x: p[0], y: p[1] }, to: { x: q[0], y: q[1] } });
const REFSLEEVE = () => ({ outline: [{ kind: "path", commands: [{ type: "M", points: [{ x: 5.53, y: 66.42 }] }, { type: "C", points: [{ x: 12, y: 56 }, { x: 18, y: 53 }, { x: 23.75, y: 53 }] }, { type: "C", points: [{ x: 29, y: 53 }, { x: 35, y: 56 }, { x: 39.29, y: 66.42 }] }] },
  line([5.53, 66.42], [7.56, 105]), line([39.29, 66.42], [37.56, 105]), line([7.56, 105], [37.56, 105])], construction: [] });
const SNAPSHOT = () => ({ schemaVersion: 8, source: { measurements: { B: 83, W: 64, BL: 38, SL: 52, Hem: 30, capAdj: 0, capFormula: "bunka", dartTotal: 12 }, handles: { armH: null, fArmH: null, bNeckH: null, fNeckH: null, sleeveH: null }, appliedDarts: { front: null, back: null } },
  geometry: Object.assign(JSON.parse(J(REF)), { sleeve: REFSLEEVE() }) });
const EX = []; "BCDEFGHIJKLMNOPQRSTUVWXYZ".split("").forEach(k => { if (fs.existsSync(path.join(ROOT, "js", "designSleeve" + k + ".js"))) EX.push("designSleeve" + k + ".js"); EX.push("sleeve" + k + "Apply.js"); });
const ENGINE = ["blockWorkflow.js", "designProject.js", "sideSeamMagnet.js", "designLineTool.js", "sleeveSplit.js", "sleeveOutlineEdit.js", "designFlare.js", "designJoin.js", "designWaistSeam.js", "designYokeSeam.js", "designPrincess.js",
  "designPlacket.js", "designBodice.js", "bodicePresets.js", "designLayout.js", "designRenderer.js", "bodiceCheckpoint.js", "peplumAnnotation.js", "designSleeve.js", "sleeveMeasure.js", "sleeveCheckpoint.js", "sleevePresets.js",
  "designSleeveA.js", "designCuff.js", "sleeveAApply.js", "sleeveAnnotation.js", "designCollar.js", "collarPresets.js", "collarCheckpoint.js", "designResult.js", "projectFile.js", "seamMatch.js", "seamAllowance.js"].concat(EX);

// 셔츠 한 벌을 완료하고 재단 화면을 연다. src = { cutPrep, cutPrint } 원문(없으면 지금 파일) · html = index.html 원문
function open(src) {
  src = src || {};
  const doc = { readyState: "complete", ls: [] }, rootEl = new El("html", doc), body = new El("body", doc); rootEl.appendChild(body);
  rootEl.setAttribute("data-workspace-stage", "design");
  const html = src.html || read("index.html"), a = html.indexOf("<section class=\"cut-view\""), b = html.indexOf("</section>", a);
  const wrap = new El("div", doc); body.appendChild(wrap);
  parseInto(wrap, "<button id=\"stageCut\"></button><div id=\"cutPrepNote\"></div><div id=\"designResultCheckNote\"></div><span id=\"appVersion\">v</span>" + html.slice(a, b + 10));
  Object.assign(doc, { documentElement: rootEl, body, createElement: t => new El(t, doc), createElementNS: (n, t) => new El(t, doc), getElementById: id => rootEl.querySelector("#" + id), querySelector: s => rootEl.querySelector(s), querySelectorAll: s => rootEl.querySelectorAll(s), addEventListener(k, f) { doc.ls.push([k, f]); } });
  const T = require("./i18nT"), t = (k, p) => T.t(k, p);
  const i18n = T.i18n;
  const sb = { window: {}, console: { log() {}, warn() {} }, Math, JSON, Object, Array, isFinite, structuredClone, Error, Date, Promise, Number, String, Map, Set, WeakMap, setTimeout: () => 0, clearTimeout() {}, i18n, t,
    c2p: (x, y) => [x * 10, y * 10], SC: 10, viewZ: 1, eventToPatternPoint: e => [e.px, e.py], render() {}, svg: { addEventListener() {}, setPointerCapture() {}, releasePointerCapture() {} },
    document: { createElementNS: () => ({ setAttribute() {}, appendChild() {} }), getElementById: () => null, addEventListener() {} } };
  sb.globalThis = sb; vm.createContext(sb); const W = sb.window;
  Object.assign(W, { isDesignStageActive: () => true, addEventListener() {}, refreshDesignResultUI() {}, i18n, innerWidth: 0, innerHeight: 0 });
  sb.captureBlockSnapshot = SNAPSHOT;
  ENGINE.forEach(f => vm.runInContext(read("js/" + f), sb, { filename: f }));
  W.designLineQuickBar = { sync() {} }; W.projectSessionUI = { snapshot: () => ({ stage: "design", subtab: "collar" }), unfinished: () => [], afterRestore() {} };
  sb.document = doc; W.document = doc;
  vm.runInContext(src.cutPrep || read("js/cutPrep.js"), sb, { filename: "cutPrep.js" }); vm.runInContext(src.cutPrint || read("js/cutPrint.js"), sb, { filename: "cutPrint.js" }); vm.runInContext(read("js/cutDxf.js"), sb, { filename: "cutDxf.js" });
  let pid = null; W.bodicePresets.families().forEach(f => f.variants.forEach(v => { if (v.symbol === "A" && v.presetId) pid = pid || v.presetId; }));
  const P = W.designWorkflow.startFromBlock(W.blockWorkflow.complete()), bp = W.bodicePresets.bodyParams(pid);
  P.working.parameters.neckline = { mode: "parametric", type: "original", parameters: {} }; P.working.parameters.body = bp;
  P.working.geometry = Object.assign({}, W.designBodice.computeGeometry(P.referenceGeometry, { body: bp }), { sleeve: P.working.geometry.sleeve });
  P.working.designOutline = null; P.working.frontPlacket = null; W.designLayout.ensureLayout(P);
  const pp = { overlapCm: 1.2, facingWidthCm: 1.2, lengthMode: "full" }, pr = W.designPlacket.compute(W.bodiceCheckpoint.effectiveOutline(P, "front"), pp);
  P.working.frontPlacket = { parameters: pp, outline: pr.outline, construction: pr.construction };
  const ok1 = W.bodiceCheckpoint.complete(P).ok && W.sleeveAApply.apply(P, { sleeveLengthCm: 52 }).ok && W.sleeveCheckpoint.complete(P).ok;
  const plan = W.collarPresets.composeDraft("bunka-shirt-collar-M", W.bodiceCheckpoint.latest(P), W.designCollar); if (plan.ok) { P.working.collarDraft = plan.draft; P.working.collarResult = null; }
  const ready = ok1 && plan.ok && W.collarCheckpoint.complete(P).ok && W.designResult.complete(P).ok && W.cutPrep.open();
  const $ = id => doc.getElementById(id);
  return { ready, W, P, doc, $, sel: () => W.cutPrep.viewState().sel, edge: () => W.cutPrep.viewState().edge, q: s => rootEl.querySelector(s), qa: s => rootEl.querySelectorAll(s),
    type(input, v) { input.value = v; input.fire("input"); input.fire("change"); },
    reopen() { W.cutPrep.close(); return W.cutPrep.open(); },
    item: id => rootEl.querySelectorAll(".cut-item").find(x => x.querySelector(".cut-item-btn[data-piece=\"" + id + "\"]")) || null,
    tapEdge(p, e) { const h = rootEl.querySelectorAll(".cut-piece[data-piece=\"" + p + "\"] .cut-edge-hit[data-edge=\"" + e + "\"]")[0], svg = $("cutCv"); svg.rect = { left: 0, top: 0, right: 800, bottom: 600, width: 800, height: 600 };
      const ev = { clientX: 400, clientY: 300, pointerId: 1, pointerType: "mouse" }; h.fire("pointerdown", ev); h.fire("pointerup", ev); } };
}
module.exports = { open, El };
