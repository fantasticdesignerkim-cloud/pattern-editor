// ══════════════════════════════════════════════
// outlinePicker.js — 설정바 윤곽선 선택 UI (handoff DOROBO-OUTLINE-1222 · 표시 전용)
//
//   오른쪽 디자인 패널의 몸판 라인 · 소매 라인 · 칼라 종류 select 옆에 family 별 작은 검은 윤곽선 그림
//   타일(radiogroup)을 붙이고, 네크라인 카드 7개에 각자의 그림을 얹는다.
//
//   ★ 진실은 그대로 기존 DOM 이다 — select 의 value·option(글자·비활성)과 .neck-card 의 aria-pressed.
//     타일은 그것을 비추기만 하고, 고르면 select.value 를 바꾸고 기존 "change" 이벤트를 보낸다
//     (세부 제도 재구성·적용 버튼·게이트·비활성 사유는 전부 기존 ui.js 핸들러가 한다). 적용(라인 적용)은 분리 유지.
//   ★ 형상·저장·DXF·hash 와 무관. 저장소(localStorage) 쓰지 않음. 접힘 상태는 세션 메모리만.
//   ★ 그림 = 윤곽선만(음영·봉제 묘사 없음). 색은 currentColor — 선택 시 CSS 가 파란 선·연파랑 바탕을 준다.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // ── 그림(viewBox 0 0 40 40) ── 모든 path 는 fill 없음 · 선만.
  var TORSO_TOP = "M15 6Q20 10 25 6L32 8Q30 12 31 15M15 6L8 8Q10 12 9 15";   // 목둘레·어깨·진동(좌우)
  var NECK_SHOULDER = "M4 16L13 11M36 16L27 11";                              // 칼라·네크라인 그림의 어깨선
  var ICONS = {
    bodice: {
      "boxy-line": [TORSO_TOP, "M9 15L9 34L31 34L31 15"],
      "shaped-line": [TORSO_TOP, "M9 15Q14.5 25 10 34L30 34Q25.5 25 31 15"],
      "princess-line": [TORSO_TOP, "M9 15Q12 24 10 34L30 34Q28 24 31 15", "M10 11Q16 16 15 34M30 11Q24 16 25 34"],
      "flare-line": [TORSO_TOP, "M9 15L5 34Q20 37 35 34L31 15"],
      "neck-tuck": [TORSO_TOP, "M9 15L9 34L31 34L31 15", "M18 9L18 15M22 9L22 15"],
      "neck-gather": [TORSO_TOP, "M9 15L9 34L31 34L31 15", "M17 9L16.5 13M19 10L19 14M21 10L21 14M23 9L23.5 13"],
      "waist-seam": [TORSO_TOP, "M9 15Q12 20 11 24L29 24Q28 20 31 15", "M11 24L6 34Q20 37 34 34L29 24"],
      "yoke-seam-1": [TORSO_TOP, "M9 15L9 34L31 34L31 15", "M9 20L31 20"],
      "yoke-seam-2": [TORSO_TOP, "M9 15L9 34L31 34L31 15", "M9 19L15 19L20 23L25 19L31 19"],
      "yoke-seam-3": [TORSO_TOP, "M9 15L9 34L31 34L31 15", "M8.4 11.5L15 9.5Q20 13.5 25 9.5L31.6 11.5"]
    },
    sleeve: {
      "base": ["M6 14Q12 4 20 4Q28 4 34 14L30 36L10 36Z", "M20 4L20 36"],
      "straight-sleeve": ["M6 14Q12 4 20 4Q28 4 34 14L34 36L6 36Z"],
      "tight-sleeve": ["M6 14Q12 4 20 4Q28 4 34 14L25.5 36L14.5 36Z"],
      "flare-sleeve": ["M10 14Q14 4 20 4Q26 4 30 14L37 34Q20 38 3 34Z"],
      "tuck-sleeve": ["M6 14Q12 4 20 4Q28 4 34 14L32 36L8 36Z", "M17 5L17 11M23 5L23 11"],
      "puff-sleeve": ["M5 15Q8 2 20 2Q32 2 35 15Q36 24 30 30L10 30Q4 24 5 15Z", "M10 30L10 36L30 36L30 30"],
      "short-sleeve": ["M5 18Q12 6 20 6Q28 6 35 18L33 26L7 26Z"],
      "dolman-sleeve": ["M15 6Q20 10 25 6L38 16L38 22L24 30L24 36L16 36L16 30L2 22L2 16Z"],
      "shirt-sleeve": ["M5 12Q12 6 20 6Q28 6 35 12L32 31L8 31Z", "M8 31L8 36L32 36L32 31"],
      "raglan-sleeve": ["M15 6Q20 10 25 6L36 14L33 20L30 18L30 36L10 36L10 18L7 20L4 14Z", "M15 6L10 18M25 6L30 18"],
      "kimono-sleeve": ["M15 6Q20 10 25 6L38 12L37 19L30 19L30 36L10 36L10 19L3 19L2 12Z"]
    },
    collar: {
      "none": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M15 26A5 5 0 1 0 25 26A5 5 0 1 0 15 26M16.5 29.5L23.5 22.5"],
      "stand-collar": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M13 11L13 5Q20 13 27 5L27 11"],
      "shirt-collar-one-piece": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M13 11L12 6Q20 10 28 6L27 11", "M12 6L16 18L20 15L24 18L28 6"],
      "shirt-collar-with-band": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M13 11L13 7Q20 13 27 7L27 11", "M13 7L12 3Q20 6 28 3L27 7", "M14 9L17 20L20 16L23 20L26 9"],
      "flat-collar": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M13 11Q7 22 19 21L20 17L21 21Q33 22 27 11"],
      "sailor-collar": [NECK_SHOULDER, "M13 11L20 30L27 11", "M13 11L7 13L19 28M27 11L33 13L21 28"],
      "bow-collar": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M20 16L13 12L13 20ZM20 16L27 12L27 20Z", "M19 17L16 30M21 17L24 30"],
      "frill-collar": [NECK_SHOULDER, "M13 11Q20 20 27 11", "M13 11Q9 15 11 18Q12 22 16 21Q18 25 20 22Q22 25 24 21Q28 22 29 18Q31 15 27 11"],
      "hood": ["M4 32L13 27M36 32L27 27", "M13 27Q20 33 27 27", "M13 27Q8 4 20 4Q32 4 27 27", "M15 24Q12 10 20 9Q28 10 25 24"],
      "tailored-collar": [NECK_SHOULDER, "M13 11L20 32L27 11", "M13 11L15 19L12 20L18 27M27 11L25 19L28 20L22 27"],
      "shawl-collar": [NECK_SHOULDER, "M13 11L20 32L27 11", "M13 11Q9 22 19 30M27 11Q31 22 21 30"],
      "high-neck": ["M4 20L13 15M36 20L27 15", "M13 15L13 4Q20 6 27 4L27 15", "M13 15Q20 18 27 15"]
    },
    neck: {
      // 원형 → 셔츠(목너비·앞깊이 +1) → 스탠드 F(+3): 실제 기본값 순서대로 넓고 깊어진다.
      "original": ["M4 16L14 11M36 16L26 11", "M14 11Q20 18 26 11"],
      "shirt": ["M4 16L13 11M36 16L27 11", "M13 11Q20 22 27 11"],
      "stand-f": ["M4 16L11 11M36 16L29 11", "M11 11Q20 28 29 11"],
      "round": [NECK_SHOULDER, "M13 11Q13 28 20 28Q27 28 27 11"],
      "v": [NECK_SHOULDER, "M13 11L20 30L27 11"],
      "square": [NECK_SHOULDER, "M13 11L13 25L27 25L27 11"],
      "boat": ["M3 13L10 10M37 13L30 10", "M10 10Q20 16 30 10"]
    }
  };
  var SVG_NS = "http://www.w3.org/2000/svg";
  // 기존 select 의 family id → ICONS 키. 원형 소매 기준(SLEEVE_BASE 값)·«카라 없음»(none) 은 catalog 밖 옵션.
  var KIND_OF = { selBodiceFamily: "bodice", selSleeveFamily: "sleeve", selCollarFamily: "collar" };
  // 접기/펼치기 글자 = 사전(js/locales/*.js) 키 · 언어 전환은 i18n.onChange → syncAll 로 다시 쓴다.
  function toggleText(collapsed) {
    var i18n = window.i18n;
    if (!i18n || typeof i18n.t !== "function") return "";
    return collapsed ? i18n.t("note.ui.outline-picker-open") : i18n.t("note.ui.outline-picker-fold");
  }

  function iconKey(kind, value) {
    var set = ICONS[kind] || {};
    if (set[value]) return value;
    if (kind === "sleeve") return "base";   // 원형 소매 기준(값은 ui.js 의 SLEEVE_BASE) — catalog 밖 옵션
    return null;
  }
  function makeSvg(kind, value) {
    var key = iconKey(kind, value), paths = key ? ICONS[kind][key] : ["M8 8L32 8L32 32L8 32Z"];
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 40 40"); svg.setAttribute("aria-hidden", "true"); svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "ol-svg"); svg.setAttribute("data-ol-icon", kind + ":" + (key || "fallback"));
    paths.forEach(function (d) {
      var p = document.createElementNS(SVG_NS, "path"); p.setAttribute("d", d); svg.appendChild(p);
    });
    return svg;
  }

  // ── select → 윤곽선 타일 ──
  var pickers = {};   // selectId → { sel, wrap, grid, toggle, collapsed, sig }
  var seq = 0;
  function optionList(sel) { return Array.prototype.slice.call(sel.options || []); }

  function patchValue(sel, onSet) {
    // 기존 코드가 sel.value = … 로 바꿀 때(프로젝트 열기·초기화 등 이벤트 없음)도 타일을 맞춘다. 원래 setter 를 그대로 호출.
    var proto = Object.getPrototypeOf(sel);
    ["value", "selectedIndex"].forEach(function (prop) {
      var d = null, p = proto;
      while (p && !d) { d = Object.getOwnPropertyDescriptor(p, prop); p = Object.getPrototypeOf(p); }
      if (!d || !d.set || !d.get) return;
      try {
        Object.defineProperty(sel, prop, {
          configurable: true, enumerable: d.enumerable,
          get: function () { return d.get.call(this); },
          set: function (v) { d.set.call(this, v); onSet(); }
        });
      } catch (e) { /* 정의 불가 환경 — change·observer 로만 맞춘다 */ }
    });
  }

  function attachSelect(selId) {
    if (pickers[selId]) return pickers[selId];
    var sel = document.getElementById(selId), kind = KIND_OF[selId];
    if (!sel || !kind) return null;
    var row = sel.closest ? sel.closest(".row") : sel.parentNode;
    var label = row && row.querySelector ? row.querySelector("label[for='" + selId + "']") : null;
    if (label && !label.id) label.id = "olLabel-" + selId;
    var wrap = document.createElement("div");
    wrap.className = "ol-pick"; wrap.setAttribute("data-ol-for", selId); wrap.setAttribute("data-ol-kind", kind);
    var grid = document.createElement("div");
    grid.className = "ol-grid"; grid.id = "olGrid-" + selId + "-" + (++seq);
    grid.setAttribute("role", "radiogroup");
    if (label) grid.setAttribute("aria-labelledby", label.id);
    var toggle = document.createElement("button");
    toggle.type = "button"; toggle.className = "ol-toggle"; toggle.setAttribute("aria-controls", grid.id);
    wrap.appendChild(grid); wrap.appendChild(toggle);
    if (row && row.parentNode) row.parentNode.insertBefore(wrap, row.nextSibling);
    if (row && row.classList) row.classList.add("ol-host");
    // 원래 select 는 DOM·id·핸들러를 그대로 두고 화면·탭 순서에서만 뺀다(값의 진실 · 기존 테스트·코드 계약 유지).
    sel.classList.add("ol-native"); sel.setAttribute("tabindex", "-1"); sel.setAttribute("aria-hidden", "true");
    var P = { sel: sel, kind: kind, wrap: wrap, grid: grid, toggle: toggle, collapsed: false, sig: null };
    pickers[selId] = P;

    grid.addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest(".ol-tile") : null;
      if (b && grid.contains(b)) choose(P, b);
    });
    grid.addEventListener("keydown", function (ev) { onKey(P, ev); });
    toggle.addEventListener("click", function () { P.collapsed = !P.collapsed; render(P); });
    sel.addEventListener("change", function () { render(P); });
    patchValue(sel, function () { render(P); });
    if (typeof MutationObserver === "function") {
      new MutationObserver(function () { render(P); })
        .observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["disabled"] });
    }
    render(P);
    return P;
  }

  function tiles(P) { return Array.prototype.slice.call(P.grid.querySelectorAll(".ol-tile")); }
  function usable(b) { return !b.disabled && b.getAttribute("aria-disabled") !== "true"; }

  function render(P) {
    var sel = P.sel, opts = optionList(sel), sig = opts.map(function (o) { return o.value; }).join("|");
    if (sig !== P.sig) {   // 옵션 구성이 바뀐 때만 타일을 다시 만든다(글자·상태는 아래에서 맞춤)
      P.sig = sig;
      P.grid.replaceChildren.apply(P.grid, opts.map(function (o) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "ol-tile"; b.setAttribute("role", "radio"); b.setAttribute("data-value", o.value);
        b.appendChild(makeSvg(P.kind, o.value));
        var name = document.createElement("span"); name.className = "ol-name"; b.appendChild(name);
        return b;
      }));
    }
    var all = sel.disabled, cur = sel.value, list = tiles(P), focusable = null;
    list.forEach(function (b, i) {
      var o = opts[i], text = o ? String(o.textContent || "").trim() : "";
      var name = b.querySelector(".ol-name"); if (name && name.textContent !== text) name.textContent = text;
      b.title = text;                     // 보류 사유(« · 준비 중» 등)는 option 글자 그대로 — 잘려도 툴팁으로 본다
      var on = !!o && o.value === cur, off = all || !o || o.disabled;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.disabled = off; b.setAttribute("aria-disabled", off ? "true" : "false");
      if (on && !off) focusable = b;
    });
    if (!focusable) focusable = list.filter(usable)[0] || null;
    list.forEach(function (b) { b.tabIndex = b === focusable ? 0 : -1; });
    P.grid.setAttribute("aria-disabled", all ? "true" : "false");
    P.wrap.classList.toggle("is-collapsed", P.collapsed);
    P.toggle.setAttribute("aria-expanded", P.collapsed ? "false" : "true");
    var want = toggleText(P.collapsed);
    if (P.toggle.textContent !== want) P.toggle.textContent = want;
    P.toggle.hidden = list.length < 2;
  }

  function choose(P, b) {
    if (!usable(b)) return;
    var v = b.getAttribute("data-value");
    if (P.sel.value === v) { render(P); return; }
    P.sel.value = v;
    P.sel.dispatchEvent(new Event("change", { bubbles: true }));   // 기존 ui.js 핸들러(세부 제도 재구성·노트·버튼)
    render(P);
  }

  // 방향키·Home·End = 포커스만 옮긴다(선택·change 없음). 확정은 Enter·Space(버튼 기본 동작 = click) 또는 클릭 → choose.
  //   둘러보기만으로 기존 change 핸들러(소매 길이 기본값 채우기 등)가 돌아 입력값이 바뀌지 않게 한다.
  //   접힌 동안에는 선택 타일만 보이므로 이동할 곳이 없다.
  function onKey(P, ev) {
    var k = ev.key, list = tiles(P).filter(function (b) { return usable(b) && (!P.collapsed || b.getAttribute("aria-checked") === "true"); });
    if (!list.length) return;
    var i = list.indexOf(document.activeElement), n;
    if (i < 0) i = 0;
    if (k === "ArrowRight" || k === "ArrowDown") n = list[(i + 1) % list.length];
    else if (k === "ArrowLeft" || k === "ArrowUp") n = list[(i - 1 + list.length) % list.length];
    else if (k === "Home") n = list[0];
    else if (k === "End") n = list[list.length - 1];
    else return;
    ev.preventDefault();
    tiles(P).forEach(function (b) { b.tabIndex = b === n ? 0 : -1; });
    n.focus();
  }

  // ── 네크라인 카드 7개: 기존 버튼 안에 그림만 얹는다 ──
  //   글자는 data-i18n 이 textContent 로 다시 쓰므로(언어 전환) 그림이 지워지면 observer 가 다시 넣는다.
  function decorateNeckCards() {
    var box = document.getElementById("necklineCards"); if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll(".neck-card"), function (c) {
      if (c.querySelector(".ol-svg")) return;
      c.insertBefore(makeSvg("neck", c.getAttribute("data-neck")), c.firstChild);
    });
    box.classList.add("ol-neck");
  }
  var neckObserved = false;
  function attachNeck() {
    decorateNeckCards();
    var box = document.getElementById("necklineCards");
    if (box && !neckObserved && typeof MutationObserver === "function") {
      neckObserved = true;
      new MutationObserver(function () { decorateNeckCards(); }).observe(box, { childList: true, subtree: true });
    }
  }

  function syncAll() { Object.keys(pickers).forEach(function (id) { render(pickers[id]); }); }
  function init() {
    Object.keys(KIND_OF).forEach(attachSelect);
    attachNeck();
    if (window.i18n && typeof window.i18n.onChange === "function" && !init.hooked) { init.hooked = true; window.i18n.onChange(syncAll); }
  }

  window.outlinePicker = Object.freeze({ ICONS: ICONS, KIND_OF: KIND_OF, iconKey: iconKey, init: init, syncAll: syncAll, attachSelect: attachSelect, attachNeck: attachNeck });
})();
