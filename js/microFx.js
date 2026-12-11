// ══════════════════════════════════════════════
// microFx.js — 마이크로 인터랙션(L-019) 표시 도우미. **표시 전용**.
//   대상 요소에 class 만 붙였다 뗀다(체크 그림·흔들림은 css/apple.css «마이크로 인터랙션» 블록의 가상 요소·animation).
//   글자·값·속성·자식 요소·저장 상태는 바꾸지 않는다(스테퍼·배지의 childList/characterData 관찰을 건드리지 않음).
//   엔진·저장·완료본 함수를 부르지 않는다. 움직임 자체의 동작 줄이기는 CSS @media 가 처리한다.
//   예외 하나: fail 의 «유지 시간»만 동작 줄이기 여부(matchMedia)를 읽어 정한다(흔들림 400ms / 동작 줄이기 = 색 강조 1.2초).
//
//   check(el, { key, holdMs, match }) — el 에 mi-ok(체크) · holdMs(기본 1600) 뒤 뗌. 같은 key 를 다시 부르면 앞의 것을 지우고 처음부터.
//   carry(key, root)                  — 다시 그려진 화면(root)에서 match 로 새 대상을 찾아 남은 시간 동안 체크를 옮긴다(그리기 애니메이션 없이 · mi-ok-still).
//   clear(key)                        — 그 key 의 체크를 바로 지운다(성공 뒤 실패).
//   shake(el)                         — el 에 mi-shake 를 짧게(SHAKE_MS) 붙였다 뗀다. 연타면 처음부터.
//   fail(el)                          — M1 실패 이유 강조: el 에 mi-fail(흔들림 + --ax-red) 을 FAIL_MS(400) 동안 · 동작 줄이기면 흔들림 없이 FAIL_REDUCED_MS(1200).
//                                       같은 el 을 다시 부르면 타이머를 지우고 처음부터(겹치지 않음).
//   unfail(el)                        — 정상 재시도: 그 el 의 강조를 바로 지운다.
// ══════════════════════════════════════════════
(function (G) {
  "use strict";
  var HOLD_MS = 1600, SHAKE_MS = 360, FAIL_MS = 400, FAIL_REDUCED_MS = 1200;
  var oks = {};          // key → { el, timer, match }
  var shakes = [];       // [{ el, timer }]

  function reflow(el) { void el.offsetWidth; }   // class 를 뗐다 다시 붙일 때 animation 을 처음부터 다시 시작
  function off(e) { if (e && e.el && e.el.classList) e.el.classList.remove("mi-ok", "mi-ok-still"); }

  function clear(key) {
    var e = oks[key]; if (!e) return;
    clearTimeout(e.timer); off(e); delete oks[key];
  }
  function check(el, opts) {
    if (!el || !el.classList) return;
    opts = opts || {};
    var key = opts.key || "", hold = opts.holdMs > 0 ? opts.holdMs : HOLD_MS;
    clear(key);
    el.classList.remove("mi-ok", "mi-ok-still"); reflow(el); el.classList.add("mi-ok");
    var e = { el: el, match: opts.match || null, timer: 0 };
    e.timer = setTimeout(function () { if (oks[key] === e) { off(e); delete oks[key]; } }, hold);
    oks[key] = e;
  }
  function carry(key, root) {
    var e = oks[key]; if (!e || !e.match || !root || !root.querySelector) return false;
    var el = root.querySelector(e.match); if (!el || el === e.el) return !!el;
    off(e); e.el = el; el.classList.add("mi-ok", "mi-ok-still");
    return true;
  }
  function shake(el) {
    if (!el || !el.classList) return;
    for (var i = shakes.length - 1; i >= 0; i--) if (shakes[i].el === el) { clearTimeout(shakes[i].timer); shakes.splice(i, 1); }
    el.classList.remove("mi-shake"); reflow(el); el.classList.add("mi-shake");
    var s = { el: el, timer: 0 };
    s.timer = setTimeout(function () { el.classList.remove("mi-shake"); var k = shakes.indexOf(s); if (k >= 0) shakes.splice(k, 1); }, SHAKE_MS);
    shakes.push(s);
  }
  function active(key) { return !!oks[key]; }

  var fails = [];        // [{ el, timer }] — 요소마다 하나
  function reduced() { try { return !!(G.matchMedia && G.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
  function unfail(el) {
    if (!el || !el.classList) return;
    for (var i = fails.length - 1; i >= 0; i--) if (fails[i].el === el) { clearTimeout(fails[i].timer); fails.splice(i, 1); }
    el.classList.remove("mi-fail");
  }
  function fail(el) {
    if (!el || !el.classList) return;
    unfail(el); reflow(el); el.classList.add("mi-fail");
    var f = { el: el, timer: 0 };
    f.timer = setTimeout(function () { el.classList.remove("mi-fail"); var k = fails.indexOf(f); if (k >= 0) fails.splice(k, 1); }, reduced() ? FAIL_REDUCED_MS : FAIL_MS);
    fails.push(f);
  }

  G.microFx = Object.freeze({ check: check, carry: carry, clear: clear, shake: shake, active: active, fail: fail, unfail: unfail,
    HOLD_MS: HOLD_MS, SHAKE_MS: SHAKE_MS, FAIL_MS: FAIL_MS, FAIL_REDUCED_MS: FAIL_REDUCED_MS });
})(typeof window !== "undefined" ? window : globalThis);
