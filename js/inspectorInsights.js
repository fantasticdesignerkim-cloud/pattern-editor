// inspector 이세 배지 · 계산 노트 · 원형/디자인 비교(읽기 전용 · UI 전용 · 2026-11-12 apple-light-ui).
// ── 원칙: 새 제도 계산을 하지 않는다. 앱이 이미 계산해 화면에 쓴 글자만 읽어 다시 보여 준다.
//    · 소매 이세 = SVG 이세 카드(js/sleeve.js cardRows: 뒤/앞 암홀 · 이세 · 총 이세)
//    · 계산 노트 = 하단 상태줄 #sb(js/sleeve.js updateStatusBar 문자열)
//    · 원형/디자인 비교 = designSleeve.referenceSilhouette(원형 소매 기준값 — ui.js refSleeveVals 와 같은 호출) vs 입력칸 값
// ── 판정 기준(조정 가능한 기본값 — 아래 상수만 바꾸면 된다):
//    · 이세 < 0 = «부족»: js/sleeve.js 이세 카드가 음수를 빨강(warn: ease < 0)으로 표시하는 기존 규칙과 같다.
//    · 목표 이세 = AH × 5%, |총 이세 − 목표| ≥ 1cm = «확인»: js/designSleeveA.js(소매 Ⓐ) 의 «목표 이세 = (앞AH+뒤AH)×5%»와
//      ease-adjust-ge-1cm 경고(«책: 1cm 이상이면 치수 오측정 가능»)를 원형 화면에 **참고로** 빌려 쓴 것이다(원형 규칙으로 확정된 값 아님).
(function () {
  "use strict";
  const EASE_TARGET_RATIO = 0.05;   // designSleeveA.js 목표 이세 비율(소매 Ⓐ)
  const EASE_DELTA_WARN = 1;        // designSleeveA.js ease-adjust-ge-1cm
  const $ = id => document.getElementById(id);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const num = t => { const m = String(t || "").match(/[-+]?\d+(?:\.\d+)?/); return m ? parseFloat(m[0]) : null; };
  const sg = v => (v >= 0 ? "+" : "") + v.toFixed(2);
  // 원래 한국어 글자(js/draftI18n.js 가 en/ja 로 바꿔 보인 요소도 원래 글자로 읽는다 — 아래 정규식·라벨 계약은 그대로)
  const src = el => (window.draftI18n ? window.draftI18n.source(el) : (el ? el.textContent : ""));
  const T = (k, p) => t("note.inspector-insights." + k, p);

  function stage() { return document.documentElement.dataset.workspaceStage || "draft"; }

  // SVG 이세 카드 읽기: 라벨 → {값, 이세}
  function readEaseCard() {
    const card = document.querySelector("#cv .ease-card"); if (!card) return null;
    const out = {};
    card.querySelectorAll(".ease-card-label").forEach(l => {
      const y = l.getAttribute("y"), row = { val: null, ease: null };
      card.querySelectorAll('text[y="' + y + '"]').forEach(t => {
        if (t.classList.contains("ease-card-val")) row.val = src(t);
        if (t.classList.contains("ease-card-ease")) row.ease = src(t);
      });
      out[src(l).trim()] = row;
    });
    return out;
  }
  // 상태줄 읽기(문자열 그대로 · 실패한 항목은 생략)
  function readStatus() {
    const t = src($("sb")) || "", r = {};
    let m;
    if ((m = t.match(/뒤진동=([\d.]+)cm 앞진동=([\d.]+)cm 합계=([\d.]+)cm/))) r.ah = { back: m[1], front: m[2], sum: m[3] };
    if ((m = t.match(/앞어깨=([\d.]+)cm 뒤어깨=([\d.]+)cm/))) r.sh = { front: m[1], back: m[2] };
    if ((m = t.match(/뒤소매\S*=뒤진동\+1\+α\(([-\d.]+)\)=([-\d.]+)cm/))) r.backT = { alpha: m[1], val: m[2] };
    if ((m = t.match(/소매산 문화식=([\d.]+) 추천식=([\d.]+) 적용\(([^)]+)\)=([\d.]+)([+-][\d.]+)=([\d.]+)cm/))) r.cap = { cul: m[1], rec: m[2], mode: m[3], base: m[4], adj: m[5], fin: m[6] };
    if ((m = t.match(/다트총량=([\d.]+) a=([\d.]+) b=([\d.]+) c=([\d.]+) d=([\d.]+) e=([\d.]+) f=([\d.]+)/))) r.dart = { total: m[1], a: m[2], b: m[3], c: m[4], d: m[5], e: m[6], f: m[7] };
    return r;
  }

  function badge(kind, text) { return '<span class="ax-badge ax-badge-' + kind + '">' + esc(text) + "</span>"; }

  function renderDraft() {
    const box = $("axInsightsDraft"); if (!box) return;
    if (stage() !== "draft") { box.hidden = true; const c = $("axEaseChip"); if (c) c.hidden = true; return; }
    const card = readEaseCard(), st = readStatus();
    let h = "";
    // ── 이세 묶음
    h += '<div class="ax-sec-label">' + esc(T("sec-ease")) + '</div><div class="ax-group">';
    const tot = card && card["총 이세"] ? num(card["총 이세"].val) : null;
    if (tot == null) {
      h += '<div class="ax-cell ax-muted">' + esc(T("empty", { all: t("canvas.main.mode-all"), sleeve: t("canvas.main.mode-sleeve") })) + '</div>';
    } else {
      const back = card["뒤 암홀"] || {}, front = card["앞 암홀"] || {};
      const bE = num(back.ease), fE = num(front.ease);
      const ah = st.ah ? parseFloat(st.ah.sum) : null;
      const target = ah != null ? ah * EASE_TARGET_RATIO : null, delta = target != null ? tot - target : null;
      let kind = "ok", label = T("ok");
      if (tot < 0 || (bE != null && bE < 0) || (fE != null && fE < 0)) { kind = "bad"; label = T("bad"); }
      else if (delta != null && Math.abs(delta) >= EASE_DELTA_WARN) { kind = "warn"; label = T("warn"); }
      h += '<div class="ax-cell ax-row"><span>' + esc(T("total")) + '</span><span class="ax-val">' + esc(card["총 이세"].val) + " " + badge(kind, label) + "</span></div>";
      h += '<div class="ax-cell ax-row"><span>' + esc(T("row-back")) + '</span><span class="ax-val">' + esc(back.val || "—") + " · " + esc((back.ease || "").replace("이세 ", "")) + "</span></div>";
      h += '<div class="ax-cell ax-row"><span>' + esc(T("row-front")) + '</span><span class="ax-val">' + esc(front.val || "—") + " · " + esc((front.ease || "").replace("이세 ", "")) + "</span></div>";
      if (target != null) h += '<div class="ax-cell ax-row"><span>' + esc(T("target", { pct: EASE_TARGET_RATIO * 100 })) + '</span><span class="ax-val">' + esc(T("target-val", { target: target.toFixed(2), delta: sg(delta) })) + "</span></div>";
    }
    // 판정 기준 안내(ko 원문): «… 확인(소매 Ⓐ 규칙을 참고로 적용 — 원형 규칙 아님)» = note.inspector-insights.foot-ease
    h += '</div><div class="ax-foot">' + esc(T("foot-ease", { pct: EASE_TARGET_RATIO * 100, warn: EASE_DELTA_WARN })) + "</div>";
    // ── 계산 노트(상태줄 문자열 그대로)
    if (st.ah || st.cap || st.dart) {
      h += '<div class="ax-sec-label">' + esc(T("sec-calc")) + '</div><div class="ax-group">';
      if (st.ah) h += '<div class="ax-cell"><div class="ax-k">' + esc(T("k-ah")) + '</div><div class="ax-v">' + esc(T("v-ah", { back: st.ah.back, front: st.ah.front })) + " = <b>" + st.ah.sum + " cm</b></div></div>";
      if (st.cap) h += '<div class="ax-cell"><div class="ax-k">' + esc(T("k-cap")) + '</div><div class="ax-v">' + esc(T("v-cap-formulas", { cul: st.cap.cul, rec: st.cap.rec })) + "<br>" +
        esc(T("v-cap-applied", { mode: i18n.fromKo(st.cap.mode), base: st.cap.base, adj: st.cap.adj })) + " = <b>" + st.cap.fin + " cm</b></div></div>";
      if (st.backT) h += '<div class="ax-cell"><div class="ax-k">' + esc(T("k-back-target")) + '</div><div class="ax-v">' + esc(T("v-back-target", { alpha: st.backT.alpha })) + " = <b>" + st.backT.val + " cm</b></div></div>";
      if (st.sh) h += '<div class="ax-cell"><div class="ax-k">' + esc(T("k-shoulder")) + '</div><div class="ax-v">' + esc(T("v-shoulder", { front: st.sh.front, back: st.sh.back })) + "</div></div>";
      if (st.dart) {
        const d = st.dart;
        h += '<div class="ax-cell"><div class="ax-k">' + esc(T("k-dart", { total: d.total })) + '</div><div class="ax-dart">' +
          ["a", "b", "c", "d", "e", "f"].map(k => '<div><span>' + k + "</span><b>" + d[k] + "</b></div>").join("") + "</div></div>";
      }
      h += '</div><div class="ax-foot">' + esc(T("foot-calc")) + "</div>";
    }
    if (box.innerHTML !== h) box.innerHTML = h;
    box.hidden = false;
    renderChip(card, st);
  }

  // 좁은 화면 시트 머리줄 요약(같은 판정 · 같은 값). 표시 여부는 CSS(≤615px)가 정한다.
  function renderChip(card, st) {
    const chip = $("axEaseChip"); if (!chip) return;
    const tot = card && card["총 이세"] ? num(card["총 이세"].val) : null;
    if (stage() !== "draft" || tot == null) { chip.hidden = true; return; }
    const bE = num((card["뒤 암홀"] || {}).ease), fE = num((card["앞 암홀"] || {}).ease);
    const ah = st.ah ? parseFloat(st.ah.sum) : null, delta = ah != null ? tot - ah * EASE_TARGET_RATIO : null;
    let kind = "ok", label = T("ok");
    if (tot < 0 || (bE != null && bE < 0) || (fE != null && fE < 0)) { kind = "bad"; label = T("bad"); }
    else if (delta != null && Math.abs(delta) >= EASE_DELTA_WARN) { kind = "warn"; label = T("warn"); }
    const h = esc(t("canvas.draft-svg.ease", { v: card["총 이세"].val })) + " " + badge(kind, label);
    if (chip.innerHTML !== h) chip.innerHTML = h;
    chip.hidden = false;
  }

  function renderSleeveCompare() {
    const box = $("axSleeveCompare"); if (!box) return;
    const dw = window.designWorkflow, ds = window.designSleeve;
    const project = stage() === "design" && dw && dw.current ? dw.current() : null;
    const ref = project && ds && ds.referenceSilhouette ? ds.referenceSilhouette(project.referenceGeometry && project.referenceGeometry.sleeve) : null;
    if (!ref) { box.hidden = true; return; }
    const rows = [[t("inspector.insp.label-9"), ref.sleeveLengthCm, "inpSleeveLength"], [T("cmp-cuff"), ref.cuffCircumferenceCm, "inpSleeveCuff"],
                  [t("note.sleeve-presets.input-upper-arm-cm"), ref.bicepCm, "inpSleeveBicep"], [T("k-cap"), ref.capHeightCm, "inpSleeveCapHeight"]];
    let h = '<div class="ax-sec-label">' + esc(T("cmp-title")) + '</div><div class="ax-group"><div class="ax-cell ax-tri ax-head"><span></span><span>' + esc(t("header.stage-bar.button-1")) + "</span><span>" + esc(t("header.stage-bar.button-2")) + "</span></div>";
    rows.forEach(([l, b, id]) => {
      const el = $(id), raw = el ? String(el.value).trim() : "", d = raw === "" ? null : Number(raw);
      // 입력칸은 ui.js fmtL 로 0.1cm 반올림해 채워지므로 같은 자릿수로 비교(반올림 차이를 «다름»으로 보이지 않게)
      const diff = d != null && isFinite(d) && b != null && Math.abs(d - Math.round(b * 10) / 10) > 1e-9;
      h += '<div class="ax-cell ax-tri"><span>' + esc(l) + "</span><span>" + (b != null ? b.toFixed(2) : "—") + "</span><span>" +
        (d != null && isFinite(d) ? d.toFixed(2) : "—") + (diff ? " " + badge("warn", t("err.inspector-insights.render-sleeve-compare-1")) : "") + "</span></div>";
    });
    h += '</div><div class="ax-foot">' + esc(T("cmp-foot")) + "</div>";
    if (box.innerHTML !== h) box.innerHTML = h;
    box.hidden = false;
  }

  // ── 입력칸 범위 안내(읽기 전용): 코드에 이미 있는 범위만 보여 준다(새 수치 없음).
  //    · 입력칸의 min·max 속성(index.html)이 **둘 다** 있을 때만 «입력 범위 a–b»
  //    · B 가슴둘레: js/sleeve.js getSleeveAlpha 주석의 «문화식 표 기준 77~84 … 100~104» = 뒤소매 α 표가 다루는 범위(권장 범위가 아님)
  //    · 그 밖(W·BL·소매길이·소매단둘레·다트 총량 등 범위가 코드에 없는 칸)은 아무것도 쓰지 않는다.
  const RANGE_FROM_CODE = { inpB: "range-alpha-table" };   // ko «뒤소매 α 표 77–104»
  function addRangeHints() {
    document.querySelectorAll(".inspector .row input[type=number], .inspector .row input[type=range]").forEach(inp => {
      const lab = inp.parentElement && inp.parentElement.querySelector(":scope > label");
      if (!lab || lab.querySelector(".ax-range")) return;
      let m = RANGE_FROM_CODE[inp.id] ? i18n.msg("note.inspector-insights." + RANGE_FROM_CODE[inp.id]) : null;
      if (!m && inp.hasAttribute("min") && inp.hasAttribute("max")) {
        const fmt = v => String(v).replace("-", "−");
        m = i18n.msg("note.inspector-insights.range", { min: fmt(inp.getAttribute("min")), max: fmt(inp.getAttribute("max")) });   // ko «입력 범위 a ~ b»
      }
      if (!m) return;
      // 라벨 글자가 data-i18n 이면 그 글자만 안쪽 span 으로 옮긴다 — 범위 span 을 붙인 뒤에도 언어 전환이 라벨을 다시 쓰게(같은 키·같은 글자).
      if (lab.hasAttribute("data-i18n")) {
        const txt = document.createElement("span");
        txt.setAttribute("data-i18n", lab.getAttribute("data-i18n"));
        txt.textContent = lab.textContent;
        lab.removeAttribute("data-i18n");
        lab.textContent = "";
        lab.appendChild(txt);
      }
      const sp = document.createElement("span"); sp.className = "ax-range";
      i18n.show(sp, m);
      lab.appendChild(sp);
    });
  }
  addRangeHints();

  let queued = false;
  function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; try { renderDraft(); renderSleeveCompare(); } catch (_) {} }); }
  const sb = $("sb");
  if (sb && window.MutationObserver) new MutationObserver(schedule).observe(sb, { childList: true, characterData: true, subtree: true });
  if (window.MutationObserver) new MutationObserver(schedule).observe(document.documentElement, { attributes: true, attributeFilter: ["data-workspace-stage"] });
  document.addEventListener("input", e => { if (e.target && /^inpSleeve/.test(e.target.id || "")) schedule(); });
  document.addEventListener("click", schedule, true);
  if (window.i18n && i18n.onChange) i18n.onChange(schedule);   // 언어를 바꾸면 패널 글자를 다시 그린다(값은 그대로)
  schedule();
})();
