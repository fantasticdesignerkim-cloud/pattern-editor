let isMeasureDirty = false;
function markDirty(ev){
  isMeasureDirty = true;
  const el = document.getElementById("dirtyState");
  if(el){
    el.textContent = t("note.handles.dirty");
    el.style.color = "#e07800";
    el.style.fontWeight = "700";
  }
  // 몸판 치수(B/W/BL)가 바뀔 때만 몸판 핸들 리셋.
  // 소매길이(inpSL)·소매단둘레(inpHem)는 몸판 형상과 무관하다 — 예전엔 inpHem 만 빼서 SL 을 바꾸면
  // 편집한 몸판 곡선이 사라지고, 다음 저장이 기본 곡선으로 그 치수의 저장값을 덮어썼다(2026-11-12 수정).
  // 소매산 핸들은 render() 가 소매 치수키 변화로 따로 다룬다.
  const changedId = ev?.target?.id;
  if(changedId === "inpB" || changedId === "inpW" || changedId === "inpBL"){
    resetBodyCurveHandles();
  }
}
// 진동선 조절점 = 앵커 P 에서 이웃 앵커 Q 방향을 deg 만큼 돌리고, P–Q 거리 × ratio 만큼 떨어진 점.
// 방향·비율은 형건님이 직접 편집한 진동선(B83·W64·BL38, armhole_data index 24)에서 잰 값이다.
// 예전 기본값(다음 앵커 반대쪽 180° × 0.3)은 앵커마다 뾰족한 모서리를 만들어 프린세스 분할이
// 자기교차로 막혔다. 같은 방향·비율을 모든 치수의 기본 앵커에 적용한다(앵커·h0·h4·hFb 는 그대로).
function armholeHandleAt(P, Q, deg, ratio){
  const a = deg*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
  const vx = (Q.x-P.x)*ratio, vy = (Q.y-P.y)*ratio;
  return { x: P.x + vx*c - vy*s, y: P.y + vx*s + vy*c };
}

// ── 핸들 초기화 (render 밖에서 실행) ──────────────
// render()는 state를 읽기만 하고, 핸들 초기화는 여기서만 한다.
function initHandles(f, p, B){
  // 앞목선 핸들
  if(!state.fNeckH){
    const circ = f.fnw(), fnd = f.fnd();
    const nTR = { x: f.sw(),      y: f.yB()     };
    const nTL = { x: f.sw()-circ, y: f.yB()     };
    const nBR = { x: f.sw(),      y: f.yB()+fnd };
    const nBL = { x: f.sw()-circ, y: f.yB()+fnd };
    const diagLen = Math.hypot(nBL.x-nTR.x, nBL.y-nTR.y);
    const diagUx  = (nBL.x-nTR.x)/diagLen, diagUy = (nBL.y-nTR.y)/diagLen;
    const div2 = { x: nTR.x+(nBL.x-nTR.x)*(2/3), y: nTR.y+(nBL.y-nTR.y)*(2/3) };
    const guideP = { x: div2.x+diagUx*0.5, y: div2.y+diagUy*0.5 };
    const d1 = Math.hypot(guideP.x-nBR.x, guideP.y-nBR.y)*0.25;
    const d2 = Math.hypot(nTL.x-guideP.x, nTL.y-guideP.y)*0.25;
    state.fNeckH = {
      h0: { x: nBR.x - d1, y: nBR.y      },
      h1: { x: nTL.x,      y: nTL.y + d2 },
    };
  }

  // 앞진동선 핸들
  if(!state.fArmH){
    const deg22 = 22*Math.PI/180;
    const nTL = { x: f.sw()-f.fnw(), y: f.yB() };
    const shLen_ = (nTL.x-(f.sw()-f.fw()))/Math.cos(deg22);
    const FSP = { x: nTL.x-(shLen_+1.8)*Math.cos(deg22), y: nTL.y+(shLen_+1.8)*Math.sin(deg22) };
    const vx_=p.BP.x-p.G.x, vy_=p.BP.y-p.G.y;
    const len_=Math.hypot(vx_,vy_);
    const ux_=-vx_/len_, uy_=-vy_/len_;
    const da_=(B/4-2.5)*Math.PI/180;
    const GG = { x: p.BP.x+(ux_*Math.cos(da_)-uy_*Math.sin(da_))*len_, y: p.BP.y+(ux_*Math.sin(da_)+uy_*Math.cos(da_))*len_ };
    const dF  = Math.hypot(FSP.x-GG.x, FSP.y-GG.y)*0.4;
    const perpFx = Math.sin(deg22), perpFy = Math.cos(deg22);
    state.fArmH = {
      hGa: { x: p.G.x,                    y: p.G.y - Math.hypot(GG.x-p.G.x,GG.y-p.G.y)*0.4 },
      hGb: { x: GG.x+(p.G.x-GG.x)*0.3,   y: GG.y+(p.G.y-GG.y)*0.3 },
      hFa: armholeHandleAt(GG, FSP, 19.676103, 0.326998),
      hFb: { x: FSP.x+perpFx*dF,          y: FSP.y+perpFy*dF        },
    };
  }

  // 뒤목선 핸들
  if(!state.bNeckH){
    const bND = { x: f.bnw(), y: -f.bnd() };
    const d = Math.hypot(bND.x-p.A.x, bND.y-p.A.y)*0.5;
    state.bNeckH = {
      h0: { x: p.A.x + d, y: p.A.y      },
      h1: { x: bND.x,     y: bND.y + d  },
    };
  }

  // 뒤진동선 핸들
  if(!state.armH){
    const deg18 = 18*Math.PI/180;
    const deg22 = 22*Math.PI/180;
    const bND = { x: f.bnw(), y: -f.bnd() };
    const fSNP_x = f.sw()-f.fnw();
    const armX   = f.sw()-f.fw();
    const fShLen = (fSNP_x-armX)/Math.cos(deg22)+1.8;
    const bShLen = fShLen+B/32-0.8;
    const bSP = { x: bND.x+bShLen*Math.cos(deg18), y: bND.y+bShLen*Math.sin(deg18) };
    const segLen  = (p.F.x-p.SIDE_TOP.x)/3+0.5;
    const segLen2 = (p.F.x-p.SIDE_TOP.x)/3+0.8;
    const fAux = { x: p.F.x-segLen*Math.cos(Math.PI/4),  y: p.F.y-segLen*Math.sin(Math.PI/4)  };
    const cAux = { x: p.C.x+segLen2*Math.cos(Math.PI/4), y: p.C.y-segLen2*Math.sin(Math.PI/4) };
    const A0=bSP, A1=cAux, A2=p.SIDE_TOP, A3=fAux, A4=p.G;
    const perpX=Math.sin(deg18), perpY=-Math.cos(deg18);
    const d01=Math.hypot(A1.x-A0.x,A1.y-A0.y)*0.4;
    const d34=Math.hypot(A4.x-A3.x,A4.y-A3.y)*0.4;
    state.armH = {
      h0:  { x: A0.x-perpX*d01,           y: A0.y-perpY*d01           },
      h1a: armholeHandleAt(A1, A0, -38.788885, 0.344846),
      h1b: armholeHandleAt(A1, A2,  21.137320, 0.451205),
      h2a: armholeHandleAt(A2, A1, -26.853942, 0.331576),
      h2b: armholeHandleAt(A2, A3,  23.573117, 0.402453),
      h3a: armholeHandleAt(A3, A2, -22.180120, 0.296578),
      h3b: armholeHandleAt(A3, A4,  16.942525, 0.484217),
      h4:  { x: A4.x,                     y: A4.y+d34                 },
      a1: {...A1}, a2: {...A2}, a3: {...A3},
    };
  }
}

