// ── 렌더 ──────────────────────────────────────
// 봉제 형상 소유권 표식: 생성 지점이 의미를 알 때만 부여한다(좌표/DOM 순서 추측 금지).
// piece ∈ {front, back, shared, sleeve}, role ∈ {outline, construction}.
// edge(선택): 의미 모서리(center/waist/side-seam). front/back outline 에만 부여한다.
function _tagGeom(el, piece, role, edge){
  if (el && el.setAttribute){
    el.setAttribute("data-piece", piece);
    el.setAttribute("data-geometry-role", role);
    if (edge) el.setAttribute("data-edge", edge);
  }
  return el;
}

// ★ P0.3a: 봉제 경계 안정 identity 를 **생산 지점에서 선언**한다(좌표·DOM 순서 추론 없음).
//   data-boundary-root   : root 경계 ID("front/neckline" 등, 의미를 아는 생산자가 정한다)
//   data-boundary-ranges : 이 요소가 그리는 **명령마다** root 위 구간 "from,to"를 ';' 로 나열
//                          (line = 1개, path = C 명령 수). 값의 순서는 명령의 그리기 방향을 따른다.
function _tagBoundary(el, root, ranges){
  if (!el || !el.setAttribute || !root || !Array.isArray(ranges) || !ranges.length) return el;
  el.setAttribute("data-boundary-root", root);
  el.setAttribute("data-boundary-ranges", ranges.map(r => r[0] + "," + r[1]).join(";"));
  return el;
}

// 허리다트는 draft.js drawDart 가 다트다리(dart-waist) 2개를 만든다. draft.js 를
// 건드리지 않고, 이 호출이 방금 g 에 추가한 dart-waist 요소에만 표식을 부여한다
// (좌표/전역 순서 추측이 아니라 "이 호출이 생성한 것"을 특정 — 소유권은 호출부가 안다).
// ★ P0.2: 구조화 다트 의미를 DOM 에 **선언**한다(좌표·배열 순서 추론 없음).
//   data-dart-id       : 안정 ID — dartMove 는 엔진 dartId, gen-0 은 생산 지점의 deterministic 도메인 ID
//   data-dart-boundary : intake 가 열리는 봉제 경계 role
//   data-dart-apex-at  : 이 다리의 **어느 끝이 apex 인지**("from"|"to") — 반대 끝이 boundary leg endpoint
//   data-dart-on-fold  : 접어재단 중심선에 걸쳐 한쪽 다리만 그리는 다트(뒤중심 f)
//   data-dart-attach-root / -t : (P0.3b) apex 반대 끝이 붙는 root 경계와 root 파라미터 t
function _tagDartMeta(el, meta){
  if (!el || !el.setAttribute || !meta || !meta.id) return el;
  el.setAttribute("data-dart-id", meta.id);
  if (meta.boundary) el.setAttribute("data-dart-boundary", meta.boundary);
  if (meta.apexAt) el.setAttribute("data-dart-apex-at", meta.apexAt);
  if (meta.onFold) el.setAttribute("data-dart-on-fold", "true");
  if (meta.group) el.setAttribute("data-dart-group", meta.group);      // 논리 다트 group(예: 옆허리 c 의 앞·뒤 반쪽)
  if (meta.locked) el.setAttribute("data-dart-locked", "true");        // 다트이동 대상 아님(원형 고정)
  if (typeof meta.groupTotal === "number" && isFinite(meta.groupTotal)) el.setAttribute("data-dart-group-total", String(meta.groupTotal));   // 논리 다트 총 intake(생산자 선언)
  // P0.3b: 경계 쪽 끝이 붙는 root 경계 attachment(생산자 선언값만).
  if (typeof meta.attachRoot === "string" && typeof meta.attachT === "number" && isFinite(meta.attachT)) {
    el.setAttribute("data-dart-attach-root", meta.attachRoot);
    el.setAttribute("data-dart-attach-t", String(meta.attachT));
  }
  return el;
}

// attach(선택): { left:{root,t}, right:{root,t} } — 허리선 위 다리 끝의 root attachment(생산자 계산).
function _tagDart(g, dart, piece, dartId, attach){
  const start = g.childNodes.length;
  drawDart(g, dart, "dart-waist");
  let legNo = 0;   // drawDart 는 left 다리 → right 다리 순으로 만든다(dart-guide 는 다리 아님).
  for (let i = start; i < g.childNodes.length; i++){
    const el = g.childNodes[i];
    if (el && el.getAttribute && (el.getAttribute("class") || "").split(/\s+/).indexOf("dart-waist") !== -1){
      _tagGeom(el, piece, "construction");
      // drawDart 는 Ln(left, apex) · Ln(right, apex) 순으로 다리를 만든다 → apex 는 항상 "to".
      const side = (legNo++ === 0) ? "left" : "right";
      const at = attach && attach[side];
      _tagDartMeta(el, { id: dartId, boundary: "waist", apexAt: "to", attachRoot: at && at.root, attachT: at && at.t });
    }
  }
}

// design 배치 드래그용 투명 hit rect. piece bbox(도안 cm)를 화면 좌표로 변환해
// piece offset transform 그룹에 넣는다. bbox 없으면(빈 piece) 생략.
// 사용자가 그린 패턴선(working.patternLines, geometry 와 분리)을 그 피스 그룹에 append.
// 그룹이 이미 piece offset transform 을 갖고 있어 c2p(형상 cm) 만 쓰면 클릭 위치에 정합된다.
// 각 항목 { id, piece, segments:[{kind:"line",from,to}] }, 좌표는 형상 cm(offset 역변환).
function _appendPatternLines(grp, patternLines, pc){
  if(!Array.isArray(patternLines)) return;
  const selId=(window.designLineTool && window.designLineTool.getSelectedId) ? window.designLineTool.getSelectedId() : null;
  patternLines.forEach(pl=>{
    if(!pl || pl.piece !== pc || !Array.isArray(pl.segments)) return;
    if(pl.managedBy === "sleeve-cap"){
      // 유효: navy 봉제선(working.geometry.sleeve)만 담당, 중복 렌더 금지. 무효: 빨강 점선(선택 무관 표시).
      const _p=(window.designWorkflow && window.designWorkflow.current());
      const _inv=_p && _p.working.sleeveDraft && _p.working.sleeveDraft.capInvalid;
      if(!_inv) return;
      const di=_patternPathD(pl.segments); if(!di) return;
      grp.appendChild(E("path",{ d:di, fill:"none", class:"sleeve-cap-invalid", "data-piece":pc, "data-line-id":pl.id }));
      return;
    }
    if(pl.managedBy === "collar-body"){
      // 유효: 파란 본체 geometry(collarDraft.body.geometry)만 담당, 중복 렌더 금지. 무효: 빨강 점선(선택 무관).
      // 카라는 .design-working 밖(카라 레이어)이라 전용 클래스로 스타일한다.
      const _p=(window.designWorkflow && window.designWorkflow.current());
      const _inv=_p && _p.working.collarDraft && _p.working.collarDraft.body && _p.working.collarDraft.body.invalid;
      if(!_inv) return;
      const di=_patternPathD(pl.segments); if(!di) return;
      grp.appendChild(E("path",{ d:di, fill:"none", class:"design-collar-invalid", "data-piece":pc, "data-line-id":pl.id }));
      return;
    }
    const d=_patternPathD(pl.segments);   // line·cubic 혼합 → 하나의 연속 path
    if(!d) return;
    const cls="design-line"+(pl.id===selId?" selected":"");
    grp.appendChild(E("path",{ d, fill:"none", class:cls, "data-piece":pc, "data-geometry-role":"design-line", "data-role":pl.role||"guide", "data-line-id":pl.id }));
  });
}

// 선택 선의 편집 overlay: cubic 핸들선/점 + anchor 점. 피스 그룹 안이라 offset transform 동승.
function _appendSelectionOverlay(grp, overlay){
  if(!overlay) return;
  (overlay.handles||[]).forEach(h=>{
    const [ax,ay]=c2p(h.a.x, h.a.y), [cx,cy]=c2p(h.c.x, h.c.y);
    grp.appendChild(E("line",{ x1:ax, y1:ay, x2:cx, y2:cy, class:"design-line-handle" }));
    grp.appendChild(E("circle",{ cx, cy, r:3.5, class:"design-line-handledot" }));
  });
  // 이동 가능 점 = 흰 원(청록 테두리) · 고정 점(관리선 양 끝) = 회색 네모 + 가로 막대(모양으로 구분 — 색만으로 구분하지 않는다).
  (overlay.anchors||[]).forEach(a=>{ const [x,y]=c2p(a.x, a.y);
    if(a.locked){
      grp.appendChild(E("rect",{ x:x-4.5, y:y-4.5, width:9, height:9, rx:1.5, class:"design-line-anchor-locked" }));
      grp.appendChild(E("line",{ x1:x-2.5, y1:y, x2:x+2.5, y2:y, class:"design-line-anchor-lockmark" }));
    } else grp.appendChild(E("circle",{ cx:x, cy:y, r:4, class:"design-line-anchor" }));
  });
}

// 옆선 길이 상시 표시(2026-11-08): 값·문구 = designLineTool.sideSeamLabels(권위 계측). 색 = 그 판에 실제로 그려진 외곽선의 계산된 stroke
//   (합성 외곽이 있으면 그 선, 없으면 작업 외곽의 옆선) — 별도 경고색·임의색 없음. 글자 = 화면 px(viewBox 없음 → 줌과 무관한 크기).
//   pointer-events:none · 얇은 리더선 · 앞/뒤 라벨은 위아래로 엇갈려 서로 겹치지 않게. 형상·선 데이터 무변경.
function _seamLabelColor(pc, dp){
  let el=null;
  if(dp.working.designOutline && dp.working.designOutline[pc]) el=svg.querySelector('[data-design-outline="'+pc+'"] path');
  if(!el) el=svg.querySelector('[data-design-root="working"] [data-layout-piece="'+pc+'"] [data-edge="side-seam"]');
  let c=null;
  try{ if(el && typeof getComputedStyle==="function") c=getComputedStyle(el).stroke; }catch(_){ c=null; }
  return (c && c!=="none") ? c : null;
}
function _appendSeamLengthLabels(root, labels, L, scale, dp){
  if(!labels) return;
  ["back","front"].forEach(pc=>{
    const lb=labels[pc]; if(!lb || !lb.at) return;
    const off=(L && L[pc]) ? L[pc] : {dx:0,dy:0};
    const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-seam-len":pc, "data-seam-len-status": lb.length!=null ? "measured" : "unavailable", style:"pointer-events:none" });
    const [ax,ay]=c2p(lb.at.x, lb.at.y);
    const col=_seamLabelColor(pc, dp);
    const st=col ? "stroke:"+col : "";
    const ty=ay+(pc==="back" ? -9 : 15);
    const leader=E("line",{ class:"seam-len-leader", style:st }), text=E("text",{ y:ty, class:"seam-len-text", style: col ? "fill:"+col : "", "data-seam-len-text":pc }, lb.text);
    const place=d=>{ const tx=ax+d*16; text.setAttribute("x", tx); text.setAttribute("text-anchor", d>0 ? "start" : "end");
      leader.setAttribute("x1", ax); leader.setAttribute("y1", ay); leader.setAttribute("x2", tx-d*2); leader.setAttribute("y2", ty-4); g.setAttribute("data-seam-len-side", d===lb.out ? "outside" : "inside"); };
    g.appendChild(leader); g.appendChild(text); root.appendChild(g);
    // 바깥(피스 밖)이 기본. 좁은 화면에서 바깥 글자가 다른 조각이나 캔버스 가장자리를 넘으면 자기 조각 안쪽으로 뒤집는다(어느 판 치수인지 헷갈리지 않게).
    let dir=lb.out>0 ? 1 : -1; place(dir);
    let w=0; try{ w=text.getComputedTextLength ? text.getComputedTextLength() : 0; }catch(_){ w=0; }
    if(!(w>0)) w=lb.text.length*11;
    const ox=off.dx*scale, x0=ax+ox+dir*16, xl=Math.min(x0, x0+dir*w), xr=Math.max(x0, x0+dir*w), W_=svg.clientWidth||900;
    const other=pc==="front" ? "back" : "front", ob=window.designLayout && window.designLayout.bboxOf ? window.designLayout.bboxOf(dp.working.geometry, other) : null;
    let crosses=xl<0 || xr>W_;
    if(ob && L && L[other]){ const oo=L[other], [p1x,p1y]=c2p(ob.minX,ob.minY), [p2x,p2y]=c2p(ob.maxX,ob.maxY);
      const bl=Math.min(p1x,p2x)+oo.dx*scale, br=Math.max(p1x,p2x)+oo.dx*scale, bt=Math.min(p1y,p2y)+oo.dy*scale, bb=Math.max(p1y,p2y)+oo.dy*scale, yy=ty+off.dy*scale;
      if(xl<br && xr>bl && yy>bt-14 && yy-12<bb) crosses=true; }
    if(crosses){ dir=-dir; place(dir); }
    // 그래도 캔버스 밖으로 나가면 글자만 화면 안으로 민다(리더선 끝도 따라감) — 좁은 화면(320)에서 잘리지 않게
    const x1=ax+ox+dir*16, l1=Math.min(x1, x1+dir*w), r1=Math.max(x1, x1+dir*w);
    const sh = l1<4 ? 4-l1 : (r1>W_-4 ? (W_-4)-r1 : 0);
    if(sh){ const nx=+text.getAttribute("x")+sh; text.setAttribute("x", nx); leader.setAttribute("x2", nx-dir*2); }
  });
}

// snap 흡착 표시: cyan 링 + 중심점(형상 cm → c2p, 피스 transform 동승).
function _appendSnapHint(grp, point){
  if(!point) return;
  const [x,y]=c2p(point.x, point.y);
  grp.appendChild(E("circle",{ cx:x, cy:y, r:7, class:"design-snap-ring" }));
  grp.appendChild(E("circle",{ cx:x, cy:y, r:2, class:"design-snap-dot" }));
}

// line/cubic 세그먼트 배열 → SVG path d 문자열(형상 cm → c2p). 세그먼트는 끝점 공유(연속).
function _patternPathD(segments){
  if(!Array.isArray(segments) || segments.length===0) return null;
  const [mx,my]=c2p(segments[0].from.x, segments[0].from.y);
  let d="M"+mx+","+my;
  segments.forEach(sg=>{
    if(sg.kind==="line"){ const [x,y]=c2p(sg.to.x, sg.to.y); d+="L"+x+","+y; }
    else if(sg.kind==="cubic"){
      const [c1x,c1y]=c2p(sg.c1.x, sg.c1.y), [c2x,c2y]=c2p(sg.c2.x, sg.c2.y), [x,y]=c2p(sg.to.x, sg.to.y);
      d+="C"+c1x+","+c1y+" "+c2x+","+c2y+" "+x+","+y;
    }
  });
  return d;
}

// 작성 중 연속선 preview(미커밋): 점선 path + 꼭짓점 + 곡선 핸들선. 피스 그룹 안이라 transform 동승.
function _appendPatternLinePreview(grp, draft){
  if(!draft) return;
  const d=_patternPathD(draft.segments);
  if(d) grp.appendChild(E("path",{ d, class:"design-line-preview", fill:"none" }));
  (draft.anchors||[]).forEach(a=>{
    // 곡선 핸들선: (p−h)—p—(p+h)
    if(a.h){
      const [px,py]=c2p(a.p.x, a.p.y);
      const [ox,oy]=c2p(a.p.x+a.h.x, a.p.y+a.h.y), [ix,iy]=c2p(a.p.x-a.h.x, a.p.y-a.h.y);
      grp.appendChild(E("line",{ x1:ix, y1:iy, x2:ox, y2:oy, class:"design-line-handle" }));
      grp.appendChild(E("circle",{ cx:ox, cy:oy, r:2.5, class:"design-line-handledot" }));
      grp.appendChild(E("circle",{ cx:ix, cy:iy, r:2.5, class:"design-line-handledot" }));
    }
    const [cx,cy]=c2p(a.p.x, a.p.y);
    grp.appendChild(E("circle",{ cx, cy, r:3, class:"design-line-vertex" }));
  });
}

// 그리기 거리 안내(2026-11-08): designLineTool.getMeasureGuide 표시 전용. 기준점→커서 직선(점선) + 가로·세로 차 보조선(ㄱ자) + 글자(화면 px).
//   글자 = 커서 오른쪽 아래(화면 가장자리면 반대쪽) · pointer-events:none(다음 점 클릭·snap 을 가로채지 않음).
function _appendMeasureGuide(grp, guide, off, scale, W_, H_){
  if(!guide || !guide.cur || !Array.isArray(guide.lines)) return;
  const g=E("g",{ "data-measure-guide":guide.kind, style:"pointer-events:none" });
  const [bx,by]=guide.base ? c2p(guide.base.x, guide.base.y) : [null,null], [cx,cy]=c2p(guide.cur.x, guide.cur.y);
  if(guide.base && guide.kind!=="start"){
    g.appendChild(E("line",{ x1:bx, y1:by, x2:cx, y2:by, class:"measure-leg", "data-measure":"dx" }));
    g.appendChild(E("line",{ x1:cx, y1:by, x2:cx, y2:cy, class:"measure-leg", "data-measure":"dy" }));
    if(guide.kind==="hover") g.appendChild(E("line",{ x1:bx, y1:by, x2:cx, y2:cy, class:"measure-straight", "data-measure":"straight" }));
  }
  const ox=(off ? off.dx*scale : 0), oy=(off ? off.dy*scale : 0), lh=15, n=guide.lines.length;
  // 글자 폭 추정(그룹이 아직 DOM 밖이라 실측 불가): 한글 12px · 그 밖 6.8px(12px 글꼴). 오른쪽에 들어가면 오른쪽, 아니면 왼쪽, 둘 다 안 되면 화면 안으로 민다.
  const estW=guide.lines.reduce((m,t)=>Math.max(m, Array.from(t).reduce((a,ch)=>a+(/[\u3131-\uD79D]/.test(ch)?12:6.8),0)),0);
  let tx, anchor="start";
  if(cx+ox+14+estW <= W_-4) tx=cx+14;
  else if(cx+ox-14-estW >= 4){ tx=cx-14; anchor="end"; }
  else tx=Math.max(4, Math.min(W_-4-estW, cx+ox+14))-ox;
  const flipY = cy+oy+20+(n-1)*lh > H_-4, ty0 = flipY ? cy-12-(n-1)*lh : cy+22;
  guide.lines.forEach((t,i)=>{ g.appendChild(E("text",{ x:tx, y:ty0+i*lh, class:"measure-text"+(i===0?" measure-main":""), "text-anchor": anchor, "data-measure-text":String(i) }, t)); });
  grp.appendChild(g);
}

// 파트 분리 결과(working.parts) 미리보기: 각 파트를 닫힌 path 로, 서로 다른 색으로.
// 파트 좌표는 형상 cm(원본 outline 과 동일 좌표계) → c2p, 소속 piece offset transform 동승.
function _partPathD(segments){
  if(!Array.isArray(segments) || segments.length===0) return null;
  const [mx,my]=c2p(segments[0].from.x, segments[0].from.y);
  let d="M"+mx+","+my;
  segments.forEach(sg=>{
    if(sg.kind==="line"){ const [x,y]=c2p(sg.to.x, sg.to.y); d+="L"+x+","+y; }
    else if(sg.kind==="cubic"){
      const [c1x,c1y]=c2p(sg.c1.x, sg.c1.y), [c2x,c2y]=c2p(sg.c2.x, sg.c2.y), [x,y]=c2p(sg.to.x, sg.to.y);
      d+="C"+c1x+","+c1y+" "+c2x+","+c2y+" "+x+","+y;
    }
  });
  return d+"Z";
}
function _appendParts(root, parts, L, scale){
  if(!Array.isArray(parts)) return;
  parts.forEach((prt, idx)=>{
    if(!prt || !Array.isArray(prt.outline)) return;
    const d=_partPathD(prt.outline); if(!d) return;
    const off = (L && L[prt.sourcePiece]) ? L[prt.sourcePiece] : {dx:0,dy:0};
    const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-part":prt.id });
    g.appendChild(E("path",{ d, class:"design-part", "data-part-index":String(idx%2), "data-source-piece":prt.sourcePiece }));
    root.appendChild(g);
  });
}

