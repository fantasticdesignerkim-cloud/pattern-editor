// ══════════════════════════════════════════════
// js/designBodice.js — DB1a: 몸판 grain-기준 길이 연장 순수 변환 (계산만).
//
// referenceGeometry(원형 완료본의 snapshot geometry, SV2 edge 포함)를 입력받아
// "허리 아래 길이(L)" 만큼 연장한 **새 geometry** 를 반환한다. project·render·
// uiState·storage·DOM 에 접근하지 않는다(순수 함수). working.geometry 대입과 UI
// 연결은 DB1b 로 보류.
//
// 공개:
//   window.designBodice = Object.freeze({ computeGeometry })
//   computeGeometry(referenceGeometry, { body: { hemExtensionBelowWaistCm: L } })
//
// 계약(local-frame, 조사 확정):
//   C=centerWaistEndpoint, S=sideWaistEndpoint
//   g = center edge 에서 파생한 아래쪽 grain 단위벡터(다트 상태와 무관하게 안정)
//   p = g 에 수직, center→side 방향(dot(S-C,p)>0)
//   longitudinalOffset = dot(S-C, g),  width = dot(S-C, p)
//   centerHem = C + L*g,  sideHem = C + L*g + width*p  (= S + (L-offset)*g)
//   ⇒ center 연장=정확히 L / hem ⟂ grain / 두 연장 평행 / side 연장 = L-offset.
//   L 의 의미 = "center waist 에서 hem 까지 grain 방향 길이". side 길이는 L 과
//   같을 필요 없다.
//
//   L===0 (정확히 0) 만 no-op: referenceGeometry 의 deep clone 반환(topology·role
//   이동 없음). 음수·NaN·Infinity·비수치는 invalid-body-length. **epsilon 으로 0 을
//   뭉개지 않는다** — UI 소수점 정규화는 DB1b 책임.
//
// 불변:
//   - 계산 기준은 항상 referenceGeometry(누적 변형 없음, 반복 호출 비누적).
//   - 입력 geometry·params 변형 0. 반환 geometry 는 참조가 전부 분리된 새 객체.
//   - sleeve/shared 와 비대상 primitive 는 값·순서 유지.
//   - 실패 시 부분 geometry 반환 없이 throw(.reason).
// ══════════════════════════════════════════════
(function () {
  "use strict";

  var EPS = 1e-9;
  var PIECES = ["front", "back", "shared", "sleeve"];
  var ROLES = ["outline", "construction"];

  function fail(reason, detail) {
    var e = new Error("designBodice: " + reason);
    e.reason = reason;
    if (detail !== undefined) e.detail = detail;
    throw e;
  }

  function deepClone(v) {
    if (v === null || typeof v !== "object") return v;
    if (typeof structuredClone === "function") return structuredClone(v);
    return JSON.parse(JSON.stringify(v));
  }

  function validGeometry(g) {
    if (!g || typeof g !== "object") return false;
    for (var i = 0; i < PIECES.length; i++) {
      var b = g[PIECES[i]];
      if (!b || typeof b !== "object") return false;
      for (var j = 0; j < ROLES.length; j++) if (!Array.isArray(b[ROLES[j]])) return false;
    }
    return true;
  }

  // ── 기하 헬퍼 ──
  function endpts(p) {
    if (p.kind === "line") return [p.from, p.to];
    var c = p.commands, f = c[0].points[0], lp = c[c.length - 1].points;
    return [f, lp[lp.length - 1]];
  }
  function key(q) { var r = function (v) { return Math.round(v * 1e4) / 1e4; }; return r(q.x) + "," + r(q.y); }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function mul(v, s) { return { x: v.x * s, y: v.y * s }; }
  function len(v) { return Math.hypot(v.x, v.y); }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function norm(v) { var l = len(v); return l < EPS ? { x: 0, y: 0 } : { x: v.x / l, y: v.y / l }; }

  function hasEdge(outline, e) { for (var i = 0; i < outline.length; i++) if (outline[i].edge === e) return true; return false; }

  // 두 edge 집합의 공유 끝점(junction). count>1 이면 ambiguous.
  function junction(outline, ea, eb) {
    var A = {}, B = {};
    outline.forEach(function (p) {
      if (!("edge" in p)) return;
      if (p.edge === ea) endpts(p).forEach(function (q) { A[key(q)] = q; });
      if (p.edge === eb) endpts(p).forEach(function (q) { B[key(q)] = q; });
    });
    var ks = Object.keys(A).filter(function (k) { return B[k]; });
    return { count: ks.length, pt: ks.length ? A[ks[0]] : null };
  }

  // C 에 끝점이 닿는 center 세그먼트들(유일해야 함). other=junction 반대편 끝.
  function centerSegsAt(outline, C) {
    var out = [];
    outline.forEach(function (p) {
      if (p.edge !== "center") return;
      var e = endpts(p);
      if (key(e[0]) === key(C)) out.push({ other: e[1] });
      else if (key(e[1]) === key(C)) out.push({ other: e[0] });
    });
    return out;
  }

  // primitive → line 세그먼트 배열(교차검사용). cubic 은 **adaptive de Casteljau
  // flattening**(flatness tolerance FLAT_TOL, 최대 depth FLAT_MAX_DEPTH)으로 평탄화한다.
  // 고정 분할은 크로싱이 샘플 사이/꼭짓점에 걸리면 놓칠 수 있어 쓰지 않는다.
  var FLAT_TOL = 1e-4, FLAT_MAX_DEPTH = 16;
  function mid(a, b) { return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }
  function cubicFlatEnough(p0, p1, p2, p3, tol) {
    var ux = 3 * p1.x - 2 * p0.x - p3.x, uy = 3 * p1.y - 2 * p0.y - p3.y;
    var vx = 3 * p2.x - p0.x - 2 * p3.x, vy = 3 * p2.y - p0.y - 2 * p3.y;
    ux *= ux; uy *= uy; vx *= vx; vy *= vy;
    if (ux < vx) ux = vx;
    if (uy < vy) uy = vy;
    return (ux + uy) <= 16 * tol * tol;
  }
  function flattenCubic(p0, p1, p2, p3, tol, depth, out) {
    if (depth >= FLAT_MAX_DEPTH || cubicFlatEnough(p0, p1, p2, p3, tol)) { out.push([p0, p3]); return; }
    var p01 = mid(p0, p1), p12 = mid(p1, p2), p23 = mid(p2, p3);
    var p012 = mid(p01, p12), p123 = mid(p12, p23), p0123 = mid(p012, p123);
    flattenCubic(p0, p01, p012, p0123, tol, depth + 1, out);   // 좌 → 우 결정론적 순서
    flattenCubic(p0123, p123, p23, p3, tol, depth + 1, out);
  }
  function flattenPrim(p) {
    if (p.kind === "line") return [[p.from, p.to]];
    var out = [], cmds = p.commands, cur = cmds[0].points[0];
    for (var i = 1; i < cmds.length; i++) {
      var c = cmds[i];
      if (c.type === "M") { cur = c.points[0]; continue; }
      flattenCubic(cur, c.points[0], c.points[1], c.points[2], FLAT_TOL, 0, out);
      cur = c.points[2];
    }
    return out;
  }

  // 두 선분의 교차 판정 — 없음 / 한 점(횡단·끝점접촉) / 공선 겹침(범위) 을 구분한다.
  // 끝점 접촉·얕은 접선·공선 겹침을 모두 잡는다(강제 무시 없음).
  function intersectSegs(p1, p2, p3, p4) {
    var r = { x: p2.x - p1.x, y: p2.y - p1.y }, s = { x: p4.x - p3.x, y: p4.y - p3.y };
    var rxs = r.x * s.y - r.y * s.x;
    var qp = { x: p3.x - p1.x, y: p3.y - p1.y };
    var qpxr = qp.x * r.y - qp.y * r.x;
    var Z = 1e-12, e = 1e-9;
    if (Math.abs(rxs) < Z) {
      if (Math.abs(qpxr) >= Z) return { type: "none" };          // 평행·비공선
      var rr = r.x * r.x + r.y * r.y; if (rr < Z) return { type: "none" };
      var t0 = ((p3.x - p1.x) * r.x + (p3.y - p1.y) * r.y) / rr;
      var t1 = ((p4.x - p1.x) * r.x + (p4.y - p1.y) * r.y) / rr;
      var a = Math.max(0, Math.min(t0, t1)), b = Math.min(1, Math.max(t0, t1));
      if (a > b + e) return { type: "none" };
      var pa = { x: p1.x + a * r.x, y: p1.y + a * r.y }, pb = { x: p1.x + b * r.x, y: p1.y + b * r.y };
      if (Math.hypot(pb.x - pa.x, pb.y - pa.y) < 1e-9) return { type: "point", pt: pa };
      return { type: "overlap", a: pa, b: pb };
    }
    var t = (qp.x * s.y - qp.y * s.x) / rxs;
    var u = (qp.x * r.y - qp.y * r.x) / rxs;
    if (t >= -e && t <= 1 + e && u >= -e && u <= 1 + e) return { type: "point", pt: { x: p1.x + t * r.x, y: p1.y + t * r.y } };
    return { type: "none" };
  }

  // 한 조각(front/back) 을 L>0 로 변환한다. 입력 piece(=clone) 를 읽고 새 버킷을 반환.
  // 조각 좌표계(공용): C=center∩waist, S=side∩waist, g=아래쪽 grain(center 접선),
  // p=cross-grain(center→side). transformPiece(hem)·applyEase(여유량) 공유.
  function pieceFrame(outline) {
    ["center", "waist", "side-seam"].forEach(function (e) { if (!hasEdge(outline, e)) fail("missing-required-edge", e); });
    var jcw = junction(outline, "center", "waist");
    var jsw = junction(outline, "side-seam", "waist");
    if (jcw.count === 0) fail("missing-topology-junction", "center∩waist");
    if (jcw.count > 1) fail("ambiguous-topology-junction", "center∩waist");
    if (jsw.count === 0) fail("missing-topology-junction", "side∩waist");
    if (jsw.count > 1) fail("ambiguous-topology-junction", "side∩waist");
    var C = jcw.pt, S = jsw.pt;
    var cs = centerSegsAt(outline, C);
    if (cs.length !== 1) fail("ambiguous-center-tangent", cs.length);
    var up = sub(cs[0].other, C);
    if (len(up) < EPS) fail("zero-center-tangent");
    var g = norm(mul(up, -1));
    var p = { x: -g.y, y: g.x };
    if (dot(sub(S, C), p) < 0) p = mul(p, -1);
    return { C: C, S: S, g: g, p: p };
  }

  // side-seam edge 의 비-waist 끝점(underarm) 찾기. 정확히 1개여야 함.
  function underarmPoint(outline, S) {
    var ep = {};
    outline.forEach(function (pr) { if (pr.edge === "side-seam") endpts(pr).forEach(function (q) { ep[key(q)] = q; }); });
    var us = Object.keys(ep).filter(function (k) { return k !== key(S); }).map(function (k) { return ep[k]; });
    if (us.length !== 1) fail("ambiguous-side-underarm", us.length);
    return us[0];
  }

  // 프리미티브의 on-curve 끝점(line from/to · path M/각 C end)이 어느 move.pt 와 **거리 tol 이내**면
  // 그 move.d 만큼 이동(per-target delta). exact key 매칭은 source 기하의 ~0.0004cm 드리프트
  // (옆선·진동 접점)를 놓친다. cubic 은 인접 제어점(들어오는 c2·나가는 c1)도 함께 이동해 접선 보존.
  // ── P0.3a 경계 identity(생산자 선언) ──
  // boundary = { root, ranges:[[from,to] per 그리기 명령] }. 점 이동은 lineage 를 바꾸지 않으므로
  // 값 복제로 그대로 옮긴다. 이 파일이 새로 만드는 경계(hem·연장·parametric 목선)는 이 파일이
  // 의미를 알기 때문에 root 를 선언하되, **입력이 identity 를 싣고 있을 때만** 선언한다
  // (legacy 입력에 identity 를 섞어 넣지 않는다).
  function carryBoundary(src, dst) { if (src && "boundary" in src) dst.boundary = deepClone(src.boundary); return dst; }
  function hasBoundaryIds(outline) { for (var i = 0; i < outline.length; i++) if (outline[i].boundary) return true; return false; }
  function declareBoundary(prim, root, from, to) { prim.boundary = { root: root, ranges: [[from, to]] }; return prim; }
  var JOIN_TOL = 0.02;   // 드리프트(0.0004) 는 잇고, 별개 설계점(≥0.08cm) 은 안 합침
  function movePrimPoints(prim, moves) {
    var matchD = function (q) { for (var t = 0; t < moves.length; t++) if (Math.hypot(q.x - moves[t].pt.x, q.y - moves[t].pt.y) < JOIN_TOL) return moves[t].d; return null; };
    if (prim.kind === "line") {
      var df = matchD(prim.from), dt = matchD(prim.to);
      var ln = { kind: "line", from: df ? add(prim.from, df) : { x: prim.from.x, y: prim.from.y },
        to: dt ? add(prim.to, dt) : { x: prim.to.x, y: prim.to.y } };
      if ("edge" in prim) ln.edge = prim.edge;   // edge 없는 세그먼트에 own-property 추가 금지(SV2)
      if ("dart" in prim) ln.dart = deepClone(prim.dart);   // SV4 다트 의미 보존(참조 공유 없음)
      return carryBoundary(prim, ln);
    }
    // path: 명령 복제 후 on-curve 이동 + 인접 제어점 보정
    var cmds = prim.commands.map(function (c) { return { type: c.type, points: c.points.map(function (q) { return { x: q.x, y: q.y }; }) }; });
    for (var i = 0; i < cmds.length; i++) {
      var c = cmds[i];
      if (c.type === "M") {
        var dm = matchD(c.points[0]);
        if (dm) { c.points[0] = add(c.points[0], dm); var nx = cmds[i + 1]; if (nx && nx.type === "C") nx.points[0] = add(nx.points[0], dm); }  // M + 나가는 c1
      } else if (c.type === "C") {
        var de = matchD(c.points[2]);
        if (de) { c.points[2] = add(c.points[2], de); c.points[1] = add(c.points[1], de);  // end + 들어오는 c2
          var nx2 = cmds[i + 1]; if (nx2 && nx2.type === "C") nx2.points[0] = add(nx2.points[0], de); }  // 나가는 c1
      }
    }
    var out = { kind: "path", commands: cmds };
    if ("edge" in prim) out.edge = prim.edge;
    if ("dart" in prim) out.dart = deepClone(prim.dart);
    return carryBoundary(prim, out);
  }

  // 옆선 곡선화: 진동밑→허리→밑단 두 직선(허리 꺾임)을 두 cubic 으로 매끄럽게 연결.
  //   세 기준점(U·Sp·H)은 정확히 통과(cubic 끝점), 허리 Sp 에서 두 핸들을 chord(U→H') 접선
  //   방향 ±T 로 두어 **일직선(접선 연속)**. 끝 접선은 각 구간 방향. handle ≤ len×1/3 로 overshoot 방지.
  //   curve∈(0,1], k=curve/3. side-seam edge line 이 정확히 2개(hem 있는 경우)일 때만 곡선화.
  function curveSideSeam(outline, curve) {
    var idxs = []; for (var i = 0; i < outline.length; i++) if (outline[i].edge === "side-seam" && outline[i].kind === "line") idxs.push(i);
    if (idxs.length !== 2) return outline;   // 2세그먼트(진동밑→허리→밑단) 아니면 그대로(hem 없음 등)
    var s1 = outline[idxs[0]], s2 = outline[idxs[1]];
    var isSame = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y) < 1e-4; };
    var share = null;
    [s1.from, s1.to].forEach(function (a) { [s2.from, s2.to].forEach(function (b) { if (isSame(a, b)) share = a; }); });
    if (!share) return outline;              // 두 세그먼트가 안 이어지면 그대로
    var isShare = function (q) { return isSame(q, share); };
    var e1 = isShare(s1.from) ? s1.to : s1.from;   // s1 비공유 끝
    var e2 = isShare(s2.from) ? s2.to : s2.from;   // s2 비공유 끝
    var U = e1.y < e2.y ? e1 : e2, H = e1.y < e2.y ? e2 : e1, Sp = share;   // 위=진동밑, 아래=밑단
    var T = norm(sub(H, U)), tU = norm(sub(Sp, U)), tH = norm(sub(H, Sp));
    var len1 = len(sub(Sp, U)), len2 = len(sub(H, Sp)), k = curve / 3;
    // geometry outline 은 {kind:"path", commands:[M,C]} 형식(렌더러·outlineSegsOf 계약).
    var pathCubic = function (from, c1, c2, to) {
      return { kind: "path", commands: [{ type: "M", points: [{ x: from.x, y: from.y }] }, { type: "C", points: [{ x: c1.x, y: c1.y }, { x: c2.x, y: c2.y }, { x: to.x, y: to.y }] }], edge: "side-seam" };
    };
    var cub1 = pathCubic(U, add(U, mul(tU, len1 * k)), sub(Sp, mul(T, len1 * k)), Sp);   // 진동밑→허리
    var cub2 = pathCubic(Sp, add(Sp, mul(T, len2 * k)), sub(H, mul(tH, len2 * k)), H);   // 허리→밑단
    var s1Upper = isSame(e1, U);             // s1 비공유 끝이 U 면 s1=진동밑→허리
    // P0.3a: 곡선은 원래 직선 구간의 lineage 를 잇는다. 새 cubic 방향(U→Sp / Sp→H)에 맞춰 구간을 둔다.
    var orient = function (line, cub, startPt) {
      if (!line.boundary || line.boundary.ranges.length !== 1) return;
      var r = line.boundary.ranges[0], same = isSame(line.from, startPt);
      cub.boundary = { root: line.boundary.root, ranges: [same ? [r[0], r[1]] : [r[1], r[0]]] };
    };
    var upperLine = s1Upper ? s1 : s2, lowerLine = s1Upper ? s2 : s1;
    orient(upperLine, cub1, U); orient(lowerLine, cub2, Sp);
    var out = outline.slice();
    out[idxs[0]] = s1Upper ? cub1 : cub2;
    out[idxs[1]] = s1Upper ? cub2 : cub1;
    return out;
  }

  // 몸판 형상: 여유량(옆선 바깥 이동) → 길이(hem) → 옆선 실루엣(허리·밑단 옆선 이동).
  //   underarm(U) 은 여유량 결과로 **고정**(실루엣이 안 건드림). 허리·밑단은 ease 폭 기준 독립 이동.
  //   프레임(C·S·g·p·widthOrig)을 **변환 전 한 번** 계산 → hem 후에도 목표점(Se·sideHemE)을 거리
  //   매칭으로 이동. outline 만 이동(construction=다트·waist 참고선 불변, 여유·실루엣은 옆선에만).
  // 옆허리 다트 c 의 c/2 반쪽(construction, group "side-waist-c", 선언 apexAt). 생산자 선언으로만 식별한다.
  function isSideWaistC(pr) { return !!(pr && pr.dart && pr.dart.group === "side-waist-c"); }
  // c 반쪽을 조각 변환에 맞춰 결정론적으로 옮긴다: apex(진동밑 끝)는 진동밑 이동량 dU, 두 다리 끝(허리 위)은
  //   옆선 허리점 이동량 dS 로 함께 평행 이동 → intake(다리 사이)·위상(apex=옆선 위끝, 한 다리=옆선∩허리) 보존.
  //   다리 attachment t 는 새 허리 root(C→S') 위 같은 물리점으로 다시 계산한다(C 불변).
  function moveSideWaistC(pr, dU, dS, C, S2) {
    var o = movePrimPoints(pr, []);   // 값 복제(edge·dart·boundary 승계)
    if (o.kind !== "line") return o;
    var apexKey = pr.dart.apexAt === "from" ? "from" : "to", legKey = apexKey === "from" ? "to" : "from";
    o[apexKey] = add(o[apexKey], dU);
    o[legKey] = add(o[legKey], dS);
    var at = o.dart && o.dart.attach;
    if (at && typeof at.t === "number") {
      var r = sub(S2, C), rr = dot(r, r);
      if (rr > EPS) at.t = dot(sub(o[legKey], C), r) / rr;
    }
    return o;
  }
  function shapePiece(piece, delta, waistOff, L, hemOff, curve) {
    var fr = pieceFrame(piece.outline);
    var C = fr.C, S = fr.S, g = fr.g, p = fr.p;
    var U = underarmPoint(piece.outline, S);
    var widthOrig = dot(sub(S, C), p);
    var outline = piece.outline.map(deepClone), construction = piece.construction.map(deepClone);
    // 1. 여유량(ease): U·S 를 delta·p (박스형 평행). 다트 불변.
    if (delta !== 0) { var dE = mul(p, delta); outline = outline.map(function (pr) { return movePrimPoints(pr, [{ pt: U, d: dE }, { pt: S, d: dE }]); }); }
    var Se = add(S, mul(p, delta));                              // 여유량 반영 waist-side
    var piece1 = { outline: outline, construction: construction };
    var sideHemE = null;
    // 2. 길이(hem): ease 폭 옆선에서 hem 내려감(transformPiece 가 Se 기준 side-ext·hem 생성)
    if (L > 0) { piece1 = transformPiece(piece1, L); sideHemE = add(add(C, mul(g, L)), mul(p, widthOrig + delta)); }  // ease 폭 hem-side
    var out2 = piece1.outline, con2 = piece1.construction;
    // 3. 허리 옆선 이동(허리 들어간 형=음수·안쪽). Se(=side-ext 위·side-seam 아래) 만 이동 → 허리 꺾임.
    //    construction 도 함께(hem 후 construction 으로 옮겨진 waist 참고선이 옆선을 따라오도록;
    //    다트는 Se 에서 멀어 불변).
    if (waistOff !== 0) { var mw = [{ pt: Se, d: mul(p, waistOff) }]; out2 = out2.map(function (pr) { return movePrimPoints(pr, mw); }); con2 = con2.map(function (pr) { return isSideWaistC(pr) ? pr : movePrimPoints(pr, mw); }); }
    // 4. 밑단 옆선 이동(A라인=양수·바깥). hem 이 있을 때만. ease 폭 기준이라 허리 이동과 독립.
    if (hemOff !== 0 && sideHemE) { var mh = [{ pt: sideHemE, d: mul(p, hemOff) }]; out2 = out2.map(function (pr) { return movePrimPoints(pr, mh); }); con2 = con2.map(function (pr) { return isSideWaistC(pr) ? pr : movePrimPoints(pr, mh); }); }
    // 5. 옆선 곡선화(curve>0, side-seam 2세그먼트=hem 있을 때). 세 점 통과·허리 접선 연속.
    if (curve > 0) out2 = curveSideSeam(out2, curve);
    // 6. (P0.3b 증분 1) 허리 root 가 중심→옆 방향으로 늘거나 줄면 허리다트 다리의 선언 t 만 같은 물리점에 맞춘다.
    //    이 함수가 계산한 C·S(원래)·S'(여유량+허리 이동 반영)만 쓴다 — 좌표 근접으로 다트/root 를 찾지 않는다.
    if (delta !== 0 || waistOff !== 0) remapWaistDartAttach(piece.outline, out2, con2, C, S, add(Se, mul(p, waistOff)));
    // 7. 옆허리 다트 c 반쪽: 진동밑 이동(여유량)·옆선 허리점 이동(여유량+허리 이동)에 맞춰 함께 이동. 소거·재배분 없음.
    if (delta !== 0 || waistOff !== 0) {
      var dU = mul(p, delta), S2 = add(Se, mul(p, waistOff)), dS = sub(S2, S);
      con2 = con2.map(function (pr) { return isSideWaistC(pr) ? moveSideWaistC(pr, dU, dS, C, S2) : pr; });
    }
    return { outline: out2, construction: con2 };
  }

  // ── 허리다트 attachment t 재매개변수화 ──
  // 허용: gen-0 앞 허리다트 a·b, 뒤 허리다트 d·e·f(접어재단 포함). 공유 옆 다트 c·dartMove 새 다트는 범위 밖.
  // 조건(하나라도 어긋나면 **갱신하지 않고 선언 유지** → seam-ready gate 가 misaligned 로 남긴다):
  //   · 원래·최종 허리 root 가 각각 **단일 직선** primitive 이고 선언 구간이 [0,1] 전체(방향 무관)
  //   · 원래 root t=0/1 점이 C/S, 최종 root t=0/1 점이 C/S' 와 일치(계산 허용치)
  //   · S→S' 이동이 C→S 직선과 같은 축
  //   · 새 t 가 [0,1] 안(다리가 새 옆 점을 넘어가지 않음)
  // 매핑: 원래 점 X = C + t(S−C) 를 유지하는 t' = (X−C)·(S'−C) / |S'−C|² (공선이라 정확).
  //   다트 ID 마다 붙어야 할 허리 root 가 정해져 있다 — ID·선언 root·이 조각의 허리 root 가 모두 같을 때만 갱신한다.
  var WAIST_DART_ROOT = { "front-waist-a": "front/waist", "front-waist-b": "front/waist",
    "back-waist-d": "back/waist", "back-waist-e": "back/waist", "back-waist-f": "back/waist" };
  var REMAP_EPS = 1e-6;   // 계산 허용치(cm·파라미터) — 봉제 허용오차 아님
  function rootLineOf(prims, root) {
    var hits = prims.filter(function (pr) { return pr && pr.boundary && pr.boundary.root === root; });
    if (hits.length !== 1) return null;
    var pr = hits[0], r = pr.boundary.ranges;
    if (pr.kind !== "line" || !Array.isArray(r) || r.length !== 1 || r[0][0] === r[0][1]) return null;
    if (Math.abs(Math.min(r[0][0], r[0][1])) > REMAP_EPS || Math.abs(Math.max(r[0][0], r[0][1]) - 1) > REMAP_EPS) return null;
    var at = function (t) { return add(pr.from, mul(sub(pr.to, pr.from), (t - r[0][0]) / (r[0][1] - r[0][0]))); };
    return { p0: at(0), p1: at(1) };
  }
  function remapWaistDartAttach(origOutline, finalOutline, finalConstruction, C, S, Snew) {
    var waist = origOutline.filter(function (pr) { return pr.edge === "waist"; });
    if (waist.length !== 1 || !waist[0].boundary || typeof waist[0].boundary.root !== "string") return;
    var root = waist[0].boundary.root;
    var near = function (a, b) { return len(sub(a, b)) <= REMAP_EPS; };
    var oldL = rootLineOf(origOutline, root), newL = rootLineOf(finalOutline.concat(finalConstruction), root);
    if (!oldL || !newL || !near(oldL.p0, C) || !near(oldL.p1, S) || !near(newL.p0, C) || !near(newL.p1, Snew)) return;
    var axis = sub(S, C), move = sub(Snew, S), wOld = len(axis), wNew2 = dot(sub(Snew, C), sub(Snew, C));
    if (wOld <= EPS || wNew2 <= EPS * EPS) return;
    // "연장·축소"는 C→S 방향 보존이다. S' 가 C 를 지나 반대편으로 뒤집히면 자동 갱신하지 않는다.
    if (dot(axis, sub(Snew, C)) <= REMAP_EPS) return;
    if (len(move) > REMAP_EPS && Math.abs(axis.x * move.y - axis.y * move.x) / (wOld * len(move)) > REMAP_EPS) return;   // 축 불일치
    finalConstruction.forEach(function (pr) {
      var d = pr && pr.dart, at = d && d.attach;
      if (!at || WAIST_DART_ROOT[d.id] !== root || at.root !== root || typeof at.t !== "number" || !isFinite(at.t)) return;
      var X = add(C, mul(axis, at.t));
      var t2 = dot(sub(X, C), sub(Snew, C)) / wNew2;
      if (t2 < -REMAP_EPS || t2 > 1 + REMAP_EPS) return;   // 새 옆 점을 넘어감 — 선언 유지
      var next = deepClone(at); next.t = t2;   // 값 복사 후 t 만 교체(다른 선언 키 보존)
      d.attach = next;
    });
  }

  function transformPiece(piece, L) {
    var outline = piece.outline, construction = piece.construction;
    var fr = pieceFrame(outline);
    var C = fr.C, S = fr.S, g = fr.g, p = fr.p;
    var SC = sub(S, C);
    // 5. offset / width
    var longitudinalOffset = dot(SC, g);
    var width = dot(SC, p);
    if (width <= EPS) fail("invalid-cross-grain-width", width);
    var sideExtLen = L - longitudinalOffset;
    if (sideExtLen <= EPS) fail("invalid-side-extension", sideExtLen);
    // 6. hem 점
    var centerHem = add(C, mul(g, L));
    var sideHem = add(centerHem, mul(p, width));
    // 9(우선). 교차: 신규 3선 vs 기존 outline **전체**(cubic·waist 포함). endpoint 예외는
    // 실제 topology 접점만 —
    //   center 연장 ↔ (기존 center | waist) : C 에서만 허용
    //   side  연장 ↔ (기존 side-seam | waist) : S 에서만 허용
    //   hem   ↔ waist(및 그 외) : 허용 접점 없음
    //   그 외 접촉·겹침·횡단 : extension-intersection
    // waist 를 통째로 빼지 않는다 — 굽은/분할된 waist 내부를 연장선·hem 이 재횡단하는
    // 경우를 놓칠 수 있다. cubic subdivision 꼭짓점은 실제 endpoint 가 아니므로 예외 금지.
    var TOUCH = 1e-4;
    var newSegs = [
      { a: C, b: centerHem, edge: "center" },      // center extension
      { a: S, b: sideHem, edge: "side-seam" },     // side extension
      { a: centerHem, b: sideHem, edge: "hem" }    // hem (예외 없음)
    ];
    function nearPt(q, w) { return w && Math.hypot(q.x - w.x, q.y - w.y) < TOUCH; }
    for (var oi = 0; oi < outline.length; oi++) {
      var EP = outline[oi];
      var eSegs = flattenPrim(EP);
      for (var k = 0; k < newSegs.length; k++) {
        var NS = newSegs[k];
        var allow = (NS.edge === "center" && (EP.edge === "center" || EP.edge === "waist")) ? C
          : (NS.edge === "side-seam" && (EP.edge === "side-seam" || EP.edge === "waist")) ? S : null;
        for (var m = 0; m < eSegs.length; m++) {
          var res = intersectSegs(NS.a, NS.b, eSegs[m][0], eSegs[m][1]);
          if (res.type === "none") continue;
          if (res.type === "point") {
            if (allow && nearPt(res.pt, allow)) continue;
            fail("extension-intersection", { edge: EP.edge || null, kind: EP.kind });
          } else { // overlap 범위 — 허용점으로 완전히 수축한 경우만 OK
            if (allow && nearPt(res.a, allow) && nearPt(res.b, allow)) continue;
            fail("extension-intersection", { edge: EP.edge || null, kind: EP.kind, overlap: true });
          }
        }
      }
    }
    // 7. 기존 waist outline → construction(원래 순서), 비-waist outline 은 순서 유지
    var waistPrims = [], keepOutline = [];
    outline.forEach(function (pr) { if (pr.edge === "waist") waistPrims.push(pr); else keepOutline.push(pr); });
    // 8. 신규 outline primitive (center-extension → hem → side-extension)
    var centerExt = { kind: "line", from: { x: C.x, y: C.y }, to: { x: centerHem.x, y: centerHem.y }, edge: "center" };
    var hem = { kind: "line", from: { x: centerHem.x, y: centerHem.y }, to: { x: sideHem.x, y: sideHem.y }, edge: "hem" };
    var sideExt = { kind: "line", from: { x: S.x, y: S.y }, to: { x: sideHem.x, y: sideHem.y }, edge: "side-seam" };
    // P0.3a: 이 변환이 새로 만든 경계 — root 접두어(piece)는 입력 center 의 선언값에서 읽는다(좌표 아님).
    var centerDecl = null; outline.forEach(function (pr) { if (pr.edge === "center" && pr.boundary && !centerDecl) centerDecl = pr.boundary.root; });
    if (centerDecl && hasBoundaryIds(outline)) {
      var pfx = centerDecl.slice(0, centerDecl.indexOf("/"));
      declareBoundary(centerExt, pfx + "/center-extension", 0, 1);   // 허리 → 밑단
      declareBoundary(hem, pfx + "/hem", 0, 1);                      // 중심 → 옆
      declareBoundary(sideExt, pfx + "/side-seam-extension", 0, 1);  // 허리 → 밑단
    }
    return {
      outline: keepOutline.concat([centerExt, hem, sideExt]),
      construction: construction.concat(waistPrims)
    };
  }

  // ── 네크라인(parametric) ──
  var num0 = function (v) { return (typeof v === "number" && isFinite(v)) ? v : 0; };
  var near2 = function (a, b) { return Math.hypot(a.x - b.x, a.y - b.y) < 0.02; };
  // 구조 모서리(SV2) — 네크라인·어깨가 될 수 없는 경계. SV3 봉제 의미(neckline/shoulder/
  // armhole)가 붙어도 아래 위상 탐색이 **기존과 동일한 세그먼트를 고르도록** 이 집합만 배제한다
  // (semantic 을 탐색 기준으로 승격하지 않는다 — 의미 추가로 탐색 결과가 바뀌면 안 된다).
  var STRUCT_EDGE = { center: 1, waist: 1, "side-seam": 1, hem: 1 };
  var isStructEdge = function (pr) { return !!STRUCT_EDGE[pr.edge]; };
  // outline 에서 목선 위상: FNP/BNP(center 목점=top) · neckline seg · SNP · shoulder 방향.
  function necklineInfo(outline) {
    var center = null; outline.forEach(function (pr) { if (pr.edge === "center") center = pr; });
    if (!center) fail("missing-required-edge", "center");
    var ce = endpts(center);
    var FNP = ce[0].y < ce[1].y ? ce[0] : ce[1];   // 목점 = y 작은 끝(위)
    var neckSeg = null, SNP = null;
    outline.forEach(function (pr) { if (isStructEdge(pr)) return; var e = endpts(pr); if (near2(e[0], FNP)) { neckSeg = pr; SNP = e[1]; } else if (near2(e[1], FNP)) { neckSeg = pr; SNP = e[0]; } });
    if (!neckSeg) fail("neckline-not-found");
    var shoulderTip = null, shoulderSeg = null;
    outline.forEach(function (pr) { if (isStructEdge(pr) || pr === neckSeg) return; var e = endpts(pr); if (near2(e[0], SNP)) { shoulderTip = e[1]; shoulderSeg = pr; } else if (near2(e[1], SNP)) { shoulderTip = e[0]; shoulderSeg = pr; } });
    if (!shoulderTip) fail("shoulder-not-found");
    return { FNP: FNP, neckSeg: neckSeg, SNP: SNP, shoulderDir: norm(sub(shoulderTip, SNP)), shoulderTip: shoulderTip, shoulderSeg: shoulderSeg };
  }
  // 옆목점에서 실제로 봉제되는 어깨선 방향(SNP' → 어깨 쪽 단위벡터) — 셔츠·라운드 뒤 목선 접선 연속(2026-12-15)용.
  //   ref "piece"       = 옆목점에 붙은 어깨 조각 그대로(프린세스 Ⓔ·Ⓕ: 어깨 다트가 이음선으로 들어가 중심판 어깨선이 이 선이다).
  //   ref "dart-closed" = 어깨 다트가 있으면 재단 기본 center-chord(seamAllowance.trueDart "chord")와 같은 순수 기하로 접어 정리한 선:
  //     SNP 쪽 다리에 맞춰 어깨끝 쪽을 다트 꼭짓점 기준으로 돌려 닫고, SNP' 에서 돌린 어깨끝까지 직선. 재단 설정은 읽지 않는다.
  //     다트가 없거나 양옆 변이 직선이 아니거나(재단도 chord 를 못 쓴다) 다트 각이 0·90° 이상이면 조각 그대로.
  function shoulderSeamDir(piece, info, SNPn, ref) {
    var plain = info.shoulderDir;
    if (ref !== "dart-closed") return plain;
    var legs = {}, ids = [];
    (piece.construction || []).forEach(function (sg) { if (sg.kind !== "line" || !sg.dart || sg.dart.boundary !== "shoulder" || !sg.dart.id) return; if (!legs[sg.dart.id]) { legs[sg.dart.id] = []; ids.push(sg.dart.id); } legs[sg.dart.id].push(sg); });
    var mA = info.shoulderTip, dart = null;
    ids.forEach(function (id) { var g = legs[id]; if (g.length !== 2 || dart) return; var m0 = dartMouthPt(g[0]), m1 = dartMouthPt(g[1]);
      if (near2(m0, mA)) dart = { apex: dartApexPt(g[0]), mB: m1 }; else if (near2(m1, mA)) dart = { apex: dartApexPt(g[1]), mB: m0 }; });
    if (!dart || !info.shoulderSeg || info.shoulderSeg.kind !== "line") return plain;
    var far = null;
    piece.outline.forEach(function (pr) { if (far || pr.kind !== "line" || pr === info.shoulderSeg || isStructEdge(pr)) return; if (near2(pr.from, dart.mB)) far = pr.to; else if (near2(pr.to, dart.mB)) far = pr.from; });
    if (!far) return plain;
    var dT = norm(sub(mA, dart.apex)), dU = norm(sub(dart.mB, dart.apex)), th = Math.atan2(dU.x * dT.y - dU.y * dT.x, dot(dU, dT));
    if (Math.abs(th) < 1e-6 || Math.abs(th) > Math.PI / 2) return plain;
    var v = sub(far, dart.apex), c = Math.cos(th), s = Math.sin(th), farClosed = add(dart.apex, { x: v.x * c - v.y * s, y: v.x * s + v.y * c });
    var d = norm(sub(farClosed, SNPn));
    return len(d) > 0 ? d : plain;
  }
  // 라운드넥: 목너비(SNP 를 shoulder 방향)·앞/뒤목 깊이(FNP 를 grain 아래) 이동 후, FNP'(수평 접선)→
  // SNP'(수직 접선) 사분타원 scoop 으로 네크라인 교체. center/shoulder 의 FNP/SNP 끝점도 함께 이동.
  // 원본 geometry outline 계약 {kind:"path",commands:[M,C]}.
  var _pathC = function (a, c1, c2, b) { return { kind: "path", commands: [{ type: "M", points: [{ x: a.x, y: a.y }] }, { type: "C", points: [{ x: c1.x, y: c1.y }, { x: c2.x, y: c2.y }, { x: b.x, y: b.y }] }] }; };
  var _line = function (a, b) { return { kind: "line", from: { x: a.x, y: a.y }, to: { x: b.x, y: b.y } }; };
  // 형태별 네크라인 세그먼트 + CF 접점(cfPt, center 끝점이 여기로 이동) 반환. g=아래 grain, p=cross(→side).
  //   공통(FNPn=CF 깊이, SNPn=목너비)은 이미 반영. 형태별 입력은 그 위에 추가.
  function buildNecklineShape(type, FNPn, SNPn, g, p, params, backTan) {
    var W = dot(sub(SNPn, FNPn), p), D = dot(sub(FNPn, SNPn), g);   // cross·down 거리
    var K = 0.5523;
    if (type === "v") {
      var vDepth = num0(params.vPointDepthCm);
      var vTip = add(FNPn, mul(g, vDepth));                        // 앞목 깊이에서 추가 하강한 V 꼭지
      return { cfPt: vTip, segs: [_line(vTip, SNPn)] };            // SNP'→V끝점 직선
    }
    if (type === "square") {
      var width = num0(params.squareWidthCm), r = num0(params.cornerRadiusCm);
      var corner = add(FNPn, mul(p, width));                       // 바닥-바깥 모서리
      var toSNP = sub(SNPn, corner), lenUp = len(toSNP), up = norm(toSNP);
      r = Math.max(0, Math.min(r, width, lenUp / 2));              // overshoot 방지
      var A = add(corner, mul(p, -r)), B = add(corner, mul(up, r));   // 모서리 라운드 시작/끝
      var segs = [];
      if (len(sub(FNPn, A)) > EPS) segs.push(_line(FNPn, A));      // 바닥 수평
      if (r > EPS) segs.push(_pathC(A, add(A, mul(p, r * K)), add(B, mul(sub(corner, B), K)), B));   // 라운드 모서리
      else segs.push(_line(A, B));
      if (len(sub(B, SNPn)) > EPS) segs.push(_line(B, SNPn));      // 옆 수직(→SNP')
      return { cfPt: FNPn, segs: segs };
    }
    if (type === "boat") {
      var caB = params.curveAmountNorm != null ? num0(params.curveAmountNorm) : 0.5;
      var mid = mul(add(FNPn, SNPn), 0.5), Q = add(mid, mul(g, caB * Math.abs(W) * 0.3));   // 얕은 하강 bow
      return { cfPt: FNPn, segs: [_pathC(FNPn, add(FNPn, mul(sub(Q, FNPn), 2 / 3)), add(SNPn, mul(sub(Q, SNPn), 2 / 3)), SNPn)] };
    }
    // round·shirt: 사분타원 scoop. FNP' 수평 접선 · SNP' 수직 접선. curveAmountNorm(0–1)이 K 스케일.
    //   ★ shirt(교재 셔츠 기본 목선)는 round scoop 을 **명시적으로** 재사용한다(우연한 fallthrough 아님).
    //   알 수 없는 type 은 조용히 round 가 되지 않고 실패한다(NECK_TYPES 게이트와 이 분기가 어긋나면 loud fail).
    if (type === "round" || type === "shirt" || type === "stand-f") {
      var caR = params.curveAmountNorm != null ? num0(params.curveAmountNorm) : 1;
      var kk = K * caR;
      // 뒤 셔츠·라운드(backTan): SNP' 핸들 = 앞 목선 접선의 연장 방향(봉제 어깨선 기준) · 길이 = 뒤깊이 D×curveAmountNorm(중심 높이를 넘지 않음).
      var c1 = add(FNPn, mul(p, kk * W)), c2 = backTan ? add(SNPn, mul(backTan, caR * D)) : add(SNPn, mul(g, kk * D));
      return { cfPt: FNPn, segs: [_pathC(FNPn, c1, c2, SNPn)] };
    }
    fail("unknown-neckline-type", type);
  }
  // 네크라인 적용: 공통(목너비·깊이) 이동 후 형태별 seg 로 네크라인 교체. center/shoulder 끝점 함께
  // 이동(FNP→cfPt, SNP→SNP'). construction(다트) 불변. 원본 geometry 불변(clone 작업본).
  //   ctx(선택) = { shoulderRef:"dart-closed"|"piece", frontAngleDeg } — 셔츠·라운드 뒤 목선의 옆목점 접선을 앞 목선 접선과 한 직선으로.
  //     앞: 반환 snpAngleDeg = 봉제 어깨선과 앞 목선 접선 사이 각. 뒤: 접선 = 봉제 어깨선에서 (180° − 앞 각)만큼 목 쪽으로 돈 방향.
  var TANGENT_CONT = { round: 1, shirt: 1, "stand-f": 1 };
  function applyNeckline(piece, side, type, params, ctx) {
    var neckW = num0(params.neckWidthCm), depth = num0(side === "front" ? params.frontDepthCm : params.backDepthCm);
    var fr = pieceFrame(piece.outline), g = fr.g, p = fr.p;
    var info = necklineInfo(piece.outline);
    var FNP = info.FNP, SNP = info.SNP;
    var SNPn = add(SNP, mul(info.shoulderDir, neckW));
    var FNPn = add(FNP, mul(g, depth));
    var backTan = null, snpAngleDeg = null;
    var caT = params.curveAmountNorm != null ? num0(params.curveAmountNorm) : 1;   // 0 이면 앞 SNP' 핸들이 없어 접선이 g 가 아니다 → 종전 형상
    if (TANGENT_CONT[type] && ctx && caT > 0) {
      var sd = shoulderSeamDir(piece, info, SNPn, ctx.shoulderRef);
      if (side === "front") snpAngleDeg = Math.acos(Math.max(-1, Math.min(1, dot(sd, g)))) * 180 / Math.PI;   // 앞 SNP' 접선 = g(수직 핸들)
      else if (typeof ctx.frontAngleDeg === "number" && isFinite(ctx.frontAngleDeg)) {
        var n = { x: -sd.y, y: sd.x }; if (dot(n, g) < 0) n = mul(n, -1);
        var th = (180 - ctx.frontAngleDeg) * Math.PI / 180;
        backTan = add(mul(sd, Math.cos(th)), mul(n, Math.sin(th)));
      }
    }
    var shape = buildNecklineShape(type, FNPn, SNPn, g, p, params, backTan);
    // SV3: 새로 만든 네크라인 span 은 이 함수가 "목선을 만든다"는 작업 의미를 알고 있으므로
    // neckline role 을 **명시적으로** 부여한다(좌표 추론 아님). 다세그먼트(스퀘어)도 전부 같은 role.
    shape.segs.forEach(function (s) { s.edge = "neckline"; });
    // P0.3a: parametric 목선은 이 함수가 만든 새 root 경계다. 세그먼트는 중심→SNP 순서로 생성되므로
    //   생산자가 root 구간을 명령 순서대로 균등 분할해 선언한다(입력에 identity 가 있을 때만).
    if (hasBoundaryIds(piece.outline)) shape.segs.forEach(function (s, k) { declareBoundary(s, side + "/neckline", k / shape.segs.length, (k + 1) / shape.segs.length); });
    var moves = [{ pt: FNP, d: sub(shape.cfPt, FNP) }, { pt: SNP, d: sub(SNPn, SNP) }];
    var outline = [];
    piece.outline.forEach(function (pr) { if (pr === info.neckSeg) shape.segs.forEach(function (s) { outline.push(s); }); else outline.push(movePrimPoints(pr, moves)); });
    // 네크라인 길이는 방금 만든 세그먼트를 바로 측정(순수). primitive 에 표식을 남기지 않는다 —
    // 남기면 boundary/designOutline 복제 시 파생 geometry 로 내부 표식이 누출된다.
    return { outline: outline, construction: piece.construction.map(function (pr) { return deepClone(pr); }), necklineLenCm: measureNeckline(shape.segs), necklineSegs: shape.segs, snpAngleDeg: snpAngleDeg };
  }
  // parametric 네크라인 세그먼트만(geometry 포맷, referenceGeometry 좌표)을 앞·뒤로 반환 — 증분 3
  // 세부 수정(→boundary patternLine 변환)이 소비. computeGeometry 와 같은 검증. 입력 불변.
  //   opts.shoulderRef = "dart-closed"(기본 — 어깨 다트 접어 정리한 봉제선) | "piece"(프린세스 Ⓔ·Ⓕ 중심판 어깨선).
  function necklineSegments(referenceGeometry, neckline, opts) {
    if (!validGeometry(referenceGeometry)) fail("invalid-geometry");
    if (!neckline || !NECK_TYPES[neckline.type]) return null;   // original/none = 세그먼트 없음
    var params = neckline.parameters || {};
    ["neckWidthCm", "frontDepthCm", "backDepthCm", "vPointDepthCm", "squareWidthCm", "cornerRadiusCm", "curveAmountNorm"].forEach(function (k) { var v = params[k]; if (v != null && (typeof v !== "number" || !isFinite(v))) fail("invalid-neckline-param", k); });
    var src = deepClone(referenceGeometry);
    var ref = opts && opts.shoulderRef === "piece" ? "piece" : "dart-closed";
    var fr = applyNeckline(src.front, "front", neckline.type, params, { shoulderRef: ref });
    return { front: fr.necklineSegs, back: applyNeckline(src.back, "back", neckline.type, params, { shoulderRef: ref, frontAngleDeg: fr.snpAngleDeg }).necklineSegs };
  }
  // buildNecklineShape 가 만든 네크라인 세그먼트의 봉제 호 길이(순수). flattenPrim(공용 adaptive
  // de Casteljau)으로 line·cubic 모두 측정.
  function measureNeckline(segs) {
    var total = 0;
    segs.forEach(function (pr) { flattenPrim(pr).forEach(function (e) { total += len(sub(e[1], e[0])); }); });
    return total;
  }
  // shirt = 교재 셔츠 칼라 기본 목선. buildNecklineShape 에서 v/square/boat 가 아니므로 **round 기본 분기**를
  //   그대로 타 round scoop 곡선을 재사용한다(사용자 확정). 형태는 round 와 동일하고, M 여유(앞·뒤 SNP +1cm,
  //   앞중심 FNP 1cm 내림)는 UI 프리셋이 기본값으로 채운다 — 타입은 셔츠 목선 identity/프리셋용.
  var NECK_TYPES = { round: 1, v: 1, square: 1, boat: 1, shirt: 1, "stand-f": 1 };

  // ── 허리 다트 재배분 ── 봉제 다트 a·b·d·e 만 대상.
  //   ★ 옆선 조임 c(locked)와 뒤중심 접어재단 f(onFold)는 **제외**한다.
  //     c 를 여기서 또 움직이면 `waistSideOffsetCm`(옆선 도구)과 손잡이가 둘이 되어 과결정이고,
  //     f 는 접힘선 위라 뒤중심 재단과 얽힌다. 실측으로 c 는 옆선과 함께 이동함을 확인했다.
  //   원형 비율(a:b:d:e)은 **균일 배율**로 유지한다 — 총량만 바꾸고 배분은 원형을 따른다.
  var DART_GAP = 0.05;   // 인접 다트 입 사이 최소 간격(cm)
  function isSewnWaistDart(seg) {
    var d = seg && seg.dart;
    return !!(d && d.boundary === "waist" && !d.locked && !d.onFold);
  }
  function dartMouthPt(seg) { return seg.dart.apexAt === "to" ? seg.from : seg.to; }
  function dartApexPt(seg) { return seg.dart.apexAt === "to" ? seg.to : seg.from; }
  // 같은 dartId 의 다리 2개를 묶는다(다리가 2개가 아닌 것은 대상에서 제외).
  function sewnWaistDartGroups(piece) {
    var m = {}, order = [];
    (piece.construction || []).forEach(function (seg) {
      if (!isSewnWaistDart(seg) || !seg.from || !seg.to) return;
      var id = seg.dart.id; if (!m[id]) { m[id] = []; order.push(id); }
      m[id].push(seg);
    });
    return order.map(function (id) { return { id: id, segs: m[id] }; })
      .filter(function (g) { return g.segs.length === 2; });
  }
  function sewnWaistDartTotal(piece) {
    return sewnWaistDartGroups(piece).reduce(function (t, g) {
      var a = dartMouthPt(g.segs[0]), b = dartMouthPt(g.segs[1]);
      return t + Math.hypot(b.x - a.x, b.y - a.y);
    }, 0);
  }
  // 허리선 위 **모든** 다트(봉제 + c + f)의 입 구간 [x0,x1] — 겹침 검사용.
  function waistMouthIntervals(piece) {
    var m = {}, order = [];
    (piece.construction || []).concat(piece.outline || []).forEach(function (seg) {
      var d = seg && seg.dart;
      if (!d || d.boundary !== "waist" || !seg.from || !seg.to) return;
      var id = d.id; if (!m[id]) { m[id] = []; order.push(id); }
      m[id].push(seg);
    });
    return order.map(function (id) {
      var segs = m[id], xs = [];
      segs.forEach(function (seg) { xs.push(dartMouthPt(seg).x); });
      if (segs.length === 1) xs.push(dartApexPt(segs[0]).x);   // 접어재단 반쪽: 접힘선까지가 입
      return { id: id, lo: Math.min.apply(null, xs), hi: Math.max.apply(null, xs) };
    });
  }
  // 허리선이 놓인 x 범위(중심↔옆선). hem 적용 후 waist 는 construction 에 있으므로 둘 다 본다.
  function waistSpanX(piece) {
    var xs = [];
    (piece.outline || []).concat(piece.construction || []).forEach(function (seg) {
      if (!seg || seg.edge !== "waist" || !seg.from || !seg.to) return;
      xs.push(seg.from.x, seg.to.x);
    });
    if (!xs.length) return null;
    return { lo: Math.min.apply(null, xs), hi: Math.max.apply(null, xs) };
  }
  // 다트 id 끝의 기호(front-waist-**a** → "a"). 교재가 쓰는 a·b·d·e 표식과 맞춘다.
  function dartSymbol(id) {
    var m = /(?:^|-)([a-z])$/.exec(String(id || ""));
    return m ? m[1] : null;
  }
  // 입 중점을 고정하고 두 다리 끝점을 배율로 벌린다/좁힌다. apex 는 불변.
  //   scaleOf(group) 가 다트마다 배율을 준다. **0 이면 그 다트를 아예 제거**한다 —
  //   폭 0 다트를 남기면 다리 두 개가 겹친 잔선이 되므로(교재 C 처럼 "없는" 다트는 없어야 한다).
  function scaleSewnWaistDarts(piece, scaleOf) {
    var drop = [];
    sewnWaistDartGroups(piece).forEach(function (g) {
      var s = scaleOf(g);
      if (!(s > 0)) { drop.push(g); return; }
      var a = dartMouthPt(g.segs[0]), b = dartMouthPt(g.segs[1]);
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      g.segs.forEach(function (seg) {
        var q = dartMouthPt(seg);
        q.x = mx + (q.x - mx) * s;
        q.y = my + (q.y - my) * s;
      });
    });
    if (drop.length) {
      var gone = {};
      drop.forEach(function (g) { g.segs.forEach(function (seg) { gone[seg.dart.id] = true; }); });
      piece.construction = (piece.construction || []).filter(function (seg) {
        return !(seg && seg.dart && gone[seg.dart.id]);
      });
    }
  }
  // 허리선이 차지하는 가로 폭(중심↔옆선). 허리선은 수평이라 x 범위 = 폭이고,
  //   이는 bodiceCheckpoint.girthMeasure 가 y=WL 에서 재는 외곽 폭과 같은 값이다(회귀로 잠금).
  function waistSpanWidth(piece) {
    var sp = waistSpanX(piece);
    return sp ? (sp.hi - sp.lo) : 0;
  }
  // 재배분 대상이 **아닌** 허리 조임의 합 — 옆선 c(locked)와 뒤중심 접어재단 f(onFold).
  //   f 는 다리가 하나라 접힘선(apex)까지가 반패턴 몫이다.
  function fixedWaistSuppression(piece) {
    var m = {}, order = [];
    (piece.construction || []).forEach(function (seg) {
      var d = seg && seg.dart;
      if (!d || d.boundary !== "waist" || !seg.from || !seg.to) return;
      if (!d.locked && !d.onFold) return;                 // 봉제 다트는 대상 아님
      var id = d.id; if (!m[id]) { m[id] = []; order.push(id); }
      m[id].push(seg);
    });
    return order.reduce(function (t, id) {
      var segs = m[id];
      if (segs.length === 1) return t + Math.abs(dartMouthPt(segs[0]).x - dartApexPt(segs[0]).x);
      return t + Math.abs(dartMouthPt(segs[0]).x - dartMouthPt(segs[1]).x);
    }, 0);
  }

  function checkWaistDarts(piece, who) {
    var span = waistSpanX(piece);
    var iv = waistMouthIntervals(piece).slice().sort(function (p, q) { return p.lo - q.lo; });
    for (var i = 0; i < iv.length; i++) {
      if (span && (iv[i].lo < span.lo - EPS || iv[i].hi > span.hi + EPS)) fail("waist-dart-out-of-range", who + "." + iv[i].id);
      if (i > 0 && iv[i].lo < iv[i - 1].hi + DART_GAP) fail("waist-dart-overlap", who + "." + iv[i - 1].id + "|" + iv[i].id);
    }
  }

  function computeGeometry(referenceGeometry, opts) {
    if (!validGeometry(referenceGeometry)) fail("invalid-geometry");
    var body = (opts && opts.body) || {};
    var L = body.hemExtensionBelowWaistCm; if (L == null) L = 0;       // 미지정 = 0(하위호환)
    var E = body.bustEaseCm; if (E == null) E = 0;
    var wOff = body.waistSideOffsetCm; if (wOff == null) wOff = 0;     // 허리 옆선 이동(음수=안쪽)
    var hOff = body.hemSideOffsetCm; if (hOff == null) hOff = 0;       // 밑단 옆선 이동(양수=바깥)
    var curve = body.sideSeamCurve; if (curve == null) curve = 0;     // 옆선 곡선화(0=직선, 0–1)
    var dartTot = body.waistDartTotalCm;                               // 봉제 허리다트(a·b·d·e) 합. 미지정=원형 그대로
    var waistTarget = body.targetFinishedWaistCm;                      // 목표 완성 허리(전체 둘레). 미지정=미사용
    var dartScales = body.waistDartScales;                             // 다트별 배분 {a,b,d,e} (1=원형, 0=미사용). 미지정=전부 1
    var dartExtra = body.waistDartExtraCm;                             // 다트별 폭 **절대 증가량**(cm) {a,b,d,e}. 배분(배율) 뒤에 더한다. 미지정=미사용 — 프린세스 Ⓕ(P.19 «다트 a + 1cm»)
    // 처리 방법 161「닫는다·벌린다」 — 다트를 닫아 밑단을 벌린다(플레어 라인 Ⓖ).
    //   `js/designFlare.js` 의 순수 연산에 위임한다. **호출 시점에 해석**하므로 로드 순서와 무관하고,
    //   미지정이면 그 모듈이 없어도 된다(이 파일 단독 하네스가 계속 돈다).
    var flare = body.flare;
    // 허리 이음선 Ⓜ(P.26) — 허리에서 몸판(upper)과 페플럼을 **별개 조각**으로 가른다. 조합 연산은
    //   `js/designWaistSeam.js`(순수)에 있고, 여기서는 **shape·다트 재배분이 끝난 뒤** 원자 호출만 한다.
    var waistSeam = body.waistSeam;
    // 입력 정규화 경계: 정확한 0(전부) 만 no-op. 길이·여유량 음수 실패. 옆선 오프셋은 부호 허용(안/밖).
    if (typeof L !== "number" || !isFinite(L) || L < 0) fail("invalid-body-length", L);
    if (typeof E !== "number" || !isFinite(E) || E < 0) fail("invalid-body-ease", E);
    if (typeof wOff !== "number" || !isFinite(wOff)) fail("invalid-body-side-offset", wOff);
    if (typeof hOff !== "number" || !isFinite(hOff)) fail("invalid-body-side-offset", hOff);
    if (typeof curve !== "number" || !isFinite(curve) || curve < 0 || curve > 1) fail("invalid-body-curve", curve);
    // 다트 총량은 **미지정(null/undefined)이 "원형 그대로"** 다 — 0 은 다트를 없애는 퇴화라 받지 않는다.
    var applyDarts = (dartTot != null);
    if (applyDarts && (typeof dartTot !== "number" || !isFinite(dartTot) || dartTot <= 0)) fail("invalid-waist-dart-total", dartTot);
    // 목표 완성 허리: 필요한 봉제 다트 총량을 **역산**한다. 다트량 직접 지정과 동시 사용은 과결정이라 거부.
    var applyTarget = (waistTarget != null);
    if (applyTarget && (typeof waistTarget !== "number" || !isFinite(waistTarget) || waistTarget <= 0)) fail("invalid-waist-target", waistTarget);
    if (applyTarget && applyDarts) fail("waist-overdetermined");
    // ★ 배분(waistDartScales)과 크기(총량/목표)는 **다른 축**이라 함께 써도 과결정이 아니다.
    //   scales 가 "어느 다트를 얼마나 쓰는가"(교재 C = a·e 만, D = d 만 ½)를 정하고,
    //   총량/목표는 그 배분을 유지한 채 전체 크기를 맞춘다.
    var applyFlare = (flare === true || (flare && typeof flare === "object"));
    if (flare != null && flare !== false && !applyFlare) fail("invalid-body-flare", flare);
    // 플레어 Ⓗ(P.21·P.163) — Ⓖ 에 «진동 가장 안쪽 → 밑단» 수직 절개를 하나 더 넣어 벌린다. 순수 연산은 `designFlare.slashSpread`(buttSpread 재사용). flare 가 전제.
    var flareSlash = body.flareSlash;
    var applySlash = (flareSlash === true);
    if (flareSlash != null && flareSlash !== false && !applySlash) fail("invalid-body-flare-slash", flareSlash);
    if (applySlash && !applyFlare) fail("flare-slash-needs-flare");
    // 목둘레 턱 Ⓘ(P.22·P.161) — 다트를 닫아 그 반동으로 목둘레 절개 2곳을 벌린다(`designFlare.neckTuck`). 플레어·이음선·요크·프린세스와 함께 쓰지 않는다(한 번에 한 가지 처리).
    // Ⓙ(P.23·P.162) = neckTuck:"J" — Ⓘ 에 앞·뒤 중심 평행 띠(폭 = 앞 목둘레 틈 합)를 더한다(`designFlare.centerBand`).
    var neckTuck = body.neckTuck, applyBand = (neckTuck === "J"), applyTuck = (neckTuck === true || applyBand);
    if (neckTuck != null && neckTuck !== false && !applyTuck) fail("invalid-body-neck-tuck", neckTuck);
    if (applyTuck && (applyFlare || waistSeam === true || body.yokeSeam || body.yokeGather || body.princess || body.peplumFlare || body.peplumCut)) fail("neck-tuck-conflict");
    // 목둘레 개더 Ⓚ(P.24·P.161) — 다트를 닫아 절개 **1곳**을 벌리고 그 틈을 개더로 줄인다(`designFlare.neckGather`). 턱(neckTuck)과는 별개 키·별개 메타 — 한 번에 한 가지 처리.
    var neckGatherP = body.neckGather, applyNeckGather = (neckGatherP === true);
    if (neckGatherP != null && neckGatherP !== false && !applyNeckGather) fail("invalid-body-neck-gather", neckGatherP);
    if (applyNeckGather && (applyTuck || applyFlare || waistSeam === true || body.yokeSeam || body.yokeGather || body.princess || body.peplumFlare || body.peplumCut)) fail("neck-gather-conflict");
    // 목둘레 개더 Ⓛ(P.25) — Ⓚ 방법 + 앞·뒤 중심 평행 띠(☒ = 총 개더 분량 − 쐐기 틈)(`designFlare.neckGatherBand`). Ⓚ(neckGather)와는 별개 키·별개 메타.
    var neckGatherBandP = body.neckGatherBand, applyGatherBand = (neckGatherBandP === true);
    if (neckGatherBandP != null && neckGatherBandP !== false && !applyGatherBand) fail("invalid-body-neck-gather-band", neckGatherBandP);
    if (applyGatherBand && (applyNeckGather || applyTuck || applyFlare || waistSeam === true || body.yokeSeam || body.yokeGather || body.princess || body.peplumFlare || body.peplumCut)) fail("neck-gather-band-conflict");
    var applySeam = (waistSeam === true);
    var peplumFlare = body.peplumFlare;   // Ⓝ(P.27) — 페플럼을 맞대면서 플레어 분량을 벌린다(158). waistSeam 이 전제.
    if (waistSeam != null && waistSeam !== false && !applySeam) fail("invalid-body-waist-seam", waistSeam);
    if (applySeam && applyFlare) fail("waist-seam-flare-conflict");
    var applyPeplumFlare = (peplumFlare === true);
    if (peplumFlare != null && peplumFlare !== false && !applyPeplumFlare) fail("invalid-body-peplum-flare", peplumFlare);
    if (applyPeplumFlare && !applySeam) fail("peplum-flare-needs-waist-seam");
    var peplumCut = body.peplumCut;   // Ⓞ(P.28·P.163) — 다트 없는 몸판의 페플럼을 WL 등분 수직 절개로 벌린다. waistSeam 이 전제.
    var applyPeplumCut = (peplumCut === true || peplumCut === "P");   // true = Ⓞ · "P" = Ⓟ(P.29, 이음선 WL−5)
    if (peplumCut != null && peplumCut !== false && !applyPeplumCut) fail("invalid-body-peplum-cut", peplumCut);
    if (applyPeplumCut && !applySeam) fail("peplum-cut-needs-waist-seam");
    if (applyPeplumCut && applyPeplumFlare) fail("peplum-cut-flare-conflict");
    // 요크 이음선 ① Ⓠ(P.30) — 다트 끝을 지나는 수평선으로 요크·몸판을 **별개 조각**으로 가른다(순수 연산은
    //   `js/designYokeSeam.js`). front/back 은 전체 몸판 그대로 두고 네 슬롯만 **추가**한다(소매·카라·체크포인트 무영향).
    var yokeSeam = body.yokeSeam;
    var applyYoke = (yokeSeam === true || yokeSeam === "S" || yokeSeam === "T" || yokeSeam === "U" || yokeSeam === "V");   // "S" = 요크 이음선 ② Ⓢ(P.32): BL−5 이음선 · 앞 꺾인 선 · 뒤 어깨 다트 보존 · 개더 = 이음선 길이×0.5 / "T" = Ⓣ(P.33): Ⓢ 요크 + 몸판 절개 벌림
    var yokeS = (yokeSeam === "S"), yokeT = (yokeSeam === "T"), yokeU = (yokeSeam === "U" || yokeSeam === "V");   // "V" = Ⓥ(P.35): Ⓤ + 뒤 띠 ∅×1 + 앞 총 개더 1.2● — 어깨 요크·몸판 슬롯은 Ⓤ 와 같다
       // "U" = 요크 이음선 ③ Ⓤ(P.34): 어깨 요크 한 장 · 앞 어깨 평행 이음선 · 앞 쐐기·뒤 중심 개더
    if (yokeSeam != null && yokeSeam !== false && !applyYoke) fail("invalid-body-yoke-seam", yokeSeam);
    var yokeGather = body.yokeGather;                    // Ⓡ(P.31): 이음선 아래 몸판 중심에 개더 띠 추가(요크 이음선 전제)
    var applyGather = (yokeGather === true);
    if (yokeGather != null && yokeGather !== false && !applyGather) fail("invalid-body-yoke-gather", yokeGather);
    if (yokeS && yokeGather === false) fail("yoke-seam-s-gather-implied");   // Ⓢ 의 개더 띠는 라인의 일부다(끌 수 없다)
    if (yokeT && yokeGather != null) fail("yoke-seam-t-no-gather");          // Ⓣ 는 개더 없이 절개로 벌린다
    if (yokeU && yokeGather != null) fail("yoke-seam-u-no-gather");          // Ⓤ 의 개더(앞 쐐기·뒤 중심 띠)는 라인의 일부다(끌 수도 켤 수도 없다)
    if (applyGather && !applyYoke) fail("yoke-gather-needs-yoke-seam");
    if (applyYoke && applySeam) fail("yoke-seam-waist-seam-conflict");
    if (applyYoke && applyFlare) fail("yoke-seam-flare-conflict");
    // 프린세스 라인 Ⓔ(P.18) — 앞·뒤를 중심·옆 조각으로 가른다(순수 연산은 `js/designPrincess.js`). front/back 은 전체 몸판 그대로 두고 네 슬롯만 추가한다.
    var princess = body.princess, applyPrincess = (princess === "E" || princess === "F");
    if (princess != null && princess !== false && !applyPrincess) fail("invalid-body-princess", princess);
    if (applyPrincess && (applySeam || applyYoke || applyFlare)) fail("princess-conflict");   // 허리 이음선·요크·플레어와 함께 쓸 수 없다(한 번에 한 가지 조각 분리)
    if (applySeam && !(L > 0)) fail("waist-seam-needs-hem");   // 밑단(엉덩이 길이)이 없으면 페플럼이 없다
    var applyScales = (dartScales != null);
    if (applyScales) {
      if (typeof dartScales !== "object" || Array.isArray(dartScales)) fail("invalid-waist-dart-scales", dartScales);
      Object.keys(dartScales).forEach(function (k) {
        if (!/^[a-z]$/.test(k)) fail("invalid-waist-dart-scales", k);
        var v = dartScales[k];
        if (typeof v !== "number" || !isFinite(v) || v < 0) fail("invalid-waist-dart-scales", k);
      });
    }
    var applyExtra = (dartExtra != null);
    if (applyExtra) {
      if (typeof dartExtra !== "object" || Array.isArray(dartExtra)) fail("invalid-waist-dart-extra", dartExtra);
      Object.keys(dartExtra).forEach(function (k) {
        if (!/^[a-z]$/.test(k)) fail("invalid-waist-dart-extra", k);
        var v = dartExtra[k];
        if (typeof v !== "number" || !isFinite(v) || v < 0) fail("invalid-waist-dart-extra", k);
      });
    }
    // 네크라인(parametric). mode==="manual" / type==="original" / 없음이면 미적용(원본 목선 유지).
    var neckline = (opts && opts.neckline) || null;
    var applyNeck = !!(neckline && neckline.mode === "parametric" && NECK_TYPES[neckline.type]);
    if (applyNeck) {
      var np = neckline.parameters || {};
      ["neckWidthCm", "frontDepthCm", "backDepthCm", "vPointDepthCm", "squareWidthCm", "cornerRadiusCm", "curveAmountNorm"].forEach(function (k) { var v = np[k]; if (v != null && (typeof v !== "number" || !isFinite(v))) fail("invalid-neckline-param", k); });
    }
    if (L === 0 && E === 0 && wOff === 0 && hOff === 0 && curve === 0 && !applyNeck && !applyDarts && !applyTarget && !applyScales && !applyExtra && !applyFlare && !applySeam) return deepClone(referenceGeometry);
    // referenceGeometry 를 clone 한 작업본에서만 변환(입력 불변·비누적).
    var delta = E / 4;   // 전체 가슴둘레 여유량 → 각 옆선 E/4 (앞반쪽 + 뒤반쪽, ×2측 = E)
    var src = deepClone(referenceGeometry);
    var front = src.front, back = src.back;
    // 순서: 네크라인(위, 원본에서) → 몸판 형상(아래). 서로 disjoint 라 순서 무관하지만 네크라인을
    // 먼저 해 pieceFrame(center/waist/side)이 hem 전 단일 center edge 에서 동작하게 한다.
    if (applyNeck) { var nref = applyPrincess ? "piece" : "dart-closed";   // 봉제 어깨선: 프린세스 = 중심판 어깨선 · 그 밖 = 어깨 다트 접어 정리한 선
      front = applyNeckline(front, "front", neckline.type, neckline.parameters || {}, { shoulderRef: nref });
      back = applyNeckline(back, "back", neckline.type, neckline.parameters || {}, { shoulderRef: nref, frontAngleDeg: front.snpAngleDeg }); }
    // 네크라인 길이(측정값)는 shapePiece(몸판 변형은 네크라인을 안 건드림) 전에 확보해 최종 piece 의
    // 스칼라 필드로 싣는다 — primitive 가 아니라 piece 레벨이라 boundary/designOutline 복제로 안 샌다.
    var fLen = front.necklineLenCm, bLen = back.necklineLenCm;
    var fPiece = shapePiece(front, delta, wOff, L, hOff, curve);
    var bPiece = shapePiece(back, delta, wOff, L, hOff, curve);
    if (fLen != null) fPiece.necklineLenCm = fLen;
    if (bLen != null) bPiece.necklineLenCm = bLen;
    // 허리 다트 재배분은 **마지막**. a·b·d·e 는 앞선 변환에서 움직이지 않으므로 순서 무관하지만,
    // 겹침·범위 검사를 최종 허리선(옆선 이동 반영) 위에서 해야 정확하다.
    // ① 배분: 다트마다 원형 대비 배율(0 이면 제거). 크기 조정보다 **먼저** 한다.
    if (applyScales) {
      var scaleOf = function (g) {
        var sym = dartSymbol(g.id);
        var v = (sym != null && Object.prototype.hasOwnProperty.call(dartScales, sym)) ? dartScales[sym] : 1;
        return v;
      };
      scaleSewnWaistDarts(fPiece, scaleOf); scaleSewnWaistDarts(bPiece, scaleOf);
    }
    // ①' 폭 증가(절대 cm): 배분 뒤의 현재 입 폭에 더한다(입 중점 고정 — 배율과 같은 방식). 적용한 다트의 전·후 폭을 메타로 남겨 체크포인트가 대조한다.
    var dartExtraMeta = null;
    if (applyExtra) {
      dartExtraMeta = { front: {}, back: {} };
      var widthOf = function (g) { var a = dartMouthPt(g.segs[0]), b = dartMouthPt(g.segs[1]); return Math.hypot(b.x - a.x, b.y - a.y); };
      [["front", fPiece], ["back", bPiece]].forEach(function (pr) {
        var before = {};
        sewnWaistDartGroups(pr[1]).forEach(function (g) { before[g.id] = widthOf(g); });
        scaleSewnWaistDarts(pr[1], function (g) {
          var sym = dartSymbol(g.id), ex = (sym != null && Object.prototype.hasOwnProperty.call(dartExtra, sym)) ? dartExtra[sym] : 0;
          return ex > 0 ? (before[g.id] + ex) / before[g.id] : 1;
        });
        sewnWaistDartGroups(pr[1]).forEach(function (g) {
          var sym = dartSymbol(g.id);
          if (sym != null && Object.prototype.hasOwnProperty.call(dartExtra, sym) && dartExtra[sym] > 0) dartExtraMeta[pr[0]][sym] = { id: g.id, beforeCm: before[g.id], extraCm: dartExtra[sym], afterCm: widthOf(g) };
        });
      });
    }
    // ② 크기: 남은 다트의 합을 총량/목표에 맞춘다(배분 비율은 유지).
    if (applyDarts || applyTarget) {
      var blockTotal = sewnWaistDartTotal(fPiece) + sewnWaistDartTotal(bPiece);
      if (!(blockTotal > EPS)) fail("no-sewn-waist-dart");
      var wantSewn = dartTot;
      if (applyTarget) {
        // 완성 허리 = (외곽반 − 조임합반) × 2.  조임합반 = 봉제 다트 + 고정 조임(c·f).
        //   ⇒ 필요한 봉제 다트 = 외곽반 − 목표/2 − 고정 조임
        var outlineHalf = waistSpanWidth(fPiece) + waistSpanWidth(bPiece);
        var fixedSupp = fixedWaistSuppression(fPiece) + fixedWaistSuppression(bPiece);
        wantSewn = outlineHalf - waistTarget / 2 - fixedSupp;
        // 목표가 너무 크면 다트를 없애도 닿지 않는다 — 지어내지 말고 정직하게 실패한다.
        if (!(wantSewn > EPS)) fail("target-waist-unreachable", waistTarget);
      }
      var sD = wantSewn / blockTotal;
      var uniform = function () { return sD; };
      scaleSewnWaistDarts(fPiece, uniform); scaleSewnWaistDarts(bPiece, uniform);
    }
    if (applyScales || applyExtra || applyDarts || applyTarget) {
      checkWaistDarts(fPiece, "front"); checkWaistDarts(bPiece, "back");
    }

    // ★ 플레어는 **맨 마지막**이다 — 여유량·길이·옆선·다트 배분이 끝난 형상에서 다트를 닫는다.
    //   실패는 그대로 올린다(부분 적용 금지). 봉제 허리다트가 남아 있으면 designFlare 가 거부하므로
    //   프리셋이 `waistDartScales` 0 을 함께 지정해야 한다(플레어가 그 조임을 대신한다).
    if (applyFlare) {
      var DF = (typeof window !== "undefined") && window.designFlare;
      if (!DF || typeof DF.closeDartSpread !== "function") fail("designFlare-missing");
      var fopts = (flare === true) ? {} : flare;
      [[fPiece, "front"], [bPiece, "back"]].forEach(function (pair) {
        var res, sres = null;
        try {
          var bustW = applySlash ? DF.bustWidthCm(pair[0]) : null;   // 벌리기 전(Ⓖ 이전) 가슴선 폭 ●
          res = DF.closeDartSpread(pair[0], fopts);
          if (applySlash) {
            if (typeof DF.slashSpread !== "function") fail("designFlare-missing");
            sres = DF.slashSpread({ outline: res.outline, construction: res.construction }, res, { bustWidthCm: bustW, hemExtraCm: hOff });
          }
        }
        catch (e) { fail("flare-failed", pair[1] + ": " + (e.reason || e.message)); }
        pair[0].outline = sres ? sres.outline : res.outline;
        pair[0].construction = sres ? sres.construction : res.construction;
        pair[0].flareCm = { spread: res.spreadCm, wedgeArea: res.wedgeAreaCm2,
                            dartAngleRad: res.dartAngleRad, residualSliverCm: res.residualSliverCm };
        if (sres) pair[0].flareCm.slash = sres.slash;   // Ⓗ 에만 — 없으면 Ⓖ 와 바이트 동일
      });
    }
    // ★ 목둘레 턱 Ⓘ — 플레어와 같은 자리(맨 마지막, 형상 확정 뒤). 실패는 그대로 올린다(부분 적용 금지).
    if (applyTuck) {
      var DFt = (typeof window !== "undefined") && window.designFlare;
      if (!DFt || typeof DFt.neckTuck !== "function") fail("designFlare-missing");
      [[fPiece, "front"], [bPiece, "back"]].forEach(function (pair) {
        var tr;
        try { tr = DFt.neckTuck({ outline: pair[0].outline, construction: pair[0].construction }); }
        catch (e) { fail("neck-tuck-failed", pair[1] + ": " + (e.reason || e.message)); }
        pair[0].outline = tr.outline;
        pair[0].construction = tr.construction;
        pair[0].neckTuck = tr.meta;   // Ⓘ 에만 — 없으면 다른 라인과 바이트 동일
        pair[0].necklineLenCm = tr.meta.neckLenCm;   // 봉제 목둘레 = 세 조각의 neckline 호 합(틈은 접혀 사라진다) — 계측·칼라가 한 조각만 재지 않게
      });
      // ★ Ⓙ — 목둘레를 벌린 뒤 중심에 평행 띠. 띠 폭 T = 앞 AH 다트를 닫아 벌어지는 목둘레 틈 합(앞·뒤 공통, 사용자 확정 2026-10-04 · 도해 «6»).
      if (applyBand) {
        if (typeof DFt.centerBand !== "function") fail("designFlare-missing");
        var bandW = 0;
        fPiece.neckTuck.cuts.forEach(function (c) { bandW += c.gapChordCm; });
        [[fPiece, "front"], [bPiece, "back"]].forEach(function (pair) {
          var br;
          try { br = DFt.centerBand({ outline: pair[0].outline, construction: pair[0].construction }, { widthCm: bandW }); }
          catch (e) { fail("neck-tuck-band-failed", pair[1] + ": " + (e.reason || e.message)); }
          pair[0].outline = br.outline;
          pair[0].construction = br.construction;
          pair[0].neckTuck.tuckDirection = "center";   // 턱은 중심 쪽으로 꺾는다(Ⓘ 는 바깥쪽) — 표시 전용
          pair[0].neckTuck.centerBand = br.meta;
        });
      }
    }
    // ★ 목둘레 개더 Ⓚ — 턱과 같은 자리(맨 마지막, 형상 확정 뒤). 실패는 그대로 올린다(부분 적용 금지).
    if (applyNeckGather) {
      var DFg = (typeof window !== "undefined") && window.designFlare;
      if (!DFg || typeof DFg.neckGather !== "function") fail("designFlare-missing");
      [[fPiece, "front"], [bPiece, "back"]].forEach(function (pair) {
        var gr, rule = DFg.NECK_GATHER[pair[1]];
        try { gr = DFg.neckGather({ outline: pair[0].outline, construction: pair[0].construction }, { cutArcCm: rule.cutArcCm, ratio: rule.ratio }); }
        catch (e) { fail("neck-gather-failed", pair[1] + ": " + (e.reason || e.message)); }
        pair[0].outline = gr.outline;
        pair[0].construction = gr.construction;
        pair[0].neckGather = gr.meta;   // Ⓚ 에만 — 없으면 다른 라인과 바이트 동일
        pair[0].necklineLenCm = gr.meta.gather.sewnNeckLenCm;   // 봉제 목둘레 = 개더로 줄인 뒤 길이 — 칼라가 이 길이에 붙는다
      });
    }
    // ★ 목둘레 개더 Ⓛ — Ⓚ 와 같은 자리. 실패는 그대로 올린다(부분 적용 금지).
    if (applyGatherBand) {
      var DFl = (typeof window !== "undefined") && window.designFlare;
      if (!DFl || typeof DFl.neckGatherBand !== "function") fail("designFlare-missing");
      [[fPiece, "front"], [bPiece, "back"]].forEach(function (pair) {
        var lr, rule = DFl.NECK_GATHER_BAND[pair[1]];
        try { lr = DFl.neckGatherBand({ outline: pair[0].outline, construction: pair[0].construction }, { cutArcCm: rule.cutArcCm, ratio: rule.ratio }); }
        catch (e) { fail("neck-gather-band-failed", pair[1] + ": " + (e.reason || e.message)); }
        pair[0].outline = lr.outline;
        pair[0].construction = lr.construction;
        pair[0].neckGatherBand = lr.meta;   // Ⓛ 에만 — 없으면 다른 라인과 바이트 동일
        pair[0].necklineLenCm = lr.meta.gather.sewnNeckLenCm;   // 봉제 목둘레 = 개더로 줄인 뒤 길이(= 원래 목둘레 호 합) — 칼라가 이 길이에 붙는다
      });
    }
    var outGeom = {
      front: fPiece, back: bPiece,
      shared: src.shared,   // 값·순서 유지(비대상)
      sleeve: src.sleeve
    };
    // ★ 허리 이음선은 **맨 마지막**: 여유량·길이·옆선·다트 배분이 끝난 형상을 허리에서 가른다.
    //   front/back 은 upper 의미를 유지(소매·카라가 그대로 소비). 실패는 그대로 올린다(부분 결과 없음).
    if (applySeam) {
      var DW = (typeof window !== "undefined") && window.designWaistSeam;
      if (!DW || typeof DW.split !== "function") fail("designWaistSeam-missing");
      var sp;
      try { sp = DW.split({ front: fPiece, back: bPiece }, applyPeplumFlare ? { peplumFlare: DW.PEPLUM_FLARE } : (applyPeplumCut ? { peplumCut: peplumCut === "P" ? DW.PEPLUM_CUT_P : DW.PEPLUM_CUT } : undefined)); }
      catch (e) { fail("waist-seam-failed", (e.reason || e.message) + (e.detail !== undefined ? " " + JSON.stringify(e.detail) : "")); }
      outGeom.front = sp.front; outGeom.back = sp.back;
      outGeom.frontPeplum = sp.frontPeplum; outGeom.backPeplum = sp.backPeplum;
      outGeom.waistSeam = sp.meta;
    }
    // ★ 요크 이음선도 맨 마지막(형상 확정 뒤). front/back 은 바이트 불변, 네 슬롯과 검산 메타만 추가한다.
    //   실패는 그대로 올린다(부분 결과 없음).
    if (applyYoke) {
      var DY = (typeof window !== "undefined") && window.designYokeSeam;
      if (!DY || typeof DY.split !== "function") fail("designYokeSeam-missing");
      var yk;
      try { yk = DY.split({ front: fPiece, back: bPiece }, yokeU ? { variant: yokeSeam, hemSideCm: 1 } : yokeT ? { variant: "T", hemSideCm: 2.5 } : yokeS ? { variant: "S", gather: true } : (applyGather ? { gather: true } : undefined)); }
      catch (e) { fail("yoke-seam-failed", (e.reason || e.message) + (e.detail !== undefined ? " " + JSON.stringify(e.detail) : "")); }
      if (yokeU) { outGeom.shoulderYoke = yk.shoulderYoke; outGeom.frontBody = yk.frontBody; outGeom.backBody = yk.backBody; }   // Ⓤ: 앞·뒤 요크는 어깨에서 맞대어 한 장(frontYoke/backYoke 키 없음)
      else {
        outGeom.frontYoke = yk.frontYoke; outGeom.frontBody = yk.frontBody;
        outGeom.backYoke = yk.backYoke; outGeom.backBody = yk.backBody;
      }
      outGeom.yokeSeam = yk.meta;
    }
    // ★ 프린세스 라인 Ⓔ 도 맨 마지막(형상 확정 뒤). front/back 은 바이트 불변, 네 슬롯과 검산 메타만 추가한다. 실패는 그대로 올린다(부분 결과 없음).
    if (applyPrincess) {
      var DP = (typeof window !== "undefined") && window.designPrincess;
      if (!DP || typeof DP.split !== "function") fail("designPrincess-missing");
      var pr;
      try { pr = DP.split({ front: fPiece, back: bPiece }, { variant: princess }); }
      catch (e) { fail("princess-failed", (e.reason || e.message) + (e.detail !== undefined ? " " + JSON.stringify(e.detail) : "")); }
      outGeom.frontCenter = pr.frontCenter; outGeom.frontSide = pr.frontSide;
      outGeom.backCenter = pr.backCenter; outGeom.backSide = pr.backSide;
      if (dartExtraMeta) pr.meta.waistDartExtra = dartExtraMeta;   // Ⓕ: 적용한 다트의 전·후 폭 — 체크포인트가 파라미터·출력 geometry 와 대조한다
      outGeom.princess = pr.meta;
    }
    return outGeom;
  }

  // 프린세스 Ⓔ·Ⓕ 를 **유효 외곽**(반영된 곡선 밑단 등 designOutline)에서 다시 자른다(2026-12-08). 순수·원자적.
  //   geometry = computeGeometry 결과(프린세스 조각 포함 — 파라미터 검증·다트 폭 메타는 거기서 끝났다). outlines = { front?: {outline: segs}, back?: {outline: segs} }.
  //   front/back 은 그대로 두고(바이트 불변), 외곽만 바꾼 입력으로 designPrincess.split 을 다시 돌려 네 조각·메타를 교체한다. 실패 = princess-failed(부분 결과 없음).
  function princessOnOutlines(geometry, outlines, variant) {
    if (!geometry || !geometry.front || !geometry.back || !geometry.princess) fail("princess-missing");
    var DP = (typeof window !== "undefined") && window.designPrincess, DJ = (typeof window !== "undefined") && window.designJoin;
    if (!DP || typeof DP.split !== "function") fail("designPrincess-missing");
    if (!DJ || typeof DJ.toGeomPrim !== "function") fail("designJoin-missing");
    var pieceOf = function (side) {
      var o = outlines && outlines[side] && outlines[side].outline;
      var base = deepClone(geometry[side]);
      if (Array.isArray(o) && o.length) base.outline = o.map(function (sg) { return DJ.toGeomPrim(sg); });
      return base;
    };
    var pr;
    try { pr = DP.split({ front: pieceOf("front"), back: pieceOf("back") }, { variant: variant }); }
    catch (e) { fail("princess-failed", (e.reason || e.message) + (e.detail !== undefined ? " " + JSON.stringify(e.detail) : "")); }
    var out = deepClone(geometry);
    out.frontCenter = pr.frontCenter; out.frontSide = pr.frontSide; out.backCenter = pr.backCenter; out.backSide = pr.backSide;
    if (geometry.princess.waistDartExtra) pr.meta.waistDartExtra = deepClone(geometry.princess.waistDartExtra);
    out.princess = pr.meta;
    return out;
  }

  window.designBodice = Object.freeze({ computeGeometry: computeGeometry, princessOnOutlines: princessOnOutlines, sewnWaistDartTotal: sewnWaistDartTotal, measureNeckline: measureNeckline, necklineSegments: necklineSegments });
})();
