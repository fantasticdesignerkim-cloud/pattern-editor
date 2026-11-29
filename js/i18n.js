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
  var LOCALE_VER = "2026112901";   // en/ja 사전을 끼워 넣을 때 붙이는 ?v= 토큰 — locales/*.js 를 고치면 올린다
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
    var s = pick(String(key), params && typeof params.count === "number" ? params.count : undefined);
    if (!params) return s;
    return s.replace(/\{([A-Za-z0-9_]+)\}/g, function (m, n) { return Object.prototype.hasOwnProperty.call(params, n) ? String(params[n]) : m; });
  }

  // [data-i18n]="키" → 글자 · [data-i18n-attr]="속성:키;속성:키" → 속성
  function applyDom(scope) {
    var r = scope || document;
    if (!r.querySelectorAll) return;
    Array.prototype.forEach.call(r.querySelectorAll("[data-i18n]"), function (el) { el.textContent = t(el.getAttribute("data-i18n")); });
    Array.prototype.forEach.call(r.querySelectorAll("[data-i18n-attr]"), function (el) {
      String(el.getAttribute("data-i18n-attr")).split(";").forEach(function (pair) {
        var i = pair.indexOf(":"); if (i < 1) return;
        el.setAttribute(pair.slice(0, i).trim(), t(pair.slice(i + 1).trim()));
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
  function finish(rerender) {
    applyDom(); syncMenu(); root.setAttribute("data-i18n-ready", "");
    if (rerender && typeof window.render === "function") { try { window.render(); } catch (e) {} }
  }
  // en/ja 사전이 아직 없으면 끼워 넣고, 다 읽혔거나 실패하면(→ ko 로 대체) done 을 부른다.
  function ensure(lang, done) {
    if (lang === "ko" || L[lang]) { done(); return; }
    if (loading[lang]) { loading[lang].push(done); return; }
    loading[lang] = [done];
    var s = document.createElement("script");
    s.src = "js/locales/" + lang + ".js?v=" + LOCALE_VER;
    s.onload = s.onerror = function () { var q = loading[lang] || []; delete loading[lang]; q.forEach(function (f) { f(); }); };
    (document.head || root).appendChild(s);
  }
  function setLang(lang, persist) {
    var l = valid(lang); if (!l) return false;
    if (persist) { try { localStorage.setItem(KEY, l); } catch (e) {} }
    cur = l; markRoot();
    ensure(l, function () { if (cur === l) finish(true); });
    return true;
  }

  cur = decide(); markRoot();
  ensure(cur, function () {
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
  });

  window.t = t;
  window.i18n = {
    t: t, lang: function () { return cur; }, langs: LANGS.slice(), setLang: setLang, apply: applyDom,
    missing: function () { return Object.keys(missing); }, storageKey: KEY, localeVersion: LOCALE_VER
  };
})();