// 외곽 대체선 파생 미리보기(working.boundaryPreview): 파생 outline 을 한 색으로.
// 세그먼트 연속이 끊기는 곳(다트 입구 열림)에서 새 subpath(M) → 가짜 연결선 없음.
function _openPathD(segments){
  if(!Array.isArray(segments) || segments.length===0) return null;
  let d="", prev=null;
  segments.forEach(sg=>{
    const [fx,fy]=c2p(sg.from.x, sg.from.y);
    if(!prev || Math.hypot(sg.from.x-prev.x, sg.from.y-prev.y)>1e-4){ d+=(d?" ":"")+"M"+fx+","+fy; }
    if(sg.kind==="line"){ const [x,y]=c2p(sg.to.x, sg.to.y); d+="L"+x+","+y; }
    else { const [c1x,c1y]=c2p(sg.c1.x, sg.c1.y), [c2x,c2y]=c2p(sg.c2.x, sg.c2.y), [x,y]=c2p(sg.to.x, sg.to.y); d+="C"+c1x+","+c1y+" "+c2x+","+c2y+" "+x+","+y; }
    prev=sg.to;
  });
  return d;
}
function _appendBoundaryPreview(root, bp, L, scale){
  if(!bp || !Array.isArray(bp.outline)) return;
  const d=_openPathD(bp.outline); if(!d) return;
  const off=(L && L[bp.sourcePiece]) ? L[bp.sourcePiece] : {dx:0,dy:0};
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-boundary":bp.sourceLineId });
  g.appendChild(E("path",{ d, class:"design-boundary-preview", fill:"none", "data-source-piece":bp.sourcePiece }));
  root.appendChild(g);
}
// 합성된 디자인 외곽선(working.designOutline={front,back}) 을 원본 위 다른 색으로.
function _appendDesignOutline(root, designOutline, L, scale){
  if(!designOutline) return;
  ["front","back"].forEach(pc=>{
    const d0=designOutline[pc]; if(!d0 || !Array.isArray(d0.outline) || !d0.outline.length) return;
    const d=_openPathD(d0.outline); if(!d) return;
    const off=(L && L[pc]) ? L[pc] : {dx:0,dy:0};
    const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-outline":pc });
    g.appendChild(E("path",{ d, class:"design-outline-composed", fill:"none", "data-source-piece":pc }));
    root.appendChild(g);
  });
}

// 앞중심 여밈 파생(working.frontPlacket): 안단 바깥 재단선까지의 스트립 outline + 접힘·CF construction.
// 앞판 offset transform 동승(designOutline 과 동일). 목둘레 길이엔 미포함(별도 플래킷 경계).
function _appendPlacket(root, placket, L, scale){
  if(!placket || !Array.isArray(placket.outline)) return;
  const off=(L && L.front) ? L.front : {dx:0,dy:0};
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-placket":"front" });
  const od=_openPathD(placket.outline);
  if(od) g.appendChild(E("path",{ d:od, class:"design-placket-outline", fill:"none" }));
  const cd=_openPathD(placket.construction||[]);
  if(cd) g.appendChild(E("path",{ d:cd, class:"design-placket-construction", fill:"none" }));
  root.appendChild(g);
}

// 앞여밈 단추(working.frontButtons): 앞중심 단추선 위, 실제 지름(parameters.diameterCm · 키 없는 옛 저장본 = 1.3) 원 + 중심 십자 + (있으면) 단춧구멍 수평선. 앞판 offset 동승.
function _appendButtons(root, fb, L, scale){
  if(!fb || !Array.isArray(fb.marks) || !fb.marks.length) return;
  const off=(L && L.front) ? L.front : {dx:0,dy:0};
  const dCm=(fb.parameters && typeof fb.parameters.diameterCm==="number") ? fb.parameters.diameterCm : 1.3;   // 지름 없는 이전 저장본 = 기본값
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-buttons":"front", "data-button-diameter":String(dCm) });
  fb.marks.forEach((m,i)=>{
    const [x,y]=c2p(m.x, m.y);   // 여밈 선(_openPathD)과 같은 좌표 변환
    const r=Math.abs(c2p(m.x+dCm/2, m.y)[0]-x);   // 실척 반지름(화면 px)
    const h=r*0.6;
    g.appendChild(E("circle",{ cx:x, cy:y, r:r, class:"design-button-mark", "data-button-index":String(i) }));
    g.appendChild(E("path",{ d:"M"+(x-h)+" "+y+"L"+(x+h)+" "+y+"M"+x+" "+(y-h)+"L"+x+" "+(y+h), class:"design-button-cross", fill:"none" }));
  });
  // 단춧구멍(holes 가 있을 때만 · 옛 저장본은 없음): 앞중심을 가운데로 한 실척 수평선. 재단 출력은 오른앞판에만 나간다(여기는 제도 화면 표시).
  if(Array.isArray(fb.holes)) fb.holes.forEach((q,i)=>{
    if(!q || !q.a || !q.b) return;
    const [ax,ay]=c2p(q.a.x, q.a.y), [bx,by]=c2p(q.b.x, q.b.y);
    g.appendChild(E("path",{ d:"M"+ax+" "+ay+"L"+bx+" "+by, class:"design-button-cross design-button-hole", fill:"none", "data-hole-index":String(i) }));
  });
  root.appendChild(g);
}

// 앞 주머니 부착 위치(디테일): 앞판 offset(L.front) 동승. 점선 오각형(재단선 아님) + 이름 글자.
function _appendPocketMark(root, pv, L, scale){
  if(!pv || !Array.isArray(pv.attach) || !pv.attach.length) return;
  const off=(L && L.front) ? L.front : {dx:0,dy:0};
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-pocket":"front", "data-pocket-side":pv.side, "data-pocket-draft": pv.invalid===undefined ? "0" : (pv.invalid ? "invalid" : "valid") });
  const od=_openPathD(pv.attach);
  if(od) g.appendChild(E("path",Object.assign({ d:od+" Z", class:"design-pocket-attach"+(pv.invalid ? " is-invalid" : ""), fill:"none" }, pv.invalid ? { style:"stroke:#cc3333;stroke-dasharray:4 3" } : {})));   // 끄는 중 걸림 = 빨강(인라인 · style.css 기준선 고정)
  let sx=0, sy=0; pv.attach.forEach(s=>{ sx+=s.from.x; sy+=s.from.y; });
  const [cx,cy]=c2p(sx/pv.attach.length, sy/pv.attach.length);
  g.appendChild(E("text",{ x:cx, y:cy, class:"design-pocket-text", "text-anchor":"middle", "data-pocket-text":"label" }, pv.label));
  root.appendChild(g);
}

// 카라 스탠드 파생(working.collarDraft.standGeometry): 닫힌 밴드 outline. 카라 전용 offset(L.collar)
// transform 동승. working.geometry 밖 별도 조각이라 엉덩이 길이 재계산과 무관하게 유지된다.
function _appendCollarStand(root, collarDraft, off, scale){
  if(!collarDraft || !collarDraft.standGeometry || !Array.isArray(collarDraft.standGeometry.outline)) return;
  const d=_partPathD(collarDraft.standGeometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"stand" });
  g.appendChild(E("path",{ d, class:"design-collar-stand", fill:"none" }));
  root.appendChild(g);
}
// 단독 스탠드 칼라(family 1): 셔츠 칼라 밴드와 데이터 의미를 분리해 렌더한다.
function _appendCollarStandalone(root, collarDraft, off, scale){
  const sa=collarDraft && collarDraft.standalone;
  if(!sa || !sa.geometry || !Array.isArray(sa.geometry.outline)) return;
  const d=_partPathD(sa.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"standalone" });
  g.appendChild(E("path",{ d, class:"design-collar-stand", fill:"none" }));
  root.appendChild(g);
}
// 카라 본체(C2, collarDraft.body.geometry): 스탠드 윗선에 부착되는 닫힌 조각. 카라 offset 동승.
function _appendCollarBody(root, collarDraft, off, scale){
  if(!collarDraft || !collarDraft.body || !collarDraft.body.geometry || !Array.isArray(collarDraft.body.geometry.outline)) return;
  const d=_partPathD(collarDraft.body.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"body" });
  g.appendChild(E("path",{ d, class:"design-collar-body", fill:"none" }));
  root.appendChild(g);
}