function generatePattern(){
  // M1(L-019): B·W·BL 중 비었거나 0 이하이거나 숫자가 아닌 칸(n() = 0 · 음수) — 하나라도 있으면 생성하지 않고 «치수를 먼저 입력해 주세요».
  //   실패는 **아무것도 계산하지 않는다**: dirty 를 유지(원형 완료 잠금)하고 createDraft·render 를 부르지 않는다
  //   (render 는 음수를 막지 않아 createDraft(-1, …) 로 제도해 버린다). 화면·기존 완료본은 그대로 남는다.
  const missing = ["inpB", "inpW", "inpBL"].filter(id => !(n(id) > 0));
  const el = document.getElementById("dirtyState");
  if(window.microFx) ["inpB", "inpW", "inpBL"].forEach(id => { const f = document.getElementById(id); if(missing.includes(id)) window.microFx.fail(f); else window.microFx.unfail(f); });   // 해당 칸만 강조 · 정상 칸은 즉시 지움
  if(missing.length){
    isMeasureDirty = true;
    if(el){
      if(typeof i18n !== "undefined" && i18n.show) i18n.show(el, i18n.msg("mi.measure-missing"));   // 성공 문구를 남기지 않음 · 언어 전환 때 다시 씀 · 인라인 색은 그대로
      else el.textContent = t("mi.measure-missing");
      if(/^(#0F6E56|rgb\(15, 110, 86\))$/i.test(el.style.color)) el.style.color = "";   // 성공 초록이 실패 문구에 남지 않게(«치수 변경됨» 주황은 그대로)
    }
    return;
  }
  isMeasureDirty = false;
  if(el){
    el.textContent = t("note.handles.generated");
    el.style.color = "#0F6E56";
    el.style.fontWeight = "700";
  }
  // 치수가 바뀌었으면 핸들 리셋 후 재초기화
  const B=n("inpB"), W=n("inpW"), BL=n("inpBL");
  const d = createDraft(B, W, BL);
  initHandles(d.formula, d.pts, B);
  render();
}


function toggleNeckEdit(){
  if(!state.neckEditMode) setWorkMode("body");
  state.neckEditMode = !state.neckEditMode;
  const btn = document.getElementById("btnNeckEdit");
  btn.textContent  = state.neckEditMode ? t("note.handles.edit-end") : t("canvas.insp.btn-arm-edit");
  btn.style.background = state.neckEditMode ? "#cc3333" : "#aa44cc";
  render();
}

function toggleSleeveEdit(){
  if(!state.sleeveEditMode) setWorkMode("sleeve");
  state.sleeveEditMode = !state.sleeveEditMode;
  const btn = document.getElementById("btnSleeveEdit");
  btn.textContent  = state.sleeveEditMode ? t("note.handles.edit-end") : t("canvas.insp.btn-arm-edit");
  btn.style.background = state.sleeveEditMode ? "#cc3333" : "#ff8800";
  render();
}

// ── 진동선 편집 모드 ──────────────────────────
function toggleArmEdit(){
  if(!state.armEditMode) setWorkMode("body");
  state.armEditMode = !state.armEditMode;
  const btn = document.getElementById("btnArmEdit");
  btn.textContent  = state.armEditMode ? t("note.handles.edit-end") : t("canvas.insp.btn-arm-edit");
  btn.style.background = state.armEditMode ? "#cc3333" : "#3399ff";
  render();
}


// ── 소매산 앵커 개별 리셋 ──────────────────────
function resetSleeveAnchors(){
  resetSleeveCurveHandles();
  render();
  const btn = document.getElementById("btnSleeveReset");
  if(btn){ btn.textContent = t("note.handles.reset-done"); setTimeout(()=>{ btn.textContent = t("canvas.insp.label-4"); }, 1200); }
}
