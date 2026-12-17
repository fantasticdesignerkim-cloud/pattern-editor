// ═══════════════════════════════════════════════════════════
// designPrincess.js — [패턴학교] 프린세스 라인 Ⓔ(P.18)의 **순수 geometry 연산**.
//
//   교재 문장: «허리 다트 a, e 를 옆쪽으로 이동해 선의 흐름이 아름답다. 옆선도 1cm 줄인다.» + 처리 방법 «닫는다»(P.160, Ⓔ 를 예제로 설명):
//   앞·옆 조각의 AH 다트 아래 부분을 본뜨고, **다트 끝(BP)을 고정**해 종이를 회전시켜 AH 다트 위쪽 선에 겹친다.
//
// 입력  designBodice.computeGeometry 가 만든 front / back piece({outline, construction}) — Ⓒ 몸판(허리 다트 a·e 만, 옆선 −1·밑단 +1).
//       앞은 열린 AH 다트 `front-bust` + 허리 다트 `front-waist-a`, 뒤는 열린 어깨 다트 `back-shoulder` + 허리 다트 `back-waist-e`.
// 출력  frontCenter / frontSide / backCenter / backSide = **별개 폐곡선 조각 네 장** + 검산 메타. front/back(전체 몸판)은 건드리지 않는다.
//
// ★ 잠긴 결정(2026-10-03, 사용자 확정 — 도해 실측 기준, 해석이 아니다) ★
//   1. **앞 어깨 절개 시작점 = 목점(NP)에서 어깨선 호길이 50%.**
//   2. **어깨→BP 이음선 = 기준 직선(어깨 시작점→BP)에서 앞중심 쪽으로 최대 0.5cm 볼록한 완만한 곡선.**
//      (2026-12-16 master: 교재 P.18 도해 재대조로 Ⓔ 방향만 정정 — 이전 «진동 쪽» 판독은 오독. 0.5cm·시작점·BP 불변. 옛 저장본은 체크포인트가 legacy 로 받는다.
//       Ⓕ(P.19)는 이번 범위 밖이라 종전 진동 쪽 그대로 — opts.variant === "F" 일 때만.)
//      (대칭 제어점 3차 베지어, 최대 편차는 정확히 0.5cm 이며 중점에서 난다.)
//   3. **뒤 이음선은 기존 어깨 다트 입구에서 시작한다.** 중심 쪽 조각은 다트의 중심 쪽 다리를, 옆 조각은 진동 쪽 다리를 이음선으로 갖고(다트가
//      이음선에 흡수된다), 다트 끝 아래는 하나의 수직선이다.
//      (2026-12-17 master 시안 B: Ⓔ 만 어깨 다트 끝의 꺾임을 위아래 BACK_TIP_FILLET_CM(2cm) 안에서 접선 연속 3차 곡선으로 정리한다 — 다리 위 2cm 점 →
//       축 위 2cm 점, 핸들 = 2cm×0.55. 두 조각은 다트 끝 아래 2cm 점에서 다시 만나고 그 사이 가는 틈(B83 다트 끝 높이에서 ≈0.12cm)이 다트로 남는다.
//       어깨점·다트 입구 폭·e·허리점·밑단 불변. 옛 저장본(꺾인 다트 끝)은 체크포인트가 legacy-corner 로 받는다. Ⓕ 는 범위 밖이라 종전 꺾임 그대로.)
//   4. **허리 다트의 마름모(a·e)는 이음선 축에 맞춘다.** 축 x = 위쪽 다트의 끝(앞 BP · 뒤 어깨 다트 끝)의 x. a·e 의 중심을 그 축으로 옮기고(앞 a 는
//      이미 BP 와 같은 x — 이동 0, 뒤 e 는 옆쪽으로 이동), 마름모는 다트 끝에서 WL 의 다트 폭까지 벌어졌다 밑단(축 위 한 점)에서 닫힌다.
//   5. **닫는다 = 앞 AH 다트만, BP 고정 기본 다트각(B83 에서 18.25°)으로 닫는다.** 옆 조각의 BP 위쪽(어깨·진동 윗부분·이음선 위쪽)이 회전하고
//      아래쪽은 제자리다(P.160 의 «나머지를 본뜬다»). 닫힌 V 의 두 다리는 어디에도 남기지 않는다(닫힌 다트 = 과거 흔적).
//   6. **어깨 재작도**: 강체 회전은 어깨 길이와 각도를 보존하므로 봉제 정렬 프레임(옆 조각을 BP 축으로 다시 열어 이음선을 맞춘 상태)에서 중심·옆 어깨선은
//      한 직선이고(꺾임 0) 길이의 합은 원래 어깨 길이와 같다 — 끊긴 곳도 겹침도 없다. 닫은 평면 배치에서 옆 조각 어깨 끝이 θ 만큼 벌어져 보이는 것은
//      다트 분량이 이음선으로 옮겨 간 결과다. 이를 meta.front.shoulder 에 수치로 기록하고 체크포인트가 다시 계산해 대조한다.
//   7. 두 조각이 마주 닿는 이음선의 **길이는 앞은 정확히 같고**(강체 회전) 뒤는 어깨 다트 두 다리 길이 차(≈0.10cm, 문서화된 잔여)만큼 다르다.
//      Ⓔ 뒤는 여기에 다트 끝 곡선의 단축 차가 더해진다(B83 0.142cm) — 합이 LEG_TOL(0.2) 안이어야 한다.
//
// 원자성·순수성: 입력 불변(deepClone), 실패는 reason 을 단 Error throw(부분 결과 없음), DOM·storage·render 미접근, 결정론.
//   designLineTool·designJoin 의 순수 헬퍼만 쓴다(그 둘 **다음에** 로드). 어떤 기존 모듈의 계약도 넓히지 않았다.
// ═══════════════════════════════════════════════════════════
(function () {
  "use strict";

  var CLOSE_EPS = 1e-4;       // 폐곡선 연속성 허용오차(designJoin·designLineTool 과 같은 계약)
  var MIN_AREA = 0.01;        // cm²
  var SEAM_TOL = 1e-6;        // 앞 이음 길이 정합 허용(cm) — 강체 회전이라 사실상 0
  var LEG_TOL = 0.2;          // 다트 두 다리 길이 차 허용(cm) — 뒤 어깨 다트의 문서화된 ≈0.10 을 포함
  var AREA_TOL = 0.05;        // 면적 보존 허용(cm²)
  var BACK_TIP_FILLET_CM = 2;  // Ⓔ 뒤 어깨 다트 끝 꺾임 정리 반경(cm) — 2026-12-17 master 시안 B
  var BACK_TIP_HANDLE = 0.55;  // 그 곡선의 핸들 길이 = 반경 × 0.55(접선은 다트 다리 · 수직)
  var OVERLAP_MIN = 1e-6;     // 같은 폐곡선 안 공선 겹침으로 보는 최소 길이(cm) — designLineTool._seamValid 와 같은 값
  var ON_EDGE = 1e-5;         // 점이 변 위에 있다고 보는 허용(cm) — 조각 겹침 판정의 경계 접촉
  var SHOULDER_RATIO = 0.5;   // 잠긴 결정 1
  var BULGE_CM = 0.5;         // 잠긴 결정 2
  var FRONT_AH = "front-bust", BACK_SH = "back-shoulder", FRONT_WAIST = "front-waist-a", BACK_WAIST = "back-waist-e";

  function fail(reason, detail) {
    var e = new Error("designPrincess: " + reason);
    e.reason = reason;
    if (detail !== undefined) e.detail = detail;
    throw e;
  }
  var deepClone = function (v) {
    return (typeof structuredClone === "function") ? structuredClone(v) : JSON.parse(JSON.stringify(v));
  };
  function T() {
    var t = (typeof window !== "undefined") && window.designLineTool;
    if (!t || typeof t.buildPieceRing !== "function") fail("designLineTool-missing");
    return t;
  }
  function J() {
    var j = (typeof window !== "undefined") && window.designJoin;
    if (!j || typeof j.toGeomPrim !== "function") fail("designJoin-missing");
    return j;
  }
  var P = function (p) { return { x: p.x, y: p.y }; };
  var dist = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y); };
  var near = function (a, b, e) { return dist(a, b) <= e; };
  var line = function (a, b, extra) {
    var s = { kind: "line", from: P(a), to: P(b) };
    if (extra) Object.keys(extra).forEach(function (k) { s[k] = extra[k]; });
    return s;
  };
  var clone = function (seg) { return T().subSegment(seg, 0, 1); };
  var rev = function (seg) { return T().reverseSeg(seg); };

  // ── 평탄화·면적·자기교차(designLineTool 의 순수 헬퍼 위에서) ──
  function flatPairs(segs) {
    var t = T(), f = [];
    segs.forEach(function (s) { t.flattenLine([s]).forEach(function (ab) { f.push(ab); }); });
    return f;
  }
  function flatPts(segs) {
    var pts = [];
    flatPairs(segs).forEach(function (ab) { if (!pts.length) pts.push(ab[0]); pts.push(ab[1]); });
    return pts;
  }
  function signedArea(segs) {
    var pts = flatPts(segs), a = 0;
    for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; a += p.x * q.y - q.x * p.y; }
    return a / 2;
  }
  function selfIntersects(segs) {
    var t = T(), f = flatPairs(segs);
    var touch = function (u, v) { return dist(u, v) < 1e-6; };
    for (var i = 0; i < f.length; i++) for (var j = i + 2; j < f.length; j++) {
      if (i === 0 && j === f.length - 1) continue;
      if (!t.segCross(f[i][0], f[i][1], f[j][0], f[j][1])) continue;
      if (touch(f[i][1], f[j][0]) || touch(f[j][1], f[i][0]) || touch(f[i][0], f[j][0]) || touch(f[i][1], f[j][1])) continue;
      return true;
    }
    // 같은 폐곡선 안의 «길이를 갖는» 공선 겹침(되접힘) — segCross 는 평행·공선을 null 로 넘기므로 따로 잰다.
    //   인접 변(A→B→A)·첫·끝 변 포함 모든 쌍. 점 하나만 공유하는 정상 연결은 겹침 길이 0 이라 통과.
    for (var p = 0; p < f.length; p++) for (var q = p + 1; q < f.length; q++) {
      if (t.collinearOverlapLen(f[p][0], f[p][1], f[q][0], f[q][1]) > OVERLAP_MIN) return true;
    }
    return false;
  }
  function segsLen(segs) {
    var L = 0;
    flatPairs(segs).forEach(function (ab) { L += dist(ab[0], ab[1]); });
    return L;
  }
  function checkClosed(segs, what) {
    for (var i = 0; i < segs.length; i++) {
      var g = dist(segs[i].to, segs[(i + 1) % segs.length].from);
      if (g > CLOSE_EPS) fail("discontinuous", { what: what, at: i, gapCm: g });
    }
    if (selfIntersects(segs)) fail("self-intersection", what);
    var a = Math.abs(signedArea(segs));
    if (!(a > MIN_AREA)) fail("zero-area", { what: what, areaCm2: a });
    return a;
  }
  // 점이 평탄화 다각형의 변 위(허용 안)인지 / 엄격히 안쪽인지 — 두 조각의 겹침(경계 접촉은 겹침이 아니다) 판정.
  function onBoundary(p, pts) {
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
      var u = L2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2)) : 0;
      if (Math.hypot(p.x - (a.x + u * dx), p.y - (a.y + u * dy)) <= ON_EDGE) return true;
    }
    return false;
  }
  function pip(p, pts) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var a = pts[i], b = pts[j];
      if (((a.y > p.y) !== (b.y > p.y)) && (p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x)) inside = !inside;
    }
    return inside;
  }
  function strictlyInside(p, pts) { return !onBoundary(p, pts) && pip(p, pts); }
  // 두 폐곡선 조각이 겹치는가(변이 서로 가로지르거나 한쪽 점이 다른 쪽 엄격히 안쪽). 경계가 닿는 것(이음선·점 접촉)은 겹침이 아니다.
  function piecesOverlap(a, b) {
    var t = T(), fa = flatPairs(a), fb = flatPairs(b);
    var touch = function (u, v) { return dist(u, v) < 1e-6; };
    for (var i = 0; i < fa.length; i++) for (var j = 0; j < fb.length; j++) {
      if (!t.segCross(fa[i][0], fa[i][1], fb[j][0], fb[j][1])) continue;
      if (touch(fa[i][0], fb[j][0]) || touch(fa[i][0], fb[j][1]) || touch(fa[i][1], fb[j][0]) || touch(fa[i][1], fb[j][1])) continue;
      return true;
    }
    var pa = flatPts(a), pb = flatPts(b);
    return pa.some(function (p) { return strictlyInside(p, pb); }) || pb.some(function (p) { return strictlyInside(p, pa); });
  }

  // ── 강체 회전 ──
  function rotPt(p, o, th) {
    var c = Math.cos(th), s = Math.sin(th), dx = p.x - o.x, dy = p.y - o.y;
    return { x: o.x + dx * c - dy * s, y: o.y + dx * s + dy * c };
  }
  function rotSeg(seg, o, th) {
    var q = clone(seg);
    ["from", "to", "c1", "c2"].forEach(function (k) { if (q[k]) q[k] = rotPt(q[k], o, th); });
    return q;
  }

  // ── 원래 path 프리미티브 복원(designYokeSeam.toPrims 와 같은 계약 — 그쪽은 export 하지 않으므로 복제) ──
  function sameCubic(a, b) {
    if (a.kind !== "cubic" || b.kind !== "cubic") return false;
    return ["from", "c1", "c2", "to"].every(function (k) { return near(a[k], b[k], 1e-6); });
  }
  function toPrims(segs, originals) {
    var t = T(), Jn = J();
    var multi = originals.filter(function (pr) {
      return pr && pr.kind === "path" && pr.commands.some(function (c) { return c.type === "C"; });
    }).map(function (pr) { return { prim: pr, cubics: t.outlinePrimsToSegs([pr]) }; });
    var out = [];
    for (var i = 0; i < segs.length;) {
      var hit = null;
      for (var m = 0; m < multi.length && !hit; m++) {
        var cs = multi[m].cubics, k = cs.length;
        if (i + k > segs.length) continue;
        var fwd = true, rv = true;
        for (var q = 0; q < k; q++) {
          if (!sameCubic(segs[i + q], cs[q])) fwd = false;
          if (!sameCubic(segs[i + q], t.reverseSeg(cs[k - 1 - q]))) rv = false;
        }
        if (fwd || rv) hit = { prim: multi[m].prim, k: k };
      }
      if (hit) { out.push(deepClone(hit.prim)); i += hit.k; }
      else { out.push(Jn.toGeomPrim(segs[i])); i++; }
    }
    return out;
  }

  // ── 공용 ──
  function legsOf(piece, dartId, side) {
    var legs = (piece.construction || []).filter(function (s) { return s && s.dart && s.dart.id === dartId; });
    if (legs.length !== 2) fail("dart-missing", { side: side, dartId: dartId, found: legs.length });
    return legs;
  }
  var apexOf = function (s) { return s.dart.apexAt === "to" ? s.to : s.from; };
  var footOf = function (s) { return s.dart.apexAt === "to" ? s.from : s.to; };
  function apexOfLegs(legs, id) {
    var a = P(apexOf(legs[0]));
    if (!near(a, apexOf(legs[1]), 1e-6)) fail("dart-apex-mismatch", id);
    return a;
  }
  // 외곽 → 폐곡선 링(열린 다트 다리 포함), **방향 정규화**: 원형 geometry 링은 늘 «중심선 → 밑단» 방향이다. 반영된 외곽(designOutline 합성)은
  //   반대 방향으로 나올 수 있어(2026-12-08 실측: 앞판 합성 링 = 밑단 → 중심선) 그때는 외곽을 뒤집어 다시 만든다. 형상 불변, 순서만.
  function orientedRing(outline, legs, side) {
    var t = T(), segs = t.outlinePrimsToSegs(outline);
    var rb = t.buildPieceRing(segs, legs);
    if (!rb.ok) fail("ring-failed", rb.reason);
    var r = rb.ring, n = r.length, edgeAt = function (i) { var q = r[(i + n) % n]; return q.source === "outline" ? q.seg.edge : null; };
    var centerThenHem = false, hemThenCenter = false;
    for (var i = 0; i < n; i++) {
      if (edgeAt(i) === "center" && edgeAt(i + 1) === "hem") centerThenHem = true;
      if (edgeAt(i) === "hem" && edgeAt(i + 1) === "center") hemThenCenter = true;
    }
    if (centerThenHem === hemThenCenter) fail("ring-layout", side + ":center-hem");
    if (centerThenHem) return rb;
    var rev = segs.slice().reverse().map(function (sg) { return t.reverseSeg(sg); });
    var rb2 = t.buildPieceRing(rev, legs);
    if (!rb2.ok) fail("ring-failed", rb2.reason);
    return rb2;
  }
  // 링의 열린 다트 다리 두 개를 맨 뒤로 보낸다(다리 다음 요소부터 시작). 반환: 복제된 {seg, source} 배열.
  function ringLegsLast(ring, side) {
    var n = ring.length, at = -1;
    for (var i = 0; i < n; i++) {
      if (ring[i].source === "dartleg" && ring[(i + 1) % n].source === "dartleg" && ring[(i + 2) % n].source !== "dartleg" && ring[(i + n - 1) % n].source !== "dartleg") at = i;
    }
    if (at < 0) fail("dart-legs-layout", { side: side });
    var order = ring.slice(at + 2).concat(ring.slice(0, at + 2));
    return order.map(function (r) { return { seg: clone(r.seg), source: r.source }; });
  }
  function indexOfEdge(ring, edge, side) {
    var hits = [];
    ring.forEach(function (r, i) { if (r.source === "outline" && r.seg.edge === edge) hits.push(i); });
    if (hits.length !== 1) fail("edge-count", { side: side, edge: edge, count: hits.length });
    return hits[0];
  }
  // ── 밑단 절개점(2026-12-08 곡선 밑단) ──
  //   밑단 = 링에서 edge "hem" 인 외곽 요소들의 **연속 구간**(직선 1개 = 종전 · 셔츠형 곡선 = cubic 여러 개).
  //   절개 기준축 x = axisX 가 그 구간과 **실제로 만나는 점**을 찾는다. 정확히 한 점이어야 한다 — 0 = axis-outside-hem,
  //   2 이상(물결·되감는 밑단) 또는 축에 접하기만 = hem-axis-multiple(추측해 하나를 고르지 않는다). 구간 양 끝(모서리)에 닿아도 바깥으로 본다.
  //   반환 { k: 링 인덱스, t, seg, H, isLine }. 직선 밑단은 종전 식 그대로(t = (axisX−from.x)/(to.x−from.x), H.y = 선형 보간 — 수평이면 from.y 그대로).
  function cubicAt(c, t) {
    var u = 1 - t;
    return { x: u * u * u * c.from.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * c.to.x,
             y: u * u * u * c.from.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * c.to.y };
  }
  function cubicD(c, t) {
    var u = 1 - t;
    return { x: 3 * u * u * (c.c1.x - c.from.x) + 6 * u * t * (c.c2.x - c.c1.x) + 3 * t * t * (c.to.x - c.c2.x),
             y: 3 * u * u * (c.c1.y - c.from.y) + 6 * u * t * (c.c2.y - c.c1.y) + 3 * t * t * (c.to.y - c.c2.y) };
  }
  // 호 길이(직선 = 정확 · cubic = 64 구간 × 5점 가우스-르장드르, ≈1e-12)
  var GL_X = [0, -0.5384693101056831, 0.5384693101056831, -0.906179845938664, 0.906179845938664];
  var GL_W = [0.5688888888888889, 0.47862867049936647, 0.47862867049936647, 0.23692688505618908, 0.23692688505618908];
  function arcLen(s) {
    if (s.kind !== "cubic") return dist(s.from, s.to);
    var L = 0, N = 64;
    for (var i = 0; i < N; i++) {
      var a = i / N, b = (i + 1) / N, m = (a + b) / 2, h = (b - a) / 2;
      for (var g = 0; g < 5; g++) { var d = cubicD(s, m + h * GL_X[g]); L += h * GL_W[g] * Math.hypot(d.x, d.y); }
    }
    return L;
  }
  function hemRun(ring, side) {
    var n = ring.length, isHem = function (i) { var r = ring[(i + n) % n]; return r.source === "outline" && r.seg.edge === "hem"; };
    var hits = [];
    for (var i = 0; i < n; i++) if (isHem(i)) hits.push(i);
    if (!hits.length) fail("edge-count", { side: side, edge: "hem", count: 0 });
    var starts = hits.filter(function (i) { return !isHem(i - 1); });
    if (starts.length !== 1) fail("hem-not-contiguous", { side: side, runs: starts.length });
    for (var q = 1; q < hits.length; q++) if (hits[q] !== hits[q - 1] + 1) fail("ring-layout", side + ":hem-wrap");   // 링 시작 경계를 넘는 밑단은 종전에도 없었다
    return hits;
  }
  // 축 함수 f = x(t) − axisX 를 밑단 구간 전체의 "단조 조각"으로 나눈다: 각 cubic 은 x′(t)=0 의 실근(0<t<1)에서 끊고,
  // 직선은 그 자체가 단조. 단조 조각 안에는 근이 많아야 하나이므로, 샘플 간격에 숨는 접점·가까운 복수 교점도 빠지지 않는다.
  var AX_EPS = 1e-9;   // |f| ≤ AX_EPS = 축 위(cm)
  function segPointAt(s, t) { return s.kind === "cubic" ? cubicAt(s, t) : { x: s.from.x + (s.to.x - s.from.x) * t, y: s.from.y + (s.to.y - s.from.y) * t }; }
  function xCritical(s) {   // cubic x′(t) = 3[(1−t)²A + 2(1−t)tB + t²C] 의 (0,1) 실근
    var A = s.c1.x - s.from.x, B = s.c2.x - s.c1.x, C = s.to.x - s.c2.x;
    var a = A - 2 * B + C, b = 2 * (B - A), c = A, out = [];
    var sc = Math.max(Math.abs(A), Math.abs(B), Math.abs(C), 1e-300);
    if (Math.abs(a) <= 1e-14 * sc) { if (Math.abs(b) > 1e-14 * sc) out.push(-c / b); }
    else {
      var D = b * b - 4 * a * c;
      if (D >= 0) { var q = -0.5 * (b + (b >= 0 ? 1 : -1) * Math.sqrt(D)); out.push(q / a); if (q !== 0) out.push(c / q); }
    }
    return out.filter(function (t) { return t > 0 && t < 1; }).sort(function (p, q) { return p - q; })
      .filter(function (t, i, arr) { return i === 0 || t - arr[i - 1] > 1e-15; });
  }
  function hemCut(ring, idxs, axisX, side) {
    // 1) 단조 조각 경계점 목록(이웃 요소의 공유 끝점은 한 점 — 앞 요소 t=1 항목에 next 로 다음 요소 t=0 을 단다)
    var bp = [];
    idxs.forEach(function (k, n) {
      var s = ring[k].seg, ts = [0].concat(s.kind === "cubic" ? xCritical(s) : [], [1]);
      ts.forEach(function (t, i) {
        if (n > 0 && i === 0) { bp[bp.length - 1].next = { k: k, t: 0 }; return; }
        var p = segPointAt(s, t);
        bp.push({ k: k, t: t, p: p, f: p.x - axisX });
      });
    });
    var sgn = function (v) { return Math.abs(v) <= AX_EPS ? 0 : (v > 0 ? 1 : -1); };
    var hits = [], last = bp.length - 1;
    // 2) 경계점 위의 근: 양옆의 가장 가까운 0 아닌 경계점 부호로 교차/접촉 판정
    for (var i = 0; i <= last; i++) {
      if (sgn(bp[i].f) !== 0) continue;
      if (i === 0 || i === last) continue;   // 밑단 양 끝(모서리)에 닿음 = 바깥(종전과 같다)
      var L = i - 1; while (L >= 0 && sgn(bp[L].f) === 0) L--;
      var R = i + 1; while (R <= last && sgn(bp[R].f) === 0) R++;
      if (L !== i - 1 || R !== i + 1) { hits.push({ bp: bp[i], along: true }); continue; }   // 축을 따라 겹침
      var sl = sgn(bp[L].f), sr = sgn(bp[R].f);
      hits.push({ bp: bp[i], tangent: sl === sr });   // 같은 편으로 돌아감 = 접점(공유 끝점 포함)
    }
    // 3) 단조 조각 내부의 근: 양 끝 부호가 반대일 때만 정확히 하나
    for (var j = 0; j < last; j++) {
      var a = bp[j], b = bp[j + 1], sa = sgn(a.f), sb = sgn(b.f);
      if (sa === 0 || sb === 0 || sa === sb) continue;
      var k = a.next ? a.next.k : a.k;   // a 가 공유 끝점이면 조각은 다음 요소의 t=0 에서 시작
      var s = ring[k].seg, t0 = a.next ? 0 : a.t, t1 = b.t;
      if (s.kind !== "cubic") {
        var tl = (axisX - s.from.x) / (s.to.x - s.from.x);   // 종전 식(직선 결과 불변)
        hits.push({ k: k, t: tl, isLine: true, p: { x: axisX, y: s.from.y + (s.to.y - s.from.y) * tl } });
        continue;
      }
      var f = function (t) { return cubicAt(s, t).x - axisX; }, lo = t0, hi = t1, flo = f(lo);
      for (var it = 0; it < 200 && hi - lo > 1e-16; it++) { var mid = (lo + hi) / 2, fm = f(mid); if (fm === 0) { lo = hi = mid; break; } if (flo * fm < 0) hi = mid; else { lo = mid; flo = fm; } }
      var tr = (lo + hi) / 2;
      hits.push({ k: k, t: tr, isLine: false, p: cubicAt(s, tr) });
    }
    var first = ring[idxs[0]].seg.from, lastP = ring[idxs[idxs.length - 1]].seg.to;
    var inner = hits.filter(function (h) { var p = h.p || h.bp.p; return h.along || h.tangent || (dist(p, first) > 1e-6 && dist(p, lastP) > 1e-6); });
    if (!inner.length) fail("axis-outside-hem", { axisX: axisX });
    if (inner.length > 1 || inner[0].along || inner[0].tangent) {
      fail("hem-axis-multiple", { side: side, axisX: axisX, points: inner.map(function (h) { var p = h.p || h.bp.p;
        return { x: +p.x.toFixed(4), y: +p.y.toFixed(4), kind: h.along ? "along" : h.tangent ? "tangent" : "cross" }; }) });
    }
    var hit = inner[0];
    if (hit.bp) {   // 경계점에서 교차: 요소 내부 극점(굴곡 교차) 또는 공유 끝점(직선↔곡선 포함)
      var e = hit.bp, sE = ring[e.k].seg, nx = e.next ? ring[e.next.k].seg : null;
      if (e.next && sE.kind !== "cubic" && nx.kind === "cubic") return { k: e.next.k, t: 0, seg: nx, H: P(e.p), isLine: false, joint: true };
      return { k: e.k, t: e.t, seg: sE, H: e.next ? P(e.p) : { x: axisX, y: e.p.y }, isLine: sE.kind !== "cubic", joint: !!e.next };
    }
    var seg = ring[hit.k].seg;
    if (hit.isLine) return { k: hit.k, t: hit.t, seg: seg, H: { x: axisX, y: seg.from.y + (seg.to.y - seg.from.y) * hit.t }, isLine: true };
    return { k: hit.k, t: hit.t, seg: seg, H: { x: axisX, y: hit.p.y }, isLine: false };
  }
  // 밑단 요소 하나를 절개점에서 둘로(끝에 닿으면 한쪽은 없음). cubic 은 subSegment 로 정확히 나누고 맞닿는 끝을 H 로 맞춘다.
  function splitHemSeg(cut) {
    var t = T(), s = cut.seg;
    if (cut.isLine && cut.joint) { var aL = clone(s); aL.to = P(cut.H); return [aL, null]; }   // 직선↔직선 공유 끝점(t=1)
    if (cut.isLine) return [t.subSegment(s, 0, cut.t), t.subSegment(s, cut.t, 1)];   // 종전과 같은 식(직선 결과 불변)
    if (cut.t <= 1e-9) { var b0 = clone(s); b0.from = P(cut.H); return [null, b0]; }
    if (cut.t >= 1 - 1e-9) { var a0 = clone(s); a0.to = P(cut.H); return [a0, null]; }
    var A = t.subSegment(s, 0, cut.t), B = t.subSegment(s, cut.t, 1);
    A.to = P(cut.H); B.from = P(cut.H);
    return [A, B];
  }
  // 곡선 밑단 검산 메타: 절개점이 원곡선 위인지 · 평면에서 두 조각 밑단 접선이 한 방향(원곡선 그대로)인지 · 맞댈 때 이음선 끝 사잇각
  function hemCurveMeta(cut, A, B, footC, footS, runLenCm, centerHem, sideHem, centerSegs, sideSegs) {
    var onCurve = dist(segPointAt(cut.seg, cut.t), cut.H);
    // 평면 접선: H 에서 끝나는 중심판 밑단 요소 · H 에서 시작하는 옆판 밑단 요소(공유 끝점 분할이면 이웃 요소)
    var tanOf = function (s, atEnd) { return s.kind === "cubic" ? cubicD(s, atEnd ? 1 : 0) : { x: s.to.x - s.from.x, y: s.to.y - s.from.y }; };
    var near = function (q) { return dist(q, cut.H) < 1e-6; };
    var sa = A || (centerSegs || []).filter(function (s) { return s.edge === "hem" && near(s.to); })[0];
    var sb = B || (sideSegs || []).filter(function (s) { return s.edge === "hem" && near(s.from); })[0];
    var dA = sa ? tanOf(sa, true) : null, dB = sb ? tanOf(sb, false) : null;
    var flat = (dA && dB) ? Math.abs(Math.atan2(dA.x * dB.y - dA.y * dB.x, dA.x * dB.x + dA.y * dB.y)) * 180 / Math.PI : 0;
    var ang = function (p) { return Math.atan2(p.y - cut.H.y, p.x - cut.H.x); };
    var sewn = Math.abs(ang(footC) - ang(footS)) * 180 / Math.PI; if (sewn > 180) sewn = 360 - sewn;
    return { kind: "curve", t: cut.t, at: P(cut.H), onCurveGapCm: onCurve, flatTangentDeg: flat, seamEndAngleDeg: sewn,
      runLenCm: runLenCm, centerHemCm: centerHem, sideHemCm: sideHem };
  }
  // ── Ⓔ 앞판 곡선 밑단 봉제 정리(2026-12-08, master 승인) ──
  //   두 이음선을 H 에서 봉제 방향으로 맞대면(옆판을 H 축으로 φ 회전) 평면에선 한 곡선이던 밑단이 H 에서 φ 만큼 꺾인다.
  //   H 위치·이음선 형상·길이는 그대로 두고, 각 조각 밑단의 **H 에서 가로 HEM_TRUE_CM 구간만** 하나의 cubic 으로 다시 그린다:
  //   구간 끝 Q = 원곡선 위 점 · Q 접선 = 원곡선 접선(경계 접선 보존) · H 접선 = 맞댄 두 밑단 접선의 이등분(공통 접선) 방향.
  //   단일 원요소 구간이면 원래 subSegment 의 핸들 길이를 그대로 쓰고 H 쪽 핸들만 돌린다(φ=0 이면 원곡선과 같다).
  //   구간 바깥 요소는 바이트 그대로. 짧거나(가로 2cm 못 감) 되감기거나 정리 결과가 닫힘·교차·겹침을 깨면 **원형 보존** + 사유를 meta 에 남긴다.
  var HEM_TRUE_CM = 2;
  // 정리 후 결과가 몸판 완료 체크포인트(bodiceCheckpoint princessHemTrue)의 인정 조건을 넘으면 정리하지 않고 원형 보존 + 사유.
  //   체크포인트 한계(최대 이탈 0.05 · 밑단 길이 0.01 · 맞댐 꺾임/경계 접선 1e-3°)보다 안쪽 여유를 둔다(측정 방식 차이 흡수).
  //   너무 작은 정리(한쪽 이탈 ≤ 1e-3cm)는 체크포인트가 «정리 없음»과 «정리»를 조각마다 다르게 볼 수 있어 하지 않는다.
  var HEM_TRUE_GATE = { maxShiftCm: 0.045, hemLenCm: 0.005, kinkDeg: 1e-4, g1Deg: 1e-4, minShiftCm: 1e-3 };
  // Ⓕ 뒤판 전용 밑단 길이 변화 한도(2026-12-09 master 승인): 기본 셔츠형 Ⓕ 뒤 밑단(이음선 끝 사잇각 10.49°)은 정리 길이 변화가 0.052mm 라
  //   공통 한도 0.05mm 를 넘는다. Ⓕ 뒤판만 0.099mm(체크포인트 한도 0.1mm 안쪽)를 쓰고, Ⓔ 앞·뒤·Ⓕ 앞은 공통 한도 그대로.
  var HEM_TRUE_GATE_F_BACK = { hemLenCm: 0.0099 };
  var unit = function (v) { var L = Math.hypot(v.x, v.y); return L > 1e-12 ? { x: v.x / L, y: v.y / L } : null; };
  var rotV = function (v, th) { var c = Math.cos(th), s = Math.sin(th); return { x: v.x * c - v.y * s, y: v.x * s + v.y * c }; };
  var angOf = function (v) { return Math.atan2(v.y, v.x); };
  var angleBetween = function (a, b) { return Math.abs(Math.atan2(a.x * b.y - a.y * b.x, a.x * b.x + a.y * b.y)) * 180 / Math.PI; };
  // 요소의 from 쪽 진행 방향(cubic 핸들이 퇴화하면 다음 제어점)
  function startDir(s) {
    if (s.kind !== "cubic") return unit({ x: s.to.x - s.from.x, y: s.to.y - s.from.y });
    return unit({ x: s.c1.x - s.from.x, y: s.c1.y - s.from.y }) || unit({ x: s.c2.x - s.from.x, y: s.c2.y - s.from.y }) || unit({ x: s.to.x - s.from.x, y: s.to.y - s.from.y });
  }
  function endDir(s) {   // to 에서 «되돌아가는» 방향(to → 안쪽)
    if (s.kind !== "cubic") return unit({ x: s.from.x - s.to.x, y: s.from.y - s.to.y });
    return unit({ x: s.c2.x - s.to.x, y: s.c2.y - s.to.y }) || unit({ x: s.c1.x - s.to.x, y: s.c1.y - s.to.y }) || unit({ x: s.from.x - s.to.x, y: s.from.y - s.to.y });
  }
  // 조각의 밑단을 H 에서 멀어지는 방향으로 읽는다. 반환 { idx: segs 인덱스(H 쪽부터), away: H→바깥 방향으로 뒤집은 요소들 }
  function hemFromH(segs, H, atStart) {
    var n = segs.length, isHem = function (i) { return segs[(i + n) % n].edge === "hem"; };
    var i0 = segs.findIndex(function (s) { return s.edge === "hem" && near(atStart ? s.from : s.to, H, 1e-9); });
    if (i0 < 0) return null;
    var idx = [], away = [];
    for (var k = 0, i = i0; k < n && isHem(i); k++, i += atStart ? 1 : -1) { var j = (i + n) % n; idx.push(j); away.push(atStart ? segs[j] : rev(segs[j])); }
    return { idx: idx, away: away };
  }
  // away 요소들(H 에서 출발)을 따라 |x−H.x| 가 처음 HEM_TRUE_CM 이 되는 점. 그 전까지 x 는 엄격히 단조(되감기 없음)여야 한다.
  function truingZone(away, H) {
    var sgnDir = 0;
    for (var q = 0; q < away.length; q++) {
      var s = away[q], tsCrit = s.kind === "cubic" ? xCritical(s) : [];
      var ends = [0].concat(tsCrit, [1]);
      for (var e = 0; e + 1 < ends.length; e++) {
        var a = segPointAt(s, ends[e]), b = segPointAt(s, ends[e + 1]), dx = b.x - a.x;
        if (Math.abs(dx) <= 1e-12) continue;
        var sd = dx > 0 ? 1 : -1;
        if (!sgnDir) sgnDir = sd;
        var fa = (a.x - H.x) * sgnDir, fb = (b.x - H.x) * sgnDir;
        if (sd !== sgnDir) return { ok: false, reason: "hem-turns-back" };
        if (fb >= HEM_TRUE_CM - 1e-12) {   // 이 단조 조각 안에서 목표 x 를 지난다 → 이분법
          var X = H.x + sgnDir * HEM_TRUE_CM, lo = ends[e], hi = ends[e + 1], flo = segPointAt(s, lo).x - X;
          for (var it = 0; it < 200 && hi - lo > 1e-16; it++) { var m = (lo + hi) / 2, fm = segPointAt(s, m).x - X; if (fm === 0) { lo = hi = m; break; } if (flo * fm < 0) hi = m; else { lo = m; flo = fm; } }
          var tq = (lo + hi) / 2;
          if (!(fa < HEM_TRUE_CM)) tq = ends[e];
          return { ok: true, q: q, t: tq, dirSign: sgnDir };
        }
      }
    }
    return { ok: false, reason: "hem-too-short" };
  }
  // 구간 요소(away 방향 H→Q) → 새 cubic(H→Q). wantH = H 에서의 새 진행 방향(단위).
  function trueCubic(zoneSegs, H, Q, wantH) {
    var chord = dist(H, Q), dQ;
    if (zoneSegs.length === 1) {
      var z = zoneSegs[0];
      var c1 = z.kind === "cubic" ? z.c1 : { x: H.x + (Q.x - H.x) / 3, y: H.y + (Q.y - H.y) / 3 };
      var c2 = z.kind === "cubic" ? z.c2 : { x: H.x + 2 * (Q.x - H.x) / 3, y: H.y + 2 * (Q.y - H.y) / 3 };
      var hl = dist(c1, H); if (!(hl > 1e-9)) hl = chord / 3;
      return { kind: "cubic", from: P(H), c1: { x: H.x + wantH.x * hl, y: H.y + wantH.y * hl }, c2: P(c2), to: P(Q) };
    }
    dQ = endDir(zoneSegs[zoneSegs.length - 1]);   // Q → 안쪽(H 쪽)
    return { kind: "cubic", from: P(H), c1: { x: H.x + wantH.x * chord / 3, y: H.y + wantH.y * chord / 3 }, c2: { x: Q.x + dQ.x * chord / 3, y: Q.y + dQ.y * chord / 3 }, to: P(Q) };
  }
  function maxGapToSegs(cub, segs) {   // 새 곡선 위 점 → 원 구간 최소 거리의 최댓값(cm)
    var pts = flatPts(segs), worst = 0;
    for (var i = 0; i <= 200; i++) {
      var p = cubicAt(cub, i / 200), best = Infinity;
      for (var k = 1; k < pts.length; k++) {
        var a = pts[k - 1], b = pts[k], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy;
        var u = L2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L2)) : 0;
        best = Math.min(best, Math.hypot(p.x - a.x - u * dx, p.y - a.y - u * dy));
      }
      worst = Math.max(worst, best);
    }
    return worst;
  }
  // 맞댐 꺾임(도): 옆판을 H 축으로 돌려 이음선 끝 방향을 겹친 뒤 두 밑단 진행 방향이 정반대에서 벗어난 각.
  function sewnKinkDeg(uC, uS, vC, vS) {
    var phi = angOf(vC) - angOf(vS), uSr = rotV(uS, phi);
    return Math.acos(Math.max(-1, Math.min(1, -(uC.x * uSr.x + uC.y * uSr.y)))) * 180 / Math.PI;
  }
  function trueFrontHem(centerSegs, sideSegs, H, hemLenCm) {
    var res = { applied: false, zoneCm: HEM_TRUE_CM };
    var hc = hemFromH(centerSegs, H, false), hs = hemFromH(sideSegs, H, true);
    if (!hc || !hs) { res.reason = "hem-end-missing"; return { meta: res }; }
    var seamC = centerSegs.find(function (s) { return s.edge === "princess-seam" && near(s.from, H, 1e-9); });
    var seamS = sideSegs.find(function (s) { return s.edge === "princess-seam" && near(s.to, H, 1e-9); });
    if (!seamC || !seamS) { res.reason = "seam-end-missing"; return { meta: res }; }
    var vC = startDir(seamC), vS = endDir(seamS), uC = startDir(hc.away[0]), uS = startDir(hs.away[0]);
    if (!vC || !vS || !uC || !uS) { res.reason = "degenerate-direction"; return { meta: res }; }
    var phi = angOf(vC) - angOf(vS), uSr = rotV(uS, phi);
    res.kinkBeforeDeg = sewnKinkDeg(uC, uS, vC, vS);
    var wC = unit({ x: uC.x - uSr.x, y: uC.y - uSr.y });                        // 맞댄 두 밑단 방향의 공통 접선(이등분)
    if (!wC) { res.reason = "degenerate-direction"; return { meta: res }; }
    var wS = rotV({ x: -wC.x, y: -wC.y }, -phi);                                  // 옆판 자기 좌표로 복원
    var build = function (segs, h, want, atStart, which) {
      var z = truingZone(h.away, H);
      if (!z.ok) return { ok: false, reason: which + ":" + z.reason };
      var zoneSegs = h.away.slice(0, z.q), last = h.away[z.q];
      var head = z.t > 1e-12 ? T().subSegment(last, 0, z.t) : null, tail = z.t < 1 - 1e-12 ? T().subSegment(last, z.t, 1) : null;
      if (head) zoneSegs.push(head);
      if (!zoneSegs.length) return { ok: false, reason: which + ":hem-too-short" };
      var Q = P(segPointAt(last, z.t));
      if (tail) tail.from = P(Q);
      var cub = trueCubic(zoneSegs, H, Q, want);
      cub.edge = "hem";
      if (xCritical(cub).length) return { ok: false, reason: which + ":trued-turns-back" };
      // 새 조각: 구간 요소(h.idx[0..z.q]) 를 [새 곡선(+남은 꼬리)] 로 교체. 조각 원래 진행 방향으로 되돌린다.
      var repl = [cub].concat(tail ? [tail] : []);
      if (!atStart) repl = repl.map(rev).reverse();
      repl.forEach(function (sg) { var o = segs[h.idx[z.q]]; Object.keys(o).forEach(function (k) { if (["kind", "from", "to", "c1", "c2"].indexOf(k) < 0) sg[k] = o[k]; }); });
      var out = [], drop = h.idx.slice(0, z.q + 1), first = atStart ? h.idx[0] : h.idx[z.q];
      for (var i = 0; i < segs.length; i++) {
        if (i === first) repl.forEach(function (sg) { out.push(sg); });
        if (drop.indexOf(i) < 0) out.push(segs[i]);
      }
      return { ok: true, segs: out, Q: Q, dQ: endDir(zoneSegs[zoneSegs.length - 1]), cub: cub, zone: zoneSegs,
        dev: maxGapToSegs(cub, zoneSegs), zoneLen: zoneSegs.reduce(function (a, s) { return a + arcLen(s); }, 0), newLen: arcLen(cub) };
    };
    var bc = build(centerSegs, hc, wC, false, "center"), bs = build(sideSegs, hs, wS, true, "side");
    if (!bc.ok || !bs.ok) { res.reason = (!bc.ok ? bc.reason : bs.reason); return { meta: res }; }
    try {
      var aC0 = Math.abs(signedArea(centerSegs)), aS0 = Math.abs(signedArea(sideSegs));
      var aC = checkClosed(bc.segs, "front:center:hem-true"), aS = checkClosed(bs.segs, "front:side:hem-true");
      if (piecesOverlap(bc.segs, bs.segs)) fail("pieces-overlap", "front:hem-true");
    } catch (e) { res.reason = "unsafe:" + (e.reason || e.message); return { meta: res }; }
    var kAfter = sewnKinkDeg(startDir(bc.cub), startDir(bs.cub), vC, vS);
    var g1 = function (b) { var d = endDir(b.cub), o = b.dQ; return Math.abs(Math.atan2(d.x * o.y - d.y * o.x, d.x * o.x + d.y * o.y)) * 180 / Math.PI; };
    var gate = (function () {
      var G = HEM_TRUE_GATE;
      if (Math.min(bc.dev, bs.dev) <= G.minShiftCm) return "kink-negligible";
      if (Math.max(bc.dev, bs.dev) > G.maxShiftCm) return "gate:shift-too-large";
      if (Math.abs(bc.newLen - bc.zoneLen + bs.newLen - bs.zoneLen) > (hemLenCm != null ? hemLenCm : G.hemLenCm)) return "gate:hem-length";
      if (!(kAfter <= G.kinkDeg)) return "gate:sewn-kink";
      if (!(Math.max(g1(bc), g1(bs)) <= G.g1Deg)) return "gate:boundary-tangent";
      return null;
    })();
    if (gate) { res.reason = gate; res.kinkAfterDeg = kAfter; res.center = { maxShiftCm: bc.dev }; res.side = { maxShiftCm: bs.dev }; return { meta: res }; }
    res.applied = true;
    res.kinkAfterDeg = kAfter;
    res.at = P(H);
    res.center = { q: bc.Q, maxShiftCm: bc.dev, hemDeltaCm: bc.newLen - bc.zoneLen, areaDeltaCm2: aC - aC0, boundaryTangentDeg: g1(bc), turnDeg: angleBetween(wC, uC) };
    res.side = { q: bs.Q, maxShiftCm: bs.dev, hemDeltaCm: bs.newLen - bs.zoneLen, areaDeltaCm2: aS - aS0, boundaryTangentDeg: g1(bs), turnDeg: angleBetween(wS, uS) };
    return { center: bc.segs, side: bs.segs, meta: res };
  }

  // 이음선 가장자리 한 줄: princess-seam 태그(조각 구분은 seam: center|side)
  var seamLine = function (a, b, which) { return line(a, b, { edge: "princess-seam", seam: which }); };
  function seamCubic(c, which) { var s = clone(c); s.edge = "princess-seam"; s.seam = which; return s; }

  // 어깨→BP 곡선: p0→p3 기준 직선에서 nHat 쪽으로 최대 BULGE_CM(중점) 볼록한 대칭 제어점 3차 베지어.
  function bulgeCurve(p0, p3, nHat, maxCm) {
    var h = maxCm / 0.75;   // 대칭 제어점 → 편차 3t(1−t)·h, 최대(t=½) 0.75h
    var k = function (f) { return { x: p0.x + (p3.x - p0.x) * f + nHat.x * h, y: p0.y + (p3.y - p0.y) * f + nHat.y * h }; };
    return { kind: "cubic", from: P(p0), c1: k(1 / 3), c2: k(2 / 3), to: P(p3) };
  }
  function maxDeviation(c, nHat, p0) {   // 곡선의 p0→p3 직선에 대한 nHat 방향 최대 편차(검산)
    var best = -Infinity;
    for (var i = 0; i <= 200; i++) {
      var t = i / 200, u = 1 - t;
      var x = u * u * u * c.from.x + 3 * u * u * t * c.c1.x + 3 * u * t * t * c.c2.x + t * t * t * c.to.x;
      var y = u * u * u * c.from.y + 3 * u * u * t * c.c1.y + 3 * u * t * t * c.c2.y + t * t * t * c.to.y;
      var d = (x - p0.x) * nHat.x + (y - p0.y) * nHat.y;
      if (d > best) best = d;
    }
    return best;
  }

  // 허리 다트(a·e): 축 x 로 옮기고 마름모 점들을 만든다. 반환 {apex, footC, footS, width, shift, centerBefore}
  function waistDiamond(wLegs, axisX, cx, hemY, side) {
    var apex = apexOfLegs(wLegs, side + ":waist-dart");
    var f1 = P(footOf(wLegs[0])), f2 = P(footOf(wLegs[1]));
    if (Math.abs(f1.y - f2.y) > 1e-6) fail("waist-dart-feet", side);
    var centerBefore = (f1.x + f2.x) / 2, shift = axisX - centerBefore;
    var a = { x: f1.x + shift, y: f1.y }, b = { x: f2.x + shift, y: f2.y };
    var footC = Math.abs(a.x - cx) <= Math.abs(b.x - cx) ? a : b, footS = footC === a ? b : a;
    if (!(Math.abs(footC.x - footS.x) > 1e-6)) fail("waist-dart-width", side);
    if (!(hemY > f1.y + 1e-6)) fail("waist-dart-below-hem", side);
    return { apex: { x: axisX, y: apex.y }, footC: footC, footS: footS, width: Math.abs(footC.x - footS.x), shift: shift, centerBefore: centerBefore, hem: { x: axisX, y: hemY } };
  }

  // 구성선 배분: 허리선(role:"waist")은 마름모 발에서 둘로 가르고, 나머지는 중점이 든 조각으로 보낸다. 다트 a·e/흡수한 다트 다리는 버린다(윤곽이 됐다).
  function distributeConstruction(piece, skipIds, dia, cx, centerLoop, sideLoop) {
    var cPts = flatPts(centerLoop), sPts = flatPts(sideLoop), cen = [], sid = [], dropped = [];
    (piece.construction || []).forEach(function (s) {
      if (!s) return;
      if (s.dart && skipIds.indexOf(s.dart.id) >= 0) return;
      var c = deepClone(s);
      if ((s.role === "waist" || s.edge === "waist") && s.kind === "line") {
        var cEnd = Math.abs(s.from.x - cx) <= Math.abs(s.to.x - cx) ? "from" : "to", sEnd = cEnd === "from" ? "to" : "from";
        var cp = deepClone(s), sp = deepClone(s);
        cp[cEnd] = P(s[cEnd]); cp[sEnd] = P(dia.footC);
        sp[sEnd] = P(s[sEnd]); sp[cEnd] = P(dia.footS);
        cen.push(cp); sid.push(sp);
        return;
      }
      var mid = { x: (s.from.x + s.to.x) / 2, y: (s.from.y + s.to.y) / 2 };
      if (strictlyInside(mid, cPts) || onBoundary(mid, cPts)) cen.push(c);
      else if (strictlyInside(mid, sPts) || onBoundary(mid, sPts)) sid.push(c);
      else dropped.push(s.dart && s.dart.id || s.role || "?");
    });
    return { center: cen, side: sid, dropped: dropped };
  }

  // ══ 앞(Ⓔ) ═══════════════════════════════════════════════════════════════
  //   절개선: 어깨 위 한 점 S0(목점에서 호길이 50%) → 곡선 → BP → (수직) 마름모 a → 밑단. 옆 조각의 BP 위쪽을 회전해 AH 다트를 닫는다.
  function splitFront(piece, opts) {
    var t = T();
    if (!piece || !Array.isArray(piece.outline) || !Array.isArray(piece.construction)) fail("invalid-geometry", "front");
    var ratio = (opts && opts.shoulderRatio != null) ? opts.shoulderRatio : SHOULDER_RATIO;
    var bulge = (opts && opts.bulgeCm != null) ? opts.bulgeCm : BULGE_CM;
    if (!(ratio > 0 && ratio < 1) || !(bulge >= 0 && isFinite(bulge))) fail("invalid-option", { shoulderRatio: ratio, bulgeCm: bulge });
    var ahLegs = legsOf(piece, FRONT_AH, "front"), wLegs = legsOf(piece, FRONT_WAIST, "front");
    var BP = apexOfLegs(ahLegs, FRONT_AH);
    var rb = orientedRing(piece.outline, ahLegs, "front");
    var ring = ringLegsLast(rb.ring, "front"), n = ring.length;
    var legL = ring[n - 2].seg, legU = ring[n - 1].seg;                       // M_l→BP, BP→M_u
    if (!near(legL.to, BP, 1e-6) || !near(legU.from, BP, 1e-6)) fail("dart-apex-mismatch", "front:ring");
    var Ml = P(legL.from), Mu = P(legU.to);

    // 어깨 한 점 S0(NP 에서 호길이 ratio) / 밑단 한 점 H(축 x)
    var iSh = indexOfEdge(ring, "shoulder", "front"), hemIdx = hemRun(ring, "front");
    var sh = ring[iSh].seg;
    if (sh.kind !== "line") fail("shoulder-not-line", "front");
    var npAtTo = !!(ring[(iSh + 1) % n].seg.edge === "neckline");
    if (!npAtTo && ring[(iSh + n - 1) % n].seg.edge !== "neckline") fail("shoulder-neck-adjacent", "front");
    var tS = npAtTo ? 1 - ratio : ratio;                                         // 선분 파라미터 상의 S0 (직선이므로 호길이 = 선분 비율)
    var S0 = { x: sh.from.x + (sh.to.x - sh.from.x) * tS, y: sh.from.y + (sh.to.y - sh.from.y) * tS };
    var NP = npAtTo ? P(sh.to) : P(sh.from), SP = npAtTo ? P(sh.from) : P(sh.to);
    var cxEdge = null;
    ring.forEach(function (r) { if (r.source === "outline" && r.seg.edge === "center" && cxEdge == null) cxEdge = r.seg.from.x; });
    if (cxEdge == null) fail("center-edge-missing", "front");
    var axisX = BP.x;
    if (!(hemIdx[0] > iSh)) fail("ring-layout", "front:hem");
    var cut = hemCut(ring, hemIdx, axisX, "front"), iHem = cut.k, hemRunLen = hemIdx.reduce(function (a, i) { return a + arcLen(ring[i].seg); }, 0);
    if (cut.isLine && !cut.joint && !(cut.t > 1e-6 && cut.t < 1 - 1e-6)) fail("axis-outside-hem", { axisX: axisX });
    var dia = waistDiamond(wLegs, axisX, cxEdge, cut.H.y, "front");
    if (!(dia.apex.y > BP.y + 1e-6)) fail("waist-apex-above-bp", { bpY: BP.y, apexY: dia.apex.y });
    var H = dia.hem;

    // 링을 S0·H 에서 쪼갠다 → 중심 경로(S0→…→H)와 옆 경로(H→…→S0)
    var shA = t.subSegment(sh, 0, tS), shB = t.subSegment(sh, tS, 1), hemAB = splitHemSeg(cut), hemA = hemAB[0], hemB = hemAB[1];
    var split = ring.slice(0, iSh).concat([{ seg: shA, source: "outline" }, { seg: shB, source: "outline" }]);
    var hemParts = [hemA, hemB].filter(Boolean).map(function (sg) { return { seg: sg, source: "outline" }; });
    split = split.concat(ring.slice(iSh + 1, iHem), hemParts, ring.slice(iHem + 1));
    var iB = split.findIndex(function (r) { return r.seg === shB; });
    var iHB = hemB ? split.findIndex(function (r) { return r.seg === hemB; }) : split.findIndex(function (r) { return r.seg === hemA; }) + 1;
    var centerPath = split.slice(iB, iHB).map(function (r) { return r.seg; });
    var sidePath = split.slice(iHB).concat(split.slice(0, iB));
    if (!(iB >= 0 && iHB > iB)) fail("ring-layout", "front");
    if (centerPath.some(function (s) { return s.edge === "armhole" || s.edge === "side-seam"; }) || !centerPath.some(function (s) { return s.edge === "center"; })) fail("ring-layout", "front:center");
    var iLegL = sidePath.findIndex(function (r) { return r.source === "dartleg"; });
    if (!(iLegL > 0 && sidePath[iLegL + 1] && sidePath[iLegL + 1].source === "dartleg" && iLegL + 4 === sidePath.length)) fail("ring-layout", "front:side");   // …leg, leg, armhole(upper), shoulder(A)

    // 닫는 각: 위쪽 다리(BP→M_u)를 아래쪽 다리(BP→M_l) 위로 — 위쪽 부분이 −θ 만큼 회전
    var aL = Math.atan2(Ml.y - BP.y, Ml.x - BP.x), aU = Math.atan2(Mu.y - BP.y, Mu.x - BP.x), theta = aL - aU;
    while (theta > Math.PI) theta -= 2 * Math.PI;
    while (theta <= -Math.PI) theta += 2 * Math.PI;
    if (!(Math.abs(theta) > 1e-6) || Math.abs(theta) >= Math.PI / 2) fail("dart-angle-range", { side: "front", deg: theta * 180 / Math.PI });
    var lenL = dist(Ml, BP), lenU = dist(Mu, BP), residual = Math.abs(lenL - lenU);
    if (residual > LEG_TOL) fail("dart-leg-length-mismatch", { side: "front", legCm: [lenL, lenU] });

    // 이음선(위쪽 곡선 + 수직 + 마름모)
    var d = { x: (BP.x - S0.x), y: (BP.y - S0.y) }, Lc = Math.hypot(d.x, d.y);
    if (!(Lc > 1e-6)) fail("seam-degenerate", "front");
    d.x /= Lc; d.y /= Lc;
    var nHat = { x: -d.y, y: d.x };
    var bulgeToCenter = !(opts && opts.variant === "F");                         // Ⓔ = 앞중심 쪽(2026-12-16 정정) · Ⓕ = 종전 진동 쪽(범위 밖)
    if ((nHat.x * (cxEdge - S0.x) < 0) === bulgeToCenter) nHat = { x: -nHat.x, y: -nHat.y };
    var C = bulgeCurve(S0, BP, nHat, bulge);
    var devMax = maxDeviation(C, nHat, S0);
    var lowerC = [seamLine(BP, dia.apex, "center"), seamLine(dia.apex, dia.footC, "center"), seamLine(dia.footC, H, "center")];
    var lowerS = [seamLine(BP, dia.apex, "side"), seamLine(dia.apex, dia.footS, "side"), seamLine(dia.footS, H, "side")];
    var seamCenter = [seamCubic(C, "center")].concat(lowerC);
    var Crot = rotSeg(seamCubic(C, "side"), BP, theta);
    var seamSide = [Crot].concat(lowerS);

    // 중심 조각: centerPath + 이음선(H→S0)
    var centerSegs = centerPath.map(clone);
    for (var ci = seamCenter.length - 1; ci >= 0; ci--) centerSegs.push(rev(seamCenter[ci]));
    // 옆 조각: 다리 앞까지 + (연결) + 회전한 윗부분 + 이음선(S0'→H)
    var pre = sidePath.slice(0, iLegL).map(function (r) { return clone(r.seg); });
    var upper = [rotSeg(sidePath[iLegL + 2].seg, BP, theta), rotSeg(sidePath[iLegL + 3].seg, BP, theta)];   // sidePath = […, legL, legU, armU, shA] → rot(armU), rot(shA)
    var MuRot = rotPt(Mu, BP, theta), conn = [];
    if (dist(Ml, MuRot) > 1e-9) { var cs = line(Ml, MuRot, { edge: "armhole", closedDart: FRONT_AH }); conn.push(cs); }
    var sideSegs = pre.concat(conn, upper, seamSide.map(clone));
    [centerSegs, sideSegs].forEach(function (arr) { for (var g = 0; g < arr.length; g++) arr[(g + 1) % arr.length].from = P(arr[g].to); });   // 회전 오차 제거(연속)
    var S0Rot = P(seamSide[0].from);

    // 검증
    var areaC = checkClosed(centerSegs, "front:center"), areaS = checkClosed(sideSegs, "front:side");
    var lenCenter = segsLen(seamCenter), lenSide = segsLen(seamSide);
    if (Math.abs(lenCenter - lenSide) > SEAM_TOL) fail("seam-length-mismatch", { side: "front", centerCm: lenCenter, sideCm: lenSide });
    var areaIn = Math.abs(signedArea(rb.ring.map(function (r) { return r.seg; })));
    var diamond = 0.5 * dia.width * (H.y - dia.apex.y);
    if (Math.abs(areaC + areaS - (areaIn - diamond)) > AREA_TOL) fail("area-not-conserved", { side: "front", centerCm2: areaC, sideCm2: areaS, inputCm2: areaIn, diamondCm2: diamond });
    if (piecesOverlap(centerSegs, sideSegs)) fail("pieces-overlap", "front");
    var shoulderSeg = sideSegs.filter(function (s) { return s.edge === "shoulder"; });
    var centerSh = centerSegs.filter(function (s) { return s.edge === "shoulder"; });
    if (shoulderSeg.length !== 1 || centerSh.length !== 1) fail("shoulder-missing", "front");
    // 어깨: 봉제 정렬 프레임(옆 조각 윗부분을 BP 축으로 +θ 되돌림)에서 중심·옆 어깨선의 직선 연속 · 길이 합
    var back0 = rotPt(shoulderSeg[0].from, BP, -theta), back1 = rotPt(shoulderSeg[0].to, BP, -theta);
    var uC = { x: centerSh[0].to.x - centerSh[0].from.x, y: centerSh[0].to.y - centerSh[0].from.y }, uS = { x: back1.x - back0.x, y: back1.y - back0.y };
    var kink = Math.abs(Math.atan2(uC.x * uS.y - uC.y * uS.x, uC.x * uS.x + uC.y * uS.y)) * 180 / Math.PI;   // 같은 방향이면 0
    var shLenC = dist(centerSh[0].from, centerSh[0].to), shLenS = dist(shoulderSeg[0].from, shoulderSeg[0].to), shOrig = dist(sh.from, sh.to);
    if (!(Math.abs(shLenC + shLenS - shOrig) <= 1e-6) || !(kink <= 1e-6 || Math.abs(kink - 180) <= 1e-6)) fail("shoulder-continuity", { kinkDeg: kink, sumCm: shLenC + shLenS, originalCm: shOrig });
    var hemW = function (segs) { return segs.filter(function (s) { return s.edge === "hem"; }).reduce(function (a, s) { return a + arcLen(s); }, 0); };
    if (Math.abs(hemW(centerSegs) + hemW(sideSegs) - hemRunLen) > 1e-6) fail("hem-width-changed", "front");
    var hemCurve = !hemIdx.some(function (i) { return ring[i].seg.kind === "cubic"; }) ? null : hemCurveMeta(cut, hemA, hemB, dia.footC, dia.footS, hemRunLen, hemW(centerSegs), hemW(sideSegs), centerSegs, sideSegs);
    // Ⓔ·Ⓕ 앞판 곡선 밑단: 맞댄 밑단 꺾임을 H 양쪽 가로 2cm 안에서 정리(위 검증은 정리 전 정확 분할에 대해 이미 끝났다). 직선 밑단은 불변.
    //   Ⓕ(2026-12-09 master 승인)는 Ⓔ 와 같은 이음선·봉제 방향이라 같은 정리를 쓴다 — 앞판 길이 한도는 공통 0.05mm.
    var variant = (opts && opts.variant != null) ? opts.variant : "E", hemTrue = null;
    if (hemCurve && (variant === "E" || variant === "F")) {
      var tr = trueFrontHem(centerSegs, sideSegs, H);
      hemTrue = tr.meta;
      if (tr.meta.applied) { centerSegs = tr.center; sideSegs = tr.side; areaC = Math.abs(signedArea(centerSegs)); areaS = Math.abs(signedArea(sideSegs)); }
    }

    var cons = distributeConstruction(piece, [FRONT_AH, FRONT_WAIST], dia, cxEdge, centerSegs, sideSegs);
    var meta = {
      side: "front",
      seamPoints: { shoulder: P(S0), shoulderAfterClose: S0Rot, bp: P(BP), waistApex: P(dia.apex), waistCenter: P(dia.footC), waistSide: P(dia.footS), hem: P(H), np: NP, sp: SP, axisX: axisX },
      shoulderRatio: ratio, shoulderFromNpCm: dist(NP, S0),
      bulge: { maxCm: devMax, wantCm: bulge, direction: bulgeToCenter ? "center" : "armhole" },
      seamLenCenterCm: lenCenter, seamLenSideCm: lenSide, seamDeltaCm: lenCenter - lenSide,
      closedDart: { id: FRONT_AH, apex: P(BP), angleDeg: Math.abs(theta) * 180 / Math.PI, thetaRad: theta, mouths: [P(Ml), P(Mu)], legLenCm: [lenL, lenU], residualStepCm: residual, rotated: "side-upper" },
      waistDart: { id: FRONT_WAIST, widthCm: dia.width, shiftCm: dia.shift, centerBeforeCm: dia.centerBefore, apexY: dia.apex.y },
      shoulder: { lenCenterCm: shLenC, lenSideCm: shLenS, totalCm: shLenC + shLenS, originalCm: shOrig, kinkAlignedDeg: kink > 90 ? 180 - kink : kink, openGapCm: dist(S0, S0Rot) },
      areaCenterCm2: areaC, areaSideCm2: areaS, areaInputCm2: areaIn, areaDiamondCm2: diamond,
      droppedConstruction: cons.dropped
    };
    if (hemCurve) meta.hemCurve = hemCurve;   // 곡선 밑단일 때만(직선 결과 불변) — 정리 **전** 정확 분할의 값
    if (hemTrue) meta.hemTrue = hemTrue;      // Ⓔ 앞판 곡선 밑단 봉제 정리(applied=false 면 원형 보존 + reason)
    return {
      center: { outline: toPrims(centerSegs, piece.outline), construction: cons.center },
      side: { outline: toPrims(sideSegs, piece.outline), construction: cons.side },
      meta: meta
    };
  }

  // ══ 뒤(Ⓔ) ═══════════════════════════════════════════════════════════════
  //   이음선: 어깨 다트 입구에서 시작 → 다트 다리(중심 조각 = 중심 쪽 다리, 옆 조각 = 진동 쪽 다리) → 다트 끝 → 수직 → 마름모 e → 밑단.
  function splitBack(piece, opts) {
    var t = T();
    if (!piece || !Array.isArray(piece.outline) || !Array.isArray(piece.construction)) fail("invalid-geometry", "back");
    var shLegs = legsOf(piece, BACK_SH, "back"), wLegs = legsOf(piece, BACK_WAIST, "back");
    var A1 = apexOfLegs(shLegs, BACK_SH);
    var rb = orientedRing(piece.outline, shLegs, "back");
    var ring = ringLegsLast(rb.ring, "back"), n = ring.length;
    var legA = ring[n - 2].seg, legB = ring[n - 1].seg;                       // M_a→apex(진동 쪽 입구), apex→M_b(중심 쪽 입구)
    if (!near(legA.to, A1, 1e-6) || !near(legB.from, A1, 1e-6)) fail("dart-apex-mismatch", "back:ring");
    var Ma = P(legA.from), Mb = P(legB.to);
    var hemIdx = hemRun(ring, "back");
    var cxEdge = null;
    ring.forEach(function (r) { if (r.source === "outline" && r.seg.edge === "center" && cxEdge == null) cxEdge = r.seg.from.x; });
    if (cxEdge == null) fail("center-edge-missing", "back");
    if (!(Math.abs(Mb.x - cxEdge) < Math.abs(Ma.x - cxEdge))) fail("dart-mouth-order", "back");   // 링 맨 앞 어깨가 중심 쪽 입구에서 시작해야 한다
    var axisX = A1.x;
    if (!(hemIdx[hemIdx.length - 1] < n - 2)) fail("ring-layout", "back:hem");
    var cut = hemCut(ring, hemIdx, axisX, "back"), iHem = cut.k, hemRunLen = hemIdx.reduce(function (a, i) { return a + arcLen(ring[i].seg); }, 0);
    if (cut.isLine && !cut.joint && !(cut.t > 1e-6 && cut.t < 1 - 1e-6)) fail("axis-outside-hem", { axisX: axisX });
    var dia = waistDiamond(wLegs, axisX, cxEdge, cut.H.y, "back");
    if (!(dia.apex.y > A1.y + 1e-6)) fail("waist-apex-above-shoulder-apex", { shoulderApexY: A1.y, apexY: dia.apex.y });
    var H = dia.hem;
    var lenA = dist(Ma, A1), lenB = dist(Mb, A1), legDiff = Math.abs(lenA - lenB);
    if (legDiff > LEG_TOL) fail("dart-leg-length-mismatch", { side: "back", legCm: [lenA, lenB] });

    var hemAB = splitHemSeg(cut), hemA = hemAB[0], hemB = hemAB[1];
    var split = ring.slice(0, iHem).concat([hemA, hemB].filter(Boolean).map(function (sg) { return { seg: sg, source: "outline" }; }), ring.slice(iHem + 1));
    var iHB = hemB ? split.findIndex(function (r) { return r.seg === hemB; }) : split.findIndex(function (r) { return r.seg === hemA; }) + 1;
    var centerPath = split.slice(0, iHB).map(function (r) { return r.seg; });
    var sidePath = split.slice(iHB, split.length - 2).map(function (r) { return r.seg; });   // 다리 두 개 제외
    if (!centerPath.some(function (s) { return s.edge === "center"; }) || centerPath.some(function (s) { return s.edge === "armhole" || s.edge === "side-seam"; })) fail("ring-layout", "back:center");
    if (!sidePath.some(function (s) { return s.edge === "armhole"; }) || sidePath.some(function (s) { return s.edge === "center"; })) fail("ring-layout", "back:side");
    if (!near(centerPath[0].from, Mb, 1e-6) || !near(sidePath[sidePath.length - 1].to, Ma, 1e-6)) fail("ring-layout", "back:ends");

    var A2 = dia.apex;   // (축 x, e 끝 y)
    var variantB = (opts && opts.variant != null) ? opts.variant : "E", hemTrueB = null;
    // 다트 끝 꺾임 정리(Ⓔ 기본 2cm · Ⓕ 0 = 종전 꺾임). opts.backTipFilletCm 는 검사용 재현 옵션.
    var tipR = (opts && opts.backTipFilletCm != null) ? opts.backTipFilletCm : (variantB === "E" ? BACK_TIP_FILLET_CM : 0);
    if (!(tipR >= 0 && isFinite(tipR))) fail("invalid-option", { backTipFilletCm: tipR });
    if (tipR > 0 && !(tipR < Math.min(lenA, lenB) - 1e-6 && tipR < (A2.y - A1.y) - 1e-6)) fail("tip-fillet-too-large", { radiusCm: tipR, legCm: [lenA, lenB], apexGapCm: A2.y - A1.y });
    var dnL = dist(A1, A2), dn = { x: (A2.x - A1.x) / dnL, y: (A2.y - A1.y) / dnL };
    var tipCurve = function (M0) {
      var L = dist(M0, A1), u = { x: (A1.x - M0.x) / L, y: (A1.y - M0.y) / L };
      var P1 = { x: A1.x - u.x * tipR, y: A1.y - u.y * tipR }, P2 = { x: A1.x + dn.x * tipR, y: A1.y + dn.y * tipR }, h = tipR * BACK_TIP_HANDLE;
      return { kind: "cubic", from: P1, c1: { x: P1.x + u.x * h, y: P1.y + u.y * h }, c2: { x: P2.x - dn.x * h, y: P2.y - dn.y * h }, to: P2 };
    };
    var tipC = tipR > 0 ? tipCurve(Mb) : null, tipS = tipR > 0 ? tipCurve(Ma) : null;
    var upper = function (M0, tc, which) { return tc ? [seamLine(M0, tc.from, which), seamCubic(tc, which), seamLine(tc.to, A2, which)] : [seamLine(M0, A1, which), seamLine(A1, A2, which)]; };
    var seamCenter = upper(Mb, tipC, "center").concat([seamLine(A2, dia.footC, "center"), seamLine(dia.footC, H, "center")]);
    var seamSide = upper(Ma, tipS, "side").concat([seamLine(A2, dia.footS, "side"), seamLine(dia.footS, H, "side")]);
    var centerSegs = centerPath.map(clone);
    for (var ci = seamCenter.length - 1; ci >= 0; ci--) centerSegs.push(rev(seamCenter[ci]));
    var sideSegs = sidePath.map(clone).concat(seamSide.map(clone));
    [centerSegs, sideSegs].forEach(function (arr) { for (var g = 0; g < arr.length; g++) arr[(g + 1) % arr.length].from = P(arr[g].to); });

    var areaC = checkClosed(centerSegs, "back:center"), areaS = checkClosed(sideSegs, "back:side");
    var lenCenter = segsLen(seamCenter), lenSide = segsLen(seamSide);
    var shortC = tipC ? 2 * tipR - segsLen([tipC]) : 0, shortS = tipS ? 2 * tipR - segsLen([tipS]) : 0;   // 꺾인 경로(2r) 대비 곡선 단축
    if (Math.abs((lenCenter - lenSide) - ((lenB - lenA) - (shortC - shortS))) > 1e-6 || Math.abs(lenCenter - lenSide) > LEG_TOL) fail("seam-length-mismatch", { side: "back", centerCm: lenCenter, sideCm: lenSide, legDiffCm: legDiff });
    var areaIn = Math.abs(signedArea(rb.ring.map(function (r) { return r.seg; })));
    var diamond = 0.5 * dia.width * (H.y - A2.y);
    // 다트 끝 곡선 두 개 사이 가는 틈(다트가 곡선 끝까지 이어진 몫) — 두 조각 어디에도 속하지 않는다.
    var sliver = tipC ? Math.abs(signedArea([tipC, rev(tipS), line(tipS.from, A1, {}), line(A1, tipC.from, {})])) : 0;
    if (Math.abs(areaC + areaS - (areaIn - diamond - sliver)) > AREA_TOL) fail("area-not-conserved", { side: "back", centerCm2: areaC, sideCm2: areaS, inputCm2: areaIn, diamondCm2: diamond, tipSliverCm2: sliver });
    if (piecesOverlap(centerSegs, sideSegs)) fail("pieces-overlap", "back");
    var hemW = function (segs) { return segs.filter(function (s) { return s.edge === "hem"; }).reduce(function (a, s) { return a + arcLen(s); }, 0); };
    if (Math.abs(hemW(centerSegs) + hemW(sideSegs) - hemRunLen) > 1e-6) fail("hem-width-changed", "back");
    var hemCurve = !hemIdx.some(function (i) { return ring[i].seg.kind === "cubic"; }) ? null : hemCurveMeta(cut, hemA, hemB, dia.footC, dia.footS, hemRunLen, hemW(centerSegs), hemW(sideSegs), centerSegs, sideSegs);
    var shLen = function (segs) { return segs.filter(function (s) { return s.edge === "shoulder"; }).reduce(function (a, s) { return a + dist(s.from, s.to); }, 0); };
    var shOrig = ring.filter(function (r) { return r.source === "outline" && r.seg.edge === "shoulder"; }).reduce(function (a, r) { return a + dist(r.seg.from, r.seg.to); }, 0);
    if (Math.abs(shLen(centerSegs) + shLen(sideSegs) - shOrig) > 1e-6) fail("shoulder-length-changed", "back");
    // Ⓔ 뒤판 곡선 밑단도 앞판과 같은 봉제 정리(2026-12-09 master 승인): 이음선 끝 H 에서 맞댄 밑단 꺾임을 가로 2cm 안에서 정리.
    //   뒤판 조각의 방향 규약(중심 = 밑단이 H 로 들어오고 이음선이 H 에서 나감 · 옆 = 반대)이 앞판과 같아 trueFrontHem 을 그대로 쓴다.
    //   위 검증은 정리 전 정확 분할에 대해 끝났고, 정리 결과는 trueFrontHem 안의 닫힘·겹침·게이트가 다시 본다(넘으면 원형 보존 + 사유).
    //   Ⓕ 뒤판(2026-12-09 master 승인)도 같은 정리 — 밑단 길이 변화 한도만 HEM_TRUE_GATE_F_BACK(0.099mm).
    if (hemCurve && (variantB === "E" || variantB === "F")) {
      var trB = trueFrontHem(centerSegs, sideSegs, H, variantB === "F" ? HEM_TRUE_GATE_F_BACK.hemLenCm : null);
      hemTrueB = trB.meta;
      if (trB.meta.applied) { centerSegs = trB.center; sideSegs = trB.side; areaC = Math.abs(signedArea(centerSegs)); areaS = Math.abs(signedArea(sideSegs)); }
    }

    var cons = distributeConstruction(piece, [BACK_SH, BACK_WAIST], dia, cxEdge, centerSegs, sideSegs);
    var meta = {
      side: "back",
      seamPoints: { mouthCenter: P(Mb), mouthSide: P(Ma), shoulderApex: P(A1), waistApex: P(A2), waistCenter: P(dia.footC), waistSide: P(dia.footS), hem: P(H), axisX: axisX },
      seamLenCenterCm: lenCenter, seamLenSideCm: lenSide, seamDeltaCm: lenCenter - lenSide,
      absorbedDart: { id: BACK_SH, apex: P(A1), mouths: [P(Ma), P(Mb)], mouthWidthCm: dist(Ma, Mb), legLenCm: [lenA, lenB], residualStepCm: legDiff },
      waistDart: { id: BACK_WAIST, widthCm: dia.width, shiftCm: dia.shift, centerBeforeCm: dia.centerBefore, apexY: A2.y },
      shoulder: { lenCenterCm: shLen(centerSegs), lenSideCm: shLen(sideSegs), totalCm: shLen(centerSegs) + shLen(sideSegs), originalCm: shOrig },
      areaCenterCm2: areaC, areaSideCm2: areaS, areaInputCm2: areaIn, areaDiamondCm2: diamond,
      droppedConstruction: cons.dropped
    };
    if (hemCurve) meta.hemCurve = hemCurve;
    if (tipC) {
      var xAtY = function (c, y) { var lo = 0, hi = 1, q; for (var it = 0; it < 80; it++) { var m = (lo + hi) / 2; q = cubicAt(c, m); if (q.y < y) lo = m; else hi = m; } return q.x; };
      meta.tipFillet = { radiusCm: tipR, handleRatio: BACK_TIP_HANDLE, join: P(tipC.to), startCenter: P(tipC.from), startSide: P(tipS.from),
        shortenCenterCm: shortC, shortenSideCm: shortS, gapAtApexCm: xAtY(tipS, A1.y) - xAtY(tipC, A1.y), sliverCm2: sliver };
    }
    if (hemTrueB) meta.hemTrue = hemTrueB;    // Ⓔ 뒤판 곡선 밑단 봉제 정리(applied=false 면 원형 보존 + reason)
    return {
      center: { outline: toPrims(centerSegs, piece.outline), construction: cons.center },
      side: { outline: toPrims(sideSegs, piece.outline), construction: cons.side },
      meta: meta
    };
  }

  // split({front, back}, opts) → { frontCenter, frontSide, backCenter, backSide, meta:{ variant:"E"|"F", front, back } }
  // 원자적: 앞·뒤 중 하나라도 실패하면 아무것도 반환하지 않는다. 입력은 변형하지 않는다.
  function split(geometry, opts) {
    if (!geometry || typeof geometry !== "object" || !geometry.front || !geometry.back) fail("invalid-geometry");
    var variant = (opts && opts.variant != null) ? opts.variant : "E";   // 표식만 다르다 — Ⓕ(P.19) 는 «Ⓔ 와 같은 방법», 폭 차이는 입력 몸판(a·e 폭)에서 온다
    if (variant !== "E" && variant !== "F") fail("invalid-variant", variant);
    var f = splitFront(deepClone(geometry.front), opts);
    var b = splitBack(deepClone(geometry.back), opts);
    return { frontCenter: f.center, frontSide: f.side, backCenter: b.center, backSide: b.side, meta: { variant: variant, front: f.meta, back: b.meta } };
  }

  window.designPrincess = Object.freeze({ split: split, splitFront: splitFront, splitBack: splitBack,
    _selfIntersects: selfIntersects,   // 테스트 전용 — 폐곡선 자기교차·공선 되접힘 판정
    _hemCut: hemCut, _splitHemSeg: splitHemSeg, _trueFrontHem: trueFrontHem, HEM_TRUE_GATE: HEM_TRUE_GATE, HEM_TRUE_GATE_F_BACK: HEM_TRUE_GATE_F_BACK,   // _trueFrontHem: Ⓔ 앞판 밑단 봉제 정리(테스트 전용 노출)
    HEM_TRUE_CM: HEM_TRUE_CM,   // 테스트 전용 — 밑단 × 절개축 교점(단조 조각 분할)·밑단 요소 분할
    SHOULDER_RATIO: SHOULDER_RATIO, BULGE_CM: BULGE_CM, BACK_TIP_FILLET_CM: BACK_TIP_FILLET_CM, BACK_TIP_HANDLE: BACK_TIP_HANDLE, DARTS: Object.freeze({ frontAh: FRONT_AH, backShoulder: BACK_SH, frontWaist: FRONT_WAIST, backWaist: BACK_WAIST }) });
})();
