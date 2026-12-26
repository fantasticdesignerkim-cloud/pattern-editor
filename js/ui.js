// ══════════════════════════════════════════════
// js/ui.js — CAD workspace의 "노출 상태"만 중앙화한다.
//
// 경계:
//  - UI 상태는 stage / tool 두 값이 전부다. tool 은 **실제 캔버스 상호작용 모드가 있는
//    것**만 남긴다(dart, curves). 보기·파일은 도구가 아니라 상단 메뉴이고, 치수는
//    원형 stage의 기본 패널이므로 tool 이 아니다.
//  - 엔진 상태(선택 조각·다트 각도·편집 모드)를 복제하지 않는다. "작업 중(busy)"도
//    저장하지 않고 매번 실제 DOM에서 파생한다.
//  - 기능 함수(generatePattern / toggleDartMove / toggleArmEdit ...)를 호출하지 않는다.
//    기존 inline onclick이 기능을 담당하고, 여기서는 stage/tool 선택과 노출만 본다.
//    예외: DB1b 몸판 디자인 적용(onApplyBodyLength)만은 designBodice.computeGeometry 로
//    재계산해 project.working 에 원자적으로 커밋하고 render() 한다(design stage 전용 기능).
//  - DOM은 최초부터 전부 존재한다. innerHTML 없이
//    hidden / disabled / aria-* 만 갱신한다.
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // stage 별 도구. 다트·곡선 성형은 "원형(draft)" 을 만드는 작업이므로 draft stage 의
  // 도구다. design stage 는 실제 designProject·reference renderer 가 구현되기 전까지
  // 가용 stage 목록에 없다(STAGE_TOOLS 에 키 없음 = 미가용 → 정직하게 disabled).
  // 진입 시 도구를 자동 선택하지 않는다(tool=null). 도구·context 는 사용자가 캔버스
  // 상단 바에서 직접 고를 때만 나타난다.
  // design 은 stage 로 존재하지만 원형용 도구를 노출하지 않는다(빈 배열) — 원형 다트·곡선
  // 도구는 draft 책임. design 탭의 실제 활성 조건은 STAGE_TOOLS 키 유무가 아니라
  // designWorkflow.hasProject()다(stageAvailable 참고). project 생성 권한은 D3b 의
  // "디자인 시작" 버튼만 가진다(탭 클릭은 기존 project 탐색만).
  const STAGE_TOOLS  = { draft: ["dart", "curves"], design: [] };
  const DEFAULT_TOOL = { draft: null, design: null };

  // ── UI 상태: 이 두 값이 전부 ──────────────────
  const uiState = { stage: "draft", tool: null };

  const stageEls = () => document.querySelectorAll("[data-stage]");
  const toolEls  = () => document.querySelectorAll("[data-tool]");
  const panelEls = () => document.querySelectorAll("[data-panel]");
  const fileMenu = () => document.querySelector('[data-menu="file"]');
  const text     = (id) => {
    const el = document.getElementById(id);
    return el ? el.textContent.trim() : "";
  };

  // ── busy 파생: 저장하지 않고 실제 DOM에서 읽는다 ──
  // 다트 이동 버튼의 진행 상태 = data-state(dartMove.js setBtn 이 글자와 함께 세팅) — 화면 글자 «취소» 로 판정하지 않는다(i18n 0단계).
  function dartBtnBusy() {
    const b = document.getElementById("btnDartMove");
    return !!(b && b.getAttribute && b.getAttribute("data-state") === "busy");
  }
  function isDartBusy() {
    if (dartBtnBusy()) return true;
    const row = document.getElementById("dartSideRow");
    return !!(row && row.style.display !== "none");
  }
  function isCurveBusy() {
    // 곡선 편집 중 = state 의 편집 모드 값(handles.js toggle*Edit 가 버튼 글자와 함께 바꾸는 값) — 화면 글자로 판정하지 않는다(i18n 0단계).
    return !!(typeof state !== "undefined" && state && (state.armEditMode || state.neckEditMode || state.sleeveEditMode));
  }
  function busyTool() {
    if (isDartBusy())  return "dart";
    if (isCurveBusy()) return "curves";
    return null;
  }

  // context-host 에 띄울 "도구 패널"만 파생한다(measurements 는 별개로 stage 파생).
  // busy 가 tool 보다 우선. measurements 와 상호배타로 묶지 않는다 —
  // 원형 stage 에서는 우측 치수 inspector 와 도구 popup 이 동시에 보여야 한다.
  function contextTool() {
    const busy = busyTool();
    if (busy) return busy;      // "dart" | "curves"
    return uiState.tool;        // "dart" | "curves" | null
  }

  // render.js(및 외부)가 읽는 읽기 전용 신호. design 화면 여부.
  function isDesignStageActive() { return uiState.stage === "design"; }

  // stage 진입 가용성. design 은 project 가 있어야만 진입 가능(계약 교정 1) — 완료본만
  // 있고 project 가 없으면 탭을 눌러도 빈 design 에 들어가지 않는다. project 생성은
  // "디자인 시작"(D3b) 전용.
  function stageAvailable(stage) {
    if (stage === "design") return !!(window.designWorkflow && window.designWorkflow.hasProject());
    return Object.prototype.hasOwnProperty.call(STAGE_TOOLS, stage);
  }

  // ── 필수 함수 1: stage 전환 (수동만, busy 중에는 잠금) ──
  function setWorkspaceStage(stage) {
    if (!STAGE_TOOLS[stage]) return;
    if (!stageAvailable(stage)) return;   // design: project 없으면 진입 불가
    if (busyTool()) return;
    const changed = uiState.stage !== stage;
    uiState.stage = stage;
    if (!STAGE_TOOLS[stage].includes(uiState.tool)) uiState.tool = DEFAULT_TOOL[stage];
    refresh();
    // stage 전환 시 캔버스를 다시 그린다(setWorkspaceStage 는 원래 render 를 호출하지
    // 않았다). draft↔design 전환에서 라이브 원형 ↔ design 레이어가 즉시 바뀌게 한다.
    // design 진입은 designLayout.enterDesign()(소매 auto 배치 + 몸판 카메라 중앙 + render).
    if (changed) {
      if (uiState.stage === "design" && window.designLayout) window.designLayout.enterDesign();
      else if (typeof render === "function") render();
    }
  }

  // ── 필수 함수 2: 도구 선택 (busy 중에는 그 도구만 허용) ──
  // idle 에서 동일 도구 재선택 = 닫힘(tool=null). busy 중 동일 도구는 유지(강제 종료 없음).
  function setActiveTool(tool) {
    const busy = busyTool();
    if (busy && tool !== busy) return;
    if (!STAGE_TOOLS[uiState.stage].includes(tool)) return;
    uiState.tool = (tool === uiState.tool && !busy) ? null : tool;
    refresh();
  }

  // ── tool 동기화: busy(실제 DOM 파생)에서 tool 을 맞춘다 ──
  // refresh 맨 앞에서 1회만 실행해, 뒤이은 updateContextActions(aria-pressed) 와
  // updateContextInspector(패널 표시) 가 **같은 tool 값**을 보게 한다. 이 조정을
  // inspector 안에 두면 actions 가 먼저 옛 tool 로 aria-pressed 를 굳혀 버린다
  // (Reset 후 tool=null 인데 도구 버튼이 계속 눌린 것처럼 보이던 순서 버그).
  function syncToolFromBusy() {
    const busy = busyTool();
    if (busy && uiState.tool !== busy) uiState.tool = busy;   // busy 면 그 도구로
    // dart Apply 는 현재 다트만 커밋하고 세션을 유지한다(busy=dart) → 이 분기에 안 걸려
    // tool=dart 가 유지된다(다중다트 연속 작업). Cancel·Reset 만 세션을 닫아 busy=false 가
    // 되고, 그때 tool=null 로 되돌린다. curves 는 편집 종료 후에도 tool=curves 를 유지한다.
    // dartMove.js 를 바꾸지 않고 실제 DOM 파생(busyTool)만으로 판정한다.
    if (uiState.tool === "dart" && busy !== "dart") uiState.tool = null;
  }

  // ── 필수 함수 3: 현재 컨텍스트의 inspector만 노출 ──
  function updateContextInspector() {
    // 두 표시를 독립 파생한다(상호배타로 묶지 않는다):
    //  · measurements(우측 치수 inspector 패널) = stage 로만. 도구 선택과 무관하게
    //    원형 stage 에서는 항상 표시한다.
    //  · dart/curves(context-host popup) = 선택/busy 도구.
    const ctx = contextTool();
    panelEls().forEach(p => {
      const name = p.dataset.panel;
      // 우측 inspector 패널은 stage 로 상호배타 표시(동시 노출 금지):
      //  · measurements = draft 에서만 · design-body = design 에서만.
      if (name === "measurements") p.hidden = uiState.stage !== "draft";
      else if (name === "design-body") p.hidden = uiState.stage !== "design";
      else p.hidden = name !== ctx;   // dart/curves context-host popup
    });

    // 우측 inspector 는 draft(치수) 와 design(몸판 디자인) 에서 쓴다. 그 외에는 숨겨
    // (CSS :has 가 280px column 도 함께 제거). 두 stage 만 진입 가능하므로 사실상 상시.
    const inspector = document.querySelector(".inspector");
    if (inspector) inspector.hidden = !(uiState.stage === "draft" || uiState.stage === "design");

    // 다트 패널: idle 안내 / busy 컨텍스트 전환 (가짜 수치 없음)
    const dartBusy = isDartBusy();
    const idle = document.querySelector("[data-dart-idle]");
    const work = document.querySelector("[data-dart-busy]");
    if (idle) idle.hidden = dartBusy;
    if (work) work.hidden = !dartBusy;
  }

  // ── 필수 함수 4: stage/tool/메뉴의 활성·가용 상태 ──
  function updateContextActions() {
    const busy = busyTool();

    stageEls().forEach(btn => {
      const stage = btn.dataset.stage;
      // design 탭 활성 = designWorkflow.hasProject()(계약 교정 1). project 가 없으면
      // 완료본이 있어도 disabled — 탭만으로 빈 design 진입 금지. draft 는 상시 가용.
      const available = stageAvailable(stage);
      // 재단 준비 화면(js/cutPrep.js 오버레이 · stage 는 design 그대로)이 열려 있으면 «재단» 탭이 선택 표시를 갖는다.
      const isCurrent = stage === uiState.stage && !(window.cutPrep && window.cutPrep.isOpen());
      btn.setAttribute("aria-selected", String(isCurrent));
      const blocked = !available || (!!busy && !isCurrent);
      btn.disabled = blocked;
      if (blocked) btn.setAttribute("aria-disabled", "true");
      else         btn.removeAttribute("aria-disabled");
    });

    toolEls().forEach(btn => {
      const t = btn.dataset.tool;
      const ok = STAGE_TOOLS[uiState.stage].includes(t) && (!busy || t === busy);
      btn.disabled = !ok;
      btn.setAttribute("aria-pressed", String(ok && t === uiState.tool));
      if (ok) btn.removeAttribute("aria-disabled");
      else    btn.setAttribute("aria-disabled", "true");
    });

    // 파일 메뉴: 작업 중에는 닫고 접근 차단(보기 메뉴는 계속 허용).
    // <summary> 에는 disabled 속성이 없으므로 aria-disabled 표시 + 기본동작 차단으로 처리.
    const file = fileMenu();
    if (file) {
      const sum = file.querySelector("summary");
      if (busy) {
        file.open = false;
        sum.setAttribute("aria-disabled", "true");
        sum.setAttribute("title", t("note.ui.file-menu-busy"));
      } else {
        sum.removeAttribute("aria-disabled");
        sum.setAttribute("title", t("header.menu-file.summary-1"));
      }
    }

    syncDartLabel();
  }

  function refresh() {
    syncToolFromBusy();
    // chrome 표시 전용 stage 신호(CSS 가 design 에서 toolbar·메뉴·undo/redo 를 숨긴다).
    // 기존 inspector.hidden(updateContextInspector) 로직은 그대로 두어 이중 책임을 막는다.
    document.documentElement.dataset.workspaceStage = uiState.stage;
    updateContextActions();
    updateContextInspector();
    updateDartInspector();
    updateCompletionUI();
    updateDesignBodyPanel();
    // Design 통합 상태는 서브탭 활성 여부와 무관하게(hidden 이어도) 현재 project 로 항상 갱신 —
    // 경로 의존적 stale 방지(designProjectNow() 가 null 이면 자체 가드로 "Design 미완료").
    updateDesignResultUI(designProjectNow());
  }

  // ── 원형 완료 최소 UI ─────────────────────────
  // 읽기 전용: blockWorkflow.latest()·hasCompleted() 와 dirty(isMeasureDirty)·busy(busyTool)
  // 만 읽어 버튼/문구를 갱신한다. isCurrentDraftChanged() 는 호출하지 않는다(자동 hash
  // 비교·canvas observer 금지). uiState 에 완료 상태를 복제하지 않는다.
  function measurementsDirty() {
    return (typeof isMeasureDirty !== "undefined") && !!isMeasureDirty;
  }

  function updateCompletionUI() {
    const btn  = document.getElementById("btnCompleteDraft");
    const note = document.getElementById("blockStatusNote");
    if (!btn && !note) return;
    const wf = window.blockWorkflow;
    const dirty = measurementsDirty();
    const busy = !!busyTool();
    const completed = !!(wf && wf.hasCompleted());
    const latestV = completed ? wf.latest().version : 0;

    if (btn) {
      btn.textContent = completed ? t("note.ui.btn-complete-again") : t("inspector.insp.btn-complete-draft");
      const blocked = dirty || busy;
      btn.disabled = blocked;
      if (blocked) {
        btn.setAttribute("aria-disabled", "true");
        btn.setAttribute("title", dirty
          ? t("note.ui.btn-complete-title-dirty")
          : t("note.ui.btn-complete-title-busy"));
      } else {
        btn.removeAttribute("aria-disabled");
        btn.setAttribute("title", t("note.ui.btn-complete-title"));
      }
    }
    if (note) {
      // 정직한 표현: 완료 후 draft 를 수정했어도 자동 비교 전에는 "완료본 v_ 보관 중".
      i18n.show(note, dirty ? i18n.msg("note.ui.block-status-dirty")
        : busy ? i18n.msg("note.ui.block-status-busy")
        : completed ? i18n.msg("note.ui.block-status-kept", { v: latestV })
        : i18n.msg("inspector.insp.block-status-note"));
    }
    miKeep("draft", !dirty && !busy && completed, null);   // M3: 변경됨·작업 중·미완료면 완료 체크 즉시 지움

    // ── 디자인 시작/계속 버튼(D3b-1) ──
    // enabled = hasCompleted() && !busy. dirty 는 허용(기존 완료본으로 시작하므로).
    // project 가 있으면 그 고정 version 을 title 로 노출(디자인 계속), 없으면 완료본 version.
    // 별도 note 를 만들지 않는다(#blockStatusNote 가 "완료본 v_ 보관 중" 을 이미 표시).
    const startBtn = document.getElementById("btnStartDesign");
    if (startBtn) {
      const dw = window.designWorkflow;
      const hasProject = !!(dw && dw.hasProject());
      const startEnabled = completed && !busy;   // dirty 무관
      startBtn.textContent = hasProject ? t("note.ui.btn-design-continue") : t("inspector.insp.btn-start-design");
      startBtn.disabled = !startEnabled;
      if (!startEnabled) {
        startBtn.setAttribute("aria-disabled", "true");
        startBtn.setAttribute("title", !completed
          ? t("note.ui.btn-start-title-off")
          : t("note.ui.btn-start-title-busy"));
      } else {
        startBtn.removeAttribute("aria-disabled");
        startBtn.setAttribute("title", hasProject
          ? t("note.ui.btn-start-title-continue", { version: dw.current().sourceBlock.version })
          : t("note.ui.btn-start-title", { version: latestV }));
      }
    }
  }

  // 완료 버튼 클릭: dirty/busy 재검사 → blockWorkflow.complete() → 성공 refresh /
  // 실패 시 성공 상태를 바꾸지 않고 reason 별로 문구만 정직하게 안내(콘솔로 흘리지 않음).
  // stage 를 활성화하거나 자동 전환하지 않는다.
  // M3 완료 체크(표시 전용 · L-019): 완료 버튼으로 새 완료본이 확정됐을 때만 상태 줄 앞에 체크(microFx.check · class 만).
  //   isNew: true = 새 완료본 → 체크 / false = 같은 내용 다시 완료 → 새로 띄우지 않음 / null = 실패 → 남은 체크 지움.
  //   판정은 완료본 버전·해시·r.idempotent 로만(화면 글자 아님). refresh·프로젝트 열기·언어 전환 경로에서는 부르지 않는다.
  //   체크는 «어느 프로젝트의 어느 완료본» 것인지(miOwner) 기억한다. 기존 상태 갱신(update*UI)이 miKeep 으로
  //   상태가 «완료»가 아니거나(변경됨·미완료·완료 불가) 프로젝트·완료본이 달라졌으면 즉시 지운다(남은 시간 무시).
  //   유효한 완료 상태의 일반 갱신·같은 내용 다시 완료는 다시 그리지 않고 남은 시간만 유지한다.
  const miOwner = {};
  function miToken(key, project) {   // 완료본 식별: 원형 = 완료본 객체(같은 내용 다시 완료 시 같은 객체) · 나머지 = 해시(+출처)
    if (key === "draft") { const wf = window.blockWorkflow; return (wf && wf.latest()) || null; }
    const mod = { bodice: window.bodiceCheckpoint, sleeve: window.sleeveCheckpoint, collar: window.collarCheckpoint, design: window.designResult }[key];
    const l = project && mod && mod.latest ? mod.latest(project) : null;
    if (!l) return null;
    return key === "bodice" ? l.hash + "|" + l.sourceVersion : key === "sleeve" ? l.hash + "|" + l.sourceBodiceHash : l.hash;
  }
  function miDone(key, id, isNew, project) {
    const fx = window.microFx; if (!fx) return;
    if (isNew === null) { fx.clear("done-" + key); delete miOwner[key]; }
    else if (isNew) { fx.check(document.getElementById(id), { key: "done-" + key }); miOwner[key] = { project: project || null, token: miToken(key, project) }; }
  }
  function miKeep(key, valid, project) {
    const fx = window.microFx; if (!fx) return;
    if (!fx.active("done-" + key)) { delete miOwner[key]; return; }
    const o = miOwner[key];
    if (!valid || !o || o.project !== (project || null) || !o.token || o.token !== miToken(key, project)) { fx.clear("done-" + key); delete miOwner[key]; }
  }
  function onCompleteDraft() {
    const wf = window.blockWorkflow;
    if (!wf) return;
    if (measurementsDirty() || busyTool()) { refresh(); return; }  // 방어 재검사
    const prevVer = wf.latest() ? wf.latest().version : null;   // M3: 새 version 이 생겼을 때만 체크
    let ok = true, reason = null;
    try { wf.complete(); }
    catch (e) { ok = false; reason = e && e.reason; }
    if (ok) { refresh(); miDone("draft", "blockStatusNote", !!wf.latest() && wf.latest().version !== prevVer); return; }
    miDone("draft", "blockStatusNote", null);
    const note = document.getElementById("blockStatusNote");
    if (note) {
      i18n.show(note, reason === "measure-dirty" ? i18n.msg("note.ui.block-status-dirty")
        : reason === "dart-stale" ? i18n.msg("note.ui.block-status-dart-stale")
        : (reason === "dart-busy" || reason === "edit-busy") ? i18n.msg("note.ui.block-status-busy")
        : i18n.msg("note.ui.block-status-failed"));
    }
    // refresh 를 부르지 않아 성공 상태·문구를 오염시키지 않고 실패 안내를 유지한다.
  }

  // 디자인 시작/계속 클릭: hasCompleted && !busy 재검사(UI disabled 만 믿지 않음) →
  // project 없으면 startFromBlock(latest()) / 있으면 current() → 성공한 뒤에만
  // setWorkspaceStage("design"). 실패 시 draft 유지·오염 0·정직한 문구.
  // 자동 complete·재캡처·latest 자동 교체·busy 강제 종료 없음.
  function onStartDesign() {
    const bw = window.blockWorkflow, dw = window.designWorkflow;
    if (!bw || !dw) return;
    // ★ 재검사: 완료본 없음/busy 중이면 진입 금지(dirty 는 허용).
    if (!bw.hasCompleted() || busyTool()) { refresh(); return; }
    let project = null, reason = null;
    try {
      const fresh = !dw.hasProject();
      project = fresh ? dw.startFromBlock(bw.latest()) : dw.current();
      // 새 프로젝트의 «아직 저장 안 한 변경 없음» 기준점(저장하지 않은 작업 보호 · projectFile.hasUnsavedChanges)
      if (fresh && project && window.projectFile && window.projectFile.markSaved) window.projectFile.markSaved();
    } catch (e) { reason = (e && e.reason) || "start-failed"; }
    if (!project) {
      const note = document.getElementById("blockStatusNote");
      if (note) i18n.show(note, reason === "stale-schema-version" ? i18n.msg("note.ui.block-status-stale-schema") : i18n.msg("note.ui.block-status-start-failed"));
      return; // draft 유지, project/version 오염 0
    }
    setWorkspaceStage("design"); // 성공 후에만(내부에서 hasProject·busy 게이트 재확인)
  }

  // ── DB1b: 몸판 디자인(허리 아래 길이) 컨트롤러 ──────────────────
  // ui.js 는 원칙적으로 기능 함수를 호출하지 않지만, design-body 적용만은 예외다 —
  // designBodice.computeGeometry 로 재계산해 project.working 에 원자적으로 커밋하고
  // render() 한다. 계산 기준은 **항상 referenceGeometry**(현재 working 을 입력으로
  // 재사용하지 않는다). 실패 시 parameters·geometry·화면 변화 0.
  function fmtL(v) { return String(Math.round(v * 10) / 10); }
  // 단추 크기처럼 0.01cm 정밀도가 의미 있는 편집값·안내(1.15 가 1.2 로 반올림되면 안 된다): 입력칸 = cm 3자리까지 · 안내 = mm 2자리까지
  function fmtP(v) { return String(Math.round(v * 1000) / 1000); }
  function fmtMm(v) { return String(Math.round(v * 1000) / 100); }
  function designProjectNow() {
    const dw = window.designWorkflow;
    const project = dw && dw.current();
    return (uiState.stage === "design" && project) ? project : null;
  }
  function committedBody(project) {
    const b = project && project.working && project.working.parameters && project.working.parameters.body;
    const num = (k) => (b && typeof b[k] === "number") ? b[k] : 0;
    // ★ 다트 총량만 "미지정 = 원형 그대로" 라 0 으로 뭉개지 않고 null 로 남긴다.
    const dt = (b && typeof b.waistDartTotalCm === "number") ? b.waistDartTotalCm : null;
    const wt = (b && typeof b.targetFinishedWaistCm === "number") ? b.targetFinishedWaistCm : null;
    const ds = (b && b.waistDartScales && typeof b.waistDartScales === "object") ? b.waistDartScales : null;
    const fl = (b && b.flare === true) ? true : null;
    return { L: num("hemExtensionBelowWaistCm"), E: num("bustEaseCm"), W: num("waistSideOffsetCm"), H: num("hemSideOffsetCm"), Cv: num("sideSeamCurve"), Dt: dt, Wt: wt, Ds: ds, Fl: fl };
  }
  // 프리미티브(line/path) 호 길이(cubic 은 평탄화 합).
  function primArcLen(pr) {
    const d = (a, c) => Math.hypot(c.x - a.x, c.y - a.y);
    if (pr.kind === "line") return d(pr.from, pr.to);
    if (!Array.isArray(pr.commands)) return 0;
    let total = 0, cur = pr.commands[0] && pr.commands[0].points[0];
    pr.commands.forEach(cmd => {
      if (cmd.type === "M") { cur = cmd.points[0]; return; }
      if (cmd.type !== "C" || !cur) return;
      const p0 = cur, p1 = cmd.points[0], p2 = cmd.points[1], p3 = cmd.points[2];
      let prev = p0; for (let i = 1; i <= 24; i++) { const t = i / 24, u = 1 - t; const q = { x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x, y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y }; total += d(prev, q); prev = q; }
      cur = p3;
    });
    return total;
  }
  const primEnds = (pr) => pr.kind === "line" ? [pr.from, pr.to] : [pr.commands[0].points[0], pr.commands[pr.commands.length - 1].points.slice(-1)[0]];
  // 구조 모서리(SV2). SV3 봉제 의미(neckline/shoulder/armhole)가 붙어도 아래 fallback 이
  // 기존과 같은 세그먼트를 고르도록 이 집합만 배제한다(측정 경로 교체 아님).
  const STRUCT_EDGE = { center: 1, waist: 1, "side-seam": 1, hem: 1 };
  // 한 piece 의 네크라인 호 길이: center 목점(top=FNP/BNP)에 닿는 비구조 outline seg.
  function necklineLen(geometry, piece) {
    const b = geometry && geometry[piece]; if (!b || !Array.isArray(b.outline)) return 0;
    // parametric 결과: computeGeometry 가 designBodice.measureNeckline 으로 측정해 실은 piece 스칼라
    // (다세그먼트 스퀘어 포함, primitive 표식 없음). 없으면(원본/미적용) center 목점 단일 seg 추적.
    if (typeof b.necklineLenCm === "number") return b.necklineLenCm;
    const center = b.outline.find(pr => pr.edge === "center"); if (!center) return 0;
    const ce = primEnds(center); const FNP = ce[0].y < ce[1].y ? ce[0] : ce[1];
    const near = (a, c) => Math.hypot(a.x - c.x, a.y - c.y) < 0.02;
    const seg = b.outline.find(pr => !STRUCT_EDGE[pr.edge] && (() => { const e = primEnds(pr); return near(e[0], FNP) || near(e[1], FNP); })());
    return seg ? primArcLen(seg) : 0;
  }
  function neckLenNote(project) {
    const g = project && project.working && project.working.geometry;
    const el = document.getElementById("designNeckLenNote"); if (!el) return;
    if (!g) { el.textContent = ""; return; }
    // 앞·뒤판은 반쪽 패턴. 반패턴 합계 = 앞반+뒤반. 완성 목둘레 = 2×(반패턴 합계).
    // 카라: 전체 카라=완성 목둘레 / 중심 접어재단 반쪽 카라=반패턴 합계.
    // manual(세부 수정) 상태는 파라미터가 아니라 designOutline 에 스플라이스된 네크라인 boundary 에서 측정.
    const nk = project.working && project.working.parameters && project.working.parameters.neckline;
    const manual = nk && nk.mode === "manual" && window.designLineTool && window.designLineTool.necklineBoundaryLen;
    const f = manual ? window.designLineTool.necklineBoundaryLen("front") : necklineLen(g, "front");
    const b = manual ? window.designLineTool.necklineBoundaryLen("back") : necklineLen(g, "back");
    const half = f + b;
    i18n.show(el, i18n.msg("note.ui.neck-len", { f: fmtL(f), b: fmtL(b), half: fmtL(half), total: fmtL(2 * half) }));
  }
  function committedNeckline(project) {
    const n = project && project.working && project.working.parameters && project.working.parameters.neckline;
    const np = (n && n.parameters) || {};
    const type = (n && n.type) || "original";
    const num = (k, d) => typeof np[k] === "number" ? np[k] : d;
    return {
      type: type, mode: (n && n.mode) || "parametric",
      W: num("neckWidthCm", 0), F: num("frontDepthCm", 0), B: num("backDepthCm", 0),
      // 곡선 정도(round/boat): 미저장이면 형태 기본값(round=1, boat=0.5)
      CA: num("curveAmountNorm", type === "boat" ? 0.5 : 1),
      VD: num("vPointDepthCm", 0), SW: num("squareWidthCm", 0), CR: num("cornerRadiusCm", 0)
    };
  }
  // ── 네크라인 카드(기본형) ── aria-pressed 로 현재 형태 저장. 값의 진실은 DOM(카드+입력).
  function currentNeckType() {
    const cards = document.getElementById("necklineCards");
    if (!cards) return "original";
    const on = cards.querySelector('.neck-card[aria-pressed="true"]');
    return on ? on.getAttribute("data-neck") : "original";
  }
  function setNeckType(type) {
    const cards = document.getElementById("necklineCards");
    if (!cards) return;
    cards.querySelectorAll(".neck-card").forEach(c => c.setAttribute("aria-pressed", c.getAttribute("data-neck") === type ? "true" : "false"));
    syncNecklineRows(type);
  }
  // 형태별 입력 행 표시/숨김. original 이면 전부 숨김. round/boat=곡선정도, v=V끝점, square=가로폭·모서리.
  function syncNecklineRows(type) {
    const cards = document.getElementById("necklineCards");
    const panel = cards && cards.closest(".insp-body");
    if (!panel) return;
    panel.querySelectorAll("[data-neck-for]").forEach(r => {
      const forTypes = r.getAttribute("data-neck-for").split(/\s+/);
      const show = type !== "original" && (forTypes.indexOf("common") >= 0 || forTypes.indexOf(type) >= 0);
      r.hidden = !show;
      // 곡선 정도 행을 처음 표시할 때 비어 있으면 형태 기본값 채움(빈 값=0=평평 방지). round/boat/shirt 공용.
      if (show && r.getAttribute("data-neck-for").indexOf("round") >= 0) {
        const inp = document.getElementById("inpNeckCurveAmount");
        if (inp && String(inp.value).trim() === "") inp.value = fmtL(type === "boat" ? 0.5 : 1);
      }
    });
  }
  // ── 몸판 라인 카탈로그([패턴학교] P.14–35) ──
  //   프리셋은 **입력칸 묶음**이다. 적용하면 아래 입력들을 채우고 그대로 적용한다 — 그 뒤 사용자가
  //   값을 고치면 더 이상 그 라인이 아니므로, 선택 상태를 형상에 저장하지 않는다(칼라와 같은 원칙).
  //   예외는 **다트 배분**(waistDartScales) — 입력칸이 없어 parameters 에만 산다.
  let bodyPanelProject = null;   // 프로젝트 저장: 몸판 입력칸을 마지막으로 채운 project(미반영 입력 판정 기준)
  let pendingDartScales;   // undefined = 이번 적용에서 건드리지 않음 / null = 제거 / 객체 = 설정
  let pendingFlare;        // 〃 (true = 다트를 닫아 밑단 벌리기)
  let pendingNeckTuck;     // 〃 (true = 다트를 닫아 목둘레 절개 2곳 벌리기, 프리셋 Ⓘ · "J" = Ⓘ + 중심 평행 띠, 프리셋 Ⓙ — 플레어·이음선과 함께 쓰지 않는다)
  let pendingNeckGatherBand;   // 〃 (true = Ⓚ 방법 + 앞·뒤 중심 평행 띠, 프리셋 Ⓛ — Ⓚ 키와 별개, 턱·플레어·이음선과 함께 쓰지 않는다)
  let pendingNeckGather;   // 〃 (true = 다트를 닫아 목둘레 절개 1곳 벌리고 개더로 줄이기, 프리셋 Ⓚ — 턱·플레어·이음선과 함께 쓰지 않는다)
  let pendingFlareSlash;   // 〃 (true = 진동 가장 안쪽 수직 절개로 플레어 더 벌리기, 프리셋 Ⓗ — flare 전제)
  let pendingWaistSeam;    // 〃 (true = 허리 이음선 — 상·하 조각 분리, 프리셋 Ⓜ)
  let pendingPeplumCut;    // 〃 (true = 페플럼 WL 등분 수직 절개 벌림, 프리셋 Ⓞ — waistSeam 전제)
  let pendingPeplumFlare;  // 〃 (true = 페플럼을 맞대면서 플레어 벌리기, 프리셋 Ⓝ — waistSeam 전제)
  let pendingYokeSeam;     // 〃 (true = 요크 이음선 — 요크·몸판 조각 분리, 프리셋 Ⓠ·Ⓡ / "S" = 요크 이음선 ② Ⓢ)
  let pendingYokeGather;   // 〃 (true = 이음선 아래 몸판 중심 개더 띠, 프리셋 Ⓡ — yokeSeam 전제)
  let pendingPrincess;     // 〃 ("E"·"F" = 프린세스 이음선 — 앞·뒤 중심·옆 조각 분리, 프리셋 Ⓔ·Ⓕ)
  let pendingDartExtra;    // 〃 (객체 {a,e} = 다트 폭 절대 증가 cm, 프리셋 Ⓕ — princess 전제)
  // ── 프리셋 선택 화면 표시 이름(2026-11-19 사용자 승인 1차 디자인 UI ②) ──
  //   선행 교재 식별자(A~Z·a~z·Ⓐ~ⓩ + « · »)와 교재 페이지(P.N)만 화면에서 숨긴다. 저장 ID·option value·프리셋 원본 메타·
  //   제도 근거(symbol·page·label 레코드)는 그대로다 — 표시 문자열만 바꾼다. 숨긴 뒤 같은 목록 안에 같은 이름이 생기면
  //   그 옵션들은 원래 문구를 그대로 쓴다(동명 옵션 구분 보장).
  const PRESET_LEAD_ID = /^\s*(?:[A-Za-z]|[Ⓐ-ⓩ])\s*·\s*/;
  function presetDisplayName(label) { return String(label == null ? "" : label).replace(PRESET_LEAD_ID, ""); }
  // opts: [{ value, label, available }] → 같은 순서의 표시 문자열. familyLabelOf 가 있으면 family 이름(교재 표식·페이지 없는 원래 이름).
  function presetDisplayLabels(opts, familyLabelOf) {
    const names = opts.map(o => familyLabelOf ? (familyLabelOf(o.value) || o.label) : presetDisplayName(o.label));
    const count = {}; names.forEach(n => { count[n] = (count[n] || 0) + 1; });
    return names.map((n, i) => (n && count[n] === 1) ? n : opts[i].label);
  }
  // 프리셋 선택 목록의 글자만 지금 언어로 다시 쓴다(2026-12-01 i18n 3-3b) — 옵션을 다시 만들지 않으므로 선택값·순서·비활성은 그대로다.
  function relabelPresetOptions(selId, opts, names, pendingText) {
    const sel = document.getElementById(selId); if (!sel) return;
    const want = {}; opts.forEach((o, i) => { want[o.value] = names[i] + (o.available ? "" : " · " + pendingText); });
    Array.prototype.forEach.call(sel.options || [], op => { const v = want[op.value]; if (op.value && v !== undefined && op.textContent !== v) op.textContent = v; });
  }
  function redrawPresetTexts() {
    const each = (P, famId, varId, fid, pendingText) => {
      if (!P) return;
      const fo = P.familyOptions(), vo = P.variantOptions(fid);
      relabelPresetOptions(famId, fo, presetDisplayLabels(fo, id => { const f = P.family(id); return f ? f.label : null; }), pendingText);
      relabelPresetOptions(varId, vo, presetDisplayLabels(vo), pendingText);
    };
    const CP = window.collarPresets;
    each(window.bodicePresets, "selBodiceFamily", "selBodicePreset", selectedBodiceFamilyId(), i18n.t("note.ui.pending-short"));
    each(window.sleevePresets, "selSleeveFamily", "selSleevePreset", selectedSleeveFamilyId(), i18n.t("note.ui.pending-short"));
    each(CP, "selCollarFamily", "selCollarPreset", selectedCollarFamilyId(), CP ? CP.PENDING_SHORT : "");
    { const fs = document.getElementById("selCollarFamily"), none = fs && Array.prototype.find.call(fs.options || [], op => op.value === "none");   // «카라 없음»(COLLAR_NONE · catalog 밖 옵션)
      if (none && none.textContent !== i18n.t("note.ui.collar-none")) none.textContent = i18n.t("note.ui.collar-none"); }
    { const ss = document.getElementById("selSleeveFamily"), base = ss && Array.prototype.find.call(ss.options || [], op => op.value === SLEEVE_BASE);   // 원형 소매 기준 옵션(catalog 밖 · 값 그대로)
      if (base && base.textContent !== i18n.t("note.ui.sleeve-family-base")) base.textContent = i18n.t("note.ui.sleeve-family-base"); }
    // 안내 줄은 이미 그린 것만 다시 쓴다(빈 줄을 새로 채우지 않는다). 프로젝트·입력값은 건드리지 않는다.
    const drawn = id => { const el = document.getElementById(id); return !!(el && el.textContent); };
    if (drawn("designBodiceLineNote")) { bodiceLineNote(); if (typeof syncBodyLineRow === "function") syncBodyLineRow(designProjectNow()); }
    if (drawn("designSleeveLineNote")) sleeveLineNote();
    if (drawn("sleeveApplyTarget")) syncSleeveApplyTarget(designProjectNow());
    if (drawn("designCollarCatalogNote")) syncCollarPresetLabel();
  }
  i18n.onChange(redrawPresetTexts);
  function selectedBodiceFamilyId() { const s = document.getElementById("selBodiceFamily"); return s ? s.value : ""; }
  function selectedBodiceVariantId() { const s = document.getElementById("selBodicePreset"); return s ? s.value : ""; }
  function rebuildBodiceFamilyOptions() {
    const sel = document.getElementById("selBodiceFamily"); if (!sel || !window.bodicePresets) return;
    if (sel.options.length) return;                       // 한 번만 만든다(innerHTML 재생성 금지 원칙)
    const BP = window.bodicePresets, opts = BP.familyOptions(), names = presetDisplayLabels(opts, id => { const f = BP.family(id); return f ? f.label : null; });
    opts.forEach((o, i) => {
      const el = document.createElement("option");
      el.value = o.value; el.textContent = names[i] + (o.available ? "" : " · " + i18n.t("note.ui.pending-short")); el.disabled = !o.available;
      sel.appendChild(el);
    });
    sel.value = window.bodicePresets.DEFAULT_FAMILY_ID;
  }
  function rebuildBodiceVariantOptions() {
    const sel = document.getElementById("selBodicePreset"); if (!sel || !window.bodicePresets) return;
    const opts = window.bodicePresets.variantOptions(selectedBodiceFamilyId()), names = presetDisplayLabels(opts);
    const keep = sel.value;
    sel.replaceChildren.apply(sel, opts.map((o, i) => {
      const el = document.createElement("option");
      el.value = o.value; el.textContent = names[i] + (o.available ? "" : " · " + i18n.t("note.ui.pending-short")); el.disabled = !o.available;
      return el;
    }));
    const found = opts.some(o => o.value === keep);
    const first = opts.filter(o => o.available)[0] || opts[0];
    sel.value = found ? keep : (first ? first.value : "");
  }
  function bodiceLineNote() {
    const el = document.getElementById("designBodiceLineNote"); if (!el || !window.bodicePresets) return;
    const BP = window.bodicePresets;
    const fid = selectedBodiceFamilyId(), vid = selectedBodiceVariantId();
    const t = BP.displayTitle(fid, vid), v = BP.variant(fid, vid);
    const parts = [];
    if (t) parts.push(t.familyLabel + (v ? " · " + presetDisplayName(v.label) : ""));   // 표식·교재 페이지는 화면에서 숨김(메타는 유지)
    if (v && v.availability !== "available") {
      // 보류 사유는 **슬롯이 들고 있는 blockedBy** 를 그대로 보여 준다 — "준비 중"으로 뭉개지 않는다.
      if (v.referenceNote) parts.push(i18n.t("note.ui.line-ref", { v: v.referenceNote }));
      if (v.blockedBy) parts.push(i18n.t("note.ui.line-blocked", { v: v.blockedBy }));
    } else {
      const f = BP.family(fid);
      if (f && f.familyNote) parts.push(f.familyNote);
    }
    // 박시 Ⓐ·Ⓑ: 우리 원형은 [학교책] 기준이라 교재(a·b·d·e)와 달리 c·f 다트까지 포함한다(캔버스가 아니라 여기에만 표시).
    if (v && v.availability === "available" && (v.presetId === "bunka-bodice-A" || v.presetId === "bunka-bodice-B")) parts.push(i18n.t("note.ui.line-note-ab"));
    // 셰이프트 Ⓒ·Ⓓ: 남긴/제거한 다트와 옆선·밑단 변화, 교재 허리 여유와의 차이(캔버스에는 남은 다트만 표시).
    if (v && v.availability === "available" && v.presetId === "bunka-bodice-C") parts.push(i18n.t("note.ui.line-note-c"));
    // 프린세스 Ⓔ: 이음선 규칙(사용자 확정 2026-10-03, 도해 실측 기준)과 조각 구성을 한 줄로.
    if (v && v.availability === "available" && v.presetId === "bunka-bodice-E") parts.push(i18n.t("note.ui.line-note-e"));
    if (v && v.availability === "available" && v.presetId === "bunka-bodice-F") parts.push(i18n.t("note.ui.line-note-f"));
    if (v && v.availability === "available" && v.presetId === "bunka-bodice-D") parts.push(i18n.t("note.ui.line-note-d"));
    if (v && v.availability === "available" && (v.presetId === "bunka-bodice-C" || v.presetId === "bunka-bodice-D")) parts.push(i18n.t("note.ui.line-note-cd", { book: v.presetId === "bunka-bodice-C" ? "17" : "7.8", ours: v.presetId === "bunka-bodice-C" ? "15.4" : "5.3" }));
    el.textContent = parts.join(" · ");
    el.setAttribute("data-ok", (v && v.availability === "available") ? "1" : "0");
  }
  // 프로젝트 body → 몸판 라인 메뉴(종류·세부). 표시 전용 — 프로젝트·입력칸 무변경.
  // 어떤 프리셋과도 맞지 않는 몸판(직접 고친 값)이면 이전 파일의 선택을 끌고 오지 않도록 새 화면과 같은 기본값으로 돌린다.
  function syncBodiceMenuFromProject(project) {
    const BP = window.bodicePresets, fam = document.getElementById("selBodiceFamily"), vr = document.getElementById("selBodicePreset");
    if (!BP || !BP.selectionForBody || !fam || !vr || !project || !project.working) return;
    let s = BP.selectionForBody(project.working.parameters && project.working.parameters.body);
    const id = typeof noteOpenedBodyLine === "function" ? noteOpenedBodyLine(project) : null;   // 행에 보이는 라인 = 목록 선택 = «라인 적용» 대상
    if (id) s = { familyId: id.split("/")[0], variantId: id.split("/")[1] };
    rebuildBodiceFamilyOptions();
    if (s) { fam.value = s.familyId; rebuildBodiceVariantOptions(); vr.value = s.variantId; }
    else { fam.value = BP.DEFAULT_FAMILY_ID; vr.value = ""; rebuildBodiceVariantOptions(); }   // 빈 값 → 그 종류의 첫 사용 가능 세부
    syncBodiceLineUI();
  }
  function syncBodiceLineUI() {
    rebuildBodiceFamilyOptions(); rebuildBodiceVariantOptions(); bodiceLineNote();
    const btn = document.getElementById("btnApplyBodicePreset");
    const r = window.bodicePresets ? window.bodicePresets.resolve(selectedBodiceFamilyId(), selectedBodiceVariantId()) : { ok: false };
    if (btn) btn.disabled = !(designProjectNow() && r.ok);
    if (typeof syncBodyLineRow === "function") syncBodyLineRow(designProjectNow());
    // 다시 연 파일의 적용 라인 미확인: 목록의 기본값이 그대로 적용되지 않도록 직접 고를 때까지 잠근다
    const shown = typeof bodyLineShown === "function" ? bodyLineShown(designProjectNow()) : null;
    if (btn && shown && !shown.id) btn.disabled = true;
  }
  // ── 현재 라인 행(DOROBO-INSPECTOR-MINIMAL-01 3단계 · 표시 전용) ──
  //   고른 라인·세부 제도와 지금 몸판의 비교. 프리셋 그대로면 정확히 안다. 치수를 고친 몸판은 라인을 가르는 값(다트 배분·플레어·요크 …)만 견준다
  //   — 이때는 «라인 적용»(치수를 프리셋 값으로 다시 채움)이 할 일이 있으므로 버튼을 남긴다.
  //   치수를 고친 뒤에도 «적용한 라인»을 알도록, 프리셋 값 그대로였던 때의 선택을 프로젝트별로 기억한다(세션 메모리만 · 원형으로 돌아가면 지운다).
  const bodyLineApplied = new WeakMap();
  //   다시 연 파일(저장 형식·메뉴 기본값 무변경): 새로 고르기 전까지 행은 메뉴 선택이 아니라 저장된 body 에서 확인한 라인을 보인다. 못 가리면 «적용 라인 미확인».
  const bodyLineOpened = new WeakSet();    // 연 뒤 아직 라인을 고르지 않음
  const bodyLineUnknown = new WeakSet();   // 열 때 적용 라인을 가리지 못함
  function bodyLineEq(body, preset, size) {
    const SIZE = ["bustEaseCm", "hemExtensionBelowWaistCm", "waistSideOffsetCm", "hemSideOffsetCm", "sideSeamCurve", "waistDartTotalCm", "targetFinishedWaistCm"];
    const norm = v => !v ? "" : typeof v === "object" ? JSON.stringify(Object.keys(v).sort().map(k => [k, v[k]])) : String(v);   // 적용된 몸판은 0 도 담는다 = 없음과 같다
    return window.bodicePresets.fields().map(f => f.key).concat(Object.keys(body)).every(k => (!size && SIZE.indexOf(k) >= 0) || norm(preset[k]) === norm(body[k]));
  }
  // body → "종류/세부형" | null. 값이 그대로인 프리셋, 없으면 라인을 가르는 값이 하나로 정해지는 프리셋(박시 Ⓐ·Ⓑ 는 치수로만 갈려 고치면 알 수 없다).
  function bodyLineOf(body) {
    const BP = window.bodicePresets, all = [];
    BP.families().forEach(f => f.variants.forEach(v => { if (v.availability === "available" && v.presetId) all.push({ id: f.id + "/" + v.id, p: BP.bodyParams(v.presetId) || {} }); }));
    const exact = all.filter(x => bodyLineEq(body, x.p, true)); if (exact.length) return exact.length === 1 ? exact[0].id : null;
    if (bodyLineEq(body, {}, false)) return null;
    const same = all.filter(x => bodyLineEq(body, x.p, false)); return same.length === 1 ? same[0].id : null;
  }
  function noteOpenedBodyLine(project) {
    const body = (project.working && project.working.parameters && project.working.parameters.body) || {}, s = window.bodicePresets.selectionForBody(body);
    const id = bodyLineOf(body) || (s ? s.familyId + "/" + s.variantId : null);   // 프린세스는 조각 값이 바뀌어도 조각이 라인을 말한다
    bodyLineOpened.add(project);
    if (id) bodyLineApplied.set(project, id); else bodyLineUnknown.add(project);
    return id;
  }
  function bodyLineState(project) {
    const BP = window.bodicePresets, r = BP ? BP.resolve(selectedBodiceFamilyId(), selectedBodiceVariantId()) : { ok: false };
    if (!project || !r.ok) return { apply: true, pending: false };
    const body = (project.working && project.working.parameters && project.working.parameters.body) || {}, want = BP.bodyParams(r.presetId) || {}, me = selectedBodiceFamilyId() + "/" + selectedBodiceVariantId();
    if (bodyLineEq(body, want, true)) { bodyLineApplied.set(project, me); bodyLineOpened.delete(project); bodyLineUnknown.delete(project); return { apply: false, pending: false }; }
    if (bodyLineEq(body, {}, true)) bodyLineApplied.delete(project);   // 원형 그대로 = 적용한 라인 없음
    const applied = bodyLineApplied.get(project);
    if (applied) return { apply: true, pending: applied !== me || !bodyLineEq(body, want, false) };
    // 적용한 라인을 모른다: 새 프로젝트에서 아직 아무것도 고르지 않은 기본 선택만 표시 없이 둔다
    return { apply: true, pending: bodyLineUnknown.has(project) || r.presetId !== BP.DEFAULT_ID || !!bodyLineOf(body) || !bodyLineEq(body, want, false) };
  }
  // 다시 연 파일의 행 글자 { id, name, detail } · 새로 고른 뒤(또는 새 프로젝트)는 null = 메뉴 선택 그대로
  function bodyLineShown(project) {
    if (!project || !bodyLineOpened.has(project)) return null;
    const BP = window.bodicePresets, id = bodyLineApplied.get(project) || null; if (!id) return { id: null, name: i18n.t("note.ui.body-line-unknown"), detail: "" };
    const p = id.split("/"), of = (opts, v, lab) => presetDisplayLabels(opts, lab)[opts.findIndex(o => o.value === v)] || "";
    return { id: id, name: of(BP.familyOptions(), p[0], x => { const f = BP.family(x); return f ? f.label : null; }), detail: of(BP.variantOptions(p[0]), p[1]) };
  }
  // 목록에서 직접 골랐다(이미 켜져 있던 그림을 다시 누른 것도 포함) → 행은 그 선택과 미적용 여부를 보인다
  function pickBodyLine() { const p = designProjectNow(); if (p && bodyLineOpened.has(p)) { bodyLineOpened.delete(p); syncBodiceLineUI(); } }
  function syncBodyLineRow(project) {
    const box = document.querySelector('.ig[data-ig="body-line"]'), btn = document.getElementById("btnApplyBodicePreset"); if (!box || !btn) return;
    const st = bodyLineState(project), shown = bodyLineShown(project), pending = st.pending && !shown, row = btn.closest(".row"), fam = document.getElementById("selBodiceFamily"), o = fam && fam.selectedOptions && fam.selectedOptions[0];
    const sum = box.querySelector('[data-ig-sum="body-line"]'), flag = box.querySelector('[data-ig-flag="body-line"]'), name = shown ? shown.name : o ? o.textContent.trim() : "";
    if (sum && sum.textContent !== name) sum.textContent = name;
    const vs = document.getElementById("selBodicePreset"), vo = vs && vs.selectedOptions && vs.selectedOptions[0], line2 = box.querySelector(".ig-sub-line"), detail = shown ? shown.detail : vo ? vo.textContent.trim() : "";
    if (line2 && line2.textContent !== detail) line2.textContent = detail;   // 둘째 줄 = 세부형
    if (flag) { flag.hidden = !pending; if (pending) { flag.setAttribute("data-state", "pending"); flag.textContent = i18n.t("note.ui.ig-flag-pending"); } else flag.removeAttribute("data-state"); }
    const pick = box.querySelector(".ig-pick"); if (pick) pick.hidden = !(shown && !shown.id);   // 잠긴 사유(잠금은 syncBodiceLineUI)
    if (row) { if (!st.apply && document.activeElement === btn) { const h = box.querySelector("summary"); if (h) h.focus({ preventScroll: true }); } row.hidden = !st.apply; }
  }
  // ── 몸판 «세부 조정 ›» 화면(3단계 · 표시 전용) ──
  //   패널의 data-body-view(base·detail)만 바꾼다. 무엇이 보이는지는 apple.css 가 정한다 — 입력칸은 DOM 에 그대로라 미적용 값이 남는다.
  let bodyDetail = false, bodyBaseScroll = 0;
  function syncBodyView() {
    const panel = document.querySelector('[data-panel="design-body"]'); if (!panel || !document.getElementById("btnBodyDetailOpen")) return;
    if (currentDesignSubtab() !== "body") { bodyDetail = false; panel.removeAttribute("data-body-view"); return; }
    panel.setAttribute("data-body-view", bodyDetail ? "detail" : "base");
  }
  function showBodyDetail(on) {
    const open = document.getElementById("btnBodyDetailOpen"), back = document.getElementById("btnBodyDetailBack"), box = open && open.closest(".inspector"); if (!open || !back) return;
    if (on && box) bodyBaseScroll = box.scrollTop;
    bodyDetail = !!on; syncBodyView();
    (on ? back : open).focus({ preventScroll: true });
    if (box) box.scrollTop = on ? 0 : bodyBaseScroll;   // 돌아오면 떠난 자리 그대로
  }
  function initBodyView() {
    const panel = document.querySelector('[data-panel="design-body"]'), line = panel && panel.querySelector('[data-ig="body-line"]'), size = panel && panel.querySelector('[data-ig="body-size"]'), top = panel && panel.querySelector(".insp-top");
    if (!line || !size || !top || document.getElementById("btnBodyDetailOpen")) return;
    const mk = (id, key) => {
      const b = document.createElement("button"), s = document.createElement("span");
      b.type = "button"; b.id = id; b.className = "ig-nav"; s.className = "ig-title"; s.setAttribute("data-i18n", key); s.textContent = i18n.t(key); b.appendChild(s); return b;
    };
    const open = mk("btnBodyDetailOpen", "inspector.body-detail.open"), back = mk("btnBodyDetailBack", "canvas.main.mode-body"), flag = document.createElement("span");
    flag.className = "ig-flag"; flag.setAttribute("data-ig-flag", "body-detail"); flag.hidden = true; open.appendChild(flag);
    back.setAttribute("data-i18n-attr", "aria-label:inspector.body-detail.back"); back.setAttribute("aria-label", i18n.t("inspector.body-detail.back"));   // 화면은 «‹ 몸판» · 위쪽 «몸판» 탭과 구분되게 읽는다
    size.after(open); top.after(back);
    const line2 = document.createElement("span"); line2.className = "ig-sub-line"; line.querySelector("summary").appendChild(line2);
    const apply = document.getElementById("btnApplyBodicePreset"), pick = document.createElement("div"); pick.id = "bodyLinePickNote"; pick.className = "ig-pick"; pick.hidden = true;   // «라인 적용»이 잠긴 사유
    pick.setAttribute("data-i18n", "note.ui.body-line-pick-first"); pick.textContent = i18n.t("note.ui.body-line-pick-first");
    if (apply) { apply.closest(".row").before(pick); apply.setAttribute("aria-describedby", pick.id); }
    open.addEventListener("click", () => showBodyDetail(true)); back.addEventListener("click", () => showBodyDetail(false));
    // 목록은 현재 라인 행을 눌렀을 때만 · 막힌 라인의 사유는 행 아래로 빼서 접힌 채로도 읽힌다
    line.addEventListener("click", e => { if (e.target && e.target.closest && e.target.closest(".ol-tile")) pickBodyLine(); });
    line.open = false; const note = document.getElementById("designBodiceLineNote"); if (note) line.after(note);
    const neck = panel.querySelector('[data-ig="body-neck"]'); if (neck) neck.open = false;   // 세부 조정은 이름·요약부터
    syncBodyView();
  }
  // 프리셋 적용: 입력칸을 프리셋 값으로 채우고(미지정 키는 0/빈 값) 바로 적용한다.
  function onApplyBodicePreset() {
    const project = designProjectNow(); if (!project || !window.bodicePresets) return;
    const r = window.bodicePresets.resolve(selectedBodiceFamilyId(), selectedBodiceVariantId());
    if (!r.ok) { setBodyNote(i18n.lazy(() => bodiceSelectionStr(r.reason))); return; }
    const body = window.bodicePresets.bodyParams(r.presetId) || {};
    const put = (id, key) => { const el = document.getElementById(id); if (el) el.value = fmtL(typeof body[key] === "number" ? body[key] : 0); };
    put("inpBodyBustEase", "bustEaseCm"); put("inpBodyHemExtension", "hemExtensionBelowWaistCm");
    put("inpBodyWaistOffset", "waistSideOffsetCm"); put("inpBodyHemOffset", "hemSideOffsetCm");
    put("inpBodySideCurve", "sideSeamCurve");
    // 라인은 다트 "배분"을 정하고 "총량·목표"는 정하지 않는다 → 그 둘은 비운다(원형 크기 유지).
    ["inpBodyWaistDartTotal", "inpBodyWaistTarget"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    pendingDartScales = body.waistDartScales ? structuredClone(body.waistDartScales) : null;
    pendingFlare = body.flare === true ? true : null;
    pendingNeckTuck = (body.neckTuck === true || body.neckTuck === "J") ? body.neckTuck : null;   // 다른 프리셋으로 바꾸면 해제 → 턱 사라짐
    pendingNeckGatherBand = body.neckGatherBand === true ? true : null;   // 다른 프리셋으로 바꾸면 해제 → 띠·개더 사라짐
    pendingNeckGather = body.neckGather === true ? true : null;   // 다른 프리셋으로 바꾸면 해제 → 개더 사라짐
    pendingFlareSlash = body.flareSlash === true ? true : null;   // Ⓖ 로 바꾸면 해제 → 추가 절개 없는 플레어
    pendingWaistSeam = body.waistSeam === true ? true : null;   // 다른 프리셋(A 등)으로 바꾸면 해제 → 페플럼 사라짐
    pendingPeplumFlare = body.peplumFlare === true ? true : null;   // Ⓜ 로 바꾸면 해제 → 플레어 없는 맞댐 페플럼
    pendingPeplumCut = (body.peplumCut === true || body.peplumCut === "P") ? body.peplumCut : null;
    pendingYokeSeam = (body.yokeSeam === true || body.yokeSeam === "S" || body.yokeSeam === "T" || body.yokeSeam === "U" || body.yokeSeam === "V") ? body.yokeSeam : null;   // true = Ⓠ·Ⓡ · "S" = Ⓢ · "T" = Ⓣ · "U" = Ⓤ. 다른 프리셋으로 바꾸면 해제 → 요크·몸판 조각 사라짐
    pendingYokeGather = body.yokeGather === true ? true : null;   // Ⓠ 로 바꾸면 해제 → 개더 띠 없는 요크
    pendingPrincess = (body.princess === "E" || body.princess === "F") ? body.princess : null;   // 다른 프리셋으로 바꾸면 해제 → 중심·옆 조각 사라짐
    pendingDartExtra = body.waistDartExtraCm ? structuredClone(body.waistDartExtraCm) : null;     // Ⓕ 가 아니면 해제 → 다트 폭 추가 사라짐
    onApplyBodyLength();
  }
  function bodiceSelectionStr(reason) {
    const m = { "unknown-bodice-family": "몸판 라인을 선택하세요", "unknown-bodice-variant": "세부 제도를 선택하세요",
      "bodice-preset-unavailable": (window.bodicePresets ? window.bodicePresets.PENDING_NOTE : "") };
    return m[reason] != null ? m[reason] : "";
  }
  // 현재 다트 배분 표시(읽기 전용). 원형 그대로면 아무것도 쓰지 않는다.
  function dartScaleNote(project) {
    const el = document.getElementById("designDartScaleNote"); if (!el) return;
    const ds = committedBody(project).Ds;
    const fn = flareNote(project);
    if (!ds) { el.textContent = fn; return; }
    const used = ["a", "b", "d", "e"].map(k => {
      const v = (typeof ds[k] === "number") ? ds[k] : 1;
      return v === 0 ? k + " 미사용" : (v === 1 ? k : k + " ×" + fmtL(v));
    });
    el.textContent = ["허리 다트 배분: " + used.join(" · "), fn].filter(Boolean).join(" / ");
  }

  // ── 요크 이음선(Ⓠ·Ⓡ) 모드: 패턴선 도구 비활성 ──
  //   패턴선·절개는 **전체 앞/뒤판 좌표**에서 작동하는데, 요크 모드의 화면은 요크(회전)+몸판(내려 그림)이라 좌표가
  //   어긋난다. 어긋난 곳에 선이 그려지는 일을 막기 위해 도구를 끄고 이유를 보인다. 다른 프리셋으로 돌아가면 다시 켠다.
  const YOKE_TOOL_IDS = ["btnDesignLine", "btnDesignSelect"];
  const yokeLockMsg = (sym) => "요크 이음선 " + sym + " 적용 중에는 패턴선 도구를 쓸 수 없습니다(화면이 요크·몸판 조각이라 전체 몸판 좌표와 다릅니다) — 다른 몸판 라인을 적용하면 다시 켜집니다";
  const PRINCESS_LOCK_MSG = "프린세스 라인 Ⓔ·Ⓕ 적용 중에는 패턴선 도구를 쓸 수 없습니다(화면이 중심·옆 조각이라 전체 몸판 좌표와 어긋납니다) — 다른 몸판 라인을 적용하면 다시 켜집니다";
  const yokeCircled = (s) => /^[A-Z]$/.test(s || "") ? String.fromCodePoint(0x24B6 + s.charCodeAt(0) - 65) : "Ⓠ";
  function syncYokeToolLock(project) {
    const g = project && project.working && project.working.geometry;
    const princess = !!(g && g.frontCenter && g.frontSide && g.backCenter && g.backSide);   // 프린세스 Ⓔ = 중심·옆 조각 네 장
    const locked = princess || !!(g && g.frontBody && g.backBody && ((g.frontYoke && g.backYoke) || g.shoulderYoke));   // Ⓠ~Ⓣ = 요크 둘 · Ⓤ = 어깨 요크 한 장
    const body = project && project.working && project.working.parameters && project.working.parameters.body;
    const YOKE_LOCK_MSG = princess ? PRINCESS_LOCK_MSG : yokeLockMsg(yokeCircled(window.bodicePresets && window.bodicePresets.yokeVariantSymbol(body)));
    if (locked && window.designLineTool && window.designLineTool.getMode && window.designLineTool.getMode() !== "off") window.designLineTool.cancel();
    YOKE_TOOL_IDS.forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.disabled = locked; el.setAttribute("aria-disabled", locked ? "true" : "false");
      if (locked) el.title = YOKE_LOCK_MSG; else el.removeAttribute("title");
    });
    const note = document.getElementById("designLineNote");
    if (note) {
      if (locked) { i18n.show(note, YOKE_LOCK_MSG); note.setAttribute("data-yoke-lock", "1"); }
      else if (note.getAttribute("data-yoke-lock")) { i18n.show(note, ""); note.removeAttribute("data-yoke-lock"); }
    }
  }

  // ── Ⓟ(P.29) 적용 중: 옆선 곡선화 입력 비활성 ──
  //   Ⓟ 는 이음선을 WL 아래 5cm 에 두고 WL~이음선 옆선을 **수직으로 고정**하는 제도라 곡선화를 적용할 수 없다
  //   (적용하면 분할이 center-or-side-missing 으로 거부된다). 입력을 끄고 입력 옆에 이유를 보인다. 다른 라인을 적용하면 다시 켠다.
  function syncSideCurveLock(project) {
    const el = document.getElementById("inpBodySideCurve"); if (!el) return;
    const body = project && project.working && project.working.parameters && project.working.parameters.body;
    const locked = !!(body && body.peplumCut === "P");
    el.disabled = locked; el.setAttribute("aria-disabled", locked ? "true" : "false");
    if (locked) el.title = i18n.t("note.ui.side-curve-locked-p"); else el.removeAttribute("title");
    let note = document.getElementById("inpBodySideCurveNote");
    if (!note) {
      const row = el.closest ? el.closest(".row") : null;
      if (!locked || !row || !row.parentNode) return;
      note = document.createElement("div"); note.className = "row note"; note.id = "inpBodySideCurveNote"; note.setAttribute("aria-live", "polite");
      row.parentNode.insertBefore(note, row.nextSibling);
    }
    note.hidden = !locked;
    i18n.show(note, locked ? i18n.msg("note.ui.side-curve-locked-p") : "");
  }

  // 완성 가슴(BL)·허리(WL) 둘레와 실측 대비 여유. **읽기 전용 계측** — 형상·게이트를 건드리지 않는다.
  //   외곽 = 다트 전 폭, 완성 = 그 높이를 지나는 다트를 뺀 실제 둘레. 여유가 음수면 못 입는 패턴이라 경고.
  function girthNote(project) {
    const el = document.getElementById("designGirthNote"); if (!el) return;
    // ★ 플레어를 적용하면 조각이 부채꼴로 펼쳐져 **수평 폭이 더 이상 착용 둘레가 아니다**
    //   (회전한 쪽은 허리선 자체가 기울어 있다). 실측: 허리 70.9 → 119.6cm 로 뛴다.
    //   틀린 수치를 여유값처럼 내놓지 않고 **왜 못 재는지** 말한다(가짜 수치 금지).
    const gg = project && project.working && project.working.geometry;
    if (gg && ((gg.front && gg.front.flareCm) || (gg.back && gg.back.flareCm))) {
      el.textContent = "플레어 적용 — 가슴·허리 수평 계측이 유효하지 않습니다"
        + "(조각이 부채꼴로 펼쳐져 수평 폭이 착용 둘레가 아닙니다)";
      el.setAttribute("data-ok", "0");
      return;
    }
    // ★ 목둘레 턱 Ⓙ: 중심 평행 띠(턱 분량)가 외곽 폭에 들어 있다 — 턱을 접기 전 폭이라 착용 둘레가 아니다. 수치를 내놓지 않고 이유를 말한다.
    if (gg && ((gg.front && gg.front.neckTuck && gg.front.neckTuck.centerBand) || (gg.back && gg.back.neckTuck && gg.back.neckTuck.centerBand))) {
      el.textContent = "목둘레 턱 Ⓙ 적용 — 가슴·허리 수평 계측이 유효하지 않습니다(중심 평행 띠 "
        + fmtL(gg.front.neckTuck.centerBand.widthCm) + "cm 는 턱으로 접히는 분량이라 외곽 폭이 착용 둘레가 아닙니다)";
      el.setAttribute("data-ok", "0");
      return;
    }
    // ★ 허리 이음선 Ⓜ: 조각이 상·하로 분리돼 허리가 **단일 outline 이 아니다** — 수평 폭 계측이 뜻을 잃는다.
    //   수치를 지어내지 않고 분리 상태와 상·하 허리 이음 길이 검산을 정직하게 보여 준다.
    const ws = (project && window.bodiceCheckpoint && window.bodiceCheckpoint.waistSeamState) ? window.bodiceCheckpoint.waistSeamState(project) : null;
    if (ws) {
      const v = (m, x) => m != null ? fmtL(m) : (x != null ? fmtL(x) : "—");   // 실제 외곽 재계측 우선 · 페플럼이 없으면 수치 대신 —
      const one = (k, r) => `${k} ${v(r.measuredUpperSeamCm, r.upperSeamCm)}cm = ${v(r.measuredPeplumSeamCm, r.peplumSeamCm)}cm`;
      const fl = (r) => r.flare ? ` 플레어 ${fmtL(r.flare.totalCm)}cm(절개 ${r.flare.cuts}곳 각 ${fmtL(r.flare.perCutCm)})` : "";
      const flareTxt = (ws.front.flare || ws.back.flare) ? " · 페플럼 플레어(완성 허리×0.9−1):" + "앞" + fl(ws.front) + " 뒤" + fl(ws.back) : "";
      el.textContent = "허리 이음선 적용 — 상·하 조각 분리(몸판 2 · 페플럼 2, 가슴·허리 수평 계측 대신 표시) · 이음 길이 "
        + (ws.ok ? "일치: " : "불일치: ") + one("앞", ws.front) + " · " + one("뒤", ws.back) + flareTxt;
      el.setAttribute("data-ok", ws.ok ? "1" : "0");
      return;
    }
    const m = (project && window.bodiceCheckpoint) ? window.bodiceCheckpoint.girthMeasure(project) : null;
    if (!m || !m.bust || !m.waist) { el.textContent = ""; el.removeAttribute("data-ok"); return; }
    const one = (part, g, ease) => i18n.t(ease == null ? "note.ui.girth-part" : "note.ui.girth-part-ease", { part: i18n.t(part), fin: fmtL(g.finishedCm), ease: ease == null ? "" : (ease >= 0 ? "+" : "") + fmtL(ease), out: fmtL(g.outlineCm) });
    const tight = [m.bustEaseCm, m.waistEaseCm].some(v => typeof v === "number" && v < 0);
    i18n.show(el, i18n.lazy(() => one("note.ui.girth-bust", m.bust, m.bustEaseCm) + " / " + one("note.ui.girth-waist", m.waist, m.waistEaseCm)
      + (tight ? i18n.t("note.ui.girth-tight") : "")));
    el.setAttribute("data-ok", tight ? "0" : "1");
  }
  // 앞·뒤 옆선 봉제 길이 + 차이(정합 검증) 문구. 차이 > 1cm 이면 주의.
  function sideLenNote(project) {
    const g = project && project.working && project.working.geometry;
    const el = document.getElementById("designSideLenNote"); if (!el) return;
    if (!g || !window.bodiceCheckpoint) { el.textContent = ""; el.removeAttribute("data-ok"); return; }
    // 몸판 체크포인트와 같은 측정(유효 외곽의 명시 side-seam). 측정 불가를 0cm 로 보이지 않는다.
    const ss = window.bodiceCheckpoint.check(project).sideSeam;
    if (ss.status === "unmeasured") {
      i18n.show(el, i18n.lazy(() => i18n.t("note.ui.side-len-partial", { f: ss.front == null ? i18n.t("err.ui.unmeasured") : fmtL(ss.front) + "cm", b: ss.back == null ? i18n.t("err.ui.unmeasured") : fmtL(ss.back) + "cm" })));
      el.setAttribute("data-ok", "0"); return;
    }
    i18n.show(el, i18n.msg("note.ui.side-len", { f: fmtL(ss.front), b: fmtL(ss.back), d: fmtL(ss.diff) }));
    el.setAttribute("data-ok", ss.diff <= 1 ? "1" : "0");
  }
  // 입력 오류 안내(M1 보완): 범위 밖 값·다트량+목표 허리 동시 입력이면 «적용»이 잠겨 실패 분기에 못 간다 —
  //   입력하는 동안 같은 실패 이유를 note 에 바로 쓰고, 유효해지면 committed 상태 문구로 되돌린다.
  //   bodyInputErrKey = 지금 note 가 입력 오류 안내일 때 그 키(다른 문구가 note 를 쓰면 null).
  let bodyInputErrKey = null;
  // 상태 줄 간소화(DOROBO-OUTLINE-1222 3단계 · 표시 전용): 짧은 한 줄 + «자세히»(기존 긴 문장) — i18n.brief 가 없으면(옛 사전·테스트) 긴 문장 그대로.
  function brief(el, short, long, tone) { if (!el) return; if (i18n.brief) i18n.brief(el, short, long, tone); else i18n.show(el, (long != null && String(long)) ? long : short); }
  //   setBodyNote(txt) = 오류·실패 안내 — 접어도 보이게 짧은 줄에 전문(빨강) · setBodySummary = 적용 상태(짧은 줄 + «자세히»).
  function setBodyNote(txt) { bodyInputErrKey = null; brief(document.getElementById("designBodyNote"), txt, "", "err"); }
  function setBodySummary(short, long) { bodyInputErrKey = null; brief(document.getElementById("designBodyNote"), short, long, null); }
  function bodyInputErrOf(st) { return st.bothWaist ? "note.ui.set-body-note-1" : (!st.valid ? "note.ui.set-body-note-2" : null); }
  function showBodyInputErr(key) { setBodyNote(i18n.msg(key)); bodyInputErrKey = key; }
  // M1 실패 이유 강조(표시 전용 · L-019): 몸판 적용이 형상을 바꾸지 않고 돌아갈 때 #designBodyNote 를 흔들고 --ax-red(microFx.fail · class 만).
  //   true = 실패(다시 실패면 처음부터) / false = 정상 적용(남은 강조 즉시 지움). 문구는 위 setBodyNote 그대로.
  function miBodyFail(on) { const fx = window.microFx, el = document.getElementById("designBodyNote"); if (fx && el) { if (on) fx.fail(el); else fx.unfail(el); } }
  // 적용 중 상태 문구(여유량·길이·허리/밑단 옆선). 전부 0이면 기본 안내. 옆선은 부호 표시(안/밖).
  function offStr(v, inLabel, outLabel) { return (v < 0 ? inLabel + " " + fmtL(-v) : outLabel + " " + fmtL(v)) + "cm"; }
  // 현재 형상의 봉제 허리다트 합(목표 허리로 역산했을 때 "무엇이 나왔는지" 보여 주기 위해).
  function sewnDartTotal(project) {
    const g = project && project.working && project.working.geometry;
    if (!g || !window.designBodice || typeof window.designBodice.sewnWaistDartTotal !== "function") return null;
    const t = window.designBodice.sewnWaistDartTotal(g.front) + window.designBodice.sewnWaistDartTotal(g.back);
    return isFinite(t) ? t : null;
  }
  // designFlare 의 거부 사유를 사람 말로. **어느 조각에서 왜 막혔는지** 감추지 않는다.
  function flareReasonStr(detail) {
    const d = String(detail || "");
    if (d.indexOf("waist-darts-present") >= 0) return "허리 다트를 먼저 없애야 합니다(플레어가 그 조임을 대신합니다)";
    if (d.indexOf("no-hem-edge") >= 0) return "밑단이 없습니다 · 엉덩이 길이를 먼저 주세요";
    if (d.indexOf("self-intersection") >= 0) return "벌린 결과가 겹칩니다";
    if (d.indexOf("unsupported-dart-legs") >= 0) return "닫을 다트를 찾지 못했습니다";
    return d;
  }
  // 플레어 결과(벌어진 폭·추가된 분량) — piece 에 실린 스칼라를 읽기만 한다.
  function flareNote(project) {
    const g = project && project.working && project.working.geometry;
    const f = g && g.front && g.front.flareCm, b = g && g.back && g.back.flareCm;
    // Ⓛ(P.25): Ⓚ + 중심 평행 띠 — `neckGatherBand` 메타만 읽는다(Ⓚ 문구와 섞지 않는다).
    const lf = g && g.front && g.front.neckGatherBand, lb = g && g.back && g.back.neckGatherBand;
    if (lf || lb) {
      const lk = (x, k, sym) => x ? `${k} 목둘레 ${sym}${fmtL(x.cut.gapChordCm)}cm + 중심 띠 ☒${fmtL(x.gather.bandWidthCm)}cm = 개더 ${sym}×${x.gather.ratio}=${fmtL(x.gather.reduceCm)}cm 줄임(봉제 목둘레 ${fmtL(x.gather.sewnNeckLenCm)}cm)` : "";
      return "목둘레 개더+중심 띠 · " + [lk(lf, "앞", "●"), lk(lb, "뒤", "∅")].filter(Boolean).join(" · ") + " · ☒ = 총 개더 분량 − 쐐기 틈" + (lf ? ` · 절개 SNP 에서 앞 ${fmtL(lf.cut.arcFromShoulderCm)}cm` : "") + (lb ? ` · 뒤 ${fmtL(lb.cut.arcFromShoulderCm)}cm` : "") + (lb && lb.residualSliverCm > 0.001 ? ` · 뒤 어깨 잔여 ${fmtL(lb.residualSliverCm)}cm(패턴선 확정에서 정리)` : "");
    }
    // Ⓚ(P.24): 목둘레 개더 — 절개 한 곳의 틈(●/∅)과 개더로 줄이는 분량·봉제 목둘레. 메타를 읽기만 한다(턱과 문구를 섞지 않는다).
    const gf = g && g.front && g.front.neckGather, gb = g && g.back && g.back.neckGather;
    if (gf || gb) {
      const gk = (x, k, sym) => x ? `${k} 목둘레 ${sym}${fmtL(x.cut.gapChordCm)}cm → 개더 ${sym}×${x.gather.ratio}=${fmtL(x.gather.reduceCm)}cm 줄임(봉제 목둘레 ${fmtL(x.gather.sewnNeckLenCm)}cm)` : "";
      return "목둘레 개더 · " + [gk(gf, "앞", "●"), gk(gb, "뒤", "∅")].filter(Boolean).join(" · ") + (gf ? ` · 절개 SNP 에서 앞 ${fmtL(gf.cut.arcFromShoulderCm)}cm` : "") + (gb ? ` · 뒤 ${fmtL(gb.cut.arcFromShoulderCm)}cm` : "") + (gb && gb.residualSliverCm > 0.001 ? ` · 뒤 어깨 잔여 ${fmtL(gb.residualSliverCm)}cm(패턴선 확정에서 정리)` : "");
    }
    // Ⓘ(P.22): 목둘레 턱 — 절개 틈(목둘레 벌림)과 닫은 다트각. 메타를 읽기만 한다.
    const tf = g && g.front && g.front.neckTuck, tb = g && g.back && g.back.neckTuck;
    if (tf || tb) {
      const tk = (x, k) => x ? `${k} 목둘레 ${x.cuts.map(c => fmtL(c.gapChordCm)).join("+")}cm(다트 ${fmtL(Math.abs(x.dartAngleRad) * 180 / Math.PI)}° 균등 분배)` : "";
      const band = (tf && tf.centerBand) ? ` · 중심 평행 띠 ${fmtL(tf.centerBand.widthCm)}cm(앞·뒤 공통 = 앞 목둘레 틈 합) · 턱은 중심 쪽` : "";
      return "목둘레 턱 · " + [tk(tf, "앞"), tk(tb, "뒤")].filter(Boolean).join(" · ") + band + (tb && tb.residualSliverCm > 0.001 ? ` · 뒤 어깨 잔여 ${fmtL(tb.residualSliverCm)}cm(패턴선 확정에서 정리)` : "");
    }
    if (!f && !b) return "";
    const one = (x, k) => x ? `${k} 벌어짐 ${fmtL(x.spread)}cm` : "";
    const sliver = (b && b.residualSliverCm > 0.001) ? ` · 뒤 어깨 잔여 ${fmtL(b.residualSliverCm)}cm(패턴선 확정에서 정리)` : "";
    // Ⓗ: 추가 절개 ∅(산식 ●−(3+■) 이 ■ 를 넘으면 ■ 로 자른다) — 메타를 읽기만 한다.
    const sl = (x, k) => (x && x.slash) ? `${k} 절개 ∅ ${fmtL(x.slash.chordCm)}cm${x.slash.clamped ? "(■ 상한)" : ""}` : "";
    const slash = [sl(f, "앞"), sl(b, "뒤")].filter(Boolean).join(" · ");
    return "플레어 · " + [one(f, "앞"), one(b, "뒤")].filter(Boolean).join(" · ") + (slash ? " · " + slash : "") + sliver;
  }
  // 2026-12-02 다국어: 그릴 때 지금 언어로 만든다(i18n.lazy · 언어를 바꾸면 다시 그린다). ko 글자는 예전과 같다.
  const BODY_NECK_KEY = { shirt: "inspector.neckline-cards.button-2", "stand-f": "inspector.neckline-cards.button-3", round: "note.ui.neck-round", v: "inspector.neckline-cards.button-5", square: "note.ui.neck-square", boat: "note.ui.neck-boat" };
  // 짧은 줄(3단계): 적용한 항목 수 — bodyStatusNote 의 parts 와 같은 조건 · 0 이면 «조정 없음». 긴 문장 = bodyStatusNote 그대로.
  function bodyStatusBrief(E, L, W, H, Cv, neckType, Dt, Wt) {
    const n = (E > 0) + (L > 0) + (W !== 0) + (H !== 0) + (Cv > 0) + (Dt != null) + (Wt != null) + (BODY_NECK_KEY[neckType] ? 1 : 0);
    return n ? i18n.msg("note.brief.body-n", { n: n }) : i18n.msg("note.brief.body-none");
  }
  function bodyStatusNote(E, L, W, H, Cv, neckType, Dt, Wt, DtActual) {
    return i18n.lazy(() => {
      const T = i18n.t, parts = [], IN = T("note.ui.off-in"), OUT = T("note.ui.off-out");
      if (E > 0) parts.push(T("note.ui.body-sum-ease", { v: fmtL(E) }));
      if (L > 0) parts.push(T("note.ui.body-sum-length", { v: fmtL(L) }));
      if (W !== 0) parts.push(T("note.ui.body-sum-waist", { v: offStr(W, IN, OUT) }));
      if (H !== 0) parts.push(T("note.ui.body-sum-hem", { v: offStr(H, IN, OUT) }));
      if (Cv > 0) parts.push(T("note.ui.body-sum-curve", { v: fmtL(Cv) }));
      if (Dt != null) parts.push(T("note.ui.body-sum-dart", { v: fmtL(Dt) }));
      // 목표 허리는 역산 결과(실제 다트량)를 함께 보여 준다 — 무엇으로 달성했는지 감추지 않는다.
      if (Wt != null) parts.push(T("note.ui.body-sum-target", { v: fmtL(Wt) }) + (DtActual != null ? T("note.ui.body-sum-target-dart", { v: fmtL(DtActual) }) : ""));
      if (BODY_NECK_KEY[neckType]) parts.push(T(BODY_NECK_KEY[neckType]));
      return parts.length ? parts.join(" · ") + " · " + T("note.ui.session-only") : T("note.ui.body-default");
    });
  }
  // 프린세스 분할 실패 사유(designPrincess reason + detail JSON) → 사람이 읽는 문구. 모르는 사유는 원문 그대로.
  function princessReasonStr(detail) {
    const d = String(detail || ""), r = d.split(" ")[0];
    const known = { "hem-axis-multiple": "princess-hem-axis-multiple", "axis-outside-hem": "princess-axis-outside-hem", "waist-dart-below-hem": "princess-hem-above-dart", "hem-not-contiguous": "princess-hem-not-contiguous", "edge-count": "princess-hem-missing" };
    return known[r] ? t("err.ui." + known[r]) + " (" + d + ")" : d;
  }
  function noteForReason(reason, detail) {
    if (reason === "extension-intersection") return t("err.ui.note-for-reason-1");
    if (reason === "invalid-side-extension") return t("err.ui.body-reason-side-extension");
    if (reason === "invalid-body-length" || reason === "invalid-body-ease") return t("err.ui.body-reason-length-ease");
    if (reason === "invalid-body-side-offset") return t("err.ui.body-reason-side-offset");
    if (reason === "invalid-body-curve") return t("err.ui.body-reason-curve");
    if (reason === "designFlare-missing") return t("err.ui.body-reason-flare-missing");
    if (reason === "invalid-body-flare") return t("err.ui.body-reason-flare-invalid");
    if (reason === "waist-seam-needs-hem") return t("err.ui.body-reason-waist-seam-needs-hem");
    if (reason === "waist-seam-flare-conflict") return t("err.ui.body-reason-waist-seam-flare");
    if (reason === "designWaistSeam-missing") return t("err.ui.body-reason-waist-seam-missing");
    if (reason === "invalid-body-waist-seam") return t("err.ui.body-reason-waist-seam-invalid");
    if (reason && reason.indexOf("waist-seam-failed") === 0) return t("err.ui.body-reason-waist-seam-failed", { d: String(detail || "") });
    if (reason === "neck-gather-conflict") return t("err.ui.body-reason-neck-gather-conflict");
    if (reason === "neck-gather-band-conflict") return t("err.ui.body-reason-neck-gather-band-conflict");
    if (reason === "invalid-body-neck-gather-band") return t("err.ui.body-reason-neck-gather-band-invalid");
    if (reason && reason.indexOf("neck-gather-band-failed") === 0) return t("err.ui.body-reason-neck-gather-band-failed", { d: String(detail || "") });
    if (reason === "invalid-body-neck-gather") return t("err.ui.body-reason-neck-gather-invalid");
    if (reason && reason.indexOf("neck-gather-failed") === 0) return t("err.ui.body-reason-neck-gather-failed", { d: String(detail || "") });
    if (reason === "neck-tuck-conflict") return t("err.ui.body-reason-neck-tuck-conflict");
    if (reason === "invalid-body-neck-tuck") return t("err.ui.body-reason-neck-tuck-invalid");
    if (reason && reason.indexOf("neck-tuck-failed") === 0) return t("err.ui.body-reason-neck-tuck-failed", { d: String(detail || "") });
    if (reason && reason.indexOf("flare-failed") === 0) return t("err.ui.body-reason-flare-failed", { d: flareReasonStr(detail) });
    if (reason === "invalid-waist-target") return t("err.ui.body-reason-waist-target");
    if (reason === "waist-overdetermined") return t("err.ui.body-reason-waist-overdetermined");
    if (reason === "target-waist-unreachable") return t("err.ui.body-reason-waist-unreachable");
    if (reason === "invalid-waist-dart-total") return t("err.ui.body-reason-dart-total");
    if (reason === "waist-dart-overlap") return t("err.ui.body-reason-dart-overlap");
    if (reason === "waist-dart-out-of-range") return t("err.ui.body-reason-dart-out-of-range");
    if (reason === "no-sewn-waist-dart") return t("err.ui.body-reason-no-sewn-dart");
    if (reason === "invalid-neckline-param") return t("err.ui.body-reason-neckline-param");
    if (reason === "neckline-not-found" || reason === "shoulder-not-found") return t("err.ui.body-reason-neckline-not-found");
    if (reason === "princess-outline-anchor") return t("err.ui.body-reason-princess-outline-anchor", { d: String(detail || "") });
    if (reason === "princess-failed") return t("err.ui.body-reason-princess-failed", { d: princessReasonStr(detail) });
    return t("err.ui.body-reason-default");
  }
  // 한 입력의 유효성(빈 값=0, 그 외 [min,max] 유한 숫자).
  function readNum(id, min, max) {
    const input = document.getElementById(id);
    const raw = input ? String(input.value).trim() : "";
    if (raw === "") return { input: input, v: 0, valid: true };
    const v = Number(raw);
    return { input: input, v: v, valid: isFinite(v) && v >= min && v <= max };
  }
  // 빈 값이면 dflt(형태별 기본값). 그 외 [min,max] 유한.
  function readNumD(id, min, max, dflt) {
    const el = document.getElementById(id);
    const raw = el ? String(el.value).trim() : "";
    if (raw === "") return { input: el, v: dflt, valid: true };
    const v = Number(raw);
    return { input: el, v: v, valid: isFinite(v) && v >= min && v <= max };
  }
  function readBodyInputs() {
    const ease = readNum("inpBodyBustEase", 0, 100), len = readNum("inpBodyHemExtension", 0, 100);
    const waist = readNum("inpBodyWaistOffset", -30, 30), hem = readNum("inpBodyHemOffset", -30, 30);
    const curve = readNum("inpBodySideCurve", 0, 1);
    // 허리 다트량: **빈 값 = 원형 그대로**(0 이 아니다). 범위는 0.1–40.
    const dartEl = document.getElementById("inpBodyWaistDartTotal");
    const dartRaw = dartEl ? String(dartEl.value).trim() : "";
    const dartNum = dartRaw === "" ? null : Number(dartRaw);
    const dart = { input: dartEl, v: dartNum, valid: dartRaw === "" || (isFinite(dartNum) && dartNum >= 0.1 && dartNum <= 40) };
    // 목표 완성 허리: 빈 값 = 미사용. 다트량 직접 지정과 **동시 사용 금지**(과결정).
    const tgtEl = document.getElementById("inpBodyWaistTarget");
    const tgtRaw = tgtEl ? String(tgtEl.value).trim() : "";
    const tgtNum = tgtRaw === "" ? null : Number(tgtRaw);
    const target = { input: tgtEl, v: tgtNum, valid: tgtRaw === "" || (isFinite(tgtNum) && tgtNum >= 30 && tgtNum <= 200) };
    const bothWaist = (dartNum != null && tgtNum != null);
    const neckType = currentNeckType();
    const nW = readNum("inpNeckWidth", -15, 15), nF = readNum("inpNeckFrontDepth", -10, 20), nB = readNum("inpNeckBackDepth", -10, 20);
    // 형태별: 곡선정도 빈 값=형태 기본(round 1 / boat 0.5), V끝점·가로폭·모서리 빈 값=0
    const nCA = readNumD("inpNeckCurveAmount", 0, 1, neckType === "boat" ? 0.5 : 1);
    const nVD = readNum("inpNeckVDepth", 0, 20), nSW = readNum("inpNeckSquareWidth", 0, 20), nCR = readNum("inpNeckCornerRadius", 0, 10);
    return {
      ease, len, waist, hem, curve, dart, target, bothWaist, neckType, nW, nF, nB, nCA, nVD, nSW, nCR,
      valid: ease.valid && len.valid && waist.valid && hem.valid && curve.valid && dart.valid && target.valid && !bothWaist &&
        nW.valid && nF.valid && nB.valid && nCA.valid && nVD.valid && nSW.valid && nCR.valid
    };
  }
  function committedBodyNote(project) {
    const cb = committedBody(project), cn = committedNeckline(project);
    return bodyStatusNote(cb.E, cb.L, cb.W, cb.H, cb.Cv, cn.type, cb.Dt, cb.Wt, sewnDartTotal(project));
  }
  function setCommittedBodySummary(project) {
    const cb = committedBody(project), cn = committedNeckline(project);
    setBodySummary(bodyStatusBrief(cb.E, cb.L, cb.W, cb.H, cb.Cv, cn.type, cb.Dt, cb.Wt), committedBodyNote(project));
  }
  // 입력 중 오류 안내: 버튼 잠금은 syncBodyButtons 가 그대로 하고, 여기선 note 만(흔들기 없음 — 타이핑 중 중간값마다 흔들지 않는다).
  function syncBodyInputNote() {
    const project = designProjectNow();
    if (!project) return;
    const key = bodyInputErrOf(readBodyInputs());
    if (key) { if (bodyInputErrKey !== key) { showBodyInputErr(key); revealBodyNote(); } return; }
    if (bodyInputErrKey) { miBodyFail(false); setCommittedBodySummary(project); }   // 고치면 입력 오류 안내만 해제
  }
  // 안내 줄이 속성 패널 아래로 가려져 있으면 입력 중인 칸이 보이는 범위 안에서만 패널을 내려 보여 준다(오류가 새로 생길 때 한 번).
  function revealBodyNote() {
    const note = document.getElementById("designBodyNote"), box = note && note.closest ? note.closest(".inspector") : null;
    if (!box || !note.getBoundingClientRect || !box.getBoundingClientRect) return;
    const nr = note.getBoundingClientRect(), br = box.getBoundingClientRect();
    let dy = nr.bottom - br.bottom;
    if (!(dy > 0)) return;
    const cur = document.activeElement;
    if (cur && cur !== document.body && box.contains && box.contains(cur) && cur.getBoundingClientRect) dy = Math.min(dy, cur.getBoundingClientRect().top - br.top);
    if (dy > 0) box.scrollTop += dy;
  }
  function onBodyInput() { syncBodyButtons(); syncBodyInputNote(); }
  // apply/reset 버튼 활성 상태만 갱신(값·note 미변경 — 성공/오류 문구 보존).
  function syncBodyButtons() {
    const project = designProjectNow();
    const manual = !!(project && committedNeckline(project).mode === "manual");
    const apply = document.getElementById("btnApplyBodyLength");
    const reset = document.getElementById("btnResetBodyLength");
    if (apply) apply.disabled = !(project && readBodyInputs().valid);
    if (reset) reset.disabled = !project || manual;   // manual 은 기본형으로 돌아가기로 먼저 나간 뒤 리셋
    if (typeof syncBodyGroups === "function") syncBodyGroups();   // 함수 단위로 떼어 검사하는 하네스(microInteractionCheck)에선 없을 수 있다
  }
  // ── 바닥 버튼 하나(DOROBO-INSPECTOR-MINIMAL-01 2단계 · 표시 전용) ──
  //   .ig-foot[data-foot] = 지금 바닥에 보일 것. 어떤 줄·버튼이 보이는지는 apple.css 가 이 값으로 정한다 — 버튼 활성·동작·완료 조건은 그대로다.
  //   error·pending = «적용» · reapply = 막힘을 «적용»으로 푼다(소매) · group = 적용 버튼이 위 묶음 안에 있다(안내만) · blocked·ready·changed = «모양 완료» · done = 버튼 없음
  //   m = 화면 표시에서 읽은 것 { error, pending, group, invalid } · v = 체크포인트 판정 { ok, done, has, reapply }
  function footStateOf(m, v) {
    if (m.invalid) return "invalid";
    if (m.error) return "error";
    if (m.pending) return "pending";
    if (m.group) return "group";
    if (!v || !v.ok) return v && v.reapply ? "reapply" : "blocked";
    return v.done ? "done" : v.has ? "changed" : "ready";
  }
  const footView = {};
  //   소매를 다시 적용하면 풀리는 막힘(미적용·몸판 바뀜·재제도 필요) — 이때 바닥은 «소매 적용»이다.
  const SLEEVE_REAPPLY = /^(no-sleeve|source-mismatch|manual-edit-base-(stale|invalid)|sleeve-.*-(blocked|redraft-failed|geometry-mismatch))$/;
  function syncFoot(k, view) {
    if (view !== undefined) footView[k] = view;
    const foot = document.querySelector('.ig-foot[data-ig-foot="' + k + '"]'); if (!foot || !foot.setAttribute) return;
    const marked = id => { const b = document.getElementById(id); return !!b && b.getAttribute("data-pending") === "true"; };
    const err = id => { const n = document.getElementById(id); return !!n && !n.hidden && n.getAttribute("data-state") === "error"; };
    const flags = ks => ks.map(x => { const f = document.querySelector('[data-ig-flag="' + x + '"]'); return f && !f.hidden ? f.getAttribute("data-state") : null; });
    let m;
    if (k === "body") m = { error: err("bodyPendingNote"), pending: marked("btnApplyBodyLength") };
    else if (k === "sleeve") m = { error: err("sleevePendingNote"), pending: marked("btnApplySleeve"), group: marked("btnApplySleevePreset") || marked("btnApplyCap") };
    else { const f = flags(["collar-type", "collar-apply", "collar-body"]); m = { invalid: f[2] === "invalid", group: f.some(s => s === "pending" || s === "error" || s === "locked") }; }
    const next = footStateOf(m, footView[k]), prev = foot.getAttribute("data-foot");
    if (next === prev) return;
    const cur = document.activeElement, had = !!cur && cur.tagName === "BUTTON" && foot.contains(cur);
    foot.setAttribute("data-foot", next);
    // 같은 자리에서 «적용» → «모양 완료»로 바뀐다: 두 번 누름·Enter 연타가 완료까지 이어지지 않게 잠깐 누름을 막고, 초점은 완료 버튼이 아니라 바닥 영역에 둔다.
    foot.setAttribute("data-swap", ""); clearTimeout(foot.__swap); foot.__swap = setTimeout(() => foot.removeAttribute("data-swap"), 600);
    if (had && !cur.getClientRects().length) { foot.tabIndex = -1; foot.focus({ preventScroll: true }); }
  }
  // ── 몸판 설정 그룹(DOROBO-OUTLINE-1222) — 표시 전용 ──
  //   접힌 그룹 제목 옆 요약 값 + «적용» 대상 그룹(기본 치수·네크라인·옆선·허리 다트)의 미적용/입력 오류 표시.
  //   미적용 = 현재 입력 ≠ 적용된 값(committedBody/committedNeckline, 입력칸에 보이는 fmtL 자리수로 비교).
  //   엔진·적용·저장 무관. «적용»이 반영하는 범위는 그대로(한 번에 전부).
  function syncBodyGroups() {
    const sum = (k, txt) => { const el = document.querySelector('[data-ig-sum="' + k + '"]'); if (el && el.textContent !== txt) el.textContent = txt; };
    const flag = (k, state) => {
      const el = document.querySelector('[data-ig-flag="' + k + '"]'); if (!el) return;
      el.hidden = !state;
      if (state) { el.setAttribute("data-state", state); el.textContent = i18n.t(state === "error" ? "note.ui.ig-flag-error" : "note.ui.ig-flag-pending"); }
      else el.removeAttribute("data-state");
    };
    const project = designProjectNow();
    const st = readBodyInputs();
    sum("body-size", i18n.t("note.ui.ig-sum-size", { e: fmtL(st.ease.v || 0), l: fmtL(st.len.v || 0) }));
    const card = document.querySelector("#necklineCards .neck-card[aria-pressed='true']");
    sum("body-neck", card ? card.textContent.trim() : "");
    const sideDefault = !st.waist.v && !st.hem.v && !st.curve.v && st.dart.v == null && st.target.v == null;
    sum("body-side", i18n.t(sideDefault ? "note.ui.ig-sum-default" : "note.ui.ig-sum-custom"));
    const cp = project ? committedPlacket(project) : { has: false };
    sum("body-placket", cp.has ? i18n.t("note.ui.ig-sum-placket", { o: fmtL(cp.overlap) }) : i18n.t("note.ui.ig-sum-none"));
    const cbt = project ? committedButtons(project) : { has: false };
    sum("body-buttons", cbt.has ? i18n.t("note.ui.ig-sum-buttons", { n: String(cbt.count) }) : i18n.t("note.ui.ig-sum-none"));
    // 미적용 · 입력 오류(«적용» 대상 그룹만)
    const states = { "body-size": null, "body-side": null, "body-neck": null };
    if (project) {
      const cb = committedBody(project), cn = committedNeckline(project);
      const diff = (r, c) => r.valid && Math.abs(Number(r.v) - Number(fmtL(c))) > 1e-9;
      const diffN = (r, c) => r.valid && ((r.v == null) !== (c == null) || (r.v != null && Math.abs(r.v - Number(fmtL(c))) > 1e-9));
      const bad = (...rs) => rs.some(r => !r.valid);
      if (bad(st.ease, st.len)) states["body-size"] = "error";
      else if (diff(st.ease, cb.E) || diff(st.len, cb.L)) states["body-size"] = "pending";
      if (bad(st.waist, st.hem, st.curve, st.dart, st.target) || st.bothWaist) states["body-side"] = "error";
      else if (diff(st.waist, cb.W) || diff(st.hem, cb.H) || diff(st.curve, cb.Cv) || diffN(st.dart, cb.Dt) || diffN(st.target, cb.Wt)) states["body-side"] = "pending";
      if (cn.mode !== "manual") {
        const t = st.neckType;
        const used = [st.nW, st.nF, st.nB];
        if (t === "round" || t === "boat" || t === "shirt" || t === "stand-f") used.push(st.nCA);
        if (t === "v") used.push(st.nVD);
        if (t === "square") used.push(st.nSW, st.nCR);
        const cv = { nW: cn.W, nF: cn.F, nB: cn.B, nCA: cn.CA, nVD: cn.VD, nSW: cn.SW, nCR: cn.CR };
        if (t !== "original" && bad(...used)) states["body-neck"] = "error";
        else if (t !== cn.type) states["body-neck"] = "pending";
        else if (t !== "original" && Object.keys(cv).some(k => used.indexOf(st[k]) >= 0 && diff(st[k], cv[k]))) states["body-neck"] = "pending";
      }
    }
    const names = { error: [], pending: [] };
    const TITLE = { "body-size": "inspector.ig.body-size", "body-side": "inspector.ig.body-side", "body-neck": "canvas.insp.label-2" };
    Object.keys(states).forEach(k => { flag(k, states[k]); if (states[k]) names[states[k]].push(i18n.t(TITLE[k])); });
    const inner = [states["body-neck"], states["body-side"]]; flag("body-detail", inner.indexOf("error") >= 0 ? "error" : inner.indexOf("pending") >= 0 ? "pending" : null);   // «세부 조정 ›» 행
    const pn = document.getElementById("bodyPendingNote");
    if (pn) {
      const state = names.error.length ? "error" : (names.pending.length ? "pending" : null);
      pn.hidden = !state;
      // 3단계: 짧은 줄 = 미적용/입력 오류 + 그룹 이름(접혀도 보임 · 색은 .ig-pending) · 안내 문장 전문은 «자세히».
      if (state === "error") { pn.setAttribute("data-state", "error"); brief(pn, i18n.t("note.brief.input-error", { groups: names.error.join(" · ") }), i18n.t("note.ui.ig-error-note", { groups: names.error.join(" · ") }), null); }
      else if (state === "pending") { pn.removeAttribute("data-state"); brief(pn, i18n.t("note.brief.pending", { n: String(names.pending.length), groups: names.pending.join(" · ") }), i18n.t("note.ui.ig-pending-note", { n: String(names.pending.length), groups: names.pending.join(" · ") }), null); }
      else { pn.removeAttribute("data-state"); brief(pn, "", "", null); }
    }
    const ap = document.getElementById("btnApplyBodyLength");
    if (ap) { if (names.pending.length && !names.error.length) ap.setAttribute("data-pending", "true"); else ap.removeAttribute("data-pending"); }
    if (typeof syncFoot === "function") syncFoot("body");
  }
  // 네크라인 mode 잠금 표시: manual 이면 카드·수치 입력 disabled + 기본형으로 돌아가기 노출,
  // parametric 이면 카드·입력 활성 + (적용된 형태일 때만) 세부 수정 활성. 표시 제어만(엔진 미호출).
  function syncNecklineModeUI(project) {
    const cn = project ? committedNeckline(project) : { mode: "parametric", type: "original" };
    const manual = cn.mode === "manual";
    const cards = document.getElementById("necklineCards");
    if (cards) cards.querySelectorAll(".neck-card").forEach(c => { c.disabled = manual; });
    ["inpNeckWidth", "inpNeckFrontDepth", "inpNeckBackDepth", "inpNeckCurveAmount", "inpNeckVDepth", "inpNeckSquareWidth", "inpNeckCornerRadius"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.disabled = manual; });
    const bM = document.getElementById("btnNeckManual"), bR = document.getElementById("btnNeckRevert");
    if (bM) { bM.hidden = manual; bM.disabled = !(project && !manual && cn.type !== "original"); }
    if (bR) bR.hidden = !manual;
    const note = document.getElementById("designNeckModeNote");
    if (note) i18n.show(note, manual ? i18n.msg("note.ui.neck-mode-manual")
      : (cn.type !== "original" ? i18n.msg("note.ui.neck-mode-hint") : ""));
  }
  // 세부 수정: 현재 committed parametric 네크라인을 앞·뒤 boundary patternLine 으로 변환(manual).
  function onNeckManual() {
    const project = designProjectNow();
    if (!project || !window.designLineTool) return;
    const cn = committedNeckline(project);
    if (cn.mode !== "parametric" || cn.type === "original") return;
    const r = window.designLineTool.convertNecklineToBoundary(project.working.parameters.neckline);
    const note = document.getElementById("designNeckModeNote");
    if (!r.ok) { if (note) i18n.show(note, "세부 수정 불가: " + r.reason); return; }   // 변경 없음
    refreshFrontPlacket(project);   // 네크라인 → designOutline 변경 → 여밈 재파생
    if (typeof render === "function") render();
    refresh();
  }
  // 기본형으로 돌아가기: 자동 네크라인 boundary 만 제거하고 parametric 복귀(다른 사용자 선 보존).
  function onNeckRevert() {
    const project = designProjectNow();
    if (!project || !window.designLineTool) return;
    const r = window.designLineTool.revertNecklineToParametric();
    const note = document.getElementById("designNeckModeNote");
    if (!r.ok) { if (note) i18n.show(note, "기본형 복귀 불가: " + r.reason); return; }
    refreshFrontPlacket(project);   // 네크라인 변경 → 유효 외곽 변경 → 여밈 재파생
    if (typeof render === "function") render();
    refresh();
  }

  // ── 앞중심 여밈(front placket) ── computeGeometry 밖의 별도 파생. 현재 유효 앞판 외곽에서 파생.
  function readPlacketInputs() {
    const overlap = readNum("inpPlacketOverlap", 0, 10), facing = readNum("inpPlacketFacing", 0, 15);
    return { overlap, facing, valid: overlap.valid && facing.valid };
  }
  function committedPlacket(project) {
    const pk = project && project.working && project.working.frontPlacket;
    const pr = (pk && pk.parameters) || {};
    return { has: !!pk, overlap: typeof pr.overlapCm === "number" ? pr.overlapCm : 0, facing: typeof pr.facingWidthCm === "number" ? pr.facingWidthCm : 0 };
  }
  // 현재 유효 앞판 외곽: manual 네크라인은 designOutline 에 있으므로 그것을 우선.
  function effectiveFrontOutline(project) {
    const dO = project.working.designOutline && project.working.designOutline.front;
    if (dO && Array.isArray(dO.outline) && dO.outline.length) return dO.outline;
    const g = project.working.geometry && project.working.geometry.front;
    return (g && Array.isArray(g.outline)) ? g.outline : null;
  }
  function setPlacketNote(txt) { i18n.show(document.getElementById("designPlacketNote"), txt); }
  // params 로 여밈 재파생(원자적). 성공 시 working.frontPlacket 교체, 실패 시 제거(stale 금지) + 사유.
  function computeFrontPlacket(project, params) {
    if (!window.designPlacket) return { ok: false, reason: "no-module" };
    const outline = effectiveFrontOutline(project);
    if (!outline) { project.working.frontPlacket = null; return { ok: false, reason: "no-outline" }; }
    const r = window.designPlacket.compute(outline, params);
    if (!r.ok) { project.working.frontPlacket = null; return r; }   // 실패 시 stale 유지 금지
    project.working.frontPlacket = { parameters: { overlapCm: params.overlapCm, facingWidthCm: params.facingWidthCm, lengthMode: "full" }, outline: r.outline, construction: r.construction };
    return { ok: true };
  }
  // 유효 외곽이 바뀐 뒤(몸판·네크라인 변경) 저장된 여밈 파라미터로 재파생. 여밈 없으면 무동작.
  function refreshFrontPlacket(project) {
    project = project || designProjectNow(); if (!project) return;
    const cp = committedPlacket(project);
    if (!cp.has) return;
    computeFrontPlacket(project, { overlapCm: cp.overlap, facingWidthCm: cp.facing, lengthMode: "full" });
    refreshFrontButtons(project);   // 여밈이 재파생되면 단추 위치도 같은 파라미터로 다시 계산(여밈이 없어졌으면 제거)
  }
  // ── 앞여밈 단추 위치(designButtons) ── 여밈의 앞중심선(cfX)·목점(topY)·밑단(botY)에서 균등 간격으로 파생. 세션 전용.
  function placketFrame(project) {
    const pk = project && project.working && project.working.frontPlacket;
    return window.designButtons ? window.designButtons.frameFromPlacket(pk) : null;
  }
  function committedButtons(project) {
    const b = project && project.working && project.working.frontButtons;
    return b && b.parameters ? { has: true, start: b.parameters.startCm, end: b.parameters.endCm, count: b.parameters.count, diameter: b.parameters.diameterCm, hole: b.parameters.holeLengthCm } : { has: false };
  }
  function refreshFrontButtons(project) {
    const cb = committedButtons(project); if (!cb.has) return;
    const DB = window.designButtons;
    // 지름 키 없는 옛 저장 단추는 1.3 을 유지(소급 변경 금지) · 구멍 길이 키가 없으면 구멍을 새로 만들지 않는다.
    const rs = DB ? DB.resolve({ startCm: cb.start, endCm: cb.end, count: cb.count, diameterCm: cb.diameter == null ? DB.LEGACY_DIAMETER : cb.diameter, holeLengthCm: cb.hole == null ? undefined : cb.hole }, placketFrame(project)) : { ok: false };
    // 구멍만 안 맞고 단추 위치는 유효 = 위치를 보존하고 구멍만 뺀다(조용히 지우지 않고 반드시 안내 — 사용자 확인이 필요한 경로는 onApplyPlacket 이 먼저 막는다)
    const r = rs.holeOnly ? rs.fallback : (rs.ok ? rs.result : rs);
    if (r.ok) {
      const fb = { parameters: r.parameters, marks: r.marks }; if (r.holes) fb.holes = r.holes;
      if (cb.diameter == null) delete fb.parameters.diameterCm;   // 옛 저장본은 지름 키 없는 채로 유지(렌더·열기가 1.3 으로 읽는다)
      project.working.frontButtons = fb;
      if (rs.holeOnly) setButtonsNote(i18n.msg("note.ui.set-buttons-note-2", { reason: buttonsNoteFor(rs.reason) }));
    } else {
      project.working.frontButtons = null;   // 실패 시 stale 유지 금지
      setButtonsNote(i18n.msg("note.ui.set-buttons-note-3", { reason: buttonsNoteFor(r.reason) }));
    }
  }
  function setButtonsNote(txt) { i18n.show(document.getElementById("designButtonsNote"), txt); }
  function buttonsNoteFor(reason) {
    const DBn = window.designButtons;
    return ({ "no-frame": t("err.ui.no-frame"), "invalid-diameter": t("err.ui.invalid-diameter", { v: DBn ? DBn.MIN_DIAMETER + "~" + DBn.MAX_DIAMETER : "0.5~5" }), "invalid-count": "개수는 1~" + (DBn ? DBn.MAX_COUNT : 40) + " 정수여야 합니다",
      "invalid-hole": "단춧구멍 길이는 0 초과 " + (DBn ? DBn.MAX_HOLE : 6) + "cm 이하여야 합니다", "hole-shorter-than-diameter": "단춧구멍 길이가 단추 지름보다 짧습니다 · 단추가 들어가지 않습니다",
      "hole-exceeds-placket": "단춧구멍 끝이 완성 앞단(여밈분)에 닿거나 넘어갑니다 · 구멍 길이를 줄이거나 여밈분을 늘리세요", "hole-on-edge": "단춧구멍이 목선·밑단 가장자리에 닿습니다 · 첫·끝 단추를 안쪽으로 옮기세요", "mismatch": "저장된 단춧구멍이 현재 여밈과 맞지 않습니다",
      "invalid-position": "시작·끝 거리를 숫자로 입력하세요", "out-of-range": "시작·끝은 0 이상, 여밈 길이(목점~밑단) 이하여야 합니다",
      "start-equals-end": t("err.ui.start-equals-end"), "reversed": t("err.ui.reversed") })[reason] || "단추를 적용할 수 없습니다";
  }
  function noHoleChecked() { const c = document.getElementById("chkButtonNoHole"); return !!(c && c.checked); }   // «단춧구멍 없음» = 단추 위치만(구멍 길이 생략 → compute 가 구멍을 만들지 않는다)
  function readButtonInputs() {
    const raw = id => { const el = document.getElementById(id); return el ? String(el.value).trim() : ""; };
    return { startCm: raw("inpButtonStart") === "" ? NaN : Number(raw("inpButtonStart")), endCm: raw("inpButtonEnd") === "" ? NaN : Number(raw("inpButtonEnd")), count: raw("inpButtonCount") === "" ? NaN : Number(raw("inpButtonCount")), diameterCm: raw("inpButtonDiameter") === "" ? undefined : Number(raw("inpButtonDiameter")),   // 지름 빈칸 = 기본 1.15(11.5mm 사용자 확정)
      holeLengthCm: noHoleChecked() ? undefined : (raw("inpButtonHole") === "" ? (window.designButtons ? window.designButtons.DEFAULT_HOLE : 1.3) : Number(raw("inpButtonHole"))) };   // 구멍 빈칸 = 기본 1.3(13mm 사용자 확정) — 적용하면 구멍이 생긴다(명시 적용)
  }
  function onApplyButtons() {
    const project = designProjectNow(); if (!project || !window.designButtons) return;
    const q = readButtonInputs();
    if (q.count === 1 && isNaN(q.endCm)) q.endCm = q.startCm;   // 개수 1 은 끝 입력이 필요 없다
    const rs = window.designButtons.resolve(q, placketFrame(project));
    if (!rs.ok) { setButtonsNote(rs.holeOnly ? i18n.msg("note.ui.set-buttons-note-4", { reason: buttonsNoteFor(rs.reason) }) : buttonsNoteFor(rs.reason)); return; }   // 구멍을 몰래 빼고 적용하지 않는다(적용 상태 보존)
    const r = rs.result;
    const fbNew = { parameters: r.parameters, marks: r.marks }; if (r.holes) fbNew.holes = r.holes;   // 구멍이 없으면 holes 키 자체를 두지 않는다
    project.working.frontButtons = fbNew;
    if (typeof render === "function") render();
    setButtonsNote(i18n.cat(" · ", [i18n.msg(r.marks.length > 1 ? "note.ui.set-buttons-note-6" : "note.ui.set-buttons-note-5", { n: r.marks.length, start: fmtP(r.parameters.startCm), end: r.marks.length > 1 ? fmtP(r.parameters.endCm) : "", d: fmtMm(r.parameters.diameterCm) }),
      r.parameters.holeLengthCm != null ? i18n.msg("note.ui.set-buttons-note-7", { hole: fmtMm(r.parameters.holeLengthCm) }) : i18n.msg("note.ui.set-buttons-note-8")]));
    updateDesignResultUI(project);   // 구멍이 바뀌면 최종 Design 완료만 «변경됨»이 된다
    syncButtonButtons();
  }
  function onClearButtons() {
    const project = designProjectNow(); if (!project) return;
    project.working.frontButtons = null;
    ["inpButtonStart", "inpButtonEnd", "inpButtonCount", "inpButtonDiameter", "inpButtonHole"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    const nh = document.getElementById("chkButtonNoHole"); if (nh) nh.checked = false;
    if (typeof render === "function") render();
    setButtonsNote(i18n.msg("note.ui.set-buttons-note-1")); syncButtonButtons();
    updateDesignResultUI(project);
  }
  function syncButtonButtons() {
    const project = designProjectNow();
    const apply = document.getElementById("btnApplyButtons"), clear = document.getElementById("btnClearButtons");
    if (apply) apply.disabled = !(project && committedPlacket(project).has);
    if (clear) clear.disabled = !(project && committedButtons(project).has);
    if (typeof syncBodyGroups === "function") syncBodyGroups();   // 여밈·단추 접힌 요약 값
  }
  // 앞판이 나뉜 상태(프린세스 · 요크 · 어깨 요크 · 페플럼) — cutPrep 이 «나뉜 앞판 + 여밈»을 막는 조건과 같다(표시 전용 · 여밈 적용 자체는 막지 않는다)
  function placketFrontSplit(project) {
    const g = project && project.working && project.working.geometry;
    return !!(g && ((g.frontCenter && g.frontSide && g.backCenter && g.backSide) || (g.frontBody && ((g.frontYoke && g.backYoke) || g.shoulderYoke)) || g.frontPeplum || g.backPeplum));
  }
  function placketAppliedNote(project, overlap, facing) {
    const base = i18n.msg("note.ui.set-placket-note-4", { overlap: overlap, facing: facing });
    return placketFrontSplit(project) ? base + " · " + i18n.msg("note.ui.placket-split-warn") : base;
  }
  function placketNoteFor(reason) {
    if (reason === "invalid-overlap" || reason === "invalid-facing") return t("note.ui.placket-note-for-1");
    if (reason === "no-placket") return "여밈분·안단 폭을 입력하세요";
    if (reason === "no-outline" || reason === "no-cf-edge" || reason === "degenerate-cf-edge") return "앞판 외곽에서 여밈을 만들 수 없습니다";
    return "여밈을 적용할 수 없습니다 · 값을 확인하세요";
  }
  function onApplyPlacket() {
    const project = designProjectNow();
    if (!project || !window.designPlacket) return;
    const st = readPlacketInputs();
    if (!st.valid) { setPlacketNote(i18n.msg("note.ui.set-placket-note-1")); return; }
    const prevPk = project.working.frontPlacket, cb = committedButtons(project);
    const r = computeFrontPlacket(project, { overlapCm: st.overlap.v, facingWidthCm: st.facing.v, lengthMode: "full" });
    if (!r.ok) { setPlacketNote(placketNoteFor(r.reason)); if (typeof render === "function") render(); return; }
    // 구멍이 있는 단추: 새 여밈에서 구멍만 안 맞게 되면 막고 사용자에게 확인(취소 = 여밈·단추·구멍 모두 그대로)
    if (cb.has && cb.hole != null && window.designButtons) {
      const DB = window.designButtons;
      const rs = DB.resolve({ startCm: cb.start, endCm: cb.end, count: cb.count, diameterCm: cb.diameter == null ? DB.LEGACY_DIAMETER : cb.diameter, holeLengthCm: cb.hole }, placketFrame(project));
      if (rs.holeOnly) {
        const msg = t("note.ui.confirm-placket-1", { overlap: fmtL(st.overlap.v), hole: fmtMm(cb.hole), reason: buttonsNoteFor(rs.reason) });
        const go = typeof confirm === "function" ? confirm(msg) : false;
        if (!go) {
          project.working.frontPlacket = prevPk;   // 롤백(단추·구멍은 건드리지 않았다)
          const pp = (prevPk && prevPk.parameters) || {};
          const eo = document.getElementById("inpPlacketOverlap"), ef = document.getElementById("inpPlacketFacing");
          if (eo && typeof pp.overlapCm === "number") eo.value = String(pp.overlapCm); if (ef && typeof pp.facingWidthCm === "number") ef.value = String(pp.facingWidthCm);
          if (typeof render === "function") render();
          setPlacketNote(i18n.msg("note.ui.set-placket-note-2")); syncPlacketButtons();
          return;
        }
      }
    }
    refreshFrontButtons(project);   // 새 여밈에 맞춰 단추 위치 재계산(구멍만 안 맞으면 위치 보존 + 구멍 제거 안내 · 위치까지 무효면 제거 + 사유)
    if (typeof render === "function") render();
    setPlacketNote(placketAppliedNote(project, fmtL(st.overlap.v), fmtL(st.facing.v)));
    syncPlacketButtons();
    updateBodiceCheckpointUI(project);
  }
  function onClearPlacket() {
    const project = designProjectNow();
    if (!project) return;
    project.working.frontPlacket = null; project.working.frontButtons = null;   // 단추는 여밈에 종속
    onButtonsGone();
    ["inpPlacketOverlap", "inpPlacketFacing"].forEach(id => { const el = document.getElementById(id); if (el) el.value = "0"; });
    if (typeof render === "function") render();
    setPlacketNote(i18n.msg("note.ui.set-placket-note-3")); syncPlacketButtons();
    updateBodiceCheckpointUI(project);
  }
  function onButtonsGone() { ["inpButtonStart", "inpButtonEnd", "inpButtonCount", "inpButtonDiameter", "inpButtonHole"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; }); const nh = document.getElementById("chkButtonNoHole"); if (nh) nh.checked = false; setButtonsNote(""); }
  function syncPlacketButtons() {
    const project = designProjectNow();
    const apply = document.getElementById("btnApplyPlacket"), clear = document.getElementById("btnClearPlacket");
    if (apply) apply.disabled = !(project && readPlacketInputs().valid);
    if (clear) clear.disabled = !(project && committedPlacket(project).has);
    syncButtonButtons();
  }

  // ── 몸판 모양 완료 체크포인트(bodiceCheckpoint) ──
  function bodiceStatusStr(s) { return s === "match" ? i18n.t("note.ui.bc-st-match") : s === "check" ? i18n.t("note.ui.bc-st-check") : s === "unmeasured" ? i18n.t("err.ui.unmeasured") : i18n.t("note.ui.bc-st-mismatch"); }
  function bodiceFailStr(reason) {
    const m = {
      "front-outline-not-connected": t("err.ui.front-outline-not-connected"), "back-outline-not-connected": t("err.ui.back-outline-not-connected"),
      "side-seam-mismatch": t("err.ui.side-seam-mismatch"), "side-seam-intent-invalid": t("err.ui.side-seam-intent-invalid"), "side-seam-unmeasured": t("err.ui.side-seam-unmeasured"),
      "side-waist-dart-missing": t("err.ui.side-waist-dart-missing"), "side-waist-dart-duplicate": t("err.ui.side-waist-dart-duplicate"), "side-waist-dart-shared": t("err.ui.side-waist-dart-shared"),
      "side-waist-dart-unlocked": t("err.ui.side-waist-dart-unlocked"), "side-waist-dart-legs": t("err.ui.side-waist-dart-legs"), "side-waist-dart-attachment": t("err.ui.side-waist-dart-attachment"),
      "side-waist-dart-intake": t("err.ui.side-waist-dart-intake"), "side-waist-dart-total": t("err.ui.side-waist-dart-total"), "front-armhole-unmeasured": t("err.ui.front-armhole-unmeasured"),
      "back-armhole-unmeasured": t("err.ui.back-armhole-unmeasured"), "neckline-unmeasured": t("err.ui.neckline-unmeasured"),
      "neckline-preview-invalid": t("err.ui.neckline-preview-invalid"), "no-project": t("err.ui.no-project")
    };
    return m[reason] || reason;
  }
  window.bodiceFailText = bodiceFailStr;   // 패턴선 막대(옆선 행)도 같은 문구로 완료 차단 사유를 보인다(2026-11-07)
  // 몸판 상태 문구·완료 가능(순수 · 2026-11-11 김님 실사용 «밑단·여밈 수정 뒤 몸판 모양 완료 비활성 · 아래 문구 = 몸판 변경됨 다시 완료 필요»).
  //   원인: 완료본이 있고 변경됐으면 실제 check 결과(c.ok·c.fails)와 무관하게 «변경됨 · 다시 완료 필요» 한 문구로 덮어 차단 사유가 안 보였다.
  //   규칙: 상태(미완료/변경됨/완료됨)와 차단 사유를 따로 말한다 — 막혔으면 사유 전부 + 옆선 사유가 있으면 앞·뒤·차 숫자 + 고친 뒤 다시 완료,
  //   통과면 «다시 완료 가능». 완료 가능 = c.ok 하나(버튼과 같은 값) · 게이트·형상 무변경(표시만).
  //   c = bodiceCheckpoint.check 결과 · hasLatest = 완료본 있음 · changed = 완료본과 지금 형상이 다름 · failText = 사유 문구 함수
  function bodiceStatusView(c, hasLatest, changed, failText, sourceVersion) {
    const ok = !!(c && c.ok), fails = (c && c.fails) || [];
    const ss = c && c.sideSeam, r2 = v => (Math.round(v * 100) / 100).toFixed(2);
    const seamNums = (ss && fails.some(f => /^side-seam/.test(f)) && ss.status !== "unmeasured" && isFinite(ss.front) && isFinite(ss.back))
      ? i18n.msg("note.ui.bodice-status-seam", { front: r2(ss.front), back: r2(ss.back), diff: (ss.back - ss.front >= 0.005 ? "+" : ss.back - ss.front <= -0.005 ? "−" : "±") + r2(Math.abs(ss.back - ss.front)) }) : "";
    const why = { n: fails.length, v: i18n.cat(" · ", fails.map(f => i18n.lazy(() => failText(f)))), seamNums: seamNums };
    let text, short, tone;   // short·tone = 접혀도 보이는 한 줄(3단계) — 차단 사유(v)·변경됨은 짧은 줄에 남긴다 · 옆선 숫자·세션 전용은 «자세히»(text)
    if (!hasLatest) { text = ok ? i18n.msg("note.ui.status-ready") : i18n.msg("note.ui.bodice-status-blocked", why); short = ok ? i18n.msg("note.brief.ready") : i18n.msg("note.brief.check-n-why", why); tone = ok ? "ok" : "warn"; }
    else if (changed) { text = ok ? i18n.msg("note.ui.bodice-status-changed-ok") : i18n.msg("note.ui.bodice-status-changed-blocked", why); short = ok ? i18n.msg("note.brief.changed") : i18n.msg("note.brief.changed-why", why); tone = "warn"; }
    else { text = i18n.msg("note.ui.bodice-status-done", { v: sourceVersion }); short = i18n.msg("note.brief.bodice-done"); tone = "ok"; }
    return { canComplete: ok, text: text, short: short, tone: tone, done: hasLatest && !changed };   // done = «완료됨» 문구 분기(M3 완료 체크 유지 판정이 같은 값을 쓴다)
  }
  // 몸판 탭 안내(표시 전용 · 2026-12-21): 몸판이 완료·변경 없음이고 뒤 단계(소매·칼라·디자인) 중 하나라도 완료·유효할 때만
  //   «지금 몸판을 바꾸면 … 다시 완료해야 합니다» 한 줄을 보인다. 아무것도 막지 않고 완료 판정·hash·저장·재단 출력은 건드리지 않는다.
  //   s = designDoneMarks.stateOf(designResult.check) · designDone = Design 완료본이 있고 지금과 같음
  function bodiceDownstreamNoticeShown(s, designDone) { return !!(s && s.bodice === "done" && (s.sleeve === "done" || s.collar === "done" || designDone)); }
  function syncBodiceDownstreamNote(show) {
    let el = document.getElementById("designBodiceDownstreamNote");
    if (!el) {
      const ref = document.getElementById("designBodiceStatusNote");
      if (!show || !ref || !ref.parentNode) return;
      el = document.createElement("div"); el.className = "row note"; el.id = "designBodiceDownstreamNote"; el.setAttribute("aria-live", "polite");
      ref.parentNode.insertBefore(el, ref.nextSibling);
    }
    el.hidden = !show;
    if (show) brief(el, i18n.msg("note.brief.downstream"), i18n.msg("note.ui.bodice-downstream-notice"), "warn"); else brief(el, "", "");   // 빈 줄은 .row.note:empty 로도 숨는다
  }
  // refresh 에서 읽기 전용 — check() 실행해 검사 요약·완료 버튼·상태(미완료/완료/변경됨) 갱신.
  function updateBodiceCheckpointUI(project) {
    const checkNote = document.getElementById("designBodiceCheckNote");
    const statusNote = document.getElementById("designBodiceStatusNote");
    const btn = document.getElementById("btnCompleteBodice");
    if (!project || !window.bodiceCheckpoint) {
      if (btn) btn.disabled = true;
      if (checkNote) brief(checkNote, "", "");
      if (statusNote) brief(statusNote, i18n.msg("note.brief.not-done"), i18n.msg("inspector.insp.design-bodice-status-note"), null);
      if (typeof syncFoot === "function") syncFoot("body", null);
      miKeep("bodice", false, project);
      return;
    }
    const c = window.bodiceCheckpoint.check(project);
    // 옛 버전이 geometry 원 외곽으로 자른 프린세스 조각 — 반영 밑단과 다르면 안내만(2026-12-09 master: 완료는 막지 않음 · 자동 변경 없음)
    const lh = window.bodiceCheckpoint.princessLegacyHemNotice ? window.bodiceCheckpoint.princessLegacyHemNotice(project) : null;
    // 짧은 줄(3단계): 옆선 판정만(정합=초록 · 그 밖=주황) + 옛 프린세스 밑단 안내 표시 · 계측값 전문은 «자세히».
    const sideShort = c.sideSeam.status === "unmeasured" ? i18n.msg("note.ui.bc-side-unmeasured") : i18n.msg("note.brief.side", { st: i18n.lazy(() => bodiceStatusStr(c.sideSeam.status)) });
    if (checkNote) brief(checkNote, lh ? i18n.cat(" · ", [sideShort, i18n.msg("note.brief.legacy-hem")]) : sideShort, i18n.lazy(() => (c.sideSeam.status === "unmeasured" ? i18n.t("note.ui.bc-side-unmeasured") + (c.sideSeam.unmeasuredReasons ? i18n.t("note.ui.bc-side-unmeasured-why") : "") : c.sideSeam.intent ? i18n.t("note.ui.bc-side-intent", { d: Math.round(c.sideSeam.signedDiff * 100) / 100, target: Math.round(c.sideSeam.targetDiff * 100) / 100, res: Math.round(c.sideSeam.residual * 100) / 100, st: bodiceStatusStr(c.sideSeam.status) }) : i18n.t("note.ui.bc-side-diff", { d: fmtL(c.sideSeam.diff), st: bodiceStatusStr(c.sideSeam.status) })) + i18n.t("note.ui.bc-tail", { f: fmtL(c.armhole.front), b: fmtL(c.armhole.back), neck: fmtL(c.neckline.half) }) + (lh ? i18n.t("note.ui.bc-princess-legacy-hem", { f: fmtL(lh.front), b: fmtL(lh.back) }) : "")), (c.sideSeam.status === "match" && !lh) ? "ok" : "warn");
    const latest = window.bodiceCheckpoint.latest(project);
    // 첫 건만 보이면 «옆선만 맞추면 완료»로 오해 — 전부 보인다(2026-11-07) · 변경됨 상태에서도 실제 차단 사유를 보인다(2026-11-11)
    const view = bodiceStatusView(c, !!latest, !!(latest && window.bodiceCheckpoint.isCurrentBodiceChanged(project)), bodiceFailStr, latest && latest.sourceVersion);
    if (btn) btn.disabled = !view.canComplete;   // = !c.ok (문구와 같은 값)
    if (statusNote) brief(statusNote, view.short, view.text, view.tone);
    if (checkNote && checkNote.toggleAttribute) checkNote.toggleAttribute("data-keep", !!lh);   // 옛 밑단 안내는 막힌 사유와 함께 있어도 남긴다
    if (typeof syncFoot === "function") syncFoot("body", { ok: view.canComplete, done: view.done, has: !!latest });
    miKeep("bodice", view.done, project);   // view.done = 문구 분기의 «완료됨» 판정값(검사 추가 없음)   // M3: 완료 상태일 때만 체크 유지
    updateSleeveEaseUI(project);   // 소매산 봉제선 정합(읽기 전용) 갱신
    syncDesignSubtabGate(project); // 소매 탭 활성 게이트(몸판 완료·비스테일)
    updateSleevePanel(project);    // 소매 입력·버튼 상태
    updateDesignResultUI(project); // 몸판 완료/재완료는 Design 통합 게이트에 영향(소매·카라는 각 체크포인트 체인이 이미 갱신)
  }
  function onCompleteBodice() {
    const project = designProjectNow();
    if (!project || !window.bodiceCheckpoint) return;
    const prevB = window.bodiceCheckpoint.latest(project);   // M3: 기존 완료본과 해시·출처 버전이 같으면 같은 내용 다시 완료
    const r = window.bodiceCheckpoint.complete(project);
    const statusNote = document.getElementById("designBodiceStatusNote");
    if (!r.ok) { miDone("bodice", "designBodiceStatusNote", null); if (statusNote) brief(statusNote, i18n.msg("note.ui.status-cannot", { why: i18n.lazy(() => bodiceFailStr(r.reason)) }), "", "err"); updateBodiceCheckpointUI(project); return; }
    refreshSleeve(project);   // 재완료 → sleeveDraft.sourceBodiceHash 를 새 완료본으로 갱신(S1 하부 설정 재사용)
    refreshCollarStale(project);   // 몸판 hash 변경 시 카라 geometry 숨김(높이 파라미터 보존, 재적용 필요)
    updateBodiceCheckpointUI(project);
    if (typeof render === "function") render();
    if (statusNote) brief(statusNote, i18n.msg("note.brief.bodice-done"), i18n.msg("note.ui.bodice-status-done", { v: r.result.sourceVersion }), "ok");
    miDone("bodice", "designBodiceStatusNote", !prevB || prevB.hash !== r.result.hash || prevB.sourceVersion !== r.result.sourceVersion, project);
  }

  // ── 소매산 봉제선 정합 확인(읽기 전용) ── 완료 몸판 진동 ↔ 소매산 ↔ 이세. 소매 형상·시접 미변경.
  // 완료본 없음/스테일/출처 불일치면 측정 차단. 수치만 표시(합격/불합격 판정 없음, 음수 이세도 그대로).
  function sleeveEaseRelation(project) {
    if (!window.bodiceCheckpoint) return { ok: false, reason: "no-module" };
    const bodice = window.bodiceCheckpoint.latest(project);
    if (!bodice) return { ok: false, reason: "no-bodice" };
    if (window.bodiceCheckpoint.isCurrentBodiceChanged(project)) return { ok: false, reason: "bodice-stale" };
    if (sleeveCapInvalid(project)) return { ok: false, reason: "cap-invalid" };   // manual 편집 무효 → 이세 보류
    // 소매산 길이: 파생 소매(sleeveDraft)면 그 capLengths(S1 원형 cap / S2 변환 cap), 없으면 원형 소매 측정.
    const draft = project.working && project.working.sleeveDraft;
    let cap;
    if (draft && draft.capLengths) {
      if (draft.sourceBodiceHash !== bodice.hash) return { ok: false, reason: "source-mismatch" };   // 소매 출처 ≠ 완료본
      cap = { frontLength: draft.capLengths.front, backLength: draft.capLengths.back, totalLength: draft.capLengths.total };
    } else {
      if (!project.sourceBlock || project.sourceBlock.version !== bodice.sourceVersion) return { ok: false, reason: "source-mismatch" };
      if (!window.sleeveMeasure) return { ok: false, reason: "no-module" };
      cap = window.sleeveMeasure.measureSleeveCap(project.referenceGeometry && project.referenceGeometry.sleeve);
    }
    if (!cap) return { ok: false, reason: "cap-unmeasured" };
    // 봉제용 진동 길이(허리 이음선 Ⓜ·Ⓝ 은 틈 메움 직선 제외 — designSleeveA.sewnArmholeLengths, 2026-10-27)
    const ahS = window.designSleeveA && window.designSleeveA.sewnArmholeLengths ? window.designSleeveA.sewnArmholeLengths(bodice) : null;
    if (!ahS) return { ok: false, reason: "armhole-unmeasured" };
    const frontEase = cap.frontLength - ahS.front;
    const backEase = cap.backLength - ahS.back;
    return { ok: true, bodice: ahS, cap: cap, ease: { front: frontEase, back: backEase, total: frontEase + backEase } };
  }
  function updateSleeveEaseUI(project) {
    const el = document.getElementById("designSleeveEaseNote"); if (!el) return;
    if (!project) { el.textContent = ""; return; }
    if (sleeveLineOn(project)) { el.textContent = ""; return; }   // Ⓐ·Ⓑ 는 이세를 Ⓐ 확인 정보에 표시(원형 소매 측정과 혼동 금지)
    const r = sleeveEaseRelation(project);
    if (!r.ok) {
      const m = { "no-bodice": t("err.ui.no-bodice"), "bodice-stale": t("err.ui.bodice-stale"), "source-mismatch": t("err.ui.source-mismatch"), "cap-unmeasured": t("err.ui.cap-unmeasured"), "armhole-unmeasured": t("err.ui.armhole-unmeasured"), "cap-invalid": t("err.ui.cap-invalid"), "no-module": "" };
      el.textContent = m[r.reason] || ""; return;
    }
    // 수치만 표시(합격/불합격 판정 없음). 음수 이세는 fmtL 이 부호를 그대로 노출.
    const sgn = v => v >= 0 ? "+" : "";
    i18n.show(el, i18n.msg("note.ui.sleeve-ease-note", { f: fmtL(r.cap.frontLength), b: fmtL(r.cap.backLength), ef: sgn(r.ease.front) + fmtL(r.ease.front), eb: sgn(r.ease.back) + fmtL(r.ease.back), et: sgn(r.ease.total) + fmtL(r.ease.total) }));
  }

  // ── 디자인 몸판/소매 서브탭 + 소매 모양(S1) ──
  function currentDesignSubtab() {
    const tabs = document.getElementById("designSubtabs");
    const on = tabs && tabs.querySelector('.subtab[aria-selected="true"]');
    return on ? on.getAttribute("data-subtab-btn") : "body";
  }
  function setDesignSubtab(tab) {
    const tabs = document.getElementById("designSubtabs"); if (!tabs) return;
    tabs.querySelectorAll(".subtab").forEach(b => b.setAttribute("aria-selected", b.getAttribute("data-subtab-btn") === tab ? "true" : "false"));
    document.querySelectorAll('[data-panel="design-body"] [data-subtab]').forEach(p => { p.hidden = p.getAttribute("data-subtab") !== tab; });
    if (typeof syncBodyView === "function") syncBodyView();   // 다른 탭에 다녀오면 몸판은 기본 화면부터
    if (window.designPocketEdit) window.designPocketEdit.onContextChange();   // 탭을 옮기면 주머니 끌기 취소·손잡이 숨김(디테일 탭으로 오면 편집층이 다시 그려진다)
    // (2026-11-10 김님 «소매 완료 후 카라로 넘어가도 소매가 미완료처럼 보임») 다른 탭 조각의 선을 선택한 채로 탭을 옮기면
    //   그 선의 청록 선택 덧그림·앵커·빠른 막대가 남아 «아직 편집 중»처럼 보인다 → 선택만 해제(선·역할·형상·완료본 무변경).
    const T = window.designLineTool, TAB_OF = { front: "body", back: "body", sleeve: "sleeve", collar: "collar" };
    if (T && T.getMode && T.getMode() === "select" && T.getSelectedId && T.getSelectedId()) {
      const l = T.findLine(T.getSelectedId());
      if (l && TAB_OF[l.piece] && TAB_OF[l.piece] !== tab) T.setMode("select");
    }
  }
  // 소매 편집 게이트: 몸판 완료(bodiceResult) + 비스테일일 때만.
  function sleeveGateOk(project) {
    return !!(project && window.bodiceCheckpoint && window.bodiceCheckpoint.latest(project) && !window.bodiceCheckpoint.isCurrentBodiceChanged(project));
  }
  // 소매 탭 활성 게이트 + 비활성인데 소매 탭이면 몸판으로 되돌림.
  function syncDesignSubtabGate(project) {
    const btn = document.querySelector('.subtab[data-subtab-btn="sleeve"]'); if (!btn) return;
    const ok = sleeveGateOk(project);
    btn.disabled = !ok; btn.title = ok ? "" : i18n.t("inspector.design-subtabs.button-1.title");
    if (!ok && currentDesignSubtab() === "sleeve") setDesignSubtab("body");
  }
  function readSleeveInputs() {   // S1 하부
    const len = readNum("inpSleeveLength", 10, 90), cuff = readNum("inpSleeveCuff", 8, 60);
    const sideEl = document.getElementById("selSleeveSide");
    return { len, cuff, side: sideEl ? sideEl.value : "straight", valid: len.valid && cuff.valid };
  }
  function readCapInputs() {       // S2 소매산: 위팔 완성둘레 + 소매산 높이
    const bicep = readNum("inpSleeveBicep", 10, 80), capH = readNum("inpSleeveCapHeight", 3, 30);
    return { bicep, capH, valid: bicep.valid && capH.valid };
  }
  function committedSleeve(project) {
    const p = project && project.working && project.working.sleeveDraft && project.working.sleeveDraft.parameters;
    return p ? { has: true, lower: p.lower, cap: p.cap || null } : { has: false, lower: null, cap: null };
  }
  function bodiceHashOf(project) {
    const b = project && window.bodiceCheckpoint && window.bodiceCheckpoint.latest(project);
    return b ? b.hash : null;
  }
  function refSleeveVals(project) {
    const ref = window.designSleeve && window.designSleeve.referenceSilhouette(project.referenceGeometry && project.referenceGeometry.sleeve);
    return ref ? { len: ref.sleeveLengthCm, cuff: ref.cuffCircumferenceCm, bicep: ref.bicepCm, capH: ref.capHeightCm } : null;
  }
  //   켜진 라인의 입력 안내(note 44–70 · 정상 상태 설명)만 짧은 줄 + «자세히». 적용 결과·거부 사유·편집 무효는 전문 그대로(접히지 않는다).
  const SLEEVE_INFO_KEY = /^note\.ui\.set-sleeve-note-(4[4-9]|5\d|6\d|70)$/;
  const SLEEVE_ERR_KEY = /^note\.ui\.(sleeve-(blocked|reject)-|set-sleeve-note-([1-3]|[678]|1[1-6]|71|72|8[5-9])$)/;   // 거부·차단·잠금 사유(빨강)
  const SLEEVE_WARN_KEY = /^note\.ui\.set-sleeve-note-(74|76|78|80)$/;   // 적용은 됐지만 ⚠ 가 붙은 결과(소맷부리가 좁음) — 정상 문구를 숨겨도 남긴다
  function setSleeveNote(t) {
    const el = document.getElementById("designSleeveNote"), key = t && t.key || "";
    if (SLEEVE_INFO_KEY.test(key)) brief(el, i18n.msg("note.brief.sleeve-line-on"), t, null); else i18n.show(el, t);
    if (el && el.setAttribute && el.removeAttribute) { if (SLEEVE_ERR_KEY.test(key) || (t && typeof t === "string")) el.setAttribute("data-tone", "err"); else el.removeAttribute("data-tone"); if (SLEEVE_WARN_KEY.test(key)) el.setAttribute("data-keep", ""); else el.removeAttribute("data-keep"); }
  }
  function sleeveFailStr(reason) {
    const m = { "no-sleeve": t("err.ui.no-sleeve"), "invalid-length": t("err.ui.invalid-length"), "invalid-cuff": t("err.ui.invalid-cuff"), "invalid-side-shape": t("err.ui.invalid-side-shape"), "invalid-bicep": t("err.ui.invalid-bicep"), "invalid-cap-height": t("err.ui.invalid-cap-height"), "degenerate-cap": t("err.ui.degenerate-cap"), "cap-unmeasured": t("err.ui.cap-unmeasured"), "self-intersection": t("err.ui.self-intersection"), "no-module": "" };
    return Object.prototype.hasOwnProperty.call(m, reason) ? m[reason] : "소매를 적용할 수 없습니다";   // "no-module" = "" (안내 없음) 유지
  }
  // ── 소매 라인 카탈로그(P.36–) + 소매 Ⓐ(P.137–139 타입 4) ──
  // «원형 소매 기준»(value "base") = 아래 입력으로 원형 소매를 파생하는 기존 경로. Ⓐ 는 완성 몸판 진동둘레에서 제도하고
  // 소매길이만 입력으로 쓴다. 상태·형상 쓰기는 전부 sleeveAApply(순수)가 하고, 여기서는 DOM 만 만진다.
  const SLEEVE_BASE = "base";
  // Ⓐ 는 소매 좌표계(SP 원점)가 원형 소매와 달라 auto 배치가 낡는다 → auto 피스만 재배치+fit(manual 배치는 유지).
  function relayoutSleeve() { if (window.designLayout) window.designLayout.afterBodyLength(); }
  function sleeveAOn(project) { return !!(window.sleeveAApply && window.sleeveAApply.isActive(project)); }
  // 소매 Ⓐ 커프스·트임(P.91 ④ — designCuff, 김님 확정 2026-11-10). 체크 OFF = 커프스 없음(기존 Ⓐ 그대로).
  //   빈 칸·범위 밖은 기본값으로 바꾸지 않고 사유와 함께 거부한다. 한 장 접기·방법 A·커프스 포함 길이·트임 위치는 확정 사양(입력 없음).
  const CUFF_INPUTS = [["inpCuffWrist", "wristCm"], ["inpCuffOverlap", "overlapCm"], ["inpCuffEase", "easeCm"], ["inpCuffWidth", "widthCm"],
    ["inpCuffVentLength", "vent.lengthCm"], ["inpCuffPlacketWidth", "vent.placketWidthCm"], ["inpCuffTip", "vent.tipCm"]];
  function readCuffInputs() {
    const chk = document.getElementById("chkSleeveCuff");
    if (!chk || !chk.checked) return { on: false, valid: true, cuff: null };
    const DCF = window.designCuff; if (!DCF) return { on: true, valid: false, why: t("err.ui.read-cuff-inputs-1") };
    const c = DCF.defaults();
    CUFF_INPUTS.forEach(([id, key]) => {
      const el = document.getElementById(id), t = el ? String(el.value).trim() : "", v = t === "" ? NaN : Number(t);
      if (key.indexOf("vent.") === 0) c.vent[key.slice(5)] = v; else c[key] = v;
    });
    const r = DCF.validate(c);
    return r.ok ? { on: true, valid: true, cuff: c } : { on: true, valid: false, why: r.text };
  }
  function syncCuffInputs(sa) {
    const chk = document.getElementById("chkSleeveCuff"), box = document.getElementById("rowSleeveCuffInputs");
    const cuff = sa && sa.parameters && sa.parameters.cuff;
    if (chk && sa) chk.checked = !!cuff;
    if (cuff) CUFF_INPUTS.forEach(([id, key]) => {
      const el = document.getElementById(id); if (!el || document.activeElement === el) return;
      el.value = String(key.indexOf("vent.") === 0 ? cuff.vent[key.slice(5)] : cuff[key]);
    });
    if (box && chk) box.hidden = !chk.checked;
  }
  // 소매 Ⓑ(P.41): Ⓐ 와 같은 «소매 라인» 슬롯 — 둘은 동시에 켜지지 않는다(적용 성공 시 상대를 해제). 입력 잠금·소매산 도구 차단은 둘 다 해당.
  function sleeveBOn(project) { return !!(window.sleeveBApply && window.sleeveBApply.isActive(project)); }
  // 소매 Ⓒ(P.41 하단, 뒤 소맷부리 다트): 같은 «소매 라인» 슬롯 — 기본/Ⓐ/Ⓑ/Ⓒ 는 동시에 켜지지 않는다. 입력 = 소매길이 + 팔꿈치 길이 EL.
  function sleeveCOn(project) { return !!(window.sleeveCApply && window.sleeveCApply.isActive(project)); }
  // 소매 Ⓓ(P.42 플레어): 같은 «소매 라인» 슬롯. 입력 = 소매길이만.
  function sleeveDOn(project) { return !!(window.sleeveDApply && window.sleeveDApply.isActive(project)); }
  function sleeveEOn(project) { return !!(window.sleeveEApply && window.sleeveEApply.isActive(project)); }   // 소매 Ⓔ(P.42 플레어 절개 3개)
  function sleeveFOn(project) { return !!(window.sleeveFApply && window.sleeveFApply.isActive(project)); }   // 소매 Ⓕ(P.43 턱 소매) — 입력 = 소매길이 + 턱 분량
  function sleeveROn(project) { return !!(window.sleeveRApply && window.sleeveRApply.isActive(project)); }   // 소매 Ⓡ(P.49 돌먼 — 몸판 Ⓐ 에 직접 제도, 파생 몸판 + 한 장 소매) — 입력 = 책 수치 설정값(rowSleeveR)
  function sleeveSOn(project) { return !!(window.sleeveSApply && window.sleeveSApply.isActive(project)); }   // 소매 Ⓢ(P.49 하단 — Ⓡ 한 장 소매 + 중심 평행 개더 띠) — 입력 = Ⓡ 설정값(rowSleeveR) + 총 벌림·띠 바깥 개더 범위(rowSleeveS)
  function sleeveTOn(project) { return !!(window.sleeveTApply && window.sleeveTApply.isActive(project)); }   // 소매 Ⓣ(P.50 셔츠 슬리브 — 몸판 Ⓐ 진동에 직접 제도, 파생 몸판 + 한 장 소매) — 입력 = 소매길이(공용 칸) + 설정값(rowSleeveT)
  function sleeveUOn(project) { return !!(window.sleeveUApply && window.sleeveUApply.isActive(project)); }   // 소매 Ⓤ(P.51 — Ⓣ 와 같이 · 소매산 높이 × 1/2) — 입력 = 소매길이(공용 칸) + 설정값(rowSleeveU)
  function sleeveVOn(project) { return !!(window.sleeveVApply && window.sleeveVApply.isActive(project)); }   // 소매 Ⓥ(P.52 래글런 — 몸판 Ⓐ 에 소매 달림선을 그려 직접 제도, 파생 몸판 + 두 장 소매) — 입력 = 소매길이(공용 칸) + 설정값(rowSleeveV)
  function sleeveXOn(project) { return !!(window.sleeveXApply && window.sleeveXApply.isActive(project)); }   // 소매 Ⓧ(P.54 기모노 — 몸판 Ⓐ 에서 이어진 소매 + 별도 덧천 · 앞 AH 다트 → 목둘레) — 입력 = 소매길이(공용 칸) + 설정값(rowSleeveX)
  function sleeveYOn(project) { return !!(window.sleeveYApply && window.sleeveYApply.isActive(project)); }   // 소매 Ⓨ(P.55 위 프렌치 슬리브 — 몸판 Ⓐ 어깨 연장 5 · 끝 0.5 · 별도 소매 조각 없음) — 입력 = 소매길이(공용 칸, 기본 5) + 설정값(rowSleeveY)
  function sleeveZOn(project) { return !!(window.sleeveZApply && window.sleeveZApply.isActive(project)); }   // 소매 Ⓩ(P.55 아래 프렌치 슬리브 — 몸판 Ⓐ 어깨 연장 12 · 경사 없음 · 옆선에 연결 · 별도 소매 조각 없음) — 입력 = 소매길이(공용 칸, 기본 12) + 설정값(rowSleeveZ)
  function sleeveWOn(project) { return !!(window.sleeveWApply && window.sleeveWApply.isActive(project)); }   // 소매 Ⓦ(P.53 래글런 — Ⓥ 와 같이 · 소매산 × 1/2 · 한 장 소매 앞뒤 맞댐 · 어깨 다트) — 입력 = 소매길이(공용 칸) + 설정값(rowSleeveW)
  function sleeveQOn(project) { return !!(window.sleeveQApply && window.sleeveQApply.isActive(project)); }   // 소매 Ⓠ(P.48 하단 캡 슬리브) — 입력 = 소매산 높이 비율 하나(기본 0.25)
  function sleevePOn(project) { return !!(window.sleevePApply && window.sleevePApply.isActive(project)); }   // 소매 Ⓟ(P.48 반소매 플레어) — 입력 = 소매길이(기본 20) + 플레어 계수(기본 0.7)
  function sleeveOOn(project) { return !!(window.sleeveOApply && window.sleeveOApply.isActive(project)); }   // 소매 Ⓞ(P.47 하단 턱트 슬리브) — 입력 = 소매길이(기본 20) + 안쪽 절개 1.25 + 절개 간격 2.5 + 벌림 2 + 박기 끝 1.5(책 기본 설정값)
  function sleeveNOn(project) { return !!(window.sleeveNApply && window.sleeveNApply.isActive(project)); }   // 소매 Ⓝ(P.47 반소매 퍼프·소맷부리 턱) — 입력 = 소매길이(기본 20) + 절개 위치 2.5 + 가운데 벌림 4 + 양옆 벌림 2 + 박기 끝 1.5(책 기본 설정값)
  function sleeveMOn(project) { return !!(window.sleeveMApply && window.sleeveMApply.isActive(project)); }   // 소매 Ⓜ(P.46 하단 반소매 퍼프) — 입력 = 소매길이(기본 20) + 위팔 둘레(기본 26) + 소매산 상승(기본 0.5)
  function sleeveLOn(project) { return !!(window.sleeveLApply && window.sleeveLApply.isActive(project)); }   // 소매 Ⓛ(P.46 반소매 퍼프) — 입력 = 소매길이(기본 20) + 위팔 둘레(기본 26)
  function sleeveKOn(project) { return !!(window.sleeveKApply && window.sleeveKApply.isActive(project)); }   // 소매 Ⓚ(P.45 하단 퍼프: Ⓙ 방법 + 소매산 기준점 절개) — 입력 = 소매길이 + 손바닥 + 소매산 상승
  function sleeveJOn(project) { return !!(window.sleeveJApply && window.sleeveJApply.isActive(project)); }   // 소매 Ⓙ(P.45 퍼프 중심선 평행 벌림) — 입력 = 소매길이 + 손바닥 + 소매산 상승
  function sleeveIOn(project) { return !!(window.sleeveIApply && window.sleeveIApply.isActive(project)); }   // 소매 Ⓘ(P.44 하단 퍼프) — 입력 = 소매길이 + 손바닥
  function sleeveHOn(project) { return !!(window.sleeveHApply && window.sleeveHApply.isActive(project)); }   // 소매 Ⓗ(P.44 퍼프) — 입력 = 소매길이 + EL + 손바닥 + ★
  function sleeveGOn(project) { return !!(window.sleeveGApply && window.sleeveGApply.isActive(project)); }   // 소매 Ⓖ(P.43 하단) — 입력 = 소매길이 + 턱 분량 + ★
  function sleeveLineOn(project) { return sleeveVOn(project) || sleeveWOn(project) || sleeveXOn(project) || sleeveYOn(project) || sleeveZOn(project) || sleeveAOn(project) || sleeveBOn(project) || sleeveCOn(project) || sleeveDOn(project) || sleeveEOn(project) || sleeveFOn(project) || sleeveGOn(project) || sleeveHOn(project) || sleeveIOn(project) || sleeveJOn(project) || sleeveKOn(project) || sleeveLOn(project) || sleeveMOn(project) || sleeveNOn(project) || sleeveOOn(project) || sleevePOn(project) || sleeveQOn(project) || sleeveROn(project) || sleeveSOn(project) || sleeveTOn(project) || sleeveUOn(project); }
  function sleeveLineSymbol(project) { return sleeveZOn(project) ? "Ⓩ" : sleeveYOn(project) ? "Ⓨ" : sleeveXOn(project) ? "Ⓧ" : sleeveVOn(project) ? "Ⓥ" : sleeveWOn(project) ? "Ⓦ" : sleeveUOn(project) ? "Ⓤ" : sleeveTOn(project) ? "Ⓣ" : sleeveSOn(project) ? "Ⓢ" : sleeveROn(project) ? "Ⓡ" : sleeveQOn(project) ? "Ⓠ" : sleevePOn(project) ? "Ⓟ" : sleeveOOn(project) ? "Ⓞ" : sleeveNOn(project) ? "Ⓝ" : sleeveMOn(project) ? "Ⓜ" : sleeveLOn(project) ? "Ⓛ" : sleeveKOn(project) ? "Ⓚ" : sleeveJOn(project) ? "Ⓙ" : sleeveIOn(project) ? "Ⓘ" : sleeveHOn(project) ? "Ⓗ" : sleeveGOn(project) ? "Ⓖ" : sleeveFOn(project) ? "Ⓕ" : sleeveEOn(project) ? "Ⓔ" : sleeveDOn(project) ? "Ⓓ" : sleeveCOn(project) ? "Ⓒ" : sleeveBOn(project) ? "Ⓑ" : "Ⓐ"; }
  function presetSymbolOfResult(res) { const id = res && res.origin && res.origin.presetId; return id === "bunka-sleeve-Z" ? "Ⓩ" : id === "bunka-sleeve-Y" ? "Ⓨ" : id === "bunka-sleeve-X" ? "Ⓧ" : id === "bunka-sleeve-V" ? "Ⓥ" : id === "bunka-sleeve-W" ? "Ⓦ" : id === "bunka-sleeve-U" ? "Ⓤ" : id === "bunka-sleeve-T" ? "Ⓣ" : id === "bunka-sleeve-S" ? "Ⓢ" : id === "bunka-sleeve-R" ? "Ⓡ" : id === "bunka-sleeve-Q" ? "Ⓠ" : id === "bunka-sleeve-P" ? "Ⓟ" : id === "bunka-sleeve-O" ? "Ⓞ" : id === "bunka-sleeve-N" ? "Ⓝ" : id === "bunka-sleeve-M" ? "Ⓜ" : id === "bunka-sleeve-L" ? "Ⓛ" : id === "bunka-sleeve-K" ? "Ⓚ" : id === "bunka-sleeve-J" ? "Ⓙ" : id === "bunka-sleeve-I" ? "Ⓘ" : id === "bunka-sleeve-H" ? "Ⓗ" : id === "bunka-sleeve-G" ? "Ⓖ" : id === "bunka-sleeve-F" ? "Ⓕ" : id === "bunka-sleeve-E" ? "Ⓔ" : id === "bunka-sleeve-D" ? "Ⓓ" : id === "bunka-sleeve-C" ? "Ⓒ" : id === "bunka-sleeve-B" ? "Ⓑ" : "Ⓐ"; }
  // 소매 라인 배타 해제: 지정한 라인만 남기고 나머지를 끈다(geometry.sleeve 는 적용한 쪽이 이미 덮어씀).
  function clearOtherSleeveLines(project, keep) {
    if (keep !== "A" && window.sleeveAApply) window.sleeveAApply.clear(project);
    if (keep !== "B" && window.sleeveBApply) window.sleeveBApply.clear(project);
    if (keep !== "C" && window.sleeveCApply) window.sleeveCApply.clear(project);
    if (keep !== "D" && window.sleeveDApply) window.sleeveDApply.clear(project);
    if (keep !== "E" && window.sleeveEApply) window.sleeveEApply.clear(project);
    if (keep !== "F" && window.sleeveFApply) window.sleeveFApply.clear(project);
    if (keep !== "G" && window.sleeveGApply) window.sleeveGApply.clear(project);
    if (keep !== "H" && window.sleeveHApply) window.sleeveHApply.clear(project);
    if (keep !== "I" && window.sleeveIApply) window.sleeveIApply.clear(project);
    if (keep !== "J" && window.sleeveJApply) window.sleeveJApply.clear(project);
    if (keep !== "K" && window.sleeveKApply) window.sleeveKApply.clear(project);
    if (keep !== "L" && window.sleeveLApply) window.sleeveLApply.clear(project);
    if (keep !== "M" && window.sleeveMApply) window.sleeveMApply.clear(project);
    if (keep !== "N" && window.sleeveNApply) window.sleeveNApply.clear(project);
    if (keep !== "O" && window.sleeveOApply) window.sleeveOApply.clear(project);
    if (keep !== "P" && window.sleevePApply) window.sleevePApply.clear(project);
    if (keep !== "Q" && window.sleeveQApply) window.sleeveQApply.clear(project);
    if (keep !== "R" && window.sleeveRApply) window.sleeveRApply.clear(project);
    if (keep !== "S" && window.sleeveSApply) window.sleeveSApply.clear(project);
    if (keep !== "T" && window.sleeveTApply) window.sleeveTApply.clear(project);
    if (keep !== "U" && window.sleeveUApply) window.sleeveUApply.clear(project);
    if (keep !== "V" && window.sleeveVApply) window.sleeveVApply.clear(project);
    if (keep !== "W" && window.sleeveWApply) window.sleeveWApply.clear(project);
    if (keep !== "X" && window.sleeveXApply) window.sleeveXApply.clear(project);
    if (keep !== "Y" && window.sleeveYApply) window.sleeveYApply.clear(project);
    if (keep !== "Z" && window.sleeveZApply) window.sleeveZApply.clear(project);
  }
  function applySleeveI(project) {   // Ⓘ 적용 — 입력 = 소매길이 · 손바닥(Ⓗ 와 같은 입력칸 inpSleeveHPalm)
    const rejectI = (text, reason, pre) => {
      if (sleeveIOn(project)) { window.sleeveIApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveIOn(project) ? i18n.cat("", ["소매 Ⓘ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectI(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const palm = readPos("inpSleeveHPalm");
    if (!palm.valid) return rejectI(i18n.ko("err.ui.apply-sleeve-i-2", { why: palm.why }), "invalid-palm");
    const r = window.sleeveIApply.apply(project, { sleeveLengthCm: len.v, palmCircumferenceCm: palm.v });
    if (!r.ok) return rejectI(r.text, r.reason, sleeveIOn(project) ? "" : "소매 Ⓘ 적용 불가: ");
    clearOtherSleeveLines(project, "I");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-20", { len: fmtL(len.v), palm: fmtL(palm.v) }));
    return true;
  }
  function applySleeveJ(project) {   // Ⓙ 적용 — 입력 = 소매길이 · 손바닥(inpSleeveHPalm 공용) · 소매산 상승(inpSleeveRise, 기본 0.7 · 0 허용)
    const rejectJ = (text, reason, pre) => {
      if (sleeveJOn(project)) { window.sleeveJApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveJOn(project) ? i18n.cat("", ["소매 Ⓙ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectJ(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const palm = readPos("inpSleeveHPalm");
    if (!palm.valid) return rejectJ(i18n.ko("err.ui.apply-sleeve-i-2", { why: palm.why }), "invalid-palm");
    const re = document.getElementById("inpSleeveRise"), rraw = re ? String(re.value).trim() : "", rise = Number(rraw);
    if (rraw === "" || !isFinite(rise) || rise < 0) return rejectJ(i18n.ko("err.ui.apply-sleeve-j-1"), "invalid-rise");
    const r = window.sleeveJApply.apply(project, { sleeveLengthCm: len.v, palmCircumferenceCm: palm.v, riseCm: rise });
    if (!r.ok) return rejectJ(r.text, r.reason, sleeveJOn(project) ? "" : "소매 Ⓙ 적용 불가: ");
    clearOtherSleeveLines(project, "J");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-21", { len: fmtL(len.v), palm: fmtL(palm.v), rise: fmtL(rise) }));
    return true;
  }
  // Ⓣ 입력: 소매길이(공용 inpSleeveLength) + 설정값 11개(inpSleeveT_<key>, 기본값은 카탈로그 inputs). 빈 값·숫자 아님은 그 칸 이름과 함께 거부 · 범위는 엔진(clamp 없음).
  //   Ⓤ 도 같은 키 · 자기 칸(inpSleeveU_<key>, Ⓤ 책 기본값) — sym 으로 고른다.
  function readSleeveTInputs(sym) {
    sym = sym || "T";
    const rec = window.sleevePresets && window.sleevePresets.get("bunka-sleeve-" + sym), raw = {}, v = {};
    let bad = null;
    (rec ? rec.inputs : []).forEach(f => {
      const el = document.getElementById(f.key === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeve" + sym + "_" + f.key), t = el ? String(el.value).trim() : "", n = Number(t);
      raw[f.key] = el ? el.value : null;
      if (!bad && (t === "" || !isFinite(n))) bad = (t === "" ? i18n.ko("err.ui.read-sleeve-t-inputs-1", { label: window.sleevePresets.koLabel(f) }) : i18n.ko("err.ui.read-sleeve-t-inputs-2", { label: window.sleevePresets.koLabel(f) }));
      v[f.key] = n;
    });
    return { values: v, raw: raw, bad: bad };
  }
  function applySleeveT(project) {   // Ⓣ 적용 — 완료 몸판(Ⓐ 형상만)의 진동에 소매를 겹쳐 제도(앞 AH 다트 → 옆 · bodiceResult 무변경)
    const inp = readSleeveTInputs();
    const rejectT = (text, reason, unable) => {
      if (sleeveTOn(project)) { window.sleeveTApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      const view = i18n.lazy(() => window.sleeveTApply.viewText(text, reason));   // 화면 전용 — 저장 문구(text)는 그대로, 거부 사유는 정정된 표시 키로
      setSleeveNote(i18n.msg(sleeveTOn(project) ? "note.ui.sleeve-t-reject-blocked" : unable ? "note.ui.sleeve-t-reject-unable" : "note.ui.sleeve-t-reject-keep", { reason: view }));
      return false;
    };
    if (inp.bad) return rejectT(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveTApply.apply(project, inp.values);
    if (!r.ok) return rejectT(r.text, r.reason, !sleeveTOn(project));
    if (window.cutPrep && window.cutPrep.adoptSideDart) window.cutPrep.adoptSideDart(project);   // 새로 적용한 Ⓣ = 앞판 옆선 다트 새 재단 정리(예전에 저장한 파일은 재단 화면의 «적용»으로만 · master 확정 2026-12-16)
    clearOtherSleeveLines(project, "T");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-22", { len: fmtL(inp.values.sleeveLengthCm), capH: fmtL(r.state.meta.capHeight.cm) }));
    return true;
  }
  function applySleeveU(project) {   // Ⓤ 적용 — Ⓣ 와 같은 절차(P.51 «Ⓣ 와 같이») · 같은 몸판 Ⓐ 게이트 · bodiceResult 무변경
    const inp = readSleeveTInputs("U");
    const rejectU = (text, reason, pre) => {
      if (sleeveUOn(project)) { window.sleeveUApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveUOn(project) ? i18n.cat("", ["소매 Ⓤ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectU(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveUApply.apply(project, inp.values);
    if (!r.ok) return rejectU(r.text, r.reason, sleeveUOn(project) ? "" : "소매 Ⓤ 적용 불가: ");
    clearOtherSleeveLines(project, "U");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-23", { len: fmtL(inp.values.sleeveLengthCm), capH: fmtL(r.state.meta.capHeight.cm) }));
    return true;
  }
  function applySleeveV(project) {   // Ⓥ 적용 — 완료 몸판(Ⓐ 형상만)에 소매 달림선을 그려 몸판·소매를 함께 나눈다(두 장 소매 · bodiceResult 무변경)
    const inp = readSleeveTInputs("V");
    const rejectV = (text, reason, pre) => {
      if (sleeveVOn(project)) { window.sleeveVApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveVOn(project) ? i18n.cat("", ["소매 Ⓥ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectV(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveVApply.apply(project, inp.values);
    if (!r.ok) return rejectV(r.text, r.reason, sleeveVOn(project) ? "" : "소매 Ⓥ 적용 불가: ");
    clearOtherSleeveLines(project, "V");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-24", { len: fmtL(inp.values.sleeveLengthCm), capH: fmtL(r.state.meta.capHeight.cm) }));
    return true;
  }
  function applySleeveW(project) {   // Ⓦ 적용 — Ⓥ 와 같은 몸판 공정 + 한 장 소매(앞뒤 중심선 맞댐 · 어깨 다트 끝 = SP · bodiceResult 무변경)
    const inp = readSleeveTInputs("W");
    const rejectW = (text, reason, pre) => {
      if (sleeveWOn(project)) { window.sleeveWApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveWOn(project) ? i18n.cat("", ["소매 Ⓦ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectW(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveWApply.apply(project, inp.values);
    if (!r.ok) return rejectW(r.text, r.reason, sleeveWOn(project) ? "" : "소매 Ⓦ 적용 불가: ");
    clearOtherSleeveLines(project, "W");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-25", { len: fmtL(inp.values.sleeveLengthCm), capH: fmtL(r.state.meta.capHeight.cm) }));
    return true;
  }
  function applySleeveX(project) {   // Ⓧ 적용 — 완료 몸판(Ⓐ 형상만)에서 소매를 몸판에 이어 제도 + 별도 덧천(앞 AH 다트 → 목둘레 · bodiceResult 무변경)
    const inp = readSleeveTInputs("X");
    const rejectX = (text, reason, pre) => {
      if (sleeveXOn(project)) { window.sleeveXApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveXOn(project) ? i18n.cat("", ["소매 Ⓧ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectX(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveXApply.apply(project, inp.values);
    if (!r.ok) return rejectX(r.text, r.reason, sleeveXOn(project) ? "" : "소매 Ⓧ 적용 불가: ");
    clearOtherSleeveLines(project, "X");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-26", { len: fmtL(inp.values.sleeveLengthCm) }));
    return true;
  }
  function applySleeveY(project) {   // Ⓨ 적용 — 완료 몸판(Ⓐ 형상만)의 어깨를 연장해 몸판 일체형 짧은 소매(앞 AH 다트 → 옆 · 별도 소매 조각 없음 · bodiceResult 무변경)
    const inp = readSleeveTInputs("Y");
    const rejectY = (text, reason, pre) => {
      if (sleeveYOn(project)) { window.sleeveYApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveYOn(project) ? i18n.cat("", ["소매 Ⓨ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectY(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveYApply.apply(project, inp.values);
    if (!r.ok) return rejectY(r.text, r.reason, sleeveYOn(project) ? "" : "소매 Ⓨ 적용 불가: ");
    clearOtherSleeveLines(project, "Y");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-27", { len: fmtL(inp.values.sleeveLengthCm) }));
    return true;
  }
  function applySleeveZ(project) {   // Ⓩ 적용 — 완료 몸판(Ⓐ 형상만)의 어깨를 12 연장해 옆선으로 잇는 몸판 일체형 프렌치 슬리브(앞 AH 다트 → 옆 · 별도 소매 조각 없음 · bodiceResult 무변경)
    const inp = readSleeveTInputs("Z");
    const rejectZ = (text, reason, pre) => {
      if (sleeveZOn(project)) { window.sleeveZApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveZOn(project) ? i18n.cat("", ["소매 Ⓩ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectZ(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveZApply.apply(project, inp.values);
    if (!r.ok) return rejectZ(r.text, r.reason, sleeveZOn(project) ? "" : "소매 Ⓩ 적용 불가: ");
    clearOtherSleeveLines(project, "Z");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-28", { len: fmtL(inp.values.sleeveLengthCm) }));
    return true;
  }
  // Ⓠ 입력칸: 소매산 높이 비율(inpSleeveQRatio, 기본 1/4 = 0.25 · 1/4 ~ 3/4). 범위·빈 값·숫자 아님은 엔진·여기서 사유와 함께 거부(clamp 없음).
  function applySleeveQ(project) {   // Ⓠ 적용 — 입력 = 높이 비율 하나(기장 입력 없음)
    const rejectQ = (text, reason, pre) => {
      const raw = { heightRatio: (document.getElementById("inpSleeveQRatio") || {}).value };   // 거부된 입력 원문
      if (sleeveQOn(project)) { window.sleeveQApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveQOn(project) ? i18n.cat("", ["소매 Ⓠ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const el = document.getElementById("inpSleeveQRatio"), raw = el ? String(el.value).trim() : "", v = Number(raw);
    if (raw === "" || !isFinite(v)) return rejectQ(raw === "" ? i18n.ko("err.ui.apply-sleeve-q-1") : i18n.ko("err.ui.apply-sleeve-q-2"), "invalid-height-ratio");
    const r = window.sleeveQApply.apply(project, { heightRatio: v });
    if (!r.ok) return rejectQ(r.text, r.reason, sleeveQOn(project) ? "" : "소매 Ⓠ 적용 불가: ");
    clearOtherSleeveLines(project, "Q");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-29", { ratio: v }));
    return true;
  }
  // Ⓡ 입력칸: 책 수치 설정값 10개(inpSleeveR_<key>, 기본값은 카탈로그 inputs). 빈 값·숫자 아님은 그 칸 이름과 함께 거부 · 범위는 엔진이 판정(clamp·대체 없음).
  function readSleeveRInputs() {
    const rec = window.sleevePresets && window.sleevePresets.get("bunka-sleeve-R"), raw = {}, v = {};
    let bad = null;
    (rec ? rec.inputs : []).forEach(f => {
      const el = document.getElementById("inpSleeveR_" + f.key), t = el ? String(el.value).trim() : "", n = Number(t);
      raw[f.key] = el ? el.value : null;
      if (!bad && (t === "" || !isFinite(n))) bad = (t === "" ? i18n.ko("err.ui.read-sleeve-t-inputs-1", { label: window.sleevePresets.koLabel(f) }) : i18n.ko("err.ui.read-sleeve-t-inputs-2", { label: window.sleevePresets.koLabel(f) }));
      v[f.key] = n;
    });
    return { values: v, raw: raw, bad: bad };
  }
  // Ⓢ 입력: Ⓡ 설정값 10개(같은 rowSleeveR 칸) + Ⓢ 2개(inpSleeveS_<key>). 빈 값·숫자 아님은 그 칸 이름과 함께 거부 · 범위는 엔진(clamp 없음).
  function readSleeveSInputs() {
    const r = readSleeveRInputs(), rec = window.sleevePresets && window.sleevePresets.get("bunka-sleeve-S"), raw = Object.assign({}, r.raw), v = Object.assign({}, r.values);
    let bad = r.bad;
    (rec ? rec.inputs : []).forEach(f => {
      const el = document.getElementById("inpSleeveS_" + f.key), t = el ? String(el.value).trim() : "", n = Number(t);
      raw[f.key] = el ? el.value : null;
      if (!bad && (t === "" || !isFinite(n))) bad = (t === "" ? i18n.ko("err.ui.read-sleeve-t-inputs-1", { label: window.sleevePresets.koLabel(f) }) : i18n.ko("err.ui.read-sleeve-t-inputs-2", { label: window.sleevePresets.koLabel(f) }));
      v[f.key] = n;
    });
    return { values: v, raw: raw, bad: bad };
  }
  function applySleeveS(project) {   // Ⓢ 적용 — 같은 완료 몸판(Ⓐ 형상만)에서 Ⓡ 를 읽기 전용으로 다시 제도 → 중심 평행 개더 띠(bodiceResult·working.sleeveR 무변경)
    const inp = readSleeveSInputs();
    const rejectS = (text, reason, pre) => {
      if (sleeveSOn(project)) { window.sleeveSApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveSOn(project) ? i18n.cat("", ["소매 Ⓢ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    if (inp.bad) return rejectS(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveSApply.apply(project, inp.values);
    if (!r.ok) return rejectS(r.text, r.reason, sleeveSOn(project) ? "" : "소매 Ⓢ 적용 불가: ");
    clearOtherSleeveLines(project, "S");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-30", { spread: fmtL(inp.values.spreadCm) }));
    return true;
  }
  function applySleeveR(project) {   // Ⓡ 적용 — 완료 몸판(Ⓐ 형상만)에서 몸판·소매를 함께 제도(bodiceResult 무변경)
    const inp = readSleeveRInputs();
    const rejectR = (text, reason, pre) => {
      if (sleeveROn(project)) { window.sleeveRApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: inp.raw }); syncSleeveLineUI(project); }
      setSleeveNote(i18n.msg(sleeveROn(project) ? "note.ui.sleeve-reject-blocked" : pre ? "note.ui.sleeve-reject-unable" : "note.ui.sleeve-reject-keep", { sym: "Ⓡ", reason: i18n.saved(text) }));   // 화면 전용 공용 키 — ko 바이트는 이전 문구 그대로
      return false;
    };
    if (inp.bad) return rejectR(i18n.ko("err.ui.apply-sleeve-t-1", { bad: inp.bad }), "invalid-input");
    const r = window.sleeveRApply.apply(project, inp.values);
    if (!r.ok) return rejectR(r.text, r.reason, !sleeveROn(project));
    clearOtherSleeveLines(project, "R");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-31", { elbow: fmtL(inp.values.elbowGirthCm) }));
    return true;
  }
  // Ⓟ 입력칸: 플레어 계수(inpSleevePFlare, 책 기본 0.7 — 수정 가능). 빈 값·0 이하는 거부(값을 고쳐 쓰지 않는다).
  function applySleeveP(project) {   // Ⓟ 적용 — 입력 = 소매길이(기본 20) + 플레어 계수. 범위 밖이면 사유를 내고 멈춘다(clamp·대체 없음).
    const rejectP = (text, reason, pre) => {
      const raw = { sleeveLength: (document.getElementById("inpSleeveLength") || {}).value, flareRatio: (document.getElementById("inpSleevePFlare") || {}).value };   // 거부된 입력 원문
      if (sleevePOn(project)) { window.sleevePApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleevePOn(project) ? i18n.cat("", ["소매 Ⓟ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectP(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const k = readPos("inpSleevePFlare");
    if (!k.valid) return rejectP(i18n.ko("err.ui.apply-sleeve-p-1", { why: k.why }), "invalid-flare-ratio");
    const r = window.sleevePApply.apply(project, { sleeveLengthCm: len.v, flareRatio: k.v });
    if (!r.ok) return rejectP(r.text, r.reason, sleevePOn(project) ? "" : "소매 Ⓟ 적용 불가: ");
    clearOtherSleeveLines(project, "P");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-32", { len: fmtL(len.v), k: k.v }));
    return true;
  }
  // Ⓞ 입력칸(책 기본 설정값 — 수정 가능): 안쪽 절개(중심에서 좌우 각) · 절개 간격(안쪽 → 바깥) · 벌림(틈마다) · 소맷부리 박기 끝. 빈 값·0 이하는 거부(값을 고쳐 쓰지 않는다).
  const SLEEVE_O_FIELDS = [["innerOffsetCm", "inpSleeveOInner", "안쪽 절개"], ["cutSpacingCm", "inpSleeveOSpacing", "절개 간격"], ["spreadCm", "inpSleeveOSpread", "벌림"], ["stitchEndCm", "inpSleeveOStitch", "박기 끝"]];
  function applySleeveO(project) {   // Ⓞ 적용 — 입력 = 소매길이(기본 20) + SLEEVE_O_FIELDS. 범위 밖이면 사유를 내고 멈춘다(clamp·대체 없음).
    const rejectO = (text, reason, pre) => {
      const raw = { sleeveLength: (document.getElementById("inpSleeveLength") || {}).value };   // 거부된 입력 원문(패널 갱신이 덮어쓰기 전)
      SLEEVE_O_FIELDS.forEach(f => { raw[f[0]] = (document.getElementById(f[1]) || {}).value; });
      if (sleeveOOn(project)) { window.sleeveOApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveOOn(project) ? i18n.cat("", ["소매 Ⓞ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectO(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const p = { sleeveLengthCm: len.v };
    for (const f of SLEEVE_O_FIELDS) {
      const v = readPos(f[1]);
      if (!v.valid) return rejectO(i18n.ko("err.ui.apply-sleeve-o-1", { f: f[2], why: v.why }), "invalid-input");
      p[f[0]] = v.v;
    }
    const r = window.sleeveOApply.apply(project, p);
    if (!r.ok) return rejectO(r.text, r.reason, sleeveOOn(project) ? "" : "소매 Ⓞ 적용 불가: ");
    clearOtherSleeveLines(project, "O");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-33", { len: fmtL(len.v), inner: fmtL(p.innerOffsetCm), spacing: fmtL(p.cutSpacingCm), spread: fmtL(p.spreadCm), stitch: fmtL(p.stitchEndCm) }));
    return true;
  }
  // Ⓝ 입력칸(책 기본 설정값 — 수정 가능): 절개 위치(중심선 좌우 각) · 가운데 벌림 · 양옆 벌림(각) · 박기 끝(소맷부리에서). 빈 값·0 이하는 거부(값을 고쳐 쓰지 않는다).
  const SLEEVE_N_FIELDS = [["cutOffsetCm", "inpSleeveNCut", "절개 위치"], ["centerTuckCm", "inpSleeveNCenter", "가운데 벌림"], ["sideTuckCm", "inpSleeveNSide", "양옆 벌림"], ["stitchEndCm", "inpSleeveNStitch", "박기 끝"]];
  function applySleeveN(project) {   // Ⓝ 적용 — 입력 = 소매길이(기본 20) + SLEEVE_N_FIELDS. 범위 밖이면 사유를 내고 멈춘다(clamp·대체 없음).
    const rejectN = (text, reason, pre) => {
      const raw = { sleeveLength: (document.getElementById("inpSleeveLength") || {}).value };   // 거부된 입력 원문(패널 갱신이 덮어쓰기 전)
      SLEEVE_N_FIELDS.forEach(f => { raw[f[0]] = (document.getElementById(f[1]) || {}).value; });
      if (sleeveNOn(project)) { window.sleeveNApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveNOn(project) ? i18n.cat("", ["소매 Ⓝ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectN(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const p = { sleeveLengthCm: len.v };
    for (const f of SLEEVE_N_FIELDS) {
      const v = readPos(f[1]);
      if (!v.valid) return rejectN(i18n.ko("err.ui.apply-sleeve-o-1", { f: f[2], why: v.why }), "invalid-input");
      p[f[0]] = v.v;
    }
    const r = window.sleeveNApply.apply(project, p);
    if (!r.ok) return rejectN(r.text, r.reason, sleeveNOn(project) ? "" : "소매 Ⓝ 적용 불가: ");
    clearOtherSleeveLines(project, "N");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-34", { len: fmtL(len.v), cut: fmtL(p.cutOffsetCm), center: fmtL(p.centerTuckCm), side: fmtL(p.sideTuckCm), stitch: fmtL(p.stitchEndCm) }));
    return true;
  }
  function applySleeveM(project) {   // Ⓜ 적용 — 입력 = 소매길이(기본 20) · 위팔 둘레(inpSleeveUpperArm, 기본 26) · 소매산 상승(inpSleeveRise, 기본 0.5 · 0 허용). 값을 고쳐 쓰지 않는다.
    const rejectM = (text, reason, pre) => {
      const raw = { sleeveLength: (document.getElementById("inpSleeveLength") || {}).value, upperArm: (document.getElementById("inpSleeveUpperArm") || {}).value, rise: (document.getElementById("inpSleeveRise") || {}).value };   // 거부된 입력 원문
      if (sleeveMOn(project)) { window.sleeveMApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveMOn(project) ? i18n.cat("", ["소매 Ⓜ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectM(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const arm = readPos("inpSleeveUpperArm");
    if (!arm.valid) return rejectM(i18n.ko("err.ui.apply-sleeve-m-1", { why: arm.why }), "invalid-upper-arm");
    const re = document.getElementById("inpSleeveRise"), rraw = re ? String(re.value).trim() : "", rise = Number(rraw);
    if (rraw === "" || !isFinite(rise) || rise < 0) return rejectM(i18n.ko("err.ui.apply-sleeve-j-1"), "invalid-rise");
    const r = window.sleeveMApply.apply(project, { sleeveLengthCm: len.v, upperArmCm: arm.v, riseCm: rise });
    if (!r.ok) return rejectM(r.text, r.reason, sleeveMOn(project) ? "" : "소매 Ⓜ 적용 불가: ");
    clearOtherSleeveLines(project, "M");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-35", { len: fmtL(len.v), arm: fmtL(arm.v), rise: fmtL(rise) }));
    return true;
  }
  function applySleeveL(project) {   // Ⓛ 적용 — 입력 = 소매길이(기본 20 · SP → 출발 밑단) · 위팔 둘레(inpSleeveUpperArm, 기본 26). 값을 고쳐 쓰지 않는다(범위 밖이면 사유를 내고 멈춤).
    const rejectL = (text, reason, pre) => {
      const raw = { sleeveLength: (document.getElementById("inpSleeveLength") || {}).value, upperArm: (document.getElementById("inpSleeveUpperArm") || {}).value };   // 거부된 입력 원문(패널 갱신이 덮어쓰기 전)
      if (sleeveLOn(project)) { window.sleeveLApply.reject(project, { reason: reason || "invalid-input", text: text, attemptedInputs: raw }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveLOn(project) ? i18n.cat("", ["소매 Ⓛ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectL(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const arm = readPos("inpSleeveUpperArm");
    if (!arm.valid) return rejectL(i18n.ko("err.ui.apply-sleeve-m-1", { why: arm.why }), "invalid-upper-arm");
    const r = window.sleeveLApply.apply(project, { sleeveLengthCm: len.v, upperArmCm: arm.v });
    if (!r.ok) return rejectL(r.text, r.reason, sleeveLOn(project) ? "" : "소매 Ⓛ 적용 불가: ");
    clearOtherSleeveLines(project, "L");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-36", { len: fmtL(len.v), arm: fmtL(arm.v) }));
    return true;
  }
  // 선택한 세부 제도가 소매길이 기본값을 가지면(반소매 Ⓛ = 20) 그 선택을 한 순간 입력칸에 넣는다(화면에 보이는 값 — 수정 가능). 사용자가 고친 값은 건드리지 않고,
  //   기본값이 없는 제도로 옮기면 넣기 전 값으로 되돌린다(입력칸이 아직 그 기본값 그대로일 때만).
  //   Ⓜ: 소매산 상승도 같은 방식 — 기본값이 다른 제도(Ⓙ·Ⓚ 0.7 ↔ Ⓜ 0.5)로 옮길 때만 입력칸을 그 제도의 기본값으로 바꾼다(같은 기본값 사이에서는 사용자가 고친 값 유지).
  let sleeveLenAuto = null;   // { value: 넣은 기본값, prev: 그 전 입력칸 값 }
  let sleeveRiseAuto = null;  // 상승 입력칸의 같은 기록
  function applySleeveLengthDefault() {
    if (!window.sleevePresets) return;
    const fid = selectedSleeveFamilyId();
    const rr = fid !== SLEEVE_BASE ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
    const rec = rr && rr.ok ? window.sleevePresets.get(rr.presetId) : null;
    const step = (key, id, auto) => {
      const el = document.getElementById(id); if (!el) return auto;
      const inp = rec ? rec.inputs.filter(i => i.key === key)[0] : null;
      const def = inp && typeof inp.defaultValue === "number" ? inp.defaultValue : null;
      if (def !== null) {
        if (!auto || auto.value !== def) { auto = { value: def, prev: auto ? auto.prev : el.value }; el.value = String(def); }
      } else if (auto) {
        if (Number(el.value) === auto.value) el.value = auto.prev;
        auto = null;
      }
      return auto;
    };
    sleeveLenAuto = step("sleeveLengthCm", "inpSleeveLength", sleeveLenAuto);
    sleeveRiseAuto = step("riseCm", "inpSleeveRise", sleeveRiseAuto);
  }
  function applySleeveK(project) {   // Ⓚ 적용 — 입력 = 소매길이 · 손바닥(inpSleeveHPalm 공용) · 소매산 상승(inpSleeveRise, 기본 0.7 · 0 허용)
    const rejectK = (text, reason, pre) => {
      if (sleeveKOn(project)) { window.sleeveKApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveKOn(project) ? i18n.cat("", ["소매 Ⓚ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectK(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const palm = readPos("inpSleeveHPalm");
    if (!palm.valid) return rejectK(i18n.ko("err.ui.apply-sleeve-i-2", { why: palm.why }), "invalid-palm");
    const re = document.getElementById("inpSleeveRise"), rraw = re ? String(re.value).trim() : "", rise = Number(rraw);
    if (rraw === "" || !isFinite(rise) || rise < 0) return rejectK(i18n.ko("err.ui.apply-sleeve-j-1"), "invalid-rise");
    const r = window.sleeveKApply.apply(project, { sleeveLengthCm: len.v, palmCircumferenceCm: palm.v, riseCm: rise });
    if (!r.ok) return rejectK(r.text, r.reason, sleeveKOn(project) ? "" : "소매 Ⓚ 적용 불가: ");
    clearOtherSleeveLines(project, "K");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-37", { len: fmtL(len.v), palm: fmtL(palm.v), rise: fmtL(rise) }));
    return true;
  }
  // Ⓗ 입력(김님 확정 기본값, 모두 수정 가능): 손바닥 둘레(기본 21) · ★ 가운데 내림(기본 3.5). 빈 값·0 이하는 거부(기본값으로 바꾸지 않는다). 상한은 엔진 기하 가드.
  function readPos(id) {
    const el = document.getElementById(id), raw = el ? String(el.value).trim() : "";
    if (raw === "") return { v: null, valid: false, why: i18n.ko("err.ui.read-pos-1") };
    const v = Number(raw);
    return { v: v, valid: isFinite(v) && v > 0, why: i18n.ko("err.ui.read-pos-2") };
  }
  function applySleeveH(project) {
    const rejectH = (text, reason, pre) => {
      if (sleeveHOn(project)) { window.sleeveHApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveHOn(project) ? i18n.cat("", ["소매 Ⓗ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectH(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const el = readElbow();
    if (!el.valid) return rejectH(i18n.ko("err.ui.apply-sleeve-h-1", { why: el.why }), "invalid-elbow-length");
    const palm = readPos("inpSleeveHPalm");
    if (!palm.valid) return rejectH(i18n.ko("err.ui.apply-sleeve-i-2", { why: palm.why }), "invalid-palm");
    const drop = readPos("inpSleeveDrop");
    if (!drop.valid) return rejectH(i18n.ko("err.ui.apply-sleeve-h-2", { why: drop.why }), "invalid-drop");
    const h = window.sleeveHApply.apply(project, { sleeveLengthCm: len.v, elbowLengthCm: el.v, palmCircumferenceCm: palm.v, dropCm: drop.v });
    if (!h.ok) return rejectH(h.text, h.reason, sleeveHOn(project) ? "" : "소매 Ⓗ 적용 불가: ");
    clearOtherSleeveLines(project, "H");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-38", { len: fmtL(len.v), el: fmtL(el.v), palm: fmtL(palm.v), star: fmtL(drop.v) }));
    return true;
  }
  // ★(Ⓖ 입력, 가운데 상승): 빈 값·0 이하는 거부. 상한은 책 규칙이 아니라 엔진 기하 가드가 판정한다.
  function readStar() {
    const el = document.getElementById("inpSleeveStar"), raw = el ? String(el.value).trim() : "";
    if (raw === "") return { v: null, valid: false, why: i18n.ko("err.ui.read-pos-1") };
    const v = Number(raw);
    return { v: v, valid: isFinite(v) && v > 0, why: i18n.ko("err.ui.read-pos-2") };
  }
  // Ⓖ 적용 — Ⓕ 와 같은 결 + ★. 턱 분량은 Ⓖ 에서 2cm 이하(책 본문).
  function applySleeveG(project) {
    const rejectG = (text, reason, pre) => {
      if (sleeveGOn(project)) { window.sleeveGApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveGOn(project) ? i18n.cat("", ["소매 Ⓖ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectG(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const tk = readTuck();
    if (!tk.valid || tk.v > 2) return rejectG(i18n.ko("err.ui.apply-sleeve-g-1"), "invalid-tuck");
    const st = readStar();
    if (!st.valid) return rejectG(i18n.ko("err.ui.apply-sleeve-g-2", { why: st.why }), "invalid-star");
    const g = window.sleeveGApply.apply(project, { sleeveLengthCm: len.v, tuckCm: tk.v, starCm: st.v });
    if (!g.ok) return rejectG(g.text, g.reason, sleeveGOn(project) ? "" : "소매 Ⓖ 적용 불가: ");
    clearOtherSleeveLines(project, "G");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-39", { len: fmtL(len.v), tuck: fmtL(tk.v), star: fmtL(st.v) }));
    return true;
  }
  // 턱 분량(Ⓕ 입력, 각 턱): 빈 값·0 이하·3 초과는 거부(기본값으로 바꾸지 않는다). 책: 1곳 3cm 가 최대, 도해 1.5.
  function readTuck() {
    const el = document.getElementById("inpSleeveTuck"), raw = el ? String(el.value).trim() : "";
    if (raw === "") return { v: null, valid: false, why: i18n.ko("err.ui.read-pos-1") };
    const v = Number(raw);
    return { v: v, valid: isFinite(v) && v > 0 && v <= 3, why: i18n.ko("err.ui.read-tuck-1") };
  }
  // Ⓕ 적용 — Ⓔ 와 같은 결 + 턱 분량.
  function applySleeveF(project) {
    const rejectF = (text, reason, pre) => {
      if (sleeveFOn(project)) { window.sleeveFApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveFOn(project) ? i18n.cat("", ["소매 Ⓕ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectF(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const tk = readTuck();
    if (!tk.valid) return rejectF(i18n.ko("err.ui.apply-sleeve-f-1", { why: tk.why }), "invalid-tuck");
    const f = window.sleeveFApply.apply(project, { sleeveLengthCm: len.v, tuckCm: tk.v });
    if (!f.ok) return rejectF(f.text, f.reason, sleeveFOn(project) ? "" : "소매 Ⓕ 적용 불가: ");
    clearOtherSleeveLines(project, "F");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-40", { len: fmtL(len.v), tuck: fmtL(tk.v) }));
    return true;
  }
  // Ⓔ 적용 — Ⓓ 와 같은 결(입력 = 소매길이만).
  function applySleeveE(project) {
    const rejectE = (text, reason, pre) => {
      if (sleeveEOn(project)) { window.sleeveEApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveEOn(project) ? i18n.cat("", ["소매 Ⓔ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectE(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const e = window.sleeveEApply.apply(project, { sleeveLengthCm: len.v });
    if (!e.ok) return rejectE(e.text, e.reason, sleeveEOn(project) ? "" : "소매 Ⓔ 적용 불가: ");
    clearOtherSleeveLines(project, "E");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-41", { len: fmtL(len.v) }));
    return true;
  }
  // Ⓓ 적용(라인 적용·«소매 적용»/Enter 공용). 성공 시 다른 라인 해제. 실패하면 이전 소매 유지 — Ⓓ 가 이미 켜져 있으면 차단 표시.
  function applySleeveD(project) {
    const rejectD = (text, reason, pre) => {
      if (sleeveDOn(project)) { window.sleeveDApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveDOn(project) ? i18n.cat("", ["소매 Ⓓ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectD(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const d = window.sleeveDApply.apply(project, { sleeveLengthCm: len.v });
    if (!d.ok) return rejectD(d.text, d.reason, sleeveDOn(project) ? "" : "소매 Ⓓ 적용 불가: ");
    clearOtherSleeveLines(project, "D");
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-42", { len: fmtL(len.v) }));
    return true;
  }
  // 팔꿈치 길이 EL(Ⓒ 입력): 빈 값·0 이하·범위 밖은 거부(기본값으로 바꾸지 않는다). 엔진 지원 범위(EL 아래 길이·아랫점 위치 등)는 엔진이 다시 검증한다.
  function readElbow() {
    const el = document.getElementById("inpSleeveElbow"), raw = el ? String(el.value).trim() : "";
    if (raw === "") return { v: null, valid: false, why: i18n.ko("err.ui.read-pos-1") };
    const v = Number(raw);
    return { v: v, valid: isFinite(v) && v >= 10 && v <= 60, why: i18n.ko("err.ui.read-elbow-1") };
  }
  // Ⓐ 의 팔꿈치선 EL(선택 · 표시선): 빈 값 = EL 안 그림 · 값이 있으면 10–60 범위만 받는다(기본 31.4 = 입력칸 초깃값). 본체 길이 안에 안 들어가면(짧은 소매) sleeveAApply 가 EL 만 뺀다.
  function readElbowA() {
    const el = document.getElementById("inpSleeveElbow"), raw = el ? String(el.value).trim() : "";
    if (raw === "") return { v: undefined, valid: true };
    return readElbow();
  }
  // Ⓒ 적용(라인 적용·«소매 적용»/Enter 공용). 성공 시 다른 라인 상태를 해제하고 true. 실패하면 이전 소매 유지 — 단 Ⓒ 가 이미 켜져 있으면 차단 표시(이전 형상을 현재 입력의 결과로 쓰지 않는다).
  function applySleeveC(project) {
    const rejectC = (text, reason, pre) => {
      if (sleeveCOn(project)) { window.sleeveCApply.reject(project, { reason: reason || "invalid-input", text: text }); syncSleeveLineUI(project); }
      setSleeveNote(sleeveCOn(project) ? i18n.cat("", ["소매 Ⓒ 차단: ", i18n.saved(text), " · 완료 불가"]) : i18n.cat("", [pre || "", i18n.saved(text), " · 이전 소매 유지"]));
      return false;
    };
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) return rejectC(i18n.ko("err.ui.apply-sleeve-i-1"), "invalid-sleeve-length");
    const el = readElbow();
    if (!el.valid) return rejectC(i18n.ko("err.ui.apply-sleeve-h-1", { why: el.why }), "invalid-elbow-length");
    const c = window.sleeveCApply.apply(project, { sleeveLengthCm: len.v, elbowLengthCm: el.v });
    if (!c.ok) return rejectC(c.text, c.reason, sleeveCOn(project) ? "" : "소매 Ⓒ 적용 불가: ");
    clearOtherSleeveLines(project, "C");   // 기본/Ⓐ/Ⓑ/Ⓒ 배타 — geometry.sleeve 는 Ⓒ 가 이미 덮어씀
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-43", { len: fmtL(len.v), el: fmtL(el.v) }));
    return true;
  }
  // 손바닥 둘레(Ⓑ 선택 입력): 비면 null(기본 커프 W×3/4). 값이 있으면 10–40cm. 검증 후 엔진이 경고만 낸다(자동 보정 없음).
  function readPalm() {
    const el = document.getElementById("inpSleevePalm"), raw = el ? String(el.value).trim() : "";
    if (raw === "") return { v: null, valid: true };
    const v = Number(raw);
    return { v: v, valid: isFinite(v) && v >= 10 && v <= 40 };
  }
  // Ⓑ 적용(라인 적용·«소매 적용»/Enter 공용). 성공 시 Ⓐ 상태를 해제하고 true. 실패하면 이전 소매 유지.
  function applySleeveB(project) {
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-1")); return false; }
    const palm = readPalm();
    if (!palm.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-2")); return false; }
    const b = window.sleeveBApply.apply(project, { sleeveLengthCm: len.v, palmCircumferenceCm: palm.v });
    if (!b.ok) { setSleeveNote(i18n.msg("note.ui.sleeve-blocked-2", { sym: "Ⓑ", reason: i18n.saved(b.text) })); return false; }
    clearOtherSleeveLines(project, "B");   // 기본/Ⓐ/Ⓑ/Ⓒ 배타 — geometry.sleeve 는 Ⓑ 가 이미 덮어씀
    relayoutSleeve();
    if (typeof render === "function") render();
    const warn = b.state.warnings.indexOf("hem-below-palm-allowance") >= 0;
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-" + (palm.v === null ? (warn ? "74" : "73") : (warn ? "76" : "75")), { len: fmtL(len.v), palm: palm.v }));
    return true;
  }
  function selectedSleeveFamilyId() { const s = document.getElementById("selSleeveFamily"); return s ? s.value : SLEEVE_BASE; }
  function selectedSleeveVariantId() { const s = document.getElementById("selSleevePreset"); return s ? s.value : ""; }
  function rebuildSleeveFamilyOptions() {
    const sel = document.getElementById("selSleeveFamily"); if (!sel || !window.sleevePresets) return;
    if (sel.options.length) return;                       // 한 번만 만든다(innerHTML 재생성 금지 원칙)
    const base = document.createElement("option"); base.value = SLEEVE_BASE; base.textContent = i18n.t("note.ui.sleeve-family-base"); sel.appendChild(base);   // 글자만 번역(값·선택 동작 그대로) — 언어 전환은 redrawPresetTexts
    const SPx = window.sleevePresets, fopts = SPx.familyOptions(), fnames = presetDisplayLabels(fopts, id => { const f = SPx.family(id); return f ? f.label : null; });
    fopts.forEach((o, i) => {
      const el = document.createElement("option");
      el.value = o.value; el.textContent = fnames[i] + (o.available ? "" : " · " + i18n.t("note.ui.pending-short")); el.disabled = !o.available;
      sel.appendChild(el);
    });
    sel.value = SLEEVE_BASE;
  }
  function rebuildSleeveVariantOptions() {
    const sel = document.getElementById("selSleevePreset"); if (!sel || !window.sleevePresets) return;
    const fid = selectedSleeveFamilyId();
    const opts = fid === SLEEVE_BASE ? [{ value: "", label: "소매길이·부리·옆선·소매산 입력으로 파생", available: true }] : window.sleevePresets.variantOptions(fid);
    const names = presetDisplayLabels(opts);
    const keep = sel.value;
    sel.replaceChildren.apply(sel, opts.map((o, i) => {
      const el = document.createElement("option");
      el.value = o.value; el.textContent = names[i] + (o.available ? "" : " · " + i18n.t("note.ui.pending-short")); el.disabled = !o.available;
      return el;
    }));
    const found = opts.some(o => o.value === keep);
    const first = opts.filter(o => o.available)[0] || opts[0];
    sel.value = found ? keep : (first ? first.value : "");
  }
  function sleeveLineNote() {
    const el = document.getElementById("designSleeveLineNote"); if (!el || !window.sleevePresets) return;
    const SP = window.sleevePresets, fid = selectedSleeveFamilyId(), vid = selectedSleeveVariantId();
    if (fid === SLEEVE_BASE) { el.setAttribute("data-ok", "1"); el.textContent = i18n.t("note.ui.sleeve-line-base"); return; }
    const t = SP.displayTitle(fid, vid), v = SP.variant(fid, vid), parts = [];
    el.setAttribute("data-ok", (v && v.availability !== "available") ? "0" : "1");   // "0" = 막힌 사유(화면에 남긴다)
    if (t) parts.push(t.familyLabel + (v ? " · " + presetDisplayName(v.label) : ""));   // 표식·교재 페이지는 화면에서 숨김(메타는 유지)
    if (v && v.availability !== "available") { if (v.blockedBy) parts.push(i18n.t("note.ui.line-blocked", { v: v.blockedBy })); }   // «준비 중» 으로 뭉개지 않는다
    else { const f = SP.family(fid); if (f && f.familyNote) parts.push(f.familyNote); }
    el.textContent = (parts.length && !(v && v.availability !== "available") ? i18n.t("note.ui.sleeve-line-prefix") : "") + parts.join(" · ");
  }
  // Ⓐ 확인 정보(패턴명·소매산·소매폭·AH·목표/실제 이세). Ⓐ 가 꺼져 있으면 숨긴다.
  function renderSleeveAInfo(project) {
    const el = document.getElementById("designSleeveAInfo"); if (!el) return;
    const api = sleeveZOn(project) ? window.sleeveZApply : sleeveYOn(project) ? window.sleeveYApply : sleeveXOn(project) ? window.sleeveXApply : sleeveVOn(project) ? window.sleeveVApply : sleeveWOn(project) ? window.sleeveWApply : sleeveUOn(project) ? window.sleeveUApply : sleeveTOn(project) ? window.sleeveTApply : sleeveSOn(project) ? window.sleeveSApply : sleeveROn(project) ? window.sleeveRApply : sleeveQOn(project) ? window.sleeveQApply : sleevePOn(project) ? window.sleevePApply : sleeveOOn(project) ? window.sleeveOApply : sleeveNOn(project) ? window.sleeveNApply : sleeveMOn(project) ? window.sleeveMApply : sleeveLOn(project) ? window.sleeveLApply : sleeveKOn(project) ? window.sleeveKApply : sleeveJOn(project) ? window.sleeveJApply : sleeveIOn(project) ? window.sleeveIApply : sleeveHOn(project) ? window.sleeveHApply : sleeveGOn(project) ? window.sleeveGApply : sleeveFOn(project) ? window.sleeveFApply : sleeveEOn(project) ? window.sleeveEApply : sleeveDOn(project) ? window.sleeveDApply : sleeveCOn(project) ? window.sleeveCApply : sleeveBOn(project) ? window.sleeveBApply : window.sleeveAApply;
    let lines = (project && api) ? api.infoLines(project) : [];
    // 수동 외곽 수정(2026-11-06): 위 줄은 프리셋 제도 기록(수정 전 계산값) — 현재 형상 실측과 구분해 표시한다.
    const SOE = window.sleeveOutlineEdit;
    if (project && SOE && SOE.isActive(project) && lines.length) lines = ["제도 기록(수정 전 프리셋 계산값 · 현재 형상 아님)"].concat(lines.map(t => "  " + t));
    el.hidden = lines.length === 0;
    el.setAttribute("data-blocked", project && api && api.isBlocked(project) ? "1" : "0");
    el.replaceChildren.apply(el, lines.map(t => { const d = document.createElement("div"); d.textContent = t; return d; }));
  }
  i18n.onChange(() => renderSleeveAInfo(designProjectNow()));   // 언어를 바꾸면 정보 줄을 바로 다시 그린다(읽기 전용)
  function syncSleeveLineUI(project) {
    project = project || designProjectNow();
    rebuildSleeveFamilyOptions(); rebuildSleeveVariantOptions();
    sleeveLineNote(); renderSleeveAInfo(project); syncSleeveApplyTarget(project);
    const btn = document.getElementById("btnApplySleevePreset"); if (!btn) return;
    const fid = selectedSleeveFamilyId();
    let ok = false;
    if (project && sleeveGateOk(project) && window.sleevePresets) ok = fid === SLEEVE_BASE ? sleeveLineOn(project) : window.sleevePresets.resolve(fid, selectedSleeveVariantId()).ok;
    btn.disabled = !ok;
    // 손바닥 둘레 입력은 선택된(또는 켜진) 라인의 입력 목록에 있을 때만 보인다(카탈로그 inputs 에서 읽는다).
    const palmRow = document.getElementById("rowSleevePalm");
    if (palmRow) {
      const rr = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec = rr && rr.ok ? window.sleevePresets.get(rr.presetId) : null;
      palmRow.hidden = !(sleeveBOn(project) || (rec && rec.id !== "bunka-sleeve-H" && rec.id !== "bunka-sleeve-I" && rec.id !== "bunka-sleeve-J" && rec.id !== "bunka-sleeve-K" && rec.inputs.some(i => i.key === "palmCircumferenceCm")));   // Ⓗ 는 자기 손바닥 입력(rowSleeveHPalm, 기본 21)을 쓴다
    }
    const hRefRow = document.getElementById("rowSleeveHRef");   // Ⓗ 비교용 «벌리기 전 도안» 토글(기본 꺼짐) — Ⓗ 가 켜져 있을 때만
    if (hRefRow) hRefRow.hidden = !(project && (sleeveHOn(project) || sleeveIOn(project) || sleeveJOn(project) || sleeveKOn(project) || sleeveLOn(project) || sleeveMOn(project) || sleeveNOn(project) || sleeveOOn(project) || sleevePOn(project) || sleeveQOn(project)));
    const hPcRow = document.getElementById("rowSleeveHPieces");   // Ⓗ 원래 종이 조각(녹색) 토글(기본 켜짐) — Ⓗ 가 켜져 있을 때만
    if (hPcRow) hPcRow.hidden = !(project && (sleeveHOn(project) || sleeveIOn(project) || sleeveJOn(project) || sleeveKOn(project) || sleeveLOn(project) || sleeveMOn(project) || sleeveNOn(project) || sleeveOOn(project) || sleevePOn(project) || sleeveQOn(project)));
    const infoRow = document.getElementById("rowSleeveInfo");   // 제작 정보 표시 토글 — 소매 라인(Ⓐ/Ⓑ/Ⓒ)이 켜져 있을 때만
    if (infoRow) infoRow.hidden = !(project && sleeveLineOn(project));
    const elbowRow = document.getElementById("rowSleeveElbow");   // 팔꿈치 길이 EL(Ⓒ 입력) — 선택된(또는 켜진) 라인의 입력 목록에 있을 때만 보인다
    if (elbowRow) {
      const rr2 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec2 = rr2 && rr2.ok ? window.sleevePresets.get(rr2.presetId) : null;
      elbowRow.hidden = !(sleeveCOn(project) || sleeveHOn(project) || sleeveAOn(project) || (rr2 && rr2.ok && rr2.presetId === "bunka-sleeve-A") || (rec2 && rec2.inputs.some(i => i.key === "elbowLengthCm")));
    }
    const tuckRow = document.getElementById("rowSleeveTuck");   // 턱 분량(Ⓕ 입력) — 선택된(또는 켜진) 라인의 입력 목록에 있을 때만 보인다
    if (tuckRow) {
      const rr3 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec3 = rr3 && rr3.ok ? window.sleevePresets.get(rr3.presetId) : null;
      tuckRow.hidden = !(sleeveFOn(project) || sleeveGOn(project) || (rec3 && rec3.inputs.some(i => i.key === "tuckCm")));
    }
    const starRow = document.getElementById("rowSleeveStar");   // ★(Ⓖ 입력) — 선택된(또는 켜진) 라인의 입력 목록에 있을 때만 보인다
    if (starRow) {
      const rr4 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec4 = rr4 && rr4.ok ? window.sleevePresets.get(rr4.presetId) : null;
      starRow.hidden = !(sleeveGOn(project) || (rec4 && rec4.inputs.some(i => i.key === "starCm")));
    }
    const armRow = document.getElementById("rowSleeveUpperArm");   // Ⓛ 위팔 둘레 — Ⓛ 이 켜져 있거나 선택됐을 때만
    if (armRow) {
      const rr7 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec7 = rr7 && rr7.ok ? window.sleevePresets.get(rr7.presetId) : null;
      armRow.hidden = !(sleeveLOn(project) || sleeveMOn(project) || (rec7 && rec7.inputs.some(i => i.key === "upperArmCm")));
    }
    const riseRow = document.getElementById("rowSleeveRise");   // Ⓙ 소매산 상승 — Ⓙ 가 켜져 있거나 선택됐을 때만
    if (riseRow) {
      const rr6 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec6 = rr6 && rr6.ok ? window.sleevePresets.get(rr6.presetId) : null;
      riseRow.hidden = !(sleeveJOn(project) || sleeveKOn(project) || sleeveMOn(project) || (rec6 && rec6.inputs.some(i => i.key === "riseCm")));
    }
    const nRec = (() => { const rr8 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null; return rr8 && rr8.ok ? window.sleevePresets.get(rr8.presetId) : null; })();
    const rRow = document.getElementById("rowSleeveR");   // Ⓡ 책 수치 설정값 — Ⓡ 가 켜져 있거나 선택됐을 때만
    if (rRow) rRow.hidden = !(sleeveROn(project) || sleeveSOn(project) || (nRec && (nRec.id === "bunka-sleeve-R" || nRec.id === "bunka-sleeve-S")));   // Ⓢ 도 Ⓡ 설정값을 같은 칸으로 받는다
    const sRow = document.getElementById("rowSleeveS");   // Ⓢ 총 벌림 · 띠 바깥 개더 범위 — Ⓢ 가 켜져 있거나 선택됐을 때만
    if (sRow) sRow.hidden = !(sleeveSOn(project) || (nRec && nRec.id === "bunka-sleeve-S"));
    const tRow = document.getElementById("rowSleeveT");   // Ⓣ 책 수치 설정값(소매길이는 공용 칸) — Ⓣ 가 켜져 있거나 선택됐을 때만
    if (tRow) tRow.hidden = !(sleeveTOn(project) || (nRec && nRec.id === "bunka-sleeve-T"));
    const uRow = document.getElementById("rowSleeveU");   // Ⓤ 설정값(Ⓣ 와 같은 키 · Ⓤ 책 기본값) — Ⓤ 가 켜져 있거나 선택됐을 때만
    if (uRow) uRow.hidden = !(sleeveUOn(project) || (nRec && nRec.id === "bunka-sleeve-U"));
    const vRow = document.getElementById("rowSleeveV");   // Ⓥ 설정값(책 수치 + 이번 확정 시안 설정값) — Ⓥ 가 켜져 있거나 선택됐을 때만
    if (vRow) vRow.hidden = !(sleeveVOn(project) || (nRec && nRec.id === "bunka-sleeve-V"));
    const xRow = document.getElementById("rowSleeveX");   // Ⓧ 설정값(책 수치 + 구현 관례) — Ⓧ 가 켜져 있거나 선택됐을 때만
    if (xRow) xRow.hidden = !(sleeveXOn(project) || (nRec && nRec.id === "bunka-sleeve-X"));
    const yRow = document.getElementById("rowSleeveY");   // Ⓨ 설정값(책 수치 + 구현 관례) — Ⓨ 가 켜져 있거나 선택됐을 때만
    if (yRow) yRow.hidden = !(sleeveYOn(project) || (nRec && nRec.id === "bunka-sleeve-Y"));
    const zRow = document.getElementById("rowSleeveZ");   // Ⓩ 설정값(책 수치 + 구현 관례) — Ⓩ 가 켜져 있거나 선택됐을 때만
    if (zRow) zRow.hidden = !(sleeveZOn(project) || (nRec && nRec.id === "bunka-sleeve-Z"));
    const wRow = document.getElementById("rowSleeveW");   // Ⓦ 설정값(책 수치 + 시안 설정값) — Ⓦ 가 켜져 있거나 선택됐을 때만
    if (wRow) wRow.hidden = !(sleeveWOn(project) || (nRec && nRec.id === "bunka-sleeve-W"));
    const qRow = document.getElementById("rowSleeveQRatio");   // Ⓠ 높이 비율 — Ⓠ 가 켜져 있거나 선택됐을 때만
    if (qRow) qRow.hidden = !(sleeveQOn(project) || (nRec && nRec.id === "bunka-sleeve-Q"));
    const pRow = document.getElementById("rowSleevePFlare");   // Ⓟ 플레어 계수 — Ⓟ 가 켜져 있거나 선택됐을 때만
    if (pRow) pRow.hidden = !(sleevePOn(project) || (nRec && nRec.id === "bunka-sleeve-P"));
    ["rowSleeveOInner", "rowSleeveOSpacing", "rowSleeveOSpread", "rowSleeveOStitch"].forEach((rid, ix) => {   // Ⓞ 입력(안쪽 절개·간격·벌림·박기 끝) — Ⓞ 가 켜져 있거나 선택됐을 때만
      const row = document.getElementById(rid); if (!row) return;
      row.hidden = !(sleeveOOn(project) || (nRec && nRec.id === "bunka-sleeve-O" && nRec.inputs.some(i => i.key === SLEEVE_O_FIELDS[ix][0])));
    });
    ["rowSleeveNCut", "rowSleeveNCenter", "rowSleeveNSide", "rowSleeveNStitch"].forEach((rid, ix) => {   // Ⓝ 입력(절개 위치·가운데 벌림·양옆 벌림·박기 끝) — Ⓝ 가 켜져 있거나 선택됐을 때만
      const row = document.getElementById(rid); if (!row) return;
      row.hidden = !(sleeveNOn(project) || (nRec && nRec.id === "bunka-sleeve-N" && nRec.inputs.some(i => i.key === SLEEVE_N_FIELDS[ix][0])));
    });
    const cuffRow = document.getElementById("rowSleeveCuff");   // 소매 Ⓐ 커프스·트임(P.91 ④) — Ⓐ 가 선택(또는 켜짐)일 때만
    if (cuffRow) {
      const rrA = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const selA = !!(rrA && rrA.ok && window.sleeveAApply && rrA.presetId === window.sleeveAApply.PRESET_ID);
      cuffRow.hidden = !(sleeveAOn(project) || selA);
      const chkC = document.getElementById("chkSleeveCuff"), boxC = document.getElementById("rowSleeveCuffInputs");
      if (chkC && boxC) boxC.hidden = !chkC.checked;
    }
    ["rowSleeveHPalm", "rowSleeveDrop"].forEach((rid, ix) => {   // Ⓗ 입력(손바닥 둘레 · ★ 가운데 내림) — 선택된(또는 켜진) 라인의 입력 목록에 있을 때만
      const row = document.getElementById(rid); if (!row) return;
      const rr5 = fid !== SLEEVE_BASE && window.sleevePresets ? window.sleevePresets.resolve(fid, selectedSleeveVariantId()) : null;
      const rec5 = rr5 && rr5.ok ? window.sleevePresets.get(rr5.presetId) : null;
      const key = ix === 0 ? "palmCircumferenceCm" : "dropCm";
      row.hidden = !((ix === 0 ? (sleeveHOn(project) || sleeveIOn(project) || sleeveJOn(project) || sleeveKOn(project)) : sleeveHOn(project)) || (rec5 && (rec5.id === "bunka-sleeve-H" || rec5.id === "bunka-sleeve-I" || rec5.id === "bunka-sleeve-J" || rec5.id === "bunka-sleeve-K") && rec5.inputs.some(i => i.key === key)));
    });
  }
  // 라인 적용: «원형 소매 기준» = Ⓐ 해제(기존 파생 복원), Ⓐ = 완성 몸판에서 제도. 실패하면 이전 소매를 그대로 둔다.
  // 선택 계열 ≠ 현재 활성 소매일 때 적용이 실패하면(사용자 확정 2026-11-04 · 표시 전용 · 상태·완료 대상 무변경):
  //   실패한 선택 기호와, 그대로 남은 활성 소매(= «소매 모양 완료» 가 완료할 대상)를 실제 기호로 덧붙인다. 같은 계열의 실패(차단 표시)는 기존 문구 그대로.
  function sleeveKeptSuffix(selSym, keptSym) {
    if (!selSym || selSym === keptSym) return "";
    const kept = keptSym ? t("note.ui.sleeve-kept-line", { sym: keptSym }) : t("note.ui.sleeve-kept-base");   // 화면 전용 — 그때 언어(ko 바이트는 원문 그대로)
    return " — " + t("note.ui.sleeve-kept-suffix", { sel: selSym, kept: kept });
  }
  function noteSleeveKept(project, selSym) {
    const n = document.getElementById("designSleeveNote"); if (!n) return;
    const keptSym = sleeveLineOn(project) ? sleeveLineSymbol(project) : null;   // 실패 시점의 활성 소매 — 꼬리말은 언어 전환 때 이 기호로 다시 그린다
    // 앞 안내가 기억한 키면 이어 붙여도 기억을 지킨다(언어 전환 때 사유가 바로 바뀜 · 2c)
    i18n.show(n, i18n.cat("", [n.__i18nMsg !== undefined && n.textContent === n.__i18nMsgText ? n.__i18nMsg : n.textContent, i18n.lazy(() => sleeveKeptSuffix(selSym, keptSym))]));
  }
  function onApplySleevePreset() {
    const project = designProjectNow(); if (!project || !window.sleevePresets || !window.sleeveAApply) return;
    if (!sleeveGateOk(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-3")); return; }
    const fid = selectedSleeveFamilyId();
    if (fid === SLEEVE_BASE) {
      if (!sleeveLineOn(project)) return;
      clearOtherSleeveLines(project, null);
      restoreBaseSleeve(project);
      relayoutSleeve();
      if (typeof render === "function") render();
      setSleeveNote(i18n.msg("note.ui.set-sleeve-note-4"));
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    const r = window.sleevePresets.resolve(fid, selectedSleeveVariantId());
    if (!r.ok) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-85", { reason: r.reason })); return; }
    const isB = !!(window.sleeveBApply && r.presetId === window.sleeveBApply.PRESET_ID);
    const isC = !!(window.sleeveCApply && r.presetId === window.sleeveCApply.PRESET_ID);
    const isD = !!(window.sleeveDApply && r.presetId === window.sleeveDApply.PRESET_ID);
    const isE = !!(window.sleeveEApply && r.presetId === window.sleeveEApply.PRESET_ID);
    const isF = !!(window.sleeveFApply && r.presetId === window.sleeveFApply.PRESET_ID);
    const isG = !!(window.sleeveGApply && r.presetId === window.sleeveGApply.PRESET_ID);
    const isH = !!(window.sleeveHApply && r.presetId === window.sleeveHApply.PRESET_ID);
    const isI = !!(window.sleeveIApply && r.presetId === window.sleeveIApply.PRESET_ID);
    const isJ = !!(window.sleeveJApply && r.presetId === window.sleeveJApply.PRESET_ID);
    const isK = !!(window.sleeveKApply && r.presetId === window.sleeveKApply.PRESET_ID);
    const isL = !!(window.sleeveLApply && r.presetId === window.sleeveLApply.PRESET_ID);
    const isM = !!(window.sleeveMApply && r.presetId === window.sleeveMApply.PRESET_ID);
    const isN = !!(window.sleeveNApply && r.presetId === window.sleeveNApply.PRESET_ID);
    const isO = !!(window.sleeveOApply && r.presetId === window.sleeveOApply.PRESET_ID);
    const isP = !!(window.sleevePApply && r.presetId === window.sleevePApply.PRESET_ID);
    const isQ = !!(window.sleeveQApply && r.presetId === window.sleeveQApply.PRESET_ID);
    const isR = !!(window.sleeveRApply && r.presetId === window.sleeveRApply.PRESET_ID);
    const isS = !!(window.sleeveSApply && r.presetId === window.sleeveSApply.PRESET_ID);
    const isT = !!(window.sleeveTApply && r.presetId === window.sleeveTApply.PRESET_ID);
    const isU = !!(window.sleeveUApply && r.presetId === window.sleeveUApply.PRESET_ID);
    const isV = !!(window.sleeveVApply && r.presetId === window.sleeveVApply.PRESET_ID);
    const isW = !!(window.sleeveWApply && r.presetId === window.sleeveWApply.PRESET_ID);
    const isX = !!(window.sleeveXApply && r.presetId === window.sleeveXApply.PRESET_ID);
    const isY = !!(window.sleeveYApply && r.presetId === window.sleeveYApply.PRESET_ID);
    const isZ = !!(window.sleeveZApply && r.presetId === window.sleeveZApply.PRESET_ID);
    const selSym = presetSymbolOfResult({ origin: { presetId: r.presetId } });   // 선택 계열 기호(실패 안내용 · 표시 전용)
    if (sleeveManual(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-86", { sym: (isZ ? "Ⓩ" : isY ? "Ⓨ" : isX ? "Ⓧ" : isV ? "Ⓥ" : isW ? "Ⓦ" : isU ? "Ⓤ" : isT ? "Ⓣ" : isS ? "Ⓢ" : isR ? "Ⓡ" : isQ ? "Ⓠ" : isP ? "Ⓟ" : isO ? "Ⓞ" : isN ? "Ⓝ" : isM ? "Ⓜ" : isL ? "Ⓛ" : isK ? "Ⓚ" : isJ ? "Ⓙ" : isI ? "Ⓘ" : isH ? "Ⓗ" : isG ? "Ⓖ" : isF ? "Ⓕ" : isE ? "Ⓔ" : isD ? "Ⓓ" : isC ? "Ⓒ" : isB ? "Ⓑ" : "Ⓐ") })); return; }
    if (isV) {
      if (applySleeveV(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isX) {
      if (applySleeveX(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isZ) {
      if (applySleeveZ(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isY) {
      if (applySleeveY(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isW) {
      if (applySleeveW(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isU) {
      if (applySleeveU(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isT) {
      if (applySleeveT(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isS) {
      if (applySleeveS(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isR) {
      if (applySleeveR(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isQ) {
      if (applySleeveQ(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isP) {
      if (applySleeveP(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isO) {
      if (applySleeveO(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isN) {
      if (applySleeveN(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isM) {
      if (applySleeveM(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isL) {
      if (applySleeveL(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isK) {
      if (applySleeveK(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isJ) {
      if (applySleeveJ(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isI) {
      if (applySleeveI(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isH) {
      if (applySleeveH(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isG) {
      if (applySleeveG(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isF) {
      if (applySleeveF(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isE) {
      if (applySleeveE(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isD) {
      if (applySleeveD(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isC) {
      if (applySleeveC(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    if (isB) {
      if (applySleeveB(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); } else noteSleeveKept(project, selSym);
      return;
    }
    const len = readNum("inpSleeveLength", 10, 90);
    if (!len.valid || !(len.v > 0)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-1")); noteSleeveKept(project, selSym); return; }
    const cf = readCuffInputs();
    if (!cf.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-71", { why: i18n.saved(cf.why) })); noteSleeveKept(project, selSym); return; }
    const eA = readElbowA();
    if (!eA.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-72", { why: i18n.saved(eA.why) })); noteSleeveKept(project, selSym); return; }
    const a = window.sleeveAApply.apply(project, { sleeveLengthCm: len.v, cuff: cf.cuff, elbowLengthCm: eA.v });
    if (!a.ok) { setSleeveNote(i18n.msg("note.ui.sleeve-blocked-2", { sym: "Ⓐ", reason: i18n.saved(a.text) })); noteSleeveKept(project, selSym); return; }   // 추측 폴백 없음 — 사유만 표시
    clearOtherSleeveLines(project, "A");   // 기본/Ⓐ/Ⓑ/Ⓒ 배타
    relayoutSleeve();
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg(cf.cuff ? "note.ui.set-sleeve-note-82" : "note.ui.set-sleeve-note-81", { len: fmtL(len.v) }));
    updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
  }
  // Ⓐ 해제 뒤 기존 경로의 소매 형상으로 복원: 파생이 있으면 재파생, 없으면 원형 소매 clone.
  function restoreBaseSleeve(project) {
    if (committedSleeve(project).has) refreshSleeve(project);
    else project.working.geometry.sleeve = JSON.parse(JSON.stringify(project.referenceGeometry.sleeve));
  }

  // 파생: computeSilhouette({lower, cap}) → working.sleeveDraft(sourceBodiceHash·parameters{lower,cap}·
  //   geometry·capLengths) + render 미러 working.geometry.sleeve. 실패 시 이전 유지(호출부 판단).
  function deriveSleeve(project, lower, cap) {
    if (!window.designSleeve) return { ok: false, reason: "no-module" };
    const r = window.designSleeve.computeSilhouette(project.referenceGeometry && project.referenceGeometry.sleeve, { lower: lower, cap: cap || null });
    if (!r.ok) return r;
    project.working.sleeveDraft = {
      sourceBodiceHash: bodiceHashOf(project),
      mode: "parametric", capLineId: null, capInvalid: false,   // S1/S2 적용은 parametric
      parameters: { lower: lower, cap: cap || null },
      geometry: r.geometry, capLengths: r.capLengths
    };
    project.working.geometry.sleeve = r.geometry;   // render/layout 미러(render.js 무변경).
    return { ok: true, result: r };
  }
  function sleeveManual(project) { const d = project && project.working && project.working.sleeveDraft; return !!(d && d.mode === "manual"); }
  function sleeveCapInvalid(project) { const d = project && project.working && project.working.sleeveDraft; return !!(d && d.capInvalid); }
  // 무효 사유(사용자 확정 문구).
  function capInvalidReasonStr(reason) {
    const m = { "cap-order": t("err.ui.cap-order"), "self-intersection": t("err.ui.self-intersection-2"), "no-cap-line": t("err.ui.no-cap-line"), "cap-split": t("err.ui.cap-split"), "cap-unmeasured": t("err.ui.cap-split") };
    return m[reason] || "소매산 편집이 유효하지 않음";
  }
  // body apply / 재완료 후 재파생. ★ 조건부 hash 규칙(사용자 확정): lower 는 재사용, cap 은 완료본
  // hash 가 달라지면 stale → 폐기하고 reference cap(+lower) 로 복원(사용자가 S2 재적용해야 새 cap).
  function refreshSleeve(project) {
    project = project || designProjectNow(); if (!project) return;
    if (sleeveAOn(project)) { window.sleeveAApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓐ: 새 몸판 기준 재제도(기존 파생 경로 미사용)
    if (sleeveBOn(project)) { window.sleeveBApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓑ: 새 몸판 기준 Ⓐ→Ⓑ 재제도
    if (sleeveVOn(project)) { window.sleeveVApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓥ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveZOn(project)) { window.sleeveZApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓩ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveYOn(project)) { window.sleeveYApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓨ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveXOn(project)) { window.sleeveXApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓧ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveWOn(project)) { window.sleeveWApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓦ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveUOn(project)) { window.sleeveUApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓤ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveTOn(project)) { window.sleeveTApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓣ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveSOn(project)) { window.sleeveSApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓢ: 새 몸판 기준 Ⓡ→Ⓢ 재제도(Ⓐ 형상이 아니면 차단)
    if (sleeveROn(project)) { window.sleeveRApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓡ: 새 몸판 기준 재제도(Ⓐ 형상이 아니면 차단 — 다른 몸판으로 바꾸지 않는다)
    if (sleeveQOn(project)) { window.sleeveQApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓠ: 새 몸판 기준 Ⓐ→Ⓠ 재제도(같은 비율)
    if (sleevePOn(project)) { window.sleevePApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓟ: 새 몸판 기준 Ⓐ→Ⓟ 재제도(같은 입력)
    if (sleeveOOn(project)) { window.sleeveOApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓞ: 새 몸판 기준 Ⓐ→Ⓞ 재제도(같은 입력)
    if (sleeveNOn(project)) { window.sleeveNApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓝ: 새 몸판 기준 Ⓐ→Ⓝ 재제도(같은 입력)
    if (sleeveMOn(project)) { window.sleeveMApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓜ: 새 몸판 기준 Ⓐ→Ⓜ 재제도(같은 입력)
    if (sleeveLOn(project)) { window.sleeveLApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓛ: 새 몸판 기준 Ⓐ→Ⓛ 재제도(같은 입력)
    if (sleeveKOn(project)) { window.sleeveKApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓚ: 새 몸판 기준 Ⓐ→Ⓚ 재제도(같은 입력)
    if (sleeveJOn(project)) { window.sleeveJApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓙ: 새 몸판 기준 Ⓐ→Ⓙ 재제도(같은 입력)
    if (sleeveIOn(project)) { window.sleeveIApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓘ: 새 몸판 기준 Ⓐ→Ⓘ 재제도(같은 입력)
    if (sleeveHOn(project)) { window.sleeveHApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓗ: 새 몸판 기준 Ⓐ→Ⓗ 재제도(같은 입력)
    if (sleeveGOn(project)) { window.sleeveGApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓖ: 새 몸판 기준 Ⓐ→Ⓖ 재제도(같은 소매길이·턱·★)
    if (sleeveFOn(project)) { window.sleeveFApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓕ: 새 몸판 기준 Ⓐ→Ⓕ 재제도(같은 소매길이·턱 분량)
    if (sleeveEOn(project)) { window.sleeveEApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓔ: 새 몸판 기준 Ⓐ→Ⓔ 재제도
    if (sleeveDOn(project)) { window.sleeveDApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓓ: 새 몸판 기준 Ⓐ→Ⓓ 재제도(같은 소매길이)
    if (sleeveCOn(project)) { window.sleeveCApply.rederive(project); relayoutSleeve(); return; }   // 소매 Ⓒ: 새 몸판 기준 Ⓐ→Ⓒ 재제도(같은 소매길이·EL)
    const c = committedSleeve(project); if (!c.has) return;
    const d = project.working.sleeveDraft;
    const currentHash = bodiceHashOf(project);
    if (d.sourceBodiceHash !== currentHash) {
      // hash 변경 → parametric cap·manual cap 모두 stale: 관리선 제거·capLineId/capInvalid clear·cap 폐기·reference+lower.
      if (d.capLineId) project.working.patternLines = (project.working.patternLines || []).filter(l => l.id !== d.capLineId);
      deriveSleeve(project, c.lower, null);
      return;
    }
    if (d.mode === "manual" && d.capLineId) recomposeSleeveCap();   // 같은 hash: 관리선에서 재합성(하부 변화 반영)
    else deriveSleeve(project, c.lower, c.cap);
  }
  // 관리형 소매산 선(source of truth)에서 소매 재합성. 유효하면 working.geometry.sleeve 갱신, 무효면
  // capInvalid=true(마지막 유효 geometry 유지, 완료 차단). designLineTool 편집 pointerup 이 호출.
  function recomposeSleeveCap() {
    const project = designProjectNow();
    if (!project || !window.designSleeve) return;
    const d = project.working.sleeveDraft;
    if (!d || d.mode !== "manual") return;
    const line = (project.working.patternLines || []).find(l => l.id === d.capLineId);
    if (!line) return;
    const r = window.designSleeve.computeFromCapLine(project.referenceGeometry && project.referenceGeometry.sleeve, line.segments, line.splitAnchorIndex, d.parameters.lower);
    if (!r.ok) {
      d.capInvalid = true; d.capInvalidReason = r.reason;   // 무효: 마지막 유효 geometry 유지, 이세·완료 차단
      setSleeveNote(i18n.msg("note.ui.set-sleeve-note-87", { reason: capInvalidReasonStr(r.reason) }));
    } else {
      d.capInvalid = false; d.capInvalidReason = null;
      project.working.geometry.sleeve = r.geometry; d.geometry = r.geometry; d.capLengths = r.capLengths;
      setSleeveNote(i18n.msg("note.ui.set-sleeve-note-5"));
    }
    if (typeof render === "function") render();
    updateSleevePanel(project); updateSleeveEaseUI(project);
  }
  // 소매산 직접 수정(parametric → manual): 현재 cap 을 관리형 patternLine 으로 변환. cap 파라미터 보존.
  function onSleeveCapManual() {
    const project = designProjectNow();
    if (!project || !window.designSleeve || !window.designLineTool) return;
    if (!sleeveGateOk(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-6")); return; }
    if (sleeveLineOn(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-88", { sym: sleeveLineSymbol(project) })); return; }
    const c = committedSleeve(project);
    if (!c.has) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-7")); return; }
    const lc = window.designSleeve.capLineFromGeometry(project.working.geometry.sleeve);
    if (!lc) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-8")); return; }
    const ls = project.working.patternLines || (project.working.patternLines = []);
    const id = window.designLineTool.nextId(ls);
    ls.push({ id: id, piece: "sleeve", role: "boundary", managedBy: "sleeve-cap", splitAnchorIndex: lc.splitAnchorIndex, segments: lc.segments });
    const d = project.working.sleeveDraft;
    d.mode = "manual"; d.capLineId = id; d.capInvalid = false;
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-9"));
    updateSleevePanel(project); updateSleeveEaseUI(project);
  }
  // 기본 소매산으로 돌아가기(manual → parametric): 관리선만 제거, 보존된 cap 파라미터로 재파생.
  function onSleeveCapRevert() {
    const project = designProjectNow();
    if (!project || !window.designSleeve) return;
    const d = project.working.sleeveDraft;
    if (!d || d.mode !== "manual") return;
    project.working.patternLines = (project.working.patternLines || []).filter(l => l.id !== d.capLineId);   // 관리선만 제거(다른 사용자 선 보존)
    deriveSleeve(project, d.parameters.lower, d.parameters.cap);   // 보존된 parametric cap 재파생(mode parametric)
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-10"));
    updateSleevePanel(project); updateSleeveEaseUI(project);
  }
  // «소매 적용» 버튼 옆 안내: 누르면 실제로 적용될 라인(onApplySleeve 의 분기와 같은 조건 — 동작은 바꾸지 않고 말만 한다).
  // «소매 적용» 의 분기 판정 — onApplySleeve 와 안내(syncSleeveApplyTarget)가 **같은 함수**를 쓴다(안내와 실제 동작이 갈라지지 않게).
  //   "line-on" = 켜진 라인 재제도 · "preset" = 고른 라인 적용(→ onApplySleevePreset) · "base" = 원형 소매 기준.
  function sleeveApplyRoute(project) {
    if (sleeveLineOn(project)) return "line-on";
    return selectedSleeveFamilyId() !== SLEEVE_BASE ? "preset" : "base";
  }
  function syncSleeveApplyTarget(project) {
    const el = document.getElementById("sleeveApplyTarget"); if (!el) return;
    let t = "", short = "", tone = null;   // 짧은 줄 = 무엇이 적용되는지(접혀도 보임) · 기존 문장은 «자세히»
    if (project) {
      const route = sleeveApplyRoute(project);
      if (route === "line-on") { const on = sleevePresetLabel(activeSleeveLine(project)); t = i18n.t("note.ui.sleeve-target-line-on") + (on ? " — " + on : ""); short = i18n.t("note.brief.sleeve-target-line", { label: on }); }
      else if (route === "preset" && window.sleevePresets) {
        const fid = selectedSleeveFamilyId(), vid = selectedSleeveVariantId(), d = window.sleevePresets.displayTitle(fid, vid), v = window.sleevePresets.variant(fid, vid);
        const label = d ? d.familyLabel + (v ? " · " + presetDisplayName(v.label) : "") : i18n.t("note.ui.sleeve-target-selected");
        // 실제 적용 판정(onApplySleevePreset 과 같은 resolve) — 준비 중·보류 라인은 «적용합니다» 라고 말하지 않는다.
        if (window.sleevePresets.resolve(fid, vid).ok) t = i18n.t("note.ui.sleeve-target-preset", { label: label });
        else t = i18n.t("note.ui.sleeve-target-preset-blocked", { label: label });
        const can = window.sleevePresets.resolve(fid, vid).ok;
        short = i18n.t(can ? "note.brief.sleeve-target-line" : "note.brief.sleeve-target-blocked", { label: label }); tone = can ? null : "warn";
      } else { t = i18n.t("note.ui.sleeve-target-base"); short = i18n.t("note.brief.sleeve-target-base"); }
    }
    brief(el, short, t, tone); el.hidden = !t;
  }
  function syncSleeveButtons() {
    const project = designProjectNow(), gate = sleeveGateOk(project);
    syncSleeveApplyTarget(project);
    const manual = sleeveManual(project), invalid = sleeveCapInvalid(project);
    const apply = document.getElementById("btnApplySleeve"), reset = document.getElementById("btnResetSleeve");
    const applyCap = document.getElementById("btnApplyCap");
    // capInvalid 동안 S1 적용 차단(어떤 cap 을 쓸지 모호). S2 cap 은 manual 이면 입력 잠금.
    // 소매 라인이 켜져 있으면 «소매부리 완성둘레» 칸은 결과 표시용(비활성)이다 — 그 값의 범위(8–60)로 적용 버튼을 잠그지 않는다(Ⓚ 는 소맷부리가 60 을 넘는다).
    // Ⓨ·Ⓩ 는 소매길이 = 어깨 연장(책 5 · 12) — 공용 칸의 10–90 범위로 잠그지 않는다(숫자인지만 보고, 범위는 엔진이 사유와 함께 거부).
    const inputsOk = (sleeveYOn(project) || sleeveZOn(project)) ? readNum("inpSleeveLength", -Infinity, Infinity).valid : sleeveLineOn(project) ? readNum("inpSleeveLength", 10, 90).valid : readSleeveInputs().valid;
    if (apply) apply.disabled = !(gate && inputsOk && !invalid);
    if (reset) reset.disabled = !(gate && committedSleeve(project).has);
    if (applyCap) applyCap.disabled = !(gate && readCapInputs().valid && !manual && !sleeveLineOn(project));
    if (reset && sleeveLineOn(project)) reset.disabled = !gate;   // Ⓐ·Ⓑ 도 «원형 소매로» 로 해제
    syncSleeveModeUI(project);   // 직접 수정/돌아가기 버튼·cap 입력 잠금 동기화
    syncSleeveGroups();          // 그룹 요약·미적용 표시
  }
  // 소매산 mode UI: manual 이면 cap 입력 잠금·기본 소매산으로 돌아가기 노출·직접 수정 숨김. capInvalid 안내.
  function syncSleeveModeUI(project) {
    const manual = sleeveManual(project), invalid = sleeveCapInvalid(project), gate = sleeveGateOk(project);
    const aOn = sleeveLineOn(project);   // 소매 Ⓐ·Ⓑ: 부리·옆선·위팔·소매산은 몸판에서 정해지므로 입력 잠금(소매길이만 입력)
    ["inpSleeveBicep", "inpSleeveCapHeight"].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = manual || aOn; });
    ["inpSleeveCuff", "selSleeveSide"].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = aOn; });
    const lenEl = document.getElementById("inpSleeveLength"); if (lenEl) lenEl.disabled = sleeveQOn(project) || sleeveROn(project) || sleeveSOn(project);   // Ⓠ 는 기장을 입력받지 않는다(결과 = 소매산 높이 × (1 − 비율))
    const bM = document.getElementById("btnSleeveCapManual"), bR = document.getElementById("btnSleeveCapRevert");
    if (bM) { bM.hidden = manual; bM.disabled = !(gate && committedSleeve(project).has && !manual && !aOn); }
    if (bR) bR.hidden = !manual;
  }
  // ── 소매 설정 그룹(DOROBO-INSPECTOR-SLEEVE-01) — 표시 전용 ──
  //   접힌 그룹의 요약 값 · 미적용/입력 오류 · 직접 수정 중 표시. 적용·완료 판정과 엔진·저장은 건드리지 않는다.
  //   미적용 = 현재 입력 ≠ 적용된 값. 세 적용 동작이 나뉘어 있으므로 안내도 버튼별로 말한다(라인 적용 · 소매 적용 · 소매산 적용).
  const SLEEVE_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  function activeSleeveLine(project) { return project ? SLEEVE_LETTERS.find(L => { const a = window["sleeve" + L + "Apply"]; return !!(a && a.isActive(project)); }) || null : null; }
  function sleevePresetIdOf(L) { const a = L && window["sleeve" + L + "Apply"]; return a ? a.PRESET_ID : null; }
  function sleevePresetLabel(L) {
    const SP = window.sleevePresets, id = sleevePresetIdOf(L), rec = SP && id ? SP.get(id) : null; if (!rec) return "";
    let out = "";
    SP.familyOptions().some(f => SP.variantOptions(f.value).some(v => {
      const r = SP.resolve(f.value, v.value); if (!r.ok || r.presetId !== id) return false;
      const d = SP.displayTitle(f.value, v.value), vv = SP.variant(f.value, v.value);
      out = (d ? d.familyLabel : f.label) + (vv ? " · " + presetDisplayName(vv.label) : ""); return true;
    }));
    return out;
  }
  // 라인별 [적용값 키, 입력칸 id] — updateSleevePanel 이 되돌리는 칸과 같다.
  const SLEEVE_LINE_FIELDS = {
    A: [["elbowLengthCm", "inpSleeveElbow"]], B: [["palmCircumferenceCm", "inpSleevePalm"]], C: [["elbowLengthCm", "inpSleeveElbow"]],
    F: [["tuckCm", "inpSleeveTuck"]], G: [["tuckCm", "inpSleeveTuck"], ["starCm", "inpSleeveStar"]],
    H: [["elbowLengthCm", "inpSleeveElbow"], ["palmCircumferenceCm", "inpSleeveHPalm"], ["dropCm", "inpSleeveDrop"]], I: [["palmCircumferenceCm", "inpSleeveHPalm"]],
    J: [["palmCircumferenceCm", "inpSleeveHPalm"], ["riseCm", "inpSleeveRise"]], K: [["palmCircumferenceCm", "inpSleeveHPalm"], ["riseCm", "inpSleeveRise"]],
    L: [["upperArmCm", "inpSleeveUpperArm"]], M: [["upperArmCm", "inpSleeveUpperArm"], ["riseCm", "inpSleeveRise"]],
    N: SLEEVE_N_FIELDS, O: SLEEVE_O_FIELDS, P: [["flareRatio", "inpSleevePFlare"]], Q: [["heightRatio", "inpSleeveQRatio"]]
  };
  function sleeveLineFields(L, params) {
    const len = L === "Q" || L === "R" || L === "S" ? [] : [["sleeveLengthCm", "inpSleeveLength"]];
    if (SLEEVE_LINE_FIELDS[L]) return len.concat(SLEEVE_LINE_FIELDS[L]);
    if (L === "D" || L === "E") return len;
    return len.concat(Object.keys(params || {}).filter(k => len.length === 0 || k !== "sleeveLengthCm")
      .map(k => [k, L === "S" && document.getElementById("inpSleeveR_" + k) ? "inpSleeveR_" + k : "inpSleeve" + L + "_" + k]));
  }
  let sleeveCheckSeen = null;   // 마지막 소매 검사 결과(updateSleeveCheckpointUI 가 이미 계산한 값 — 다시 검사하지 않는다)
  function syncSleeveGroups(check) {
    if (check !== undefined) sleeveCheckSeen = check;
    const panel = document.querySelector('[data-panel="design-body"] [data-subtab="sleeve"]'); if (!panel) return;
    const $id = id => document.getElementById(id), group = k => panel.querySelector('[data-ig="' + k + '"]');
    const sum = (k, txt) => { const el = panel.querySelector('[data-ig-sum="' + k + '"]'); if (el && el.textContent !== txt) el.textContent = txt; };
    const flag = (k, state) => {
      const el = panel.querySelector('[data-ig-flag="' + k + '"]'); if (!el) return;
      el.hidden = !state;
      if (state) { el.setAttribute("data-state", state); el.textContent = i18n.t(state === "error" ? "note.ui.ig-flag-error" : state === "manual" ? "note.ui.ig-flag-manual" : "note.ui.ig-flag-pending"); }
      else el.removeAttribute("data-state");
    };
    const project = designProjectNow(), SP = window.sleevePresets;
    const L = activeSleeveLine(project), st = L ? project.working["sleeve" + L] : null, params = st && st.parameters;
    const fid = selectedSleeveFamilyId(), vid = selectedSleeveVariantId(), sel = fid !== SLEEVE_BASE && SP ? SP.resolve(fid, vid) : null;
    const manual = sleeveManual(project), invalid = sleeveCapInvalid(project);
    const val = id => { const el = $id(id); return el ? String(el.value).trim() : ""; };
    const shown = el => !!el && !el.disabled && !el.closest("[hidden]:not([data-subtab]):not([data-panel]):not([data-ig])");
    // 유형별 설정: 보이는 입력이 하나도 없으면 그룹째 숨긴다.
    const typeG = group("sleeve-type"), typeInputs = typeG ? Array.prototype.filter.call(typeG.querySelectorAll("input"), shown) : [];
    if (typeG) typeG.hidden = !typeInputs.length;
    // 입력 오류: 빈 칸(손바닥 선택 입력 제외)·숫자 아님·입력칸의 min–max 밖. Ⓨ·Ⓩ 소매길이는 어깨 연장이라 공용 범위를 쓰지 않는다(syncSleeveButtons 와 같은 조건).
    const freeLen = L ? L === "Y" || L === "Z" : !!(sel && sel.ok && (sel.presetId === sleevePresetIdOf("Y") || sel.presetId === sleevePresetIdOf("Z")));
    const bad = el => {
      if (!shown(el) || el.type !== "number") return false;
      const raw = String(el.value).trim(); if (raw === "") return el.id !== "inpSleevePalm";
      const v = Number(raw); if (!isFinite(v)) return true;
      if (freeLen && el.id === "inpSleeveLength") return false;
      return (el.min !== "" && v < Number(el.min)) || (el.max !== "" && v > Number(el.max));
    };
    const anyBad = k => { const g = group(k); return !!g && Array.prototype.some.call(g.querySelectorAll("input"), bad); };
    // 0.1 반올림 표시(fmtL)로 되채우는 칸만 반올림 값도 같다고 본다 — 비율·분량 칸은 입력 원문 그대로 비교(0.75 → 0.8 도 미적용).
    const ROUNDED = ["inpSleeveLength", "inpSleeveCuff", "inpSleeveBicep", "inpSleeveCapHeight"];
    const same = (id, v) => { const raw = val(id); if (v == null) return raw === ""; return raw !== "" && (Math.abs(Number(raw) - Number(v)) < 1e-9 || (ROUNDED.indexOf(id) >= 0 && Math.abs(Number(raw) - Number(fmtL(v))) < 1e-9)); };
    const states = { "sleeve-line": null, "sleeve-size": null, "sleeve-type": null, "sleeve-cap": null };
    if (project) {
      if (sel ? !(L && sel.ok && sel.presetId === sleevePresetIdOf(L)) : !!L) states["sleeve-line"] = "pending";
      if (L) {
        sleeveLineFields(L, params).forEach(([k, id]) => {
          const el = $id(id); if (!el || !params || params[k] === undefined || same(id, params[k])) return;
          states[typeG && typeG.contains(el) ? "sleeve-type" : "sleeve-size"] = "pending";
        });
        if (L === "A") {
          const on = !!($id("chkSleeveCuff") || {}).checked, c = params && params.cuff;
          if (on !== !!c || (c && CUFF_INPUTS.some(([id, key]) => !same(id, key.indexOf("vent.") === 0 ? c.vent[key.slice(5)] : c[key])))) states["sleeve-type"] = "pending";
        }
      } else {
        const c = committedSleeve(project), rv = refSleeveVals(project);
        if (rv) {
          const lw = c.lower || { sleeveLengthCm: rv.len, cuffCircumferenceCm: rv.cuff, sideShape: "straight" }, cp = c.cap || { bicepCircumferenceCm: rv.bicep, capHeightCm: rv.capH };
          if (!same("inpSleeveLength", lw.sleeveLengthCm) || !same("inpSleeveCuff", lw.cuffCircumferenceCm) || val("selSleeveSide") !== (lw.sideShape || "straight")) states["sleeve-size"] = "pending";
          if (!manual && (!same("inpSleeveBicep", cp.bicepCircumferenceCm) || !same("inpSleeveCapHeight", cp.capHeightCm))) states["sleeve-cap"] = "pending";
        }
        if (sel && typeInputs.length) states["sleeve-type"] = "pending";
      }
      ["sleeve-size", "sleeve-type"].forEach(k => { if (anyBad(k)) states[k] = "error"; });
      if (!L && !manual && anyBad("sleeve-cap")) states["sleeve-cap"] = "error";
    }
    Object.keys(states).forEach(k => flag(k, states[k]));
    if (manual) flag("sleeve-cap", invalid ? "error" : "manual");
    // 요약 값
    const or = v => v === "" ? "—" : v;
    const t0 = sel ? SP.displayTitle(fid, vid) : null, v0 = sel ? SP.variant(fid, vid) : null;
    sum("sleeve-line", sel ? (t0 ? t0.familyLabel : "") + (v0 ? " · " + presetDisplayName(v0.label) : "") : i18n.t("note.ui.sleeve-family-base"));
    sum("sleeve-size", L === "Q" ? i18n.t("note.ui.ig-sum-sleeve-hem", { c: or(val("inpSleeveCuff")) }) : i18n.t("note.ui.ig-sum-sleeve-size", { l: or(val("inpSleeveLength")), c: or(val("inpSleeveCuff")) }));
    const cuffRow = $id("rowSleeveCuff");
    sum("sleeve-type", cuffRow && !cuffRow.hidden ? i18n.t(($id("chkSleeveCuff") || {}).checked ? "note.ui.ig-sum-cuff-on" : "note.ui.ig-sum-cuff-off") : i18n.t("note.ui.ig-sum-inputs", { n: String(typeInputs.length) }));
    sum("sleeve-cap", val("inpSleeveBicep") === "" ? "" : val("inpSleeveCapHeight") === "" ? i18n.t("note.ui.ig-sum-cap-arm", { b: val("inpSleeveBicep") }) : i18n.t("note.ui.ig-sum-cap", { b: val("inpSleeveBicep"), h: val("inpSleeveCapHeight") }));
    const rel = project && !L ? sleeveEaseRelation(project) : null, ck = sleeveCheckSeen;
    const ease = rel ? (rel.ok ? rel.ease : null) : (ck && ck.ease) || null;
    const noCap = L === "X" || L === "Y" || L === "Z";   // 몸판 일체형 — 소매 달림선이 없어 이세가 없다
    sum("sleeve-ease", !project ? "" : noCap ? i18n.t("note.ui.ig-sum-ease-none") : ease && isFinite(ease.total) ? i18n.t("note.ui.ig-sum-ease", { v: (ease.total >= 0 ? "+" : "") + fmtL(ease.total) }) : i18n.t("note.ui.ig-sum-ease-unmeasured"));
    sum("sleeve-ref", ($id("chkSleeveRef") || {}).checked ? i18n.t("note.ui.ig-sum-ref-on") : "");
    // 소매산 수치를 쓸 수 없으면 입력칸·버튼 줄을 숨기고 이유를 말한다(값·잠금 조건은 그대로).
    const locked = !!(L || manual);
    ["inpSleeveBicep", "inpSleeveCapHeight", "btnApplyCap"].forEach(id => { const el = $id(id), row = el && el.closest(".row"); if (row) row.hidden = locked; });
    const ln = $id("sleeveCapLockNote");
    if (ln) { ln.hidden = !locked; i18n.show(ln, L ? i18n.msg("note.ui.set-sleeve-note-89", { sym: sleeveLineSymbol(project) }) : manual ? i18n.msg("note.ui.set-sleeve-note-15") : ""); }
    const ed = panel.querySelector('[data-ig="sleeve-cap-edit"]'); if (ed) ed.hidden = locked;
    const rb = $id("btnSleeveCapRevert"), rr = rb && rb.closest(".row"); if (rr) rr.hidden = rb.hidden;
    // 하단 안내: 입력 오류 · 버튼별 미적용 · 재적용하면 사라지는 직접 편집
    const preset = !!project && sleeveApplyRoute(project) === "preset";
    const TITLE = { "sleeve-line": "inspector.insp.sel-sleeve-family-label", "sleeve-size": "inspector.ig.body-size", "sleeve-type": "inspector.ig.sleeve-type", "sleeve-cap": "canvas.insp.label-3" };
    const BTN = { "sleeve-line": "inspector.insp.btn-apply-bodice-preset", "sleeve-size": "inspector.insp.btn-apply-sleeve", "sleeve-type": "inspector.insp.btn-apply-sleeve", "sleeve-cap": "inspector.insp.btn-apply-cap" };
    const errs = Object.keys(states).filter(k => states[k] === "error"), pend = Object.keys(states).filter(k => states[k] === "pending" && !(k === "sleeve-line" && sel && !sel.ok));
    const withLine = preset || pend.indexOf("sleeve-line") >= 0;   // 다른 라인을 골라 둔 동안의 치수·설정은 그 라인과 함께 들어간다 → 라인 하나로 말한다
    const listed = pend.filter(k => !(withLine && (k === "sleeve-size" || k === "sleeve-type")));
    const by = {}; listed.forEach(k => { (by[BTN[k]] = by[BTN[k]] || []).push(i18n.t(TITLE[k])); });
    const lines = [], more = [];
    if (errs.length) { const g = { groups: errs.map(k => i18n.t(TITLE[k])).join(" · ") }; lines.push(i18n.t("note.brief.input-error", g)); more.push(i18n.t("note.ui.ig-error-note", g)); }
    if (listed.length) { lines.push(i18n.t("note.brief.sleeve-pending", { list: Object.keys(by).map(b => by[b].join("·") + " → «" + i18n.t(b) + "»").join(" / ") })); more.push(i18n.t("note.ui.sleeve-pending-note")); }
    const SOE = window.sleeveOutlineEdit;
    if (project && SOE && SOE.isActive(project)) lines.push(i18n.t("note.brief.sleeve-edit-loss"));
    if (manual) lines.push(i18n.t("note.brief.sleeve-cap-loss"));
    const pn = $id("sleevePendingNote");
    if (pn) { pn.hidden = !lines.length; if (errs.length) pn.setAttribute("data-state", "error"); else pn.removeAttribute("data-state"); brief(pn, lines.join(" · "), more.join(" · "), null); }
    const mark = (id, on) => { const b = $id(id); if (b) { if (on) b.setAttribute("data-pending", "true"); else b.removeAttribute("data-pending"); } };
    mark("btnApplySleevePreset", listed.indexOf("sleeve-line") >= 0); mark("btnApplySleeve", listed.some(k => k === "sleeve-size" || k === "sleeve-type")); mark("btnApplyCap", listed.indexOf("sleeve-cap") >= 0);
    if (typeof syncFoot === "function") syncFoot("sleeve");
  }
  // S1 적용(하부): lower 갱신, 기존 cap 유지(cap null 이면 원형 cap).
  function onApplySleeve() {
    const project = designProjectNow();
    if (!project || !window.designSleeve) return;
    if (!sleeveGateOk(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-11")); return; }
    if (sleeveCapInvalid(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-12")); return; }
    // 2026-11-24: 켜진 라인이 없는데 드롭다운이 원형 소매 기준이 아닌 라인(예: 스트레이트 소매)을 가리키면 «소매 적용» = 그 «라인 적용».
    //   전에는 조용히 원형 소매 기준을 그려 중심선·EL 없는 소매가 완료됐다(재단·DXF 에서 빠짐). 이미 저장된 소매는 건드리지 않는다.
    if (sleeveApplyRoute(project) === "preset") { onApplySleevePreset(); return; }
    if (sleeveVOn(project)) {   // 소매 Ⓥ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveV(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveXOn(project)) {   // 소매 Ⓧ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveX(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveZOn(project)) {   // 소매 Ⓩ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveZ(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveYOn(project)) {   // 소매 Ⓨ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveY(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveWOn(project)) {   // 소매 Ⓦ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveW(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveUOn(project)) {   // 소매 Ⓤ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveU(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveTOn(project)) {   // 소매 Ⓣ: 소매길이·설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveT(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveSOn(project)) {   // 소매 Ⓢ: 설정값 입력 — 같은 몸판에서 Ⓡ→Ⓢ 다시 제도
      applySleeveS(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveROn(project)) {   // 소매 Ⓡ: 설정값 입력 — 같은 몸판에서 다시 제도
      applySleeveR(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveQOn(project)) {   // 소매 Ⓠ: 높이 비율 입력 — 같은 몸판에서 Ⓐ→Ⓠ 다시 제도
      applySleeveQ(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleevePOn(project)) {   // 소매 Ⓟ: 소매길이·플레어 계수 입력 — 같은 몸판에서 Ⓐ→Ⓟ 다시 제도
      applySleeveP(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveOOn(project)) {   // 소매 Ⓞ: 소매길이·절개·간격·벌림·박기 끝 입력 — 같은 몸판에서 Ⓐ→Ⓞ 다시 제도
      applySleeveO(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveNOn(project)) {   // 소매 Ⓝ: 소매길이·절개 위치·벌림·박기 끝 입력 — 같은 몸판에서 Ⓐ→Ⓝ 다시 제도
      applySleeveN(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveMOn(project)) {   // 소매 Ⓜ: 소매길이·위팔 둘레·상승 입력 — 같은 몸판에서 Ⓐ→Ⓜ 다시 제도
      applySleeveM(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveLOn(project)) {   // 소매 Ⓛ: 소매길이·위팔 둘레 입력 — 같은 몸판에서 Ⓐ→Ⓛ 다시 제도
      applySleeveL(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveKOn(project)) {   // 소매 Ⓚ: 소매길이·손바닥·상승 입력 — 같은 몸판에서 Ⓐ→Ⓚ 다시 제도
      applySleeveK(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveJOn(project)) {   // 소매 Ⓙ: 소매길이·손바닥·상승 입력 — 같은 몸판에서 Ⓐ→Ⓙ 다시 제도
      applySleeveJ(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveIOn(project)) {   // 소매 Ⓘ: 소매길이·손바닥 입력 — 같은 몸판에서 Ⓐ→Ⓘ 다시 제도
      applySleeveI(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveHOn(project)) {   // 소매 Ⓗ: 소매길이·EL·손바닥·★ 입력 — 같은 몸판에서 Ⓐ→Ⓗ 다시 제도
      applySleeveH(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveGOn(project)) {   // 소매 Ⓖ: 소매길이·턱 분량·★ 입력 — 같은 몸판에서 Ⓐ→Ⓖ 다시 제도
      applySleeveG(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveFOn(project)) {   // 소매 Ⓕ: 소매길이·턱 분량 입력 — 같은 몸판에서 Ⓐ→Ⓕ 다시 제도
      applySleeveF(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveEOn(project)) {   // 소매 Ⓔ: 소매길이만 입력 — 같은 몸판에서 Ⓐ→Ⓔ 다시 제도
      applySleeveE(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveDOn(project)) {   // 소매 Ⓓ: 소매길이만 입력 — 같은 몸판에서 Ⓐ→Ⓓ 다시 제도
      applySleeveD(project);
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveCOn(project)) {   // 소매 Ⓒ: 소매길이·EL 만 입력 — 같은 몸판에서 Ⓐ→Ⓒ 다시 제도
      applySleeveC(project);   // 실패해도 패널·검사 상태를 다시 그린다(차단 표시 반영)
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
      return;
    }
    if (sleeveBOn(project)) {   // 소매 Ⓑ: 소매길이·손바닥 둘레(선택)만 입력 — 같은 몸판에서 Ⓐ→Ⓑ 다시 제도
      if (applySleeveB(project)) { updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); }
      return;
    }
    if (sleeveAOn(project)) {   // 소매 Ⓐ: 소매길이만 입력 — 같은 몸판에서 다시 제도(부리·옆선·소매산 입력은 Ⓐ 에 해당 없음)
      const len = readNum("inpSleeveLength", 10, 90);
      if (!len.valid || !(len.v > 0)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-1")); return; }
      const cf = readCuffInputs();
      if (!cf.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-71", { why: i18n.saved(cf.why) })); return; }
      const eA = readElbowA();
      if (!eA.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-72", { why: i18n.saved(eA.why) })); return; }
      const a = window.sleeveAApply.apply(project, { sleeveLengthCm: len.v, cuff: cf.cuff, elbowLengthCm: eA.v });
      if (!a.ok) { setSleeveNote(i18n.msg("note.ui.sleeve-blocked-2", { sym: "Ⓐ", reason: i18n.saved(a.text) })); return; }
      relayoutSleeve();
      if (typeof render === "function") render();
      setSleeveNote(i18n.msg(cf.cuff ? "note.ui.set-sleeve-note-84" : "note.ui.set-sleeve-note-83", { len: fmtL(len.v) }));
      updateSleevePanel(project); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project); return;
    }
    const st = readSleeveInputs();
    if (!st.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-13")); return; }
    // manual 이면 하부만 갱신하고 cap 은 관리선 재합성(deriveSleeve 로 parametric 회귀 방지).
    if (sleeveManual(project)) {
      const d = project.working.sleeveDraft;
      d.parameters.lower = { sleeveLengthCm: st.len.v, cuffCircumferenceCm: st.cuff.v, sideShape: st.side };
      recomposeSleeveCap();
      if (!sleeveCapInvalid(project)) setSleeveNote(i18n.msg("note.ui.set-sleeve-note-90", { len: fmtL(st.len.v), cuff: fmtL(st.cuff.v) }));
      syncSleeveButtons(); return;
    }
    const c = committedSleeve(project);
    const r = deriveSleeve(project, { sleeveLengthCm: st.len.v, cuffCircumferenceCm: st.cuff.v, sideShape: st.side }, c.cap);
    if (!r.ok) { setSleeveNote(sleeveFailStr(r.reason)); return; }   // 이전 유지
    if (typeof render === "function") render();
    const warn = r.result.warnings.indexOf("narrow-cuff") >= 0;
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-" + (st.side === "gentle" ? (warn ? "78" : "77") : (warn ? "80" : "79")), { len: fmtL(st.len.v), cuff: fmtL(st.cuff.v) }));
    syncSleeveButtons(); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
  }
  // S2 적용(소매산): 위팔 완성둘레 + 소매산 높이로 cap 변환. lower 는 기존(없으면 원형 기준값).
  //   실패(cap 붕괴·교차)하면 이전 소매 형상 유지. 출력 = 이세(사실값, 판정 없음).
  function onApplyCap() {
    const project = designProjectNow();
    if (!project || !window.designSleeve) return;
    if (!sleeveGateOk(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-14")); return; }
    if (sleeveLineOn(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-89", { sym: sleeveLineSymbol(project) })); return; }
    if (sleeveManual(project)) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-15")); return; }
    const st = readCapInputs();
    if (!st.valid) { setSleeveNote(i18n.msg("note.ui.set-sleeve-note-16")); return; }
    const c = committedSleeve(project);
    const rv = refSleeveVals(project);
    const lower = c.lower || { sleeveLengthCm: rv.len, cuffCircumferenceCm: rv.cuff, sideShape: "straight" };
    const r = deriveSleeve(project, lower, { bicepCircumferenceCm: st.bicep.v, capHeightCm: st.capH.v });
    if (!r.ok) { setSleeveNote(sleeveFailStr(r.reason)); return; }   // 원자적: 이전 유지
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-91", { bicep: fmtL(st.bicep.v), capH: fmtL(st.capH.v) }));
    syncSleeveButtons(); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
  }
  function onResetSleeve() {
    const project = designProjectNow(); if (!project || !window.designSleeve) return;
    const rv = refSleeveVals(project); if (!rv) return;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = fmtL(v); };
    setV("inpSleeveLength", rv.len); setV("inpSleeveCuff", rv.cuff); setV("inpSleeveBicep", rv.bicep); setV("inpSleeveCapHeight", rv.capH);
    const sideEl = document.getElementById("selSleeveSide"); if (sideEl) sideEl.value = "straight";
    const wasA = sleeveLineOn(project);
    if (wasA) {   // 소매 Ⓐ·Ⓑ 도 해제 — 라인 선택도 기본으로
      clearOtherSleeveLines(project, null);
      const fam = document.getElementById("selSleeveFamily"); if (fam) { fam.value = SLEEVE_BASE; rebuildSleeveVariantOptions(); }
    }
    project.working.sleeveDraft = null;   // 파생 제거 + working.geometry.sleeve 를 원형 clone
    project.working.geometry.sleeve = JSON.parse(JSON.stringify(project.referenceGeometry.sleeve));
    if (wasA) relayoutSleeve();   // 기본 경로의 «원형 소매로» 동작(카메라 포함)은 그대로 — Ⓐ 해제일 때만 재배치
    if (typeof render === "function") render();
    setSleeveNote(i18n.msg("note.ui.set-sleeve-note-17"));
    syncSleeveLineUI(project);   // Ⓐ 해제 시 확인 정보·적용 버튼 갱신
    syncSleeveButtons(); updateSleeveEaseUI(project); updateSleeveCheckpointUI(project);
  }
  // refresh 훅: 소매 입력 복원(committed 있으면 그것, 없으면 원형 기준값) + 버튼 상태.
  function updateSleevePanel(project) {
    if (!project) return;
    const setIf = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = fmtL(v); };
    const c = committedSleeve(project);
    const rv = refSleeveVals(project) || { len: 0, cuff: 0, bicep: 0, capH: 0 };
    const lw = c.has ? c.lower : null;
    setIf("inpSleeveLength", lw ? lw.sleeveLengthCm : rv.len); setIf("inpSleeveCuff", lw ? lw.cuffCircumferenceCm : rv.cuff);
    const sideEl = document.getElementById("selSleeveSide");
    if (sideEl && document.activeElement !== sideEl) sideEl.value = lw ? (lw.sideShape || "straight") : "straight";
    const cap = c.has ? c.cap : null;
    setIf("inpSleeveBicep", cap ? cap.bicepCircumferenceCm : rv.bicep); setIf("inpSleeveCapHeight", cap ? cap.capHeightCm : rv.capH);
    const sa = sleeveAOn(project) ? project.working.sleeveA : null;
    if (sa) {   // 소매 Ⓐ: 입력칸은 Ⓐ 결과 값(소매폭 = 부리폭 · 소매산 높이)을 읽기 전용으로 보여 준다
      setIf("inpSleeveLength", sa.parameters.sleeveLengthCm);
      syncCuffInputs(sa);
      const elA = document.getElementById("inpSleeveElbow");   // EL 이 실제로 그려진 Ⓐ 만 입력칸에 되돌린다(EL 없는 옛 저장본·짧은 소매는 칸을 건드리지 않음 — 다른 라인과 칸을 공유)
      if (elA && document.activeElement !== elA && !sa.blocked && Number.isFinite(sa.parameters.elbowLengthCm)) elA.value = String(sa.parameters.elbowLengthCm);
      if (!sa.blocked) { setIf("inpSleeveCuff", sa.meta.bicepCm); setIf("inpSleeveBicep", sa.meta.bicepCm); setIf("inpSleeveCapHeight", sa.meta.capHeightCm); }
      setSleeveNote(sa.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓐ", reason: i18n.saved(sa.blocked.text) }) : sa.parameters.cuff ? i18n.msg("note.ui.set-sleeve-note-69") : i18n.msg("note.ui.set-sleeve-note-70"));
    }
    else if (sleeveVOn(project)) {   // 소매 Ⓥ: 소매길이(공용 칸) + 설정값 칸(입력 원문) · 부리 = 소맷부리 실측 합 · 소매폭 = 뒤 + 앞(읽기 전용)
      const sv = project.working.sleeveV, src = sv.blocked && sv.blocked.attemptedInputs ? sv.blocked.attemptedInputs : sv.parameters;
      (window.sleeveVApply ? window.sleeveVApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveV_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!sv.blocked) { setIf("inpSleeveCuff", sv.meta.seams.cuff.totalCm); setIf("inpSleeveBicep", sv.meta.widthCm.total); setIf("inpSleeveCapHeight", sv.meta.capHeight.cm); }
      setSleeveNote(sv.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓥ", reason: i18n.saved(sv.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-44"));
    }
    else if (sleeveZOn(project)) {   // 소매 Ⓩ: 소매길이(공용 칸 = 어깨 연장) + 설정값 칸(입력 원문) · 부리 = 새 팔구멍(소맷부리) 둘레(실측, 읽기 전용) · 소매폭·소매산 높이 = 해당 없음(별도 소매 조각 없음)
      const sz = project.working.sleeveZ, src = sz.blocked && sz.blocked.attemptedInputs ? sz.blocked.attemptedInputs : sz.parameters;
      (window.sleeveZApply ? window.sleeveZApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveZ_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!sz.blocked) { setIf("inpSleeveCuff", sz.meta.seams.opening.total); ["inpSleeveBicep", "inpSleeveCapHeight"].forEach(id => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = ""; }); }
      setSleeveNote(sz.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓩ", reason: i18n.saved(sz.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-45"));
    }
    else if (sleeveYOn(project)) {   // 소매 Ⓨ: 소매길이(공용 칸 = 어깨 연장) + 설정값 칸(입력 원문) · 부리 = 새 팔구멍 둘레(실측, 읽기 전용) · 소매폭·소매산 높이 = 해당 없음(별도 소매 조각 없음)
      const sy = project.working.sleeveY, src = sy.blocked && sy.blocked.attemptedInputs ? sy.blocked.attemptedInputs : sy.parameters;
      (window.sleeveYApply ? window.sleeveYApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveY_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!sy.blocked) { setIf("inpSleeveCuff", sy.meta.seams.opening.total); ["inpSleeveBicep", "inpSleeveCapHeight"].forEach(id => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = ""; }); }
      setSleeveNote(sy.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓨ", reason: i18n.saved(sy.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-46"));
    }
    else if (sleeveXOn(project)) {   // 소매 Ⓧ: 소매길이(공용 칸) + 설정값 칸(입력 원문) · 부리 = 소맷부리 둘레 관찰값 · 소매폭 = 뒤 + 앞(읽기 전용) · 소매산 높이 = 적용 안 됨
      const sx = project.working.sleeveX, src = sx.blocked && sx.blocked.attemptedInputs ? sx.blocked.attemptedInputs : sx.parameters;
      (window.sleeveXApply ? window.sleeveXApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveX_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!sx.blocked) { setIf("inpSleeveCuff", sx.meta.circumference.cuffCm); setIf("inpSleeveBicep", sx.meta.widthCm.total); const ch = document.getElementById("inpSleeveCapHeight"); if (ch && document.activeElement !== ch) ch.value = ""; }
      setSleeveNote(sx.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓧ", reason: i18n.saved(sx.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-47"));
    }
    else if (sleeveWOn(project)) {   // 소매 Ⓦ: 소매길이(공용 칸) + 설정값 칸(입력 원문) · 부리 = 소맷부리 실측 합 · 소매폭 = 뒤 + 앞(읽기 전용)
      const sw = project.working.sleeveW, src = sw.blocked && sw.blocked.attemptedInputs ? sw.blocked.attemptedInputs : sw.parameters;
      (window.sleeveWApply ? window.sleeveWApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveW_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!sw.blocked) { setIf("inpSleeveCuff", sw.meta.seams.cuff.totalCm); setIf("inpSleeveBicep", sw.meta.widthCm.total); setIf("inpSleeveCapHeight", sw.meta.capHeight.cm); }
      setSleeveNote(sw.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓦ", reason: i18n.saved(sw.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-48"));
    }
    else if (sleeveUOn(project)) {   // 소매 Ⓤ: Ⓣ 와 같은 표시 · 자기 칸(inpSleeveU_<key>)
      const su = project.working.sleeveU, src = su.blocked && su.blocked.attemptedInputs ? su.blocked.attemptedInputs : su.parameters;
      (window.sleeveUApply ? window.sleeveUApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveU_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!su.blocked) { setIf("inpSleeveCuff", su.meta.cuff.totalCm); setIf("inpSleeveBicep", su.meta.widthCm); setIf("inpSleeveCapHeight", su.meta.capHeight.cm); }
      setSleeveNote(su.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓤ", reason: i18n.saved(su.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-49"));
    }
    else if (sleeveTOn(project)) {   // 소매 Ⓣ: 소매길이(공용 칸) + 설정값 칸(입력 원문) · 부리 완성둘레 = 소맷부리 실측(읽기 전용)
      const st = project.working.sleeveT, src = st.blocked && st.blocked.attemptedInputs ? st.blocked.attemptedInputs : st.parameters;
      (window.sleeveTApply ? window.sleeveTApply.keys() : []).forEach(k => { const el = document.getElementById(k === "sleeveLengthCm" ? "inpSleeveLength" : "inpSleeveT_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!st.blocked) { setIf("inpSleeveCuff", st.meta.cuff.totalCm); setIf("inpSleeveBicep", st.meta.widthCm); setIf("inpSleeveCapHeight", st.meta.capHeight.cm); }
      setSleeveNote(st.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓣ", reason: i18n.lazy(() => window.sleeveTApply.viewText(st.blocked.text, st.blocked.reason)) }) : i18n.msg("note.ui.set-sleeve-note-50"));
    }
    else if (sleeveSOn(project)) {   // 소매 Ⓢ: Ⓡ 설정값 칸 + Ⓢ 칸(입력 원문) · 부리 완성둘레 = 소맷부리 곡선 실측(읽기 전용)
      const ss = project.working.sleeveS, src = ss.blocked && ss.blocked.attemptedInputs ? ss.blocked.attemptedInputs : ss.parameters;
      (window.sleeveRApply ? window.sleeveRApply.KEYS : []).forEach(k => { const el = document.getElementById("inpSleeveR_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      (window.sleeveSApply ? window.sleeveSApply.S_KEYS : []).forEach(k => { const el = document.getElementById("inpSleeveS_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!ss.blocked) { setIf("inpSleeveLength", ss.meta.sleeveLengthCm); setIf("inpSleeveCuff", ss.meta.cuff.measuredHemCm); setIf("inpSleeveBicep", ss.meta.widthCm); setIf("inpSleeveCapHeight", ss.meta.capHeightCm); }
      setSleeveNote(ss.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓢ", reason: i18n.saved(ss.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-51"));
    }
    else if (sleeveROn(project)) {   // 소매 Ⓡ: 입력칸은 설정값(입력 원문) · 공용 소매길이 칸은 쓰지 않는다 · 부리 완성둘레 = 소맷부리 곡선 실측(읽기 전용)
      const sr = project.working.sleeveR, src = sr.blocked && sr.blocked.attemptedInputs ? sr.blocked.attemptedInputs : sr.parameters;
      (window.sleeveRApply ? window.sleeveRApply.KEYS : []).forEach(k => { const el = document.getElementById("inpSleeveR_" + k); if (el && document.activeElement !== el && src && src[k] != null) el.value = String(src[k]); });
      if (!sr.blocked) { setIf("inpSleeveLength", sr.meta.sleeveLengthCm); setIf("inpSleeveCuff", sr.meta.cuff.measuredHemCm); setIf("inpSleeveBicep", sr.meta.widthCm); setIf("inpSleeveCapHeight", sr.meta.capHeightCm); }
      setSleeveNote(sr.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓡ", reason: i18n.saved(sr.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-52"));
    }
    else if (sleeveQOn(project)) {   // 소매 Ⓠ: 입력칸은 높이 비율(입력 원문) · 소매길이 칸은 쓰지 않는다(결과 중심 길이를 읽기 전용 표시)
      const sq = project.working.sleeveQ, qe = document.getElementById("inpSleeveQRatio");
      if (!sq.blocked) { if (qe && document.activeElement !== qe) qe.value = String(sq.parameters.heightRatio); setIf("inpSleeveCuff", sq.meta.hem.lengthCm); setIf("inpSleeveBicep", sq.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      if (sq.blocked) { const at = sq.blocked.attemptedInputs; if (qe && document.activeElement !== qe && at && at.heightRatio != null) qe.value = String(at.heightRatio); }
      setSleeveNote(sq.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓠ", reason: i18n.saved(sq.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-53"));
    }
    else if (sleevePOn(project)) {   // 소매 Ⓟ: 입력칸은 소매길이·플레어 계수(입력 원문), 소매부리 완성둘레 = 소맷부리 곡선 실측(읽기 전용)
      const sp = project.working.sleeveP;
      const ke = document.getElementById("inpSleevePFlare");
      if (!sp.blocked) { setIf("inpSleeveLength", sp.parameters.sleeveLengthCm); if (ke && document.activeElement !== ke) ke.value = String(sp.parameters.flareRatio); setIf("inpSleeveCuff", sp.meta.hem.lengthCm); setIf("inpSleeveBicep", sp.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      if (sp.blocked) {   // 차단 중: 거부된 입력 원문(없으면 Ⓟ 의 마지막 적용값)으로 되돌린다(다음 적용이 몰래 다른 값으로 가지 않게).
        const le = document.getElementById("inpSleeveLength"), at = sp.blocked.attemptedInputs;
        if (le && document.activeElement !== le) le.value = String(at && at.sleeveLength != null ? at.sleeveLength : sp.parameters.sleeveLengthCm);
        if (ke && document.activeElement !== ke && at && at.flareRatio != null) ke.value = String(at.flareRatio);
      }
      setSleeveNote(sp.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓟ", reason: i18n.saved(sp.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-54"));
    }
    else if (sleeveOOn(project)) {   // 소매 Ⓞ: 입력칸은 소매길이 + 절개·간격·벌림·박기 끝(입력 원문), 소매부리 완성둘레 = 턱 접은 봉제 길이(실측, 읽기 전용)
      const so = project.working.sleeveO;
      const setRaw = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el && v != null) el.value = String(v); };
      if (!so.blocked) { setIf("inpSleeveLength", so.parameters.sleeveLengthCm); SLEEVE_O_FIELDS.forEach(f => setRaw(f[1], so.parameters[f[0]])); setIf("inpSleeveCuff", so.meta.hem.sewnCm); setIf("inpSleeveBicep", so.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      if (so.blocked) {   // 차단 중: 거부된 입력 원문(없으면 Ⓞ 의 마지막 적용값)으로 되돌린다(다음 적용이 몰래 다른 값으로 가지 않게).
        const at = so.blocked.attemptedInputs;
        setRaw("inpSleeveLength", at && at.sleeveLength != null ? at.sleeveLength : so.parameters.sleeveLengthCm);
        if (at) SLEEVE_O_FIELDS.forEach(f => setRaw(f[1], at[f[0]]));
      }
      setSleeveNote(so.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓞ", reason: i18n.saved(so.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-55"));
    }
    else if (sleeveNOn(project)) {   // 소매 Ⓝ: 입력칸은 소매길이 + 절개 위치·벌림·박기 끝(입력 원문), 소매부리 완성둘레 = 턱 접은 봉제 길이(실측, 읽기 전용)
      const sn = project.working.sleeveN;
      const setRaw = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el && v != null) el.value = String(v); };
      if (!sn.blocked) { setIf("inpSleeveLength", sn.parameters.sleeveLengthCm); SLEEVE_N_FIELDS.forEach(f => setRaw(f[1], sn.parameters[f[0]])); setIf("inpSleeveCuff", sn.meta.hem.sewnCm); setIf("inpSleeveBicep", sn.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      if (sn.blocked) {   // 차단 중: 공용 갱신이 소매길이 칸을 원형 값으로 바꿔 놓는다 — 거부된 입력 원문(없으면 Ⓝ 의 마지막 적용값)으로 되돌린다(다음 적용이 몰래 다른 값으로 가지 않게).
        const at = sn.blocked.attemptedInputs;
        setRaw("inpSleeveLength", at && at.sleeveLength != null ? at.sleeveLength : sn.parameters.sleeveLengthCm);
        if (at) SLEEVE_N_FIELDS.forEach(f => setRaw(f[1], at[f[0]]));
      }
      setSleeveNote(sn.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓝ", reason: i18n.saved(sn.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-56"));
    }
    else if (sleeveMOn(project)) {   // 소매 Ⓜ: 입력칸은 소매길이·위팔 둘레·상승(입력 원문), 소맷부리 = 곡선 실측(읽기 전용)
      const sm = project.working.sleeveM;
      const ae = document.getElementById("inpSleeveUpperArm"), rie = document.getElementById("inpSleeveRise");
      if (!sm.blocked) { setIf("inpSleeveLength", sm.parameters.sleeveLengthCm); if (ae && document.activeElement !== ae) ae.value = String(sm.parameters.upperArmCm); if (rie && document.activeElement !== rie) rie.value = String(sm.parameters.riseCm); setIf("inpSleeveCuff", sm.meta.hem.lengthCm); setIf("inpSleeveBicep", sm.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      if (sm.blocked) {   // 차단 중: 공용 갱신이 소매길이 칸을 원형 값으로 바꿔 놓는다 — 거부된 입력 원문(없으면 Ⓜ 의 마지막 적용값)으로 되돌린다(다음 적용이 몰래 다른 값으로 가지 않게).
        const le = document.getElementById("inpSleeveLength"), at = sm.blocked.attemptedInputs;
        if (le && document.activeElement !== le) le.value = String(at && at.sleeveLength != null ? at.sleeveLength : sm.parameters.sleeveLengthCm);
        if (ae && document.activeElement !== ae && at && at.upperArm != null) ae.value = String(at.upperArm);
        if (rie && document.activeElement !== rie && at && at.rise != null) rie.value = String(at.rise);
      }
      setSleeveNote(sm.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓜ", reason: i18n.saved(sm.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-57"));
    }
    else if (sleeveLOn(project)) {   // 소매 Ⓛ: 입력칸은 소매길이·위팔 둘레(입력 원문), 소맷부리 = 곡선 실측(읽기 전용)
      const sl = project.working.sleeveL;
      const ae = document.getElementById("inpSleeveUpperArm");
      if (!sl.blocked) { setIf("inpSleeveLength", sl.parameters.sleeveLengthCm); if (ae && document.activeElement !== ae) ae.value = String(sl.parameters.upperArmCm); setIf("inpSleeveCuff", sl.meta.hem.lengthCm); setIf("inpSleeveBicep", sl.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      if (sl.blocked) {   // 차단 중: 위의 공용 갱신이 소매길이 칸을 원형 값으로 바꿔 놓는다 — 거부된 입력 원문(없으면 Ⓛ 의 마지막 적용값)으로 되돌려, 다음 적용이 몰래 다른 길이로 가지 않게 한다.
        const le = document.getElementById("inpSleeveLength"), at = sl.blocked.attemptedInputs;
        if (le && document.activeElement !== le) le.value = String(at && at.sleeveLength != null ? at.sleeveLength : sl.parameters.sleeveLengthCm);
        if (ae && document.activeElement !== ae && at && at.upperArm != null) ae.value = String(at.upperArm);
      }
      setSleeveNote(sl.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓛ", reason: i18n.saved(sl.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-58"));
    }
    else if (sleeveKOn(project)) {   // 소매 Ⓚ: 입력칸은 소매길이·손바닥·상승(입력 원문), 소맷부리 = 곡선 실측(읽기 전용)
      const sk = project.working.sleeveK;
      const putK = (id, v) => { const e = document.getElementById(id); if (e && document.activeElement !== e && !sk.blocked) e.value = String(v); };
      if (!sk.blocked) { setIf("inpSleeveLength", sk.parameters.sleeveLengthCm); setIf("inpSleeveCuff", sk.meta.hem.lengthCm); setIf("inpSleeveBicep", sk.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      putK("inpSleeveHPalm", sk.parameters.palmCircumferenceCm); putK("inpSleeveRise", sk.parameters.riseCm);
      setSleeveNote(sk.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓚ", reason: i18n.saved(sk.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-59"));
    }
    else if (sleeveJOn(project)) {   // 소매 Ⓙ: 입력칸은 소매길이·손바닥·상승(입력 원문), 소맷부리 = 직선 1.7●(읽기 전용)
      const sj = project.working.sleeveJ;
      const put = (id, v) => { const e = document.getElementById(id); if (e && document.activeElement !== e && !sj.blocked) e.value = String(v); };
      if (!sj.blocked) { setIf("inpSleeveLength", sj.parameters.sleeveLengthCm); setIf("inpSleeveCuff", sj.meta.hem.lengthCm); setIf("inpSleeveBicep", sj.meta.widthAfterCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      put("inpSleeveHPalm", sj.parameters.palmCircumferenceCm); put("inpSleeveRise", sj.parameters.riseCm);
      setSleeveNote(sj.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓙ", reason: i18n.saved(sj.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-60"));
    }
    else if (sleeveIOn(project)) {   // 소매 Ⓘ: 입력칸은 소매길이·손바닥(입력 원문), 소맷부리 = 곡선 실측(읽기 전용)
      const si = project.working.sleeveI;
      const pe = document.getElementById("inpSleeveHPalm");
      if (!si.blocked) { setIf("inpSleeveLength", si.parameters.sleeveLengthCm); if (pe && document.activeElement !== pe) pe.value = String(si.parameters.palmCircumferenceCm); setIf("inpSleeveCuff", si.meta.hem.lengthCm); setIf("inpSleeveBicep", si.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      setSleeveNote(si.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓘ", reason: i18n.saved(si.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-61"));
    }
    else if (sleeveHOn(project)) {   // 소매 Ⓗ: 입력칸은 소매길이·EL·손바닥·★(입력 원문), 소맷부리 = 곡선 실측(읽기 전용)
      const sh = project.working.sleeveH;
      const put = (id, v) => { const e = document.getElementById(id); if (e && document.activeElement !== e && !sh.blocked) e.value = String(v); };
      if (!sh.blocked) { setIf("inpSleeveLength", sh.parameters.sleeveLengthCm); setIf("inpSleeveCuff", sh.meta.hem.lengthCm); setIf("inpSleeveBicep", sh.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      put("inpSleeveElbow", sh.parameters.elbowLengthCm); put("inpSleeveHPalm", sh.parameters.palmCircumferenceCm); put("inpSleeveDrop", sh.parameters.dropCm);
      setSleeveNote(sh.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓗ", reason: i18n.saved(sh.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-62"));
    }
    else if (sleeveGOn(project)) {   // 소매 Ⓖ: 입력칸은 소매길이·턱·★(입력 원문), 소매폭·소맷부리는 Ⓐ 그대로(읽기 전용)
      const sg = project.working.sleeveG;
      const tkEl = document.getElementById("inpSleeveTuck"), stEl = document.getElementById("inpSleeveStar");
      if (!sg.blocked) { setIf("inpSleeveLength", sg.parameters.sleeveLengthCm); if (tkEl && document.activeElement !== tkEl) tkEl.value = String(sg.parameters.tuckCm); if (stEl && document.activeElement !== stEl) stEl.value = String(sg.parameters.starCm); setIf("inpSleeveCuff", sg.meta.hemCm); setIf("inpSleeveBicep", sg.meta.widthAfterCm); setIf("inpSleeveCapHeight", sg.meta.capHeightAfterCm); }
      setSleeveNote(sg.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓖ", reason: i18n.saved(sg.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-63"));
    }
    else if (sleeveFOn(project)) {   // 소매 Ⓕ: 입력칸은 소매길이·턱 분량(입력 원문), 소매폭·소맷부리는 Ⓕ 결과 값을 읽기 전용으로
      const sf = project.working.sleeveF;
      const tkEl = document.getElementById("inpSleeveTuck");
      if (!sf.blocked) { setIf("inpSleeveLength", sf.parameters.sleeveLengthCm); if (tkEl && document.activeElement !== tkEl) tkEl.value = String(sf.parameters.tuckCm); setIf("inpSleeveCuff", sf.meta.hemCm); setIf("inpSleeveBicep", sf.meta.widthAfterCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      setSleeveNote(sf.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓕ", reason: i18n.saved(sf.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-64"));
    }
    else if (sleeveEOn(project)) {   // 소매 Ⓔ: 입력칸은 소매길이, 소매폭·소맷부리는 Ⓔ 결과 값을 읽기 전용으로
      const se = project.working.sleeveE;
      if (!se.blocked) { setIf("inpSleeveLength", se.parameters.sleeveLengthCm); setIf("inpSleeveCuff", se.meta.hemCm); setIf("inpSleeveBicep", se.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      setSleeveNote(se.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓔ", reason: i18n.saved(se.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-65"));
    }
    else if (sleeveDOn(project)) {   // 소매 Ⓓ: 입력칸은 소매길이(입력 원문), 소매폭·소맷부리 둘레는 Ⓓ 결과 값을 읽기 전용으로
      const sd = project.working.sleeveD;
      if (!sd.blocked) { setIf("inpSleeveLength", sd.parameters.sleeveLengthCm); setIf("inpSleeveCuff", sd.meta.hemCm); setIf("inpSleeveBicep", sd.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      setSleeveNote(sd.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓓ", reason: i18n.saved(sd.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-66"));
    }
    else if (sleeveCOn(project)) {   // 소매 Ⓒ: 입력칸은 소매길이·EL(사용자 입력 원문), 소매폭·소맷부리 둘레는 Ⓒ 결과 값을 읽기 전용으로
      const sc = project.working.sleeveC;
      if (!sc.blocked) setIf("inpSleeveLength", sc.parameters.sleeveLengthCm);   // 차단 중에는 사용자가 입력한(잘못된) 값을 지우지 않는다
      const elEl = document.getElementById("inpSleeveElbow");
      if (elEl && document.activeElement !== elEl && !sc.blocked) elEl.value = String(sc.parameters.elbowLengthCm);   // 차단 중에는 사용자가 입력한(잘못된) 값을 지우지 않는다
      if (!sc.blocked) { setIf("inpSleeveCuff", sc.meta.hemCm); setIf("inpSleeveBicep", sc.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      setSleeveNote(sc.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓒ", reason: i18n.saved(sc.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-67"));
    }
    else if (sleeveBOn(project)) {   // 소매 Ⓑ: 입력칸은 Ⓑ 결과 값(소매폭·소맷부리 둘레)을 읽기 전용으로 보여 준다. 손바닥 둘레는 입력값 그대로(반올림 표시로 값이 변하지 않게 원문).
      const sb = project.working.sleeveB;
      setIf("inpSleeveLength", sb.parameters.sleeveLengthCm);
      const palmEl = document.getElementById("inpSleevePalm");
      if (palmEl && document.activeElement !== palmEl) palmEl.value = sb.parameters.palmCircumferenceCm === null ? "" : String(sb.parameters.palmCircumferenceCm);
      if (!sb.blocked) { setIf("inpSleeveCuff", sb.meta.hemCm); setIf("inpSleeveBicep", sb.meta.widthCm); const ch = document.getElementById("inpSleeveCapHeight"); if (ch) ch.value = ""; }
      setSleeveNote(sb.blocked ? i18n.msg("note.ui.sleeve-blocked-1", { sym: "Ⓑ", reason: i18n.saved(sb.blocked.text) }) : i18n.msg("note.ui.set-sleeve-note-68"));
    }
    else if (sleeveCapInvalid(project)) setSleeveNote(i18n.msg("note.ui.set-sleeve-note-87", { reason: capInvalidReasonStr(project.working.sleeveDraft.capInvalidReason) }));
    else if (sleeveManual(project)) setSleeveNote(i18n.msg("note.ui.set-sleeve-note-18"));
    else if (!c.has) setSleeveNote(sleeveGateOk(project) ? i18n.msg("note.ui.sleeve-base-note") : i18n.msg("note.ui.sleeve-gate-note"));
    else if (!cap) setSleeveNote(i18n.msg("note.ui.set-sleeve-note-19"));
    syncSleeveLineUI(project);
    syncSleeveButtons();
    syncSleeveModeUI(project);
    updateSleeveCheckpointUI(project);
  }

  // ── 소매 모양 완료 체크포인트(S5, sleeveCheckpoint) ──
  function sleeveCPFailStr(reason) {
    const m = { "no-bodice": t("err.ui.no-bodice-2"), "bodice-stale": t("err.ui.bodice-stale-2"), "no-sleeve": t("err.ui.no-sleeve-2"),
      "source-mismatch": t("err.ui.source-mismatch-2"), "cap-invalid": t("err.ui.cap-invalid-2"), "manual-line-missing": t("err.ui.manual-line-missing"),
      "cap-unmeasured": t("err.ui.cap-unmeasured-2"),
      "manual-edit-base-stale": t("err.ui.manual-edit-base-stale"), "manual-edit-base-invalid": t("err.ui.manual-edit-base-invalid"),
      "manual-edit-replay-mismatch": t("err.ui.manual-edit-replay-mismatch"), "edit-base-hash": t("err.ui.edit-base-hash"), "manual-edit-split-moved": t("err.ui.manual-edit-split-moved"), "self-intersection": t("err.ui.self-intersection-3"), "ease-unmeasured": t("err.ui.ease-unmeasured"), "no-project": t("err.ui.no-project"),
      "sleeve-a-blocked": t("err.ui.sleeve-a-blocked"),
      "sleeve-x-blocked": t("err.ui.sleeve-x-blocked"), "sleeve-z-blocked": t("err.ui.sleeve-z-blocked"), "sleeve-z-redraft-failed": t("err.ui.sleeve-z-redraft-failed"), "sleeve-z-geometry-mismatch": t("err.ui.sleeve-z-geometry-mismatch"), "sleeve-y-blocked": t("err.ui.sleeve-y-blocked"), "sleeve-y-redraft-failed": t("err.ui.sleeve-y-redraft-failed"), "sleeve-y-geometry-mismatch": t("err.ui.sleeve-y-geometry-mismatch"), "sleeve-piece-unexpected": t("err.ui.sleeve-piece-unexpected"), "sleeve-x-redraft-failed": t("err.ui.sleeve-x-redraft-failed"), "sleeve-x-geometry-mismatch": t("err.ui.sleeve-x-geometry-mismatch"), "gusset-missing": t("err.ui.gusset-missing"), "derived-bodice-missing": t("err.ui.derived-bodice-missing"),
      "sleeve-w-blocked": t("err.ui.sleeve-w-blocked"), "sleeve-w-redraft-failed": t("err.ui.sleeve-w-redraft-failed"), "sleeve-w-geometry-mismatch": t("err.ui.sleeve-w-geometry-mismatch"), "sleeve-preset-unsupported": t("err.ui.sleeve-preset-unsupported"),
      "invalid-sleeve-length": t("err.ui.invalid-length"), "sleeve-a-redraft-failed": t("err.ui.sleeve-a-redraft-failed"), "sleeve-a-geometry-mismatch": t("err.ui.sleeve-a-geometry-mismatch"),
      "no-module": t("err.ui.no-module"),
      "sleeve-b-blocked": t("err.ui.sleeve-b-blocked"), "sleeve-b-redraft-failed": t("err.ui.sleeve-b-redraft-failed"),
      "sleeve-b-geometry-mismatch": t("err.ui.sleeve-b-geometry-mismatch"), "invalid-palm-circumference": t("err.ui.invalid-palm-circumference"),
      "sleeve-line-conflict": t("err.ui.sleeve-line-conflict"),
      "sleeve-c-blocked": t("err.ui.sleeve-c-blocked"), "sleeve-c-redraft-failed": t("err.ui.sleeve-c-redraft-failed"),
      "sleeve-c-geometry-mismatch": t("err.ui.sleeve-c-geometry-mismatch"), "sleeve-d-blocked": t("err.ui.sleeve-d-blocked"), "sleeve-d-redraft-failed": t("err.ui.sleeve-d-redraft-failed"), "sleeve-d-geometry-mismatch": t("err.ui.sleeve-d-geometry-mismatch"), "sleeve-e-blocked": t("err.ui.sleeve-e-blocked"), "sleeve-e-redraft-failed": t("err.ui.sleeve-e-redraft-failed"), "sleeve-e-geometry-mismatch": t("err.ui.sleeve-e-geometry-mismatch"), "sleeve-f-blocked": t("err.ui.sleeve-f-blocked"), "sleeve-f-redraft-failed": t("err.ui.sleeve-f-redraft-failed"), "sleeve-f-geometry-mismatch": t("err.ui.sleeve-f-geometry-mismatch"), "invalid-tuck": t("err.ui.invalid-tuck"), "sleeve-g-blocked": t("err.ui.sleeve-g-blocked"), "sleeve-g-redraft-failed": t("err.ui.sleeve-g-redraft-failed"), "sleeve-g-geometry-mismatch": t("err.ui.sleeve-g-geometry-mismatch"), "invalid-star": t("err.ui.invalid-star"), "sleeve-h-blocked": t("err.ui.sleeve-h-blocked"), "sleeve-h-redraft-failed": t("err.ui.sleeve-h-redraft-failed"), "sleeve-h-geometry-mismatch": t("err.ui.sleeve-h-geometry-mismatch"), "sleeve-i-blocked": t("err.ui.sleeve-i-blocked"), "sleeve-j-blocked": t("err.ui.sleeve-j-blocked"), "sleeve-j-redraft-failed": t("err.ui.sleeve-j-redraft-failed"), "sleeve-j-geometry-mismatch": t("err.ui.sleeve-j-geometry-mismatch"), "sleeve-k-blocked": t("err.ui.sleeve-k-blocked"), "sleeve-k-redraft-failed": t("err.ui.sleeve-k-redraft-failed"), "sleeve-k-geometry-mismatch": t("err.ui.sleeve-k-geometry-mismatch"), "sleeve-l-blocked": t("err.ui.sleeve-l-blocked"), "sleeve-l-redraft-failed": t("err.ui.sleeve-l-redraft-failed"), "sleeve-l-geometry-mismatch": t("err.ui.sleeve-l-geometry-mismatch"), "sleeve-m-blocked": t("err.ui.sleeve-m-blocked"), "sleeve-m-redraft-failed": t("err.ui.sleeve-m-redraft-failed"), "sleeve-m-geometry-mismatch": t("err.ui.sleeve-m-geometry-mismatch"), "sleeve-n-blocked": t("err.ui.sleeve-n-blocked"), "sleeve-n-redraft-failed": t("err.ui.sleeve-n-redraft-failed"), "sleeve-n-geometry-mismatch": t("err.ui.sleeve-n-geometry-mismatch"), "hem-unmeasured": t("err.ui.hem-unmeasured"), "hem-length-mismatch": t("err.ui.hem-length-mismatch"), "sleeve-o-blocked": t("err.ui.sleeve-o-blocked"), "sleeve-o-redraft-failed": t("err.ui.sleeve-o-redraft-failed"), "sleeve-o-geometry-mismatch": t("err.ui.sleeve-o-geometry-mismatch"), "length-mismatch": t("err.ui.length-mismatch"), "sleeve-p-blocked": t("err.ui.sleeve-p-blocked"), "sleeve-p-redraft-failed": t("err.ui.sleeve-p-redraft-failed"), "sleeve-p-geometry-mismatch": t("err.ui.sleeve-p-geometry-mismatch"), "sleeve-q-blocked": t("err.ui.sleeve-q-blocked"), "sleeve-q-redraft-failed": t("err.ui.sleeve-q-redraft-failed"), "sleeve-q-geometry-mismatch": t("err.ui.sleeve-q-geometry-mismatch"), "sleeve-i-redraft-failed": t("err.ui.sleeve-i-redraft-failed"), "sleeve-i-geometry-mismatch": t("err.ui.sleeve-i-geometry-mismatch"), "invalid-elbow-length": t("err.ui.invalid-elbow-length") };
    // Ⓡ·Ⓢ·Ⓣ·Ⓤ·Ⓥ 는 위 표에 없다 — 코드(sleeve-t-blocked)를 그대로 보이지 않고 기호를 넣은 공용 문구로 말한다.
    const g = !m[reason] && /^sleeve-([a-z])-(blocked|redraft-failed|geometry-mismatch)$/.exec(reason || "");
    if (g) return i18n.t("err.ui.sleeve-line-" + g[2], { sym: String.fromCharCode(0x24B6 + g[1].charCodeAt(0) - 97) });
    return m[reason] || reason;
  }
  window.sleeveFailText = sleeveCPFailStr;   // 소매 분리·외곽 판정 보류 이유를 같은 문구로(sleeveSplit.sleeveRef)
  // 소매 완료 상태 문구(2c · 2026-12-01): 라인/기본 × 수동 외곽 수정 유무 — 갈래마다 키 하나.
  function sleeveDoneMsg(res) {
    const preset = window.sleeveCheckpoint.kindOf(res) === "preset", p = { v: res.sourceBlock.version != null ? res.sourceBlock.version : "?" };
    if (preset) p.sym = presetSymbolOfResult(res);
    if (res.manualEdit) p.n = res.manualEdit.ops.length;
    return preset ? (res.manualEdit ? i18n.msg("note.ui.sleeve-status-done-preset-edit", p) : i18n.msg("note.ui.sleeve-status-done-preset", p))
      : (res.manualEdit ? i18n.msg("note.ui.sleeve-status-done-edit", p) : i18n.msg("note.ui.sleeve-status-done", p));
  }
  function updateSleeveCheckpointUI(project) {
    const checkNote = document.getElementById("designSleeveCheckNote");
    const statusNote = document.getElementById("designSleeveStatusNote");
    const btn = document.getElementById("btnCompleteSleeve");
    if (!project || !window.sleeveCheckpoint) { if (btn) btn.disabled = true; if (checkNote) brief(checkNote, "", ""); if (statusNote) brief(statusNote, i18n.msg("note.brief.not-done"), i18n.msg("inspector.insp.design-sleeve-status-note"), null); miKeep("sleeve", false, project); return; }
    if (window.sleeveOutlineEdit) window.sleeveOutlineEdit.prune(project);   // 소매를 새로 적용했으면 낡은 수동 외곽 수정 해제(다른 형상에 옮기지 않음)
    const c = window.sleeveCheckpoint.check(project);
    const sgn = v => (v >= 0 ? "+" : "") + fmtL(v);
    const ed = c._edit || null, dropped = project.working.sleeveEditDropped || null;
    // 짧은 줄: 통과 = «✓ 검사 통과» · 걸림 = 첫 사유 자체(접혀도 끝까지 읽힘). 실측·기존 문장은 «자세히».
    const why0 = c.fails.length ? i18n.lazy(() => sleeveCPFailStr(c.fails[0])) : "";
    const showCheck = long => brief(checkNote, c.ok ? i18n.msg("note.brief.check-ok") : why0, long, c.ok ? "ok" : "warn");
    if (checkNote) {
      if (ed) {   // 수동 외곽 수정 = 현재 형상 실측(프리셋 예측값 아님)
        const m = c._measure || {}, attach = sleeveVOn(project) || sleeveWOn(project);
        showCheck(i18n.lazy(() => {
          const parts = [i18n.t("note.ui.sc-edit-head", { n: ed.ops.length })];
          if (c.capLengths) parts.push(i18n.t(attach ? "note.ui.sc-attach-len" : "note.ui.sc-cap-len", { f: fmtL(c.capLengths.front), b: fmtL(c.capLengths.back), total: fmtL(c.capLengths.total) }));
          if (c.ease) parts.push(i18n.t("note.ui.sc-ease", { f: sgn(c.ease.front), b: sgn(c.ease.back), total: sgn(c.ease.total) }));
          if (m.cuff != null) parts.push(i18n.t("note.ui.sc-cuff", { v: fmtL(m.cuff) }));
          if (m.sideFront != null || m.sideBack != null) parts.push(i18n.t("note.ui.sc-side", { f: m.sideFront != null ? fmtL(m.sideFront) : "—", b: m.sideBack != null ? fmtL(m.sideBack) : "—" }));
          parts.push(m.sleeveLength != null ? i18n.t("note.ui.sc-length", { v: fmtL(m.sleeveLength) }) : i18n.t("note.ui.sc-length-none"));
          return (c.ok ? "" : i18n.t("note.ui.status-check", { why: sleeveCPFailStr(c.fails[0]) }) + " · ") + parts.join(" · ");
        }));
      }
      else if (sleeveZOn(project) && c.ok) showCheck(i18n.msg("note.ui.sc-z"));
      else if (sleeveYOn(project) && c.ok) showCheck(i18n.msg("note.ui.sc-y"));
      else if (sleeveXOn(project) && c.ok) showCheck(i18n.msg("note.ui.sc-x"));
      else if (c.capLengths && sleeveLineOn(project) && c.ok) showCheck(i18n.msg(sleeveVOn(project) || sleeveWOn(project) ? "note.ui.sc-line-attach" : "note.ui.sc-line-cap", { sym: sleeveLineSymbol(project), f: fmtL(c.capLengths.front), b: fmtL(c.capLengths.back), total: fmtL(c.capLengths.total) }));   // 이세 중복 표기 금지: Ⓐ 정보 줄이 목표/실제를 소유
      else if (c.capLengths && c.ease && !sleeveLineOn(project)) showCheck(i18n.cat(" · ", [i18n.msg("note.ui.sc-cap-len", { f: fmtL(c.capLengths.front), b: fmtL(c.capLengths.back), total: fmtL(c.capLengths.total) }), i18n.msg("note.ui.sc-ease", { f: sgn(c.ease.front), b: sgn(c.ease.back), total: sgn(c.ease.total) })]));
      else showCheck(c.fails.length ? i18n.msg("note.ui.status-check", { why: i18n.lazy(() => sleeveCPFailStr(c.fails[0])) }) : "");
    }
    if (btn) btn.disabled = !c.ok;
    const latest = window.sleeveCheckpoint.latest(project);
    let sleeveDone = false;   // 문구 분기에서 정한 «완료 상태» — 완료 체크가 같은 판정값을 쓴다(검사 추가 없음)
    if (statusNote) {
      let msg, short = i18n.msg("note.brief.changed"), tone = "warn";
      // 흐름(2026-11-06 김님): 라인 적용 → 수정(필요한 만큼) → «소매 모양 완료» 한 번. 수정 전에 완료할 필요 없음.
      if (!latest) { short = i18n.msg(c.ok ? "note.brief.ready" : "note.brief.not-done"); tone = c.ok ? "ok" : null; msg = !c.ok ? i18n.msg("note.ui.status-check", { why: i18n.lazy(() => sleeveCPFailStr(c.fails[0])) })
        : ed ? i18n.msg("err.ui.update-sleeve-checkpoint-ui-1", { n: ed.ops.length })
        : i18n.msg("err.ui.update-sleeve-checkpoint-ui-2"); }
      else if (window.sleeveCheckpoint.invalidatedByBodice(project)) { msg = i18n.msg("note.ui.sleeve-status-invalidated"); short = msg; }
      else if (window.sleeveCheckpoint.isCurrentSleeveChanged(project)) msg = ed ? i18n.msg("note.ui.sleeve-status-changed-edit", { n: ed.ops.length })
        : i18n.msg("note.ui.sleeve-status-changed");
      else { msg = sleeveDoneMsg(latest); sleeveDone = true; short = i18n.msg("note.brief.sleeve-done"); tone = "ok"; }
      if (dropped && !ed) { msg = i18n.cat("", [msg, i18n.msg("note.ui.sleeve-status-dropped", { n: dropped.count, reason: i18n.saved(dropped.reason) })]); short = i18n.cat(" · ", [short, i18n.msg("note.brief.sleeve-edit-dropped", { n: dropped.count })]); }
      brief(statusNote, short, msg, tone);
    }
    if (statusNote && statusNote.toggleAttribute) statusNote.toggleAttribute("data-keep", !!(dropped && !ed));   // 직접 고친 외곽 해제 안내는 정상일 때도 남긴다
    if (typeof syncFoot === "function") syncFoot("sleeve", { ok: c.ok, done: sleeveDone, has: !!latest, reapply: SLEEVE_REAPPLY.test(c.fails[0] || "") });
    if (typeof syncSleeveGroups === "function") syncSleeveGroups(c);   // 이세 요약·미적용 표시(함수 단위로 떼어 검사하는 하네스에선 없을 수 있다)
    miKeep("sleeve", sleeveDone, project);   // M3: 완료 상태일 때만 체크 유지(상태 줄이 없으면 체크도 없음)
    refreshCollarUI(project);   // 소매 완료/변경은 카라 탭 게이트에 영향 → 카라 UI 동기화(refresh 종점)
  }
  function onCompleteSleeve() {
    const project = designProjectNow();
    if (!project || !window.sleeveCheckpoint) return;
    const prevS = window.sleeveCheckpoint.latest(project);   // M3: 기존 완료본과 해시·몸판 출처가 같으면 같은 내용 다시 완료
    const r = window.sleeveCheckpoint.complete(project);
    const statusNote = document.getElementById("designSleeveStatusNote");
    if (!r.ok) { miDone("sleeve", "designSleeveStatusNote", null); if (statusNote) brief(statusNote, i18n.msg("note.ui.status-cannot", { why: i18n.lazy(() => sleeveCPFailStr(r.reason)) }), "", "err"); updateSleeveCheckpointUI(project); return; }
    project.working.sleeveEditDropped = null;
    updateSleeveCheckpointUI(project);
    if (window.designLineTool && window.designLineTool.syncCutStatus) window.designLineTool.syncCutStatus();   // 재완료 → 소매 절개선·외곽 판정이 새 완료본 기준으로
    if (typeof render === "function") render();
    if (statusNote) brief(statusNote, i18n.msg("note.brief.sleeve-done"), sleeveDoneMsg(r.result), "ok");
    miDone("sleeve", "designSleeveStatusNote", !prevS || prevS.hash !== r.result.hash || prevS.sourceBodiceHash !== r.result.sourceBodiceHash, project);
  }

  // ── 카라 모양(C1: 2피스 셔츠 칼라의 칼라 스탠드) ── designCollar.computeStand(bodiceResult) →
  // working.collarDraft. 카라는 소매에 의존하지 않지만(sourceSleeveHash 없음), 작업 순서상 소매 완료·
  // 비스테일일 때만 편집 가능하다. 몸판 hash 변경 시 기존 geometry 를 숨기고 stale 표시(높이는 보존).
  function collarGateOk(project) {
    if (!sleeveGateOk(project)) return false;                 // 몸판 완료·비스테일
    const SC = window.sleeveCheckpoint; if (!SC) return false;
    if (!SC.latest(project)) return false;                    // 소매 완료본 존재
    if (SC.invalidatedByBodice(project)) return false;        // 몸판 변경으로 소매 무효
    if (SC.isCurrentSleeveChanged(project)) return false;     // 현재 소매 비스테일
    return true;
  }
  function syncCollarSubtabGate(project) {
    const btn = document.querySelector('.subtab[data-subtab-btn="collar"]'); if (!btn) return;
    const ok = collarGateOk(project);
    btn.disabled = !ok; btn.title = ok ? "" : i18n.t("inspector.design-subtabs.button-2.title");
    if (!ok && currentDesignSubtab() === "collar") { setDesignSubtab("body"); if (typeof render === "function") render(); }
  }
  // ── 카라 종류(생성 구조) ── family 3 M = 밴드+위칼라 2피스 / family 2 G = 한 장.
  //   M 전용 '밴드·본체' 입력·버튼·문구를 한 장 칼라에 재사용하지 않는다(행은 data-collar-kind 로 분리).
  const COLLAR_KIND_BY_TYPE = { "shirt-one-piece": "one-piece", "shirt-open-collar": "open", "shirt-wing-collar": "wing", "shirt-band-one-piece": "band-one-piece", "flat-collar": "flat", "flat-collar-overlap": "flat", "sailor-collar": "sailor", "bow-collar": "bow", "frill-collar": "frill", "hood": "hood", "tailored-collar": "tailored", "shawl-collar": "shawl", "stand-collar": "standalone", "shirt-two-piece": "two-piece" };
  function draftCollarKind(project) {
    const cd = project && project.working && project.working.collarDraft;
    return cd ? (COLLAR_KIND_BY_TYPE[cd.type] || "two-piece") : null;
  }
  function selectedCollarKind() {
    if (collarNoneSelected()) return "none";   // «카라 없음»: 어느 카라 입력 행도 보이지 않는다
    const r = resolveCollarSelection();
    if (!r.ok) return null;
    const rec = window.collarPresets.get(r.presetId);
    return rec ? (COLLAR_KIND_BY_TYPE[rec.type] || "two-piece") : null;
  }
  // 표시 종류는 **선택을 우선**한다(선택이 해석되면 그 종류의 행만 보인다) — 적용 버튼이 만드는 형상과 화면 행이
  //   어긋나지 않도록. 선택이 미구현·불명이면 현재 초안의 종류로 떨어진다.
  function activeCollarKind(project) { return selectedCollarKind() || draftCollarKind(project) || "two-piece"; }
  function isOnePieceCollar(project) { return activeCollarKind(project) === "one-piece"; }
  function isStandaloneCollar(project) { return activeCollarKind(project) === "standalone"; }
  function isOpenCollar(project) { return activeCollarKind(project) === "open"; }
  function isWingCollar(project) { return activeCollarKind(project) === "wing"; }
  function isBandOnePieceCollar(project) { return activeCollarKind(project) === "band-one-piece"; }
  function isFlatCollar(project) { return activeCollarKind(project) === "flat"; }
  function isSailorCollar(project) { return activeCollarKind(project) === "sailor"; }
  function isBowCollar(project) { return activeCollarKind(project) === "bow"; }
  function isFrillCollar(project) { return activeCollarKind(project) === "frill"; }
  function isHoodCollar(project) { return activeCollarKind(project) === "hood"; }
  function isTailoredCollar(project) { return activeCollarKind(project) === "tailored"; }
  function isShawlCollar(project) { return activeCollarKind(project) === "shawl"; }
  function isTwoPieceCollar(project) { return activeCollarKind(project) === "two-piece"; }
  function syncCollarKindRows(project) {
    const kind = activeCollarKind(project);
    document.querySelectorAll("[data-collar-kind]").forEach(el => { el.hidden = el.getAttribute("data-collar-kind") !== kind; });
  }
  function collarBodiceHash(project) { const b = project && window.bodiceCheckpoint && window.bodiceCheckpoint.latest(project); return b ? b.hash : null; }
  function committedCollar(project) {
    const cd = project && project.working && project.working.collarDraft;
    const st = (cd && cd.parameters && cd.parameters.stand) ? cd.parameters.stand : null;
    return { has: !!cd, presetId: (cd && cd.presetId) || null,
      bandWidthCm: st ? st.bandWidthCm : null, frontRiseCm: st ? st.frontRiseCm : null, frontEndCm: st ? st.frontEndCm : null,
      geom: !!(cd && cd.standGeometry), measure: cd ? cd.measure : null };
  }
  // 몸판 완료본 hash 가 collarDraft.sourceBodiceHash 와 다르면 stale(기존 geometry 숨김·높이 파라미터 보존).
  function collarStale(project) {
    const cd = project && project.working && project.working.collarDraft; if (!cd) return false;
    const h = collarBodiceHash(project); return !!(h && cd.sourceBodiceHash !== h);
  }
  // stale 이면 standGeometry=null(숨김) — parameters.stand 는 보존. 명시적 재적용으로만 복구.
  function refreshCollarStale(project) {
    const cd = project && project.working && project.working.collarDraft;
    if (cd && collarStale(project)) {
      // 몸판 hash 변경 → 관리형 선 제거·manual 폐기·스탠드/본체 숨김(소매 stale 과 분리 — 소매는 탭 게이트만).
      if (cd.body && cd.body.lineId) project.working.patternLines = (project.working.patternLines || []).filter(l => l.id !== cd.body.lineId);
      cd.standGeometry = null; cd.body = null; cd.standalone = null; cd.tip = null; cd.joined = null; cd.flat = null; cd.sailor = null; cd.bow = null; cd.frill = null; cd.hood = null; cd.tailored = null; cd.shawl = null;   // 파생 카라 형상을 한 벌로 숨김
    }
  }
  // ── 카라 종류·세부 제도 선택(collarPresets catalog + registry) ──
  //   선택값 = 두 select DOM(세션 UI 상태, 저장·hash 입력 아님), 편집값 = collarDraft.parameters.
  //   presetId/baseMethod/type 은 출처 메타(hash 미포함). 옵션·기본값·버튼 문구는 전부 catalog/registry 파생.
  //   ★ 미구현 family/variant 는 resolve() 가 거부한다 — **M 으로 fallback 하지 않는다**(적용 자체가 불가).
  function selectedCollarFamilyId() {
    const sel = document.getElementById("selCollarFamily");
    return (sel && sel.value) || (window.collarPresets ? window.collarPresets.DEFAULT_FAMILY_ID : null);
  }
  function selectedCollarVariantId() { const sel = document.getElementById("selCollarPreset"); return sel ? sel.value : ""; }
  // «카라 없음»(2026-11-19 ④): 카라 종류 select 의 별도 값(catalog family 아님). 선택만으로는 아무것도 바꾸지 않고
  //   «카라 없음 적용»을 눌러야 collarCheckpoint.chooseNone 으로 카라 초안·완료본을 비운다.
  const COLLAR_NONE = "none";
  function collarNoneSelected() { const sel = document.getElementById("selCollarFamily"); return !!(sel && sel.value === COLLAR_NONE); }
  function collarNoneApplied(project) { return !!(window.collarCheckpoint && window.collarCheckpoint.isNone && window.collarCheckpoint.isNone(project)); }
  // 다른 카라를 실제로 적용했을 때(초안이 새로 생김) «카라 없음»을 해제한다 → 다시 제도·완료해야 Design 완료 가능.
  function clearCollarNone(project) { if (window.collarCheckpoint && window.collarCheckpoint.clearNone) window.collarCheckpoint.clearNone(project); }
  // 프로젝트 열기 후: 저장된 «카라 없음»이면 select 를 맞춘다(그 밖에는 사용자 선택을 건드리지 않음 · «카라 없음»이 남아 있을 때만 기본으로).
  function syncCollarChoiceSelect(project) {
    const sel = document.getElementById("selCollarFamily"); if (!sel || !window.collarPresets) return;
    const want = collarNoneApplied(project) ? COLLAR_NONE : (sel.value === COLLAR_NONE ? window.collarPresets.DEFAULT_FAMILY_ID : null);
    if (want != null && sel.value !== want) { sel.value = want; rebuildCollarVariantOptions(); syncCollarPresetLabel(); }
  }
  function resolveCollarSelection() {
    if (!window.collarPresets) return { ok: false, reason: "no-module" };
    if (collarNoneSelected()) return { ok: false, reason: "collar-none" };
    return window.collarPresets.resolve(selectedCollarFamilyId(), selectedCollarVariantId());
  }
  function selectedCollarPreset() {
    const r = resolveCollarSelection();
    return r.ok ? window.collarPresets.get(r.presetId) : null;
  }
  function collarPresetDefaults() {
    const r = resolveCollarSelection();
    return r.ok ? window.collarPresets.defaults(r.presetId) : { ok: false, reason: r.reason };
  }
  // ★ 미구현 사유는 slot 마다 다르다 — "자료가 없다"(PENDING_NOTE) / "제도 구조 미확정"(후드 e·f·g) /
  //   "몸판 연장형 — 별도 설계 필요"(하이넥 l·m·n). slot 이 자기 사유를 들고 있으면 그것을 쓰고,
  //   없을 때만 일반 문구로 떨어진다. 판독을 마친 슬롯을 "자료 없음"이라고 말하지 않기 위해서다.
  function pendingSlotNote() {
    if (!window.collarPresets) return "";
    const v = window.collarPresets.variant(selectedCollarFamilyId(), selectedCollarVariantId());
    return (v && typeof v.note === "string" && v.note) ? v.note : "";
  }
  function collarSelectionStr(reason) {
    const m = { "unknown-collar-family": "카라 종류를 선택하세요", "unknown-collar-variant": "세부 제도형을 선택하세요",
      "collar-none": i18n.t("note.ui.collar-none-choose"), "collar-preset-unavailable": (window.collarPresets ? window.collarPresets.PENDING_NOTE : t("note.collar-presets.pending-note-1")), "no-module": "" };
    if (reason === "collar-preset-unavailable") { const n = pendingSlotNote(); if (n) return n; }
    return m[reason] != null ? m[reason] : "";
  }
  // 세부 제도 select 옵션을 현재 종류에서 다시 만든다(미구현 variant 는 disabled 슬롯).
  function rebuildCollarVariantOptions() {
    const sel = document.getElementById("selCollarPreset"); if (!sel || !window.collarPresets) return;
    const fid = selectedCollarFamilyId(), opts = fid === COLLAR_NONE ? [] : window.collarPresets.variantOptions(fid), names = presetDisplayLabels(opts);
    while (sel.firstChild) sel.removeChild(sel.firstChild);
    if (fid === COLLAR_NONE) {
      const op = document.createElement("option"); op.value = ""; op.textContent = "카라 부품 없음 · 목둘레 그대로"; sel.appendChild(op);
    } else if (opts.length === 0) {
      const op = document.createElement("option"); op.value = ""; op.textContent = "제도 자료 없음"; op.disabled = true; sel.appendChild(op);
    } else opts.forEach((o, i) => { const op = document.createElement("option"); op.value = o.value; op.textContent = names[i] + (o.available ? "" : " · " + window.collarPresets.PENDING_SHORT); op.disabled = !o.available; sel.appendChild(op); });
    const first = opts.filter(o => o.available)[0] || opts[0];
    sel.value = first ? first.value : "";
  }
  // 미구현 variant 의 **참고 도면 수치**(실행값 아님) 한 줄 요약. 없으면 빈 문자열.
  function collarReferenceStr(familyId, variantId) {
    if (!window.collarPresets) return "";
    const v = window.collarPresets.variant(familyId, variantId); if (!v) return "";
    const rows = window.collarPresets.referenceRows(familyId, variantId);
    const dims = rows.map(r => r.label + " " + (r.text != null ? r.text : fmtL(r.value) + (r.unit || ""))).join(" · ");
    const parts = [];
    if (dims) parts.push("참고 도면 수치: " + dims);
    if (v.referenceNote) parts.push(v.referenceNote);
    if (v.requiresMethodPage) parts.push("전체 제도법 필요 · 적용 불가");   // 교재 페이지(requiresMethodPage)는 메타로만 유지
    return parts.join(" · ");
  }
  // 버튼 문구 + 선택 상태 안내(형상은 안 건드린다).
  function syncCollarPresetLabel() {
    const r = resolveCollarSelection();
    const note = document.getElementById("designCollarCatalogNote");
    if (note && window.collarPresets) {
      const fid = selectedCollarFamilyId();
      if (fid === COLLAR_NONE) { i18n.show(note, i18n.t("note.ui.collar-none-selected")); return; }
      const vid = selectedCollarVariantId(), v = window.collarPresets.variant(fid, vid);
      const t = window.collarPresets.displayTitle(fid, vid);   // 교재 분류명(표식·교재 페이지는 화면에서 숨김 — 메타는 유지)
      const head = t ? t.familyLabel + (v ? " · " + presetDisplayName(v.label) : "") : "카라 종류";
      if (r.ok) i18n.show(note, head + " · " + i18n.t("note.ui.preset-applicable"));
      else {
        const ref = collarReferenceStr(fid, selectedCollarVariantId());
        i18n.show(note, head + " · " + collarSelectionStr(r.reason) + (ref ? " · " + ref : ""));
      }
    }
  }
  function deriveCollar(project, bandWidthCm, frontRiseCm, frontEndCm) {
    if (!window.designCollar || !window.bodiceCheckpoint) return { ok: false, reason: "no-module" };
    const sel = resolveCollarSelection(); if (!sel.ok) return { ok: false, reason: sel.reason };
    const preset = window.collarPresets.get(sel.presetId);
    const bodice = window.bodiceCheckpoint.latest(project);
    // 교재 O 처럼 D(P.61) 방식 기초선 옵션이 있는 프리셋이면 그 construction 을 함께 적용한다
    //   (밴드 폭·올림·앞 끝선은 사용자 편집값, construction 은 프리셋 고정 형상 옵션).
    const construction = preset.construction ? JSON.parse(JSON.stringify(preset.construction)) : null;
    const r = window.designCollar.computeStand(bodice, { bandWidthCm: bandWidthCm, frontRiseCm: frontRiseCm, frontEndCm: frontEndCm }, construction);
    if (!r.ok) return r;
    project.working.collarDraft = {
      sourceBodiceHash: bodice.hash,
      type: preset.type,
      baseMethod: preset.baseMethod,   // 정본 제도법 출처(registry 레코드). hash 미포함 메타.
      presetId: preset.id,             // 선택 프리셋 identity(출처 메타). hash 미포함.
      parameters: { stand: { bandWidthCm: bandWidthCm, frontRiseCm: frontRiseCm, frontEndCm: frontEndCm } },
      construction: construction,   // null 이면 기존 M·N·P 와 동일한 P.148 제도
      standGeometry: r.standGeometry,
      standAnchors: r.anchors,   // 표시 전용 named anchor(collarAnnotation) — checkpoint 스냅샷·hash 미포함
      collarGeometry: null,   // (미사용 예약)
      body: null,             // C2 본체(스탠드 재적용 시 무효 → 명시적 재생성)
      // 5분리 길이(직선 스캐폴드 아님 — 곡률 반영). C2 는 upperTotal 을 직접 쓰지 않고 앞끝 여백을 별도 결정.
      measure: {
        lowerNeckSeamLenCm: r.lowerNeckSeamLenCm, lowerExtensionLenCm: r.lowerExtensionLenCm,
        upperNeckSegmentLenCm: r.upperNeckSegmentLenCm, upperExtensionLenCm: r.upperExtensionLenCm,
        upperTotalLenCm: r.upperTotalLenCm, backNeckLenCm: r.backNeckLenCm, frontNeckLenCm: r.frontNeckLenCm,
        neckTargetCm: r.neckTargetCm, cbTrimCm: r.cbTrimCm,   // P.148 ⑭ 목표 목둘레·뒤 중심 보정량
        baseLineLenCm: r.baseLineLenCm, baselineReductionCm: r.baselineReductionCm, guideRiseCm: r.guideRiseCm
      }
    };
    clearCollarNone(project);   // 다른 카라를 실제로 적용 → «카라 없음» 해제
    return { ok: true, result: r };
  }
  //   거부 사유만 빨강(표시 전용) — 문구는 그대로.
  const COLLAR_ERR_KEY = /^note\.ui\.(set-collar-note-([13456]|33)|set-collar-body-note-([12567]|10|11|14))$/;
  function collarNoteTone(el, t) {
    if (el && el.setAttribute && el.removeAttribute) { if (COLLAR_ERR_KEY.test(t && t.key || "")) el.setAttribute("data-tone", "err"); else el.removeAttribute("data-tone"); }
  }
  function setCollarNote(t) { const el = document.getElementById("designCollarNote"); i18n.show(el, t); collarNoteTone(el, t); }
  function collarFailStr(reason) {
    const m = { "no-bodice": t("err.ui.no-bodice-2"), "no-neckline": t("err.ui.neckline-unmeasured"), "invalid-overlap": t("err.ui.invalid-overlap"), "front-extension-missing": t("err.ui.front-extension-missing"),
      "invalid-band-width": t("err.ui.invalid-band-width"), "invalid-collar-width": t("err.ui.invalid-collar-width"), "invalid-top-setback": t("err.ui.invalid-top-setback"), "invalid-front-end": t("err.ui.invalid-front-end"), "invalid-front-rise": t("err.ui.invalid-front-rise"), "invalid-guide-direction": t("err.ui.invalid-guide-direction"), "stand-f-neckline-required": t("err.ui.stand-f-neckline-required"),
      "invalid-stand-offset": t("err.ui.invalid-stand-offset"), "invalid-construction-guide": t("err.ui.invalid-construction-guide"),
      "invalid-back-collar-width": t("err.ui.invalid-back-collar-width"), "invalid-collar-stand": t("err.ui.invalid-collar-stand"),
      "invalid-tip-base": t("err.ui.invalid-tip-base"), "invalid-tip-setback": t("err.ui.invalid-tip-setback"), "invalid-tip-edge": t("err.ui.invalid-tip-edge"), "tip-base-too-long": t("err.ui.tip-base-too-long"), "invalid-stand": t("err.ui.invalid-stand"),
      "invalid-front-end-rise": t("err.ui.invalid-front-end-rise"), "invalid-front-straight": t("err.ui.invalid-front-straight"),
      "invalid-cb-rise": t("err.ui.invalid-cb-rise"), "invalid-shoulder-overlap": t("err.ui.invalid-shoulder-overlap"),
      "invalid-v-drop": t("err.ui.invalid-v-drop"), "invalid-v-hollow": t("err.ui.invalid-v-hollow"), "v-neck-failed": t("err.ui.v-neck-failed"),
      "invalid-ribbon-length": t("err.ui.invalid-ribbon-length"), "invalid-attach-end": t("err.ui.invalid-attach-end"),
      "attach-end-unreachable": t("err.ui.attach-end-unreachable"),
      "invalid-hood-style": t("err.ui.invalid-hood-style"), "invalid-head-circumference": t("err.ui.invalid-head-circumference"),
      "invalid-hood-measure": t("err.ui.invalid-hood-measure"), "invalid-hood-width": t("err.ui.invalid-hood-width"),
      "invalid-hood-length": t("err.ui.invalid-hood-length"), "invalid-top-straight": t("err.ui.invalid-top-straight"),
      "invalid-corner-curve": t("err.ui.invalid-corner-curve"), "invalid-snp-radius": t("err.ui.invalid-snp-radius"),
      "attach-angle-unreachable": t("err.ui.attach-angle-unreachable"),
      "back-attach-unreachable": t("err.ui.back-attach-unreachable"),
      "invalid-collar-stand": t("err.ui.invalid-collar-stand-2"), "invalid-lapel-width": t("err.ui.invalid-lapel-width"),
      "invalid-lay-down": t("err.ui.invalid-lay-down"), "invalid-neck-shift": t("err.ui.invalid-neck-shift"),
      "invalid-tip-radius": t("err.ui.invalid-tip-radius"), "invalid-lapel-bow": t("err.ui.invalid-lapel-bow"),
      "invalid-front-neck": t("err.ui.invalid-front-neck"), "no-body-armhole": t("err.ui.no-body-armhole"),
      "no-body-waist": t("err.ui.no-body-waist"), "ambiguous-bust-line": t("err.ui.ambiguous-bust-line"),
      "ambiguous-waist-line": t("err.ui.ambiguous-waist-line"),
      "lapel-guide-unreachable": t("err.ui.lapel-guide-unreachable"), "lapel-tip-unreachable": t("err.ui.lapel-tip-unreachable"),
      "lay-down-unreachable": t("err.ui.lay-down-unreachable"), "collar-tip-unreachable": t("err.ui.collar-tip-unreachable"),
      "invalid-back-outer": t("err.ui.invalid-back-outer"), "invalid-shoulder-width": t("err.ui.invalid-shoulder-width"), "invalid-front-bow": t("err.ui.invalid-front-bow"),
      "shoulder-overlap-unreachable": t("err.ui.shoulder-overlap-unreachable"), "attach-offset-failed": t("err.ui.attach-offset-failed"),
      "invalid-collar-width": t("err.ui.invalid-collar-width-2"), "invalid-front-end": t("err.ui.invalid-front-end"), "invalid-front-end-offset": t("err.ui.invalid-front-end-offset"),
      "front-end-unreachable": t("err.ui.front-end-unreachable"), "shoulder-butt-overlap": t("err.ui.shoulder-butt-overlap"),
      "no-body-shoulder": t("err.ui.no-body-shoulder"), "ambiguous-neck-point": t("err.ui.ambiguous-neck-point"),
      "invalid-upper-width": t("err.ui.invalid-upper-width"), "invalid-front-width": t("err.ui.invalid-front-width"), "invalid-outer-bow": t("err.ui.invalid-outer-bow"), "invalid-outer-back": t("err.ui.invalid-outer-back"),
      "invalid-break-point": t("err.ui.invalid-break-point"),
      "no-body-neckline": t("err.ui.no-body-neckline"), "no-body-center": t("err.ui.no-body-center"),
      "ambiguous-front-neck-point": t("err.ui.ambiguous-front-neck-point"),
      "break-start-out-of-neckline": t("err.ui.break-start-out-of-neckline"),
      "attach-length-unreachable": t("err.ui.attach-length-unreachable"), "self-intersection": t("err.ui.self-intersection-4"), "unknown-collar-preset": t("err.ui.unknown-collar-preset"), "unknown-collar-family": t("err.ui.unknown-collar-family"),
      "unknown-collar-variant": t("err.ui.unknown-collar-variant"), "collar-preset-unavailable": null, "no-module": "" };
    if (reason === "collar-preset-unavailable") return pendingSlotNote() || (window.collarPresets ? window.collarPresets.PENDING_NOTE : t("note.collar-presets.pending-note-1"));   // 호출부가 "적용 불가: " 를 붙인다
    return m[reason] || "카라를 적용할 수 없습니다";
  }
  // «카라 없음 적용»: 카라 초안·완료본·관리형 본체 선을 비우고 명시 선택을 남긴다(목 마감 형상 없음).
  //   이 버튼 자체가 현재 카라 형상·완료 제거의 명시 승인이므로 위 칼라 직접 수정(manual) 중에도 적용한다 —
  //   관리선은 chooseNone 이 지우고, 선 도구의 선택·편집 상태는 기존 종료 API(setMode("off"))로 끝낸다(그리던 선은 보존).
  function onApplyCollarNone(project) {
    const wasManual = collarBodyManual(project);
    const r = window.collarCheckpoint && window.collarCheckpoint.chooseNone ? window.collarCheckpoint.chooseNone(project) : { ok: false };
    if (!r.ok) { setCollarNote(i18n.msg("note.ui.set-collar-note-1")); return; }
    const T = window.designLineTool;
    if (wasManual && T && T.getMode && T.getMode() === "select") T.setMode("off");   // 지운 관리선 선택·편집이 남지 않게
    if (window.designLayout) window.designLayout.afterCollar();
    if (typeof render === "function") render();
    updateCollarPanel(project);
  }
  function onApplyCollar() {
    const project = designProjectNow(); if (!project) return;
    if (!collarGateOk(project)) { setCollarNote(i18n.msg("note.ui.set-collar-note-2")); return; }
    if (collarNoneSelected()) { onApplyCollarNone(project); return; }
    if (selectedCollarKind() === "hood") {   // 후드: 머리 둘레·후드 치수만 편집값으로 받는다
      const hh = readNum("inpHoodHead", 30, 80), hmv = readNum("inpHoodMeasure", 20, 70);
      if (!hh.valid) { setCollarNote(i18n.msg("note.ui.set-collar-note-3")); return; }
      if (!hmv.valid) { setCollarNote(i18n.msg("note.ui.set-collar-note-4")); return; }
      const rh = deriveHood(project, hh.v, hmv.v);
      if (!rh.ok) { setCollarNote(i18n.msg("note.ui.set-collar-note-33", { reason: i18n.lazy(() => collarFailStr(rh.reason)) })); return; }   // 실패 시 이전 유지
      if (window.designLayout) window.designLayout.afterCollar();
      if (typeof render === "function") render();
      updateCollarPanel(project);
      return;
    }
    if (selectedCollarKind() !== "two-piece") { onCollarBaseM(); return; }   // 한 장/단독 스탠드: 교재 기본값 적용(수치 입력 없음)
    const h = readNum("inpCollarStandHeight", 1, 8), fr = readNum("inpCollarFrontRise", 0, 10);
    if (!h.valid) { setCollarNote(i18n.msg("note.ui.set-collar-note-5")); return; }
    if (!fr.valid) { setCollarNote(i18n.msg("note.ui.set-collar-note-6")); return; }
    // 앞 끝선(⑪)은 입력이 없다 — 커밋값, 없으면 선택 제도형 기본값(교재 0.5).
    const pdNow = collarPresetDefaults(), cNow = committedCollar(project);
    // 앞 끝선도 같은 규칙 — 제도형이 바뀌면 옛 커밋값을 들고 가지 않는다.
    const keepEnd = cNow.has && pdNow.ok && cNow.presetId === pdNow.id && cNow.frontEndCm != null;
    const endCm = keepEnd ? cNow.frontEndCm : (pdNow.ok && pdNow.stand ? pdNow.stand.frontEndCm : 0.5);
    const r = deriveCollar(project, h.v, fr.v, endCm);
    if (!r.ok) { setCollarNote(i18n.msg("note.ui.set-collar-note-33", { reason: i18n.lazy(() => collarFailStr(r.reason)) })); return; }   // 실패 시 이전 유지
    if (window.designLayout) window.designLayout.afterCollar();
    if (typeof render === "function") render();
    updateCollarPanel(project);
  }
  function onResetCollar() {
    const project = designProjectNow(); if (!project) return;
    project.working.collarDraft = null;
    clearCollarNone(project);   // 초기화 = 미적용으로(«카라 없음» 선택도 해제)
    if (window.designLayout) window.designLayout.afterCollar();
    if (typeof render === "function") render();
    updateCollarPanel(project);
  }
  // 선택 프리셋으로 초기화(현재 registry = 교재 M 기본형 하나): 스탠드·본체를 프리셋 기본값으로 **정확히**
  //   복원한다(M: 밴드 폭 3·올림 1·앞 끝선 0.5·gap 3·수평 돌출 1.5·사선 6, √33.75 는 파생). "수치형으로 돌아가기"
  //   (직접 편집 전 사용자 파라미터 복귀)와 다르다: 이건 프리셋 기준값 복원이다.
  //   ★ manual(관리형 직접 편집) 중에는 금지 — 관리선을 묵시 삭제/덮어쓰기 하지 않는다(먼저 수치형으로 돌아가기).
  //   ★ 원자성: collarPresets.composeDraft 가 스탠드·본체를 모두 계산·검증한 뒤에만 새 draft 를 준다.
  //     실패하면 기존 스탠드·본체·관리선·완료본을 전부 그대로 유지(collarDraft 미변경).
  //   완료본은 지우지 않는다 — 형상이 바뀌면 collarCheckpoint 가 "카라 변경됨"으로 판정(기존 수명주기).
  function onCollarBaseM() {
    const project = designProjectNow(); if (!project || !window.designCollar || !window.bodiceCheckpoint || !window.collarPresets) return;
    if (!collarGateOk(project)) { setCollarNote(i18n.msg("note.ui.set-collar-note-2")); return; }
    const sel = resolveCollarSelection();
    if (!sel.ok) { setCollarNote(i18n.msg("note.ui.set-collar-note-33", { reason: i18n.lazy(() => collarFailStr(sel.reason)) })); return; }   // 미구현/알 수 없음 → M 으로 대체하지 않음
    const preset = window.collarPresets.get(sel.presetId);
    if (collarBodyManual(project)) { setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-10", { label: preset.label })); return; }
    const plan = window.collarPresets.composeDraft(sel.presetId, window.bodiceCheckpoint.latest(project), window.designCollar);
    if (!plan.ok) {
      if (plan.stage === "body") setCollarBodyNote(i18n.msg("note.ui.set-collar-note-33", { reason: collarBodyFailStr(plan.reason) }));
      else setCollarNote(i18n.msg("note.ui.set-collar-note-33", { reason: i18n.lazy(() => collarFailStr(plan.reason)) }));
      return;
    }
    project.working.collarDraft = plan.draft;   // ── 원자 교체(스탠드·본체 둘 다 ok) ──
    clearCollarNone(project);                   // 다른 카라를 실제로 적용 → «카라 없음» 해제
    if (window.designLayout) window.designLayout.afterCollar();
    if (typeof render === "function") render();
    updateCollarPanel(project); updateCollarBodyPanel(project);
    setCollarNote(preset.label + " 적용 · 세션 전용");
  }
  // 한 장 셔츠 칼라 패널(G): 수치 입력 없이 교재 제도 기본값을 적용한다(v1). 표시는 실측 결과 중심.
  //   ★ 달림선 실측과 몸판 목둘레(뒤목+앞목) 차이는 **사실 표시**다 — 교재는 외곽을 목둘레에 맞추지 않고 가봉한다.
  function onePieceMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "shirt-one-piece" && cd.onePiece) ? (cd.onePiece.measure || null) : null;
  }
  function onePieceSummary(m) {
    const d = m.attachDiffCm;
    return "달림선 " + fmtL(m.attachLenCm) + "cm(목둘레 " + fmtL(m.neckTargetCm) + "cm · 차이 " + (d >= 0 ? "+" : "−") + fmtL(Math.abs(d)) + "cm) · 뒤 폭 " +
      fmtL(m.backCollarWidthCm) + "·허리 " + fmtL(m.collarStandCm) + "·앞 폭 " + fmtL(m.frontCollarWidthCm) + "cm · 꺾임선 " + fmtL(m.foldLenCm) + "·외곽 " + fmtL(m.outerLenCm) + "cm · 세션 전용";
  }
  function updateOnePieceCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = onePieceMeasure(project), stale = collarStale(project);
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok || collarBodyManual(project);
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-7"));
    else if (m) setCollarNote(onePieceSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-8"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 오픈 칼라 패널(L, 몸판 연동): 수치 입력 없이 교재 제도 기본값을 적용한다. 표시는 실측 결과 중심.
  //   ★ L 은 달림선 실측 = 목둘레(×+⊘)가 길이 책임이므로 차이를 "정합"으로 표시한다(G~K 의 사실 표시와 다름).
  function openCollarMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "shirt-open-collar" && cd.openCollar) ? (cd.openCollar.measure || null) : null;
  }
  function openCollarSummary(m) {
    return "달림선 " + fmtL(m.attachLenCm) + "cm = 목둘레 " + fmtL(m.neckTargetCm) + "cm · 기초선 " + fmtL(m.baseLineLenCm) +
      "cm(파생) · 뒤 폭 " + fmtL(m.backCollarWidthCm) + "·허리 " + fmtL(m.collarStandCm) + "·앞 끝 올림 " + fmtL(m.frontEndRiseCm) +
      "cm · 앞 직선 " + fmtL(m.frontStraightCm) + "cm(꺾임점 들림 " + fmtL(m.foldJunctionLiftCm) + "cm 파생) · 몸판 꺾임선 " +
      fmtL(m.breakLineLenCm) + "cm(앞목점→꺾임 끝 " + fmtL(m.breakPointDistanceCm) + "cm) · 세션 전용";
  }
  function updateOpenCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = openCollarMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-9"));
    else if (m) setCollarNote(openCollarSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-10"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 윙 칼라 패널(Q): 수치 입력 없이 교재 제도 기본값을 적용한다(밴드 수평 꺾임선 + 칼라 끝).
  function wingMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "shirt-wing-collar") ? { band: cd.measure || null, tip: (cd.tip && cd.tip.measure) || null } : null;
  }
  function wingSummary(m) {
    const b = m.band, t = m.tip;
    return "달림선 " + fmtL(b.lowerNeckSeamLenCm) + "cm = 목둘레 " + fmtL(b.neckTargetCm) + "cm(뒤중심 보정 " + fmtL(b.cbTrimCm) +
      "cm) · 꺾임선(수평) " + fmtL(b.upperNeckSegmentLenCm) + "cm · 앞 끝선 " + fmtL(b.lowerExtensionLenCm) +
      "cm · 칼라 끝 밑변 " + fmtL(t.foldBaseLenCm) + "·앞변 " + fmtL(t.tipEdgeLenCm) + "·후퇴 " + fmtL(t.tipSetbackLenCm) +
      "cm(세로 " + fmtL(t.tipHeightCm) + " 파생) · 세션 전용";
  }
  // 세일러 칼라(U·V·W): 수치 입력 없이 교재 기본값으로 적용한다(two-piece 행 숨김).
  //   셋은 같은 제도(P.150)에 수치만 다르므로 패널·문구를 공유하고, 어느 도해인지는 표식으로만 구분한다.
  //   표식은 **적용된 초안의 presetId** 에서 읽는다(선택 select 가 아니라 — 선택과 초안이 다를 수 있다).
  function collarDraftSymbol(cd) {
    const v = (cd && cd.presetId && window.collarPresets && window.collarPresets.variantByPreset)
      ? window.collarPresets.variantByPreset(cd.presetId) : null;
    return (v && v.symbol) || null;
  }
  function sailorCollarMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "sailor-collar" && cd.sailor) ? (cd.sailor.measure || null) : null;
  }
  function sailorCollarSummary(m) {
    return "V 목선 " + fmtL(m.vNeckLenCm) + "cm(FNP에서 " + fmtL(m.vDropCm) + " 내림) · 달림선 " + fmtL(m.attachLenCm) +
      "cm = 목둘레 " + fmtL(m.neckTargetCm) + "cm − " + fmtL(m.attachShortfallCm) + "cm(늘려 박는 분) · 어깨 겹침 " +
      fmtL(m.shoulderOverlapCm) + "cm(" + fmtL(m.overlapAngleDeg) + "°) · 뒤 중심 " + fmtL(m.cbWidthLenCm) + "·뒤 외곽 " +
      fmtL(m.backOuterLenCm) + "·어깨 폭 " + fmtL(m.shoulderWidthLenCm) + "cm · 외곽 전체 " + fmtL(m.outerLenCm) + "cm · 세션 전용";
  }
  function updateSailorCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = sailorCollarMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-11"));
    else if (m) setCollarNote(sailorCollarSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-12"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 보 칼라(X·Y·Z): 수치 입력 없이 교재 기본값으로 적용한다(two-piece 행 숨김).
  //   셋은 같은 제도(P.71)에 칼라 폭·리본 길이만 다르므로 패널·문구를 공유하고, 어느 도해인지는 표식으로만 구분한다.
  function bowCollarMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "bow-collar" && cd.bow) ? (cd.bow.measure || null) : null;
  }
  function bowCollarSummary(m) {
    return "달림선 " + fmtL(m.attachLenCm) + "cm = ×+⊠ " + fmtL(m.neckTargetCm) + "cm(뒤목 " + fmtL(m.backNeckLenCm) +
      " + 앞 달림 " + fmtL(m.frontAttachLenCm) + ") · 칼라 달림 끝 앞 중심에서 " + fmtL(m.attachEndFromCfCm) +
      "cm · 리본 " + fmtL(m.ribbonLenCm) + "cm · 칼라 폭 " + fmtL(m.collarWidthLenCm) + "cm · 전체 길이 " +
      fmtL(m.totalLenCm) + "cm · 세션 전용";
  }
  function updateBowCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = bowCollarMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-13"));
    else if (m) setCollarNote(bowCollarSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-14"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 프릴 칼라(a·b·c): 교재 기본값 선택형. a는 개더 준비 길이, b·c는 절개·전개량을 별도로 표시한다.
  function frillCollarMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "frill-collar" && cd.frill) ? (cd.frill.measure || null) : null;
  }
  // 본문(« · 세션 전용» 없음) — 꼬리는 쓰는 자리에서 붙인다(2c).
  function frillCollarBody(m) {
    if (m.styleCode === 0) return i18n.msg("note.ui.frill-summary-gather", { finished: fmtL(m.finishedAttachLenCm), cut: fmtL(m.cutAttachLenCm), ratio: fmtL(m.gatherRatio),
      gather: fmtL(m.cutAttachLenCm - m.finishedAttachLenCm), width: fmtL(m.collarWidthCm) });
    const p = { neck: fmtL(m.neckTargetCm), attach: fmtL(m.cutAttachLenCm), width: fmtL(m.collarWidthCm), count: m.spreadCount, each: fmtL(m.spreadEachCm), total: fmtL(m.spreadTotalCm), outer: fmtL(m.outerLenCm) };
    return m.styleCode === 2 ? i18n.msg("note.ui.frill-summary-v", p) : i18n.msg("note.ui.frill-summary-neck", p);
  }
  function updateFrillCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = frillCollarMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-15"));
    else if (m) setCollarNote(i18n.cat(" · ", [frillCollarBody(m), i18n.msg("note.ui.session-only")]));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-16"));
    syncCollarBodyModeUI(project); updateCollarCheckpointUI(project); updateCollarDraftSummary(project);
  }
  // 후드(d): **머리 둘레·후드 치수 두 값만** 편집한다(후드 폭·길이는 교재 공식으로 파생).
  //   이 둘은 몸판 치수(B/W/BL)에서 파생되지 않는 후드 전용 치수라 카라 패널에서 받는다 —
  //   블록 치수·state·storage 는 건드리지 않는다.
  function hoodMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "hood" && cd.hood) ? (cd.hood.measure || null) : null;
  }
  function hoodSummary(m) {
    return "달림선 " + fmtL(m.attachLenCm) + "cm = 몸판 목둘레 " + fmtL(m.neckTargetCm) + "cm(앞 " + fmtL(m.frontAttachLenCm) +
      "·뒤 " + fmtL(m.backAttachLenCm) + ") · 후드 폭 " + fmtL(m.hoodWidthCm) + "(머리둘레 " + fmtL(m.headCircumferenceCm) +
      "/2" + (m.widthOffsetCm >= 0 ? "+" : "−") + fmtL(Math.abs(m.widthOffsetCm)) + ") · 길이 " + fmtL(m.hoodLengthCm) +
      "(후드 치수 " + fmtL(m.hoodMeasureCm) + (m.lengthOffsetCm >= 0 ? "+" : "−") + fmtL(Math.abs(m.lengthOffsetCm)) +
      ") · 뒤 중심선 " + fmtL(m.cbLenCm) + "cm · 세션 전용";
  }
  // 편집값(머리 둘레·후드 치수)으로 후드를 다시 파생한다. 나머지 수치는 선택 프리셋 고정값.
  function deriveHood(project, headCm, measureCm) {
    if (!window.designCollar || !window.bodiceCheckpoint || !window.collarPresets) return { ok: false, reason: "no-module" };
    const sel = resolveCollarSelection(); if (!sel.ok) return { ok: false, reason: sel.reason };
    const preset = window.collarPresets.get(sel.presetId);
    const pd = window.collarPresets.defaults(sel.presetId);
    if (!pd.ok || !pd.hood) return { ok: false, reason: "unknown-collar-preset" };
    const bodice = window.bodiceCheckpoint.latest(project);
    const hoodParams = Object.assign({}, pd.hood, { headCircumferenceCm: headCm, hoodMeasureCm: measureCm });
    const r = window.designCollar.computeHood(bodice, hoodParams);
    if (!r.ok) return r;
    project.working.collarDraft = {
      sourceBodiceHash: bodice.hash, type: preset.type, baseMethod: preset.baseMethod, presetId: preset.id,
      parameters: { hood: hoodParams },
      hood: { geometry: r.geometry, measure: r.measure, anchors: r.anchors }
    };
    clearCollarNone(project);   // 다른 카라를 실제로 적용 → «카라 없음» 해제
    return { ok: true, result: r };
  }
  function updateHoodCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = hoodMeasure(project), stale = collarStale(project);
    const cd = project.working.collarDraft, hp = (cd && cd.type === "hood" && cd.parameters) ? cd.parameters.hood : null;
    const setIf = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el && v != null) el.value = fmtL(v); };
    syncCollarPresetLabel();
    setIf("inpHoodHead", hp ? hp.headCircumferenceCm : (pd.ok && pd.hood ? pd.hood.headCircumferenceCm : null));
    setIf("inpHoodMeasure", hp ? hp.hoodMeasureCm : (pd.ok && pd.hood ? pd.hood.hoodMeasureCm : null));
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-17"));
    else if (m) setCollarNote(hoodSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-18"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 테일러드 칼라(h·i): 수치 입력 없이 교재 기본값으로 적용한다.
  //   h·i 는 같은 제도(P.152–153)라 패널·문구를 공유하고, 어느 도해인지는 표식으로만 구분한다.
  function tailoredMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "tailored-collar" && cd.tailored) ? (cd.tailored.measure || null) : null;
  }
  function tailoredSummary(m) {
    return "뒤 달림선 " + fmtL(m.backAttachLenCm) + "cm = 뒤 목둘레 " + fmtL(m.backNeckLenCm) + "cm(누임 " +
      fmtL(m.layDownCm) + "cm · " + fmtL(m.layDownAngleDeg) + "°) · 칼라 허리 " + fmtL(m.cbStandLenCm) + "·폭 " +
      fmtL(m.cbWidthLenCm) + "cm · 라펠 폭 " + fmtL(m.lapelWidthLenCm) + "cm · 칼라 끝 " + fmtL(m.collarTipToLapelCm) +
      "cm(정삼각형) · 꺾임 끝 = BL~WL " + fmtL(m.bustToWaistCm) + "cm 2등분 · 세션 전용";
  }
  function updateTailoredCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = tailoredMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-19"));
    else if (m) setCollarNote(tailoredSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-20"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 숄 칼라(j·k): 수치 입력 없이 교재 기본값으로 적용한다. 깃아귀가 없어 외곽이 한 줄기다.
  function shawlMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "shawl-collar" && cd.shawl) ? (cd.shawl.measure || null) : null;
  }
  function shawlSummary(m) {
    return "뒤 달림선 " + fmtL(m.backAttachLenCm) + "cm = 뒤 목둘레 " + fmtL(m.backNeckLenCm) + "cm(누임 " +
      fmtL(m.layDownCm) + "cm · " + fmtL(m.layDownAngleDeg) + "°) · 칼라 허리 " + fmtL(m.cbStandLenCm) + "·폭 " +
      fmtL(m.cbWidthLenCm) + "cm · 라펠 폭 " + fmtL(m.lapelWidthLenCm) + "cm · 외곽 한 줄기 " +
      fmtL(m.outerLenCm) + "cm(칼라 " + fmtL(m.collarOuterLenCm) + " + 라펠 " + fmtL(m.lapelOuterLenCm) +
      ") · 깃아귀 없음 · 안단 별도 · 세션 전용";
  }
  function updateShawlCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = shawlMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-21"));
    else if (m) setCollarNote(shawlSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-22"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 플랫 칼라(S): 수치 입력 없이 교재 기본값으로 적용한다(two-piece 행 숨김).
  function flatCollarMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    const isFlat = cd && (cd.type === "flat-collar" || cd.type === "flat-collar-overlap");
    return (isFlat && cd.flat) ? (cd.flat.measure || null) : null;
  }
  // T(겹침형)는 달림선을 재작도하므로 몸판 목둘레보다 짧다 — 그 부족분을 함께 보고한다.
  function flatOverlapSummary(m) {
    return "달림선 " + fmtL(m.attachLenCm) + "cm = 몸판 목둘레 " + fmtL(m.neckTargetCm) + "cm − " + fmtL(m.attachShortfallCm) +
      "cm(늘려 박는 분) · 어깨 겹침 " + fmtL(m.shoulderTipGapCm) + "cm(" + fmtL(m.overlapAngleDeg) + "°) · 칼라 폭 뒤중심 " +
      fmtL(m.cbWidthLenCm) + "·어깨 " + fmtL(m.shoulderWidthLenCm) + "cm · 앞 끝선 " + fmtL(m.frontEndLenCm) +
      "cm(안내선 " + fmtL(m.frontEndOffsetLenCm) + ") · 외곽선 " + fmtL(m.outerLenCm) + "cm · 세션 전용";
  }
  function flatCollarSummary(m) {
    return "달림선 " + fmtL(m.attachLenCm) + "cm = 몸판 목둘레 " + fmtL(m.neckTargetCm) +
      "cm(뒤 " + fmtL(m.backAttachLenCm) + "·앞 " + fmtL(m.frontAttachLenCm) + ") · 칼라 폭 뒤중심 " + fmtL(m.cbWidthLenCm) +
      "·어깨 " + fmtL(m.shoulderWidthLenCm) + "cm · 앞 끝선 " + fmtL(m.frontEndLenCm) + "cm(안내선 " + fmtL(m.frontEndOffsetLenCm) +
      ") · 외곽선 " + fmtL(m.outerLenCm) + "cm · 세션 전용";
  }
  function updateFlatCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = flatCollarMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-23"));
    else if (m) setCollarNote(m.shoulderOverlapCm != null ? flatOverlapSummary(m) : flatCollarSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-24"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // 밴드+위 칼라 한 장(R): 수치 입력 없이 교재 기본값으로 적용한다(two-piece 행 숨김).
  function bandOnePieceMeasure(project) {
    const cd = project && project.working && project.working.collarDraft;
    return (cd && cd.type === "shirt-band-one-piece" && cd.joined) ? (cd.joined.measure || null) : null;
  }
  function bandOnePieceSummary(m) {
    return "달림선 " + fmtL(m.lowerNeckSeamLenCm) + "cm = 목둘레 " + fmtL(m.neckTargetCm) + "cm(뒤중심 보정 " + fmtL(m.cbTrimCm) +
      "cm) · 이음선 자리 " + fmtL(m.bandTopLenCm) + "cm · 외곽 뒤 " + fmtL(m.outerBackLenCm) + "cm = 뒤 목둘레 " + fmtL(m.backNeckLenCm) +
      "cm · 외곽 앞 " + fmtL(m.outerFrontLenCm) + "cm(전체 " + fmtL(m.outerLenCm) + ") · 앞 칼라 폭 " + fmtL(m.frontEdgeLenCm) +
      "cm · CB 전체 " + fmtL(m.cbHeightCm) + "cm · 세션 전용";
  }
  function updateBandOnePieceCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = bandOnePieceMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-25"));
    else if (m) setCollarNote(bandOnePieceSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-26"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  function updateWingCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const m = wingMeasure(project), stale = collarStale(project);
    syncCollarPresetLabel();
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !(project.working.collarDraft);
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && m.band && m.tip && stale) setCollarNote(i18n.msg("note.ui.set-collar-note-27"));
    else if (m && m.band && m.tip) setCollarNote(wingSummary(m));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-28"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  function updateStandaloneCollarPanel(project, gate, pd) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const cd = project && project.working && project.working.collarDraft;
    const m = cd && cd.type === "stand-collar" && cd.standalone ? cd.standalone.measure : null;
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;
    if (resetBtn) resetBtn.disabled = !cd;
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (m ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (m && collarStale(project)) setCollarNote(i18n.msg("note.ui.set-collar-note-29"));
    else if (m) {
      const d = m.attachDiffCm;
      setCollarNote(i18n.cat(" · ", [i18n.msg("note.ui.set-collar-note-34", { attach: fmtL(m.attachLenCm), neck: fmtL(m.neckTargetCm), sign: d >= 0 ? "+" : "−", diff: fmtL(Math.abs(d)) }),
        i18n.msg("note.ui.set-collar-note-35", { width: fmtL(m.collarWidthCm), rise: fmtL(m.frontRiseCm), setback: fmtL(m.topSetbackCm) }),
        m.frontExtensionCm > 0 ? i18n.msg("note.ui.set-collar-note-36", { cm: fmtL(m.frontExtensionCm) }) : null,
        m.spreadEachCm > 0 ? i18n.msg("note.ui.set-collar-note-37", { cm: fmtL(m.spreadEachCm), n: m.spreadCount }) : null,
        m.cbTrimCm > 0 ? i18n.msg("note.ui.set-collar-note-38", { cm: fmtL(m.cbTrimCm) }) : null,
        i18n.msg("note.ui.session-only")].filter(Boolean)));
    } else {
      const preset = selectedCollarPreset();
      setCollarNote((preset ? preset.label : "선택 제도형") + " 교재 기본값으로 단독 스탠드 칼라를 만듭니다 · 세션 전용");
    }
    syncCollarBodyModeUI(project); updateCollarCheckpointUI(project); updateCollarDraftSummary(project);
  }
  // 적용 버튼 글자(2026-11-19 ③): 밴드를 따로 제도하는 2피스(M·N·O·P) = «밴드 적용» → «카라 본체 적용»,
  //   독립 카라 전체를 한 번에 만드는 종류 = «카라 적용», «카라 없음» = «카라 없음 적용». ID·핸들러는 그대로.
  function syncCollarApplyLabel(project) {
    const b = document.getElementById("btnApplyCollar"); if (!b) return;
    const label = collarNoneSelected() ? t("note.ui.btn-collar-none") : isTwoPieceCollar(project) ? t("note.ui.btn-collar-band") : t("inspector.insp.btn-apply-collar");
    if (b.textContent !== label) b.textContent = label;
  }
  function updateNoneCollarPanel(project, gate) {
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    const applied = collarNoneApplied(project);
    if (applyBtn) applyBtn.disabled = !gate || applied;   // 직접 수정 중이어도 적용 가능(명시 승인 버튼)
    if (resetBtn) resetBtn.disabled = !(applied || project.working.collarDraft);
    syncCollarPresetLabel();
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (applied) setCollarNote(i18n.msg("note.ui.set-collar-note-30"));
    else setCollarNote(i18n.msg("note.ui.set-collar-note-" + (project.working.collarDraft || project.working.collarResult ? (collarBodyManual(project) ? "40" : "39") : "41")));
    setCollarBodyNote("");
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }
  // refresh 훅: 입력 복원(포커스 중 안 덮음) + 버튼/게이트 + committed 기준 note.
  function updateCollarPanel(project) {
    if (!project) return;
    const gate = collarGateOk(project), c = committedCollar(project);
    const setIf = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = fmtL(v); };
    const pd = collarPresetDefaults();   // 선택 제도형 stand 기본값(미구현이면 기본값 없음 → 입력 유지)
    syncCollarKindRows(project);
    syncCollarApplyLabel(project);
    if (collarNoneSelected()) { updateNoneCollarPanel(project, gate); return; }
    if (isOnePieceCollar(project)) { updateOnePieceCollarPanel(project, gate, pd); return; }
    if (isOpenCollar(project)) { updateOpenCollarPanel(project, gate, pd); return; }
    if (isWingCollar(project)) { updateWingCollarPanel(project, gate, pd); return; }
    if (isBandOnePieceCollar(project)) { updateBandOnePieceCollarPanel(project, gate, pd); return; }
    if (isFlatCollar(project)) { updateFlatCollarPanel(project, gate, pd); return; }
    if (isSailorCollar(project)) { updateSailorCollarPanel(project, gate, pd); return; }
    if (isBowCollar(project)) { updateBowCollarPanel(project, gate, pd); return; }
    if (isFrillCollar(project)) { updateFrillCollarPanel(project, gate, pd); return; }
    if (isHoodCollar(project)) { updateHoodCollarPanel(project, gate, pd); return; }
    if (isTailoredCollar(project)) { updateTailoredCollarPanel(project, gate, pd); return; }
    if (isShawlCollar(project)) { updateShawlCollarPanel(project, gate, pd); return; }
    if (isStandaloneCollar(project)) { updateStandaloneCollarPanel(project, gate, pd); return; }
    // ★ 커밋값은 **선택 제도형이 그대로일 때만** 우선한다(사용자 수정값을 기본값으로 덮지 않기 위해).
    //   제도형을 바꾸면 입력칸도 새 제도형 기본값으로 따라가야 한다 — 안 그러면 수치는 옛 제도형 것,
    //   construction(기초선 감산·안내점 올림)은 새 제도형 것이 되어 **교재에 없는 모순 조합**이 만들어진다.
    //   (실측 회귀: N 적용 후 O 선택 → 적용 시 올림 3 + O 의 기초선 −2.5 조합으로 엔진이 거부했다.)
    const keepEdits = c.has && pd.ok && c.presetId === pd.id;
    if (keepEdits && c.bandWidthCm != null) setIf("inpCollarStandHeight", c.bandWidthCm);
    else if (pd.ok) setIf("inpCollarStandHeight", pd.stand.bandWidthCm);
    if (keepEdits && c.frontRiseCm != null) setIf("inpCollarFrontRise", c.frontRiseCm);
    else if (pd.ok) setIf("inpCollarFrontRise", pd.stand.frontRiseCm);
    syncCollarPresetLabel();
    const applyBtn = document.getElementById("btnApplyCollar"), resetBtn = document.getElementById("btnResetCollar");
    if (applyBtn) applyBtn.disabled = !gate || !pd.ok;   // 미구현 제도형에서는 적용 불가(형상 생성기 없음)
    if (resetBtn) resetBtn.disabled = !c.has;
    if (!gate) setCollarNote(i18n.msg("note.ui.set-collar-note-2"));
    else if (!pd.ok) setCollarNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (c.has ? " · 현재 카라 형상은 그대로 유지" : "")));
    else if (c.has && collarStale(project)) setCollarNote(i18n.msg("note.ui.set-collar-note-31"));
    // 윗선 목 구간(upperNeckSegmentLenCm)은 곡률 반영값 — C2 봉제 길이는 앞끝 여백과 함께 C2 에서 확정.
    else if (c.has && c.geom && c.measure) {
      const m = c.measure;
      const red = (m.baselineReductionCm > 0 || m.guideRiseCm > 0)
        ? i18n.msg("note.ui.set-collar-note-44", { base: fmtL(m.baseLineLenCm), reduction: fmtL(m.baselineReductionCm), guide: fmtL(m.guideRiseCm) }) : null;
      setCollarNote(i18n.cat(" · ", [i18n.msg((m.cbTrimCm || 0) < 0 ? "note.ui.set-collar-note-43" : "note.ui.set-collar-note-42", { seam: fmtL(m.lowerNeckSeamLenCm), neck: fmtL(m.neckTargetCm != null ? m.neckTargetCm : m.lowerNeckSeamLenCm), cb: (m.cbTrimCm || 0) < 0 ? fmtL(-m.cbTrimCm) : fmtL(m.cbTrimCm || 0), upper: fmtL(m.upperNeckSegmentLenCm), ext: fmtL(m.lowerExtensionLenCm), rise: fmtL(c.frontRiseCm) }), red, i18n.msg("note.ui.session-only")].filter(Boolean)));
    }
    else setCollarNote(i18n.msg("note.ui.set-collar-note-32"));
    if (gate && pd.ok && collarStandOutdated(project)) { const n = document.getElementById("designCollarNote"); if (n) n.textContent += COLLAR_STAND_OUTDATED_NOTE; }
    updateCollarBodyPanel(project);
  }
  function refreshCollarUI(project) { syncCollarSubtabGate(project); updateCollarPanel(project); }

  // ── C2 칼라 본체 ── 스탠드 윗선 primitive 를 부착선으로. 스탠드가 준비(비스테일)됐을 때만.
  //   스탠드 높이·앞끝 올림이 바뀌면(deriveCollar 가 collarDraft 재생성) body 는 자동 소멸 → 명시적 재생성.
  function collarStandReady(project) { const c = committedCollar(project); return !!(c.has && c.geom && !collarStale(project) && collarGateOk(project) && isTwoPieceCollar(project)); }
  function committedCollarBody(project) {
    const bd = project && project.working && project.working.collarDraft && project.working.collarDraft.body;
    return bd ? { has: true, params: bd.parameters, attachLenCm: bd.attachLenCm, measure: bd.measure } : { has: false, params: null, attachLenCm: null, measure: null };
  }
  function deriveCollarBody(project, bodyParams) {
    if (!window.designCollar || !window.bodiceCheckpoint) return { ok: false, reason: "no-module" };
    const cd = project.working.collarDraft; if (!cd) return { ok: false, reason: "invalid-stand" };
    // 스탠드 result 재생성(순수, upperNeckPath·anchors 확보) → 본체 파생.
    let stand = window.designCollar.computeStand(window.bodiceCheckpoint.latest(project), cd.parameters.stand, cd.construction);
    if (!stand.ok) return stand;
    // 2026-11-12 밴드 곡선 규칙 변경: 옛 규칙으로 저장된 밴드(화면에 보이는 그 형상)는 자동으로 덮어쓰지 않는다 →
    //   본체도 **저장된 밴드 윗선**에 맞춘다(재계산한 새 밴드에 맞추면 화면의 밴드와 어긋난다). 새 곡선은 «카라 적용»으로만.
    if (!sameCollarOutline(stand.standGeometry.outline, cd.standGeometry && cd.standGeometry.outline)) {
      const top = storedBandTopPath(cd.standGeometry);
      if (!top) return { ok: false, reason: "invalid-stand" };
      stand = { ok: true, upperNeckPath: top };
    }
    const r = window.designCollar.computeBody(stand, bodyParams);
    if (!r.ok) return r;
    cd.body = { parameters: bodyParams, geometry: r.bodyGeometry, attachLenCm: r.attachLenCm, measure: r.measure, anchors: r.anchors };   // anchors = 표시 전용(hash 미포함)
    return { ok: true, result: r };
  }
  // 저장된 밴드 형상이 지금 규칙의 재계산 결과와 같은가(좌표 1e-7). 다르면 = 옛 곡선 규칙으로 만든 밴드(파일 열기 등).
  function sameCollarOutline(a, b) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    const near = (p, q) => (!p && !q) || (!!p && !!q && Math.abs(p.x - q.x) < 1e-7 && Math.abs(p.y - q.y) < 1e-7);
    return a.every((s, i) => s.kind === b[i].kind && near(s.from, b[i].from) && near(s.to, b[i].to) && near(s.c1, b[i].c1) && near(s.c2, b[i].c2));
  }
  // 저장된 밴드 외곽의 윗선(part "top" · 앞 → 뒤중심 순)을 뒤중심 → 앞 방향 경로로(computeBody 의 upperNeckPath 와 같은 꼴).
  function storedBandTopPath(g) {
    const top = (g && Array.isArray(g.outline)) ? g.outline.filter(q => q.part === "top") : [];
    if (!top.length) return null;
    return top.slice().reverse().map(q => q.kind === "cubic"
      ? { kind: "cubic", from: { x: q.to.x, y: q.to.y }, c1: { x: q.c2.x, y: q.c2.y }, c2: { x: q.c1.x, y: q.c1.y }, to: { x: q.from.x, y: q.from.y }, part: "attach" }
      : { kind: "line", from: { x: q.to.x, y: q.to.y }, to: { x: q.from.x, y: q.from.y }, part: "attach" });
  }
  function collarStandOutdated(project) {
    const cd = project && project.working && project.working.collarDraft;
    if (!cd || cd.type !== "shirt-two-piece" || !cd.standGeometry || !cd.parameters || !cd.parameters.stand || !window.designCollar || !window.bodiceCheckpoint || collarStale(project)) return false;
    const st = window.designCollar.computeStand(window.bodiceCheckpoint.latest(project), cd.parameters.stand, cd.construction);
    return !!(st.ok && !sameCollarOutline(st.standGeometry.outline, cd.standGeometry.outline));
  }
  const COLLAR_STAND_OUTDATED_NOTE = t("note.ui.collar-stand-outdated-note-1");
  function setCollarBodyNote(t) { const el = document.getElementById("designCollarBodyNote"); i18n.show(el, t); collarNoteTone(el, t); }
  function collarBodyFailStr(reason) {
    const m = { "invalid-stand": t("err.ui.invalid-stand-2"), "invalid-cb-width": t("err.ui.invalid-cb-width"), "invalid-point-diagonal": t("err.ui.invalid-point-diagonal"), "invalid-gap": t("err.ui.invalid-gap"), "cb-correction-failed": t("err.ui.cb-correction-failed"), "invalid-front-projection": t("err.ui.invalid-front-projection"), "invalid-outer-bow": t("err.ui.invalid-outer-bow-2"), "self-intersection": t("err.ui.self-intersection-5"), "no-module": "" };
    return m[reason] || "칼라 본체를 적용할 수 없습니다";
  }
  function onApplyCollarBody() {
    const project = designProjectNow(); if (!project) return;
    if (!collarStandReady(project)) { setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-1")); return; }
    const w = readNum("inpCollarBodyWidth", 1, 15), fw = readNum("inpCollarBodyFrontWidth", 1, 15), proj = readNum("inpCollarBodyProjection", 0, 15), bow = readNum("inpCollarBodyBow", -2, 2);
    if (!w.valid || !fw.valid || !proj.valid || !bow.valid) { setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-2")); return; }
    // CB 제도 간격(gap)은 입력이 없으므로 기존 커밋값(없으면 교재 M 기준)을 유지한다.
    const prevBody = committedCollarBody(project), pd = collarPresetDefaults();
    if (!pd.ok) { setCollarBodyNote(i18n.msg("note.ui.set-collar-note-33", { reason: i18n.lazy(() => collarFailStr(pd.reason)) })); return; }
    const gapCm = (prevBody.has && prevBody.params && prevBody.params.gapCm != null) ? prevBody.params.gapCm : pd.body.gapCm;   // 선택 프리셋 body 기본값
    const r = deriveCollarBody(project, { gapCm: gapCm, cbWidthCm: w.v, frontProjectionCm: proj.v, pointDiagonalCm: fw.v, outerBowCm: bow.v });
    if (!r.ok) { setCollarBodyNote(i18n.msg("note.ui.set-collar-note-33", { reason: collarBodyFailStr(r.reason) })); return; }   // 이전 유지
    if (window.designLayout) window.designLayout.afterCollar();
    if (typeof render === "function") render();
    updateCollarBodyPanel(project);
  }
  function onResetCollarBody() {
    const project = designProjectNow(); if (!project) return;
    if (project.working.collarDraft) project.working.collarDraft.body = null;
    if (window.designLayout) window.designLayout.afterCollar();
    if (typeof render === "function") render();
    updateCollarBodyPanel(project);
  }
  function updateCollarBodyPanel(project) {
    if (!project) return;
    if (!isTwoPieceCollar(project)) { syncCollarKindRows(project); return; }   // 한 장/단독 스탠드: 밴드/본체 UI 자체가 없다
    const ready = collarStandReady(project), cb = committedCollarBody(project);
    const setIf = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = fmtL(v); };
    const pd = collarPresetDefaults();   // 선택 제도형 body 기본값(미구현이면 기본값 없음 → 입력 유지)
    const p = cb.has ? cb.params : (pd.ok ? pd.body : null);
    if (p) {
      setIf("inpCollarBodyWidth", p.cbWidthCm); setIf("inpCollarBodyFrontWidth", p.pointDiagonalCm);
      setIf("inpCollarBodyProjection", p.frontProjectionCm);
      setIf("inpCollarBodyBow", p.outerBowCm != null ? p.outerBowCm : 0);
    }
    const applyBtn = document.getElementById("btnApplyCollarBody"), resetBtn = document.getElementById("btnResetCollarBody");
    if (applyBtn) applyBtn.disabled = !ready || !pd.ok;   // 미구현 제도형에서는 본체 적용 불가
    if (resetBtn) resetBtn.disabled = !cb.has;
    if (!ready) setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-3"));
    else if (!pd.ok) setCollarBodyNote(i18n.lazy(() => collarSelectionStr(pd.reason) + (cb.has ? " · 현재 본체 형상은 그대로 유지" : "")));
    else if (collarBodyManual(project)) {
      if (collarBodyInvalid(project)) setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-11", { reason: collarBodyReasonStr(project.working.collarDraft.body.invalidReason) }));
      else { const m = cb.measure || {}; setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-12", { diag: fmtL(m.pointDiagonalLenCm || 0), outer: fmtL(m.outerEdgeLenCm || 0) })); }
    }
    // 읽기 전용 실제 결과: CB 폭·앞쪽 폭·앞끝 접선 돌출·포인트 사선 길이(=앞폭·투영 합성)·앞끝 기울기.
    //   ★ 기울기는 부착선 로컬 접선 기준 평면 기하값(캔버스 축·착용 spread 아님). frontRise 와 무관.
    else if (cb.has && cb.measure && cb.measure.cbWidthCm != null) { const m = cb.measure;
      setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-13", { attach: fmtL(cb.attachLenCm), band: fmtL(m.bandAttachLenCm), cb: fmtL(m.cbCorrectionCm), gap: fmtL(m.gapCm), cbWidth: fmtL(m.cbWidthCm), proj: fmtL(m.frontProjectionCm), diag: fmtL(m.pointDiagonalLenCm), bow: fmtL(m.outerBowCm), outer: fmtL(m.outerEdgeLenCm) }));
    }
    else setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-4"));
    syncCollarBodyModeUI(project);
    updateCollarCheckpointUI(project);
    updateCollarDraftSummary(project);
  }

  // ── 카라 제도 보조수치(표시 전용) ── collarAnnotation.buildModel 이 named anchors·parameters·measures 로 만든
  //   표시 모델을 캔버스 오버레이(render.js)와 읽기 전용 패널이 소비한다. 형상·hash·게이트와 무관.
  //   토글 상태는 체크박스 DOM 하나(세션 UI) — 저장·hash 에 넣지 않는다.
  function collarAnnotationModel(project) {
    if (!project || !window.collarAnnotation || collarStale(project)) return null;
    const bodice = window.bodiceCheckpoint ? window.bodiceCheckpoint.latest(project) : null;
    return window.collarAnnotation.buildModel(project.working.collarDraft, bodice);
  }
  // render.js 가 읽는다: design stage · 카라 서브탭 · 토글 ON · 모델 있음 일 때만 모델, 그 외 null.
  function collarAnnotationForRender() {
    if (!isDesignStageActive() || currentDesignSubtab() !== "collar") return null;
    const chk = document.getElementById("chkCollarDraftDims"); if (!chk || !chk.checked) return null;
    return collarAnnotationModel(designProjectNow());
  }
  function fmtCm(v) { return v == null ? "—" : (Math.round(v * 100) / 100).toFixed(2); }
  function fillDraftList(listId, rows) {
    const dl = document.getElementById(listId); if (!dl) return;
    const nodes = [];
    rows.forEach(r => {
      const dt = document.createElement("dt"); dt.textContent = i18n.fromKo(r.label);
      const dd = document.createElement("dd"); dd.setAttribute("data-key", r.key);
      dd.textContent = r.text != null ? r.text : (r.value == null ? "—" : fmtCm(r.value) + " " + (r.unit || "cm"));
      if (r.status === "match") { dd.textContent += i18n.t("note.ui.draft-fit"); dd.setAttribute("data-status", "match"); }
      else if (r.status === "mismatch") dd.setAttribute("data-status", "mismatch");
      nodes.push(dt, dd);
    });
    dl.replaceChildren.apply(dl, nodes);
  }
  function updateCollarDraftSummary(project) {
    const model = collarAnnotationModel(project);
    const note = document.getElementById("collarDraftModeNote");
    fillDraftList("collarDraftInputs", model ? model.inputs : []);
    fillDraftList("collarDraftResults", model ? model.results : []);
    if (note) i18n.show(note, !model ? i18n.msg(collarNoneApplied(project) ? "note.ui.collar-none-no-dims" : isTwoPieceCollar(project) ? "note.ui.after-band-apply" : "note.ui.after-collar-apply") : (model.note || ""));
  }
  // 언어를 바꾸면 카라 제도 수치표를 다시 그린다(표시 전용 · 프로젝트 무변경).
  i18n.onChange(() => { const p = designProjectNow(); if (p) updateCollarDraftSummary(p); if (typeof isDesignStageActive === "function" && isDesignStageActive() && typeof render === "function") render(); });

  // ── C3 칼라 본체 직접 편집(관리형 선, 소매산 manual 미러) ──
  function collarBodyManual(project) { const cd = project && project.working && project.working.collarDraft; return !!(cd && cd.body && cd.body.mode === "manual"); }
  function collarBodyInvalid(project) { const cd = project && project.working && project.working.collarDraft; return !!(cd && cd.body && cd.body.invalid); }
  function collarBodyReasonStr(reason) {
    const m = { "endpoint-cbouter": t("err.ui.endpoint-cbouter"), "endpoint-attachfront": t("err.ui.endpoint-attachfront"), "not-closed": t("err.ui.not-closed"), "self-intersection": t("err.ui.self-intersection-6"), "degenerate-area": t("err.ui.degenerate-area"), "no-line": t("err.ui.no-line"), "no-attach": t("err.ui.no-attach") };
    return m[reason] || t("err.ui.collar-check-generic");
  }
  // 파라미터 본체 → 관리형 선(collar-body) 변환. 스탠드+본체 파라미터 입력 잠금(부착선 고정).
  function onCollarBodyManual() {
    const project = designProjectNow(); if (!project || !window.designCollar || !window.designLineTool) return;
    if (!collarStandReady(project)) { setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-5")); return; }
    const cd = project.working.collarDraft;
    if (!cd.body || !cd.body.geometry) { setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-6")); return; }
    if (cd.body.mode === "manual") { reenterCollarBodyEdit(project); return; }
    const lc = window.designCollar.collarBodyLineFromGeometry(cd.body.geometry);
    if (!lc) { setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-7")); return; }
    const ls = project.working.patternLines || (project.working.patternLines = []);
    const id = window.designLineTool.nextId(ls);
    ls.push({ id: id, piece: "collar", role: "boundary", managedBy: "collar-body", segments: lc.segments });
    cd.body.mode = "manual"; cd.body.lineId = id; cd.body.invalid = false; cd.body.invalidReason = null; cd.body.manualLocked = lc.locked;
    // 2026-11-11 김님 «M 기본형 적용했는데 선 수정이 안 된다»: 관리선만 만들고 선택·편집 모드로 들어가지 않아, 아래 «선택·편집»을
    //   따로 켜기 전엔 칼라를 눌러도 아무 일이 없었다. 바로 선택·편집으로 들어간다(작성 중 그리기는 버리지 않음 · 형상·잠금 무변경).
    const T = window.designLineTool;
    if (T.getMode() !== "select" && !(T.getMode() === "draw" && T.getDraft())) T.setMode("select");
    if (typeof render === "function") render();
    updateCollarBodyPanel(project);
    if (T.getMode() !== "select") setCollarBodyNote(COLLAR_EDIT_DRAFT_NOTE);   // 그리던 선 보존 분기 — 왜 칼라 선이 안 잡히는지 알린다
  }
  // 2026-11-12 김님 «카라 모양 수정은 아직 안 되는 것 같다»: 본체가 이미 직접 수정(manual)인데 선 도구가 꺼져 있으면(«편집 종료» · 파일 열기 뒤 ·
  //   그리기 취소 뒤) 패널은 «직접 수정 중»이라 하면서 칼라 선을 눌러도 아무 일이 없고, 다시 켤 버튼(«본체 직접 수정»)은 숨겨져 있었다.
  //   → manual 중에는 같은 버튼을 «본체 선 편집 켜기»로 남겨 선택·편집으로 다시 들어가게 한다(형상·관리선·잠금 무변경 · 그리던 선은 버리지 않음).
  const COLLAR_EDIT_DRAFT_NOTE = t("note.ui.collar-edit-draft-note-1");
  function reenterCollarBodyEdit(project) {
    const T = window.designLineTool; if (!T) return;
    if (T.getMode() === "draw" && T.getDraft()) { setCollarBodyNote(COLLAR_EDIT_DRAFT_NOTE); return; }
    if (T.getMode() !== "select") { T.setMode("select"); if (typeof render === "function") render(); }
    updateCollarBodyPanel(project);
    setCollarBodyNote(i18n.msg("note.ui.set-collar-body-note-8"));
  }
  // 기본형으로 돌아가기(manual → parametric): 관리선만 제거(다른 선 보존), 보존 파라미터로 재파생.
  function onCollarBodyRevert() {
    const project = designProjectNow(); if (!project) return;
    const cd = project.working.collarDraft; if (!cd || !cd.body || cd.body.mode !== "manual") return;
    project.working.patternLines = (project.working.patternLines || []).filter(l => l.id !== cd.body.lineId);   // 관리선만 제거
    const r = deriveCollarBody(project, cd.body.parameters);   // 보존 파라미터로 parametric 재생성(mode 없음=parametric)
    if (typeof render === "function") render();
    updateCollarPanel(project);   // 밴드 쪽 버튼·안내까지 다시 맞춘다(종전: 본체 패널만 갱신 → «카라 적용»이 잠긴 채 남았다 · 2026-11-12 실측)
    setCollarBodyNote(r.ok ? i18n.msg("note.ui.set-collar-body-note-9") : i18n.msg("note.ui.set-collar-body-note-14", { reason: collarBodyFailStr(r.reason) }));
  }
  // designLineTool 관리선 편집 pointerup 이 호출: 검증→갱신/무효(마지막 유효 geometry 유지).
  function recomposeCollarBody() {
    const project = designProjectNow(); if (!project || !window.designCollar) return;
    const cd = project.working.collarDraft; if (!cd || !cd.body || cd.body.mode !== "manual") return;
    const line = (project.working.patternLines || []).find(l => l.id === cd.body.lineId);
    if (!line) { cd.body.invalid = true; cd.body.invalidReason = "no-line"; updateCollarBodyPanel(project); return; }
    const r = window.designCollar.computeFromBodyLine(line.segments, cd.body.manualLocked);
    if (!r.ok) { cd.body.invalid = true; cd.body.invalidReason = r.reason; }   // 무효: 마지막 유효 geometry 유지
    else { cd.body.invalid = false; cd.body.invalidReason = null; cd.body.geometry = r.bodyGeometry; cd.body.attachLenCm = r.attachLenCm; cd.body.measure = r.measure; }
    updateCollarBodyPanel(project);
  }
  // manual 이면 스탠드·본체 파라미터 입력 잠금 + 기본형으로 돌아가기 노출·직접 수정 숨김.
  function syncCollarBodyModeUI(project) {
    const twoPiece = isTwoPieceCollar(project);
    const manual = twoPiece && collarBodyManual(project), ready = collarStandReady(project), hasBody = committedCollarBody(project).has;
    const manualBtn = document.getElementById("btnCollarBodyManual"), revertBtn = document.getElementById("btnCollarBodyRevert");
    // manual 중에도 버튼을 남긴다(«본체 선 편집 켜기» — 선 도구가 꺼졌을 때 다시 들어가는 길 · reenterCollarBodyEdit).
    if (manualBtn) { manualBtn.hidden = !twoPiece; manualBtn.disabled = !(twoPiece && ready && hasBody); manualBtn.textContent = manual ? t("note.ui.btn-collar-body-edit") : t("inspector.insp.btn-collar-body-manual"); }
    if (revertBtn) revertBtn.hidden = !twoPiece || !manual;
    // 입력은 manual 이면 잠금·아니면 해제(다른 disable 조건 없음). 부착선이 스탠드에 고정되므로 스탠드 입력도 잠금.
    ["inpCollarStandHeight", "inpCollarFrontRise", "inpCollarBodyWidth", "inpCollarBodyFrontWidth", "inpCollarBodyProjection", "inpCollarBodyBow"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.disabled = manual; });
    // 적용/초기화 버튼은 기존 gate/ready 상태 위에 manual 잠금을 얹는다(manual 이면 무조건 disabled).
    if (manual) ["btnApplyCollar", "btnResetCollar", "btnApplyCollarBody", "btnResetCollarBody"].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = true; });
    const selectable = !manual && collarGateOk(project);   // («교재 M 기본형으로 초기화» 버튼은 2026-11-12 제거 — 선택 → 적용이 정상 동선)
    ["selCollarPreset", "selCollarFamily"].forEach(id => { const el = document.getElementById(id); if (el) el.disabled = !selectable; });
    if (typeof syncCollarGroups === "function") syncCollarGroups(project);   // 그룹 요약·미적용·잠김 사유(모든 칼라 종류 패널이 여기를 지난다)
  }

  // ── 칼라 설정 그룹(DOROBO-INSPECTOR-COLLAR-01) — 표시 전용 ──
  //   접힌 그룹의 요약 값 · 미적용/입력 오류 · 본체 잠김(밴드 먼저) · 직접 수정 중/무효. 적용·완료 판정과 엔진·저장은 건드리지 않는다.
  //   사유는 하단(collarPendingNote)에도 낸다 → 어느 그룹을 접어도 다음에 누를 버튼과 막힌 이유가 보인다.
  const COLLAR_BAND_FIELDS = [["bandWidthCm", "inpCollarStandHeight"], ["frontRiseCm", "inpCollarFrontRise"]];
  const COLLAR_BODY_FIELDS = [["cbWidthCm", "inpCollarBodyWidth"], ["pointDiagonalCm", "inpCollarBodyFrontWidth"], ["frontProjectionCm", "inpCollarBodyProjection"], ["outerBowCm", "inpCollarBodyBow"]];
  const COLLAR_HOOD_FIELDS = [["headCircumferenceCm", "inpHoodHead"], ["hoodMeasureCm", "inpHoodMeasure"]];
  function syncCollarGroups(project) {
    const panel = document.querySelector('[data-panel="design-body"] [data-subtab="collar"]'); if (!panel || !project) return;
    const $id = id => document.getElementById(id), val = id => { const el = $id(id); return el ? String(el.value).trim() : ""; };
    const sum = (k, txt) => { const el = panel.querySelector('[data-ig-sum="' + k + '"]'); if (el && el.textContent !== txt) el.textContent = txt; };
    const FLAG = { pending: "note.ui.ig-flag-pending", error: "note.ui.ig-flag-error", manual: "note.ui.ig-flag-manual", locked: "note.ui.ig-flag-band-first", invalid: "note.ui.ig-flag-edit-invalid" };
    const flag = (k, state) => {
      const el = panel.querySelector('[data-ig-flag="' + k + '"]'); if (!el) return;
      el.hidden = !state;
      if (state) { el.setAttribute("data-state", state); el.textContent = i18n.t(FLAG[state]); } else el.removeAttribute("data-state");
    };
    // 0.1 반올림 표시(fmtL)로 되채우는 칸뿐이라 반올림 값도 같다고 본다. 빈 칸·숫자 아님·min–max 밖 = 입력 오류.
    const same = (id, v) => { const raw = val(id), n = Number(raw); return raw !== "" && v != null && (Math.abs(n - v) < 1e-9 || Math.abs(n - Number(fmtL(v))) < 1e-9); };
    const bad = id => { const el = $id(id), raw = val(id), n = Number(raw); return !!el && (raw === "" || !isFinite(n) || (el.min !== "" && n < Number(el.min)) || (el.max !== "" && n > Number(el.max))); };
    const differs = (fields, p) => fields.some(([k, id]) => !same(id, p ? (p[k] != null ? p[k] : k === "outerBowCm" ? 0 : null) : null));
    const anyBad = fields => fields.some(f => bad(f[1]));

    const cd = project.working.collarDraft || null, none = collarNoneSelected(), noneOn = collarNoneApplied(project);
    const kind = activeCollarKind(project), two = kind === "two-piece", hood = kind === "hood", sel = none ? null : resolveCollarSelection();
    const manual = two && collarBodyManual(project), invalid = manual && collarBodyInvalid(project);
    const applied = !!cd && !collarStale(project), params = (cd && cd.parameters) || {};
    const typePending = none ? !noneOn : !!(sel && sel.ok) && !(applied && cd.presetId === sel.presetId);   // 고른 것 ≠ 적용된 것
    const inputs = two ? COLLAR_BAND_FIELDS : hood ? COLLAR_HOOD_FIELDS : [];
    const st = { type: typePending ? "pending" : null, apply: null, body: null };
    if (typePending || (applied && inputs.length && differs(inputs, two ? params.stand : params.hood))) st.apply = "pending";
    if (!manual && anyBad(inputs)) st.apply = "error";
    const body = committedCollarBody(project);
    if (two && !manual) st.body = !collarStandReady(project) ? "locked" : anyBad(COLLAR_BODY_FIELDS) ? "error" : !body.has || differs(COLLAR_BODY_FIELDS, body.params) ? "pending" : null;
    flag("collar-type", st.type); flag("collar-apply", st.apply);
    flag("collar-body", invalid ? "invalid" : manual ? "manual" : st.body); flag("collar-edit", invalid ? "invalid" : manual ? "manual" : null);

    // 제목·요약 값
    const title = panel.querySelector('[data-ig="collar-apply"] .ig-title'), titleKey = two ? "inspector.ig.collar-band" : "inspector.ig.collar-apply";
    if (title) { title.setAttribute("data-i18n", titleKey); if (title.textContent !== i18n.t(titleKey)) title.textContent = i18n.t(titleKey); }
    const CP = window.collarPresets, fid = selectedCollarFamilyId(), vid = selectedCollarVariantId();
    const d = !none && CP ? CP.displayTitle(fid, vid) : null, v = !none && CP ? CP.variant(fid, vid) : null, or = id => val(id) === "" ? "—" : val(id);
    sum("collar-type", none ? i18n.t("note.ui.collar-none") : (d ? d.familyLabel : "") + (v ? " · " + presetDisplayName(v.label) : ""));
    sum("collar-apply", two ? i18n.t("note.ui.ig-sum-collar-band", { w: or("inpCollarStandHeight"), r: or("inpCollarFrontRise") }) : hood ? i18n.t("note.ui.ig-sum-collar-hood", { h: or("inpHoodHead"), m: or("inpHoodMeasure") }) : typePending ? "" : i18n.t("note.ui.ig-sum-applied"));
    sum("collar-body", i18n.t("note.ui.ig-sum-collar-body", { w: or("inpCollarBodyWidth"), d: or("inpCollarBodyFrontWidth") }));
    sum("collar-ref", ($id("chkCollarDraftDims") || {}).checked ? i18n.t("note.ui.ig-sum-dims-on") : "");

    // 하단 안내
    let notice = false;   // 막힌 일이 아니라 미리 알리는 말만 있을 때 = 보통 글자색
    const q = key => "«" + i18n.t(key) + "»", BAND = i18n.t("note.ui.collar-part-band"), BODY = i18n.t("inspector.insp.label-18"), lines = [], more = [];
    if (none) { if (typePending) lines.push(i18n.t("note.brief.collar-none-pending")); }
    else if (invalid) lines.push(i18n.t("note.brief.collar-edit-invalid", { reason: collarBodyReasonStr(cd.body.invalidReason) }));
    else if (manual) lines.push(i18n.t("note.brief.collar-edit-on"));
    else {
      const part = two ? BAND : i18n.t("inspector.ig.collar-apply"), errs = [];
      if (st.apply === "error") errs.push(part);
      if (st.body === "error") errs.push(BODY);
      if (errs.length) { const g = { groups: errs.join(" · ") }; lines.push(i18n.t("note.brief.input-error", g)); more.push(i18n.t("note.ui.ig-error-note", g)); }
      const list = [], names = [];
      if (typePending && (!two || cd || noneOn)) names.push(i18n.t("inspector.insp.sel-collar-family-label"));
      if (st.apply === "pending" && (two || !typePending)) names.push(part);
      if (names.length) list.push(names.join("·") + " → " + q(two ? "note.ui.btn-collar-band" : "inspector.insp.btn-apply-collar"));
      if (st.body === "pending") list.push(BODY + " → " + q("inspector.insp.btn-apply-collar-body"));
      if (list.length) lines.push(i18n.t("note.brief.sleeve-pending", { list: list.join(" / ") }));
      if (st.body === "locked") lines.push(i18n.t("note.brief.collar-body-locked"));
      // 본체가 있고 «밴드 적용»을 누를 수 있으면 치수가 같아도 늘 예고한다 — 누르면 본체가 지워진다(deriveCollar).
      else if (two && body.has && !($id("btnApplyCollar") || {}).disabled) { notice = !lines.length; lines.push(i18n.t("note.brief.collar-band-loss")); }
    }
    const pn = $id("collarPendingNote"), err = invalid || st.apply === "error" || st.body === "error";
    if (pn) { pn.hidden = !lines.length; if (err) pn.setAttribute("data-state", "error"); else pn.removeAttribute("data-state"); brief(pn, lines.join(" · "), more.join(" · "), err ? "err" : notice ? null : "warn"); }
    const mark = (id, on) => { const b = $id(id); if (b) { if (on) b.setAttribute("data-pending", "true"); else b.removeAttribute("data-pending"); } };
    mark("btnApplyCollar", st.apply === "pending"); mark("btnApplyCollarBody", st.body === "pending");
    if (typeof syncFoot === "function") syncFoot("collar");
  }

  // ── 카라 모양 완료 체크포인트(collarCheckpoint) ──
  function collarCPFailStr(reason) {
    const m = { "no-bodice": t("err.ui.no-bodice-2"), "bodice-stale": t("err.ui.bodice-stale-2"), "no-collar": t("err.ui.no-collar"),
      "source-mismatch": t("err.ui.source-mismatch-3"), "no-sleeve": t("err.ui.no-sleeve-3"), "sleeve-stale": t("err.ui.sleeve-stale"),
      "no-stand": t("err.ui.no-stand"), "no-standalone": t("err.ui.no-standalone"), "no-body": t("err.ui.no-body"), "body-invalid": t("err.ui.body-invalid"), "manual-line-missing": t("err.ui.manual-line-missing-2"),
      "attach-length-mismatch": t("err.ui.attach-length-mismatch"), "break-line-missing": t("err.ui.break-line-missing"),
      "no-tip": t("err.ui.no-tip"), "tip-unmeasured": t("err.ui.tip-unmeasured"), "tip-length-mismatch": t("err.ui.tip-length-mismatch"), "tip-recompute": t("err.ui.tip-recompute"),
      "no-flat-collar": t("err.ui.no-flat-collar"), "flat-recompute": t("err.ui.flat-recompute"),
      "attach-not-shorter": t("err.ui.attach-not-shorter"), "shoulder-overlap-mismatch": t("err.ui.shoulder-overlap-mismatch"),
      "no-sailor-collar": t("err.ui.no-sailor-collar"), "sailor-recompute": t("err.ui.sailor-recompute"),
      "no-bow-collar": t("err.ui.no-bow-collar"), "bow-recompute": t("err.ui.bow-recompute"),
      "no-frill-collar": t("err.ui.no-frill-collar"), "frill-recompute": t("err.ui.frill-recompute"),
      "no-hood": t("err.ui.no-hood"), "hood-recompute": t("err.ui.hood-recompute"),
      "no-tailored-collar": t("err.ui.no-tailored-collar"), "tailored-recompute": t("err.ui.tailored-recompute"),
      "no-shawl-collar": t("err.ui.no-shawl-collar"), "shawl-recompute": t("err.ui.shawl-recompute"),
      "outer-not-continuous": t("err.ui.outer-not-continuous"),
      "shawl-has-notch": t("err.ui.shawl-has-notch"),
      "outer-curve-failed": t("err.ui.outer-curve-failed"), "attach-curve-failed": t("err.ui.attach-curve-failed"),
      "collar-stand-mismatch": t("err.ui.collar-stand-mismatch"), "lapel-width-mismatch": t("err.ui.lapel-width-mismatch"),
      "collar-tip-mismatch": t("err.ui.collar-tip-mismatch"), "stand-remainder-mismatch": t("err.ui.stand-remainder-mismatch"),
      "lapel-link-missing": t("err.ui.lapel-link-missing"),
      "front-attach-mismatch": t("err.ui.front-attach-mismatch"), "back-attach-mismatch": t("err.ui.back-attach-mismatch"),
      "hood-width-mismatch": t("err.ui.hood-width-mismatch"), "hood-length-mismatch": t("err.ui.hood-length-mismatch"),
      "top-straight-mismatch": t("err.ui.top-straight-mismatch"), "snp-radius-mismatch": t("err.ui.snp-radius-mismatch"),
      "hood-guide-missing": t("err.ui.hood-guide-missing"),
      "gather-length-mismatch": t("err.ui.gather-length-mismatch"), "spread-mismatch": t("err.ui.spread-mismatch"), "slash-lines-missing": t("err.ui.slash-lines-missing"),
      "attach-end-mismatch": t("err.ui.attach-end-mismatch"), "ribbon-length-mismatch": t("err.ui.ribbon-length-mismatch"),
      "total-length-mismatch": t("err.ui.total-length-mismatch"), "attach-end-mark-missing": t("err.ui.attach-end-mark-missing"),
      "back-outer-mismatch": t("err.ui.back-outer-mismatch"), "shoulder-width-mismatch": t("err.ui.shoulder-width-mismatch"),
      "back-corner-not-square": t("err.ui.back-corner-not-square"),
      "shoulder-mark-missing": t("err.ui.shoulder-mark-missing"), "collar-width-mismatch": t("err.ui.collar-width-mismatch"),
      "front-end-mismatch": t("err.ui.front-end-mismatch"), "front-end-offset-mismatch": t("err.ui.front-end-offset-mismatch"),
      "shoulder-butt-missing": t("err.ui.shoulder-butt-missing"),
      "no-joined": t("err.ui.no-joined"), "joined-recompute": t("err.ui.joined-recompute"), "outer-back-mismatch": t("err.ui.outer-back-mismatch"), "front-width-mismatch": t("err.ui.front-width-mismatch"), "cb-height-mismatch": t("err.ui.cb-height-mismatch"),
      "seam-length-mismatch": t("err.ui.seam-length-mismatch"), "gap-missing": t("err.ui.gap-missing"), "extension-included": t("err.ui.extension-included"), "unmeasured": t("err.ui.unmeasured"), "no-project": t("err.ui.no-project"), "no-module": "" };
    if (m[reason] != null) return m[reason];
    if (reason && reason.indexOf("sailor-") === 0) return "세일러 칼라 형상 오류(" + reason.slice(7) + ")";
    if (reason && reason.indexOf("bow-") === 0) return "보 칼라 형상 오류(" + reason.slice(4) + ")";
    if (reason && reason.indexOf("frill-") === 0) return "프릴 칼라 형상 오류(" + reason.slice(6) + ")";
    if (reason && reason.indexOf("hood-") === 0) return "후드 형상 오류(" + reason.slice(5) + ")";
    if (reason && reason.indexOf("tailored-") === 0) return "테일러드 칼라 형상 오류(" + reason.slice(9) + ")";
    if (reason && reason.indexOf("shawl-") === 0) return "숄 칼라 형상 오류(" + reason.slice(6) + ")";
    if (reason && reason.indexOf("flat-") === 0) return "플랫 칼라 형상 오류(" + reason.slice(5) + ")";
    if (reason && reason.indexOf("joined-") === 0) return "밴드+위 칼라 형상 오류(" + reason.slice(7) + ")";
    if (reason && reason.indexOf("standalone-") === 0) return "스탠드 칼라 형상 오류(" + reason.slice(11) + ")";
    if (reason && reason.indexOf("stand-") === 0) return "스탠드 형상 오류(" + reason.slice(6) + ")";
    if (reason && reason.indexOf("body-") === 0) return "본체 형상 오류(" + reason.slice(5) + ")";
    return t("err.ui.collar-check-generic");   // 문구 없는 사유 — 내부 코드를 화면에 내지 않는다
  }
  function updateCollarCheckpointUI(project) {
    const checkNote = document.getElementById("designCollarCheckNote");
    const statusNote = document.getElementById("designCollarStatusNote");
    const btn = document.getElementById("btnCompleteCollar");
    if (!project || !window.collarCheckpoint) { if (btn) btn.disabled = true; if (checkNote) i18n.show(checkNote, ""); if (statusNote) i18n.show(statusNote, i18n.msg("inspector.insp.design-collar-status-note")); miKeep("collar", false, project); return; }
    if (collarNoneApplied(project) && !project.working.collarDraft) {   // «카라 없음»: 카라 완료 단계 자체가 없다
      if (btn) btn.disabled = true;
      if (checkNote) i18n.show(checkNote, "");
      if (statusNote) brief(statusNote, i18n.msg("note.brief.collar-none-done"), i18n.msg("note.ui.collar-status-none"), "ok");
      if (typeof syncFoot === "function") syncFoot("collar", { ok: true, done: true, has: true });
      miKeep("collar", false, project);
      updateDesignResultUI(project);
      return;
    }
    const c = window.collarCheckpoint.check(project), cd = project.working.collarDraft;
    // 하단 검사 줄: 통과 = 짧은 줄 + 실측 «자세히» / 막힘 = 사유 전문(접혀도 보임) + 실측 «자세히».
    const showCheck = long => brief(checkNote, c.ok ? i18n.msg("note.brief.check-ok") : i18n.msg("note.ui.status-check", { why: i18n.lazy(() => collarCPFailStr(c.fails[0])) }), long, c.ok ? "ok" : "warn");
    if (checkNote && cd && cd.type === "shirt-one-piece") {
      const m = (cd.onePiece && cd.onePiece.measure) || null;
      showCheck(m ? "한 장 칼라: 달림선 " + fmtL(m.attachLenCm) + "·목둘레 " + fmtL(m.neckTargetCm) + "·꺾임선 " + fmtL(m.foldLenCm) + "·외곽 " + fmtL(m.outerLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "shirt-wing-collar") {
      const b = cd.measure || null, t = (cd.tip && cd.tip.measure) || null;
      showCheck((b && t) ? "윙 칼라: 달림선 " + fmtL(b.lowerNeckSeamLenCm) + "·목둘레 " + fmtL(b.neckTargetCm) + "·꺾임선 " + fmtL(b.upperNeckSegmentLenCm) + "cm · 칼라 끝 밑변 " + fmtL(t.foldBaseLenCm) + "·앞변 " + fmtL(t.tipEdgeLenCm) + "·후퇴 " + fmtL(t.tipSetbackLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "sailor-collar") {
      const m = (cd.sailor && cd.sailor.measure) || null;
      const sym = collarDraftSymbol(cd);
      showCheck(m ? "세일러 칼라" + (sym ? " " + sym : "") + ": V 목선 " + fmtL(m.vNeckLenCm) + "·달림선 " + fmtL(m.attachLenCm) + "·목둘레 " + fmtL(m.neckTargetCm) + "cm(부족 " + fmtL(m.attachShortfallCm) + ") · 어깨 겹침 " + fmtL(m.shoulderTipGapCm) + "cm · 뒤 중심 " + fmtL(m.cbWidthLenCm) + "·뒤 외곽 " + fmtL(m.backOuterLenCm) + "(모서리 " + fmtL(m.backCornerAngleDeg) + "°)·어깨 폭 " + fmtL(m.shoulderWidthLenCm) + "cm · 외곽 " + fmtL(m.outerLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "bow-collar") {
      const m = (cd.bow && cd.bow.measure) || null;
      const sym = collarDraftSymbol(cd);
      showCheck(m ? "보 칼라" + (sym ? " " + sym : "") + ": 달림선 " + fmtL(m.attachLenCm) + "·×+⊠ " + fmtL(m.neckTargetCm) + "cm(뒤목 " + fmtL(m.backNeckLenCm) + "+앞 달림 " + fmtL(m.frontAttachLenCm) + ") · 칼라 달림 끝 " + fmtL(m.attachEndFromCfCm) + "cm · 리본 " + fmtL(m.ribbonLenCm) + "·칼라 폭 " + fmtL(m.collarWidthLenCm) + "·전체 " + fmtL(m.totalLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "frill-collar") {
      const m = (cd.frill && cd.frill.measure) || null;
      const sym = collarDraftSymbol(cd);
      showCheck(m ? (sym ? i18n.msg("note.ui.frill-check-sym", { sym: sym, body: frillCollarBody(m) }) : i18n.msg("note.ui.frill-check", { body: frillCollarBody(m) })) : "");
    }
    else if (checkNote && cd && cd.type === "hood") {
      const m = (cd.hood && cd.hood.measure) || null;
      showCheck(m ? "후드 d: 달림선 " + fmtL(m.attachLenCm) + "·몸판 목둘레 " + fmtL(m.neckTargetCm) + "cm(앞 " + fmtL(m.frontAttachLenCm) + "·뒤 " + fmtL(m.backAttachLenCm) + ") · 폭 " + fmtL(m.hoodWidthCm) + "·길이 " + fmtL(m.hoodLengthCm) + "cm · 뒤 중심선 " + fmtL(m.cbLenCm) + "·윗변 " + fmtL(m.topStraightLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "tailored-collar") {
      const m = (cd.tailored && cd.tailored.measure) || null;
      const sym = collarDraftSymbol(cd);
      showCheck(m ? "테일러드 칼라" + (sym ? " " + sym : "") + ": 뒤 달림선 " + fmtL(m.backAttachLenCm) + "·뒤 목둘레 " + fmtL(m.backNeckLenCm) + "cm(누임 " + fmtL(m.layDownAngleDeg) + "°) · 칼라 허리 " + fmtL(m.cbStandLenCm) + "·폭 " + fmtL(m.cbWidthLenCm) + "·라펠 " + fmtL(m.lapelWidthLenCm) + "cm · 칼라 끝 " + fmtL(m.collarTipToLapelCm) + "cm · 외곽 " + fmtL(m.outerLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "shawl-collar") {
      const m = (cd.shawl && cd.shawl.measure) || null;
      const sym = collarDraftSymbol(cd);
      showCheck(m ? "숄 칼라" + (sym ? " " + sym : "") + ": 뒤 달림선 " + fmtL(m.backAttachLenCm) + "·뒤 목둘레 " + fmtL(m.backNeckLenCm) + "cm(누임 " + fmtL(m.layDownAngleDeg) + "°) · 칼라 허리 " + fmtL(m.cbStandLenCm) + "·폭 " + fmtL(m.cbWidthLenCm) + "·라펠 " + fmtL(m.lapelWidthLenCm) + "cm · 외곽 " + fmtL(m.outerLenCm) + "cm(칼라 " + fmtL(m.collarOuterLenCm) + ") · 이음선 " + fmtL(m.seamLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "flat-collar-overlap") {
      const m = (cd.flat && cd.flat.measure) || null;
      showCheck(m ? "플랫 칼라 T: 달림선 " + fmtL(m.attachLenCm) + "·몸판 목둘레 " + fmtL(m.neckTargetCm) + "cm(부족 " + fmtL(m.attachShortfallCm) + ") · 어깨 겹침 " + fmtL(m.shoulderTipGapCm) + "cm · 칼라 폭 뒤중심 " + fmtL(m.cbWidthLenCm) + "·어깨 " + fmtL(m.shoulderWidthLenCm) + "cm · 앞 끝선 " + fmtL(m.frontEndLenCm) + "·안내선 " + fmtL(m.frontEndOffsetLenCm) + "cm · 외곽선 " + fmtL(m.outerLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "flat-collar") {
      const m = (cd.flat && cd.flat.measure) || null;
      showCheck(m ? "플랫 칼라: 달림선 " + fmtL(m.attachLenCm) + "·몸판 목둘레 " + fmtL(m.neckTargetCm) + "cm · 칼라 폭 뒤중심 " + fmtL(m.cbWidthLenCm) + "·어깨 " + fmtL(m.shoulderWidthLenCm) + "cm · 앞 끝선 " + fmtL(m.frontEndLenCm) + "·안내선 " + fmtL(m.frontEndOffsetLenCm) + "cm · 외곽선 " + fmtL(m.outerLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "shirt-band-one-piece") {
      const m = (cd.joined && cd.joined.measure) || null;
      showCheck(m ? "밴드+위 칼라 한 장: 달림선 " + fmtL(m.lowerNeckSeamLenCm) + "·목둘레 " + fmtL(m.neckTargetCm) + "·이음선 자리 " + fmtL(m.bandTopLenCm) + "cm · 외곽 뒤 " + fmtL(m.outerBackLenCm) + "(뒤 목둘레 " + fmtL(m.backNeckLenCm) + ")·앞 " + fmtL(m.outerFrontLenCm) + "·전체 " + fmtL(m.outerLenCm) + "cm · 앞 칼라 폭 " + fmtL(m.frontEdgeLenCm) + "·CB " + fmtL(m.cbHeightCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "shirt-open-collar") {
      const m = (cd.openCollar && cd.openCollar.measure) || null;
      showCheck(m ? "오픈 칼라: 달림선 " + fmtL(m.attachLenCm) + "·목둘레 " + fmtL(m.neckTargetCm) + "·기초선 " + fmtL(m.baseLineLenCm) + "·꺾임선 " + fmtL(m.foldLenCm) + "·외곽 " + fmtL(m.outerLenCm) + "cm · 몸판 꺾임선 " + fmtL(m.breakLineLenCm) + "cm" : "");
    }
    else if (checkNote && cd && cd.type === "stand-collar") {
      const m = (cd.standalone && cd.standalone.measure) || null;
      const preset = cd.presetId && window.collarPresets ? window.collarPresets.get(cd.presetId) : null;
      showCheck(m ? i18n.lazy(() => (preset ? i18n.fromKo(preset.label) : i18n.t("note.collar-presets.name-stand-collar")) + i18n.t("note.ui.cc-stand", { attach: fmtL(m.attachLenCm), neck: fmtL(m.neckTargetCm), w: fmtL(m.collarWidthCm), rise: fmtL(m.frontRiseCm), setback: fmtL(m.topSetbackCm) }) + (m.frontExtensionCm > 0 ? i18n.t("note.ui.cc-ext", { v: fmtL(m.frontExtensionCm) }) : "") + (m.spreadEachCm > 0 ? i18n.t("note.ui.cc-spread", { v: fmtL(m.spreadEachCm), n: m.spreadCount }) : "") + (m.cbTrimCm > 0 ? i18n.t("note.ui.cc-cb", { v: fmtL(m.cbTrimCm) }) : "")) : "");
    }
    else if (checkNote) {
      if (cd && cd.measure && cd.body && cd.body.measure) {
        const sm = cd.measure, bm = cd.body.measure, bp = cd.body.parameters || {};
        showCheck(i18n.msg("note.ui.cc-two", { neck: fmtL(sm.lowerNeckSeamLenCm), ext: fmtL(sm.lowerExtensionLenCm), top: fmtL(sm.upperNeckSegmentLenCm), attach: fmtL(cd.body.attachLenCm), cb: fmtL(bm.cbWidthCm != null ? bm.cbWidthCm : bp.cbWidthCm), gap: fmtL(bm.gapCm != null ? bm.gapCm : bp.gapCm), diag: fmtL(bm.pointDiagonalLenCm), outer: fmtL(bm.outerEdgeLenCm) }));
      } else showCheck("");
    }
    if (btn) btn.disabled = !c.ok;
    const latest = window.collarCheckpoint.latest(project);
    let collarDone = false;   // 문구 분기에서 정한 «완료 상태» — 완료 체크가 같은 판정값을 쓴다(검사 추가 없음)
    if (statusNote) {
      if (!latest) brief(statusNote, i18n.msg(c.ok ? "note.brief.ready" : "note.brief.not-done"), i18n.msg(c.ok ? "note.ui.status-ready" : "inspector.insp.design-collar-status-note"), c.ok ? "ok" : null);
      else if (window.collarCheckpoint.invalidatedByBodice(project)) brief(statusNote, i18n.msg("note.ui.collar-status-invalidated"), "", "warn");
      else if (window.collarCheckpoint.isCurrentCollarChanged(project)) brief(statusNote, i18n.msg("note.ui.collar-status-changed"), "", "warn");
      else if (window.collarCheckpoint.sleeveStepChanged(project)) brief(statusNote, i18n.msg("note.ui.collar-status-sleeve-step"), "", "warn");
      else { brief(statusNote, i18n.msg("note.brief.collar-done"), i18n.msg("note.ui.collar-status-done", { v: latest.sourceBlock.version != null ? latest.sourceBlock.version : "?" }), "ok"); collarDone = true; }
    }
    if (typeof syncFoot === "function") syncFoot("collar", { ok: c.ok, done: collarDone, has: !!latest });
    miKeep("collar", collarDone, project);   // M3: 완료 상태일 때만 체크 유지(상태 줄이 없으면 체크도 없음)
    updateDesignResultUI(project);   // 카라 완료 상태는 Design 통합 게이트에 영향 → 함께 갱신
  }
  function onCompleteCollar() {
    const project = designProjectNow(); if (!project || !window.collarCheckpoint) return;
    const r = window.collarCheckpoint.complete(project);
    const statusNote = document.getElementById("designCollarStatusNote");
    if (!r.ok) { miDone("collar", "designCollarStatusNote", null); if (statusNote) i18n.show(statusNote, i18n.msg("note.ui.status-cannot", { why: i18n.lazy(() => collarCPFailStr(r.reason)) })); updateCollarCheckpointUI(project); return; }
    updateCollarCheckpointUI(project);
    if (statusNote) brief(statusNote, i18n.msg("note.brief.collar-done"), r.idempotent ? i18n.msg("note.ui.collar-status-done-same") : i18n.msg("note.ui.collar-status-done", { v: r.result.sourceBlock.version != null ? r.result.sourceBlock.version : "?" }), "ok");
    miDone("collar", "designCollarStatusNote", !r.idempotent, project);
  }

  // ── Design 형상 통합 완료(designResult) — 몸판+소매+카라 형상 패키지. 재단 패턴 아님. ──
  function designResultFailStr(reason) {
    const m = { "no-bodice": t("err.ui.no-bodice-2"), "bodice-changed": t("err.ui.bodice-stale-2"), "no-sleeve": t("err.ui.no-sleeve-4"),
      "sleeve-changed": t("err.ui.sleeve-changed"), "sleeve-bodice-mismatch": t("err.ui.sleeve-bodice-mismatch"), "no-collar": t("err.ui.no-collar-2"),
      "collar-changed": t("err.ui.collar-changed"), "collar-bodice-mismatch": t("err.ui.collar-bodice-mismatch"), "collar-sleeve-order": t("err.ui.collar-sleeve-order"),
      "sleeve-source-mismatch": t("err.ui.sleeve-bodice-mismatch"), "collar-source-mismatch": t("err.ui.collar-bodice-mismatch"), "no-project": t("err.ui.no-project"), "no-module": "",
      "cut-invalid-on-final-bodice": t("err.ui.cut-invalid-on-final-bodice"), "pocket-invalid": t("err.ui.pocket-invalid"),
      "buttons-invalid": t("err.ui.buttons-invalid") };
    return m[reason] != null ? m[reason] : reason;
  }
  // 거부 사유 + 구체 안내(절개선 거부일 때만 · 표시 전용): 어느 조각의 어느 선이 최종 몸판(어느 소매의 파생 몸판)에서 왜 무효인지, 어떻게 고치는지.
  function designResultFailText(c, reason) {
    const base = designResultFailStr(reason);
    if (reason === "buttons-invalid") return t("err.ui.design-result-fail-text-1", { base: base, v: c && c.buttonholeReject ? " — " + c.buttonholeReject : "" });
    if (reason === "pocket-invalid") return t("err.ui.design-result-fail-text-2", { base: base, v: c && c.pocketReject ? " — " + c.pocketReject : "" });
    const rj = c && c.cutRejects; if (reason !== "cut-invalid-on-final-bodice" || !rj || !rj.length) return base;
    const one = rj.map(x => { const p = { piece: x.piece, id: x.lineId != null ? x.lineId : "?", reason: x.reason };
      return x.piece === "front" ? t("note.ui.design-status-cut-front", p) : x.piece === "back" ? t("note.ui.design-status-cut-back", p) : t("note.ui.design-status-cut", p); }).join(" / ");
    return c._sleeve ? t("note.ui.design-status-cuts-derived", { base: base, sym: presetSymbolOfResult(c._sleeve), one: one }) : t("note.ui.design-status-cuts-final", { base: base, one: one });
  }
  // ── 디테일: 앞 주머니(오각 패치 1장 · js/designPocket.js) ──
  //   설정은 working.pocket(세션 → 프로젝트 저장 → Design 완료 시 designResult.pocket). 걸리면 사유만 안내(자동 이동 없음).
  //   탭은 몸판 완료(비스테일) 후 활성. 입력칸은 적용값이 바뀔 때만 채운다(쓰는 중인 값을 덮지 않음).
  const POCKET_INPUTS = [["inpPocketW", "widthCm"], ["inpPocketH", "heightCm"], ["inpPocketTip", "tipDepthCm"], ["inpPocketCx", "cxFromCfCm"], ["inpPocketTop", "topBelowBustCm"], ["inpPocketFold", "mouthFoldCm"]];
  let pocketShown = { proj: null, json: null };
  //   tone = err(적용 거부)·warn(도면 끌기 안내) — 글자 색만(css). 문구 전문은 그대로 보인다.
  function setPocketNote(t, tone) { const el = document.getElementById("pocketNote"); if (!el) return; if (tone) el.setAttribute("data-tone", tone); else el.removeAttribute("data-tone"); i18n.show(el, t || ""); }
  function fillPocketInputs(spec) {
    POCKET_INPUTS.forEach(([id, key]) => { const el = document.getElementById(id); if (el) el.value = String(spec[key]); });
    const sel = document.getElementById("selPocketSide"); if (sel) sel.value = spec.side;
  }
  function readPocketInputs() {
    const DP = window.designPocket, raw = { schema: 1, kind: DP.KIND }; let bad = null;
    const sel = document.getElementById("selPocketSide"); raw.side = sel ? sel.value : "left";
    POCKET_INPUTS.forEach(([id, key]) => {
      const el = document.getElementById(id), s = el ? String(el.value).trim() : "", v = Number(s);
      if (s === "" || !isFinite(v)) { raw[key] = NaN; if (!bad) bad = i18n.msg("err.ui.read-pocket-inputs-1", { key: i18n.lazy(() => DP.LABEL[key]) }); } else raw[key] = v;
    });
    return { raw, bad };
  }
  // 적용한 값과 입력칸이 다르면 목록(저장 전 «적용하지 않은 값» 안내용). 주머니가 없으면 빈 목록.
  function pocketInputsUnapplied(project) {
    const DP = window.designPocket, cur = DP && project ? DP.get(project) : null; if (!cur) return [];
    const { raw } = readPocketInputs(), diff = [];
    if (raw.side !== cur.side) diff.push(t("note.ui.pocket-field-side"));   // 필드명은 지금 언어(나머지 칸 이름 DP.LABEL 과 같은 규칙)
    POCKET_INPUTS.forEach(([, key]) => { if (!(Math.abs(raw[key] - cur[key]) < 1e-9)) diff.push(DP.LABEL[key]); });
    return diff;
  }
  // 저장·재단 진입 경고 한 줄(지금 언어) · 미적용 값이 없으면 null.
  function pocketUnappliedLine(project) {
    const pu = pocketInputsUnapplied(project);
    return pu.length ? t("note.ui.unfinished-pocket", { fields: pu.join("·") }) : null;
  }
  // «입력 되돌리기»: 적용한 주머니가 있고 입력칸이 그와 다를 때만 보인다(도면·적용본·완료본 무변경 — 입력칸만).
  function syncPocketRevert(project) {
    const b = document.getElementById("btnPocketRevertInputs"); if (!b) return;
    b.hidden = !(project && pocketInputsUnapplied(project).length);
  }
  function onPocketRevertInputs() {
    const project = designProjectNow(), DP = window.designPocket, cur = DP && project ? DP.get(project) : null; if (!cur) return;
    fillPocketInputs(cur); syncPocketRevert(project);
    setPocketNote(i18n.msg("note.ui.pocket-inputs-reverted"));
  }
  function updatePocketPanel(project) {
    const DP = window.designPocket; if (!DP) return;
    const btn = document.querySelector('.subtab[data-subtab-btn="detail"]');
    const ok = !!project && sleeveGateOk(project);
    if (btn) { btn.disabled = !ok; btn.title = ok ? "" : i18n.t("inspector.design-subtabs.button-1.title"); }
    if (!ok && currentDesignSubtab() === "detail") setDesignSubtab("body");
    const applied = project ? DP.get(project) : null, json = applied ? JSON.stringify(applied) : "";
    if (pocketShown.proj !== project || pocketShown.json !== json) { fillPocketInputs(applied || DP.defaultSpec()); pocketShown = { proj: project, json: json }; }
    const clr = document.getElementById("btnClearPocket"); if (clr) clr.disabled = !applied;
    const apl = document.getElementById("btnApplyPocket"); if (apl) apl.disabled = !ok;
    syncPocketRevert(project); syncPocketGroups(project);
    // 상태 줄 = 도면에 반영된 것(입력칸 아님): 짧은 줄 + 기존 긴 문장 «자세히». 무효 사유는 짧은 줄에 전문.
    const st = document.getElementById("pocketStatusNote"); if (!st) return;
    if (!applied) { if (ok) brief(st, i18n.msg("note.brief.pocket-none"), i18n.msg("note.ui.pocket-status-none", { note: i18n.msg("note.design-pocket.app-note-1") }), null); else brief(st, i18n.msg("note.ui.pocket-status-locked"), "", null); return; }
    const pv = DP.previewFor(project);
    if (pv && pv.ok) brief(st, i18n.msg(applied.side === "left" ? "note.brief.pocket-on-left" : "note.brief.pocket-on-right", { w: applied.widthCm, h: applied.heightCm }),
      i18n.msg(applied.side === "left" ? "note.ui.pocket-status-left" : "note.ui.pocket-status-right", { w: applied.widthCm, h: applied.heightCm, tip: applied.tipDepthCm, fold: applied.mouthFoldCm }), "ok");
    else brief(st, (pv ? i18n.msg("err.ui.update-pocket-panel-1", { reason: i18n.lazy(() => { const q = DP.previewFor(project); return q && !q.ok ? q.reason : pv.reason; }) }) : i18n.msg("err.ui.update-pocket-panel-2")), "", "err");
  }
  // ── 주머니 설정 그룹(DOROBO-INSPECTOR-DETAIL-01) — 표시 전용 ──
  //   접힌 그룹의 요약 = 지금 입력칸 값 · 도면과 다르면 «미적용», 형식·범위를 벗어나면 «입력 오류». 도면에 반영된 값은 하단 상태 줄이 따로 말한다.
  //   사유·다음 동작은 하단(pocketPendingNote)에 낸다 → 그룹을 접어도 보인다. 판정은 designPocket 의 형식 검사·pocketInputsUnapplied 와 같은 비교만 쓴다.
  const POCKET_GROUPS = { "pocket-size": ["widthCm", "heightCm", "tipDepthCm"], "pocket-place": ["cxFromCfCm", "topBelowBustCm"], "pocket-ref": ["mouthFoldCm"] };
  function syncPocketGroups(project) {
    const DP = window.designPocket, panel = document.querySelector('[data-panel="design-body"] [data-subtab="detail"]'); if (!DP || !panel) return;
    const cur = project ? DP.get(project) : null, { raw, bad } = readPocketInputs(), n = DP.normalizeSpec(raw), unapplied = project ? pocketInputsUnapplied(project) : [];
    const outOf = k => !(raw[k] >= DP.LIMITS[k][0] && raw[k] <= DP.LIMITS[k][1]), anyOut = Object.keys(DP.LIMITS).some(outOf);
    const differs = k => !cur || !(Math.abs(raw[k] - cur[k]) < 1e-9);
    Object.keys(POCKET_GROUPS).forEach(g => {
      const el = panel.querySelector('[data-ig-flag="' + g + '"]'); if (!el) return;
      const keys = POCKET_GROUPS[g], err = keys.some(outOf) || (!n.ok && !anyOut && g === "pocket-size");   // 칸은 모두 범위 안인데 형식이 틀림 = 밑각 ≤ 높이−1 규칙
      const state = err ? "error" : keys.some(differs) || (g === "pocket-place" && (!cur || raw.side !== cur.side)) ? "pending" : null;
      el.hidden = !state;
      if (state) { el.setAttribute("data-state", state); el.textContent = i18n.t(state === "error" ? "note.ui.ig-flag-error" : "note.ui.ig-flag-pending"); } else el.removeAttribute("data-state");
    });
    const val = id => { const el = document.getElementById(id), s = el ? String(el.value).trim() : ""; return s === "" ? "—" : s; };
    const sum = (g, txt) => { const el = panel.querySelector('[data-ig-sum="' + g + '"]'); if (el && el.textContent !== txt) el.textContent = txt; };
    sum("pocket-size", i18n.t("note.ui.ig-sum-pocket-size", { w: val("inpPocketW"), h: val("inpPocketH"), tip: val("inpPocketTip") }));
    sum("pocket-place", i18n.t("note.ui.ig-sum-pocket-place", { side: i18n.t(raw.side === "right" ? "inspector.insp.sel-pocket-side-opt-right" : "inspector.insp.sel-pocket-side-opt-left"), cx: val("inpPocketCx"), top: val("inpPocketTop") }));
    sum("pocket-ref", i18n.t("note.ui.ig-sum-pocket-ref", { fold: val("inpPocketFold") }));
    const pn = document.getElementById("pocketPendingNote"), err = !n.ok, show = err || unapplied.length > 0;
    if (pn) {
      pn.hidden = !show;
      if (err) pn.setAttribute("data-state", "error"); else pn.removeAttribute("data-state");
      brief(pn, !show ? "" : err ? i18n.t(cur ? "note.brief.pocket-error-applied" : "note.brief.pocket-error", { reason: bad || n.reason }) : i18n.t("note.brief.pocket-pending", { fields: unapplied.join("·") }), "", err ? "err" : "warn");
    }
    const apl = document.getElementById("btnApplyPocket"); if (apl) { if (!err && unapplied.length) apl.setAttribute("data-pending", "true"); else apl.removeAttribute("data-pending"); }
    // 도면 편집 안내: 적용한 주머니가 유효하고 선 도구가 꺼졌을 때. 미적용 입력이 있으면 자리는 그대로 두고 «잠김»으로 바꾼다(숨기면 쓰는 중인 칸이 위로 밀린다).
    const hint = document.getElementById("pocketDragHint"), T = window.designLineTool, pv = cur ? DP.previewFor(project) : null;
    if (hint) { hint.hidden = !(pv && pv.ok && (!T || T.getMode() === "off")); brief(hint, i18n.msg(unapplied.length ? "note.brief.pocket-drag-locked" : "note.brief.pocket-drag"), i18n.msg("inspector.insp.pocket-drag-hint"), null); }
  }
  function onApplyPocket() {
    const project = designProjectNow(), DP = window.designPocket; if (!project || !DP) return;
    const { raw, bad } = readPocketInputs();
    if (bad) { setPocketNote(i18n.msg("note.ui.set-pocket-note-3", { reason: bad }), "err"); return; }
    const had = DP.get(project), r = DP.apply(project, raw);
    // 걸림 사유는 언어를 바꾸면 같은 입력·같은 몸판으로 다시 평가해 지금 언어로 보인다(읽기 전용 · 적용·저장 무관).
    const why = i18n.lazy(() => { const e = DP.evaluate(raw, DP.contextOf(project)); return e && !e.ok && e.reason ? e.reason : r.reason; });
    if (!r.ok) { setPocketNote(had ? i18n.msg("note.ui.set-pocket-note-4", { reason: why }) : i18n.msg("note.ui.set-pocket-note-3", { reason: why }), "err"); return; }
    setPocketNote(i18n.msg("note.ui.set-pocket-note-1"));
    updateDesignResultUI(project);
    if (typeof render === "function") render();
  }
  function onClearPocket() {
    const project = designProjectNow(), DP = window.designPocket; if (!project || !DP) return;
    DP.clear(project);
    setPocketNote(i18n.msg("note.ui.set-pocket-note-2"));
    updateDesignResultUI(project);
    if (typeof render === "function") render();
  }
  function onPocketBookValues() {
    const DP = window.designPocket; if (!DP) return;
    [["inpPocketW", DP.BOOK.widthCm], ["inpPocketH", DP.BOOK.heightCm], ["inpPocketTip", DP.BOOK.tipDepthCm]].forEach(([id, v]) => { const el = document.getElementById(id); if (el) el.value = String(v); });
    setPocketNote(i18n.msg("note.ui.set-pocket-note-5", { source: i18n.lazy(() => DP.BOOK.source) }));   // 출처도 언어 전환 때 다시 그린다
  }
  // 도면 드래그(js/designPocketEdit.js)가 놓을 때 쓰는 통로: 입력칸을 끈 값으로 맞춘 뒤 **숫자 적용과 같은 onApplyPocket 한 번**.
  //   실패하면(드래그 중 검사와 어긋난 경우) 입력칸을 마지막 적용값으로 되돌린다 — 두 번째 적용 경로를 만들지 않는다.
  window.designPocketUI = Object.freeze({
    applyFromDrag(spec) {
      const project = designProjectNow(), DP = window.designPocket; if (!project || !DP || !spec) return { ok: false };
      if (pocketInputsUnapplied(project).length) return { ok: false, blocked: true };   // 입력칸에 미적용 값 = 덮지 않는다(입력·적용본 보호)
      fillPocketInputs(spec); onApplyPocket();
      const cur = DP.get(project), ok = !!cur && JSON.stringify(cur) === JSON.stringify(DP.normalizeSpec(spec).spec || null);
      if (!ok && cur) fillPocketInputs(cur);
      return { ok };
    },
    note(msg) { setPocketNote(msg, msg ? "warn" : null); },
    // 끌기 시작·놓기 직전 검사(designPocketEdit): 적용한 주머니와 다른 입력칸 이름 목록(빈칸·잘못된 값 포함 · 지금 언어)
    unapplied() { return pocketInputsUnapplied(designProjectNow()); },
    detailActive() { return currentDesignSubtab() === "detail"; }
  });
  // 언어를 바꾸면 주머니 상태·Design 완료 안내(걸림 사유 포함)를 지금 언어로 다시 쓴다(값·판정 무변경).
  i18n.onChange(() => { const p = designProjectNow(); if (p) updateDesignResultUI(p); });
  function updateDesignResultUI(project) {
    updatePocketPanel(project);
    const checkNote = document.getElementById("designResultCheckNote");
    const statusNote = document.getElementById("designResultStatusNote");
    const btn = document.getElementById("btnCompleteDesign");
    // 표시 전용(DOROBO-INSPECTOR-MINIMAL-01): data-done = 지금 형상이 완료본과 같음(css 가 재단 줄을 보일지 정한다) · 꺼진 버튼과 완료된 뒤의 버튼은 숨으므로 초점은 지금 탭으로.
    const leaveBtn = () => { if (!btn || document.activeElement !== btn) return; const tabs = document.getElementById("designSubtabs"), cur = tabs && tabs.querySelector('.subtab[aria-selected="true"]'); if (cur) cur.focus(); };
    const markDone = on => { if (statusNote && statusNote.removeAttribute) { if (on) { statusNote.setAttribute("data-done", ""); leaveBtn(); } else statusNote.removeAttribute("data-done"); } };
    const setBtn = on => {
      if (!btn) return;
      btn.disabled = !on; if (!on) leaveBtn();
    };
    if (!project || !window.designResult) { setBtn(false); markDone(false); if (checkNote) brief(checkNote, "", ""); if (statusNote) brief(statusNote, i18n.msg("note.brief.not-done"), i18n.msg("inspector.insp.design-result-status-note"), null); miKeep("design", false, project); syncBodiceDownstreamNote(false); return; }
    const c = window.designResult.check(project);
    if (window.designDoneMarks) window.designDoneMarks.update(project, c);   // 완료 표시 캐시(같은 권위 검사 결과 · render 매 프레임 재검사 없음)
    // 짧은 줄(3단계): 통과 = «✓ 검사 통과»(칼라 없음이면 함께) · 걸림 = 첫 사유 자체(주황 · 접혀도 보임) · 전문은 «자세히».
    const why0 = c.ok ? null : i18n.lazy(() => designResultFailText(c, c.fails[0]));
    if (checkNote) {
      if (c.ok) brief(checkNote, i18n.msg(c._collarNone ? "note.brief.check-ok-none" : "note.brief.check-ok"), i18n.msg(c._collarNone ? "note.ui.design-done-check-none" : "note.ui.design-done-check", { n: c._cuts.length }), "ok");
      else brief(checkNote, why0, i18n.msg("note.ui.status-check", { why: why0 }), "warn");
    }
    setBtn(c.ok);
    const latest = window.designResult.latest(project);
    let designDone = false;   // 문구 분기에서 정한 «완료 상태» — 완료 체크가 같은 판정값을 쓴다(검사 추가 없음)
    if (statusNote) {
      if (!latest) { if (c.ok) brief(statusNote, i18n.msg("note.brief.ready"), i18n.msg("note.ui.design-status-ready"), "ok"); else brief(statusNote, i18n.msg("note.brief.check-n", { n: c.fails.length }), i18n.msg("note.ui.status-check", { why: why0 }), "warn"); }
      else if (window.designResult.isCurrentDesignChanged(project)) brief(statusNote, i18n.msg("note.brief.changed"), i18n.msg("note.ui.design-status-changed"), "warn");
      else { brief(statusNote, i18n.msg("note.brief.design-done"), i18n.msg("note.ui.design-status-done", { v: latest.sourceBlock.version != null ? latest.sourceBlock.version : "?", n: latest.structuralLines.cut.length }), "ok"); designDone = true; }
    }
    markDone(designDone);
    syncBodiceDownstreamNote(bodiceDownstreamNoticeShown(window.designDoneMarks ? window.designDoneMarks.stateOf(c) : null, designDone));   // 몸판 탭 안내(표시 전용)
    miKeep("design", designDone, project);   // M3: 완료 상태일 때만 체크 유지(상태 줄이 없으면 체크도 없음)
    // 몸판 탭 절개선 상태도 같은 최종 몸판 기준으로 다시 맞춘다(소매 완료·전환·탭 이동 뒤 이전 문구를 남기지 않음 · 선택한 절개선이 없으면 즉시 끝).
    if (window.designLineTool && window.designLineTool.syncCutStatus) window.designLineTool.syncCutStatus();
  }
  function onCompleteDesign() {
    const project = designProjectNow(); if (!project || !window.designResult) return;
    const r = window.designResult.complete(project);
    const statusNote = document.getElementById("designResultStatusNote");
    if (!r.ok) { miDone("design", "designResultStatusNote", null); if (statusNote) brief(statusNote, i18n.msg("note.ui.status-cannot", { why: i18n.lazy(() => designResultFailText(r.check, r.reason)) }), "", "err"); updateDesignResultUI(project); return; }
    updateDesignResultUI(project);
    if (statusNote) brief(statusNote, i18n.msg("note.brief.design-done"), r.idempotent ? i18n.msg("note.ui.design-status-done-same") : i18n.msg("note.ui.design-status-done", { v: r.result.sourceBlock.version != null ? r.result.sourceBlock.version : "?", n: r.result.structuralLines.cut.length }), "ok");
    miDone("design", "designResultStatusNote", !r.idempotent, project);
  }

  // refresh 훅: design 진입/재진입 시 committed 값을 표시(포커스 중 입력은 안 덮음) + 버튼 상태 +
  // committed 기준 note. 성공/오류 문구는 onApply/onReset 이 직접 관리(refresh 미호출).
  function updateDesignBodyPanel() {
    const project = designProjectNow();
    if (!project) { syncBodyButtons(); return; }
    const cb = committedBody(project);
    const setIf = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = fmtL(v); };
    setIf("inpBodyBustEase", cb.E); setIf("inpBodyHemExtension", cb.L);
    setIf("inpBodyWaistOffset", cb.W); setIf("inpBodyHemOffset", cb.H); setIf("inpBodySideCurve", cb.Cv);
    { const el = document.getElementById("inpBodyWaistDartTotal");
      if (el && document.activeElement !== el) el.value = (cb.Dt == null) ? "" : fmtL(cb.Dt); }
    { const el = document.getElementById("inpBodyWaistTarget");
      if (el && document.activeElement !== el) el.value = (cb.Wt == null) ? "" : fmtL(cb.Wt); }
    // 네크라인 형태(카드)·입력 복원(포커스 중 안 덮음)
    const cn = committedNeckline(project);
    setNeckType(cn.type);
    setIf("inpNeckWidth", cn.W); setIf("inpNeckFrontDepth", cn.F); setIf("inpNeckBackDepth", cn.B);
    setIf("inpNeckCurveAmount", cn.CA); setIf("inpNeckVDepth", cn.VD);
    setIf("inpNeckSquareWidth", cn.SW); setIf("inpNeckCornerRadius", cn.CR);
    setCommittedBodySummary(project);
    syncBodiceLineUI(); dartScaleNote(project); girthNote(project); sideLenNote(project); neckLenNote(project); syncYokeToolLock(project); syncSideCurveLock(project);
    syncBodyButtons();
    syncBodyInputNote();   // 포커스 중 입력이 아직 범위 밖이면 refresh 가 오류 안내를 지우지 않게 다시 씀
    syncNecklineModeUI(project);
    bodyPanelProject = project;   // 프로젝트 저장: 이 project 의 committed 값으로 입력칸을 채웠다(미반영 입력 판정 기준)
    // 앞중심 여밈 입력·상태 복원(포커스 중 안 덮음)
    const cp = committedPlacket(project);
    setIf("inpPlacketOverlap", cp.overlap); setIf("inpPlacketFacing", cp.facing);
    setPlacketNote(cp.has ? placketAppliedNote(project, fmtL(cp.overlap), fmtL(cp.facing)) : "");
    const cbn = committedButtons(project);
    if (cbn.has) {   // 편집값은 정밀도를 보존한다(fmtP) — 1.15 가 1.2 로 반올림돼 다시 적용되면 안 된다
      const setP = (id, v) => { const el = document.getElementById(id); if (el && document.activeElement !== el) el.value = v == null ? "" : fmtP(v); };
      setP("inpButtonStart", cbn.start); setP("inpButtonEnd", cbn.end); setP("inpButtonCount", cbn.count);
      setP("inpButtonDiameter", cbn.diameter == null ? (window.designButtons ? window.designButtons.LEGACY_DIAMETER : 1.3) : cbn.diameter);   // 지름 키 없는 옛 저장본 = 1.3
      setP("inpButtonHole", cbn.hole);
      setButtonsNote(i18n.msg(cbn.hole == null ? "note.ui.set-buttons-note-9" : "note.ui.set-buttons-note-10", { n: cbn.count, d: fmtMm(cbn.diameter == null ? 1.3 : cbn.diameter), hole: cbn.hole == null ? "" : fmtMm(cbn.hole) }));
    }
    else if (!cp.has) onButtonsGone();
    syncPlacketButtons();
    updateBodiceCheckpointUI(project);
  }
  // 원자적 적용: 검증 → referenceGeometry 에서 재계산(여유량·길이·옆선 실루엣) → 성공 후에만
  // parameters·geometry 동시 갱신 → render(). 실패 시 커밋·화면 변화 0, note 에만 사유 표시.
  function onApplyBodyLength() {
    const project = designProjectNow();
    if (!project || !window.designBodice) return;
    const st = readBodyInputs();
    if (st.bothWaist) { showBodyInputErr("note.ui.set-body-note-1"); syncBodyButtons(); miBodyFail(true); return; }
    if (!st.valid) { showBodyInputErr("note.ui.set-body-note-2"); syncBodyButtons(); miBodyFail(true); return; }
    const E = st.ease.v, L = st.len.v, W = st.waist.v, H = st.hem.v, Cv = st.curve.v;
    const Dt = st.dart.v;   // null = 원형 다트 그대로
    const Wt = st.target.v; // null = 목표 허리 미사용
    const nextParameters = structuredClone(project.working.parameters);
    nextParameters.body = Object.assign({}, nextParameters.body || {}, { bustEaseCm: E, hemExtensionBelowWaistCm: L, waistSideOffsetCm: W, hemSideOffsetCm: H, sideSeamCurve: Cv });
    // 미지정(빈 칸)은 키 자체를 지워 "원형 그대로" 를 유지한다(0 으로 넣으면 퇴화 다트가 된다).
    if (Dt == null) delete nextParameters.body.waistDartTotalCm; else nextParameters.body.waistDartTotalCm = Dt;
    if (Wt == null) delete nextParameters.body.targetFinishedWaistCm; else nextParameters.body.targetFinishedWaistCm = Wt;
    // 다트 배분은 입력칸이 아니라 **라인 프리셋이 정하는 값**이라, 적용 때 기존 값을 그대로 보존한다
    // (프리셋 적용·라인 초기화에서만 바뀐다).
    // 플레어도 입력칸이 아니라 **라인 프리셋이 정하는 값**이라 같은 방식으로 실어 나른다.
    if (pendingFlare !== undefined) {
      if (pendingFlare) nextParameters.body.flare = true; else delete nextParameters.body.flare;
      pendingFlare = undefined;
    }
    if (pendingNeckTuck !== undefined) {
      if (pendingNeckTuck) nextParameters.body.neckTuck = pendingNeckTuck; else delete nextParameters.body.neckTuck;
      pendingNeckTuck = undefined;
    }
    if (pendingNeckGatherBand !== undefined) {
      if (pendingNeckGatherBand) nextParameters.body.neckGatherBand = true; else delete nextParameters.body.neckGatherBand;
      pendingNeckGatherBand = undefined;
    }
    if (pendingNeckGather !== undefined) {
      if (pendingNeckGather) nextParameters.body.neckGather = true; else delete nextParameters.body.neckGather;
      pendingNeckGather = undefined;
    }
    if (pendingFlareSlash !== undefined) {
      if (pendingFlareSlash) nextParameters.body.flareSlash = true; else delete nextParameters.body.flareSlash;
      pendingFlareSlash = undefined;
    }
    if (pendingWaistSeam !== undefined) {
      if (pendingWaistSeam) nextParameters.body.waistSeam = true; else delete nextParameters.body.waistSeam;
      pendingWaistSeam = undefined;
    }
    if (pendingPeplumCut !== undefined) {
      if (pendingPeplumCut) nextParameters.body.peplumCut = pendingPeplumCut; else delete nextParameters.body.peplumCut;
      pendingPeplumCut = undefined;
    }
    if (pendingPeplumFlare !== undefined) {
      if (pendingPeplumFlare) nextParameters.body.peplumFlare = true; else delete nextParameters.body.peplumFlare;
      pendingPeplumFlare = undefined;
    }
    if (pendingYokeSeam !== undefined) {
      if (pendingYokeSeam) nextParameters.body.yokeSeam = pendingYokeSeam; else delete nextParameters.body.yokeSeam;
      pendingYokeSeam = undefined;
    }
    if (pendingPrincess !== undefined) {
      if (pendingPrincess) nextParameters.body.princess = pendingPrincess; else delete nextParameters.body.princess;
      pendingPrincess = undefined;
    }
    if (pendingDartExtra !== undefined) {
      if (pendingDartExtra) nextParameters.body.waistDartExtraCm = structuredClone(pendingDartExtra); else delete nextParameters.body.waistDartExtraCm;
      pendingDartExtra = undefined;
    }
    if (pendingYokeGather !== undefined) {
      if (pendingYokeGather) nextParameters.body.yokeGather = true; else delete nextParameters.body.yokeGather;
      pendingYokeGather = undefined;
    }
    if (pendingDartScales !== undefined) {
      if (pendingDartScales === null) delete nextParameters.body.waistDartScales;
      else nextParameters.body.waistDartScales = structuredClone(pendingDartScales);
      pendingDartScales = undefined;
    }
    // 네크라인: manual(세부 수정) 이면 기존 manual 네크라인 보존(입력 잠금 — 인풋에서 재구성하지
    // 않는다). parametric 이면 카드·입력에서 재구성. manual 은 아래에서 designOutline 재합성.
    const committedNk = committedNeckline(project);
    const manualNeck = committedNk.mode === "manual";
    if (manualNeck) nextParameters.neckline = structuredClone(project.working.parameters.neckline);
    else nextParameters.neckline = { mode: "parametric", type: st.neckType, parameters: {
      neckWidthCm: st.nW.v, frontDepthCm: st.nF.v, backDepthCm: st.nB.v,
      curveAmountNorm: st.nCA.v, vPointDepthCm: st.nVD.v, squareWidthCm: st.nSW.v, cornerRadiusCm: st.nCR.v
    } };
    let nextGeometry = null, reason = null, detail;
    try { nextGeometry = window.designBodice.computeGeometry(project.referenceGeometry, nextParameters); }
    catch (e) { reason = (e && e.reason) || "compute-failed"; detail = e && e.detail; }
    // 프린세스 Ⓔ·Ⓕ × 반영된 외곽(곡선 밑단 등, 2026-12-08): 반영된 선을 **새 geometry 로 먼저 재합성·검증**하고 그 외곽을 자른다.
    //   재합성 실패(앵커가 새 몸판 외곽 위에 없음) · 분할 실패면 커밋하지 않는다(반영선·designOutline·완료본 그대로) — 사유만 표시.
    let keepOutline = null, keepLines = null;
    if (!reason && nextGeometry && nextGeometry.princess && project.working.designOutline && window.designLineTool && window.designLineTool.composeReflected && window.designBodice.princessOnOutlines) {
      const comp = window.designLineTool.composeReflected(project, nextGeometry);
      if (!comp.ok) { reason = "princess-outline-anchor"; detail = (comp.piece ? comp.piece + " · " : "") + comp.reason; }
      else if (comp.designOutline) {
        try { nextGeometry = window.designBodice.princessOnOutlines(nextGeometry, comp.designOutline, nextParameters.body.princess); keepOutline = comp.designOutline; keepLines = comp.patternLines || null; }
        catch (e) { reason = (e && e.reason) || "princess-failed"; detail = e && e.detail; }
      }
    }
    if (reason) { setBodyNote(i18n.lazy(() => noteForReason(reason, detail))); syncBodyButtons(); miBodyFail(true); return; }  // 불변
    miBodyFail(false);   // M1: 정상 적용 → 이전 실패 강조 바로 지움
    // ── 유일한 commit 지점 ──
    project.working.parameters = nextParameters;
    project.working.geometry = nextGeometry;
    if (keepLines) project.working.patternLines = keepLines;   // 자동 생성·미편집 뒤 목선을 프린세스 중심판 어깨선 기준으로 바꾼 목록(composeReflected)
    // 몸판 형상 변경: auto 면 소매 재배치+fit, manual 이면 카메라·offset 유지(자동 이동 안 함).
    if (window.designLayout) window.designLayout.afterBodyLength();
    // geometry 재계산됨. manual 네크라인이면 boundary 를 새 geometry 로 재합성(designOutline 유지),
    // 아니면 기존대로 파생 무효화 + 절개선 재검사.
    if (window.designLineTool) {
      if (keepOutline && window.designLineTool.revalidate) window.designLineTool.revalidate({ keepDesignOutline: keepOutline });   // 프린세스가 자른 그 외곽을 그대로 둔다
      else if (manualNeck && window.designLineTool.recomposeDesignOutline) window.designLineTool.recomposeDesignOutline();
      else if (window.designLineTool.revalidate) window.designLineTool.revalidate();
    }
    refreshFrontPlacket(project);   // 유효 앞판 외곽 변경 → 여밈 재파생(있을 때만)
    refreshSleeve(project);         // body apply 가 working.geometry.sleeve 를 블록으로 덮음 → 파생 소매 재적용
    if (typeof render === "function") render();
    const setBack = (st2, v) => { if (st2.input && document.activeElement !== st2.input) st2.input.value = fmtL(v); };
    setBack(st.ease, E); setBack(st.len, L); setBack(st.waist, W); setBack(st.hem, H); setBack(st.curve, Cv);
    setBack(st.nW, st.nW.v); setBack(st.nF, st.nF.v); setBack(st.nB, st.nB.v);
    setBack(st.nCA, st.nCA.v); setBack(st.nVD, st.nVD.v); setBack(st.nSW, st.nSW.v); setBack(st.nCR, st.nCR.v);
    const necked = st.neckType !== "original";
    if (E === 0 && L === 0 && W === 0 && H === 0 && Cv === 0 && Dt == null && Wt == null && !necked) setBodySummary(i18n.msg("note.brief.body-restored"), i18n.msg("note.ui.set-body-note-3"));
    else setBodySummary(bodyStatusBrief(E, L, W, H, Cv, st.neckType, Dt, Wt), bodyStatusNote(E, L, W, H, Cv, st.neckType, Dt, Wt, sewnDartTotal(project)));
    syncBodiceLineUI(); dartScaleNote(project); girthNote(project); sideLenNote(project); neckLenNote(project); syncYokeToolLock(project); syncSideCurveLock(project);
    syncBodyButtons();
    syncNecklineModeUI(project);
    updateBodiceCheckpointUI(project);   // 몸판 변경 → 검사 요약·완료 상태(변경됨) 갱신
  }
  function onResetBodyLength() {
    ["inpBodyBustEase", "inpBodyHemExtension", "inpBodyWaistOffset", "inpBodyHemOffset", "inpBodySideCurve",
      "inpNeckWidth", "inpNeckFrontDepth", "inpNeckBackDepth", "inpNeckCurveAmount", "inpNeckVDepth", "inpNeckSquareWidth", "inpNeckCornerRadius"]
      .forEach(id => { const el = document.getElementById(id); if (el) el.value = "0"; });
    // ★ 허리 다트량만 **빈 값**으로 비운다 — 0 은 다트를 없애는 무효값이고, 빈 값이 "원형 그대로" 다.
    ["inpBodyWaistDartTotal", "inpBodyWaistTarget"].forEach(id => { const el = document.getElementById(id); if (el) el.value = ""; });
    pendingDartScales = null;   // 원형 다트 배분으로 복귀
    pendingFlare = null;        // 플레어 해제
    pendingNeckTuck = null;     // 목둘레 턱 해제
    pendingNeckGather = null;   // 목둘레 개더 해제
    pendingNeckGatherBand = null;   // 목둘레 개더(중심 띠) 해제
    pendingFlareSlash = null;   // 플레어 추가 절개 해제
    pendingWaistSeam = null;    // 허리 이음선 해제(페플럼 제거)
    pendingPeplumFlare = null;  // 페플럼 플레어 해제
    pendingPeplumCut = null;    // 페플럼 절개 벌림 해제
    pendingYokeSeam = null;     // 요크 이음선 해제(요크·몸판 조각 제거)
    pendingYokeGather = null;   // 개더 띠 해제
    pendingPrincess = null;     // 프린세스 이음선 해제(중심·옆 조각 제거)
    pendingDartExtra = null;    // 다트 폭 추가 해제
    setNeckType("original");
    onApplyBodyLength();   // 전부 0 · 원형 유지 적용(원형 복원)
  }

  // ── 다트 inspector 표시 ───────────────────────
  // 엔진 스냅샷을 **그 순간 읽기만** 한다. uiState 에 저장하지 않는다.
  const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  const setShown = (id, on) => { const el = document.getElementById(id); if (el) el.hidden = !on; };

  // 크기만 표기(부호는 사용자에게 노출하지 않음), 소수 2자리에서 불필요한 0 제거
  function degText(rad) {
    if (rad == null) return "—";
    let t = (Math.abs(rad) * 180 / Math.PI).toFixed(2);
    if (t.indexOf(".") >= 0) t = t.replace(/0+$/, "").replace(/\.$/, "");
    return (t === "" ? "0" : t) + "°";
  }

  function stepLabel(s) {
    if (!s.active) return "대기";
    if (!s.side) return "앞판 / 뒤판 선택";
    if (s.valid === false) return "회전 · 적용 불가";
    if (s.stepKey === "selectCut") return "절개 위치 선택";
    if (s.stepKey === "selectPiece") return "조각 선택";
    if (s.stepKey === "drag") return s.valid === null ? "회전 준비" : "회전";
    return "대기";
  }

  function updateDartInspector() {
    if (typeof getDartMoveUiSnapshot !== "function") return;
    const s = getDartMoveUiSnapshot();
    const ready = s.maxReachableRad != null;          // 조각 선택 이후에만 수치가 존재

    setText("dartPropSide", s.side === "front" ? "앞판" : s.side === "back" ? "뒤판" : "—");
    setText("dartPropStep", stepLabel(s));
    setText("dartPropRange",  ready ? "0–" + degText(s.maxReachableRad) : "—");
    setText("dartPropBudget", s.budgetRad == null ? "—" : degText(s.budgetRad));
    setText("dartPropRotation", !ready ? "—"
      : degText(s.userAngleRad) + (s.openWidthCm == null ? "" : " · " + s.openWidthCm.toFixed(1) + "cm"));

    // 소스 다트각은 sourceNotch 경로에서만(이동 전 확정값). gen-0 은 보조 문구 하나만.
    // "이동된 각 / 잔여각"은 엔진 metrics 가 최근접 휴리스틱이라 완전 이동에서 틀리므로
    // 표시하지 않는다(S5 조사 결론 C).
    const src = s.viaSourceNotch;
    setShown("dartPropSourceRow", src && s.sourceApertureBeforeRad != null);
    setShown("dartPropNewNote",   ready && !src);
    if (src) setText("dartPropSource", degText(s.sourceApertureBeforeRad));
  }

  // ── btnDartMove 라벨: 별도 boolean 없이 버튼의 data-state 에서 파생 ──
  function syncDartLabel() {
    const b = document.getElementById("btnDartMove");
    if (!b) return;
    const label = dartBtnBusy() ? t("note.ui.dart-end") : t("canvas.main.btn-dart-move.title");
    b.setAttribute("aria-label", label);
    b.setAttribute("title", label);
  }

  function bind() {
    stageEls().forEach(btn => {
      btn.addEventListener("click", () => { if (!btn.disabled) setWorkspaceStage(btn.dataset.stage); });
    });
    // 기존 inline onclick은 그대로 두고 리스너만 추가한다(기능은 onclick이 담당).
    toolEls().forEach(btn => {
      btn.addEventListener("click", () => { if (!btn.disabled) setActiveTool(btn.dataset.tool); });
    });
    // 편집 버튼: 기능 호출 없이, inline onclick 이 끝난 뒤 DOM 상태를 다시 읽는다.
    ["btnArmEdit", "btnNeckEdit", "btnSleeveEdit"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("click", () => queueMicrotask(refresh));
    });
    // 원형 완료 버튼(inline onclick 없음 — addEventListener 로만 연결, inline handler 37 유지).
    const complete = document.getElementById("btnCompleteDraft");
    if (complete) complete.addEventListener("click", () => { if (!complete.disabled) onCompleteDraft(); });
    // 디자인 시작/계속 버튼(inline onclick 없음 — addEventListener 로만 연결).
    const startDesign = document.getElementById("btnStartDesign");
    if (startDesign) startDesign.addEventListener("click", () => { if (!startDesign.disabled) onStartDesign(); });
    // DB1b 몸판 디자인(inline handler 없음 — addEventListener 로만 연결).
    const applyBody = document.getElementById("btnApplyBodyLength");
    if (applyBody) applyBody.addEventListener("click", () => { if (!applyBody.disabled) onApplyBodyLength(); });
    const resetBody = document.getElementById("btnResetBodyLength");
    if (resetBody) resetBody.addEventListener("click", () => { if (!resetBody.disabled) onResetBodyLength(); });
    // 몸판 라인 카탈로그(P.14–35): 종류·세부 선택 → 라인 적용.
    const bodiceFamSel = document.getElementById("selBodiceFamily");
    if (bodiceFamSel) bodiceFamSel.addEventListener("change", () => { rebuildBodiceVariantOptions(); syncBodiceLineUI(); pickBodyLine(); });
    const bodiceVarSel = document.getElementById("selBodicePreset");
    if (bodiceVarSel) bodiceVarSel.addEventListener("change", () => { syncBodiceLineUI(); pickBodyLine(); });
    const applyLine = document.getElementById("btnApplyBodicePreset");
    if (applyLine) applyLine.addEventListener("click", () => { if (!applyLine.disabled) onApplyBodicePreset(); });
    // 몸판 입력 넷 모두(여유량·길이·허리/밑단 옆선): 입력 중엔 버튼 활성만 갱신, Enter 로 적용.
    ["inpBodyBustEase", "inpBodyHemExtension", "inpBodyWaistOffset", "inpBodyHemOffset", "inpBodySideCurve", "inpBodyWaistDartTotal", "inpBodyWaistTarget",
      "inpNeckWidth", "inpNeckFrontDepth", "inpNeckBackDepth", "inpNeckCurveAmount", "inpNeckVDepth", "inpNeckSquareWidth", "inpNeckCornerRadius"].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", onBodyInput);
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplyBodyLength(); } });
    });
    // 네크라인 기본형 카드: 클릭 = 형태 선택(+형태별 입력 행 표시). 값은 적용 버튼에서 커밋.
    //   ★ 셔츠 목선 = 교재 셔츠 칼라 기본 목선 프리셋: 클릭 시 M 여유값을 채운다(앞·뒤 SNP +1cm,
    //     앞중심 FNP 1cm 내림, 뒤목 0, round scoop 1). 명시적 프리셋 선택이므로 기존 값을 덮는다
    //     (refresh 복원과 달리 카드 클릭은 사용자 의도). 곡선 형태는 round scoop 재사용.
    const neckCards = document.getElementById("necklineCards");
    if (neckCards) neckCards.querySelectorAll(".neck-card").forEach(c =>
      c.addEventListener("click", () => {
        if (c.disabled) return;
        const type = c.getAttribute("data-neck");
        setNeckType(type);
        if (type === "shirt" || type === "stand-f") {
          const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = fmtL(v); };
          if (type === "stand-f") {
            setV("inpNeckWidth", 3); setV("inpNeckFrontDepth", 3); setV("inpNeckBackDepth", 2); setV("inpNeckCurveAmount", 1);
          } else {
            setV("inpNeckWidth", 1); setV("inpNeckFrontDepth", 1); setV("inpNeckBackDepth", 0); setV("inpNeckCurveAmount", 1);
          }
        }
        onBodyInput();
      }));
    // 몸판 설정 그룹 요약: 라인 선택이 바뀌거나 언어를 바꾸면 접힌 요약 값을 다시 쓴다(표시 전용).
    { const fam = document.getElementById("selBodiceFamily"); if (fam) fam.addEventListener("change", syncBodyGroups); }
    i18n.onChange(syncBodyGroups);
    // 세부 수정(→manual boundary 변환) · 기본형으로 돌아가기(→parametric 복귀).
    const neckManual = document.getElementById("btnNeckManual");
    if (neckManual) neckManual.addEventListener("click", () => { if (!neckManual.disabled) onNeckManual(); });
    const neckRevert = document.getElementById("btnNeckRevert");
    if (neckRevert) neckRevert.addEventListener("click", () => { if (!neckRevert.hidden) onNeckRevert(); });
    // 앞중심 여밈: 입력 중엔 버튼 활성만 갱신·Enter 로 적용, 적용/제거 버튼.
    ["inpPlacketOverlap", "inpPlacketFacing"].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("input", syncPlacketButtons);
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplyPlacket(); } });
    });
    const applyPk = document.getElementById("btnApplyPlacket");
    if (applyPk) applyPk.addEventListener("click", () => { if (!applyPk.disabled) onApplyPlacket(); });
    const clearPk = document.getElementById("btnClearPlacket");
    if (clearPk) clearPk.addEventListener("click", () => { if (!clearPk.disabled) onClearPlacket(); });
    // 앞여밈 단추: Enter 로 적용 · 적용/제거 버튼(여밈이 있어야 적용 가능).
    ["inpButtonStart", "inpButtonEnd", "inpButtonCount", "inpButtonDiameter", "inpButtonHole"].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); const b = document.getElementById("btnApplyButtons"); if (b && !b.disabled) onApplyButtons(); } });
    });
    const applyBt = document.getElementById("btnApplyButtons");
    if (applyBt) applyBt.addEventListener("click", () => { if (!applyBt.disabled) onApplyButtons(); });
    const clearBt = document.getElementById("btnClearButtons");
    if (clearBt) clearBt.addEventListener("click", () => { if (!clearBt.disabled) onClearButtons(); });
    // 몸판 모양 완료(bodiceCheckpoint): 검사 통과 시에만 활성(updateBodiceCheckpointUI 가 disabled 관리).
    const completeBodice = document.getElementById("btnCompleteBodice");
    if (completeBodice) completeBodice.addEventListener("click", () => { if (!completeBodice.disabled) onCompleteBodice(); });
    // 옆선 길이 맞춤 설정(의도·기준판·자석) UI 는 2026-11-08 김님 방향 전환으로 제거 — 옆선 실측은 캔버스 상시 표시(render.js). 저장된 옛 의도는 완료 판정에 그대로 쓰인다(몰래 0 으로 바꾸지 않음).
    // 몸판/소매 서브탭: 클릭 = 전환(disabled 소매 탭은 무시). 게이트는 updateBodiceCheckpointUI 가 관리.
    const subtabs = document.getElementById("designSubtabs");
    if (subtabs) subtabs.querySelectorAll(".subtab").forEach(b =>
      b.addEventListener("click", () => { if (!b.disabled) { setDesignSubtab(b.getAttribute("data-subtab-btn")); if (typeof render === "function") render(); } }));
    // 디테일 앞 주머니: 적용/해제/교재 도해 값. Enter = 적용. (inline handler 없음)
    const applyPocket = document.getElementById("btnApplyPocket");
    if (applyPocket) applyPocket.addEventListener("click", () => { if (!applyPocket.disabled) onApplyPocket(); });
    const clearPocket = document.getElementById("btnClearPocket");
    if (clearPocket) clearPocket.addEventListener("click", () => { if (!clearPocket.disabled) onClearPocket(); });
    const bookPocket = document.getElementById("btnPocketBook");
    if (bookPocket) bookPocket.addEventListener("click", () => { onPocketBookValues(); const p = designProjectNow(); syncPocketRevert(p); syncPocketGroups(p); });
    POCKET_INPUTS.forEach(([id]) => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplyPocket(); } });
      el.addEventListener("input", () => syncPocketRevert(designProjectNow()));
    });
    const sidePocket = document.getElementById("selPocketSide");
    if (sidePocket) sidePocket.addEventListener("change", () => syncPocketRevert(designProjectNow()));
    const revertPocket = document.getElementById("btnPocketRevertInputs");
    if (revertPocket) revertPocket.addEventListener("click", () => { onPocketRevertInputs(); syncPocketGroups(designProjectNow()); });
    // 입력을 고치는 순간 요약·미적용·오류를 다시 쓰고, 지난 적용 결과 문구는 지운다(«적용됨»과 «미적용»이 같이 보이지 않게).
    { const dp = document.querySelector('[data-panel="design-body"] [data-subtab="detail"]'); if (dp) dp.addEventListener("input", () => { setPocketNote(""); syncPocketGroups(designProjectNow()); }); }
    // 선 도구를 켜고 끄면 도면 끌기 안내도 맞춘다(designLineTool 이 버튼 aria-pressed 로 알리는 상태만 읽는다).
    if (typeof MutationObserver === "function") { const mo = new MutationObserver(() => syncPocketGroups(designProjectNow())); ["btnDesignLine", "btnDesignSelect"].forEach(id => { const b = document.getElementById(id); if (b) mo.observe(b, { attributes: true, attributeFilter: ["aria-pressed"] }); }); }
    // 카라 제도 치수 표시 토글(세션 UI): 오버레이만 다시 그린다.
    const chkDims = document.getElementById("chkCollarDraftDims");
    if (chkDims) chkDims.addEventListener("change", () => { if (typeof render === "function") render(); });
    // 페플럼 제작 정보 표시 토글(세션 UI, 표시 전용): 오버레이만 다시 그린다.
    const chkSleeveInfo = document.getElementById("chkSleeveInfo");   // 소매 제작 정보 표시 토글(세션 UI, 표시 전용): 오버레이만 다시 그린다.
    if (chkSleeveInfo) chkSleeveInfo.addEventListener("change", () => { if (typeof render === "function") render(); });
    const chkSleeveHRef = document.getElementById("chkSleeveHRef");   // 소매 Ⓗ «벌리기 전 절개 도안(참고)» 토글(세션 UI, 표시 전용, 기본 켜짐)
    if (chkSleeveHRef) chkSleeveHRef.addEventListener("change", () => { if (typeof render === "function") render(); });
    const chkSleeveHPieces = document.getElementById("chkSleeveHPieces");   // 소매 Ⓗ 원래 종이 조각(녹색) 토글(세션 UI, 표시 전용, 기본 켜짐)
    if (chkSleeveHPieces) chkSleeveHPieces.addEventListener("change", () => { if (typeof render === "function") render(); });
    const chkSleeveRef = document.getElementById("chkSleeveRef");   // 원형 소매 비교 레이어 토글(세션 UI, 표시 전용, 기본 꺼짐)
    if (chkSleeveRef) chkSleeveRef.addEventListener("change", () => { if (typeof render === "function") render(); });
    const chkPep = document.getElementById("chkPeplumInfo");
    if (chkPep) chkPep.addEventListener("change", () => { if (typeof render === "function") render(); });
    // 소매 라인 카탈로그(P.36–): 종류·세부 선택 → 라인 적용(소매 Ⓐ 또는 원형 소매 기준으로 복귀).
    const sleeveFamSel = document.getElementById("selSleeveFamily");
    if (sleeveFamSel) sleeveFamSel.addEventListener("change", () => { rebuildSleeveVariantOptions(); applySleeveLengthDefault(); syncSleeveLineUI(); });
    const sleeveVarSel = document.getElementById("selSleevePreset");
    if (sleeveVarSel) sleeveVarSel.addEventListener("change", () => { applySleeveLengthDefault(); syncSleeveLineUI(); });
    const applySleeveLine = document.getElementById("btnApplySleevePreset");
    if (applySleeveLine) applySleeveLine.addEventListener("click", () => { if (!applySleeveLine.disabled) onApplySleevePreset(); });
    // 소매 설정 그룹 요약·미적용 표시(표시 전용): 패널 안 입력이 바뀌거나 언어를 바꾸면 다시 쓴다. 개별 입력의 기존 리스너는 그대로.
    { const sp = document.querySelector('[data-panel="design-body"] [data-subtab="sleeve"]'); if (sp) ["input", "change"].forEach(ev => sp.addEventListener(ev, () => syncSleeveGroups())); }
    i18n.onChange(() => syncSleeveGroups());
    // 소매 모양(S1): 입력 중엔 버튼 활성만 갱신·Enter 로 적용, 적용/원형복원 버튼.
    ["inpSleeveLength", "inpSleeveCuff", "inpSleevePalm", "inpSleeveElbow", "inpSleeveTuck", "inpSleeveStar", "inpSleeveHPalm", "inpSleeveDrop", "inpSleeveRise", "inpSleeveUpperArm"].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("input", syncSleeveButtons);
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplySleeve(); } });
    });
    CUFF_INPUTS.forEach(([id]) => {   // 커프스 입력: Enter = 적용(Ⓐ 가 켜져 있을 때 재제도)
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplySleeve(); } });
    });
    const chkCuff = document.getElementById("chkSleeveCuff");   // 커프스 켜기/끄기: Ⓐ 가 켜져 있으면 바로 재제도(실패하면 이전 소매 유지 + 사유 · 입력칸은 고칠 수 있게 그대로)
    if (chkCuff) chkCuff.addEventListener("change", () => {
      const box = document.getElementById("rowSleeveCuffInputs"); if (box) box.hidden = !chkCuff.checked;
      const project = designProjectNow();
      if (project && sleeveAOn(project)) onApplySleeve();
    });
    const selSide = document.getElementById("selSleeveSide");
    if (selSide) selSide.addEventListener("change", syncSleeveButtons);
    const applySleeve = document.getElementById("btnApplySleeve");
    if (applySleeve) applySleeve.addEventListener("click", () => { if (!applySleeve.disabled) onApplySleeve(); });
    const resetSleeve = document.getElementById("btnResetSleeve");
    if (resetSleeve) resetSleeve.addEventListener("click", () => { if (!resetSleeve.disabled) onResetSleeve(); });
    // 소매산(S2): 위팔 완성둘레 + 소매산 높이 → cap 변환, Enter 로 적용.
    ["inpSleeveBicep", "inpSleeveCapHeight"].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("input", syncSleeveButtons);
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplyCap(); } });
    });
    const applyCap = document.getElementById("btnApplyCap");
    if (applyCap) applyCap.addEventListener("click", () => { if (!applyCap.disabled) onApplyCap(); });
    // 소매산 직접 수정(S3): parametric→manual 변환 / 기본 소매산으로 돌아가기.
    const capManual = document.getElementById("btnSleeveCapManual");
    if (capManual) capManual.addEventListener("click", () => { if (!capManual.disabled) onSleeveCapManual(); });
    const capRevert = document.getElementById("btnSleeveCapRevert");
    if (capRevert) capRevert.addEventListener("click", () => { if (!capRevert.hidden) onSleeveCapRevert(); });
    // 소매 모양 완료(S5): 게이트 통과 시에만 활성(updateSleeveCheckpointUI 가 disabled 관리).
    const completeSleeve = document.getElementById("btnCompleteSleeve");
    if (completeSleeve) completeSleeve.addEventListener("click", () => { if (!completeSleeve.disabled) onCompleteSleeve(); });
    // 카라 모양(C1): 스탠드 높이·앞끝 올림 Enter 로 적용, 카라 적용/초기화 버튼.
    ["inpCollarStandHeight", "inpCollarFrontRise"].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplyCollar(); } });
    });
    { const cp = document.querySelector('[data-panel="design-body"] [data-subtab="collar"]'); if (cp) ["input", "change"].forEach(ev => cp.addEventListener(ev, () => syncCollarGroups(designProjectNow()))); }
    i18n.onChange(() => syncCollarGroups(designProjectNow()));
    const applyCollar = document.getElementById("btnApplyCollar");
    if (applyCollar) applyCollar.addEventListener("click", () => { if (!applyCollar.disabled) onApplyCollar(); });
    const resetCollar = document.getElementById("btnResetCollar");
    if (resetCollar) resetCollar.addEventListener("click", () => { if (!resetCollar.disabled) onResetCollar(); });
    // 카라 종류·세부 제도 선택: 옵션은 catalog/registry 에서 생성(HTML 에 option 하드코딩 없음).
    //   선택 변경은 옵션·버튼 문구·입력 표시만 갱신하고 **collarDraft·완료본·몸판을 건드리지 않는다**.
    const famSel = document.getElementById("selCollarFamily"), presetSel = document.getElementById("selCollarPreset");
    if (famSel && presetSel && window.collarPresets && famSel.options.length === 0) {
      { const op = document.createElement("option"); op.value = COLLAR_NONE; op.textContent = i18n.t("note.ui.collar-none"); famSel.appendChild(op); }   // ④ 명시 선택(catalog family 아님)
      const CPx = window.collarPresets, fopts = CPx.familyOptions(), fnames = presetDisplayLabels(fopts, id => { const f = CPx.family(id); return f ? f.label : null; });
      fopts.forEach((o, i) => {
        const op = document.createElement("option"); op.value = o.value;
        op.textContent = fnames[i] + (o.available ? "" : " · " + window.collarPresets.PENDING_SHORT);
        op.disabled = !o.available;   // 준비 중 family = 고를 수 없음(몸판·소매 목록과 같음 · 사유는 글자 그대로)
        famSel.appendChild(op);
      });
      famSel.value = window.collarPresets.DEFAULT_FAMILY_ID;
      rebuildCollarVariantOptions();
      const onSelChange = () => { const pj = designProjectNow(); syncCollarPresetLabel(); if (pj) updateCollarPanel(pj); };
      famSel.addEventListener("change", () => { rebuildCollarVariantOptions(); onSelChange(); });
      presetSel.addEventListener("change", onSelChange);
    }
    syncCollarPresetLabel();
    // 윤곽선 선택 UI(js/outlinePicker.js · 표시 전용): 세 family select 와 네크라인 카드에 그림을 붙인다.
    //   값·핸들러는 위 select/카드 그대로 — 모듈이 없으면(연결 전) 아무것도 하지 않는다.
    if (window.outlinePicker && typeof window.outlinePicker.init === "function") window.outlinePicker.init();
    initBodyView();
    // 위 칼라: CB 폭·끝 사선·앞끝 돌출·외곽 휨 Enter 로 적용, 본체 적용/초기화.
    ["inpCollarBodyWidth", "inpCollarBodyFrontWidth", "inpCollarBodyProjection", "inpCollarBodyBow"].forEach(id => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); onApplyCollarBody(); } });
    });
    const applyCollarBody = document.getElementById("btnApplyCollarBody");
    if (applyCollarBody) applyCollarBody.addEventListener("click", () => { if (!applyCollarBody.disabled) onApplyCollarBody(); });
    const resetCollarBody = document.getElementById("btnResetCollarBody");
    if (resetCollarBody) resetCollarBody.addEventListener("click", () => { if (!resetCollarBody.disabled) onResetCollarBody(); });
    // 카라 본체 직접 편집(C3): parametric→manual 변환 / 기본형으로 돌아가기.
    const collarBodyManualBtn = document.getElementById("btnCollarBodyManual");
    if (collarBodyManualBtn) collarBodyManualBtn.addEventListener("click", () => { if (!collarBodyManualBtn.disabled) onCollarBodyManual(); });
    const collarBodyRevertBtn = document.getElementById("btnCollarBodyRevert");
    if (collarBodyRevertBtn) collarBodyRevertBtn.addEventListener("click", () => { if (!collarBodyRevertBtn.hidden) onCollarBodyRevert(); });
    // 카라 모양 완료(collarCheckpoint): 게이트 통과 시에만 활성.
    const completeCollar = document.getElementById("btnCompleteCollar");
    if (completeCollar) completeCollar.addEventListener("click", () => { if (!completeCollar.disabled) onCompleteCollar(); });
    // Design 형상 통합 완료(designResult): 세 완료본 일치 시에만 활성.
    const completeDesign = document.getElementById("btnCompleteDesign");
    if (completeDesign) completeDesign.addEventListener("click", () => { if (!completeDesign.disabled) onCompleteDesign(); });
    // cut 생성·삭제·역할 변경·편집 후 designLineTool 이 호출하는 훅 — 항상 현재 project 로 갱신(hidden 이어도).
    window.refreshDesignResultUI = () => updateDesignResultUI(designProjectNow());
    // 배치 버튼(designLayout 위임 — 형상 불변, 카메라/offset 만). inline handler 없음.
    const layoutBtn = (id, fn) => { const b = document.getElementById(id); if (b) b.addEventListener("click", () => { if (window.designLayout) window.designLayout[fn](); }); };
    layoutBtn("btnLayoutCenterBody", "centerBody");
    layoutBtn("btnLayoutSleeveRight", "placeSleeveRight");
    layoutBtn("btnLayoutReset", "resetLayout");
    // 패턴 생성 후: inline generatePattern() 이 끝난 뒤(dirty=false) 버튼/문구를 갱신.
    const gen = document.getElementById("btnGenerate");
    if (gen) gen.addEventListener("click", () => queueMicrotask(refresh));
    // 치수 입력 변경 후: inline markDirty/render 가 끝난 뒤 버튼/문구를 갱신(새 Observer 없음).
    document.querySelectorAll('.inspector [data-panel="measurements"] input, .inspector [data-panel="measurements"] select')
      .forEach(el => {
        el.addEventListener("input",  () => queueMicrotask(refresh));
        el.addEventListener("change", () => queueMicrotask(refresh));
      });
    // 파일 메뉴 잠금: busy 면 열리지 않게 기본동작만 막는다(상태 저장·엔진 호출 없음).
    const file = fileMenu();
    if (file) {
      const sum = file.querySelector("summary");
      sum.addEventListener("click", e => { if (busyTool()) e.preventDefault(); });
      sum.addEventListener("keydown", e => {
        if ((e.key === "Enter" || e.key === " ") && busyTool()) e.preventDefault();
      });
    }
    // MutationObserver 는 두 곳에만 (attributes 는 관찰하지 않아 루프 없음):
    //  · btnDartMove — 시작/취소/적용 전이
    //  · dartMoveHint — 절개 위치·조각 선택·드래그 (setHint 가 매 전이/드래그마다 호출)
    // polling·rAF 루프·document 전역 Observer 는 쓰지 않는다.
    const dart = document.getElementById("btnDartMove");
    if (dart) {
      // 언어 전환(i18n 이 버튼 글자를 번역)도 이 감시를 깨워 refresh 가 돈다 — refresh 가 t() 로 쓰는 글자(원형 완료·디자인 시작·칼라 적용 등)를
      // 새 언어로 다시 쓰므로 그대로 돌린다. 다만 전환은 프로젝트 상태를 바꾸지 않으니, 그 안의 updateSleevePanel 이 소매 안내를 상태 안내로
      // 덮어쓰면(2026-12-14: 적용 실패 즉시 안내가 사라짐) 전환 전에 기억한 안내(이미 새 언어로 다시 그려짐)를 되돌린다.
      // 표지: onChange 는 번역 직후 동기로 불려 이 콜백보다 먼저 끝나고, 그 뒤 microtask 에서 지운다(번역이 버튼을 안 바꿨어도 다음 실제 전이에 남지 않음).
      let i18nSwitch = false;
      i18n.onChange(() => { i18nSwitch = true; Promise.resolve().then(() => { i18nSwitch = false; }); });
      new MutationObserver(() => {
        const sn = i18nSwitch ? document.getElementById("designSleeveNote") : null, keep = sn ? sn.__i18nMsg : undefined;
        refresh();
        if (keep !== undefined && sn.__i18nMsg !== keep) i18n.show(sn, keep);
      })
        .observe(dart, { childList: true, characterData: true, subtree: true });
    }
    const hint = document.getElementById("dartMoveHint");
    if (hint) {
      new MutationObserver(updateDartInspector)
        .observe(hint, { childList: true, characterData: true, subtree: true });
    }
  }

  function init() {
    bind();
    uiState.stage = "draft";
    uiState.tool  = null;
    refresh();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // ── 프로젝트 저장·열기(js/projectFile.js) 가 쓰는 세션 UI 훅(2026-11-09) ──
  // 저장 = committed project 만 담는다 → 반영 전 상태는 조용히 버리지 않고 «먼저 마무리» 안내로 막는다.
  function pendingPresetSet() {
    return [pendingDartScales, pendingFlare, pendingNeckTuck, pendingNeckGatherBand, pendingNeckGather, pendingFlareSlash, pendingWaistSeam,
      pendingPeplumCut, pendingPeplumFlare, pendingYokeSeam, pendingYokeGather, pendingPrincess, pendingDartExtra].some(v => v !== undefined);
  }
  // 입력칸 ↔ 적용값 비교(2026-11-15 수정): 문자열이 아니라 **같은 유한 숫자인지**로 본다.
  //   예전엔 el.value 문자열을 fmtL(적용값)(0.1 반올림 문자열)과 비교해 «1.20»·«1.0»(= 1.2·1) 이나 1.25 적용(→ «1.3» 과 비교)을
  //   «적용 안 한 값»으로 잘못 막았다(재단 진입·프로젝트 열기 차단). 이제:
  //   · 칸이 빈 값 ↔ 적용값 없음(null) = 같음 · 빈 값 ↔ 숫자 / 숫자 ↔ 없음 = 다름
  //   · 칸이 숫자로 읽히지 않음(NaN·무한) = 다름(그대로 막는다)
  //   · 칸 숫자 = 적용값, 또는 = 화면이 적용값으로 채우는 0.1 반올림 값(fmtL) = 같음(화면이 채운 값을 거짓 미적용으로 보지 않는다)
  //   반환 = 다른 칸 목록(칸 이름 · 칸 값 · 적용값 · 눌러야 할 버튼). 숨김 칸도 같은 규칙(현재 프로젝트 값과 비교 — 열 때 다시 채워진다).
  const BODY_INPUT_FIELDS = [
    ["inpBodyBustEase", "품·여유량", "E", "body"], ["inpBodyHemExtension", "엉덩이 길이", "L", "body"], ["inpBodyWaistOffset", "허리 옆선 이동", "W", "body"],
    ["inpBodyHemOffset", "밑단 옆선 이동", "H", "body"], ["inpBodySideCurve", "옆선 곡선화", "Cv", "body"], ["inpBodyWaistDartTotal", "허리 다트량", "Dt", "body"], ["inpBodyWaistTarget", "목표 완성 허리", "Wt", "body"],
    ["inpNeckWidth", "목너비", "W", "neck"], ["inpNeckFrontDepth", "앞목 깊이", "F", "neck"], ["inpNeckBackDepth", "뒤목 깊이", "B", "neck"], ["inpNeckCurveAmount", "곡선 정도", "CA", "neck"],
    ["inpNeckVDepth", "V끝점 깊이", "VD", "neck"], ["inpNeckSquareWidth", "가로폭", "SW", "neck"], ["inpNeckCornerRadius", "모서리 둥글기", "CR", "neck"],
    ["inpPlacketOverlap", "여밈분", "overlap", "placket"], ["inpPlacketFacing", "안단 폭", "facing", "placket"]
  ];
  function inputMatchesCommitted(raw, v) {
    const t = String(raw).trim(), none = (v == null);
    if (t === "") return none;
    const x = Number(t);
    if (!Number.isFinite(x)) return false;
    if (none || typeof v !== "number" || !Number.isFinite(v)) return false;
    return Math.abs(x - v) <= 1e-9 || Math.abs(x - Number(fmtL(v))) <= 1e-9;
  }
  function bodyInputsUnappliedList(project) {
    if (!project || bodyPanelProject !== project) return [];   // 이 project 로 채운 적 없는 입력칸은 판정하지 않는다
    const src = { body: committedBody(project), neck: committedNeckline(project), placket: committedPlacket(project) }, out = [];
    BODY_INPUT_FIELDS.forEach(f => {
      const el = document.getElementById(f[0]); if (!el) return;
      const v = src[f[3]][f[2]];
      if (!inputMatchesCommitted(el.value, v)) out.push({ id: f[0], label: f[1], shown: String(el.value), applied: v == null ? null : v, button: f[3] === "placket" ? "«여밈 적용»" : "몸판 탭 «적용»" });
    });
    const cn = src.neck;
    if (currentNeckType() !== cn.type) out.push({ id: "necklineCards", label: "네크라인 형태", shown: String(currentNeckType()), applied: cn.type, button: "몸판 탭 «적용»" });
    return out;
  }
  function projectUnfinished() {
    const out = [];
    if (busyTool()) out.push("원형 다트 이동·곡선 편집을 마치세요");
    const DLT = window.designLineTool;
    if (DLT && DLT.getDraft && DLT.getDraft()) out.push("그리는 중인 선이 있습니다 · «그리기 완료» 또는 «그리기 취소»");
    if (DLT && DLT.getSeamFitPreview && DLT.getSeamFitPreview()) out.push(t("note.ui.unfinished-seam-fit"));
    if (pendingPresetSet()) out.push("선택한 라인이 아직 몸판 «적용» 전입니다");
    const dw = window.designWorkflow, p = dw && dw.current();
    const un = bodyInputsUnappliedList(p);
    if (un.length) out.push("몸판 수치·네크라인·여밈 입력칸에 «적용»하지 않은 값이 있습니다 — " + un.map(u => u.label + " 칸 «" + (u.shown === "" ? "빈칸" : u.shown) + "» · 적용값 " + (u.applied == null ? "없음" : (typeof u.applied === "number" ? String(Math.round(u.applied * 100) / 100) : u.applied)) + " (" + u.button + ")").join(" / "));
    const pl = pocketUnappliedLine(p);
    if (pl) out.push(pl);
    return out;
  }

  // 교체 트랜잭션용 화면 상태 캡처/복원(projectFile.commitCandidate). 값 복사만 — project 는 건드리지 않는다.
  const DESIGN_INPUTS = '[data-panel="design-body"] input, [data-panel="design-body"] select, [data-panel="design-body"] textarea';
  function captureSessionUI() {
    const DLT = window.designLineTool;
    return {
      stage: uiState.stage, tool: uiState.tool, subtab: currentDesignSubtab(),
      pending: [pendingDartScales, pendingFlare, pendingNeckTuck, pendingNeckGatherBand, pendingNeckGather, pendingFlareSlash, pendingWaistSeam,
        pendingPeplumCut, pendingPeplumFlare, pendingYokeSeam, pendingYokeGather, pendingPrincess, pendingDartExtra],
      sleeveLenAuto, sleeveRiseAuto, bodyPanelProject,
      lineMode: DLT && DLT.getMode ? DLT.getMode() : null,
      inputs: [...document.querySelectorAll(DESIGN_INPUTS)].map(el => ({ el, value: el.value, checked: el.checked })),
      neckCards: [...document.querySelectorAll("#necklineCards .neck-card")].map(el => ({ el, pressed: el.getAttribute("aria-pressed") })),
      cam: (typeof viewZ !== "undefined") ? { SC, MX, MY, viewX, viewY, viewZ } : null
    };
  }
  function rollbackSessionUI(c) {
    let ok = true;
    uiState.stage = c.stage; uiState.tool = c.tool;
    [pendingDartScales, pendingFlare, pendingNeckTuck, pendingNeckGatherBand, pendingNeckGather, pendingFlareSlash, pendingWaistSeam,
      pendingPeplumCut, pendingPeplumFlare, pendingYokeSeam, pendingYokeGather, pendingPrincess, pendingDartExtra] = c.pending;
    sleeveLenAuto = c.sleeveLenAuto; sleeveRiseAuto = c.sleeveRiseAuto; bodyPanelProject = c.bodyPanelProject;
    if (c.cam) { SC = c.cam.SC; MX = c.cam.MX; MY = c.cam.MY; viewX = c.cam.viewX; viewY = c.cam.viewY; viewZ = c.cam.viewZ; }
    const DLT = window.designLineTool;   // 선 도구는 afterRestore 마지막에만 끈다 → 거기까지 못 갔으면 선택까지 그대로
    if (DLT && DLT.getMode && c.lineMode && DLT.getMode() !== c.lineMode) { try { DLT.setMode(c.lineMode); } catch (e) { ok = false; } }
    try { refresh(); } catch (e) { ok = false; }
    setDesignSubtab(c.subtab);
    c.inputs.forEach(x => { x.el.value = x.value; x.el.checked = x.checked; });   // refresh 가 덮은 입력칸(미적용 값 포함) 원래대로
    { const vx = c.inputs.find(x => x.el.id === "selBodicePreset");   // 몸판 종류를 되돌렸으면 세부 목록도 그 종류로 다시 만든 뒤 세부 값을 되돌린다(열기 메뉴 동기화 2026-12-14)
      if (vx) { try { rebuildBodiceVariantOptions(); vx.el.value = vx.value; bodiceLineNote(); } catch (e) { ok = false; } } }
    c.neckCards.forEach(x => { if (x.pressed == null) x.el.removeAttribute("aria-pressed"); else x.el.setAttribute("aria-pressed", x.pressed); });
    try { syncBodyButtons(); if (typeof render === "function") render(); } catch (e) { ok = false; }
    if (!ok) throw new Error("ui-rollback-partial");
  }
  window.projectSessionUI = Object.freeze({
    snapshot: () => ({ stage: uiState.stage, subtab: currentDesignSubtab() }),
    unfinished: projectUnfinished,
    capture: captureSessionUI,
    rollback: rollbackSessionUI,
    afterRestore(u) {
      // 순서: 값 초기화(던지지 않음) → 단계·탭·갱신·render → 선 도구 끄기(마지막 — 실패 시 이전 선택 보존)
      pendingDartScales = pendingFlare = pendingNeckTuck = pendingNeckGatherBand = pendingNeckGather = pendingFlareSlash = pendingWaistSeam = undefined;
      pendingPeplumCut = pendingPeplumFlare = pendingYokeSeam = pendingYokeGather = pendingPrincess = pendingDartExtra = undefined;
      sleeveLenAuto = null; sleeveRiseAuto = null; bodyPanelProject = null;
      syncCollarChoiceSelect(designProjectNow());   // 저장된 «카라 없음» 선택을 카라 종류 select 에 되살린다
      if (u.stage === "design") {
        if (uiState.stage !== "design") setWorkspaceStage("design");
        else { refresh(); if (window.designLayout) window.designLayout.enterDesign(); }
        setDesignSubtab(u.subtab);
        syncBodiceMenuFromProject(designProjectNow());   // 열린 파일의 몸판 라인을 메뉴에 되살린다(2026-12-14 · 기본 박시로 남아 «라인 적용»이 박시로 바꾸던 문제)
        refresh();   // 서브탭 게이트(소매·카라)는 기존 규칙 그대로 — 게이트가 닫혀 있으면 몸판으로 되돌아간다
        if (typeof render === "function") render();
      } else {
        if (uiState.stage !== "draft") setWorkspaceStage("draft");
        else refresh();
        setDesignSubtab(u.subtab);
        // 원형 화면으로 저장된 파일도 디자인 프로젝트가 있으면 메뉴를 맞춰 둔다 — 나중에 디자인에 들어가면 그 라인이 보인다(designProjectNow 는 원형 화면에서 null)
        syncBodiceMenuFromProject(window.designWorkflow && window.designWorkflow.current());
      }
      const DLT = window.designLineTool;
      if (DLT && DLT.setMode && DLT.getMode() !== "off") { DLT.setMode("off"); if (typeof render === "function") render(); }
    }
  });

  // 브라우저에서 검증 가능하도록 전역 노출
  window.setWorkspaceStage      = setWorkspaceStage;
  window.setActiveTool          = setActiveTool;
  window.updateContextInspector = updateContextInspector;
  window.updateContextActions   = updateContextActions;
  window.isDesignStageActive    = isDesignStageActive;
  // 소매 제작 정보가 소매 bbox 밖으로 나오는 px 여백(fit 용, designLayout.fitUnion). 토글 OFF·소매 라인 없음·차단이면 null → 기존 fit 그대로.
  window.sleeveAnnotationOverhang = function (scale) {
    const project = designProjectNow(), chk = document.getElementById("chkSleeveInfo"), refChk = document.getElementById("chkSleeveHRef");
    const info = !chk || chk.checked, ref = (sleeveHOn(project || null) || sleeveIOn(project || null) || sleeveJOn(project || null) || sleeveKOn(project || null) || sleeveLOn(project || null) || sleeveMOn(project || null) || sleeveNOn(project || null) || sleeveOOn(project || null) || sleevePOn(project || null) || sleeveQOn(project || null)) && (!refChk || refChk.checked);   // Ⓗ 참고 도안(표시 전용)도 fit 에 포함
    if (!project || !window.sleeveAnnotation || !sleeveLineOn(project) || (!info && !ref)) return null;
    if (window.sleeveOutlineEdit && window.sleeveOutlineEdit.isActive(project)) return null;   // 수동 외곽 수정 소매 = 프리셋 제도 표시를 그리지 않음(render.js 와 같은 조건) → 여백도 없음
    const o = window.sleeveAnnotation.overhang(project, scale, { info: info, ref: ref });
    // 소매 Ⓐ 커프스 조각(render.js _appendSleeveCuff 와 같은 배치식): 글자 밑에 놓인 조각 + 아래 설명 두 줄(≈30px)까지 fit 에 넣는다.
    const sa = project.working.sleeveA, DCF = window.designCuff;
    if (o && sa && sa.cuff && !sa.blocked && DCF && typeof window.sleeveCuffGapCm === "function") {
      const gapCm = Math.max(DCF.DISPLAY_GAP_CM, window.sleeveCuffGapCm(project, info, scale) || 0);
      o.bottom = Math.max(o.bottom, (gapCm + sa.cuff.lengths.openWidthCm) * scale + 30);
    }
    return o;
  };
  window.collarAnnotationForRender = collarAnnotationForRender;   // render.js 카라 제도 보조수치 오버레이(표시 전용)   // render.js 등이 읽는 읽기 전용 신호
  window.refreshSleeveCheckpointUI = () => { const p = designProjectNow(); renderSleeveAInfo(p); updateSleeveCheckpointUI(p); };   // designLineTool 이 소매 외곽 반영·되돌리기 뒤 소매 상태·실측 갱신
  window.refreshDesignBodyPanel = updateDesignBodyPanel;  // designLineTool 이 boundary 편집 후 목둘레·상태 갱신
  window.refreshFrontPlacket = () => refreshFrontPlacket();  // boundary 편집으로 유효 외곽 변경 시 여밈 재파생
  window.recomposeSleeveCap = recomposeSleeveCap;            // designLineTool 이 관리형 소매산 편집 후 소매 재합성
  window.recomposeCollarBody = recomposeCollarBody;          // designLineTool 이 관리형 칼라 본체 편집 후 본체 재합성
})();
