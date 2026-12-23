// ══════════════════════════════════════════════
// js/i18n.js — 다국어 1단계(2026-11-29): 번역을 넣을 틀만 둔다.
//   t(key, params) · 언어 결정·저장 · [data-i18n]/[data-i18n-attr] 적용 · 새로 고침 없는 언어 전환
//   - 사전: window.DOROBO_LOCALES.{ko,en,ja} (js/locales/*.js). ko.js 는 index.html 이 늘 불러오고,
//     en/ja 는 선택된 언어만 <script> 로 끼워 넣는다(주소에 ?v= 토큰).
//   - 대체 순서: 선택 언어 → ko → 키 이름. 빠진 키는 조용히 한국어로 보인다(missing 목록에만 남긴다).
//   - 저장 키 dorobo.ui.lang = ko|en|ja. 사용자가 메뉴에서 고를 때만 저장한다(화면 모드와 같음).
//     저장값이 없으면 브라우저 언어: ko* → ko · ja* → ja · 그 밖 → en.
//   - 숫자·단위 변환은 t() 밖에서 만든 문자열을 {자리표시자}로 넣는다. 조사 처리는 2단계 범위.
//   - DXF·AAMA·인쇄 도면 글자는 이 사전을 쓰지 않는다(출력 바이트가 언어와 무관해야 한다).
// ══════════════════════════════════════════════
(function () {
  var KEY = "dorobo.ui.lang", LANGS = ["ko", "en", "ja"];
  var LOCALE_VER = "2026122302";   // en/ja 사전을 끼워 넣을 때 붙이는 ?v= 토큰 — locales/*.js 를 고치면 올린다
  var root = document.documentElement;
  var L = window.DOROBO_LOCALES = window.DOROBO_LOCALES || {};
  var missing = {}, loading = {}, cur = null;

  function valid(l) { return LANGS.indexOf(l) >= 0 ? l : null; }
  function saved() { try { return valid(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function fromBrowser() {
    var ls = [];
    try { if (navigator.languages && navigator.languages.length) ls = Array.prototype.slice.call(navigator.languages); else if (navigator.language) ls = [navigator.language]; } catch (e) {}
    var first = String(ls[0] || "").toLowerCase();
    return first.indexOf("ko") === 0 ? "ko" : first.indexOf("ja") === 0 ? "ja" : "en";
  }
  function decide() { return saved() || fromBrowser(); }

  function lookup(lang, key) { var d = L[lang]; return d && Object.prototype.hasOwnProperty.call(d, key) ? d[key] : undefined; }
  function pick(key, count) {
    var lang = cur || decide(), ks = [key];
    if (typeof count === "number" && isFinite(count)) {
      var cat = "other";
      try { cat = new Intl.PluralRules(lang).select(count); } catch (e) { cat = count === 1 ? "one" : "other"; }
      ks = [key + "_" + cat, key + "_other", key];
    }
    for (var i = 0; i < ks.length; i++) { var v = lookup(lang, ks[i]); if (typeof v === "string") return v; }
    for (var j = 0; j < ks.length; j++) { var k = lookup("ko", ks[j]); if (typeof k === "string") { if (lang !== "ko") missing[lang + ":" + key] = 1; return k; } }
    missing["ko:" + key] = 1;
    return key;
  }
  function t(key, params) {
    return fill(pick(String(key), params && typeof params.count === "number" ? params.count : undefined), params);
  }
  // ko(key, params) — 2b 뒷부분 ③(2026-11-30): 지금 언어와 무관하게 늘 ko 값. 저장·지문·완료 hash 에 들어가는 글자(예: working.sleeve?.blocked.text)에만 쓴다.
  function ko(key, params) { var v = lookup("ko", String(key)); return fill(typeof v === "string" ? v : String(key), params); }
  // fromKo(글자) — 저장된 ko 글자(i18n.ko 값 그대로)를 화면에 보일 때만 지금 언어로 바꾼다. ko 이거나 사전 값과 똑같은 글자가 아니면 그대로 · 저장에는 쓰지 않는다.
  var koRev = null;
  function fromKo(text) {
    if ((cur || decide()) === "ko" || typeof text !== "string") return text;
    if (!koRev) { koRev = Object.create(null); var d = L.ko || {}; for (var k in d) if (Object.prototype.hasOwnProperty.call(d, k) && typeof d[k] === "string" && !(d[k] in koRev)) koRev[d[k]] = k; }
    return koRev[text] ? t(koRev[text]) : text;
  }
  function fill(s, params) {
    if (!params) return s;
    return s.replace(/\{([A-Za-z0-9_]+)\}/g, function (m, n) { return Object.prototype.hasOwnProperty.call(params, n) ? String(params[n]) : m; });
  }

  // msg · cat · show — 2b 뒷부분 ②(2026-11-30): 화면 안내가 키를 기억해 언어를 바꾸면 다시 그린다.
  //   msg(key, params) = 얼린 {key, params} · String(msg) = 그때 언어의 t(key, params) · 인자 값이 msg/cat 이면 그릴 때 같이 그린다.
  //   cat(sep, parts) = 문자열·msg 를 sep 로 이은 목록(원문이 « · » 처럼 목록을 이은 곳만).
  //   show(el, m) = m 이 msg/cat 이면 기억하고 String(m) 을 쓴다 · 문자열이면 기억을 지우고 그대로 쓴다(textContent = m 과 같다).
  //   언어 전환 때 기억한 요소만 다시 그린다 — 지금 글자가 마지막으로 쓴 글자와 같을 때만(앱이 바꾼 글자는 덮지 않음) · DOM 에서 빠진 요소는 잊는다.
  //   msg 는 화면 안내에만 쓴다 — 결과 객체·저장·hash·DXF·인쇄에는 문자열(t())만 넣는다.
  function Msg(key, params) {
    this.key = String(key);
    var p = null;
    if (params) { p = {}; for (var n in params) if (Object.prototype.hasOwnProperty.call(params, n)) p[n] = params[n]; Object.freeze(p); }
    this.params = p; Object.freeze(this);
  }
  function Cat(sep, parts) { this.sep = String(sep); this.parts = Object.freeze(Array.prototype.slice.call(parts || [])); Object.freeze(this); }
  function isM(v) { return v instanceof Msg || v instanceof Cat || v instanceof Lazy; }
  // lazy(f) — 2c(2026-12-01): 그릴 때마다 f() 를 불러 글자를 만든다(사유 코드 → 지금 언어 문구). saved(글자) = 저장된 ko 글자를 그릴 때 fromKo 로 바꾼다. 둘 다 화면 전용.
  function Lazy(f) { this.f = f; Object.freeze(this); }
  Lazy.prototype.toString = function () { return String(this.f()); };
  function lazy(f) { return new Lazy(f); }
  function savedMsg(text) { return new Lazy(function () { return fromKo(text); }); }
  // onChange(f) — 언어를 바꾼 뒤(사전이 준비된 뒤) f() 를 부른다. 다시 그리기만 하고 프로젝트·저장을 건드리지 않는 함수만 넣는다.
  var changed = [];
  function onChange(f) { changed.push(f); }
  Msg.prototype.toString = function () {
    var p = this.params; if (!p) return t(this.key);
    var q = {}; for (var n in p) q[n] = isM(p[n]) ? String(p[n]) : p[n];
    return t(this.key, q);
  };
  Cat.prototype.toString = function () { return this.parts.map(function (x) { return String(x); }).join(this.sep); };
  function msg(key, params) { return new Msg(key, params); }
  function cat(sep, parts) { return new Cat(sep, parts); }
  var shown = [];
  function show(el, m) {
    if (!el) return;
    if (isM(m)) {
      el.textContent = String(m);
      el.__i18nMsg = m; el.__i18nMsgText = el.textContent;
      if (shown.indexOf(el) < 0) shown.push(el);
      return;
    }
    if (el.__i18nMsg !== undefined) { el.__i18nMsg = undefined; el.__i18nMsgText = undefined; var i = shown.indexOf(el); if (i >= 0) shown.splice(i, 1); }
    el.textContent = m;
  }
  // brief(el, short, long, tone) — 상태 줄 간소화(DOROBO-OUTLINE-1222 3단계 · 2026-12-22): 요소·id 는 그대로 두고 그 안에
  //   짧은 한 줄(.nb-s) + <details class="nb-more"><summary>자세히</summary><div class="nb-l">긴 문장</div></details> 를 쓴다(화면 전용).
  //   short·long = show 와 같은 값(문자열·msg·cat·lazy — 언어를 바꾸면 각 칸을 다시 그린다) · long 이 비면 «자세히» 를 숨긴다 · 둘 다 비면 요소를 비운다(:empty).
  //   tone = ok·warn·err(글자 색 — 글자와 함께 쓴다) 또는 없음 → data-tone. 펼침 상태는 다시 써도 유지된다.
  //   DOM 을 만들 수 없는 환경(테스트용 가짜 요소)에서는 show(el, long 또는 short) 그대로.
  function brief(el, short, long, tone) {
    if (!el) return;
    var s0 = String(short == null ? "" : short), l0 = String(long == null ? "" : long);
    var doc = el.ownerDocument;
    if (!doc || typeof doc.createElement !== "function" || typeof el.querySelector !== "function" || typeof el.appendChild !== "function") { show(el, l0 ? long : short); return; }
    if (tone) el.setAttribute("data-tone", tone); else if (el.removeAttribute) el.removeAttribute("data-tone");
    if (!s0 && !l0) { show(el, ""); return; }
    var s = el.querySelector(":scope > .nb-s"), d = el.querySelector(":scope > .nb-more"), lb = d && d.querySelector(":scope > .nb-l"), sm = d && d.querySelector(":scope > summary");
    if (!s || !d || !lb || !sm || el.children.length !== 2) {
      show(el, "");
      s = doc.createElement("span"); s.className = "nb-s";
      d = doc.createElement("details"); d.className = "nb-more";
      sm = doc.createElement("summary"); lb = doc.createElement("div"); lb.className = "nb-l";
      d.appendChild(sm); d.appendChild(lb); el.appendChild(s); el.appendChild(d);
      show(sm, msg("note.brief.more"));
    }
    show(s, isM(short) ? short : s0);
    show(lb, isM(long) ? long : l0);
    s.hidden = !s0; d.hidden = !l0;
  }
  // briefText(el) — 요소의 긴 문장(없으면 짧은 줄 · brief 를 쓰지 않은 요소는 글자 그대로). 사유를 글자로 돌려줄 때만 쓴다.
  function briefText(el) {
    if (!el) return "";
    var l = el.querySelector && el.querySelector(":scope > .nb-more > .nb-l"), s = el.querySelector && el.querySelector(":scope > .nb-s");
    if (l && l.textContent) return l.textContent;
    if (s) return s.textContent;
    return el.textContent;
  }
  function redrawShown() {
    shown = shown.filter(function (el) {
      if (el.__i18nMsg === undefined || el.isConnected === false) return false;
      if (el.textContent !== el.__i18nMsgText) { el.__i18nMsg = undefined; el.__i18nMsgText = undefined; return false; }
      var v = String(el.__i18nMsg);
      if (el.textContent !== v) el.textContent = v;
      el.__i18nMsgText = el.textContent;
      return true;
    });
  }

  // [data-i18n]="키" → 글자 · [data-i18n-attr]="속성:키;속성:키" → 속성
  //   앱 JS 가 바꿔 둔 글자·속성(예: 다트 버튼 «취소», 비활성 사유 title)은 덮지 않는다 — 마지막으로 이 파일이 쓴 값
  //   (처음엔 마크업 원문 · 아래 capture)과 지금 값이 같을 때만 쓴다. 공백 차이만 있으면 쓰지 않는다(화면 그대로).
  function sp(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim(); }
  function each(r, sel, f) { if (r && r.querySelectorAll) Array.prototype.forEach.call(r.querySelectorAll(sel), f); }
  function pairs(el) {
    return String(el.getAttribute("data-i18n-attr")).split(";").map(function (p) { var i = p.indexOf(":"); return i < 1 ? null : [p.slice(0, i).trim(), p.slice(i + 1).trim()]; }).filter(Boolean);
  }
  function capture(scope) {
    each(scope || document, "[data-i18n]", function (el) { if (el.__i18nText === undefined) el.__i18nText = el.textContent; });
    each(scope || document, "[data-i18n-attr]", function (el) {
      var m = el.__i18nAttr || (el.__i18nAttr = {});
      pairs(el).forEach(function (p) { if (!(p[0] in m)) m[p[0]] = el.getAttribute(p[0]); });
    });
  }
  function applyDom(scope) {
    var r = scope || document;
    capture(r);
    each(r, "[data-i18n]", function (el) {
      var v = t(el.getAttribute("data-i18n")), cur = el.textContent;
      if (sp(cur) !== sp(el.__i18nText)) return;
      if (sp(cur) !== sp(v)) el.textContent = v;
      el.__i18nText = el.textContent;
    });
    each(r, "[data-i18n-attr]", function (el) {
      var m = el.__i18nAttr;
      pairs(el).forEach(function (p) {
        var v = t(p[1]), cur = el.getAttribute(p[0]);
        if (cur !== m[p[0]]) return;
        if (cur !== v) el.setAttribute(p[0], v);
        m[p[0]] = el.getAttribute(p[0]);
      });
    });
  }
  function syncMenu() {
    Array.prototype.forEach.call(document.querySelectorAll("#axLang [data-lang-pref]"), function (b) {
      var on = b.getAttribute("data-lang-pref") === cur;
      b.setAttribute("aria-checked", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
  }
  function markRoot() { root.setAttribute("lang", cur); root.setAttribute("data-lang", cur); }

  // 실패 진단(2026-12-17): 사전 로딩·언어 전환의 어느 단계가 실패했는지 콘솔과 i18n.failures() 에 남긴다(최근 20개 · 화면 전용).
  //   단계: load(요청 실패) · register(읽혔으나 사전 없음) · apply · redraw · menu · onChange#순번:함수이름 · render
  var failures = [];
  function fail(lang, stage, err, where) {
    var m = err && err.message ? String(err.message) : err && err.type ? String(err.type) : String(err == null ? "" : err);
    failures.push({ lang: lang, stage: stage, message: m });
    if (failures.length > 20) failures.shift();
    try { console.error("[i18n] failed: lang=" + lang + " stage=" + stage + (where ? " src=" + where : ""), err); } catch (e) {}
  }
  function step(lang, stage, f) { try { f(); } catch (e) { fail(lang, stage, e); } }
  function finish(rerender) {
    var l = cur;
    step(l, "apply", function () { applyDom(); });
    step(l, "redraw", redrawShown);
    step(l, "menu", syncMenu);
    root.setAttribute("data-i18n-ready", "");
    // 처음 켤 때도 en/ja 사전이 화면보다 늦게 읽혔으면 이미 그린 글자를 다시 쓴다(ko 는 다시 쓸 것이 없음).
    if (rerender || cur !== "ko") changed.forEach(function (f, i) { step(l, "onChange#" + i + (f.name ? ":" + f.name : ""), f); });
    if (rerender && typeof window.render === "function") step(l, "render", function () { window.render(); });
  }
  // 사전 실패 안내 — 언어 버튼 바로 아래 떠 있는 짧은 한 줄(지금 언어로 · 머리줄 배치를 밀지 않음) · 잠시 뒤 숨김 · 언어를 바꾸면 다시 그린다(show/msg).
  var NAMES = { ko: "한국어", en: "English", ja: "日本語" }, noteLang = null, noteInitial = false, noteTimer = 0;
  //   initial = 첫 화면 실패(화면이 ko 로 바뀜) → 전용 문구 load-failed-initial · 그 밖의 실패(지금 언어 유지) → load-failed
  function notice(l, initial) {
    var grp = document.getElementById("axLang");
    if (!grp || !grp.parentNode) { noteLang = l; noteInitial = !!initial; return; }   // 첫 화면: 머리줄이 생기면(DOMContentLoaded) 띄운다
    noteLang = null;
    var n = document.getElementById("axLangNote");
    if (!n) {
      n = document.createElement("span"); n.id = "axLangNote"; n.className = "ax-lang-note";
      n.setAttribute("role", "status"); n.setAttribute("aria-live", "polite");
      n.style.cssText = "position:fixed;z-index:1000;max-width:360px;padding:6px 10px;border-radius:8px;font-size:12px;line-height:1.4;" +
        "color:var(--ax-text,#1d1d1f);background:var(--ax-inspector,#fff);border:1px solid var(--ax-hair,rgba(0,0,0,.12));box-shadow:var(--ax-shadow-float,0 4px 16px rgba(0,0,0,.15))";
      grp.parentNode.insertBefore(n, grp.nextSibling);
    }
    try { var r = grp.getBoundingClientRect(); n.style.left = Math.round(r.left) + "px"; n.style.top = Math.round(r.bottom + 6) + "px"; } catch (e) {}
    show(n, msg(initial ? "header.ax-lang.load-failed-initial" : "header.ax-lang.load-failed", { lang: NAMES[l] || l }));
    n.hidden = false;
    clearTimeout(noteTimer); noteTimer = setTimeout(function () { n.hidden = true; }, 6000);
  }
  function hideNote() { noteLang = null; var n = document.getElementById("axLangNote"); if (n) { clearTimeout(noteTimer); n.hidden = true; } }
  // en/ja 사전이 아직 없으면 끼워 넣고, 다 읽히면 done(true), 실패하면 done(false, {stage, err, src}) — 실패한 <script> 는 치워 다시 요청할 수 있게 한다.
  //   실패 기록(fail)은 여기서 요청당 한 번 · why 는 합쳐진 콜백이 함께 받는다(why.noticed = 안내를 이미 띄움).
  function ensure(lang, done) {
    if (lang === "ko" || L[lang]) { done(true); return; }
    if (loading[lang]) { loading[lang].push(done); return; }
    loading[lang] = [done];
    var s = document.createElement("script");
    s.src = "js/locales/" + lang + ".js?v=" + LOCALE_VER;
    function end(ok, why) {
      s.onload = s.onerror = null;
      if (!ok && s.parentNode) { try { s.parentNode.removeChild(s); } catch (e) {} }
      if (!ok) fail(lang, why.stage, why.err, why.src);   // 합쳐진 요청이어도 실패 기록·콘솔은 한 번

      var q = loading[lang] || []; delete loading[lang];
      q.forEach(function (f) { f(ok, why); });
    }
    s.onload = function () { if (L[lang]) end(true); else end(false, { stage: "register", err: "locale script loaded without DOROBO_LOCALES." + lang, src: s.src }); };
    s.onerror = function (ev) { end(false, { stage: "load", err: ev || "script error", src: s.src }); };
    (document.head || root).appendChild(s);
  }
  // 언어 전환: 사전이 준비된 뒤에만 지금 언어·html[lang]·버튼·저장값을 바꾼다. 실패하면 마지막으로 적용된 언어를 그대로 두고 알린다.
  var want = null;   // 마지막으로 고른 언어 — 사전을 기다리는 사이 다른 언어를 고르면 늦게 온 사전은 무시한다
  function setLang(lang, persist) {
    var l = valid(lang); if (!l) return false;
    want = l;
    ensure(l, function (ok, why) {
      if (want !== l) return;
      want = null;
      if (!ok) { syncMenu(); if (!why.noticed) { why.noticed = true; notice(l); } return; }
      if (persist) { try { localStorage.setItem(KEY, l); } catch (e) {} }
      cur = l; markRoot(); hideNote();
      finish(true);
    });
    return true;
  }

  cur = decide(); markRoot();
  capture();   // 이 파일은 앱 스크립트보다 먼저 실행된다(index.html: state.js 앞) — 마크업 원문을 앱 JS 가 바꾸기 전에 기억
  var first = cur;
  ensure(cur, function (ok, why) {
    // 첫 화면 사전 실패: ko 로 표시(버튼도 ko) · 저장값은 두어 다음에 다시 시도 · 그 사이 사용자가 고른 언어가 있으면 그쪽이 정한다
    if (!ok && cur === first) { cur = "ko"; markRoot(); why.noticed = true; notice(first, true); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { finish(false); });
    else finish(false);
  });
  document.addEventListener("DOMContentLoaded", function () {
    var grp = document.getElementById("axLang");
    if (!grp) return;
    grp.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-lang-pref]"); if (!b) return;
      setLang(b.getAttribute("data-lang-pref"), true);
    });
    grp.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var bs = Array.prototype.slice.call(grp.querySelectorAll("[data-lang-pref]"));
      var i = bs.findIndex(function (b) { return b.getAttribute("aria-checked") === "true"; });
      var n = bs[(i + (e.key === "ArrowRight" ? 1 : bs.length - 1)) % bs.length];
      e.preventDefault(); n.click(); n.focus();
    });
    syncMenu();
    if (noteLang) notice(noteLang, noteInitial);
  });

  window.t = t;
  window.i18n = {
    t: t, ko: ko, fromKo: fromKo, msg: msg, cat: cat, lazy: lazy, saved: savedMsg, onChange: onChange, show: show, brief: brief, briefText: briefText, isMsg: isM, lang: function () { return cur; }, langs: LANGS.slice(), setLang: setLang, apply: applyDom,
    missing: function () { return Object.keys(missing); }, failures: function () { return failures.map(function (f) { return { lang: f.lang, stage: f.stage, message: f.message }; }); },
    storageKey: KEY, localeVersion: LOCALE_VER
  };
})();