// 한 장 셔츠 칼라(family 2, collarDraft.onePiece.geometry): 달림선·꺾임선·외곽선이 한 조각.
//   outline = 실선(외곽), construction = 꺾임선 점선. 카라 offset 동승. M 의 스탠드/본체와 별개 요소다.
function _appendCollarOnePiece(root, collarDraft, off, scale){
  const op=collarDraft && collarDraft.onePiece;
  if(!op || !op.geometry || !Array.isArray(op.geometry.outline)) return;
  const d=_partPathD(op.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"one-piece" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const fd=_partPathD(op.geometry.construction||[]);
  if(fd) g.appendChild(E("path",{ d:fd, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 오픈 칼라(family 2 · 몸판 연동 L, collarDraft.openCollar.geometry): 달림선·외곽·앞 끝선이 한 조각.
//   outline = 실선, construction = 기초선·꺾임선 점선. 몸판 쪽 꺾임선(bodyLink)은 **몸판 프레임 좌표**라
//   여기서 그리지 않는다(몸판 렌더는 변경하지 않는다 — 수치는 카라 패널·annotation 이 보고).
function _appendCollarOpen(root, collarDraft, off, scale){
  const oc=collarDraft && collarDraft.openCollar;
  if(!oc || !oc.geometry || !Array.isArray(oc.geometry.outline)) return;
  const d=_partPathD(oc.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"open" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const cd2=_partPathD(oc.geometry.construction||[]);
  if(cd2) g.appendChild(E("path",{ d:cd2, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 윙 칼라 칼라 끝(교재 Q, collarDraft.tip.geometry): 수평 꺾임선 위 앞 위 끝에 붙는 작은 조각.
//   밴드는 _appendCollarStand 가 그린다(위 칼라 없음). 카라 offset 동승.
function _appendCollarWingTip(root, collarDraft, off, scale){
  const tp=collarDraft && collarDraft.tip;
  if(!tp || !tp.geometry || !Array.isArray(tp.geometry.outline)) return;
  const d=_partPathD(tp.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"wing-tip" });
  g.appendChild(E("path",{ d, class:"design-collar-body", fill:"none" }));
  root.appendChild(g);
}

// 밴드+위 칼라 한 장(교재 R, collarDraft.joined.geometry): 밴드 달림선·앞 끝선·위 칼라 외곽이 한 조각.
//   outline = 실선, construction = 이음선 자리(밴드 윗선) 점선. 밴드/위 칼라 개별 조각을 따로 그리지 않는다.
function _appendCollarBandOnePiece(root, collarDraft, off, scale){
  const jn=collarDraft && collarDraft.joined;
  if(!jn || !jn.geometry || !Array.isArray(jn.geometry.outline)) return;
  const d=_partPathD(jn.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"band-one-piece" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const jd=_partPathD(jn.geometry.construction||[]);
  if(jd) g.appendChild(E("path",{ d:jd, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 플랫 칼라(교재 S, collarDraft.flat.geometry): 앞·뒤를 어깨선에서 맞댄 한 조각.
//   outline = 실선, construction = 어깨 맞댐선 점선(◎ 맞춤 자리). 밴드가 없으므로 다른 조각을 그리지 않는다.
function _appendCollarFlat(root, collarDraft, off, scale){
  const fl=collarDraft && collarDraft.flat;
  if(!fl || !fl.geometry || !Array.isArray(fl.geometry.outline)) return;
  const d=_partPathD(fl.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"flat" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const cd3=_partPathD(fl.geometry.construction||[]);
  if(cd3) g.appendChild(E("path",{ d:cd3, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 세일러 칼라(교재 U, collarDraft.sailor.geometry): 어깨를 겹쳐 그린 한 조각(네모난 뒤판 + V 앞).
//   outline = 실선, construction = 어깨선 표시 점선.
function _appendCollarSailor(root, collarDraft, off, scale){
  const sc=collarDraft && collarDraft.sailor;
  if(!sc || !sc.geometry || !Array.isArray(sc.geometry.outline)) return;
  const d=_partPathD(sc.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"sailor" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const sd=_partPathD(sc.geometry.construction||[]);
  if(sd) g.appendChild(E("path",{ d:sd, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 보 칼라(교재 X·Y·Z, collarDraft.bow.geometry): 목둘레를 수평선에 올린 직사각형 한 장(달림선 + 리본).
//   outline = 실선, construction = 칼라 달림 끝 표시 점선.
function _appendCollarBow(root, collarDraft, off, scale){
  const bw=collarDraft && collarDraft.bow;
  if(!bw || !bw.geometry || !Array.isArray(bw.geometry.outline)) return;
  const d=_partPathD(bw.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"bow" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const bd=_partPathD(bw.geometry.construction||[]);
  if(bd) g.appendChild(E("path",{ d:bd, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 프릴 칼라(교재 a·b·c): 외곽 완성선 + 개더 표시/절개·전개 보조선.
function _appendCollarFrill(root, collarDraft, off, scale){
  const fr=collarDraft && collarDraft.frill;
  if(!fr || !fr.geometry || !Array.isArray(fr.geometry.outline)) return;
  const d=_partPathD(fr.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"frill" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const fd=_partPathD(fr.geometry.construction||[]);
  if(fd) g.appendChild(E("path",{ d:fd, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 후드(교재 d, collarDraft.hood.geometry): 앞 몸판 FNP 위에 제도한 한 조각(뒤 중심 봉제).
//   outline = 실선, construction = 뒤 중심·2등분점 안내선 점선.
function _appendCollarHood(root, collarDraft, off, scale){
  const hd=collarDraft && collarDraft.hood;
  if(!hd || !hd.geometry || !Array.isArray(hd.geometry.outline)) return;
  const d=_partPathD(hd.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"hood" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const hc=_partPathD(hd.geometry.construction||[]);
  if(hc) g.appendChild(E("path",{ d:hc, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 테일러드 칼라(교재 h·i, collarDraft.tailored): 위 칼라 한 조각 + 몸판 파생(라펠·꺾임선).
//   outline = 실선, construction = 꺾임선 안내 점선. bodyLink(라펠)는 **몸판 파생 참고선**이라 점선으로만 그린다.
function _appendCollarTailored(root, collarDraft, off, scale){
  const tl=collarDraft && collarDraft.tailored;
  if(!tl || !tl.geometry || !Array.isArray(tl.geometry.outline)) return;
  const d=_partPathD(tl.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"tailored" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const tc=_partPathD(tl.geometry.construction||[]);
  if(tc) g.appendChild(E("path",{ d:tc, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 숄 칼라(교재 j·k, collarDraft.shawl): 위 칼라 한 조각(깃아귀 없음) + 몸판 파생(라펠·꺾임선).
function _appendCollarShawl(root, collarDraft, off, scale){
  const sw=collarDraft && collarDraft.shawl;
  if(!sw || !sw.geometry || !Array.isArray(sw.geometry.outline)) return;
  const d=_partPathD(sw.geometry.outline); if(!d) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"shawl" });
  g.appendChild(E("path",{ d, class:"design-collar-onepiece", fill:"none" }));
  const sc=_partPathD(sw.geometry.construction||[]);
  if(sc) g.appendChild(E("path",{ d:sc, class:"design-collar-fold", fill:"none" }));
  root.appendChild(g);
}

// 카라 제도 보조수치 오버레이(표시 전용): collarAnnotation 표시 모델(카라 로컬 cm)을 카라 offset 동승으로 그린다.
//   보조선=가는 점선, 치수선=양끝 tick + 라벨. 선 굵기는 px 고정(줌 무관). 형상·hash 무관.
function _appendCollarAnnotation(root, model, off, scale){
  if(!model) return;
  const g=E("g",{ transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")", "data-design-collar":"annotation", class:"collar-anno" });
  const TICK=4, TXT=11;
  (model.dims||[]).forEach(d=>{
    const [x1,y1]=c2p(d.from.x,d.from.y), [x2,y2]=c2p(d.to.x,d.to.y);
    const len=Math.hypot(x2-x1,y2-y1); if(!(len>0)) return;
    const nx=-(y2-y1)/len, ny=(x2-x1)/len;
    g.appendChild(E("line",{ x1,y1,x2,y2, class:d.kind==="dim"?"collar-anno-dim":"collar-anno-ref", "data-anno":d.id }));
    if(d.kind!=="dim") return;
    [[x1,y1],[x2,y2]].forEach(([x,y])=>g.appendChild(E("line",{ x1:x-nx*TICK, y1:y-ny*TICK, x2:x+nx*TICK, y2:y+ny*TICK, class:"collar-anno-tick" })));
    if(typeof d.text==="number") g.appendChild(E("text",{ x:(x1+x2)/2+nx*TXT, y:(y1+y2)/2+ny*TXT+3, class:"collar-anno-text", "text-anchor":"middle", "data-anno-text":d.id }, String(Math.round(d.text*100)/100)));
  });
  (model.labels||[]).forEach(l=>{ const [x,y]=c2p(l.at.x,l.at.y); g.appendChild(E("text",{ x:x+4, y:y+12, class:"collar-anno-label", "data-anno-label":l.id }, l.text)); });
  root.appendChild(g);
}

// 페플럼 제작 정보 오버레이(표시 전용): peplumAnnotation 표시 모델(geometry 좌표)을 피스 그룹에 동승시켜 그린다.
//   페플럼은 표시만 허리 아래로 내려 그리므로(peplumDrop) 같은 dy 를 더한다. geometry·hit·계측·hash 무관.
//   선 굵기·글자 크기는 px 고정(줌 무관). 외곽선보다 가늘고 옅게, 글자는 흰 후광으로 읽히게 한다.
function _appendPeplumAnnotation(grp, model, dy){
  if(!model) return;
  const g=E("g",{ "data-design-peplum":"annotation", "data-anno-piece":model.key, class:"peplum-anno" });
  const pt=(p)=>c2p(p.x,p.y+dy);
  model.wedges.forEach(w=>{
    g.appendChild(E("polygon",{ points:w.pts.map(p=>pt(p).join(",")).join(" "), class:"peplum-anno-wedge", "data-anno":"wedge-"+w.id }));
  });
  model.legs.forEach(l=>{
    const [x1,y1]=pt(l.from), [x2,y2]=pt(l.to);
    g.appendChild(E("line",{ x1,y1,x2,y2, class:"peplum-anno-leg", "data-anno":"leg-"+l.id }));
  });
  model.notches.forEach(n=>{
    const [x,y]=pt(n.at);
    g.appendChild(E("circle",{ cx:x, cy:y, r:2.6, class:"peplum-anno-notch", "data-anno":"notch-"+n.id }));
  });
  model.lines.forEach(t=>{
    const [x,y]=pt(t.at);
    g.appendChild(E("text",{ x:x+t.px.dx, y:y+t.px.dy, class:"peplum-anno-text peplum-anno-"+t.cls, "text-anchor":t.anchor, "data-anno-text":t.id }, t.text));
  });
  grp.appendChild(g);
}

// 소매 Ⓡ 돌먼 몸판 표시(표시 전용 · hit·계측·hash 무관): 파생 몸판 재단 외곽(굵은 자홍 실선)은 **항상**(제작 정보 토글과 무관 — 최종 재단선),
//   몸판 위 소매 반쪽 제도선(청록 점선)·점 표식·뒤 어깨 다트 닫힘 비교는 info(제작 정보 토글)일 때만.
function _appendDolmanBodice(grp, m, pc, info){
  const g=E("g",{ "data-design-sleeve":"dolman-bodice", "data-anno-piece":pc, class:"sleeve-anno" });
  const segD=s=>{ if(s.kind==="line"){ const [x1,y1]=c2p(s.from.x,s.from.y), [x2,y2]=c2p(s.to.x,s.to.y); return "M"+x1+","+y1+" L"+x2+","+y2; }
    return s.commands.map(c=>{ const q=c.points.map(p=>c2p(p.x,p.y)); return c.type==="M" ? "M"+q[0][0]+","+q[0][1] : " C"+q.map(v=>v[0]+","+v[1]).join(" "); }).join(""); };
  const ln=(l,pre)=>{ const [x1,y1]=c2p(l.from.x,l.from.y), [x2,y2]=c2p(l.to.x,l.to.y); return E("line",{ x1,y1,x2,y2, class:"dolman-sh dolman-sh-"+l.cls, "data-anno":pre+l.id }); };
  if(info){
    const gd=E("g",{ "data-dolman-layer":"draft" });
    m.draft.forEach((s,i)=>gd.appendChild(E("path",{ d:segD(s), class:"dolman-draft", "data-anno":"draft-"+i })));
    g.appendChild(gd);
    if(m.sleeve){   // 몸판 위 소매 반쪽의 실제 외곽(소매산·밑선·소맷부리) — 제도 기준선(점선)과 구분해 외곽 실선. 완료 녹색 대상 아님(data-piece 없음)
      const gsl=E("g",{ "data-dolman-layer":"sleeve" });
      m.sleeve.forEach((s,i)=>gsl.appendChild(E("path",{ d:segD(s), class:"dolman-sleeve", "data-anno":"sleeve-"+i })));
      g.appendChild(gsl);
    }
  }
  const gc=E("g",{ "data-dolman-layer":"cut" });
  m.cut.forEach((s,i)=>gc.appendChild(E("path",{ d:segD(s), class:"dolman-cut", "data-anno":"cut-"+(s.edge||i) })));
  g.appendChild(gc);
  if(info){
    if(m.anno){   // 원래 몸판 글자(다트 폭·WL 등, 이미 grp 에 그려짐)를 장애물로 넘겨 그 자리를 피한다(표시 전용)
      const o=c2p(0,0), fsz=10;
      m.anno.obstacles=[...grp.querySelectorAll("text")].map(t=>{ const tx=t.textContent||"", w=[...tx].reduce((a,ch)=>a+(ch.charCodeAt(0)>255?1:0.58)*fsz,0), x=+t.getAttribute("x")-o[0], y=+t.getAttribute("y")-o[1], an=t.getAttribute("text-anchor"), x0=an==="end"?x-w:an==="middle"?x-w/2:x;
        return { x0:x0, x1:x0+w, y0:y-fsz*0.85-1, y1:y+fsz*0.2+1 }; }).filter(b=>isFinite(b.x0)&&isFinite(b.y0));
      const gm=E("g",{ "data-dolman-layer":"marks" }); _appendSleeveAnnotation(gm, m.anno); g.appendChild(gm); }   // 제도 공정 ①~⑧ · 치수선 · 맞춤 ‖/| (겹침 배치 = sleeveAnnotation.layout)
    if(m.shoulder){   // 뒤 어깨 다트 닫힘 비교: 몸판 위 1배 + 위쪽 확대 상자(입구 주변 창만 잘라 보임)
      const sh=m.shoulder, gs=E("g",{ "data-dolman-layer":"shoulder" });
      sh.lines.forEach(l=>gs.appendChild(ln(l,"sh-")));
      const ib=sh.inset.box, [bx0,by0]=c2p(ib.minX,ib.minY), [bx1,by1]=c2p(ib.maxX,ib.maxY);
      const rx=Math.min(bx0,bx1), ry=Math.min(by0,by1), rw=Math.abs(bx1-bx0), rh=Math.abs(by1-by0), cid="dolmanShClip-"+pc;
      const cp=E("clipPath",{ id:cid }); cp.appendChild(E("rect",{ x:rx, y:ry, width:rw, height:rh })); gs.appendChild(cp);
      gs.appendChild(E("rect",{ x:rx, y:ry, width:rw, height:rh, class:"dolman-sh-box", "data-anno":"sh-box" }));
      const gi=E("g",{ "clip-path":"url(#"+cid+")" });
      sh.inset.lines.forEach(l=>gi.appendChild(ln(l,"sh-inset-")));
      const [dx0,dy0]=c2p(sh.inset.dev.at.x,sh.inset.dev.at.y);
      gi.appendChild(E("circle",{ cx:dx0, cy:dy0, r:3, class:"sleeve-anno-mark", "data-anno":"sh-inset-neck-mouth" }));
      gs.appendChild(gi);
      gs.appendChild(E("text",{ x:rx, y:ry-6, class:"sleeve-anno-text sleeve-anno-ref", "data-anno-text":"sh-title" }, sh.inset.title));
      gs.appendChild(E("text",{ x:rx+4, y:ry+rh-6, class:"sleeve-anno-text dolman-sh-devtext", "data-anno-text":"sh-dev" }, sh.inset.dev.text));   // 상자 안 아래(범례와 겹치지 않게)
      sh.inset.legend.forEach((t,i)=>gs.appendChild(E("text",{ x:rx+rw+6, y:ry+12+i*14, class:"sleeve-anno-text sleeve-anno-ref", "data-anno-text":"sh-legend-"+i }, t)));
      g.appendChild(gs);
    }
  }
  grp.appendChild(g);
}

// 소매 제작 정보 오버레이(표시 전용): sleeveAnnotation 표시 모델(geometry 좌표)을 소매 피스 그룹에 동승시켜 그린다. geometry·hit·계측·hash 무관.
//   재단 외곽(남색 실선)과 구분: 설명용 = 청록 점선/가는 치수선/옅은 음영. 선 굵기·글자 크기는 px 고정(줌 무관), 글자는 흰 후광으로 읽히게 한다.
// 소매 Ⓐ 커프스(한 장 접기 독립 조각) + 소맷부리 트임 ④ 덧단(P.91 · 김님 확정 2026-11-10). 값은 전부 working.sleeveA.cuff(designCuff 결과)에서 읽는다(재계산 없음).
//   커프스 조각은 자체 좌표 → 소맷부리 아래(designCuff.displayOffset)에 놓는다 · 덧단·트임은 소매 좌표 그대로.
//   pointer-events 없음(선 도구·배치 hit 는 소매 bbox 그대로 — 커프스를 소매로 오인하지 않는다). 외곽·접는선·여밈선은 늘 그리고, 글자는 제작 정보 토글을 따른다.
// 커프스 조각을 소매 제작 정보 글자(소맷부리 아래 제목·설명 줄) 밑으로 내린다 — 글자 범위는 화면 px 라 배율마다 다르다. ui.js fit 훅과 같은 식.
const SLEEVE_CUFF_LABEL_PX = 30;
function _sleeveCuffGapCm(dp, info, sc){
  if (!info || !window.sleeveAnnotation || !(sc > 0) || (window.sleeveOutlineEdit && window.sleeveOutlineEdit.isActive(dp))) return null;
  const oh = window.sleeveAnnotation.overhang(dp, sc, { info: true, ref: false });
  return oh && oh.bottom > 0 ? (oh.bottom + SLEEVE_CUFF_LABEL_PX) / sc : null;
}
window.sleeveCuffGapCm = _sleeveCuffGapCm;
function _appendSleeveCuff(grp, dp, info){
  const sa = dp && dp.working && dp.working.sleeveA, c = sa && sa.cuff, DCF = window.designCuff;
  if (!c || sa.blocked || !DCF) return;
  const g = dp.working.geometry && dp.working.geometry.sleeve; if (!g) return;
  const off = DCF.displayOffset(g, c, _sleeveCuffGapCm(dp, info, Math.abs(c2p(1,0)[0]-c2p(0,0)[0]))); if (!off) return;
  const f2 = v => (Math.round(v * 100) / 100).toFixed(2), L = c.lengths, I = c.inputs, V = c.vent;
  const root = E("g", { "data-design-sleeve": "cuff", class: "sleeve-cuff" });
  const pc2 = (p, o) => c2p(p.x + (o ? o.dx : 0), p.y + (o ? o.dy : 0));
  const seg = (sg, o, cls, tag) => { const [x1, y1] = pc2(sg.from, o), [x2, y2] = pc2(sg.to, o); root.appendChild(E("line", { x1, y1, x2, y2, class: cls, "data-cuff": tag })); };
  const txt = (p, o, dx, dy, anchor, text, cls, tag) => { if (!info) return; const [x, y] = pc2(p, o); root.appendChild(E("text", { x: x + dx, y: y + dy, "text-anchor": anchor, class: "sleeve-anno-text " + (cls || "sleeve-anno-label"), "data-cuff-text": tag }, text)); };
  // 커프스 조각
  c.piece.outline.forEach(sg => seg(sg, off, "sleeve-cuff-cut", "edge-" + sg.role));
  c.piece.construction.forEach(sg => seg(sg, off, sg.role === "fold-line" ? "sleeve-cuff-fold" : "sleeve-cuff-overlap", sg.role));
  const Lc = L.cuffLengthCm, Wf = L.finishedWidthCm, xo = c.piece.size.overlapStartCm;
  txt({ x: Lc / 2, y: 0 }, off, 0, -5, "middle", "소매 달림 " + f2(L.attachLengthCm) + " (여밈 포함 · P.91 방법 A) · 셔링 " + f2(L.shirringCm) + " = 소맷부리 " + f2(L.sleeveHemCm) + " − " + f2(L.attachLengthCm), "sleeve-anno-dim", "attach");
  // 조각 안 글자(겉/안 · 접는선 · 여밈)는 조각이 화면에서 충분히 클 때만(작으면 겹친다 — 값은 아래 설명 줄·소매 탭 정보에 그대로 있다).
  const sc = Math.abs(c2p(1,0)[0]-c2p(0,0)[0]), roomy = 2 * Wf * sc >= 44 && Lc * sc >= 150;
  if (roomy) {
    txt({ x: (xo) / 2, y: Wf / 2 }, off, 0, 3, "middle", "겉 커프스 " + f2(Wf), "sleeve-anno-ref", "outer-half");
    txt({ x: (xo) / 2, y: Wf * 1.5 }, off, 0, 3, "middle", "안 커프스 " + f2(Wf), "sleeve-anno-ref", "inner-half");
    txt({ x: 0, y: Wf }, off, -4, 3, "end", "접는선", "sleeve-anno-edge", "fold");
    txt({ x: xo + I.overlapCm / 2, y: Wf }, off, 0, 3, "middle", "여밈 " + f2(I.overlapCm), "sleeve-anno-dim", "overlap");
  }
  txt({ x: Lc / 2, y: 2 * Wf }, off, 0, 12, "middle", "커프스 (P.91 · 한 장 접기 · 시접 없음) 가로 " + f2(Lc) + " = 손목 " + f2(I.wristCm) + " + 여밈 " + f2(I.overlapCm) + " + 여유 " + f2(I.easeCm), "sleeve-anno-label", "title");
  txt({ x: Lc / 2, y: 2 * Wf }, off, 0, 24, "middle", "펼친 폭 " + f2(L.openWidthCm) + " · 잠근 둘레 " + f2(L.closedCircumferenceCm) + "(손목+여유)" + (I.wristCm === 16 ? " · 손목 16 = 책 참고값(실측 아님)" : ""), "sleeve-anno-note", "sub");
  // 트임 ④ 덧단(소매 위 · 완성선 표시 — 재단 조각 아님)
  V.placket.forEach((sg, i) => seg(sg, null, "sleeve-cuff-placket", "placket-" + i));
  if (info) { const [x, y] = c2p(V.at.x, V.at.y); root.appendChild(E("circle", { cx: x, cy: y, r: 2.6, class: "sleeve-anno-mark sleeve-anno-notch", "data-cuff": "vent-at" })); }
  const top = { x: V.at.x + V.toCenter * V.placketWidthCm / 2, y: V.at.y - V.lengthCm };
  txt(top, null, 0, -6, "middle", "트임 ④ 덧단 " + f2(V.lengthCm) + " · 폭 " + f2(V.placketWidthCm), "sleeve-anno-dim", "vent");
  txt(V.at, null, V.toCenter < 0 ? 6 : -6, 12, V.toCenter < 0 ? "start" : "end", "중심→뒤 옆선 1/2", "sleeve-anno-note", "vent-pos");
  grp.appendChild(root);
}

function _appendSleeveAnnotation(grp, model){
  if(!model) return;
  const g=E("g",{ "data-design-sleeve":model.key==="sleeveRef"?"reference":String(model.key).indexOf("dolman-")===0?"dolman-anno":"annotation", "data-sleeve-line":model.line, class:"sleeve-anno" });
  const TICK=3.5, sc=Math.abs(c2p(1,0)[0]-c2p(0,0)[0]);
  const LY=window.sleeveAnnotation.layout(model, sc);   // 화면 배율 기준 배치(겹치면 이동+리더선, 그래도 안 되면 번호 표식+번호 설명)
  if(LY.compact) g.setAttribute("data-anno-compact","1");
  if((model.zones||[]).some(z=>z.cls==="cut")){   // 소매 Ⓠ 잘라내는 영역: 회색 사선 무늬(표시 전용)
    const defs=E("defs",{}), pat=E("pattern",{ id:"capSleeveCutHatch", patternUnits:"userSpaceOnUse", width:6, height:6, patternTransform:"rotate(45)" });
    pat.appendChild(E("rect",{ x:0, y:0, width:6, height:6, fill:"rgba(148,163,184,.12)" }));
    pat.appendChild(E("line",{ x1:0, y1:0, x2:0, y2:6, stroke:"#94A3B8", "stroke-width":1.1 }));
    defs.appendChild(pat); g.appendChild(defs);
  }
  (model.zones||[]).forEach(z=>g.appendChild(E("polygon",{ points:z.pts.map(p=>c2p(p.x,p.y).join(",")).join(" "), class:"sleeve-anno-"+z.cls, "data-anno":"zone-"+z.id })));
  (model.refs||[]).forEach(r=>{ const [x1,y1]=c2p(r.from.x,r.from.y), [x2,y2]=c2p(r.to.x,r.to.y); g.appendChild(E("line",{ x1,y1,x2,y2, class:"sleeve-anno-"+r.cls, "data-anno":"ref-"+r.id })); });
  (model.dims||[]).forEach(d=>{
    const h=d.axis==="h";
    const a=h?{x:d.from.x,y:d.at}:{x:d.at,y:d.from.y}, b=h?{x:d.to.x,y:d.at}:{x:d.at,y:d.to.y};
    const [ax,ay]=c2p(a.x,a.y), [bx,by]=c2p(b.x,b.y), [fx,fy]=c2p(d.from.x,d.from.y), [tx,ty]=c2p(d.to.x,d.to.y);
    g.appendChild(E("line",{ x1:fx,y1:fy,x2:ax,y2:ay, class:"sleeve-anno-ext", "data-anno":"ext-"+d.id+"-a" }));
    g.appendChild(E("line",{ x1:tx,y1:ty,x2:bx,y2:by, class:"sleeve-anno-ext", "data-anno":"ext-"+d.id+"-b" }));
    g.appendChild(E("line",{ x1:ax,y1:ay,x2:bx,y2:by, class:"sleeve-anno-dim", "data-anno":"dim-"+d.id }));
    [[ax,ay],[bx,by]].forEach(([x,y])=>g.appendChild(h?E("line",{ x1:x,y1:y-TICK,x2:x,y2:y+TICK, class:"sleeve-anno-tick" }):E("line",{ x1:x-TICK,y1:y,x2:x+TICK,y2:y, class:"sleeve-anno-tick" })));
  });
  (model.leaders||[]).forEach(l=>{ const [x1,y1]=c2p(l.from.x,l.from.y), [x2,y2]=c2p(l.toAt.x,l.toAt.y); g.appendChild(E("line",{ x1,y1,x2:x2+l.toPx.dx,y2:y2+l.toPx.dy, class:"sleeve-anno-leader", "data-anno":"leader-"+l.id })); });
  LY.leaders.forEach(l=>{ const [x1,y1]=c2p(l.at.x,l.at.y); g.appendChild(E("line",{ x1,y1,x2:x1+l.toPx.dx,y2:y1+l.toPx.dy, class:"sleeve-anno-leader", "data-anno":"moved-"+l.id })); });
  (model.marks||[]).forEach(mk=>{ const [x,y]=c2p(mk.at.x,mk.at.y); g.appendChild(E("circle",{ cx:x, cy:y, r:2.6, class:"sleeve-anno-mark sleeve-anno-"+mk.cls, "data-anno":"mark-"+mk.id })); });
  LY.items.forEach(t=>{ const [x,y]=c2p(t.at.x,t.at.y); g.appendChild(E("text",{ x:x+t.dx, y:y+t.dy, class:"sleeve-anno-text sleeve-anno-"+(t.dim?"dim":t.cls), "text-anchor":t.anchor, "data-anno-text":t.dim?"dim-"+t.id:t.id }, t.text)); });
  LY.tags.forEach(t=>{ const [x,y]=c2p(t.at.x,t.at.y); g.appendChild(E("circle",{ cx:x+t.dx, cy:y+t.dy, r:6.5, class:"sleeve-anno-tag", "data-anno":"tag-"+t.n })); g.appendChild(E("text",{ x:x+t.dx, y:y+t.dy+3.2, class:"sleeve-anno-tagtext", "text-anchor":"middle", "data-anno-text":"tag-"+t.n }, t.label)); });
  grp.appendChild(g);
}

// 요크 이음선 Ⓠ 제작 정보(표시 전용): 조각명 넷 + «이음선» 글자. 수치는 만들지 않는다. geometry·hit·계측·hash 무관.
function _yokeModeOf(g){ return !!(g && g.frontBody && g.backBody && ((g.frontYoke && g.backYoke) || g.shoulderYoke)); }   // Ⓠ~Ⓣ = 요크 둘 · Ⓤ = 어깨 요크 한 장
// 프린세스 라인 Ⓔ: 중심·옆 조각 네 장(전체 앞/뒤판은 그리지 않는다). 패턴선 도구는 요크 모드와 같은 이유로 잠긴다.
function _princessModeOf(g){ return !!(g && g.frontCenter && g.frontSide && g.backCenter && g.backSide); }
// 사용자 패턴선(front·back·sleeve) 표시 여부 — 요크·프린세스 모드에서는 그리지 않는다(데이터는 유지). 아래 render 와 선택 보정이 공유.
function _designPatternLinesShown(g){ return !_yokeModeOf(g) && !_princessModeOf(g); }
// rect 밖 선택 보정(designLineTool.resolveSelectPiece)이 고를 수 있는 선 = 화면에 실제로 그려진 **비관리** 사용자 선만.
//   관리선(소매산·칼라 본체)·카라·다른 피스명·조각 geometry 가 없는 피스(사라진 소매)·요크/프린세스 모드·빈 세그먼트 = false(종전 rect 규칙만).
function _designLinePickable(dp, pl){
  if(!dp || !dp.working || !pl || pl.managedBy || !Array.isArray(pl.segments) || !pl.segments.length) return false;
  if(pl.piece !== "front" && pl.piece !== "back" && pl.piece !== "sleeve") return false;
  const g=dp.working.geometry;
  if(!g || !_designPatternLinesShown(g)) return false;
  return !!(window.designLayout && window.designLayout.bboxOf(g, pl.piece));
}
window.designLinePickable = _designLinePickable;
function _appendPrincessAnnotation(grp, model, pc){
  if(!model) return;
  const g=E("g",{ "data-design-princess":"annotation", "data-anno-piece":pc, class:"yoke-anno" });
  model.labels.filter(l=>l.piece===pc).forEach(l=>{
    const [x,y]=c2p(l.at.x,l.at.y);
    g.appendChild(E("text",{ x, y, class:"yoke-anno-title", "text-anchor":"middle", "data-anno-text":l.key }, l.text));
  });
  model.seams.filter(l=>l.piece===pc).forEach(l=>{
    const [x,y]=c2p(l.at.x,l.at.y);
    g.appendChild(E("text",{ x, y:y-5, class:"yoke-anno-seam", "text-anchor":"middle", "data-anno-text":l.key+"-seam" }, l.text));
  });
  (model.notes||[]).filter(l=>l.piece===pc).forEach(l=>{
    const [x,y]=c2p(l.at.x,l.at.y);
    g.appendChild(E("circle",{ cx:x, cy:y, r:3, class:"yoke-anno-seam", "data-anno-text":l.key+"-dot" }));
    g.appendChild(E("text",{ x:x+8, y:y+4, class:"yoke-anno-seam", "text-anchor":"start", "data-anno-text":l.key }, l.text));
  });
  grp.appendChild(g);
}
function _appendYokeAnnotation(grp, model, pc){
  if(!model) return;
  const g=E("g",{ "data-design-yoke":"annotation", "data-anno-piece":pc, class:"yoke-anno" });
  model.labels.filter(l=>l.piece===pc).forEach(l=>{
    const [x,y]=c2p(l.at.x,l.at.y);
    g.appendChild(E("text",{ x, y, class:"yoke-anno-title", "text-anchor":"middle", "data-anno-text":l.key }, l.text));
  });
  model.seams.filter(l=>l.piece===pc).forEach(l=>{
    const [x,y]=c2p(l.at.x,l.at.y);
    g.appendChild(E("text",{ x, y:y-5, class:"yoke-anno-seam", "text-anchor":"middle", "data-anno-text":l.key+"-seam" }, l.text));
  });
  (model.gathers||[]).filter(l=>l.piece===pc).forEach(l=>{
    const [x,y]=c2p(l.at.x,l.at.y);
    g.appendChild(E("text",{ x, y:y+14, class:"yoke-anno-seam", "text-anchor":"middle", "data-anno-text":l.key+"-gather" }, l.text));
  });
  grp.appendChild(g);
}

// 카라 hit rect(collar-body manual 편집 시에만): designLineTool.pieceAt 이 "collar" 를 해석하도록.
// 레이아웃 드래그는 designLayout 이 collar 를 PIECES 에서 제외해 무시한다(=편집 전용 hit).
function _appendCollarHitRect(root, collarDraft, off, scale){
  if(!window.designLayout || !window.designLayout.bboxOfStand) return;
  let bb=null;
  const add=(g)=>{ if(!g||!Array.isArray(g.outline)||!g.outline.length) return; const b=window.designLayout.bboxOfStand(g); if(!b) return; bb=bb?{minX:Math.min(bb.minX,b.minX),minY:Math.min(bb.minY,b.minY),maxX:Math.max(bb.maxX,b.maxX),maxY:Math.max(bb.maxY,b.maxY)}:b; };
  add(collarDraft.standGeometry); add(collarDraft.body && collarDraft.body.geometry); add(collarDraft.standalone && collarDraft.standalone.geometry);
  if(!bb) return;
  const [x1,y1]=c2p(bb.minX,bb.minY), [x2,y2]=c2p(bb.maxX,bb.maxY), pad=3;
  root.appendChild(E("rect",{ x:Math.min(x1,x2)-pad, y:Math.min(y1,y2)-pad, width:Math.abs(x2-x1)+2*pad, height:Math.abs(y2-y1)+2*pad,
    fill:"transparent", class:"design-layout-hit", "data-layout-piece":"collar", transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")" }));
}

// extra(선택) = 화면에 그려진 소매 파생 몸판 외곽 bbox(Ⓡ~Ⓩ 작업 중 — designLineTool.displayedDerivedPiece 와 같은 표시 조건).
//   파생 몸판이 원래 몸판 밖으로 나온 부분(예: Ⓩ 프렌치 소매 연장)도 클릭이 이 피스로 잡히게 hit 범위를 합친다(표시 전용 · 형상 무변경).
function _appendDesignHitRect(root, geometry, pieceName, off, scale, extra){
  if (!window.designLayout) return;
  let bb = window.designLayout.bboxOf(geometry, pieceName);
  if (!bb) return;
  if (extra) bb = { minX: Math.min(bb.minX, extra.minX), minY: Math.min(bb.minY, extra.minY), maxX: Math.max(bb.maxX, extra.maxX), maxY: Math.max(bb.maxY, extra.maxY) };
  const [x1,y1]=c2p(bb.minX,bb.minY), [x2,y2]=c2p(bb.maxX,bb.maxY);
  // 패딩은 auto 배치 최소 간격(5cm)이 fit 하한 zoom(0.2)에서 만드는 픽셀 간격(≈11px)의
  // 절반 미만이어야 좁은 화면에서 body/sleeve hit rect 가 겹치지 않는다.
  const pad=3;
  const r=E("rect",{
    x:Math.min(x1,x2)-pad, y:Math.min(y1,y2)-pad,
    width:Math.abs(x2-x1)+2*pad, height:Math.abs(y2-y1)+2*pad,
    fill:"transparent", class:"design-layout-hit", "data-layout-piece":pieceName, "data-hit-extent": extra ? "derived" : "original",
    transform:"translate("+(off.dx*scale)+","+(off.dy*scale)+")"
  });
  root.appendChild(r);
}

// Design 투명 hit layer 내용(피스 hit rect + 편집 중 카라). render() 가 부르고, 회귀(lineAutoSelectCheck)가 같은 함수를 직접 부른다.
//   앞·뒤판은 화면에 그려진 소매 파생 몸판(designLineTool.displayedDerivedPiece — 차단·미완성이면 null)의 외곽 범위까지 hit 에 합친다.
function _appendDesignHitLayer(hitRoot, dp, pieces, L, scale){
  const _dlt = window.designLineTool;
  pieces.forEach(pc => {
    const _dpc = (pc === "front" || pc === "back") && _dlt && _dlt.displayedDerivedPiece ? _dlt.displayedDerivedPiece(dp, pc) : null;
    _appendDesignHitRect(hitRoot, dp.working.geometry, pc, L[pc], scale, _dpc ? window.designLayout.bboxOfStand({ outline: _dpc.outline }) : null);
  });
  // 카라 hit rect 는 collar-body manual 편집 시에만(그 외엔 카라 비상호작용).
  if (dp.working.collarDraft && dp.working.collarDraft.body && dp.working.collarDraft.body.mode === "manual")
    _appendCollarHitRect(hitRoot, dp.working.collarDraft, L.collar || { dx: 0, dy: 0 }, scale);
}

function render(){
  const W_=svg.clientWidth||900, H_=svg.clientHeight||700;
  svg.innerHTML="";

  // 격자: 치수를 입력하기 전에도 빈 작업장처럼 항상 표시
  const gg=E("g");
  const step=SC*viewZ;
  for(let x=0;x<W_;x+=step)gg.appendChild(line(x,0,x,H_,"grid-m"));
  for(let y=0;y<H_;y+=step)gg.appendChild(line(0,y,W_,y,"grid-m"));
  for(let x=0;x<W_;x+=step*5)gg.appendChild(line(x,0,x,H_,"grid-M"));
  for(let y=0;y<H_;y+=step*5)gg.appendChild(line(0,y,W_,y,"grid-M"));
  svg.appendChild(gg);

  // ── design stage 분기 (D3a) ──────────────────
  // grid 직후, 라이브 원형 재계산(createDraft) 전에 갈라진다. design 화면은 실시간
  // 원형을 다시 그리지 않고 designProject 의 고정 reference + mutable working 만
  // grid 위에 올린다(z-order: grid → reference → working). view-only(pointer-events:none).
  // ⚠️ 초기 render()는 ui.js(getter) 로드 전에 실행될 수 있으므로 안전하게 검사한다.
  const designActive = typeof window.isDesignStageActive === "function" && window.isDesignStageActive();
  if (designActive) {
    // design 신호인데 project 가 없으면 **조용히 draft 로 fallback 하지 않고** 명시적 실패한다
    // (빈 design 캔버스를 정직하지 않게 보여주지 않는다). 정상 흐름에선 setWorkspaceStage 가
    // hasProject 로 게이트하므로 도달하지 않는다.
    const dp = window.designWorkflow && window.designWorkflow.current();
    if (!dp) { const e = new Error("render: design-project-missing"); e.reason = "design-project-missing"; throw e; }
    // ── 배치 offset(cm) — 형상은 안 움직이고 SVG transform 으로만 이동 ──
    // 앞판/뒤판/소매 **각각** 독립 offset(shared 는 앞판을 따른다). 전역 z-order 필수:
    // 모든 reference 가 모든 working 보다 아래(회색이 남색을 안 가림).
    //   grid → reference root(front,back,sleeve) → working root(front,back,sleeve) → hit layer
    // reference·working 에 **같은 offset** 을 적용해 함께 움직인다. geometry 좌표 불변.
    const L = window.designLayout
      ? window.designLayout.ensureLayout(dp)
      : { front:{dx:0,dy:0}, back:{dx:0,dy:0}, sleeve:{dx:0,dy:0} };
    const scale = SC * viewZ;
    const tf = (o) => "translate(" + (o.dx * scale) + "," + (o.dy * scale) + ")";
    const EMPTY = { outline: [], construction: [] };
    // shared(허리다트 c 다리)는 앞판 서브셋에 포함 → 앞판 offset 과 함께 이동.
    // 허리 이음선 Ⓜ 의 페플럼은 그 짝(앞/뒤)의 offset 을 따르고, 표시만 허리 아래로 내려 겹치지 않게 한다
    //   (designLayout.peplumDisplayPiece — 좌표 사본, geometry 불변). 없으면 키 자체를 넣지 않는다.
    const withPep = (sub, g, key) => {
      const pp = window.designLayout && g[key] ? window.designLayout.peplumDisplayPiece(g, key) : null;
      if (pp) sub[key] = pp;
      return sub;
    };
    // 요크 이음선 Ⓠ: 요크가 있으면 **전체 앞/뒤판(과 shared)을 그리지 않고** 요크+몸판만 그린다(중복 렌더 방지).
    //   몸판은 표시만 요크 아래 3cm 로 내리고 짝(앞/뒤)의 offset 을 따른다 — geometry 좌표 불변.
    const withYoke = (sub, g, side) => {
      sub[side + "Yoke"] = g[side + "Yoke"];
      const bd = window.designLayout ? window.designLayout.peplumDisplayPiece(g, side + "Body") : null;
      if (bd) sub[side + "Body"] = bd;
      return sub;
    };
    // Ⓤ: 어깨 요크는 한 장이고 좌표계가 뒤(back) 쪽이다 → 뒤 서브셋이 어깨 요크 + 뒤 몸판을, 앞 서브셋은 앞 몸판만 그린다.
    const bodyOnly = (g, side) => { const sub = { front: EMPTY, back: EMPTY, shared: EMPTY, sleeve: EMPTY }; const bd = window.designLayout ? window.designLayout.peplumDisplayPiece(g, side + "Body") : null; if (bd) sub[side + "Body"] = bd; return sub; };
    // 프린세스 Ⓔ: 중심·옆 조각 네 장을 **좌표 그대로**(표시 내림 없음) 앞/뒤 서브셋에 나눠 담는다.
    const princessSub = (g, side) => ({ front: EMPTY, back: EMPTY, shared: EMPTY, sleeve: EMPTY, [side + "Center"]: g[side + "Center"], [side + "Side"]: g[side + "Side"] });
    const frontSub  = (g) => _princessModeOf(g) ? princessSub(g, "front")
      : g.shoulderYoke && g.frontBody ? bodyOnly(g, "front")
      : g.frontYoke && g.frontBody ? withYoke({ front: EMPTY, back: EMPTY, shared: EMPTY, sleeve: EMPTY }, g, "front")
      : withPep({ front: g.front, back: EMPTY, shared: g.shared, sleeve: EMPTY }, g, "frontPeplum");
    const backSub   = (g) => _princessModeOf(g) ? princessSub(g, "back")
      : g.shoulderYoke && g.backBody ? (() => { const sub = bodyOnly(g, "back"); sub.shoulderYoke = g.shoulderYoke; return sub; })()
      : g.backYoke && g.backBody ? withYoke({ front: EMPTY, back: EMPTY, shared: EMPTY, sleeve: EMPTY }, g, "back")
      : withPep({ front: EMPTY, back: g.back, shared: EMPTY, sleeve: EMPTY }, g, "backPeplum");
    const sleeveSub = (g) => ({ front: EMPTY, back: EMPTY, shared: EMPTY, sleeve: g.sleeve });
    const SUBS = [["front", frontSub], ["back", backSub], ["sleeve", sleeveSub]];
    const piece = (buildFn, sub, off, pc) => {
      const grp = buildFn(sub); grp.setAttribute("transform", tf(off)); grp.setAttribute("data-layout-piece", pc); return grp;
    };
    const mkRef  = (sub) => window.designRenderer.createReferenceGroup(sub);
    const mkWork = (sub) => window.designRenderer.createWorkingGroup(sub);

    const refRoot = E("g"); refRoot.setAttribute("data-design-root", "reference");
    const _slvRefChk = document.getElementById("chkSleeveRef");   // 원형 소매 비교 레이어(표시 전용, 기본 꺼짐) — 원형 데이터·geometry·계측은 그대로, 그리기만 숨긴다
    SUBS.forEach(([pc, sub]) => {
      const grp = piece(mkRef, sub(dp.referenceGeometry), L[pc], pc);
      if (pc === "sleeve" && !(_slvRefChk && _slvRefChk.checked)) { grp.setAttribute("display", "none"); grp.setAttribute("data-ref-hidden", "true"); }
      refRoot.appendChild(grp);
    });
    svg.appendChild(refRoot);

    const workRoot = E("g"); workRoot.setAttribute("data-design-root", "working");
    const _dlt = window.designLineTool || null;
    const _draft = (_dlt && _dlt.getDraft) ? _dlt.getDraft() : null;
    const _overlay = (_dlt && _dlt.getSelectionOverlay) ? _dlt.getSelectionOverlay() : null;
    const _snap = (_dlt && _dlt.getSnapHint) ? _dlt.getSnapHint() : null;
    const _mg = (_dlt && _dlt.getMeasureGuide) ? _dlt.getMeasureGuide() : null;
    // 페플럼 제작 정보(Ⓝ 에만 모델 존재, 토글 OFF 면 없음). 토글 행은 모델이 있을 때만 보인다.
    const _pepChk = document.getElementById("chkPeplumInfo"), _pepRow = document.getElementById("rowPeplumInfo");
    const _pepAll = (window.peplumAnnotation && dp.working.geometry) ? window.peplumAnnotation.buildModel(dp.working.geometry, dp.working.parameters && dp.working.parameters.body) : null;
    if(_pepRow) _pepRow.hidden = !(_pepAll && (_pepAll.front || _pepAll.back));
    const _pepOn = _pepAll && (!_pepChk || _pepChk.checked);
    const _slvInfoChk = document.getElementById("chkSleeveInfo");   // 소매 제작 정보 표시 토글(기본 켜짐)
    SUBS.forEach(([pc, sub]) => {
      const grp = piece(mkWork, sub(dp.working.geometry), L[pc], pc);
      // 요크 모드에서는 패턴선 도구가 꺼져 있고, 기존 패턴선은 **전체 몸판 좌표**라 요크·몸판 표시와 어긋나므로 그리지 않는다
      //   (데이터는 그대로 — 다른 프리셋으로 돌아가면 다시 보인다).
      if (_designPatternLinesShown(dp.working.geometry)) _appendPatternLines(grp, dp.working.patternLines, pc);   // 사용자 패턴선(working 전용, 피스 transform 동승)
      if (_princessModeOf(dp.working.geometry)) _appendPrincessAnnotation(grp, window.designLayout && window.designLayout.princessLabels(dp.working.geometry), pc);
      if (_yokeModeOf(dp.working.geometry)) _appendYokeAnnotation(grp, window.designLayout && window.designLayout.yokeLabels(dp.working.geometry), pc);
      // 수동 외곽 수정(2026-11-06)이 반영된 소매에는 프리셋 제도 공정·치수 표시를 그리지 않는다(수정 전 계산값을 현재 형상의 실측처럼 보이지 않게 · 현재 실측은 소매 탭).
      if (pc === "sleeve" && window.sleeveAnnotation && !(window.sleeveOutlineEdit && window.sleeveOutlineEdit.isActive(dp))) {   // 소매 Ⓐ/Ⓑ/Ⓒ 제작 정보(표시 전용). 기본 소매는 모델 없음 → 기존 표시 그대로. 토글은 설명 오버레이만 끈다.
        const _hPcChk = document.getElementById("chkSleeveHPieces");   // Ⓗ 원래 종이 조각(녹색) 표시 — 기본 켜짐(표시 전용)
        const _sm = window.sleeveAnnotation.buildModel(dp, { pieces: !_hPcChk || _hPcChk.checked });
        if (_sm) { grp.setAttribute("data-sleeve-line", _sm.line); if (!_slvInfoChk || _slvInfoChk.checked) _appendSleeveAnnotation(grp, _sm); }
        // 소매 Ⓗ «벌리기 전 절개 도안(참고)»(표시 전용, 기본 켜짐 — chkSleeveHRef). Ⓗ 가 아니면 모델 없음.
        const _hRefChk = document.getElementById("chkSleeveHRef");
        if (_sm && (_sm.line === "H" || _sm.line === "I" || _sm.line === "J" || _sm.line === "K" || _sm.line === "L" || _sm.line === "M" || _sm.line === "N" || _sm.line === "O" || _sm.line === "P" || _sm.line === "Q") && (!_hRefChk || _hRefChk.checked) && window.sleeveAnnotation.refModel) {
          const _rm = window.sleeveAnnotation.refModel(dp, Math.abs(c2p(1,0)[0]-c2p(0,0)[0]), { mainVisible: !_slvInfoChk || _slvInfoChk.checked });
          if (_rm) _appendSleeveAnnotation(grp, _rm);
        }
      }
      if (pc === "sleeve") _appendSleeveCuff(grp, dp, !_slvInfoChk || _slvInfoChk.checked);   // 소매 Ⓐ 커프스 조각 + 트임 ④ 덧단(P.91) — 커프스가 없으면 아무것도 안 그린다
      if ((pc === "front" || pc === "back") && window.sleeveAnnotation && window.sleeveAnnotation.bodiceMarks && (!_slvInfoChk || _slvInfoChk.checked)) {   // 소매 Ⓠ 몸판 달림 끝(표시 전용)
        const _bm = window.sleeveAnnotation.bodiceMarks(dp), _m = _bm && _bm[pc];
        if (_m) { const _g = E("g", { "data-design-sleeve": "bodice-attach", "data-anno-piece": pc, class: "sleeve-anno" }), [_x, _y] = c2p(_m.at.x, _m.at.y);
          _g.appendChild(E("circle", { cx: _x, cy: _y, r: 2.6, class: "sleeve-anno-mark sleeve-anno-notch", "data-anno": "mark-attach-" + pc }));
          _g.appendChild(E("text", { x: _x + (pc === "back" ? -6 : 6), y: _y - 5, class: "sleeve-anno-text sleeve-anno-ref", "text-anchor": pc === "back" ? "end" : "start", "data-anno-text": "attach-" + pc }, _m.text));
          grp.appendChild(_g); }
      }
      if (_pepOn && _pepAll[pc]) _appendPeplumAnnotation(grp, _pepAll[pc], dp.working.geometry.waistSeam ? window.designLayout.peplumDrop(dp.working.geometry, pc + "Peplum") : 0);
      if ((pc === "front" || pc === "back") && window.sleeveAnnotation && window.sleeveAnnotation.dolmanBodice) {   // 소매 Ⓡ 돌먼(몸판 설명 글자 뒤 — 그 글자를 피해 배치): 파생 몸판 재단선(항상) + 제도 레이어·비교(토글)
        const _db = window.sleeveAnnotation.dolmanBodice(dp); if (_db && _db[pc]) _appendDolmanBodice(grp, _db[pc], pc, !_slvInfoChk || _slvInfoChk.checked);
      }
      if (_draft && _draft.piece === pc) _appendPatternLinePreview(grp, _draft);       // 작성 중 preview(미커밋)
      if (_mg && _mg.piece === pc) _appendMeasureGuide(grp, _mg, L[pc], scale, W_, H_);   // 그리기 거리 안내(직선·가로/세로·선 따라 · 2026-11-08)
      if (_overlay && _overlay.piece === pc) _appendSelectionOverlay(grp, _overlay);   // 선택 선 편집 overlay
      if (_snap && _snap.piece === pc) _appendSnapHint(grp, _snap.point);              // 흡착 표시(cyan)
      workRoot.appendChild(grp);
    });
    svg.appendChild(workRoot);

    // 파트 분리 미리보기(있을 때만): working 위, hit layer 아래. 두 파트 다른 색.
    //   파트는 원래 몸판 ring 을 자른 결과다 → 소매 파생 몸판 맥락(Ⓡ~Ⓩ 작업 중·완료본)에서는 그리지 않는다(원래 형상 조각을 파생 몸판 위에 섞지 않음 · 데이터는 그대로).
    //   소매 파트(2026-11-05)는 출처 결속(현재 소매 완료본·몸판·절개선)이 맞을 때만 그린다 — 판정은 designLineTool.visibleParts 하나.
    const _parts = (Array.isArray(dp.working.parts) && dp.working.parts.length && _dlt && _dlt.visibleParts) ? _dlt.visibleParts(dp) : [];
    if (_parts.length) {
      const partsRoot = E("g"); partsRoot.setAttribute("data-design-root", "parts");
      _appendParts(partsRoot, _parts, L, scale);
      svg.appendChild(partsRoot);
    }
    // 외곽 대체선 파생 미리보기(있을 때만): 원본 유지한 채 파생 외곽선을 다른 색으로.
    //   출처 결속(선·작업 외곽·소매 완료본 — 2026-11-06)이 맞을 때만 그린다. 판정은 designLineTool.visibleBoundaryPreview 하나(빠른 판정 · 무거운 완료본 재계산 없음).
    const _bp = (dp.working.boundaryPreview && _dlt && _dlt.visibleBoundaryPreview) ? _dlt.visibleBoundaryPreview(dp) : null;
    if (_bp) {
      const bRoot = E("g"); bRoot.setAttribute("data-design-root", "boundary");
      _appendBoundaryPreview(bRoot, _bp, L, scale);
      svg.appendChild(bRoot);
    }
    // 합성 디자인 외곽선(있을 때만): 여러 대체선 합성 결과. 원본 위 다른 색.
    //   프린세스 모드에선 그리지 않는다 — 그 외곽은 이미 네 조각(곡선 밑단 포함)으로 나뉘어 그려진다(통짜 외곽을 겹쳐 그리면 옆 조각 회전과 어긋난다).
    if (dp.working.designOutline && !_princessModeOf(dp.working.geometry)) {
      const dRoot = E("g"); dRoot.setAttribute("data-design-root", "design-outline");
      _appendDesignOutline(dRoot, dp.working.designOutline, L, scale);
      svg.appendChild(dRoot);
    }
    // 옆선 길이 상시 표시(2026-11-08): 외곽선(합성 포함)이 그려진 뒤 — 실제 그려진 선 색을 읽는다.
    if (_dlt && _dlt.sideSeamLabels) {
      const sRoot = E("g"); sRoot.setAttribute("data-design-root", "seam-length"); svg.appendChild(sRoot);
      _appendSeamLengthLabels(sRoot, _dlt.sideSeamLabels(dp), L, scale, dp);
      // 그리기 거리 안내 글자가 옆선 라벨과 겹치면 안내 글자만 아래로 비켜 둘 다 읽히게(표시 전용 · 최대 4번)
      const _gt = Array.prototype.slice.call(svg.querySelectorAll("text[data-measure-text]")), _st = Array.prototype.slice.call(sRoot.querySelectorAll("text"));
      if (_gt.length && _st.length && _gt[0].getBoundingClientRect) {
        const _hit = () => _gt.some(t => { const a = t.getBoundingClientRect(); return _st.some(u => { const b = u.getBoundingClientRect(); return a.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }); });
        for (let k = 0; k < 4 && _hit(); k++) _gt.forEach(t => t.setAttribute("y", String(+t.getAttribute("y") + 18)));
      }
    }
    // 앞중심 여밈 파생(있을 때만): 현재 유효 앞판 외곽에서 파생한 여밈 스트립.
    if (dp.working.frontPlacket) {
      const pRoot = E("g"); pRoot.setAttribute("data-design-root", "placket");
      _appendPlacket(pRoot, dp.working.frontPlacket, L, scale);
      svg.appendChild(pRoot);
    }
    if (dp.working.frontPlacket && dp.working.frontButtons) {
      const bRoot = E("g"); bRoot.setAttribute("data-design-root", "buttons");
      _appendButtons(bRoot, dp.working.frontButtons, L, scale);
      svg.appendChild(bRoot);
    }
    // 디테일 «앞 주머니» 부착 위치(적용돼 있고 최종 몸판 위에서 유효할 때만 · 표시 전용): 앞판 위 점선 오각형 + 이름. 형상·hash 무관.
    if (dp.working.pocket && window.designPocket && window.designPocket.previewFor) {
      // 도면에서 끄는 중이면 그 미리보기 사본(designPocketEdit · 걸리면 invalid 표시) — 적용값은 놓을 때만 바뀐다.
      const _pv = (window.designPocketEdit && window.designPocketEdit.draftPreview(dp)) || window.designPocket.previewFor(dp);
      if (_pv && _pv.ok) {
        const kRoot = E("g"); kRoot.setAttribute("data-design-root", "pocket");
        _appendPocketMark(kRoot, _pv, L, scale);
        svg.appendChild(kRoot);
      }
    }
    // 카라 스탠드 파생(있을 때만): 별도 조각(L.collar offset). 몸판 hash 변경 시 standGeometry=null 로 숨김.
    if (dp.working.collarDraft && (dp.working.collarDraft.standGeometry || dp.working.collarDraft.body || dp.working.collarDraft.onePiece || dp.working.collarDraft.openCollar || dp.working.collarDraft.tip || dp.working.collarDraft.joined || dp.working.collarDraft.flat || dp.working.collarDraft.sailor || dp.working.collarDraft.bow || dp.working.collarDraft.frill || dp.working.collarDraft.hood || dp.working.collarDraft.tailored || dp.working.collarDraft.shawl || dp.working.collarDraft.standalone)) {
      const cOff = L.collar || { dx: 0, dy: 0 };
      const cRoot = E("g"); cRoot.setAttribute("data-design-root", "collar");
      _appendCollarStand(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarStandalone(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarBody(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarOnePiece(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarOpen(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarWingTip(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarBandOnePiece(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarFlat(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarSailor(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarBow(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarFrill(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarHood(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarTailored(cRoot, dp.working.collarDraft, cOff, scale);
      _appendCollarShawl(cRoot, dp.working.collarDraft, cOff, scale);
      // 제도 보조수치(카라 탭·토글 ON·유효 모델일 때만, 매 렌더 새 그룹 — 중복 누적 없음).
      if (typeof window.collarAnnotationForRender === "function") _appendCollarAnnotation(cRoot, window.collarAnnotationForRender(), cOff, scale);
      // 관리형 collar-body 선(무효 시 빨강 점선) + 편집 overlay(카라 offset transform 동승).
      const cLineGrp = E("g"); cLineGrp.setAttribute("transform", tf(cOff));
      _appendPatternLines(cLineGrp, dp.working.patternLines, "collar");
      if (_draft && _draft.piece === "collar") _appendPatternLinePreview(cLineGrp, _draft);
      if (_overlay && _overlay.piece === "collar") _appendSelectionOverlay(cLineGrp, _overlay);
      if (_snap && _snap.piece === "collar") _appendSnapHint(cLineGrp, _snap.point);
      cRoot.appendChild(cLineGrp);
      svg.appendChild(cRoot);
    }

    // 투명 hit layer(최상단): reference/working 은 pointer-events:none, hit rect 만 잡는다.
    const hitRoot = E("g"); hitRoot.setAttribute("data-design-root", "hit");
    _appendDesignHitLayer(hitRoot, dp, SUBS.map(([pc]) => pc), L, scale);
    svg.appendChild(hitRoot);
    // 디테일 «앞 주머니» 도면 편집층(hit layer 위 · 디테일 탭 + 선 도구 off 일 때만 · js/designPocketEdit.js)
    if (window.designPocketEdit) window.designPocketEdit.appendLayer(svg, dp, L, scale);

    const sb = document.getElementById("sb");
    if (sb) sb.textContent = t("note.render.design-source", { id: dp.sourceBlock.id, v: dp.sourceBlock.version });
    if (window.designDoneMarks) window.designDoneMarks.apply();   // 완료 표시(녹색 외곽·«소매/카라 완료» 글자 · 캐시만 읽음 · UI 전용)
    if (window.designLineQuickBar) window.designLineQuickBar.sync();   // 패턴선 «선 가까이» 막대: 방금 그린 SVG 기준으로 위치·상태(UI 전용)
    return; // 라이브 원형 draw(gRef/pattern/sleeve/overlay/layerVisibility/statusBar) 전부 skip
  }

  const B=n("inpB"), W=n("inpW"), BL=n("inpBL");
  if(!B||!W||!BL){
    const capAdjVal = document.getElementById("capAdjVal");
    if(capAdjVal) capAdjVal.textContent = n("inpCapAdj").toFixed(1);
    const sb = document.getElementById("sb");
    if(sb) sb.textContent = t("note.render.enter-measurements");
    return;
  }

  const bodyMeasureKey = getBodyMeasureKey();
  const sleeveMeasureKey = getSleeveMeasureKey();
  if(lastBodyMeasureKey && lastBodyMeasureKey !== bodyMeasureKey){
    resetCurveHandles();
    loadSavedCurveForCurrentMeasurements(false);
  } else if(!state.sleeveEditMode && lastSleeveMeasureKey && lastSleeveMeasureKey !== sleeveMeasureKey){
    // 소매산 편집 중에는 소매 핸들을 리셋하지 않는다
    resetSleeveCurveHandles();
    restoreSavedSleevePatternForCurrentSleeve(false);
  }
  lastBodyMeasureKey = bodyMeasureKey;
  lastSleeveMeasureKey = sleeveMeasureKey;

  const d=createDraft(B,W,BL);
  const{formula:f, pts:p, darts:dr}=d;

  // 핸들이 없으면 초기화 (패턴 생성 버튼 없이 바로 치수 입력한 경우)
  initHandles(f, p, B);


  // 기준선
  const gRef=E("g");
  gRef.appendChild(Ln({x:0,y:f.yBL()},{x:f.sw(),y:f.yBL()},"rBL"));
  gRef.appendChild(Ln({x:0,y:f.yWL()},{x:f.sw(),y:f.yWL()},"rWL"));
  // 레이블
  {const[,py]=c2p(0,f.yBL());gRef.appendChild(E("text",{x:70,y:py+4,"font-size":9,fill:"#a0c4e8","text-anchor":"end"},"BL"));}
  {const[,py]=c2p(0,f.yWL());gRef.appendChild(E("text",{x:70,y:py+4,"font-size":9,fill:"#f0a888","text-anchor":"end"},"WL"));}
  svg.appendChild(gRef);

  // ── 체크박스 상태 (한 번만 읽기) ─────────────
  const showBase    = document.getElementById("chkBase")?.checked    !== false;
  const showDart    = document.getElementById("chkDartWaist")?.checked !== false;
  const showDep     = document.getElementById("chkDep")?.checked     === true;
  const showPattern = document.getElementById("chkPattern")?.checked !== false;
  const showGuide   = document.getElementById("chkGuide")?.checked   === true;
  window.__showGuide = showGuide;
  const showDim     = document.getElementById("chkDim")?.checked     === true;

  // ── 다트 미리 계산 ───────────────────────────
  // gen-0 허리다트는 엔진 단일 원천(buildGen0WaistDarts). 다트이동이 적용된 side 는 엔진이 carry 한
  //   payload(a,b / d,e,f)를 대신 쓴다 — base 를 중복 그리지 않는다. 미적용 side 는 base 그대로(c 는 다트가 아니라 그리지 않는다).
  const darts_ = buildGen0WaistDarts(f, p, dr);
  const waistCarry_ = {};
  [liveAppliedFront()?.waistDarts, liveAppliedBack()?.waistDarts].forEach(pl => {   // 지금 몸판과 같은 적용 결과만(출처 서명 · dartMove.js)
    if (pl) Object.keys(pl).forEach(k => { darts_[k] = pl[k].dart; waistCarry_[k] = pl[k].attach; });
  });
  darts_._carry = waistCarry_;

  const showBody = state.workMode !== "sleeve";
  const showSleeve = state.workMode !== "body";
  if(showBody){
    drawBaseLines(svg,f,p,dr,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
    drawDepLines(svg,f,p,dr,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
    drawPatternLines(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
    drawDarts(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
    drawDimLines(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
    drawPoints(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
  }
  // isMeasureDirty: 치수 변경 후 패턴 생성 버튼을 아직 안 눌렀으면 소매 패턴 그리지 않음
  if(showSleeve && !isMeasureDirty) drawSleeve(svg,f,p,dr,B,W,BL,showBase,showDart,showDep,showPattern,showDim);
  if(typeof drawDartMoveOverlay === 'function') drawDartMoveOverlay(svg, p);
  if(typeof syncDartStaleNotice === 'function') syncDartStaleNotice();   // 몸판이 바뀌어 쓰지 않는 다트 결과 안내
  applyLayerVisibility();
  updateStatusBar(f,p,dr,B,W,BL);
  // 소매 offset 을 실측 봉제선 outline 기준으로 맞춘다(재렌더 없이 그룹 transform 만 보정).
  if(window.draftLayout) window.draftLayout.afterDraftRender();
  if(window.designLineQuickBar) window.designLineQuickBar.sync();   // design 밖 → 막대 숨김
  if(window.draftI18n) window.draftI18n.apply();   // 원형 SVG·이세 카드·상태줄 글자를 지금 언어로(표시층 · 원래 한국어는 source() 로 읽는다)
}

// ══ DEBUG: 앞판/뒤판 색상 구분 (확인 후 제거) ══════════════
// DEBUG_COLORS = true  → 앞판 빨강 / 뒤판 파랑
// DEBUG_COLORS = false → 모두 기존 "pattern" 클래스 (검정)
const DEBUG_COLORS = true; // DEBUG
const DBG_FRONT = "#cc2222"; // DEBUG front
const DBG_BACK  = "#0066cc"; // DEBUG back
// LnC: 디버그 색상을 직접 주입하는 헬퍼
function LnC(a, b, cls, color){
  const el = Ln(a, b, cls);
  if(DEBUG_COLORS && color) el.setAttribute("style", `stroke:${color};`);
  return el;
}
// ════════════════════════════════════════════════════════════

function drawBaseLines(svg,f,p,dr,B,W,BL,showBase,showDart,showDep,showPattern,showDim){
  // ── 기초선 ①~⑭ ─────────────────────────────
  const g=E("g");
  g.setAttribute("id","layer-base");
  g.appendChild(Ln(p.A,      p.BACK_WL,  "base")); // ① 뒤중심
  g.appendChild(Ln(p.BACK_WL,p.FRONT_WL, "base")); // ② WL
  g.appendChild(Ln(p.B,      p.FRONT_WL, "base")); // ④ 앞중심
  g.appendChild(Ln({x:f.bw(),y:0},p.C,   "base")); // ⑥ 배폭선
  g.appendChild(Ln(p.A,{x:f.bw(),y:0},   "base")); // ⑦ A 수평선
  g.appendChild(Ln({x:0,y:f.yD()},p.D,   "base")); // ⑧ 8cm 수평선
  g.appendChild(Ln(p.FRONT_TL,p.B,        "base")); // ⑩ B점 수평선
  g.appendChild(Ln(p.FRONT_TL,p.FRONT_ARM,"base")); // ⑫ 앞품 수직선
  // ③ BL선 (base)
  g.appendChild(Ln({x:0,y:f.yBL()},{x:f.sw(),y:f.yBL()},"base"));
  // ⑬ G→F 수직, G→배폭선 수평
  g.appendChild(Ln(p.G,p.F,              "base")); // G→F 수직
  g.appendChild(Ln(p.G,{x:f.bw(),y:f.yG()},"base")); // G→배폭선 수평
  // ⑭ 옆선
  g.appendChild(Ln(p.SIDE_TOP,p.SIDE_BTM,"base"));
  if(showBase)svg.appendChild(g);

}

function drawDepLines(svg,f,p,dr,B,W,BL,showBase,showDart,showDep,showPattern,showDim){
  // ── 종속선 ───────────────────────────────────
  if(showDep){
    const dep=E("g");
    dep.appendChild(Ln(p.C,p.F,"dep"));
    dep.appendChild(lbl({x:(p.C.x+p.F.x)/2,y:p.C.y},t("canvas.draft-svg.cf-side"),"txt-dep",0,14));
    dep.appendChild(Ln(p.D,p.E,"dep"));
    dep.appendChild(lbl({x:(p.D.x+p.E.x)/2,y:p.D.y},t("canvas.draft-svg.e-back-width"),"txt-dep",0,-10));
    dep.appendChild(Ln(p.F,p.G,"dep"));
    dep.appendChild(lbl({x:p.F.x,y:(p.F.y+p.G.y)/2},"G depends F.x","txt-dep",6,0));
    svg.appendChild(dep);
  }

}

function drawPatternLines(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim){
  if(!showPattern) return;
  const gPat=E("g");

  // ── 공통 변수 계산 ───────────────────────────
  const circ = f.fnw(), fnd = f.fnd();
  const nTR = { x: f.sw(),      y: f.yB()     };
  const nTL = { x: f.sw()-circ, y: f.yB()     };
  const nBR = { x: f.sw(),      y: f.yB()+fnd };
  const nBL = { x: f.sw()-circ, y: f.yB()+fnd };
  const deg22 = 22 * Math.PI / 180;
  const shLen_ = (nTL.x-(f.sw()-f.fw())) / Math.cos(deg22);
  const FSP = {
    x: nTL.x - (shLen_+1.8)*Math.cos(deg22),
    y: nTL.y + (shLen_+1.8)*Math.sin(deg22)
  };
  const vx_=p.BP.x-p.G.x, vy_=p.BP.y-p.G.y;
  const len_=Math.hypot(vx_,vy_);
  const ux_=-vx_/len_, uy_=-vy_/len_;
  const da_=(B/4-2.5)*Math.PI/180;
  const GG = {
    x: p.BP.x+(ux_*Math.cos(da_)-uy_*Math.sin(da_))*len_,
    y: p.BP.y+(ux_*Math.sin(da_)+uy_*Math.cos(da_))*len_
  };
  // ── 뒤판 공통변수 ──────────────────────────
  const deg18 = 18 * Math.PI / 180;
  const bSNP  = { x: f.bnw(), y: 0        };
  const bND   = { x: f.bnw(), y: -f.bnd() };
  const _fSNP_x2 = f.sw() - f.fnw();
  const _armX2   = f.sw() - f.fw();
  const _fShLen2 = (_fSNP_x2 - _armX2) / Math.cos(deg22) + 1.8;
  const _bShLen2 = _fShLen2 + B/32 - 0.8;
  const bSP = {
    x: bND.x + _bShLen2 * Math.cos(deg18),
    y: bND.y + _bShLen2 * Math.sin(deg18)
  };
  const shDx=Math.cos(deg18), shDy=Math.sin(deg18);
  const t_=(p.E.x-bND.x)/shDx;
  const dartCenterT=t_+1.5;
  const dartCenter={ x:bND.x+dartCenterT*shDx, y:bND.y+dartCenterT*shDy };
  const dartLen_=B/32-0.8;
  const dartEnd_={ x:dartCenter.x+dartLen_*shDx, y:dartCenter.y+dartLen_*shDy };
  const eOnSh={ x:bND.x+t_*shDx, y:bND.y+t_*shDy };

  const segLen  = (p.F.x - p.SIDE_TOP.x) / 3 + 0.5;
  const segLen2 = (p.F.x - p.SIDE_TOP.x) / 3 + 0.8;
  const fAux = {
    x: p.F.x - segLen  * Math.cos(45 * Math.PI / 180),
    y: p.F.y - segLen  * Math.sin(45 * Math.PI / 180)
  };
  const cAux = {
    x: p.C.x + segLen2 * Math.cos(45 * Math.PI / 180),
    y: p.C.y - segLen2 * Math.sin(45 * Math.PI / 180)
  };

  const cv = {nTR,nTL,nBR,nBL,deg22,FSP,GG,deg18,bSNP,bND,bSP,shDx,shDy,dartCenter,dartEnd_,eOnSh,fAux,cAux};

  drawFrontNeck(svg,f,p,dr,B,W,BL,showPattern,showDep,showDim,gPat,cv);
  drawFrontArmhole(svg,f,p,dr,B,W,BL,showPattern,showDep,gPat,cv);
  drawBackNeck(svg,f,p,dr,B,W,BL,showPattern,showDep,gPat,cv);
  drawBackShoulder(svg,f,p,dr,B,W,BL,showPattern,showDep,showDim,gPat,cv);
  drawArmhole(svg,f,p,dr,darts_,B,W,BL,showPattern,showDep,gPat,cv);

  // 표시옵션 정리: 패턴선은 완성 외곽선만 남긴다.
  // 종속선/치수/편집 핸들은 각 옵션 또는 편집모드에서만 보이게 한다.
  if(!showDep){
    gPat.querySelectorAll('.dep,.pt-dep,.txt-dep').forEach(el=>el.remove());
  }
  if(!showDim){
    gPat.querySelectorAll('.dim').forEach(el=>el.remove());
    gPat.querySelectorAll('text').forEach(el=>{
      const fill = el.getAttribute('fill') || '';
      const txt = el.textContent || '';
      if(fill === '#e07800' || /^(\d+\.\d+)$/.test(txt)) el.remove();
    });
  }
  // 안내점 옵션: FSP/GG/G/F/BSP/SNP/BND/다트시작/다트끝/안내점 같은 점·라벨은 별도 옵션에서만 보인다.
  if(window.__showGuide !== true){
    gPat.querySelectorAll('.pt-main,.pt-dep').forEach(el=>el.remove());
    gPat.querySelectorAll('text').forEach(el=>{
      const fill = el.getAttribute('fill') || '';
      const txt = (el.textContent || '').trim();
      // 치수 글자(주황 fill 치수 · 숫자만)만 남긴다. 안내점 이름(FSP·GG·다트시작…)은 lbl() 로 그려 fill 이 없고 숫자도 아니라
      //   아래 조건만으로 이미 지워진다 — 예전의 이름 정규식(isGuideText)은 결과가 같아 뺐다(i18n 0단계 · 화면 글자로 판정하지 않음).
      const isDimText = fill === '#e07800' || /^-?\d+(\.\d+)?$/.test(txt);
      if(!isDimText) el.remove();
    });
  }
  // 편집 모드가 아닐 때는 핸들과 핸들 연결선을 숨긴다.
  if(!state.armEditMode && !state.neckEditMode){
    gPat.querySelectorAll('circle[style*="cursor:grab"],circle[style*="cursor: grab"]').forEach(el=>el.remove());
    gPat.querySelectorAll('line').forEach(el=>{
      const sw = String(el.getAttribute('strokeWidth') || el.getAttribute('stroke-width') || '');
      const dash = el.getAttribute('strokeDasharray') || el.getAttribute('stroke-dasharray') || '';
      if(dash === '3,2' && (sw === '0.8' || sw === '.8')) el.remove();
    });
  }
  svg.appendChild(gPat);

  // ── 다트이동 적용 결과: 앞판/뒤판 패턴선 대체 ──
  const hasDartMoveApplied = typeof dartMoveState !== 'undefined'
    && (liveAppliedFront() != null || liveAppliedBack() != null);
  if(hasDartMoveApplied){
    drawDartMoveApplied(svg, p, f, B);
  }
}

function drawPolylineFromPts(g, pts, cls = "pattern", color = null) {
  if (!pts || pts.length < 2) return;
  for (let i = 0; i < pts.length - 1; i++) {
    g.appendChild(LnC(pts[i], pts[i + 1], cls, color));
  }
}

function drawAppliedSegments(g, segs, cls, color, side) {
  if (!Array.isArray(segs)) return;
  // 블랙리스트: dart-bridge(조립용 내부 연결선)만 제외한다. dart-leg-new/dart-leg-old/
  // old-dart/back-shoulder-dart는 현재 baked 결과에 남아있는 실제 패턴선이므로
  // 일반 외곽선과 동일하게 그린다 — "지금 붙어있는 조각이 곧 현재 패턴"이다.
  const DART_SKIP = new Set(["dart-bridge"]);

  // 샘플링된 점들을 Catmull-Rom smooth path로 그릴 곡선 타입
  const CURVE_TYPES = new Set([
    "back-armhole", "front-armhole-lower", "front-armhole-upper",
    "back-neckline", "front-neckline",
  ]);

  // 의미 모서리 화이트리스트: baked seg.type → data-edge.
  // 화이트리스트에 없는 타입(dart-leg-*, old-dart, back-shoulder-dart 등)은 edge 없음.
  // SV2 = center/waist/side-seam(직선 분기). SV3 = shoulder(직선) + armhole/neckline(곡선 분기).
  // ★ 곡선(CURVE_TYPES)은 flushSmoothPath 가 curveType 으로 이 표를 조회해 부여한다 —
  //   split·rotate·bake 로 경계가 재조립돼도 role 은 seg.type 을 따라가므로 올바른 경계에 남는다.
  const SEG_EDGE = {
    "front-center": "center", "back-center": "center",
    "front-waist": "waist", "back-waist": "waist",
    "side-seam": "side-seam",
    "front-shoulder": "shoulder", "back-shoulder": "shoulder",
    "front-armhole-lower": "armhole", "front-armhole-upper": "armhole", "back-armhole": "armhole",
    "front-neckline": "neckline", "back-neckline": "neckline",
  };

  const flushSmoothPath = (pts) => {
    if (pts.length < 2) return;
    const sc = pts.map(pt => { const [x,y] = c2p(pt.x, pt.y); return {x, y}; });
    let d = `M${sc[0].x},${sc[0].y}`;
    if (sc.length === 2) {
      d += ` L${sc[1].x},${sc[1].y}`;
    } else {
      for (let i = 0; i < sc.length - 1; i++) {
        const p0 = sc[Math.max(i - 1, 0)];
        const p1 = sc[i];
        const p2 = sc[i + 1];
        const p3 = sc[Math.min(i + 2, sc.length - 1)];
        const alpha = 0.5;
        const cp1x = p1.x + (p2.x - p0.x) * alpha / 3;
        const cp1y = p1.y + (p2.y - p0.y) * alpha / 3;
        const cp2x = p2.x - (p3.x - p1.x) * alpha / 3;
        const cp2y = p2.y - (p3.y - p1.y) * alpha / 3;
        d += ` C${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
      }
    }
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("class", cls);
    el.setAttribute("d", d);
    el.setAttribute("fill", "none");
    if (color) el.setAttribute("style", `stroke:${color};`);
    // curveType 은 flush 시점에 아직 이 곡선의 타입이다(호출부가 전부 flush 후 재할당).
    _tagGeom(el, side, "outline", SEG_EDGE[curveType]);
    // P0.3a: 명령 하나 = 샘플 세그먼트 하나. run 전체가 같은 root 를 선언했을 때만 싣는다.
    if (curveBnd.length === pts.length - 1 && curveBnd.every(b => b && b.root === curveBnd[0].root))
      _tagBoundary(el, curveBnd[0].root, curveBnd.map(b => [b.from, b.to]));
    g.appendChild(el);
  };

  let curvePts = [];
  let curveType = null;
  let curveBnd = [];
  const bndOf = (seg) => (typeof seg.boundaryRoot === "string" && typeof seg.boundaryFromT === "number" &&
    typeof seg.boundaryToT === "number") ? { root: seg.boundaryRoot, from: seg.boundaryFromT, to: seg.boundaryToT } : null;

  for (const seg of segs) {
    if (!seg || !seg.from || !seg.to) continue;
    if (DART_SKIP.has(seg.type)) continue;

    if (CURVE_TYPES.has(seg.type)) {
      // 타입이 같아도 좌표상 실제로 붙어 있지 않으면(다른 세대/다른 위치의 조각이
      // 우연히 같은 타입으로 이어진 경우) 같은 곡선으로 잇지 않는다 — 안 그러면
      // bakedSegments 순서가 살짝만 어긋나도 화면에서는 매끄럽게 이어진 것처럼
      // 잘못 그려진다.
      const lastPt = curvePts[curvePts.length - 1];
      const isContinuous = lastPt && Math.hypot(lastPt.x - seg.from.x, lastPt.y - seg.from.y) < 0.05;
      if (seg.type !== curveType || !isContinuous) {
        flushSmoothPath(curvePts);
        curvePts = [{ ...seg.from }];
        curveType = seg.type;
        curveBnd = [];
      }
      curvePts.push({ ...seg.to });
      curveBnd.push(bndOf(seg));
    } else {
      flushSmoothPath(curvePts);
      curvePts = [];
      curveType = null;
      curveBnd = [];
      const lb = bndOf(seg);
      // baked 세그먼트가 **생산 지점에서 실어 온** 다트 의미를 그대로 전달한다(재추론 없음).
      g.appendChild(_tagBoundary(_tagDartMeta(_tagGeom(LnC(seg.from, seg.to, cls, color), side, "outline", SEG_EDGE[seg.type]),
        { id: seg.dartId, boundary: seg.dartBoundary, apexAt: seg.dartApexAt, attachRoot: seg.dartAttachRoot, attachT: seg.dartAttachT }), lb && lb.root, lb && [[lb.from, lb.to]]));
    }
  }
  flushSmoothPath(curvePts);
}

function drawDartMoveApplied(svg, p, f, B){
  if(typeof dartMoveState === 'undefined') return;
  const _DC_F = DEBUG_COLORS ? DBG_FRONT : null;
  const _DC_B = DEBUG_COLORS ? DBG_BACK  : null;

  function renderApp(app, color) {
    if (!app?.bakedSegments?.length) return;
    const g = E("g");
    // 현재 baked 결과(bakedSegments)는 "지금 붙어있는 하나의 평면 패턴"이다 —
    // 옛 다트 위치의 "참고선"이라는 별도 카테고리를 두지 않는다. dart-leg-new/
    // dart-leg-old(가슴다트 등 잔여 다리 포함)는 전부 drawAppliedSegments를 통해
    // 일반 패턴선과 동일하게 그린다.
    drawAppliedSegments(g, app.bakedSegments, "pattern", color, app.side);
    svg.appendChild(g);
  }

  renderApp(liveAppliedFront(), _DC_F);   // 몸판이 바뀐 옛 결과는 그리지 않는다(값은 남김 · 안내는 syncDartStaleNotice)
  renderApp(liveAppliedBack(),  _DC_B);
}

function drawFrontNeck(svg,f,p,dr,B,W,BL,showPattern,showDep,showDim,gPat,cv){
  const _DC_F = DEBUG_COLORS ? DBG_FRONT : null; // DEBUG
  // 다트이동 적용 시 앞판 원본선 전부 skip (앞목/앞어깨/가슴다트 포함)
  const hasDartMoveApplied_FN = typeof dartMoveState !== 'undefined'
    && liveAppliedFront() != null;
  if(hasDartMoveApplied_FN) return;
  const {nTR,nTL,nBR,nBL,deg22,FSP,GG,deg18,bSNP,bND,bSP,shDx,shDy,dartCenter,dartEnd_,eOnSh,fAux,cAux}=cv;


    // 직사각형 4변
    gPat.appendChild(Ln(nTR, nTL, "dep")); // 상단
    gPat.appendChild(Ln(nTR, nBR, "dep")); // 우측 (앞중심선)
    gPat.appendChild(Ln(nTL, nBL, "dep")); // 좌측
    gPat.appendChild(Ln(nBR, nBL, "dep")); // 하단

    // 대각선: B점(nTR) ↔ 왼쪽하단(nBL)
    gPat.appendChild(Ln(nTR, nBL, "dep"));

    // 대각선 3등분점
    const div1 = {
      x: nTR.x + (nBL.x - nTR.x) * (1/3),
      y: nTR.y + (nBL.y - nTR.y) * (1/3)
    };
    const div2 = {
      x: nTR.x + (nBL.x - nTR.x) * (2/3),
      y: nTR.y + (nBL.y - nTR.y) * (2/3)
    };

    // 대각선 단위벡터 (nTR→nBL 방향)
    const diagLen = Math.hypot(nBL.x - nTR.x, nBL.y - nTR.y);
    const diagUx  = (nBL.x - nTR.x) / diagLen;
    const diagUy  = (nBL.y - nTR.y) / diagLen;

    // div2에서 nBL 방향으로 0.5cm 이동한 안내점
    const guideP = {
      x: div2.x + diagUx * 0.5,
      y: div2.y + diagUy * 0.5
    };

    // 3등분점 표시
    [div1, div2].forEach(pt => {
      gPat.appendChild(dot(pt, "pt-dep", 3));
    });

    // 안내점 표시
    gPat.appendChild(dot(guideP, "pt-main", 4));
    gPat.appendChild(lbl(guideP, t("canvas.draft-svg.guide-pt"), "txt-dark", 6, -6));

    // ─ 앞목선: FND → 안내점 통과 → SNP (핸들 포함) ─
    {
      const[x1,y1]=c2p(nBR.x,    nBR.y);    // FND (시작)
      const[xg,yg]=c2p(guideP.x, guideP.y); // 안내점
      const[x2,y2]=c2p(nTL.x,    nTL.y);    // SNP (끝)
      const[bx,by]=c2p(nTR.x,    nTR.y);    // B점

      // 안내점 접선
      const tgx=-(yg-by), tgy=(xg-bx);
      const tgLen=Math.hypot(tgx,tgy);
      const tx=tgx/tgLen, ty=tgy/tgLen;
      const d1=Math.hypot(xg-x1,yg-y1)*0.25;
      const d2=Math.hypot(x2-xg,y2-yg)*0.25;

      const FN = state.fNeckH || { h0:{x:nBR.x,y:nBR.y}, h1:{x:nTL.x,y:nTL.y} };
      const[fhx0,fhy0]=c2p(FN.h0.x, FN.h0.y);
      const[fhx1,fhy1]=c2p(FN.h1.x, FN.h1.y);

      // 안내점 앞뒤 핸들은 기존 접선 유지
      const c2x=xg-tx*d1, c2y=yg-ty*d1;
      const c3x=xg+tx*d2, c3y=yg+ty*d2;

      { // DEBUG front neckline path
        const _fnp = E("path",{
          d:`M${x1},${y1} C${fhx0},${fhy0} ${c2x},${c2y} ${xg},${yg}`+
            ` C${c3x},${c3y} ${fhx1},${fhy1} ${x2},${y2}`,
          class:"pattern"
        });
        if(DEBUG_COLORS) _fnp.setAttribute("style", `stroke:${DBG_FRONT};`); // DEBUG
        _tagGeom(_fnp, "front", "outline", "neckline");   // SV3 봉제 경계 의미
        _tagBoundary(_fnp, "front/neckline", [[0, 0.5], [0.5, 1]]);   // P0.3a: FND→안내점→SNP
        gPat.appendChild(_fnp);
      }

      // 핸들 드래그
      const mkFN=(hx,hy,ax,ay,col,key)=>{
        gPat.appendChild(E("line",{x1:ax,y1:ay,x2:hx,y2:hy,stroke:col,strokeWidth:0.8,strokeDasharray:"3,2"}));
        const h=E("circle",{cx:hx,cy:hy,r:5,fill:col,stroke:"#fff",strokeWidth:1.5,style:"cursor:grab"});
        h.addEventListener("mousedown",ev=>{
          ev.stopPropagation();
          const onMove=mv=>{
            const[nx,ny]=eventToPatternPoint(mv);
            state.fNeckH[key].x=nx; state.fNeckH[key].y=ny; render();
          };
          const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
          window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
        });
        gPat.appendChild(h);
      };

      mkFN(fhx0,fhy0, x1,y1, "#185FA5","h0"); // FND 핸들
      mkFN(fhx1,fhy1, x2,y2, "#185FA5","h1"); // SNP 핸들
    }

    // ─ 앞어깨선 ──────────────────────────────────
    gPat.appendChild(_tagBoundary(_tagGeom(LnC(nTL, FSP, "pattern", _DC_F), "front", "outline", "shoulder"), "front/shoulder", [[0, 1]]));
    if(showDim) gPat.appendChild(dimLine(nTL, FSP, 12));
    gPat.appendChild(dot(FSP, "pt-main", 3));
    gPat.appendChild(lbl(FSP, "FSP", "txt-dark", 6, 10));

    // ─ G점 → BP 직선 + 다트선 ──────────────────
    // apex = BP · leg endpoint = G·GG · intake 는 진동으로 열린다(생산 지점 선언).
    gPat.appendChild(_tagDartMeta(_tagGeom(Ln(p.G,  p.BP, "dart dart-struct"), "front", "construction"),
      { id: "front-bust", boundary: "armhole", apexAt: "to", attachRoot: "front/armhole-lower", attachT: 1 }));   // 가슴다트 하부(G = 진동하부 끝)
    gPat.appendChild(_tagDartMeta(_tagGeom(Ln(p.BP, GG,  "dart dart-struct"), "front", "construction"),
      { id: "front-bust", boundary: "armhole", apexAt: "from", attachRoot: "front/armhole-upper", attachT: 0 })); // 가슴다트 상부(GG = 진동상부 시작)
    gPat.appendChild(dot(GG, "pt-main", 3));
    gPat.appendChild(lbl(GG, "GG", "txt-dark", 6, -6));
}

function drawFrontArmhole(svg,f,p,dr,B,W,BL,showPattern,showDep,gPat,cv){
  const _DC_F = DEBUG_COLORS ? DBG_FRONT : null; // DEBUG
  // 다트이동 적용 시 앞진동선 원본은 그리지 않는다 (rotatedPts로 대체됨)
  const hasDartMoveApplied_FA = typeof dartMoveState !== 'undefined'
    && liveAppliedFront() != null;
  if(hasDartMoveApplied_FA) return;
  const {nTR,nTL,nBR,nBL,deg22,FSP,GG,deg18,bSNP,bND,bSP,shDx,shDy,dartCenter,dartEnd_,eOnSh,fAux,cAux}=cv;
    // ── 앞진동선: G → GG → FSP (뒤진동선과 연결) ──
    {
      const dGG = Math.hypot(GG.x-p.G.x, GG.y-p.G.y) * 0.4;
      const dF  = Math.hypot(FSP.x-GG.x, FSP.y-GG.y) * 0.4;
      const perpFx = Math.sin(deg22), perpFy = Math.cos(deg22);

      const FH = state.fArmH || { hFa:{x:GG.x,y:GG.y}, hFb:{x:FSP.x,y:FSP.y} };

      const[ggx,ggy]=c2p(GG.x,   GG.y);
      const[fx, fy] =c2p(FSP.x,  FSP.y);
      const[hfax,hfay]=c2p(FH.hFa.x, FH.hFa.y);
      const[hfbx,hfby]=c2p(FH.hFb.x, FH.hFb.y);

      { // DEBUG front armhole path
        const _p = E("path",{
          d:`M${ggx},${ggy} C${hfax},${hfay} ${hfbx},${hfby} ${fx},${fy}`,
          class:"pattern"
        });
        if(DEBUG_COLORS) _p.setAttribute("style", `stroke:${DBG_FRONT};`); // DEBUG
        _tagGeom(_p, "front", "outline", "armhole");      // SV3(진동 상부 — 가슴다트로 나뉜 span 중 하나)
        _tagBoundary(_p, "front/armhole-upper", [[0, 1]]);      // P0.3a: GG→FSP
        gPat.appendChild(_p);
      }

      // 핸들 드래그
      const mkFH=(hx,hy,ax,ay,col,key)=>{
        gPat.appendChild(E("line",{x1:ax,y1:ay,x2:hx,y2:hy,stroke:col,strokeWidth:0.8,strokeDasharray:"3,2"}));
        const h=E("circle",{cx:hx,cy:hy,r:5,fill:col,stroke:"#fff",strokeWidth:1.5,style:"cursor:grab"});
        h.addEventListener("mousedown",ev=>{
          ev.stopPropagation();
          const onMove=mv=>{
            const[nx,ny]=eventToPatternPoint(mv);
            state.fArmH[key].x=nx; state.fArmH[key].y=ny; render();
          };
          const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
          window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
        });
        gPat.appendChild(h);
      };

      mkFH(hfax,hfay, ggx,ggy, "#0cf","hFa"); // GG 출발 핸들
      mkFH(hfbx,hfby, fx, fy,  "#e44","hFb"); // FSP 도착 핸들

      gPat.appendChild(E("circle",{cx:ggx,cy:ggy,r:5,fill:"#0cf",stroke:"#fff",strokeWidth:2}));
      gPat.appendChild(E("circle",{cx:fx, cy:fy, r:5,fill:"#e44",stroke:"#fff",strokeWidth:2}));
    }




    // ── 뒤목선 안내선 ─────────────────────────────
}

function drawBackNeck(svg,f,p,dr,B,W,BL,showPattern,showDep,gPat,cv){
  const _DC_B = DEBUG_COLORS ? DBG_BACK : null; // DEBUG
  // 뒤판 다트이동 적용 시 원본 뒤목선 skip (drawDartMoveApplied가 back-neckline 담당)
  const hasBackDartMoveApplied = typeof dartMoveState !== 'undefined'
    && liveAppliedBack() != null;
  if(hasBackDartMoveApplied) return;
  const {nTR,nTL,nBR,nBL,deg22,FSP,GG,deg18,bSNP,bND,bSP,shDx,shDy,dartCenter,dartEnd_,eOnSh,fAux,cAux}=cv;
    gPat.appendChild(Ln(p.A,  bSNP, "dep"));
    gPat.appendChild(Ln(bSNP, bND,  "dep"));
    gPat.appendChild(dot(bSNP, "pt-main", 3));
    gPat.appendChild(lbl(bSNP, "SNP", "txt-dark", 4, 10));
    gPat.appendChild(dot(bND,  "pt-main", 3));
    gPat.appendChild(lbl(bND,  "BND", "txt-dark", 4, -4));

    // ── 뒤목선 곡선: A → bND (핸들 포함) ────────────
    {
      const[x1,y1]=c2p(p.A.x, p.A.y);
      const[x2,y2]=c2p(bND.x, bND.y);
      const d=Math.hypot(x2-x1,y2-y1)*0.5;

      const NH = state.bNeckH || { h0:{x:p.A.x,y:p.A.y}, h1:{x:bND.x,y:bND.y} };
      const[hx0,hy0]=c2p(NH.h0.x, NH.h0.y);
      const[hx1,hy1]=c2p(NH.h1.x, NH.h1.y);

      { // DEBUG back neck path
        const _bnp = E("path",{
          d:`M${x1},${y1} C${hx0},${hy0} ${hx1},${hy1} ${x2},${y2}`,
          class:"pattern"
        });
        if(DEBUG_COLORS) _bnp.setAttribute("style", `stroke:${DBG_BACK};`); // DEBUG
        _tagGeom(_bnp, "back", "outline", "neckline");    // SV3 봉제 경계 의미
        _tagBoundary(_bnp, "back/neckline", [[0, 1]]);          // P0.3a: A→bND
        gPat.appendChild(_bnp);
      }

      // 핸들 드래그
      const mkNH=(hx,hy,ax,ay,col,key)=>{
        gPat.appendChild(E("line",{x1:ax,y1:ay,x2:hx,y2:hy,stroke:col,strokeWidth:0.8,strokeDasharray:"3,2"}));
        const h=E("circle",{cx:hx,cy:hy,r:5,fill:col,stroke:"#fff",strokeWidth:1.5,style:"cursor:grab"});
        h.addEventListener("mousedown",ev=>{
          ev.stopPropagation();
          const onMove=mv=>{
            const[nx,ny]=eventToPatternPoint(mv);
            state.bNeckH[key].x=nx; state.bNeckH[key].y=ny; render();
          };
          const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
          window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
        });
        gPat.appendChild(h);
      };

      mkNH(hx0,hy0, x1,y1, "#a44","h0"); // A점 핸들
      mkNH(hx1,hy1, x2,y2, "#a44","h1"); // bND 핸들
    }

    // ── 뒤어깨선 ──────────────────────────────────
}

function drawBackShoulder(svg,f,p,dr,B,W,BL,showPattern,showDep,showDim,gPat,cv){
  const _DC_B = DEBUG_COLORS ? DBG_BACK : null; // DEBUG
  // 뒤판 다트이동 적용 시 원본 어깨선 skip
  const hasDartMoveApplied_B = typeof dartMoveState !== 'undefined'
    && liveAppliedBack() != null;
  if(hasDartMoveApplied_B) return;
  const {nTR,nTL,nBR,nBL,deg22,FSP,GG,deg18,bSNP,bND,bSP,shDx,shDy,dartCenter,dartEnd_,eOnSh,fAux,cAux}=cv;








    // SV3: 뒤어깨선은 뒤어깨다트로 두 span 으로 나뉜다 — 두 primitive 가 같은 shoulder role.
    // P0.3a: 다트로 나뉜 두 어깨 구간은 각자 root 를 선언한다(목→다트 / 다트→어깨끝).
    gPat.appendChild(_tagBoundary(_tagGeom(LnC(bND, dartCenter, "pattern", _DC_B), "back", "outline", "shoulder"), "back/shoulder-neck", [[0, 1]]));
    gPat.appendChild(_tagBoundary(_tagGeom(LnC(dartEnd_, bSP, "pattern", _DC_B), "back", "outline", "shoulder"), "back/shoulder-armhole", [[0, 1]]));
    gPat.appendChild(dot(bSP, "pt-main", 3));
    gPat.appendChild(lbl(bSP, "BSP", "txt-dark", 4, 10));
    gPat.appendChild(Ln(p.E, eOnSh, "dep"));
    gPat.appendChild(dot(eOnSh, "pt-main", 4));
    gPat.appendChild(dot(dartCenter, "pt-main", 4));
    gPat.appendChild(lbl(dartCenter, t("canvas.draft-svg.dart-start"), "txt-dark", 4, -6));
    gPat.appendChild(dot(dartEnd_, "pt-main", 4));
    gPat.appendChild(lbl(dartEnd_, t("canvas.draft-svg.dart-end"), "txt-dark", 4, -6));
    // apex = E · leg endpoint = dartCenter·dartEnd_ · intake 는 어깨로 열린다(생산 지점 선언).
    gPat.appendChild(_tagDartMeta(_tagGeom(LnC(dartCenter, p.E,    "dart dart-struct", _DC_B), "back", "construction"),
      { id: "back-shoulder", boundary: "shoulder", apexAt: "to", attachRoot: "back/shoulder-neck", attachT: 1 }));      // dartCenter = 목쪽 어깨 끝
    gPat.appendChild(_tagDartMeta(_tagGeom(LnC(p.E,        dartEnd_, "dart dart-struct", _DC_B), "back", "construction"),
      { id: "back-shoulder", boundary: "shoulder", apexAt: "from", attachRoot: "back/shoulder-armhole", attachT: 0 })); // dartEnd_ = 어깨끝쪽 시작
    if(showDim) gPat.appendChild(dimLine(bND, bSP, 12));

    gPat.appendChild(Ln(p.F, fAux, "dep"));
    gPat.appendChild(dot(fAux, "pt-dep", 3));
    gPat.appendChild(Ln(p.C, cAux, "dep"));
    gPat.appendChild(dot(cAux, "pt-dep", 3));

    // ── 진동선 (5포인트 cubic bezier 핸들) ──────────
}

function drawArmhole(svg,f,p,dr,darts_,B,W,BL,showPattern,showDep,gPat,cv){
  const _DC_F = DEBUG_COLORS ? DBG_FRONT : null; // DEBUG front
  const _DC_B = DEBUG_COLORS ? DBG_BACK  : null; // DEBUG back
  const {nTR,nTL,nBR,nBL,deg22,FSP,GG,deg18,bSNP,bND,bSP,shDx,shDy,dartCenter,dartEnd_,eOnSh,fAux,cAux}=cv;
  const isFrontApplied = typeof dartMoveState !== 'undefined' && liveAppliedFront() != null;
  const isBackApplied  = typeof dartMoveState !== 'undefined' && liveAppliedBack()  != null;
    {
      const perpX = Math.sin(deg18), perpY = -Math.cos(deg18);
      // 5개 앵커점 (고정 2 + 조절 3)
      const A0 = { x: bSP.x,        y: bSP.y        }; // BSP (고정)
      const A1 = { x: cAux.x,       y: cAux.y       }; // C안내
      const A2 = { x: p.SIDE_TOP.x, y: p.SIDE_TOP.y }; // 옆가슴
      const A3 = { x: fAux.x,       y: fAux.y       }; // F안내
      const A4 = { x: p.G.x,        y: p.G.y        }; // G (고정)

      // 핸들 초기값: [앵커x, 앵커y, h1x, h1y, h2x, h2y]
      // BSP: 핸들1개(어깨수직방향), A1~A3: 앞뒤 2개, G: 핸들1개(수직아래)
      const H = state.armH;
      if(!H) return;

      // 화면→패턴 좌표 변환

      // 곡선 그리기 (4구간 cubic bezier)
      const[bx0,by0]=c2p(A0.x,   A0.y);
      const[bx1,by1]=c2p(H.a1.x, H.a1.y);
      const[bx2,by2]=c2p(H.a2.x, H.a2.y);
      const[bx3,by3]=c2p(H.a3.x, H.a3.y);
      const[bx4,by4]=c2p(A4.x,   A4.y);
      const[hx0,hy0]=c2p(H.h0.x,  H.h0.y);
      const[hx1a,hy1a]=c2p(H.h1a.x,H.h1a.y);
      const[hx1b,hy1b]=c2p(H.h1b.x,H.h1b.y);
      const[hx2a,hy2a]=c2p(H.h2a.x,H.h2a.y);
      const[hx2b,hy2b]=c2p(H.h2b.x,H.h2b.y);
      const[hx3a,hy3a]=c2p(H.h3a.x,H.h3a.y);
      const[hx3b,hy3b]=c2p(H.h3b.x,H.h3b.y);
      const[hx4,hy4]=c2p(H.h4.x,  H.h4.y);

      // ── 뒤암홀: BSP → SIDE_TOP ────────────────────────
      if(!isBackApplied){
        const _bpd = `M${bx0},${by0} C${hx0},${hy0} ${hx1a},${hy1a} ${bx1},${by1}`+
                     ` C${hx1b},${hy1b} ${hx2a},${hy2a} ${bx2},${by2}`;
        const _bp = E("path",{ d:_bpd, class:"pattern" });
        if(DEBUG_COLORS) _bp.setAttribute("style", `stroke:${DBG_BACK};`); // DEBUG
        _tagGeom(_bp, "back", "outline", "armhole");      // SV3
        _tagBoundary(_bp, "back/armhole", [[1, 0.5], [0.5, 0]]); // P0.3a: BSP→C안내→진동밑(root 는 진동밑→어깨끝)
        gPat.appendChild(_bp);
      }

      // ── 앞암홀 하부: SIDE_TOP → G (앞판 적용 시 skip) ────────────
      if(!isFrontApplied){
        const _fpd = `M${bx2},${by2} C${hx2b},${hy2b} ${hx3a},${hy3a} ${bx3},${by3}`+
                     ` C${hx3b},${hy3b} ${hx4},${hy4} ${bx4},${by4}`;
        const _fp = E("path",{ d:_fpd, class:"pattern" });
        if(DEBUG_COLORS) _fp.setAttribute("style", `stroke:${DBG_FRONT};`); // DEBUG
        _tagGeom(_fp, "front", "outline", "armhole");     // SV3(진동 하부 span)
        _tagBoundary(_fp, "front/armhole-lower", [[0, 0.5], [0.5, 1]]); // P0.3a: 진동밑→F안내→G
        gPat.appendChild(_fp);
      }

      // 핸들선 + 핸들점 그리기 헬퍼
      const mkHandle=(hx,hy,ax,ay,col,key)=>{
        gPat.appendChild(E("line",{x1:ax,y1:ay,x2:hx,y2:hy,stroke:col,strokeWidth:0.8,strokeDasharray:"3,2",opacity:0.7}));
        const h=E("circle",{cx:hx,cy:hy,r:5,fill:col,stroke:"#fff",strokeWidth:1.5,style:"cursor:grab"});
        h.addEventListener("mousedown",ev=>{
          ev.stopPropagation();
          const onMove=mv=>{
            const[nx,ny]=eventToPatternPoint(mv);
            state.armH[key].x=nx; state.armH[key].y=ny;
            render();
          };
          const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
          window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
        });
        gPat.appendChild(h);
      };

      // 앵커점 드래그 헬퍼
      const mkAnchor=(ax,ay,col,akey)=>{
        const h=E("circle",{cx:ax,cy:ay,r:7,fill:col,stroke:"#fff",strokeWidth:2,style:"cursor:grab"});
        h.addEventListener("mousedown",ev=>{
          ev.stopPropagation();
          const[ox,oy]=p2c_(ax,ay);
          const onMove=mv=>{
            const[nx,ny]=eventToPatternPoint(mv);
            const dx=nx-ox, dy=ny-oy;
            // 앵커 + 연결된 핸들 같이 이동
            state.armH[akey].x=nx; state.armH[akey].y=ny;
            if(akey==='a1'){ state.armH.h1a.x+=dx; state.armH.h1a.y+=dy; state.armH.h1b.x+=dx; state.armH.h1b.y+=dy; }
            if(akey==='a2'){ state.armH.h2a.x+=dx; state.armH.h2a.y+=dy; state.armH.h2b.x+=dx; state.armH.h2b.y+=dy; }
            if(akey==='a3'){ state.armH.h3a.x+=dx; state.armH.h3a.y+=dy; state.armH.h3b.x+=dx; state.armH.h3b.y+=dy; }
            render();
          };
          const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
          window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
        });
        gPat.appendChild(h);
      };

      // BSP 핸들
      mkHandle(hx0,hy0, bx0,by0, "#0af","h0");
      // C안내 앵커+핸들
      mkHandle(hx1a,hy1a, bx1,by1, "#0cf","h1a");
      mkHandle(hx1b,hy1b, bx1,by1, "#0cf","h1b");
      mkAnchor(bx1,by1, "#0cf","a1");
      // 옆가슴 앵커+핸들
      mkHandle(hx2a,hy2a, bx2,by2, "#0f9","h2a");
      mkHandle(hx2b,hy2b, bx2,by2, "#0f9","h2b");
      mkAnchor(bx2,by2, "#0f9","a2");
      // F안내 앵커+핸들
      mkHandle(hx3a,hy3a, bx3,by3, "#fa0","h3a");
      mkHandle(hx3b,hy3b, bx3,by3, "#fa0","h3b");
      mkAnchor(bx3,by3, "#fa0","a3");
      // G 핸들
      mkHandle(hx4,hy4, bx4,by4, "#f90","h4");

      // BSP, G 고정점
      gPat.appendChild(E("circle",{cx:bx0,cy:by0,r:5,fill:"#0af",stroke:"#fff",strokeWidth:2}));
      gPat.appendChild(E("circle",{cx:bx4,cy:by4,r:5,fill:"#f90",stroke:"#fff",strokeWidth:2}));
    }


    // ── 옆선 (앞판 + 뒤판) ───────────────────────
    // 앞·뒤 기본 옆선 = SIDE_TOP→SIDE_BTM 수직 완성선(겹침 원형 화면에서 같은 위치에 포개진다).
    // SIDE_TOP→FRONT_SIDE_WL / →BACK_SIDE_WL 사선은 옆허리 다트 c 의 반쪽 다리(drawDarts, construction)다.

    // 앞판 옆선: 앞판 적용 시 drawDartMoveApplied 담당
    if(!isFrontApplied){
      gPat.appendChild(_tagBoundary(_tagGeom(LnC(p.SIDE_TOP, p.SIDE_BTM, "pattern", _DC_F), "front", "outline", "side-seam"), "front/side-seam", [[0, 1]]));
    }
    // 뒤판 옆선: 뒤판 적용 시 drawDartMoveApplied 담당
    if(!isBackApplied){
      gPat.appendChild(_tagBoundary(_tagGeom(LnC(p.SIDE_TOP, p.SIDE_BTM, "pattern", _DC_B), "back", "outline", "side-seam"), "back/side-seam", [[0, 1]]));
    }

    const FND = { x: f.sw(), y: f.yB() + f.fnd() };
    // 앞판 허리선 + 앞중심선
    if(!isFrontApplied){
      gPat.appendChild(_tagBoundary(_tagGeom(LnC(FND,        p.FRONT_WL, "pattern", _DC_F), "front", "outline", "center"), "front/center", [[0, 1]]));
      gPat.appendChild(_tagBoundary(_tagGeom(LnC(p.FRONT_WL, p.SIDE_BTM, "pattern", _DC_F), "front", "outline", "waist"), "front/waist", [[0, 1]]));
    }
    // 뒤판 허리선 + 뒤중심선
    if(!isBackApplied){
      gPat.appendChild(_tagBoundary(_tagGeom(LnC(p.SIDE_BTM, p.BACK_WL, "pattern", _DC_B), "back", "outline", "waist"), "back/waist", [[1, 0]]));
      gPat.appendChild(_tagBoundary(_tagGeom(LnC(p.BACK_WL,  p.A,         "pattern", _DC_B), "back", "outline", "center"), "back/center", [[1, 0]]));
    }

    // ── FRONT_ARM → BP (절개선) ─ 앞판 적용 시 skip ──
    if(!isFrontApplied){
      gPat.appendChild(Ln(p.FRONT_ARM, p.BP, "dep"));
    }

    // ── 진동선 편집 모드: 앞판 회전 ─────────────────
    if(state.armEditMode){
      // GG → G 방향으로 회전 (음수 = 시계방향)
      const rotAngle = -(B/4 - 2.5) * Math.PI / 180;

      // BP를 중심으로 회전
      const rot = (pt) => {
        const dx = pt.x - p.BP.x, dy = pt.y - p.BP.y;
        return {
          x: p.BP.x + dx*Math.cos(rotAngle) - dy*Math.sin(rotAngle),
          y: p.BP.y + dx*Math.sin(rotAngle) + dy*Math.cos(rotAngle)
        };
      };

      // 회전된 앞판 외곽선
      const rFND    = rot(FND);
      const rFSP    = rot(FSP);
      const rSNP    = rot(nTL);
      const rGG     = rot(GG);      // GG → G점 위치로
      const rG      = rot(p.G);     // G → GG 위치로 (확인용)
      const rFRONT_WL = rot(p.FRONT_WL);
      const rFRONT_ARM = rot(p.FRONT_ARM);

      // 회전된 앞판 외곽 (반투명 파란선)
      const gRot = E("g",{opacity:0.7});
      const rotLine = (a,b) => { const l=Ln(a,b,"pattern"); l.setAttribute("stroke","#3399ff"); l.setAttribute("stroke-dasharray","4,2"); return l; };
      gRot.appendChild(rotLine(rFND,     rSNP));
      gRot.appendChild(rotLine(rFND,     rFRONT_WL));
      gRot.appendChild(rotLine(rFSP,     rSNP));
      gRot.appendChild(rotLine(rFRONT_ARM, p.BP));

      // 회전된 진동선 (GG→FSP 구간)
      if(state.fArmH){
        const FH = state.fArmH;
        const rGGpt = rot(GG);
        const rFSPpt = rot(FSP);
        const rhFa = rot(FH.hFa);
        const rhFb = rot(FH.hFb);
        const[rx1,ry1]=c2p(rGGpt.x, rGGpt.y);
        const[rx2,ry2]=c2p(rFSPpt.x,rFSPpt.y);
        const[rhx1,rhy1]=c2p(rhFa.x, rhFa.y);
        const[rhx2,rhy2]=c2p(rhFb.x, rhFb.y);
        const rPath=E("path",{d:`M${rx1},${ry1} C${rhx1},${rhy1} ${rhx2},${rhy2} ${rx2},${ry2}`,stroke:"#3399ff",strokeWidth:2.5,fill:"none",strokeDasharray:"4,2"});
        gRot.appendChild(rPath);
      }

      svg.appendChild(gRot);

      // 연결 상태 표시
      const connDist = Math.hypot(rG.x-GG.x, rG.y-GG.y)*SC*viewZ;
      const info = E("text",{x:20,y:40,fill:"#3399ff","font-size":11,"font-weight":"700"});
      info.textContent = t("canvas.draft-svg.arm-edit-info", { d: (connDist/SC/viewZ).toFixed(2) });
      svg.appendChild(info);
    }

    // ── 네크라인 편집 모드 ────────────────────────
    if(state.neckEditMode){
      // bND(뒤옆목점) → nTL(앞옆목점) 기준으로 뒤판 조각 이동+회전
      // 뒤어깨선 방향각 (bND → bSP)
      const bShAngle = Math.atan2(bSP.y - bND.y, bSP.x - bND.x);
      // 앞어깨선 방향각 (nTL → FSP) → 반대방향으로 붙이므로 +180°
      const fShAngle = Math.atan2(FSP.y - nTL.y, FSP.x - nTL.x) + Math.PI;
      const rotA = fShAngle - bShAngle + Math.PI;

      // bND 기준 회전 후 nTL 위치로 이동
      const transform = (pt) => {
        const dx = pt.x - bND.x, dy = pt.y - bND.y;
        const rx = dx*Math.cos(rotA) - dy*Math.sin(rotA);
        const ry = dx*Math.sin(rotA) + dy*Math.cos(rotA);
        return { x: nTL.x + rx, y: nTL.y + ry };
      };

      // 뒤판 조각 꼭짓점
      const tA     = transform(p.A);
      const tbND   = transform(bND);
      const tbSNP  = transform(bSNP);
      const tDS    = transform(dartCenter);   // 다트시작
      const tDE    = transform(dartEnd_);     // 다트끝
      const tBSP   = transform(bSP);           // BSP 이동된 위치
      const tE     = transform(p.E);          // E점
      const tE0    = transform({ x: 0, y: p.E.y }); // x=0, y=E높이

      const gNeck = E("g");
      const nCol  = "#aa44cc";

      const nLn=(a,b)=>{
        const[x1,y1]=c2p(a.x,a.y);
        const[x2,y2]=c2p(b.x,b.y);
        return E("line",{x1,y1,x2,y2,stroke:nCol,strokeWidth:1.5,strokeDasharray:"4,2"});
      };

      // 외곽선
      gNeck.appendChild(nLn(tE0,   tA));      // 뒤중심선
      gNeck.appendChild(nLn(tE0,   tE));      // E수평선 왼쪽
      gNeck.appendChild(nLn(tE,    tBSP));    // E → BSP
      // 어깨선 (다트 포함)
      gNeck.appendChild(nLn(tBSP,  tDE));     // BSP → 다트끝
      gNeck.appendChild(nLn(tDE,   tDS));     // 다트구간
      gNeck.appendChild(nLn(tDS,   tbSNP));   // 다트시작 → bSNP

      // 뒤목선 곡선
      if(state.bNeckH){
        const tH0 = transform(state.bNeckH.h0);
        const tH1 = transform(state.bNeckH.h1);
        const[x1,y1] =c2p(tA.x,   tA.y);
        const[x2,y2] =c2p(tbND.x, tbND.y);
        const[hx0,hy0]=c2p(tH0.x,  tH0.y);
        const[hx1,hy1]=c2p(tH1.x,  tH1.y);
        gNeck.appendChild(E("path",{
          d:`M${x1},${y1} C${hx0},${hy0} ${hx1},${hy1} ${x2},${y2}`,
          stroke:nCol,strokeWidth:2.5,fill:"none"
        }));
      } else {
        gNeck.appendChild(nLn(tA, tbND));
      }
      // bNeckD → bSNP
      gNeck.appendChild(nLn(tbND, tbSNP));
      // bND → 다트시작 (어깨선)
      gNeck.appendChild(nLn(tbND, tDS));

      // 역변환: 이동된 화면좌표 → 원래 패턴좌표
      const inverseTransform = (pt) => {
        const dx = pt.x - nTL.x, dy = pt.y - nTL.y;
        const rx = dx*Math.cos(-rotA) - dy*Math.sin(-rotA);
        const ry = dx*Math.sin(-rotA) + dy*Math.cos(-rotA);
        return { x: bND.x + rx, y: bND.y + ry };
      };

      // 핸들 드래그 헬퍼 (이동된 위치에서 드래그 → 역변환해서 저장)
      const mkNeckH=(hx,hy,ax,ay,col,store,key)=>{
        gNeck.appendChild(E("line",{x1:ax,y1:ay,x2:hx,y2:hy,stroke:col,strokeWidth:0.8,strokeDasharray:"3,2"}));
        const h=E("circle",{cx:hx,cy:hy,r:6,fill:col,stroke:"#fff",strokeWidth:2,style:"cursor:grab"});
        h.addEventListener("mousedown",ev=>{
          ev.stopPropagation();
          const onMove=mv=>{
            const[nx,ny]=eventToPatternPoint(mv);
            // 역변환해서 원래 좌표계에 저장
            const orig = inverseTransform({x:nx, y:ny});
            state[store][key].x = orig.x;
            state[store][key].y = orig.y;
            render();
          };
          const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
          window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
        });
        gNeck.appendChild(h);
      };

      // 뒤목선 핸들 (이동된 위치에서 드래그)
      if(state.bNeckH){
        const tH0 = transform(state.bNeckH.h0);
        const tH1 = transform(state.bNeckH.h1);
        const[ax0,ay0]=c2p(tA.x,   tA.y);
        const[ax1,ay1]=c2p(tbND.x, tbND.y);
        const[hx0,hy0]=c2p(tH0.x,  tH0.y);
        const[hx1,hy1]=c2p(tH1.x,  tH1.y);
        mkNeckH(hx0,hy0, ax0,ay0, "#e44","bNeckH","h0");
        mkNeckH(hx1,hy1, ax1,ay1, "#e44","bNeckH","h1");
      }

      // 앞목선 핸들 (이동 없이 원위치에서 드래그 - 앞판은 그대로)
      if(state.fNeckH){
        const[fx0,fy0]=c2p(nBR.x,  nBR.y);
        const[fx1,fy1]=c2p(nTL.x,  nTL.y);
        const[fhx0,fhy0]=c2p(state.fNeckH.h0.x, state.fNeckH.h0.y);
        const[fhx1,fhy1]=c2p(state.fNeckH.h1.x, state.fNeckH.h1.y);
        const mkFNH=(hx,hy,ax,ay,key)=>{
          gNeck.appendChild(E("line",{x1:ax,y1:ay,x2:hx,y2:hy,stroke:"#185FA5",strokeWidth:0.8,strokeDasharray:"3,2"}));
          const h=E("circle",{cx:hx,cy:hy,r:6,fill:"#185FA5",stroke:"#fff",strokeWidth:2,style:"cursor:grab"});
          h.addEventListener("mousedown",ev=>{
            ev.stopPropagation();
            const onMove=mv=>{
              const[nx,ny]=eventToPatternPoint(mv);
              state.fNeckH[key].x=nx; state.fNeckH[key].y=ny; render();
            };
            const onUp=()=>{window.removeEventListener("mousemove",onMove);window.removeEventListener("mouseup",onUp);};
            window.addEventListener("mousemove",onMove); window.addEventListener("mouseup",onUp);
          });
          gNeck.appendChild(h);
        };
        mkFNH(fhx0,fhy0, fx0,fy0, "h0");
        mkFNH(fhx1,fhy1, fx1,fy1, "h1");
      }

      // 주요점 표시
      [[tBSP,"BSP"],[{x:nTL.x,y:nTL.y},"SNP(기준)"],[tA,"A"]].forEach(([pt,nm])=>{
        const[px,py]=c2p(pt.x,pt.y);
        gNeck.appendChild(E("circle",{cx:px,cy:py,r:4,fill:nCol,stroke:"#fff",strokeWidth:1.5}));
        const t_=E("text",{x:px+6,y:py-4,fill:nCol,"font-size":9,"font-weight":"700"});
        t_.textContent=nm; gNeck.appendChild(t_);
      });

      svg.appendChild(gNeck);

      const info=E("text",{x:20,y:55,fill:nCol,"font-size":11,"font-weight":"700"});
      info.textContent=t("canvas.draft-svg.neck-edit-info");
      svg.appendChild(info);
    }

}

function drawDarts(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim){
  // ── 다트 a~f ─────────────────────────────────
  const gDart=E("g");
  gDart.setAttribute("id","layer-dart");
  // P0.3b: 허리다트 다리 끝은 허리 root 위에 있다. 허리 root 의 파라미터는 생산자가 그린 허리선 그대로
  //   (앞 = 앞중심 FRONT_WL(0) → SIDE_BTM(1), 뒤 = 뒤중심 BACK_WL(0) → SIDE_BTM(1))이고, 다리 끝은 makeDart 가
  //   같은 허리 y 위에 apex.x ± 분량/2 로 정의한 점이다 → 선 위 선형 파라미터로 선언한다.
  //   옆허리 다트 c 는 앞·뒤 조각에 각각 c/2 반쪽 다트(엔진 단일 원천 buildGen0SideWaistC, locked)로 그린다.
  //   attachment 는 엔진 단일 원천(gen0WaistDartAttach); carried payload 는 엔진이 보존한 선언값을 그대로 쓴다.
  const _wA = (k) => (darts_._carry && darts_._carry[k]) || gen0WaistDartAttach(p, k, darts_[k]);
  _tagDart(gDart, darts_.a, "front", "front-waist-a", _wA("a"));   // BP 아래 (앞판)
  _tagDart(gDart, darts_.b, "front", "front-waist-b", _wA("b"));   // F점 앞 (앞판)
  _tagDart(gDart, darts_.d, "back", "back-waist-d", _wA("d"));    // 뒤품~옆선 (뒤판)
  _tagDart(gDart, darts_.e, "back", "back-waist-e", _wA("e"));    // E점 (뒤판)
  // f 다트: 뒤중심선이라 오른쪽만
  gDart.appendChild(_tagDartMeta(_tagGeom(Ln(darts_.f.right, darts_.f.apex, "dart-waist"), "back", "construction"),
    { id: "back-waist-f", boundary: "waist", apexAt: "to", onFold: true, attachRoot: _wA("f").right.root, attachT: _wA("f").right.t }));
  gDart.appendChild(dot(darts_.f.apex, "pt-main", 4));
  // 옆허리 다트 c: 앞·뒤 반쪽(각 다리 2개 = 수직 옆선 쪽 SIDE_BTM · 사선 쪽 *_SIDE_WL, apex SIDE_TOP). 외곽 아님.
  const _sc = buildGen0SideWaistC(f, p, dr);
  [["front", _sc.front], ["back", _sc.back]].forEach(([pc, h]) => {
    ["side", "intake"].forEach(leg => {
      gDart.appendChild(_tagDartMeta(_tagGeom(Ln(h.legs[leg], h.apex, "dart-waist dart-side-c"), pc, "construction"),
        { id: h.id, boundary: "waist", apexAt: "to", attachRoot: h.attach[leg].root, attachT: h.attach[leg].t, group: h.group, locked: true, groupTotal: _sc.totalCm }));
    });
  });
  if(showDart)svg.appendChild(gDart);
}


function drawDimLines(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim){
  // ── 치수선 ───────────────────────────────────
  if(showDim){
    const gd=E("g");
    gd.setAttribute("id","layer-dim");
    gd.appendChild(dimLine(p.A,          p.BACK_WL,            -22)); // ① 등길이
    gd.appendChild(dimLine(p.BACK_WL,    p.FRONT_WL,            16)); // ② 신폭
    gd.appendChild(dimLine(p.A,          {x:0,y:f.yBL()},      -38)); // ③ 진동깊이
    gd.appendChild(dimLine({x:0,y:f.yBL()},p.BACK_WL,          -54)); // BL~WL
    gd.appendChild(dimLine({x:0,y:f.yBL()},p.C,                 16)); // ⑤ 뒤품
    gd.appendChild(dimLine({x:f.bw(),y:0},p.C,                  14)); // ⑥ 배폭선 높이
    gd.appendChild(dimLine(p.A,          {x:f.bw(),y:0},        -14)); // ⑦ A 수평선
    gd.appendChild(dimLine({x:0,y:f.yD()},p.D,                  -14)); // ⑧ 수평선
    gd.appendChild(dimLine({x:f.bw(),y:0},p.D,                   16)); // ⑧ A→D 세로
    gd.appendChild(dimLine(p.B,          p.FRONT_WL,             22)); // ⑨ 앞길이
    gd.appendChild(dimLine(p.FRONT_TL,   p.B,                   -14)); // ⑩ B수평선
    gd.appendChild(dimLine(p.FRONT_ARM,  {x:f.sw(),y:f.yBL()},  16)); // ⑪ 앞품
    gd.appendChild(dimLine(p.FRONT_TL,   p.FRONT_ARM,            14)); // ⑫ 앞품선 세로
    gd.appendChild(dimLine(p.F,          {x:f.sw(),y:f.yBL()},  30)); // ⑬ F~앞중심
    gd.appendChild(dimLine(p.G,          p.F,                    16)); // ⑬ G→F
    gd.appendChild(dimLine({x:f.bw(),y:f.yG()},p.G,             -14)); // ⑬ G선 가로
    gd.appendChild(dimLine(p.C,          p.F,                    32)); // ⑭ C~F
    gd.appendChild(dimLine(p.SIDE_TOP,   p.SIDE_BTM,             16)); // ⑭ 옆선 세로
    // 다트 너비
    // 옆허리 다트 c 는 논리적 한 다트(총 intake = 두 반쪽 사선 다리 끝 사이)로 치수 표시.
    const _scd = buildGen0SideWaistC(f, p, dr);
    [darts_.a,darts_.b,{left:_scd.back.legs.intake,right:_scd.front.legs.intake},darts_.d,darts_.e,darts_.f].forEach((d,i)=>{
      gd.appendChild(dimLine(d.left, d.right, -16-i*6));
    });
    svg.appendChild(gd);
  }

}

function drawPoints(svg,f,p,dr,darts_,B,W,BL,showBase,showDart,showDep,showPattern,showDim){
  // ── 포인트 & 레이블 ──────────────────────────
  // 표시옵션과 점/라벨을 같은 기준으로 묶는다.
  // - 기초선 OFF: A/B/C/D/E 같은 기초점 숨김
  // - 종속선 OFF: G/⑭ 같은 종속점 숨김
  // - 패턴선 OFF: F/BP 같은 패턴 기준점 숨김
  // - 다트 OFF: a~f 다트점 숨김
  const gp=E("g");
  gp.setAttribute("id","layer-points");

  const addPoint = (pt, name, cls, enabled=true) => {
    if(!enabled) return;
    gp.appendChild(dot(pt,cls));
    gp.appendChild(lbl(pt,name,cls==="pt-dep"?"txt-dep":cls==="pt-main"?"txt-dark":"txt"));
  };

  // 기초점
  [
    [p.A, "A"], [p.B, "B"], [p.C, "C"], [p.D, "D"], [p.E, "E"]
  ].forEach(([pt,name]) => addPoint(pt, name, "pt", showBase));

  // 패턴 기준점
  addPoint(p.F,  "F",  "pt-main", showPattern);
  addPoint(p.BP, "BP", "pt-main", showPattern);

  // 종속 기준점
  addPoint(p.G,        "G",  "pt-dep", showDep);
  addPoint(p.SIDE_TOP, "⑭", "pt-dep", showDep);

  // 다트 apex 포인트
  if(showDart){
    [darts_.a,darts_.b,{apex:p.SIDE_TOP},darts_.d,darts_.e,darts_.f].forEach((d,i)=>{   // c apex = SIDE_TOP
      const names=["a","b","c","d","e","f"];
      gp.appendChild(dot(d.apex,"pt-main",3.5));
      gp.appendChild(lbl(d.apex,names[i],"txt-dark",5,-5));
    });
  }

  // B/F 판 이름은 패턴선 표시가 켜져 있을 때만 보이게 한다.
  if(showPattern){
    {const[px,py]=c2p(f.bw()*0.4, f.yWL()*0.45);
     gp.appendChild(E("text",{x:px,y:py,"font-size":22,"font-weight":"700",fill:"#ddd","text-anchor":"middle"},"B"));}
    {const[px,py]=c2p(f.sw()-f.fw()*0.4, f.yWL()*0.45);
     gp.appendChild(E("text",{x:px,y:py,"font-size":22,"font-weight":"700",fill:"#ddd","text-anchor":"middle"},"F"));}
  }

  svg.appendChild(gp);
}

// ── 곡선 손잡이 터치·펜 연결 (2026-11-19) ─────────────────────────────────────────────────────
//   목선·진동·소매 손잡이(drawFrontNeck/drawBackNeck/drawFrontArmhole/drawArmhole/drawSleeve)는 mousedown/window mousemove/mouseup 만
//   받아서 터치·펜으로는 끌 수 없었다(끌기 중에는 호환 마우스 이벤트가 오지 않는다). 손잡이마다 고치지 않고 **한 곳**에서 받아,
//   기존 손잡이 핸들러가 그대로 쓰는 mousedown/mousemove/mouseup 으로 넘겨준다 → 좌표 제약·공식·Undo(init.js mousedown 훅)·저장
//   (init.js mouseup 훅의 저장 예약)은 마우스와 같은 함수를 그대로 탄다. 마우스 포인터는 건드리지 않는다(종전 경로).
//   · 누른 포인터 하나만(isPrimary) · svg 에 pointer capture(render 가 손잡이를 다시 그려도 계속) · 손잡이는 가장 가까운 것을 22px(터치)/14px(펜) 안에서.
//   · 정상 종료 = pointerup(움직였을 때만 Undo 1회·저장). 취소 = pointercancel · lostpointercapture · 창 blur · 두 번째 손가락(핀치) →
//     시작 상태로 되돌리고, 이 조작이 쌓은 Undo 와 예약된 저장을 지운다(취소된 조작은 저장하지 않는다).
(function(){
  if (typeof svg === "undefined" || !svg.addEventListener) return;
  const HIT = { touch: 22, pen: 14 }, MOVE_PX = 3;
  let drag = null, hooked = false, savePending = false;
  // 예약된 저장 추적(wrap 만 — state.js 는 그대로): 직전 성공 편집의 저장이 드래그 도중 미확정 상태를 기록하거나 취소에 지워지지 않게 한다.
  let wrapped = false;
  function trackSave() {      // 저장 함수는 render.js 보다 늦게 올라올 수 있어 첫 누름에서 감싼다
    if (wrapped) return;
    const _mark = window.markAutoSave, _auto = window.autoSaveCurveData;
    if (typeof _mark !== "function" || typeof _auto !== "function") return;
    wrapped = true;
    window.markAutoSave = function () { savePending = true; return _mark.apply(this, arguments); };
    window.autoSaveCurveData = function () {
      savePending = false;
      const r = _auto.apply(this, arguments);
      if (r === true) { saveFailed = false; savedSnap = serializeEditState(); } else saveFailed = true;   // 실패를 성공으로 치지 않는다
      return r;
    };
  }
  trackSave();                                                       // 이미 있으면 즉시
  if (!wrapped) document.addEventListener("DOMContentLoaded", trackSave);   // 후속 스크립트(저장 함수) 로드 뒤 — 첫 마우스 저장 예약보다 먼저
  // 떠나기 전 보호(2026-12-07): 놓은 편집의 250ms 예약 저장이 아직 안 돌았거나 마지막 저장이 실패했고,
  //   지금 곡선이 마지막으로 확정 저장된(또는 시작 때 복원된) 곡선과 다를 때만 «미저장». 판정만 하고 아무것도 기록하지 않는다(projectFile beforeunload 가 읽는다).
  let saveFailed = false, savedSnap = null;
  const markBase = () => { if (savedSnap === null) savedSnap = serializeEditState(); };   // init.js(복원·generatePattern) 뒤 상태 = 새로고침하면 돌아오는 곡선
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", markBase); else markBase();
  window.curveAutoSaveGuard = Object.freeze({
    unsaved() {
      if (!wrapped || !(savePending || saveFailed)) return false;
      try { return serializeEditState() !== savedSnap; } catch (_) { return true; }
    }
  });
  const editOn = () => !!(state.armEditMode || state.neckEditMode || state.sleeveEditMode);
  const dartOn = () => typeof dartMoveState !== "undefined" && !!dartMoveState && !!dartMoveState.active;
  const fire = (t, type, x, y) => t.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: type === "mouseup" ? 0 : 1, view: window }));
  function pick(e) {
    let best = null, bd = Infinity;
    const lim = HIT[e.pointerType] || HIT.touch;
    svg.querySelectorAll("circle").forEach(c => {
      if (c.style.cursor !== "grab" || (c.closest && c.closest(".dart-rotate-handle"))) return;
      const b = c.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY);
      if (d <= Math.max(lim, Math.max(b.width, b.height) / 2) && d < bd) { bd = d; best = c; }
    });
    return best;
  }
  function end(kind) {
    const d = drag; if (!d) return; drag = null;
    try { svg.releasePointerCapture(d.id); } catch (_) { /* 무시 */ }
    fire(window, "mouseup", d.x, d.y);           // 손잡이 핸들러의 window 리스너를 정리(init.js 훅이 저장을 예약한다)
    if (kind === "up" && d.moved && serializeEditState() !== d.snap) return;   // 정상 종료: Undo 1회(mousedown 훅) + 저장(mouseup 훅)
    clearTimeout(state.autoSaveTimer); savePending = false;   // 취소·움직임 없는 탭 = 저장하지 않는다(직전 성공 편집 저장은 시작 때 이미 확정)
    state.undoStack = d.undo.slice(); state.redoStack = d.redo.slice();   // 길이가 아니라 통째로 복원(60개 상한 shift·redo 비움 대비)
    if (serializeEditState() !== d.snap) { applyEditSnapshot(d.snap); render(); }
  }
  svg.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" || !e.isPrimary || drag || !editOn() || dartOn()) return;
    trackSave();
    const cp = window.canvasPan;
    if (cp && (cp.touchCount() > 1 || cp.pinching())) return;
    const h = pick(e); if (!h) return;
    if (!hooked && cp && cp.onMultiTouch) { hooked = true; cp.onMultiTouch(() => end("multi")); }   // 두 번째 손가락 = 핀치 → 조작 취소
    e.preventDefault(); e.stopPropagation();    // 호환 마우스 이벤트·화면 팬 시작을 막는다
    const hb = h.getBoundingClientRect(), ox = hb.left + hb.width / 2 - e.clientX, oy = hb.top + hb.height / 2 - e.clientY;   // 손가락-손잡이 중심 어긋남 보정(첫 움직임에서 튀지 않게)
    if (savePending && typeof window.autoSaveCurveData === "function") { clearTimeout(state.autoSaveTimer); window.autoSaveCurveData(); }   // 직전 편집의 예약 저장을 지금(확정 상태로) 끝낸다
    drag = { id: e.pointerId, ox: ox, oy: oy, x: e.clientX + ox, y: e.clientY + oy, x0: e.clientX, y0: e.clientY, moved: false, snap: serializeEditState(), undo: state.undoStack.slice(), redo: state.redoStack.slice() };
    try { svg.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ }
    fire(h, "mousedown", e.clientX + ox, e.clientY + oy);
  });
  window.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX + drag.ox; drag.y = e.clientY + drag.oy;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > MOVE_PX) drag.moved = true;
    if (drag.moved) fire(window, "mousemove", drag.x, drag.y);
  });
  window.addEventListener("pointerup", e => { if (drag && e.pointerId === drag.id) end("up"); });
  window.addEventListener("pointercancel", e => { if (drag && e.pointerId === drag.id) end("cancel"); });
  svg.addEventListener("lostpointercapture", e => { if (drag && e.pointerId === drag.id) end("lost"); });
  window.addEventListener("blur", () => end("blur"));
})();
