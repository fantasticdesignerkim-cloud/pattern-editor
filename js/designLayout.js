// ══════════════════════════════════════════════
// js/designLayout.js — Design 화면의 "작업 배치"(piece layout)만 담당.
//
// 형상(geometry)은 절대 움직이지 않는다. **앞판/뒤판/소매** 각각의 표시 offset(cm)을
// project.working.layout.{front,back,sleeve} 에 두고, render 가 SVG transform 으로만 적용한다.
// reference 와 working 에 같은 offset 을 적용해 회색/남색이 항상 함께 이동한다.
//
// 배치 규칙:
//  · 초기 배치 = 뒤판 → 앞판 → 소매 순 **가로**(원형 화면과 같은 좌우 순서), 피스 사이 **실제 봉제선
//    (outline) 간격 10cm**. 앞판은 **가슴선(U=side-seam 비허리 끝, SIDE_TOP) 높이를 뒤판과 일치**,
//    소매는 뒤판 세로 중심에 맞춘다. 초기 진입·배치 초기화가 같은 규칙, 몸판 중앙은 카메라만.
//  · 앞판/뒤판/소매를 각각 드래그하면 그 피스만 "manual" → 이후 자동 배치에서 안 움직인다.
//  · shared(허리다트 c 다리)는 **앞판 offset 을 따른다**(앞·뒤가 벌어져도 붙일 곳은 하나).
//  · fit = 세 피스 union 중심을 viewport 중심에 두는 카메라(형상·layout 불변).
//
// 계약:
//  - sourceBlock/baseSource/referenceGeometry/working.geometry(좌표) 불변.
//  - 저장·autosave 연결 0. reload 시 working(=layout) 소멸 → 기본 배치 복귀.
//  - 순수 함수(bboxOf/outlineBBoxOf/autoLayout)는 DOM/view 미접근 → 하네스로 검증.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  const GAP = 10;              // 피스 사이 실제 봉제선(outline) 간격(도안 cm)
  const FIT_MARGIN = 24;       // fit 안전 여백(px)
  const DESIGN_MIN_Z = 0.1;    // design 자동 fit 최소 zoom(휠·핀치 하한과 동일)
  const COLLAR_MIN_FIT_Z = 0.32; // 카라를 소매 오른쪽에 뒀을 때 union fit zoom 이 이보다 작으면 아래 행으로 reflow
  const PIECES = ["front", "back", "sleeve"];
  // 각 배치 피스가 포함하는 geometry 키. shared 는 앞판을 따른다.
  //   허리 이음선 Ⓜ 의 페플럼(frontPeplum/backPeplum)은 **그 짝(앞/뒤판)의 offset 을 따른다** — 별도 드래그 조각이
  //   아니라 한 벌로 움직이고, 겹치지 않도록 표시만 허리 아래로 내린다(아래 peplumDrop). 형상 좌표는 불변.
  const PIECE_KEYS = {
    front: ["front", "shared", "frontPeplum", "frontYoke", "frontBody", "frontCenter", "frontSide"],
    back: ["back", "backPeplum", "backYoke", "backBody", "shoulderYoke", "backCenter", "backSide"],   // Ⓤ 어깨 요크 한 장은 좌표계가 뒤(back) 쪽이라 뒤 피스가 호스트다
    sleeve: ["sleeve"],
    body: ["front", "back", "shared", "frontPeplum", "backPeplum", "frontYoke", "frontBody", "backYoke", "backBody", "shoulderYoke", "frontCenter", "frontSide", "backCenter", "backSide"]   // 하위호환(앞+뒤 묶음)
  };
  //   요크 이음선 Ⓠ: 요크가 있으면 **전체 앞/뒤판은 표시하지 않는다**(요크+몸판이 대신 그려진다) → bbox 에서도 뺀다.
  //   hit rect 는 여전히 앞/뒤 피스 하나(요크 ∪ 내려 그린 몸판)이고 좌표(geometry)는 불변이다.
  const YOKE_HOST_OF = { front: "frontYoke", shared: "frontYoke", back: "backYoke" };
  //   Ⓤ(P.34): 요크가 한 장(`shoulderYoke`)이면 앞·뒤 전체판이 그 한 장을 호스트로 삼아 숨고, 앞·뒤 몸판은 그 아래로 내려 그린다.
  //   프린세스 Ⓔ(P.18): 중심·옆 조각 네 장이 있으면 전체 앞/뒤판은 그리지 않는다(조각이 그 자리를 그대로 대신한다 — 좌표 불변, 표시 내림 없음).
  const princessMode = (geometry) => !!(geometry && geometry.frontCenter && geometry.frontSide && geometry.backCenter && geometry.backSide);
  const yokeHosted = (geometry, pc) => (!!YOKE_HOST_OF[pc] && !!(geometry[YOKE_HOST_OF[pc]] || geometry.shoulderYoke)) || (princessMode(geometry) && (pc === "front" || pc === "shared" || pc === "back"));
  const PEPLUM_GAP = 3;        // 몸판(upper) 아래 끝과 페플럼 위 끝 사이 표시 간격(도안 cm)
  //   요크 모드에서는 **몸판이 요크 아래로** 내려간다(호스트 = 요크): 요크 아래 끝 + PEPLUM_GAP 아래에 몸판 위 끝.
  const PEPLUM_OF = { frontPeplum: "front", backPeplum: "back", frontBody: "frontYoke", backBody: "backYoke" };   // 조각 → 위쪽 짝

  // ── 순수 기하 ──
  function pointsOfPrim(p, out) {
    if (p.kind === "line") { out.push(p.from, p.to); return; }
    if (p.kind === "cubic") { out.push(p.from, p.c1, p.c2, p.to); return; }   // 카라 원호(cubic) bbox
    p.commands.forEach(c => c.points.forEach(q => out.push(q)));
  }
  // ── 순수: 페플럼 표시 내림(dy). 허리 이음선 적용 시 upper(허리 위 몸판)의 아래 끝 + PEPLUM_GAP 아래에
  //   페플럼 위 끝이 오도록 **표시만** 내린다(upper 는 허리 옆 끝이 회전으로 조금 내려가 페플럼과 겹칠 수
  //   있다). geometry 좌표는 안 움직이고, 결정론(같은 geometry → 같은 dy)이다.
  function peplumDrop(geometry, peplumKey) {
    const host = (geometry && geometry.shoulderYoke && (peplumKey === "frontBody" || peplumKey === "backBody")) ? "shoulderYoke" : PEPLUM_OF[peplumKey];
    const up = geometry && geometry[host], pp = geometry && geometry[peplumKey];
    if (!up || !pp || !Array.isArray(up.outline) || !Array.isArray(pp.outline)) return 0;
    const u = [], q = [];
    up.outline.forEach(p => pointsOfPrim(p, u)); pp.outline.forEach(p => pointsOfPrim(p, q));
    if (!u.length || !q.length) return 0;
    const upMaxY = Math.max.apply(null, u.map(t => t.y)), ppMinY = Math.min.apply(null, q.map(t => t.y));
    return upMaxY + PEPLUM_GAP - ppMinY;
  }
  // 표시용 페플럼 사본(y 를 peplumDrop 만큼 내림). 입력 불변. 없으면 null.
  function peplumDisplayPiece(geometry, peplumKey) {
    const pp = geometry && geometry[peplumKey]; if (!pp) return null;
    const dy = peplumDrop(geometry, peplumKey);
    const mv = (pt) => ({ x: pt.x, y: pt.y + dy });
    const sh = (prim) => {
      const q = JSON.parse(JSON.stringify(prim));
      ["from", "to", "c1", "c2"].forEach(k => { if (q[k]) q[k] = mv(q[k]); });
      if (q.commands) q.commands.forEach(c => { c.points = c.points.map(mv); });
      return q;
    };
    return { outline: (pp.outline || []).map(sh), construction: (pp.construction || []).map(sh) };
  }
  // 요크 이음선 Ⓠ 제작 정보(표시 전용, 순수): 조각명 넷 + 이음선 안내. 표시 좌표(몸판은 내려 그림)이며 geometry 불변.
  //   요크가 없으면 null. 교재에 없는 수치는 만들지 않는다 — 조각명과 «이음선» 글자뿐이다.
  function yokeLabelsU(geometry) {
    const ptsOf = (b) => { const pts = []; (b.outline || []).forEach(p => pointsOfPrim(p, pts)); return pts; };
    const mid = (pts) => { const xs = pts.map(q => q.x), ys = pts.map(q => q.y); return { x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 }; };
    const fb = peplumDisplayPiece(geometry, "frontBody"), bb = peplumDisplayPiece(geometry, "backBody");
    const labels = [
      { key: "shoulderYoke", text: "어깨 요크", piece: "back", at: mid(ptsOf(geometry.shoulderYoke)) },
      { key: "frontBody", text: "앞몸판", piece: "front", at: mid(ptsOf(fb)) },
      { key: "backBody", text: "뒤몸판", piece: "back", at: mid(ptsOf(bb)) }
    ];
    const seams = (geometry.shoulderYoke.outline || []).filter(p => p.edge === "yoke-seam" && p.kind === "line")
      .map((seg, i) => ({ key: "shoulderYoke" + i, piece: "back", text: "이음선", at: { x: (seg.from.x + seg.to.x) / 2, y: (seg.from.y + seg.to.y) / 2 } }));
    const ys = geometry.yokeSeam || {}, gathers = [];
    const gb = ys.back && ys.back.gather;
    if (gb) gathers.push({ key: "backBody", piece: "back", text: "개더 +" + (Math.round(gb.addedCm * 10) / 10) + "cm", addedCm: gb.addedCm, at: { x: (gb.centerX + gb.newCenterX) / 2, y: Math.min.apply(null, ptsOf(bb).map(q => q.y)) } });
    const gf = ys.front && ys.front.gather, sp = ys.front && ys.front.seamPoints;
    if (gf && sp) {
      const dy = peplumDrop(geometry, "frontBody");
      const r1 = (v) => Math.round(v * 10) / 10, sv = ys.front.spread;   // Ⓥ: 총 개더 = 쐐기 + 평행 벌림(수직 절개) — 라벨은 총량과 두 몫을 함께 보인다
      gathers.push({ key: "frontBody", piece: "front", text: sv ? "개더 +" + r1(gf.addedCm) + "cm(쐐기 " + r1(gf.wedgeCm) + " + 벌림 " + r1(gf.spreadSeamCm) + ")" : "개더 +" + r1(gf.addedCm) + "cm(쐐기)", addedCm: gf.addedCm,
        at: sv ? { x: (sv.cutTopMoved.x + sv.cutTopRotated.x) / 2, y: (sv.cutTopMoved.y + sv.cutTopRotated.y) / 2 + dy }
               : { x: (sp.cutTop.x + sp.cutTopRotated.x) / 2, y: (sp.cutTop.y + sp.cutTopRotated.y) / 2 + dy } });
    }
    return { labels, seams, gathers };
  }
  function yokeLabels(geometry) {
    if (geometry && geometry.shoulderYoke && geometry.frontBody && geometry.backBody) return yokeLabelsU(geometry);
    if (!geometry || !geometry.frontYoke || !geometry.frontBody || !geometry.backYoke || !geometry.backBody) return null;
    const defs = [["frontYoke", "앞요크", "front"], ["frontBody", "앞몸판", "front"], ["backYoke", "뒤요크", "back"], ["backBody", "뒤몸판", "back"]];
    const disp = (k) => PEPLUM_OF[k] ? peplumDisplayPiece(geometry, k) : geometry[k];
    const labels = defs.map(([key, text, piece]) => {
      const b = disp(key), pts = []; (b.outline || []).forEach(p => pointsOfPrim(p, pts));
      const xs = pts.map(q => q.x), ys = pts.map(q => q.y);
      return { key, text, piece, at: { x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 } };
    });
    const seams = [["frontYoke", "front"], ["backYoke", "back"]].map(([key, piece]) => {
      const seg = (geometry[key].outline || []).filter(p => p.edge === "yoke-seam" && p.kind === "line")[0];
      return seg ? { key, piece, text: "이음선", at: { x: (seg.from.x + seg.to.x) / 2, y: (seg.from.y + seg.to.y) / 2 } } : null;
    }).filter(Boolean);
    // Ⓡ 개더 띠(있을 때만): 이음선 아래 몸판 중심 쪽 띠의 구간 중앙(표시 좌표)과 분량. 분량은 geometry.yokeSeam 메타의 값이며
    //   체크포인트가 독립 재계산으로 검증한다. 없으면 키를 만들지 않는다(Ⓠ 출력 불변).
    const gathers = [["frontBody", "front"], ["backBody", "back"]].map(([key, piece]) => {
      const gm = geometry.yokeSeam && geometry.yokeSeam[piece] && geometry.yokeSeam[piece].gather;
      if (!gm) return null;
      const b = disp(key), pts = []; (b.outline || []).forEach(p => pointsOfPrim(p, pts));
      const minY = Math.min.apply(null, pts.map(q => q.y));
      return { key, piece, text: "개더 +" + (Math.round(gm.addedCm * 10) / 10) + "cm", addedCm: gm.addedCm, at: { x: (gm.centerX + gm.newCenterX) / 2, y: minY } };
    }).filter(Boolean);
    return gathers.length ? { labels, seams, gathers } : { labels, seams };
  }
  // 프린세스 Ⓔ 제작 정보(표시 전용, 순수): 조각명 넷 + 이음선 글자 + 핵심 수치(닫는 각·어깨 시작점·허리 다트). 좌표는 geometry 그대로(표시 내림 없음).
  //   수치는 geometry.princess 메타의 값이며 체크포인트가 독립 재계산으로 검증한다. 프린세스가 아니면 null.
  function princessLabels(geometry) {
    if (!princessMode(geometry)) return null;
    const pm = geometry.princess || {}, fm = pm.front, bm = pm.back, r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10;
    const ptsOf = (b) => { const pts = []; (b.outline || []).forEach(p => pointsOfPrim(p, pts)); return pts; };
    const mid = (pts) => { const xs = pts.map(q => q.x), ys = pts.map(q => q.y); return { x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 }; };
    const defs = [["frontCenter", "앞 중심", "front"], ["frontSide", "앞 옆", "front"], ["backCenter", "뒤 중심", "back"], ["backSide", "뒤 옆", "back"]];
    const labels = defs.map(([key, text, piece]) => ({ key, text, piece, at: mid(ptsOf(geometry[key])) }));
    const seams = [["frontCenter", "front"], ["backCenter", "back"]].map(([key, piece]) => {
      const ls = (geometry[key].outline || []).filter(p => p.edge === "princess-seam" && p.kind === "line");
      if (!ls.length) return null;
      const seg = ls.reduce((a, b) => (Math.hypot(b.to.x - b.from.x, b.to.y - b.from.y) > Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y) ? b : a));
      return { key, piece, text: "이음선", at: { x: (seg.from.x + seg.to.x) / 2, y: (seg.from.y + seg.to.y) / 2 } };
    }).filter(Boolean);
    const notes = [];
    if (fm) {
      notes.push({ key: "frontAh", piece: "front", at: fm.seamPoints.bp, text: t("note.design-layout.front-ah", { deg: r2(fm.closedDart.angleDeg) }) });
      notes.push({ key: "frontShoulder", piece: "front", at: fm.seamPoints.shoulder, text: t("note.design-layout.front-shoulder", { pct: Math.round(fm.shoulderRatio * 100), cm: r1(fm.shoulderFromNpCm) }) });
      notes.push({ key: "frontWaist", piece: "front", at: fm.seamPoints.waistApex, text: pm.waistDartExtra && pm.waistDartExtra.front && pm.waistDartExtra.front.a ? t("note.design-layout.front-waist-extra", { cm: r2(fm.waistDart.widthCm), extra: r2(pm.waistDartExtra.front.a.extraCm) }) : t("note.design-layout.front-waist", { cm: r2(fm.waistDart.widthCm) }) });
    }
    if (bm) {
      notes.push({ key: "backDart", piece: "back", at: bm.seamPoints.shoulderApex, text: t("note.design-layout.back-dart", { cm: r1(bm.absorbedDart.mouthWidthCm) }) });
      notes.push({ key: "backWaist", piece: "back", at: bm.seamPoints.waistApex, text: pm.waistDartExtra && pm.waistDartExtra.back && pm.waistDartExtra.back.e ? t("note.design-layout.back-waist-extra", { cm: r2(bm.waistDart.widthCm), extra: r2(pm.waistDartExtra.back.e.extraCm) }) : t("note.design-layout.back-waist", { cm: r2(bm.waistDart.widthCm) }) });
    }
    return { labels, seams, notes };
  }
  function bboxFromKeys(geometry, keys, roles) {
    const pts = [];
    keys.forEach(pc => {
      if (yokeHosted(geometry, pc)) return;   // 요크 모드: 전체 앞/뒤판은 그리지 않는다
      const b = PEPLUM_OF[pc] ? peplumDisplayPiece(geometry, pc) : geometry[pc]; if (!b) return;
      roles.forEach(rl => (b[rl] || []).forEach(p => pointsOfPrim(p, pts)));
    });
    if (pts.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(q => { if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x; if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y; });
    return { minX, minY, maxX, maxY };
  }
  // outline+construction bbox(fit·hit rect 용).
  function bboxOf(geometry, which) {
    if (!geometry) return null;
    return bboxFromKeys(geometry, PIECE_KEYS[which] || PIECE_KEYS.body, ["outline", "construction"]);
  }
  // outline 만 bbox(피스 사이 실제 봉제선 간격·세로 중심 계산용).
  function outlineBBoxOf(geometry, which) {
    if (!geometry) return null;
    return bboxFromKeys(geometry, PIECE_KEYS[which] || PIECE_KEYS.body, ["outline"]);
  }
  // ── 카라(collarDraft.standGeometry): working.geometry 밖 별도 조각이라 전용 bbox·배치 ──
  function bboxOfStand(standGeometry) {
    if (!standGeometry) return null;
    const pts = [];
    ["outline", "construction"].forEach(rl => (standGeometry[rl] || []).forEach(p => pointsOfPrim(p, pts)));
    if (pts.length === 0) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    pts.forEach(q => { if (q.x < minX) minX = q.x; if (q.x > maxX) maxX = q.x; if (q.y < minY) minY = q.y; if (q.y > maxY) maxY = q.y; });
    return { minX, minY, maxX, maxY };
  }
  // 카라 auto offset(순수). "right" = 소매(bs) 오른쪽 GAP·세로중심 정렬 / "below" = bs 아래 GAP·가로중심 정렬.
  function collarAutoOffset(bs, cbb, place) {
    if (!bs || !cbb) return { dx: 0, dy: 0 };
    if (place === "below") return { dx: (bs.minX + bs.maxX) / 2 - (cbb.minX + cbb.maxX) / 2, dy: (bs.maxY + GAP) - cbb.minY };
    return { dx: (bs.maxX + GAP) - cbb.minX, dy: (bs.minY + bs.maxY) / 2 - (cbb.minY + cbb.maxY) / 2 };
  }
  function collarStandGeom(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.standGeometry && Array.isArray(cd.standGeometry.outline) && cd.standGeometry.outline.length) ? cd.standGeometry : null;
  }
  // 카라 조각 로컬 bbox = 스탠드 ∪ 본체(C2). 배치·fit 이 본체까지 포함하도록.
  function collarLocalBBox(project) {
    const cd = project && project.working && project.working.collarDraft; if (!cd) return null;
    let u = collarStandGeom(project) ? bboxOfStand(collarStandGeom(project)) : null;
    const merge = (g) => { if (!g || !Array.isArray(g.outline) || !g.outline.length) return; const bb = bboxOfStand(g); if (!bb) return; u = u ? { minX: Math.min(u.minX, bb.minX), minY: Math.min(u.minY, bb.minY), maxX: Math.max(u.maxX, bb.maxX), maxY: Math.max(u.maxY, bb.maxY) } : bb; };
    merge(cd.body && cd.body.geometry);
    merge(cd.onePiece && cd.onePiece.geometry);   // 한 장 셔츠 칼라(family 2)
    merge(cd.openCollar && cd.openCollar.geometry); // 오픈 칼라(family 2, 몸판 연동 L)
    merge(cd.tip && cd.tip.geometry);               // 윙 칼라 칼라 끝(family 3, Q)
    merge(cd.joined && cd.joined.geometry);         // 밴드+위 칼라 한 장(family 3, R)
    merge(cd.flat && cd.flat.geometry);             // 플랫 칼라(family 4, S)
    merge(cd.sailor && cd.sailor.geometry);         // 세일러 칼라(family 5, U)
    merge(cd.bow && cd.bow.geometry);               // 보 칼라(family 6, X·Y·Z)
    merge(cd.frill && cd.frill.geometry);           // 프릴 칼라(family 7, a·b·c)
    merge(cd.hood && cd.hood.geometry);             // 후드(family 8, d)
    merge(cd.tailored && cd.tailored.geometry);     // 테일러드 칼라(family 9, h·i)
    merge(cd.shawl && cd.shawl.geometry);           // 숄 칼라(family 10, j·k)
    merge(cd.standalone && cd.standalone.geometry); // 단독 스탠드 칼라(family 1)
    return u;
  }

  // ── 순수: 가슴선 anchor U(=SIDE_TOP, 진동밑점) — 의미 모서리 topology 로만 식별 ──
  // 명시 edge "side-seam" outline primitive 들을 on-curve 끝점으로 잇는 체인의 두 끝 중,
  // waist(outline·construction 어디든 — hem 연장 후 waist 는 construction) 또는 hem 끝점에 닿지 않는
  // 끝이 U 다. 좌표 근접은 체인 연결(JOIN_TOL)에만 쓰고, bbox·배열 순서로 추측하지 않는다.
  // 정확히 하나가 아니면 null(모호) — 호출부가 legacy 세로중심 정렬로 폴백한다.
  const JOIN_TOL = 0.02;   // designBodice 와 같은 드리프트 허용(원본 ~0.0004cm)
  function primEnds(p) {
    if (p.kind === "line" || p.kind === "cubic") return [p.from, p.to];
    if (p.kind === "path" && Array.isArray(p.commands) && p.commands.length) {
      const first = p.commands[0].points[0], lc = p.commands[p.commands.length - 1];
      return [first, lc.points[lc.points.length - 1]];
    }
    return [];
  }
  function sideSeamUnderarm(geometry, piece) {
    const b = geometry && geometry[piece]; if (!b || !Array.isArray(b.outline)) return null;
    const near = (a, c) => Math.hypot(a.x - c.x, a.y - c.y) < JOIN_TOL;
    const nodes = [];   // { pt, deg }
    b.outline.forEach(pr => {
      if (pr.edge !== "side-seam") return;
      primEnds(pr).forEach(q => { const n = nodes.find(m => near(m.pt, q)); if (n) n.deg++; else nodes.push({ pt: q, deg: 1 }); });
    });
    const ends = nodes.filter(n => n.deg === 1).map(n => n.pt);
    if (ends.length !== 2) return null;
    const stops = [];   // waist·hem 끝점(역할 무관)
    ["outline", "construction"].forEach(rl => (b[rl] || []).forEach(pr => {
      if (pr.edge === "waist" || pr.edge === "hem") primEnds(pr).forEach(q => stops.push(q));
    }));
    if (!nodes.some(n => stops.some(q => near(n.pt, q)))) return null;   // S(side∩waist/hem) 없음 → 모호
    const us = ends.filter(e => !stops.some(q => near(e, q)));
    return us.length === 1 ? { x: us[0].x, y: us[0].y } : null;
  }

  // ── 순수: 뒤판 → 앞판 → 소매 가로 배치 offset. 실제 봉제선 간격 GAP. ──
  // 표시 순서(왼쪽→오른쪽) = 뒤판 → 앞판 → 소매(원형 화면과 같은 좌우 순서). 뒤판이 앵커(자연 위치),
  //   다음 피스는 직전 표시 피스 오른쪽 GAP. 없는 피스는 offset 0 으로 건너뛴다.
  // 세로: **앞판은 가슴선 정렬** — front U.y + front.dy == back U.y + back.dy (U = sideSeamUnderarm).
  //   U 를 식별할 수 없을 때만(legacy/모호) 앵커 세로중심 정렬로 폴백. 소매는 앵커(뒤판) 세로중심 정렬.
  const DISPLAY_ORDER = ["back", "front", "sleeve"];
  // extents(선택): 피스별 표시 범위(몸판 좌표 bbox) — 소매 Ⓡ 처럼 피스 밖으로 나오는 표시 레이어가 있을 때만 넘긴다.
  //   가로 간격만 그 범위로 잡고(세로 정렬은 outline 기준 그대로), 없으면 결과가 이전과 완전히 같다(A–Q 배치 보존).
  function autoLayout(geometry, extents) {
    const f = outlineBBoxOf(geometry, "front");
    if (!f) return null;
    const out = { front: { dx: 0, dy: 0 }, back: { dx: 0, dy: 0 }, sleeve: { dx: 0, dy: 0 } };
    let prevMaxX = null, cy = null, anchor = null;
    DISPLAY_ORDER.forEach(k => {
      const ob = outlineBBoxOf(geometry, k); if (!ob) return;
      const bb = extents && extents[k] ? unionBB(ob, extents[k]) : ob;
      const bcy = (ob.minY + ob.maxY) / 2;
      if (prevMaxX === null) { anchor = k; cy = bcy; prevMaxX = bb.maxX; return; }   // 앵커(자연 위치)
      let dy = cy - bcy;
      if (k === "front" && anchor === "back") {
        const uB = sideSeamUnderarm(geometry, "back"), uF = sideSeamUnderarm(geometry, "front");
        if (uB && uF) dy = (uB.y + out.back.dy) - uF.y;   // 가슴선(BL) 정렬
      }
      if (k === "sleeve" && extents && extents.sleeveBelow) return;   // 아래 줄 배치(아래)
      out[k] = { dx: (prevMaxX + GAP) - bb.minX, dy };
      prevMaxX = bb.maxX + out[k].dx;
    });
    // extents.sleeveBelow(소매 Ⓡ 한 장 소매 — 가로로 넓다): 소매를 앞뒤 몸판 아래 줄 가운데에 둔다(몸판 표시 범위 아래 2×GAP — 조각 이름 글자 자리).
    const sb = extents && extents.sleeveBelow ? outlineBBoxOf(geometry, "sleeve") : null;
    if (sb) {
      let minX = Infinity, maxX = -Infinity, maxY = -Infinity;
      ["back", "front"].forEach(k => { const ob = outlineBBoxOf(geometry, k); if (!ob) return; const e = extents[k] ? unionBB(ob, extents[k]) : ob;
        minX = Math.min(minX, e.minX + out[k].dx); maxX = Math.max(maxX, e.maxX + out[k].dx); maxY = Math.max(maxY, e.maxY + out[k].dy); });
      out.sleeve = { dx: (minX + maxX) / 2 - (sb.minX + sb.maxX) / 2, dy: maxY + 2 * GAP - sb.minY };
    }
    return out;
  }

  // ── layout 기본값·정규화(구형 {body,sleeve,sleevePlacement} 마이그레이션 포함) ──
  function defaultLayout() {
    return {
      front: { dx: 0, dy: 0 }, back: { dx: 0, dy: 0 }, sleeve: { dx: 0, dy: 0 }, collar: { dx: 0, dy: 0 },
      placement: { front: "auto", back: "auto", sleeve: "auto", collar: "auto" }
    };
  }
  function ensureLayout(project) {
    if (!project || !project.working) return defaultLayout();
    let L = project.working.layout;
    if (!L) { L = project.working.layout = defaultLayout(); return L; }
    if (L.body && !L.front) L.front = L.body;                        // 구형 body → 앞판 앵커
    PIECES.forEach(k => { if (!L[k] || typeof L[k].dx !== "number") L[k] = { dx: 0, dy: 0 }; });
    if (!L.collar || typeof L.collar.dx !== "number") L.collar = { dx: 0, dy: 0 };   // 카라(별도 조각)
    if (!L.placement || typeof L.placement !== "object") {
      const slv = (typeof L.sleevePlacement === "string") ? L.sleevePlacement : "auto";
      L.placement = { front: "auto", back: "auto", sleeve: slv, collar: "auto" };
    } else {
      PIECES.forEach(k => { if (typeof L.placement[k] !== "string") L.placement[k] = "auto"; });
      if (typeof L.placement.collar !== "string") L.placement.collar = "auto";
    }
    return L;
  }

  // 피스 밖 표시 레이어 범위(소매 Ⓡ 돌먼 파생 몸판·제도선·비교 상자 — sleeveAnnotation). 없으면 null → 기존 배치·fit 그대로.
  function displayExtents(p) {
    const SA = window.sleeveAnnotation;
    const ext = SA && typeof SA.dolmanExtents === "function" ? SA.dolmanExtents(p) : null;
    const cb = cuffDisplayBBox(p); if (!cb) return ext;
    // 소매 Ⓐ 커프스(P.91 · 소맷부리 아래 별도 조각, 소매 좌표): fit·가로 간격용 표시 범위에만 합친다(hit bbox·geometry 불변).
    const out = Object.assign({}, ext || {}); out.sleeve = unionBB(out.sleeve || outlineBBoxOf(p.working.geometry, "sleeve"), cb); return out;
  }
  // 소매 Ⓐ 커프스 표시 bbox(소매 좌표) — 커프스가 없으면 null(기존 배치·fit 그대로).
  function cuffDisplayBBox(p) {
    const sa = p && p.working && p.working.sleeveA, DCF = window.designCuff;
    if (!sa || !sa.cuff || sa.blocked || !DCF || !p.working.geometry) return null;
    return DCF.displayBBox(p.working.geometry.sleeve, sa.cuff);
  }
  // ── DOM/view 연동 ──
  function currentProject() { return (window.designWorkflow && window.designWorkflow.current()) || null; }
  function inDesign() { return typeof window.isDesignStageActive === "function" && window.isDesignStageActive() && !!currentProject(); }

  function offBBox(bb, off) {
    return bb ? { minX: bb.minX + off.dx, minY: bb.minY + off.dy, maxX: bb.maxX + off.dx, maxY: bb.maxY + off.dy } : null;
  }
  function unionOf(geometry, L, keys) {
    let u = null;
    keys.forEach(k => {
      const bb = offBBox(bboxOf(geometry, k), L[k]); if (!bb) return;
      if (!u) u = { minX: bb.minX, minY: bb.minY, maxX: bb.maxX, maxY: bb.maxY };
      else { if (bb.minX < u.minX) u.minX = bb.minX; if (bb.minY < u.minY) u.minY = bb.minY; if (bb.maxX > u.maxX) u.maxX = bb.maxX; if (bb.maxY > u.maxY) u.maxY = bb.maxY; }
    });
    return u;
  }
  function viewportWH() {
    const r = svg.getBoundingClientRect();
    return { W: r.width || svg.clientWidth || 900, H: r.height || svg.clientHeight || 700 };
  }
  function unionBB(a, b) {
    if (!a) return b; if (!b) return a;
    return { minX: Math.min(a.minX, b.minX), minY: Math.min(a.minY, b.minY), maxX: Math.max(a.maxX, b.maxX), maxY: Math.max(a.maxY, b.maxY) };
  }
  // 앞판+뒤판+소매 표시 outline union(카라 배치의 기준 = 소매 오른쪽 GAP).
  function bsOutlineUnion(geometry, L) {
    let u = null;
    PIECES.forEach(k => { u = unionBB(u, offBBox(outlineBBoxOf(geometry, k), L[k])); });
    return u;
  }
  // 표시된 카라 bbox(offset 반영, 스탠드∪본체). 카라 geometry 없으면 null.
  function collarDispBBox(p, L) {
    const cbb = collarLocalBBox(p); if (!cbb) return null;
    return offBBox(cbb, L.collar || { dx: 0, dy: 0 });
  }
  // union bbox → fit zoom(fitUnion 과 동일 공식). reflow 판정·fit 공용.
  function fitZoomForUnion(u) {
    if (!u) return 1;
    const halfW = (u.maxX - u.minX) / 2, halfH = (u.maxY - u.minY) / 2, wh = viewportWH();
    const hz = (halfW * SC > 0) ? (wh.W / 2 - FIT_MARGIN) / (halfW * SC) : Infinity;
    const vz = (halfH * SC > 0) ? (wh.H / 2 - FIT_MARGIN) / (halfH * SC) : Infinity;
    let z = Math.min(hz, vz, 1); if (!(z > 0)) z = 1; return Math.max(z, DESIGN_MIN_Z);
  }

  // placement==="auto" 인 피스만 autoLayout 결과로 갱신(manual 은 유지). no render.
  function refreshAutoLayout() {
    const p = currentProject(); if (!p) return;
    const L = ensureLayout(p);
    const auto = autoLayout(p.working.geometry, displayExtents(p)); if (!auto) return;
    PIECES.forEach(k => { if (L.placement[k] === "auto") L[k] = { dx: auto[k].dx, dy: auto[k].dy }; });
    // 카라(별도 조각, 스탠드∪본체): 우선 소매 오른쪽 GAP. 그 배치로 union fit 이 작아지면 아래 행 reflow.
    const cbb = collarLocalBBox(p);
    if (cbb && L.placement.collar === "auto") {
      let bs = bsOutlineUnion(p.working.geometry, L);
      const cuffBB = cuffDisplayBBox(p); if (cuffBB) bs = unionBB(bs, offBBox(cuffBB, L.sleeve));   // 커프스 조각 아래로 카라가 겹치지 않게
      if (bs && cbb) {
        let off = collarAutoOffset(bs, cbb, "right");
        const dispRight = { minX: cbb.minX + off.dx, minY: cbb.minY + off.dy, maxX: cbb.maxX + off.dx, maxY: cbb.maxY + off.dy };
        if (fitZoomForUnion(unionBB(bs, dispRight)) < COLLAR_MIN_FIT_Z) off = collarAutoOffset(bs, cbb, "below");
        L.collar = off;
      }
    }
  }

  // 소매 제작 정보(표시 전용, window.sleeveAnnotationOverhang — ui.js)가 켜져 있으면 설명(제목·치수·리더선)이 소매 bbox 밖으로 나오는 px 여백을 fit 에 포함한다.
  //   여백은 화면 px 이고 fit zoom 에 따라 달라지므로 zoom ↔ 여백을 몇 번 반복해 수렴시킨다. 훅이 없거나 토글 OFF/모델 없음이면 u 그대로(기존 fit 회귀 보존).
  function withSleeveOverhang(u, geometry, L) {
    const hook = window.sleeveAnnotationOverhang; if (typeof hook !== "function" || !u) return u;
    const sb = unionOf(geometry, L, ["sleeve"]); if (!sb) return u;
    let cur = u;
    for (let i = 0; i < 4; i++) {
      const s = SC * fitZoomForUnion(cur), oh = hook(s); if (!oh) return u;
      cur = unionBB(u, { minX: sb.minX - oh.left / s, maxX: sb.maxX + oh.right / s, minY: sb.minY - oh.top / s, maxY: sb.maxY + oh.bottom / s });
    }
    return cur;
  }

  // 세 피스 + 카라 union 중심을 viewport 중심에 두는 카메라 fit(형상·layout 불변). no render.
  function fitUnion() {
    const p = currentProject(); if (!p) return;
    const L = ensureLayout(p);
    let u = unionBB(unionOf(p.working.geometry, L, PIECES), collarDispBBox(p, L)); if (!u) return;
    const ext = displayExtents(p);
    if (ext) PIECES.forEach(k => { if (ext[k]) u = unionBB(u, offBBox(ext[k], L[k])); });
    u = withSleeveOverhang(u, p.working.geometry, L);
    const uCx = (u.minX + u.maxX) / 2, uCy = (u.minY + u.maxY) / 2;
    const { W, H } = viewportWH();
    const z = fitZoomForUnion(u);
    view.z = z; view.x = W / 2 - MX - uCx * SC * z; view.y = H / 2 - MY - uCy * SC * z;
    syncViewVars();
  }

  // 카메라를 앞판+뒤판 union 중심으로(형상·layout 불변). no render.
  function centerCameraOnBody() {
    const p = currentProject(); if (!p) return;
    const L = ensureLayout(p);
    const u = unionOf(p.working.geometry, L, ["front", "back"]); if (!u) return;
    const cx = (u.minX + u.maxX) / 2, cy = (u.minY + u.maxY) / 2;
    const { W, H } = viewportWH();
    view.x = W / 2 - MX - cx * SC * viewZ; view.y = H / 2 - MY - cy * SC * viewZ;
    syncViewVars();
  }

  // ── 공개 액션(각자 render 로 마무리) ──
  function enterDesign() {            // design 최초/재진입: auto 피스 배치 + union fit
    _userArranged = false;
    refreshAutoLayout(); fitUnion();
    if (typeof render === "function") render();
  }
  function centerBody() {            // "몸판 중앙": 현재 zoom 유지, 카메라만 앞+뒤 중심으로
    _userArranged = false;
    centerCameraOnBody();
    if (typeof render === "function") render();
  }
  function placeSleeveRight() {      // "소매 오른쪽": 소매를 auto 로 되돌려 앞판 오른쪽 재배치 + fit
    const p = currentProject(); if (!p) return;
    const L = ensureLayout(p);
    _userArranged = false;
    L.placement.sleeve = "auto";
    refreshAutoLayout(); fitUnion();
    if (typeof render === "function") render();
  }
  function resetLayout() {           // "배치 초기화": 세 피스 전부 auto 재배치 + 기준 축척 + fit
    const p = currentProject(); if (!p) return;
    const L = ensureLayout(p);
    _userArranged = false;
    L.placement = { front: "auto", back: "auto", sleeve: "auto" };
    refreshAutoLayout();
    Object.assign(view, { SC: 11, MX: 80, MY: 100 });
    syncViewVars(); fitUnion();
    if (typeof render === "function") render();
  }
  function resetViewForDesign() {    // 화면 초기화(design): 기준 축척 + union fit(배치 offset 유지)
    _userArranged = false;
    Object.assign(view, { SC: 11, MX: 80, MY: 100 });
    syncViewVars(); fitUnion();
    if (typeof render === "function") render();
  }
  // 엉덩이 길이 적용 직후(ui.js 호출, render 는 호출부): auto 피스만 재배치+fit, manual 유지.
  function afterBodyLength() {
    const p = currentProject(); if (!p) return;
    refreshAutoLayout(); fitUnion();
  }
  // 카라 적용/제거 직후(ui.js 호출, render 는 호출부): 카라 auto 배치(소매 오른쪽/reflow) + fit.
  function afterCollar() {
    const p = currentProject(); if (!p) return;
    refreshAutoLayout(); fitUnion();
  }

  // ── 드래그: 앞판/뒤판/소매 각각 투명 hit rect 만 잡는다. Space+drag 는 pan 우선 ──
  let drag = null, spaceHeld = false, _userArranged = false, _resizeRaf = null;
  // 도구 우선순위 게이트: 배치 드래그는 **선 도구가 off 일 때만** 허용한다.
  //   designLineTool.mode==="draw"  → 선 그리기만 / "select" → 선·anchor·handle 편집만 / "off" → 배치 드래그.
  // 이벤트 등록 순서나 CSS pointer-events 에 의존하지 않는 강한 게이트(선 그리기까지 막지 않음).
  function layoutDragAllowed() {
    return !window.designLineTool || window.designLineTool.getMode() === "off";
  }
  // 진행 중인 배치 드래그 취소: 좌표 변경 없이 상태·pointer capture 만 정리(모드 전환 시 호출).
  function cancelLayoutDrag() {
    if (!drag) return;
    try { if (drag.pointerId != null && svg.releasePointerCapture) svg.releasePointerCapture(drag.pointerId); } catch (_) {}
    drag = null;
  }
  function initDrag() {
    window.addEventListener("resize", () => {
      if (_resizeRaf) return;
      _resizeRaf = requestAnimationFrame(() => {
        _resizeRaf = null;
        if (!inDesign() || _userArranged) return;
        fitUnion();
        if (typeof render === "function") render();
      });
    });
    document.addEventListener("keydown", e => { if (e.code === "Space") spaceHeld = true; });
    document.addEventListener("keyup", e => { if (e.code === "Space") spaceHeld = false; });
    // 창 전환·탭 숨김에서 keyup 을 못 받아 Space 가 눌린 채 남으면 복귀 후 조각 드래그가 먹통 → 해제(2026-11-11).
    window.addEventListener("blur", () => { spaceHeld = false; });
    document.addEventListener("visibilitychange", () => { if (document.hidden) spaceHeld = false; });
    // 두 번째 손가락(핀치·두 손가락 팬) = 진행 중 조각 배치 드래그를 시작 자리로 되돌리고 끝낸다.
    if (window.canvasPan) window.canvasPan.onMultiTouch(() => {
      if (!drag) return; const p = currentProject();
      if (p) { const L = ensureLayout(p); L[drag.piece].dx = drag.dx0; L[drag.piece].dy = drag.dy0; if (drag.place0 !== undefined) L.placement[drag.piece] = drag.place0; }
      cancelLayoutDrag(); if (typeof render === "function") render();
    });
    svg.addEventListener("pointerdown", e => {
      if (e.button !== 0 || spaceHeld || !inDesign()) return;
      if (!layoutDragAllowed()) return;   // ★ 선 도구가 off 일 때만 배치 드래그 시작(강한 게이트)
      const hit = e.target && e.target.closest && e.target.closest(".design-layout-hit");
      if (!hit) return;
      const piece = hit.getAttribute("data-layout-piece");
      const p = currentProject(); if (!p || PIECES.indexOf(piece) < 0) return;
      const L = ensureLayout(p);
      drag = { piece, pointerId: e.pointerId, x: e.clientX, y: e.clientY, dx0: L[piece].dx, dy0: L[piece].dy, place0: L.placement ? L.placement[piece] : undefined };
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      e.stopPropagation();
    });
    svg.addEventListener("pointermove", e => {
      if (!drag) return;
      if (!layoutDragAllowed()) { cancelLayoutDrag(); return; }   // 드래그 중 도구가 켜지면 즉시 취소(layout 불변)
      const p = currentProject(); if (!p) { drag = null; return; }
      const scale = SC * viewZ; if (!(scale > 0)) return;
      const L = ensureLayout(p);
      L[drag.piece].dx = drag.dx0 + (e.clientX - drag.x) / scale;   // px → cm
      L[drag.piece].dy = drag.dy0 + (e.clientY - drag.y) / scale;
      L.placement[drag.piece] = "manual";                          // 이후 auto 이동 금지
      _userArranged = true;                                        // 리사이즈 자동 재중앙 금지
      if (typeof render === "function") render();
    });
    const end = () => { drag = null; };
    svg.addEventListener("pointerup", end);
    svg.addEventListener("pointercancel", end);
  }

  if (typeof svg !== "undefined" && svg) initDrag();

  window.designLayout = Object.freeze({
    // 순수(harness)
    bboxOf, outlineBBoxOf, autoLayout, displayExtents, cuffDisplayBBox, peplumDrop, peplumDisplayPiece, yokeLabels, princessLabels, sideSeamUnderarm, ensureLayout, bboxOfStand, collarAutoOffset,
    // DOM 연동
    enterDesign, centerBody, placeSleeveRight, resetLayout, refreshAutoLayout, afterBodyLength, afterCollar, resetViewForDesign,
    cancelLayoutDrag   // 모드 전환 시 진행 중 배치 드래그 취소(designLineTool.setMode 에서 호출)
  });
})();
