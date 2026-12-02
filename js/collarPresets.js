// ══════════════════════════════════════════════
// js/collarPresets.js — 카라 프리셋 registry(결정론적 코드 데이터, 단일 진실 원천).
//
// 새 카라를 추가할 때는 RECORDS 에 **검증된 레코드 하나**를 넣는다. 선택 UI 옵션·초기화 기본값·
// collarDraft 출처(presetId/baseMethod/type)는 전부 여기서 파생된다(ui.js·index.html 에 값 복제 금지).
//
// 계약:
//  - 레코드·목록은 deepFreeze(외부 변경 불가). 적용 시 편집값은 deep clone(사용자 수정이 원본 불변).
//  - 로드 시 검증: 중복 id / 필수 항목 누락 / 비유한·범위 밖 숫자는 즉시 throw(조용히 수용 안 함).
//  - 프리셋 identity(presetId)와 편집값(parameters)은 분리. identity 는 hash 입력이 아니다
//    (collarCheckpoint.signatureOf 는 parameters·geometry 만 서명한다).
//  - neckline 요구조건은 **메타데이터만** 기록한다. 카라 단계는 완료된 몸판을 변경하지 않는다.
//  - stand/body 기본값의 키 순서는 기존 계약(collarCheckpoint 서명 JSON)과 동일하게 유지한다.
//  - DOM·storage 미접근(순수). composeDraft 는 designCollar 를 인자로 받는다.
//  - catalog(family/variant) 층은 교재 분류 표시·선택용이다. **미구현 family/variant 는 형상·수치를 갖지
//    않으며, resolve() 가 명시적으로 거부한다 — 어떤 경로에서도 DEFAULT_ID(M) 로 fallback 하지 않는다.**
// ══════════════════════════════════════════════
(function () {
  "use strict";

  // 섹션별 편집 필드(키 순서 = 기존 parameters 키 순서). min/minExclusive 는 엔진 실패 계약과 같은 하한.
  var STAND_FIELDS = [
    { key: "bandWidthCm", get label() { return t("note.collar-presets.input-band-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontRiseCm", get label() { return t("note.collar-presets.input-front-rise-cm"); }, unit: "cm", min: 0 },
    { key: "frontEndCm", get label() { return t("note.collar-presets.input-front-end-cm"); }, unit: "cm", min: 0 }
  ];
  // 단독 스탠드 칼라(family 1, 교재 P.146). 셔츠 칼라 밴드의 frontEndCm 과 의미를 공유하지 않는다.
  var STANDALONE_FIELDS = [
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontRiseCm", get label() { return t("note.collar-presets.input-front-rise-cm"); }, unit: "cm", min: 0 },
    { key: "topSetbackCm", get label() { return t("note.collar-presets.input-top-setback-cm"); }, unit: "cm", min: 0 }
  ];
  // 한 장 셔츠 칼라(family 2, 교재 P.147) 실행 파라미터. 키 순서 = designCollar.computeOnePiece 계약.
  var ONE_PIECE_FIELDS = [
    { key: "riseCm", get label() { return t("note.collar-presets.input-rise-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "backCollarWidthCm", get label() { return t("note.collar-presets.input-back-collar-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "collarStandCm", get label() { return t("note.collar-presets.input-collar-stand-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontCollarWidthCm", get label() { return t("note.collar-presets.input-front-collar-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "tipProjectionCm", get label() { return t("note.collar-presets.input-tip-projection-cm"); }, unit: "cm", min: 0 },
    { key: "attachCurveCm", get label() { return t("note.collar-presets.input-attach-curve-cm"); }, unit: "cm", min: 0 }
  ];
  // 오픈 칼라(family 2 안의 몸판 연동 제도, 교재 L P.65) 실행 파라미터. 키 순서 = designCollar.computeOpenCollar 계약.
  //   G~K 의 ONE_PIECE_FIELDS 와 의미를 공유하지 않는다(올림 ★·앞 칼라 폭·칼라 끝이 없고, 몸판 꺾임선 치수가 있다).
  var OPEN_COLLAR_FIELDS = [
    { key: "backCollarWidthCm", get label() { return t("note.collar-presets.input-back-collar-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "collarStandCm", get label() { return t("note.collar-presets.input-collar-stand-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontEndRiseCm", get label() { return t("note.collar-presets.input-front-end-rise-cm"); }, unit: "cm", min: 0 },
    { key: "frontStraightCm", get label() { return t("note.collar-presets.input-front-straight-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "breakPointDistanceCm", get label() { return t("note.collar-presets.input-break-point-distance-cm"); }, unit: "cm", min: 0, minExclusive: true }
  ];
  // 윙 칼라(교재 Q, P.68) 칼라 끝 파라미터. 키 순서 = designCollar.computeWingTip 계약.
  //   세로 성분 √(앞변²−후퇴²)은 **파생값**이라 입력에 두지 않는다.
  var WING_TIP_FIELDS = [
    { key: "tipBaseCm", get label() { return t("note.collar-presets.input-tip-base-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "tipSetbackCm", get label() { return t("note.collar-presets.input-tip-setback-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "tipEdgeCm", get label() { return t("note.collar-presets.input-tip-edge-cm"); }, unit: "cm", min: 0, minExclusive: true }
  ];
  // 플랫 칼라 S(교재 P.69) 파라미터. 키 순서 = designCollar.computeFlatCollarS 계약.
  //   달림선은 **몸판 목둘레선 그대로**라 입력이 없고(파생), 어깨 맞댐도 수치가 아니다.
  var FLAT_COLLAR_FIELDS = [
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm-2"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontEndFromFnpCm", get label() { return t("note.collar-presets.input-front-end-from-fnp-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontEndOffsetCm", get label() { return t("note.collar-presets.input-front-end-offset-cm"); }, unit: "cm", min: 0 }
  ];
  // 플랫 칼라 T(교재 P.69 하단) 파라미터. 키 순서 = designCollar.computeFlatCollarT 계약.
  //   S 와 달리 어깨선을 겹치고(3.5) 뒤 중심 달림선을 0.5 올려 재작도한다.
  var FLAT_COLLAR_T_FIELDS = [
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm-2"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "cbRiseCm", get label() { return t("note.collar-presets.input-cb-rise-cm"); }, unit: "cm", min: 0 },
    { key: "shoulderOverlapCm", get label() { return t("note.collar-presets.input-shoulder-overlap-cm"); }, unit: "cm", min: 0 },
    { key: "frontEndFromFnpCm", get label() { return t("note.collar-presets.input-front-end-from-fnp-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontEndOffsetCm", get label() { return t("note.collar-presets.input-front-end-offset-cm"); }, unit: "cm", min: 0 }
  ];
  // 세일러 칼라(교재 U·V·W, P.70 · 제도 방법 P.150) 파라미터. 키 순서 = designCollar.computeSailorCollarU 계약.
  //   U·V·W 는 **같은 제도(P.150)** 이고 수치만 다르다 — 생성기·필드·키 순서를 공유한다.
  //   V 목둘레(FNP 에서 내림 · 현에서 휨)는 **칼라 안에서만 파생**한다 — 몸판 geometry 는 바꾸지 않는다.
  var SAILOR_COLLAR_FIELDS = [
    { key: "vDropCm", get label() { return t("note.collar-presets.input-v-drop-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "vHollowCm", get label() { return t("note.collar-presets.input-v-hollow-cm"); }, unit: "cm", min: 0 },
    { key: "shoulderOverlapCm", get label() { return t("note.collar-presets.input-shoulder-overlap-cm-2"); }, unit: "cm", min: 0 },
    { key: "cbRiseCm", get label() { return t("note.collar-presets.input-cb-rise-cm"); }, unit: "cm", min: 0 },
    { key: "cbWidthCm", get label() { return t("note.collar-presets.input-cb-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "backOuterCm", get label() { return t("note.collar-presets.input-back-outer-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "shoulderWidthCm", get label() { return t("note.collar-presets.input-shoulder-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontOuterBowCm", get label() { return t("note.collar-presets.input-front-outer-bow-cm"); }, unit: "cm", min: 0 }
  ];
  // 보 칼라(교재 X·Y·Z, P.71) 파라미터. 키 순서 = designCollar.computeBowCollar 계약.
  //   X·Y·Z 는 **같은 제도**(교재: Y·Z 는 "Ⓧ와 같이 제도한다")이고 칼라 폭·리본 길이만 다르다 —
  //   생성기·필드·키 순서를 공유한다. 칼라 달림 끝 3 은 세 도해 공통 표기다.
  var BOW_COLLAR_FIELDS = [
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "ribbonLengthCm", get label() { return t("note.collar-presets.input-ribbon-length-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "attachEndFromCfCm", get label() { return t("note.collar-presets.input-attach-end-from-cf-cm"); }, unit: "cm", min: 0 }
  ];
  // 프릴 칼라(교재 a·b·c, P.72–73). styleCode 0=개더 직사각형, 1=기본 목둘레 플레어, 2=V넥 플레어.
  // 같은 키 순서를 공유해 checkpoint·annotation 이 한 계약으로 처리한다.
  var FRILL_COLLAR_FIELDS = [
    { key: "styleCode", get label() { return t("note.collar-presets.input-style-code"); }, unit: "", min: 0 },
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "gatherRatio", get label() { return t("note.collar-presets.input-gather-ratio"); }, get unit() { return t("note.collar-presets.unit-gather-ratio"); }, min: 1 },
    { key: "vDropCm", get label() { return t("note.collar-presets.input-v-drop-cm"); }, unit: "cm", min: 0 },
    { key: "vHollowCm", get label() { return t("note.collar-presets.input-v-hollow-cm"); }, unit: "cm", min: 0 },
    { key: "spreadCount", get label() { return t("note.collar-presets.input-spread-count"); }, get unit() { return t("note.collar-presets.unit-spread-count"); }, min: 0 },
    { key: "spreadEachCm", get label() { return t("note.collar-presets.input-spread-each-cm"); }, unit: "cm", min: 0 }
  ];
  // 후드(교재 d, P.74 · 제도 방법 P.151) 파라미터. 키 순서 = designCollar.computeHood 계약.
  //   ★ 후드 폭·길이는 **머리 둘레·후드 치수에서 파생**한다(교재 공식): 폭 = 머리둘레/2 + widthOffset,
  //     길이 = 후드 치수 + lengthOffset. 교재 예시(머리둘레 56·후드 치수 39)에서 d = 폭 25·길이 44.
  //   머리 둘레·후드 치수는 몸판 치수(B/W/BL)에서 파생되지 않는 **후드 전용 치수**라 여기서 편집한다.
  var HOOD_FIELDS = [
    { key: "styleCode", get label() { return t("note.collar-presets.input-style-code-2"); }, unit: "", min: 0 },
    { key: "headCircumferenceCm", get label() { return t("note.collar-presets.input-head-circumference-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "hoodMeasureCm", get label() { return t("note.collar-presets.input-hood-measure-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "widthOffsetCm", get label() { return t("note.collar-presets.input-width-offset-cm"); }, unit: "cm" },
    { key: "lengthOffsetCm", get label() { return t("note.collar-presets.input-length-offset-cm"); }, unit: "cm" },
    { key: "topStraightCm", get label() { return t("note.collar-presets.input-top-straight-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "cornerCurveCm", get label() { return t("note.collar-presets.input-corner-curve-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "snpRadiusCm", get label() { return t("note.collar-presets.input-snp-radius-cm"); }, unit: "cm", min: 0, minExclusive: true }
  ];
  // 테일러드 칼라(교재 h·i, P.78·79 · 제도 방법 P.152–153) 파라미터. 키 순서 = designCollar.computeTailoredCollar 계약.
  //   ★ 교재 9교시 머리말: "칼라 폭은 일정하게 두고, **칼라 허리의 높이와 누임 치수를 변경한 2종류**".
  //     i 본문이 인과까지 밝힌다 — 허리를 낮추면 칼라 외곽 치수가 부족해져 누임을 늘린다(3/2.5 ↔ 1/6).
  //   SNP 에서 어깨선 연장 0.7 은 h·i 공통이라 **제도법 상수**(designCollar.TAILORED_METHOD)로 두고
  //     레코드에 복제하지 않는다.
  var TAILORED_FIELDS = [
    { key: "collarStandCm", get label() { return t("note.collar-presets.input-collar-stand-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm-3"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "lapelWidthCm", get label() { return t("note.collar-presets.input-lapel-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "layDownCm", get label() { return t("note.collar-presets.input-lay-down-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "neckShiftCm", get label() { return t("note.collar-presets.input-neck-shift-cm"); }, unit: "cm", min: 0 },
    { key: "tipRadiusCm", get label() { return t("note.collar-presets.input-tip-radius-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "lapelBowCm", get label() { return t("note.collar-presets.input-lapel-bow-cm"); }, unit: "cm", min: 0 },
    { key: "frontNeckCm", get label() { return t("note.collar-presets.input-front-neck-cm"); }, unit: "cm", min: 0 },
    { key: "frontRiseCm", get label() { return t("note.collar-presets.input-front-rise-cm"); }, unit: "cm", min: 0 }
  ];
  // 숄 칼라(교재 j·k, P.80·81 · 제도 방법 P.154–155) 파라미터. 키 순서 = designCollar.computeShawlCollar 계약.
  //   테일러드와 단계 1~4 를 공유하지만 **깃아귀가 없어** tipRadiusCm·lapelBowCm 이 없다 —
  //   외곽이 뒤 중심에서 꺾임 끝까지 한 줄기라 칼라 끝 작도도 라펠 외형 휨도 쓰지 않는다.
  var SHAWL_FIELDS = [
    { key: "collarStandCm", get label() { return t("note.collar-presets.input-collar-stand-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "collarWidthCm", get label() { return t("note.collar-presets.input-collar-width-cm-3"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "lapelWidthCm", get label() { return t("note.collar-presets.input-lapel-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "layDownCm", get label() { return t("note.collar-presets.input-lay-down-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "neckShiftCm", get label() { return t("note.collar-presets.input-neck-shift-cm"); }, unit: "cm", min: 0 },
    { key: "frontNeckCm", get label() { return t("note.collar-presets.input-front-neck-cm-2"); }, unit: "cm", min: 0 },
    { key: "frontRiseCm", get label() { return t("note.collar-presets.input-front-rise-cm"); }, unit: "cm", min: 0 }
  ];
  // 밴드+위 칼라 한 장(교재 R, P.68) 위 칼라 파라미터. 키 순서 = designCollar.computeBandOnePiece 계약.
  //   외곽 뒤 구간은 **몸판 뒤 목둘레 ×** 에서 오므로 입력에 두지 않는다(파생).
  var UPPER_ONE_PIECE_FIELDS = [
    { key: "upperWidthCm", get label() { return t("note.collar-presets.input-upper-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontWidthCm", get label() { return t("note.collar-presets.input-front-width-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "outerBowCm", get label() { return t("note.collar-presets.input-outer-bow-cm"); }, unit: "cm", min: 0 }
  ];
  // Q 는 교재 본문대로 밴드의 **꺾임선을 수평 직선**으로 긋는다(type 계약 — 레코드 수치가 아니다).
  var WING_STAND_OPTIONS = { horizontalTopLine: true };
  var BODY_FIELDS = [
    { key: "gapCm", get label() { return t("note.collar-presets.input-gap-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "cbWidthCm", get label() { return t("note.collar-presets.input-cb-width-cm-2"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "frontProjectionCm", get label() { return t("note.collar-presets.input-front-projection-cm"); }, unit: "cm", min: 0 },
    { key: "pointDiagonalCm", get label() { return t("note.collar-presets.input-point-diagonal-cm"); }, unit: "cm", min: 0, minExclusive: true },
    { key: "outerBowCm", get label() { return t("note.collar-presets.input-outer-bow-cm-2"); }, unit: "cm" }
  ];

  // ── 교재 카라 분류 catalog(family 층) ──
  //   교재 순서(order)·표식(symbol)·페이지(page)를 그대로 보존한다. family = 생성 구조(generator)의 단위이며,
  //   수치 차이가 아니라 제도 방식이 다르면 다른 family 다. **검증된 제도 자료가 온 family 만 available**,
  //   나머지는 "pending-source"(형상·수치 없음 — 표시 슬롯만). variant 는 family 안의 세부 제도형이고,
  //   available variant 만 presetId 로 RECORDS 의 레코드를 가리킨다(미구현 variant 의 presetId 는 null).
  function pendingNote() { return t("note.collar-presets.pending-note-1"); }
  // 참고 도면 수치(source facts)는 **실행 기본값이 아니다** — 교재 도면에서 읽은 치수를 기록만 한다.
  //   제도 절차(교재 P.147)가 없으면 이 수치로 형상을 만들지 않는다(variant 는 pending 유지).
  var METHOD_PAGE = 147;
  function pendingShort() { return t("note.collar-presets.pending-short-1"); }        // select 옵션용 짧은 표식(전체 안내는 PENDING_NOTE)
  // variant 의 교재 표식(symbol)은 **안정 필드**다 — 표시 제목은 label 문자열을 파싱하지 않고 이 값을 쓴다.
  //   label 은 글자이거나 함수다(함수면 읽을 때마다 부른다).
  function liveNote(v, f) { Object.defineProperty(v, "note", { get: f, enumerable: true, configurable: true }); }
  // 글자 칸(referenceNote·blockedBy)이 함수면 getter 로 — 읽을 때마다 지금 언어(2026-12-02 i18n 3-4b). 문자열·null 은 그대로 넣는다.
  function liveText(v, k, x) { if (typeof x === "function") Object.defineProperty(v, k, { get: x, enumerable: true, configurable: true }); else v[k] = x; }
  function pendingVariant(id, symbol, label) { return { id: id, symbol: symbol, get label() { return typeof label === "function" ? label() : label; }, availability: "pending-source", presetId: null, get note() { return pendingNote(); } }; }
  // 참고 도면 수치 표시 순서·의미(라벨). frontEndMark 는 **도면 표기이고 기하학적 의미는 미확정**이라 그대로 적는다.
  var REFERENCE_FIELDS = [
    { key: "backCollarWidthCm", get label() { return t("note.collar-presets.input-back-collar-width-cm"); }, unit: "cm" },
    { key: "frontCollarWidthCm", get label() { return t("note.collar-presets.input-front-collar-width-cm"); }, unit: "cm" },
    { key: "collarStandCm", get label() { return t("note.collar-presets.input-collar-stand-cm"); }, unit: "cm" },
    { key: "riseCm", get label() { return t("note.collar-presets.input-rise-cm"); }, unit: "cm" },
    { key: "frontEndMarkCm", get label() { return t("note.collar-presets.input-front-end-mark-cm"); }, unit: "cm" },
    { key: "attachCurveMarkCm", get label() { return t("note.collar-presets.input-attach-curve-mark-cm"); }, unit: "cm" }
  ];
  // family 3 참고 전용 variant(실행 수치 아님). 제도 근거가 확정되지 않은 O·Q·R.
  //   unresolved = **이 수치를 좌표로 옮기려면 확정돼야 하는 기준(자유도)**. 비어 있지 않으면 실행하지 않는다.
  function bandRefVariant(id, symbol, label, page, ref, note, methodPage, unresolved) {
    var v = pendingVariant(id, symbol, label);
    v.page = page; v.bandReference = ref; liveText(v, "referenceNote", note);
    if (methodPage) v.requiresMethodPage = methodPage;
    if (unresolved) { v.unresolved = unresolved; liveNote(v, function () { return t("note.collar-presets.note-1"); }); }
    return v;
  }
  // 후드 참고 전용 variant(실행 수치 아님): 교재 수치는 문장으로만 기록하고 형상을 만들지 않는다.
  //   blockedBy = **d 와 무엇이 다른지**(왜 같은 생성기로 못 그리는지). 있으면 실행하지 않는다.
  function hoodRefVariant(id, symbol, label, page, referenceNote, blockedBy) {
    var v = pendingVariant(id, symbol, label);
    v.page = page; liveText(v, "referenceNote", referenceNote); liveText(v, "blockedBy", blockedBy); v.requiresMethodPage = 151;
    liveNote(v, function () { return t("note.collar-presets.note-2"); });
    return v;
  }
  // 하이넥 참고 전용 variant(실행 수치 아님). **판독은 끝났고**(P.82 · m 은 P.156/P.167) 형상만 만들지 않는다.
  //   blockedBy = **왜 칼라 생성기로 못 그리는가**. 하이넥 셋은 전부 "몸판에 이어서 재단하는" 칼라라
  //   별도 조각이 없고, 그래서 다른 12개 family 가 공유하는 "달림선 = 몸판 목둘레" 검증이 성립하지 않는다.
  //   methodPage 는 m 에만 있다(l·n 은 전용 제도 방법 페이지가 교재에 없고 도해뿐).
  function highNeckRefVariant(id, symbol, label, referenceNote, blockedBy, methodPage) {
    var v = pendingVariant(id, symbol, label);
    v.page = 82; liveText(v, "referenceNote", referenceNote); liveText(v, "blockedBy", blockedBy);
    if (methodPage) v.requiresMethodPage = methodPage;
    liveNote(v, function () { return t("note.collar-presets.note-3"); });
    return v;
  }
  var CATALOG = [
    // 스탠드 family: A~F는 P.60~62 도면과 P.146 제도법을 기반으로 실행 가능.
    { id: "stand-collar", order: 1, get label() { return t("note.collar-presets.name-stand-collar"); }, symbol: "A", page: 60, generator: "stand-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-stand-collar-A", symbol: "A", get label() { return t("note.collar-presets.note-4"); }, page: 60, availability: "available", presetId: "bunka-stand-collar-A", note: null },
        { id: "bunka-stand-collar-B", symbol: "B", get label() { return t("note.collar-presets.note-5"); }, page: 60, availability: "available", presetId: "bunka-stand-collar-B", note: null },
        { id: "bunka-stand-collar-C", symbol: "C", get label() { return t("note.collar-presets.note-6"); }, page: 61, availability: "available", presetId: "bunka-stand-collar-C", note: null },
        { id: "bunka-stand-collar-D", symbol: "D", get label() { return t("note.collar-presets.note-7"); }, page: 61, availability: "available", presetId: "bunka-stand-collar-D", note: null },
        { id: "bunka-stand-collar-E", symbol: "E", get label() { return t("note.collar-presets.note-8"); }, page: 62, availability: "available", presetId: "bunka-stand-collar-E", note: null },
        { id: "bunka-stand-collar-F", symbol: "F", get label() { return t("note.collar-presets.note-9"); }, page: 62, availability: "available", presetId: "bunka-stand-collar-F", note: null }
      ] },
    // 셔츠 칼라(한 장 구조): 달림선·칼라 허리·꺾임선·외곽선·칼라 끝이 한 조각. family 3(M, 밴드+위칼라 2피스)와
    //   생성 구조가 다르다. G~J 는 앞뒤 칼라 폭을 고정한 채 칼라 허리·올림(★)만 바꿔 비교한 계열,
    //   K 는 I 의 앞 달림선 곡선을 반대로 그린 변형, L 은 꺾임선을 앞중심에서 떨어뜨린 오픈 칼라(몸판 연동).
    //   ★ L 은 목둘레 길이만으로 독립 생성되지 않는다 — 몸판 앞 목둘레선·여밈 끝선에서 꺾임선을 먼저 그린다.
    { id: "shirt-collar-one-piece", order: 2, get label() { return t("note.collar-presets.name-shirt-collar-one-piece"); }, symbol: "G", page: 63, generator: "shirt-one-piece-v1", availability: "available", note: null,
      reference: {
        pages: [63, 64, 65], methodPage: METHOD_PAGE,
        get structure() { return t("note.collar-presets.ref-shirt-collar-one-piece-structure"); },
        get attachLine() { return t("note.collar-presets.ref-shirt-collar-one-piece-attach-line"); },
        get commonWidths() { return t("note.collar-presets.ref-shirt-collar-one-piece-common-widths"); },
        get fitting() { return t("note.collar-presets.ref-shirt-collar-one-piece-fitting"); }
      },
      variants: [
        // G~L 실행 가능. G~K 는 P.147 한 장 제도(RECORDS 의 onePiece 가 수치 출처),
        //   L 은 같은 family 안의 **몸판 연동 오픈 칼라**(RECORDS 의 openCollar · designCollar.computeOpenCollar)다.
        { id: "bunka-shirt-collar-G", symbol: "G", get label() { return t("note.collar-presets.name-shirt-collar-g"); }, page: 63, availability: "available", presetId: "bunka-shirt-collar-G", note: null },
        { id: "bunka-shirt-collar-H", symbol: "H", get label() { return t("note.collar-presets.note-10"); }, page: 63, availability: "available", presetId: "bunka-shirt-collar-H", note: null },
        { id: "bunka-shirt-collar-I", symbol: "I", get label() { return t("note.collar-presets.note-11"); }, page: 64, availability: "available", presetId: "bunka-shirt-collar-I", note: null },
        { id: "bunka-shirt-collar-J", symbol: "J", get label() { return t("note.collar-presets.note-12"); }, page: 64, availability: "available", presetId: "bunka-shirt-collar-J", note: null },
        { id: "bunka-shirt-collar-K", symbol: "K", get label() { return t("note.collar-presets.note-13"); }, page: 65, availability: "available", presetId: "bunka-shirt-collar-K", note: null },
        { id: "bunka-shirt-collar-L", symbol: "L", get label() { return t("note.collar-presets.note-14"); }, page: 65, availability: "available", presetId: "bunka-shirt-collar-L", note: null }
      ] },
    // 구현된 유일한 family: 밴드 + 위칼라 2피스(designCollar.computeStand/computeBody).
    { id: "shirt-collar-with-band", order: 3, get label() { return t("note.collar-presets.name-shirt-collar-with-band"); }, symbol: "M", page: 66, generator: "shirt-collar-with-band-v2", availability: "available", note: null,
      variants: [
        { id: "bunka-shirt-collar-M", symbol: "M", get label() { return t("note.collar-presets.note-15"); }, page: 66, availability: "available", presetId: "bunka-shirt-collar-M", note: null },
        { id: "bunka-band-collar-N", symbol: "N", get label() { return t("note.collar-presets.note-16"); }, page: 66, availability: "available", presetId: "bunka-band-collar-N", note: null },
        // O: 올림 8.5 라 D(P.61) 방식으로 기초선을 ×+⊘−2.5 로 줄이고 앞쪽 2/3 안내점 Ⓐ 를 2 올린다.
        //    (P.146 ⑥·P.148 ⑥ 의 유일한 명명 안내점이 Ⓐ 이고, 올려야 ⑭ 뒤 중심 수정이 성립한다.)
        { id: "bunka-band-collar-O", symbol: "O", get label() { return t("note.collar-presets.name-band-collar-o"); }, page: 67, availability: "available", presetId: "bunka-band-collar-O", note: null },
        { id: "bunka-band-collar-P", symbol: "P", get label() { return t("note.collar-presets.note-17"); }, page: 67, availability: "available", presetId: "bunka-band-collar-P", note: null },
        // Q: 수평 꺾임선 밴드 + 앞 위 끝 칼라 끝(7·1.5·4.5 는 전부 꺾임선·Ⓒ 기준).
        { id: "bunka-band-collar-Q", symbol: "Q", get label() { return t("note.collar-presets.name-band-collar-q"); }, page: 68, availability: "available", presetId: "bunka-band-collar-Q", note: null },
        // R: 밴드 윗선을 경계로 위 칼라를 한 장으로 잇는다(외곽 뒤 구간 = 뒤 목둘레 ×).
        { id: "bunka-band-collar-R", symbol: "R", get label() { return t("note.collar-presets.name-band-collar-r"); }, page: 68, availability: "available", presetId: "bunka-band-collar-R", note: null }
      ] },
    // 플랫 칼라 family: S 는 P.69 도해 + P.149(T 제도 방법)의 공통 절차로 실행 가능.
    //   T(어깨선 3.5 겹침 + 뒤 중심 0.5 올림)는 이번 증분 범위 밖이라 참고 슬롯으로 둔다.
    { id: "flat-collar", order: 4, get label() { return t("note.collar-presets.name-flat-collar"); }, symbol: "S", page: 69, generator: "flat-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-flat-collar-S", symbol: "S", get label() { return t("note.collar-presets.note-18"); }, page: 69, availability: "available", presetId: "bunka-flat-collar-S", note: null },
        { id: "bunka-flat-collar-T", symbol: "T", get label() { return t("note.collar-presets.note-19"); }, page: 69, availability: "available", presetId: "bunka-flat-collar-T", note: null }
      ] },
    // 세일러 칼라 family: U·V·W 전부 P.70 도해 + P.150 제도 방법(하나의 생성기)으로 실행 가능.
    //   교재 본문: V = "칼라 폭을 조정하여 U와 같은 방식으로 제도한다" / W = "목둘레를 바꿔 U와 같이 제도한다".
    { id: "sailor-collar", order: 5, get label() { return t("note.collar-presets.name-sailor-collar"); }, symbol: "U", page: 70, generator: "sailor-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-sailor-collar-U", symbol: "U", get label() { return t("note.collar-presets.note-20"); }, page: 70, availability: "available", presetId: "bunka-sailor-collar-U", note: null },
        { id: "bunka-sailor-collar-V", symbol: "V", get label() { return t("note.collar-presets.note-21"); }, page: 70, availability: "available", presetId: "bunka-sailor-collar-V", note: null },
        { id: "bunka-sailor-collar-W", symbol: "W", get label() { return t("note.collar-presets.note-22"); }, page: 70, availability: "available", presetId: "bunka-sailor-collar-W", note: null }
      ] },
    // 보 칼라 family: X·Y·Z 전부 P.71 도해(하나의 제도 — 목둘레를 수평선에 올린 직사각형 한 장)로 실행 가능.
    //   교재 본문: Y·Z = "Ⓧ와 같이 제도한다" — 칼라 폭과 리본 길이 두 수치만 다르다.
    { id: "bow-collar", order: 6, get label() { return t("note.collar-presets.name-bow-collar"); }, symbol: "X", page: 71, generator: "bow-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-bow-collar-X", symbol: "X", get label() { return t("note.collar-presets.note-23"); }, page: 71, availability: "available", presetId: "bunka-bow-collar-X", note: null },
        { id: "bunka-bow-collar-Y", symbol: "Y", get label() { return t("note.collar-presets.note-24"); }, page: 71, availability: "available", presetId: "bunka-bow-collar-Y", note: null },
        { id: "bunka-bow-collar-Z", symbol: "Z", get label() { return t("note.collar-presets.note-25"); }, page: 71, availability: "available", presetId: "bunka-bow-collar-Z", note: null }
      ] },
    { id: "frill-collar", order: 7, get label() { return t("note.collar-presets.note-26"); }, symbol: "a", page: 72, generator: "frill-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-frill-collar-a", symbol: "a", get label() { return t("note.collar-presets.note-27"); }, page: 72, availability: "available", presetId: "bunka-frill-collar-a", note: null },
        { id: "bunka-frill-collar-b", symbol: "b", get label() { return t("note.collar-presets.note-28"); }, page: 72, availability: "available", presetId: "bunka-frill-collar-b", note: null },
        { id: "bunka-frill-collar-c", symbol: "c", get label() { return t("note.collar-presets.note-29"); }, page: 73, availability: "available", presetId: "bunka-frill-collar-c", note: null }
      ] },
    // 후드 family: d 는 P.74 도해 + P.151 전체 제도법으로 실행 가능.
    //   e·f·g 는 **d 의 수치 변형이 아니라 제도 구조가 다르다** — 참고 수치만 기록하고 실행하지 않는다.
    { id: "hood", order: 8, get label() { return t("note.collar-presets.name-hood"); }, symbol: "d", page: 74, generator: "hood-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-hood-d", symbol: "d", get label() { return t("note.collar-presets.note-30"); }, page: 74, availability: "available", presetId: "bunka-hood-d", note: null },
        hoodRefVariant("bunka-hood-e", "e", function () { return t("note.collar-presets.note-31"); }, 75,
          function () { return t("note.collar-presets.reference-hood-e"); }, function () { return t("note.collar-presets.blocked-hood-e"); }),
        hoodRefVariant("bunka-hood-f", "f", function () { return t("note.collar-presets.name-hood-f"); }, 76,
          function () { return t("note.collar-presets.reference-hood-f"); }, function () { return t("note.collar-presets.blocked-hood-f"); }),
        hoodRefVariant("bunka-hood-g", "g", function () { return t("note.collar-presets.name-hood-g"); }, 77,
          function () { return t("note.collar-presets.reference-hood-g"); }, function () { return t("note.collar-presets.blocked-hood-g"); })
      ] },
    // 테일러드 칼라 family: h·i 전부 P.78·79 도해 + P.152–153 제도 방법으로 실행 가능.
    //   교재가 "칼라 폭은 일정하게 두고 칼라 허리·누임 치수만 바꾼 2종류"라고 못박는다 — 하나의 생성기.
    { id: "tailored-collar", order: 9, get label() { return t("note.collar-presets.name-tailored-collar"); }, symbol: "h", page: 78, generator: "tailored-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-tailored-collar-h", symbol: "h", get label() { return t("note.collar-presets.name-tailored-collar-h"); }, page: 78, availability: "available", presetId: "bunka-tailored-collar-h", note: null },
        { id: "bunka-tailored-collar-i", symbol: "i", get label() { return t("note.collar-presets.note-32"); }, page: 79, availability: "available", presetId: "bunka-tailored-collar-i", note: null }
      ] },
    // 숄 칼라 family: j·k 전부 P.80·81 도해 + P.154–155 제도 방법으로 실행 가능.
    //   교재: "칼라 폭은 일정하게 두고 칼라 허리의 높이를 변경한 2종류" — 테일러드와 같은 구조.
    //   ★ 안단(겉 라펠 + 겉 위 칼라)은 앞 몸판을 포함하는 별도 조각이라 이번 범위 밖이다.
    { id: "shawl-collar", order: 10, get label() { return t("note.collar-presets.name-shawl-collar"); }, symbol: "j", page: 80, generator: "shawl-collar-v1", availability: "available", note: null,
      variants: [
        { id: "bunka-shawl-collar-j", symbol: "j", get label() { return t("note.collar-presets.note-33"); }, page: 80, availability: "available", presetId: "bunka-shawl-collar-j", note: null },
        { id: "bunka-shawl-collar-k", symbol: "k", get label() { return t("note.collar-presets.note-34"); }, page: 81, availability: "available", presetId: "bunka-shawl-collar-k", note: null }
      ] },
    // 하이넥 family: P.82 판독 완료(docs/book/P082.md · P156.md · P167.md). **자료 부족이 아니라 구조가 다르다** —
    //   머리말 그대로 "몸판에 이어서 재단하는 높은 칼라"라, 셋 다 칼라 조각을 만들지 않고 몸판 외곽선을 목 위로
    //   연장한다. 재개한다면 카라 단계가 아니라 **몸판 네크라인 단계**의 확장으로 설계해야 한다(별도 승인 후).
    { id: "high-neck", order: 11, get label() { return t("note.collar-presets.name-high-neck"); }, symbol: "l", page: 82, generator: null, availability: "pending-source",
      get note() { return t("note.collar-presets.label-1"); }, variants: [
        highNeckRefVariant("bunka-high-neck-l", "l", function () { return t("note.collar-presets.name-high-neck-l"); },
          function () { return t("note.collar-presets.reference-high-neck-l"); },
          function () { return t("note.collar-presets.blocked-high-neck-l"); }),
        highNeckRefVariant("bunka-high-neck-m", "m", function () { return t("note.collar-presets.name-high-neck-m"); },
          function () { return t("note.collar-presets.reference-high-neck-m"); },
          function () { return t("note.collar-presets.blocked-high-neck-m"); },
          156),
        highNeckRefVariant("bunka-high-neck-n", "n", function () { return t("note.collar-presets.name-high-neck-n"); },
          function () { return t("note.collar-presets.reference-high-neck-n"); },
          function () { return t("note.collar-presets.blocked-high-neck-n"); })
      ] }
  ];

  var RECORDS = [
    {
      id: "bunka-stand-collar-A",
      get label() { return t("note.collar-presets.record-stand-collar-a"); },
      get description() { return t("note.collar-presets.description-1"); },
      get source() { return t("note.collar-presets.source-1"); },
      type: "stand-collar", baseMethod: "bunka-stand-collar-A-P146-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "stand-collar",
      construction: { fitNeckSeam: false, baselineReductionCm: 0, guideRiseCm: 0 },
      standalone: { collarWidthCm: 3.5, frontRiseCm: 1, topSetbackCm: 0.5 }
    },
    {
      id: "bunka-stand-collar-B",
      get label() { return t("note.collar-presets.record-stand-collar-b"); },
      get description() { return t("note.collar-presets.description-2"); },
      get source() { return t("note.collar-presets.source-2"); },
      type: "stand-collar", baseMethod: "bunka-stand-collar-B-P146-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "stand-collar",
      construction: { fitNeckSeam: false, baselineReductionCm: 0, guideRiseCm: 0 },
      standalone: { collarWidthCm: 3.5, frontRiseCm: 0, topSetbackCm: 0.5 }
    },
    {
      id: "bunka-stand-collar-C",
      get label() { return t("note.collar-presets.record-stand-collar-c"); },
      get description() { return t("note.collar-presets.description-3"); },
      get source() { return t("note.collar-presets.source-3"); },
      type: "stand-collar", baseMethod: "bunka-stand-collar-C-P146-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "stand-collar",
      construction: { fitNeckSeam: true, baselineReductionCm: 0, guideRiseCm: 0 },
      standalone: { collarWidthCm: 3.5, frontRiseCm: 3, topSetbackCm: 0.5 }
    },
    {
      id: "bunka-stand-collar-D",
      get label() { return t("note.collar-presets.record-stand-collar-d"); },
      get description() { return t("note.collar-presets.description-4"); },
      get source() { return t("note.collar-presets.source-4"); },
      type: "stand-collar", baseMethod: "bunka-stand-collar-D-P146-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "stand-collar",
      construction: { fitNeckSeam: true, baselineReductionCm: 2.5, guideRiseCm: 2 },
      standalone: { collarWidthCm: 3.5, frontRiseCm: 8.5, topSetbackCm: 0.5 }
    },
    {
      id: "bunka-stand-collar-E",
      get label() { return t("note.collar-presets.record-stand-collar-e"); },
      get description() { return t("note.collar-presets.description-5"); },
      get source() { return t("note.collar-presets.source-5"); },
      type: "stand-collar", baseMethod: "bunka-stand-collar-E-P146-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "stand-collar",
      construction: { fitNeckSeam: false, baselineReductionCm: 0, guideRiseCm: 0, extendToFrontEdge: true },
      standalone: { collarWidthCm: 3.5, frontRiseCm: 0, topSetbackCm: 0.5 }
    },
    {
      id: "bunka-stand-collar-F",
      get label() { return t("note.collar-presets.record-stand-collar-f"); },
      get description() { return t("note.collar-presets.description-6"); },
      get source() { return t("note.collar-presets.source-6"); },
      type: "stand-collar", baseMethod: "bunka-stand-collar-F-P146-v1",
      neckline: { requiredType: "stand-f", enforcement: "metadata-only" }, familyId: "stand-collar",
      construction: { fitNeckSeam: false, baselineReductionCm: 0, guideRiseCm: 0,
        requiresNecklineProfile: "stand-f", slashSpreadCm: 0.2, slashCount: 3 },
      standalone: { collarWidthCm: 3, frontRiseCm: 0, topSetbackCm: 0 }
    },
    {
      id: "bunka-shirt-collar-M",
      get label() { return t("note.collar-presets.record-shirt-collar-m"); },
      get description() { return t("note.collar-presets.description-7"); },
      get source() { return t("note.collar-presets.source-7"); },
      type: "shirt-two-piece",
      baseMethod: "bunka-band-collar-P148-v1",
      // 몸판 셔츠 목선 전제(앞·뒤 SNP +1·앞 FNP 1 내림)는 몸판 네크라인 단계의 별도 프리셋이다.
      //   여기서는 기록만 한다 — 카라 적용이 bodiceResult 를 확인·변경하지 않는다.
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-with-band",   // catalog family(생성 구조) 연결. 값·키 순서·hash 와 무관한 메타.
      stand: { bandWidthCm: 3, frontRiseCm: 1, frontEndCm: 0.5 },
      body: { gapCm: 3, cbWidthCm: 4, frontProjectionCm: 1.5, pointDiagonalCm: 6, outerBowCm: 0 }
    },
    {
      // 교재 N(P.66) — M 과 같은 P.148 제도, 앞 중심 올림 3·간격 7·앞 수평 2.
      id: "bunka-band-collar-N", get label() { return t("note.collar-presets.record-band-collar-n"); }, get description() { return t("note.collar-presets.description-8"); },
      get source() { return t("note.collar-presets.source-8"); },
      type: "shirt-two-piece", baseMethod: "bunka-band-collar-P148-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shirt-collar-with-band",
      stand: { bandWidthCm: 3, frontRiseCm: 3, frontEndCm: 0.5 },
      body: { gapCm: 7, cbWidthCm: 4, frontProjectionCm: 2, pointDiagonalCm: 6, outerBowCm: 0 }
    },
    {
      // 교재 O(P.67) — 본문 "칼라 밴드는 앞 중심에서 올리는 치수가 많으므로 Ⓓ(P.61)와 같이
      //   수평선상에서 줄여둔다. 치수를 맞추는 방법은 Ⓝ과 같다."
      //   → 제도법은 M·N·P 와 같은 P.148 이고, 기초선에만 D(P.61) 방식 감산·안내점 올림을 더한다.
      //   construction 은 형상 옵션이며 stand 파라미터(밴드 폭·올림·앞 끝선)와 의미를 섞지 않는다.
      id: "bunka-band-collar-O", get label() { return t("note.collar-presets.record-band-collar-o"); }, get description() { return t("note.collar-presets.description-9"); },
      get source() { return t("note.collar-presets.source-9"); },
      type: "shirt-two-piece", baseMethod: "bunka-band-collar-P148-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shirt-collar-with-band",
      construction: { baselineReductionCm: 2.5, guideRiseCm: 2 },
      stand: { bandWidthCm: 3, frontRiseCm: 8.5, frontEndCm: 0.5 },
      body: { gapCm: 14, cbWidthCm: 4, frontProjectionCm: 4, pointDiagonalCm: 6, outerBowCm: 0 }
    },
    {
      // 교재 P(P.67) — 본문 "제도 방법은 N과 같다". 밴드 폭만 5.
      id: "bunka-band-collar-P", get label() { return t("note.collar-presets.record-band-collar-p"); }, get description() { return t("note.collar-presets.description-10"); },
      get source() { return t("note.collar-presets.source-10"); },
      type: "shirt-two-piece", baseMethod: "bunka-band-collar-P148-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shirt-collar-with-band",
      stand: { bandWidthCm: 5, frontRiseCm: 3, frontEndCm: 0.5 },
      body: { gapCm: 7, cbWidthCm: 4, frontProjectionCm: 2, pointDiagonalCm: 6, outerBowCm: 0 }
    },
    {
      // 교재 Q(P.68) 윙 칼라 — 본문 "몸판의 목둘레 치수를 토대로 칼라 밴드를 그리는데, 칼라 외곽의
      //   꺾임선은 수평으로 그린다. 이어서 앞 위 끝에, 칼라 끝부분만 제도한다."
      //   밴드는 P.148 골격(달림선 = ×+⊘ · 앞 끝선 0.5 는 M~P와 같은 연장량)이고 위 칼라는 없다.
      //   칼라 끝 세 수치는 전부 수평 꺾임선과 앞 위 끝 Ⓒ 기준: 밑변 7(뒤로) · 수평 후퇴 1.5 · 앞변 4.5.
      id: "bunka-band-collar-Q", get label() { return t("note.collar-presets.record-band-collar-q"); }, get description() { return t("note.collar-presets.description-11"); },
      get source() { return t("note.collar-presets.source-11"); },
      type: "shirt-wing-collar", baseMethod: "bunka-wing-collar-Q-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shirt-collar-with-band",
      stand: { bandWidthCm: 3, frontRiseCm: 1, frontEndCm: 0.5 },
      tip: { tipBaseCm: 7, tipSetbackCm: 1.5, tipEdgeCm: 4.5 }
    },
    {
      // 교재 R(P.68) — 본문 "칼라 밴드와 위 칼라를 1장으로 이어서 제도한다. 어깨부터 앞까지 칼라
      //   외곽 치수가 부족해지기 쉬워, 칼라 밴드 단추를 채우지 않고 입는 경우에 적합하다."
      //   밴드는 M·N·P 와 같은 P.148 골격이고, 밴드 윗선을 경계로 위 칼라가 한 장으로 이어진다.
      //   위 칼라: CB 3.5(수직) · 외곽 뒤 구간 = 뒤 목둘레 ×(수평·파생) · 앞 칼라 폭 6.5(Ⓒ에서 수직)
      //   · 외곽 앞 구간은 현에서 0.5 처진 완만한 곡선.
      id: "bunka-band-collar-R", get label() { return t("note.collar-presets.record-band-collar-r"); }, get description() { return t("note.collar-presets.description-12"); },
      get source() { return t("note.collar-presets.source-12"); },
      type: "shirt-band-one-piece", baseMethod: "bunka-band-collar-R-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shirt-collar-with-band",
      stand: { bandWidthCm: 3, frontRiseCm: 1, frontEndCm: 0.5 },
      upper: { upperWidthCm: 3.5, frontWidthCm: 6.5, outerBowCm: 0.5 }
    },
    {
      // 교재 S(P.69) — 본문 "앞뒤 각각의 몸판 목둘레선에 직접 칼라를 제도한다. 어깨를 맞대고 칼라를 베낀다."
      //   칼라 허리가 없는 플랫 칼라. 달림선 = 몸판 목둘레선 그대로(파생), 칼라 폭 5.5(뒤 중심·어깨),
      //   칼라 끝 = 앞 중심선에 평행한 안내선(4) 위에서 FNP 로부터 6.
      //   ★ 몸판 형상은 바꾸지 않는다 — 최종 bodice geometry 를 입력으로만 읽는다.
      id: "bunka-flat-collar-S", get label() { return t("note.collar-presets.record-flat-collar-s"); }, get description() { return t("note.collar-presets.description-13"); },
      get source() { return t("note.collar-presets.source-13"); },
      type: "flat-collar", baseMethod: "bunka-flat-collar-S-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "flat-collar",
      flat: { collarWidthCm: 5.5, frontEndFromFnpCm: 6, frontEndOffsetCm: 4 }
    },
    {
      // 교재 T(P.69 하단) — 본문 "앞뒤 몸판의 어깨선을 겹쳐서 베끼고, 칼라를 제도한다.
      //   뒤 중심선에서 몸판 위로 0.5cm 낸 뒤 앞 중심선으로 칼라 달림선을 (그리면) 몸판의 목둘레
      //   치수보다 전체가 약 0.5cm 짧아진다. 부족분을 칼라를 달 때 늘려 박으면 (작은 칼라 허리를
      //   예쁘게 세울 수 있다)."
      //   겹침 3.5 = 두 어깨 끝점 사이 거리(P.149 ③). 칼라 폭 5.5(뒤 중심·어깨), 칼라 끝 6·4.
      //   ★ 몸판 형상은 바꾸지 않는다 — 최종 bodice geometry 를 입력으로만 읽는다.
      id: "bunka-flat-collar-T", get label() { return t("note.collar-presets.record-flat-collar-t"); }, get description() { return t("note.collar-presets.description-14"); },
      get source() { return t("note.collar-presets.source-14"); },
      type: "flat-collar-overlap", baseMethod: "bunka-flat-collar-T-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "flat-collar",
      flatOverlap: { collarWidthCm: 5.5, cbRiseCm: 0.5, shoulderOverlapCm: 3.5, frontEndFromFnpCm: 6, frontEndOffsetCm: 4 }
    },
    {
      // 교재 U(P.70) — 본문 "목둘레는 FNP에서 12cm 내리고 칼라 폭은 어깨에서 10cm …
      //   플랫 칼라 T(P.69)와 같이 앞뒤 어깨선을 겹쳐서 베끼고, 칼라를 제도한다.
      //   칼라 외곽의 모양은 뒤에서 앞의 순서로 그린다."
      //   겹침 1.5 · 뒤 중심 올림 0.5 · 뒤 중심 폭 11 · 뒤 외곽 15.5(직각) · 어깨 폭 10 ·
      //   앞 외곽 휨 1.5 (P.150 제도 방법). V 목둘레(12·0.8)는 칼라 내부 파생.
      //   ★ 몸판 형상은 바꾸지 않는다 — 최종 bodice geometry 를 입력으로만 읽는다.
      id: "bunka-sailor-collar-U", get label() { return t("note.collar-presets.record-sailor-collar-u"); }, get description() { return t("note.collar-presets.description-15"); },
      get source() { return t("note.collar-presets.source-15"); },
      type: "sailor-collar", baseMethod: "bunka-sailor-collar-U-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "sailor-collar",
      sailor: { vDropCm: 12, vHollowCm: 0.8, shoulderOverlapCm: 1.5, cbRiseCm: 0.5,
        cbWidthCm: 11, backOuterCm: 15.5, shoulderWidthCm: 10, frontOuterBowCm: 1.5 }
    },
    {
      // 교재 V(P.70) — 본문 "칼라 폭이 좁은 세일러 칼라. 칼라 폭을 조정하여 Ⓤ와 같은 방식으로 제도한다.
      //   어깨의 칼라 폭을 좁게 하는 경우, 뒤 중심의 길이도 짧게 해야 균형이 맞는다. 반대로 칼라 폭을
      //   넓게 할 때는 뒤 중심도 마찬가지로 길게 한다." · 도해 설명 "칼라 허리와 목둘레는 Ⓤ와 같다."
      //   → 제도 절차(P.150)·각 치수의 시작점·끝점·방향은 U 와 **완전히 같고 수치만 다르다**:
      //   목둘레 12·휨 0.8·겹침 1.5·뒤 중심 올림 0.5 = U 동일 / 폭 계열만 축소
      //   (뒤 중심 11→9 · 뒤 외곽 15.5→13.5 · 어깨 폭 10→7 · 앞 외곽 휨 1.5→1).
      //   ★ 몸판 형상은 바꾸지 않는다 — 최종 bodice geometry 를 입력으로만 읽는다.
      id: "bunka-sailor-collar-V", get label() { return t("note.collar-presets.record-sailor-collar-v"); }, get description() { return t("note.collar-presets.description-16"); },
      get source() { return t("note.collar-presets.source-16"); },
      type: "sailor-collar", baseMethod: "bunka-sailor-collar-V-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "sailor-collar",
      sailor: { vDropCm: 12, vHollowCm: 0.8, shoulderOverlapCm: 1.5, cbRiseCm: 0.5,
        cbWidthCm: 9, backOuterCm: 13.5, shoulderWidthCm: 7, frontOuterBowCm: 1 }
    },
    {
      // 교재 W(P.70) — 본문 "앞 목둘레 V넥을 깊게 한 디자인. 목둘레를 바꿔 Ⓤ와 같이 제도한다."
      //   도해 설명 "V넥이 깊고 앞 칼라 외곽은 직선적이다."
      //   → 제도 절차(P.150)·기준점은 U 와 같고, **목둘레와 앞 외곽 휨만** 다르다:
      //   FNP 내림 12→22 · V선 휨 0.8→0.3 · 앞 외곽 휨 1.5→0.7 / 폭 계열(11·15.5·10)·겹침 1.5·올림 0.5 = U 동일.
      //   ★ 몸판 형상은 바꾸지 않는다 — V 목둘레는 칼라 안에서만 파생한다.
      id: "bunka-sailor-collar-W", get label() { return t("note.collar-presets.record-sailor-collar-w"); }, get description() { return t("note.collar-presets.description-17"); },
      get source() { return t("note.collar-presets.source-17"); },
      type: "sailor-collar", baseMethod: "bunka-sailor-collar-W-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "sailor-collar",
      sailor: { vDropCm: 22, vHollowCm: 0.3, shoulderOverlapCm: 1.5, cbRiseCm: 0.5,
        cbWidthCm: 11, backOuterCm: 15.5, shoulderWidthCm: 10, frontOuterBowCm: 0.7 }
    },
    {
      // 교재 X(P.71) 보 칼라 — 본문 "앞 몸판의 칼라 달림 끝은 리본 매듭이 예쁘게 자리 잡도록 앞 중심에서
      //   떨어진 위치에 정한다. 목둘레 치수를 수평선상에 두고 제도한다. 칼라 달림 끝부터 리본의 길이는 45cm."
      //   도해: 직사각형 한 장(왼쪽 변 = 뒤 중심) · 아래 변 = (×+⊠)+45 · 칼라 폭 3.
      //   ⊠ = SNP→칼라 달림 끝, 3 = 칼라 달림 끝→앞 중심(둘 다 목둘레선을 따라 잰 값).
      id: "bunka-bow-collar-X", get label() { return t("note.collar-presets.record-bow-collar-x"); }, get description() { return t("note.collar-presets.description-18"); },
      get source() { return t("note.collar-presets.source-18"); },
      type: "bow-collar", baseMethod: "bunka-bow-collar-X-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "bow-collar",
      bow: { collarWidthCm: 3, ribbonLengthCm: 45, attachEndFromCfCm: 3 }
    },
    {
      // 교재 Y(P.71) — 본문 "칼라 폭 7cm. Ⓧ와 같이 제도한다. 칼라 달림 끝부터 리본의 길이는 60cm."
      id: "bunka-bow-collar-Y", get label() { return t("note.collar-presets.record-bow-collar-y"); }, get description() { return t("note.collar-presets.description-19"); },
      get source() { return t("note.collar-presets.source-19"); },
      type: "bow-collar", baseMethod: "bunka-bow-collar-Y-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "bow-collar",
      bow: { collarWidthCm: 7, ribbonLengthCm: 60, attachEndFromCfCm: 3 }
    },
    {
      // 교재 Z(P.71) — 본문 "칼라 폭 15cm. Ⓧ와 같이 제도한다. 칼라 달림 끝부터 리본의 길이는 75cm."
      id: "bunka-bow-collar-Z", get label() { return t("note.collar-presets.record-bow-collar-z"); }, get description() { return t("note.collar-presets.description-20"); },
      get source() { return t("note.collar-presets.source-20"); },
      type: "bow-collar", baseMethod: "bunka-bow-collar-Z-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "bow-collar",
      bow: { collarWidthCm: 15, ribbonLengthCm: 75, attachEndFromCfCm: 3 }
    },
    {
      id: "bunka-frill-collar-a", get label() { return t("note.collar-presets.record-frill-collar-a"); }, get description() { return t("note.collar-presets.description-21"); },
      get source() { return t("note.collar-presets.source-21"); }, type: "frill-collar", baseMethod: "bunka-frill-collar-a-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "frill-collar",
      frill: { styleCode: 0, collarWidthCm: 8, gatherRatio: 2, vDropCm: 0, vHollowCm: 0, spreadCount: 0, spreadEachCm: 0 }
    },
    {
      id: "bunka-frill-collar-b", get label() { return t("note.collar-presets.record-frill-collar-b"); }, get description() { return t("note.collar-presets.description-22"); },
      get source() { return t("note.collar-presets.source-22"); }, type: "frill-collar", baseMethod: "bunka-frill-collar-b-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "frill-collar",
      frill: { styleCode: 1, collarWidthCm: 8, gatherRatio: 1, vDropCm: 0, vHollowCm: 0, spreadCount: 6, spreadEachCm: 3 }
    },
    {
      id: "bunka-frill-collar-c", get label() { return t("note.collar-presets.record-frill-collar-c"); }, get description() { return t("note.collar-presets.description-23"); },
      get source() { return t("note.collar-presets.source-23"); }, type: "frill-collar", baseMethod: "bunka-frill-collar-c-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "frill-collar",
      frill: { styleCode: 2, collarWidthCm: 8, gatherRatio: 1, vDropCm: 22, vHollowCm: 1, spreadCount: 10, spreadEachCm: 3 }
    },
    {
      // 교재 d(P.74) 후드 — 본문 "앞 몸판 중심의 목둘레에서 위로 후드 길이를 잡고, 거기서 뒤로 후드 폭을
      //   잡는다. 다음에 앞뒤 몸판의 목둘레와 같은 치수가 되도록 후드 달림선을 그린다. 뒤 중심선의
      //   곡선을 그리면 완성." 제도 방법 P.151 전체가 d 기준이다.
      //   ※ 교재 괄호 치수는 **후드 치수 39 · 머리 둘레 56** 인 경우 — 폭 25 = 56/2−3, 길이 44 = 39+5.
      //   윗변 직선 8 · 뒤 위 모서리 6.5 · SNP 반원 4 는 P.151 도해 표기.
      id: "bunka-hood-d", get label() { return t("note.collar-presets.record-hood-d"); }, get description() { return t("note.collar-presets.description-24"); },
      get source() { return t("note.collar-presets.source-24"); },
      type: "hood", baseMethod: "bunka-hood-d-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "hood",
      hood: { styleCode: 0, headCircumferenceCm: 56, hoodMeasureCm: 39, widthOffsetCm: -3, lengthOffsetCm: 5,
        topStraightCm: 8, cornerCurveCm: 6.5, snpRadiusCm: 4 }
    },
    {
      // 교재 h(P.78) 테일러드 칼라 — 본문 "테일러드 칼라의 기본형. 몸판의 목둘레, 라펠, 위 칼라의 순으로
      //   제도한다. 꺾임 끝은 BL과 WL 사이를 2등분한 위치로. 칼라 폭은 뒤에서 4cm, 라펠에서 8cm,
      //   각진 부분은 3cm, 누임 치수(★)는 2.5cm로 설정한다."
      //   목둘레 이동량 1 · 앞 목둘레선 2 · 앞 중심 올림 1 · 라펠 외형 0.5 는 P.152 도해 표기.
      //   1-❸ 표기 2.3 = 칼라 허리 3 − 어깨선 연장 0.7 (엔진이 파생 — 레코드 수치 아님).
      id: "bunka-tailored-collar-h", get label() { return t("note.collar-presets.record-tailored-collar-h"); }, get description() { return t("note.collar-presets.description-25"); },
      get source() { return t("note.collar-presets.source-25"); },
      type: "tailored-collar", baseMethod: "bunka-tailored-collar-h-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "tailored-collar",
      tailored: { collarStandCm: 3, collarWidthCm: 4, lapelWidthCm: 8, layDownCm: 2.5, neckShiftCm: 1,
        tipRadiusCm: 3, lapelBowCm: 0.5, frontNeckCm: 2, frontRiseCm: 1 }
    },
    {
      // 교재 i(P.79) — 본문 "Ⓗ와 같이 제도한다. **칼라 허리를 낮게 설정하면 칼라 외곽의 치수가 많이
      //   필요하다. 그 치수를 확보하기 위해 누임 치수를 6cm로 늘려서** 칼라를 그린다."
      //   즉 허리 1 과 누임 6 은 짝이다. 목둘레 이동량만 0.6 으로 함께 바뀐다.
      id: "bunka-tailored-collar-i", get label() { return t("note.collar-presets.record-tailored-collar-i"); }, get description() { return t("note.collar-presets.description-26"); },
      get source() { return t("note.collar-presets.source-26"); },
      type: "tailored-collar", baseMethod: "bunka-tailored-collar-i-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "tailored-collar",
      tailored: { collarStandCm: 1, collarWidthCm: 4, lapelWidthCm: 8, layDownCm: 6, neckShiftCm: 0.6,
        tipRadiusCm: 3, lapelBowCm: 0.5, frontNeckCm: 2, frontRiseCm: 1 }
    },
    {
      // 교재 j(P.80) 숄 칼라 — 본문 "숄 칼라의 기본형. 몸판의 목둘레, 라펠, 위 칼라의 순으로 제도한다.
      //   꺾임 끝은 BL과 WL 사이를 2등분한 위치로, 칼라 폭은 뒤에서 4cm, 라펠에서 6cm,
      //   누임 치수(★)는 2.5cm로 설정."  테일러드 h 와 라펠 폭(8→6)·깃아귀 유무만 다르다.
      id: "bunka-shawl-collar-j", get label() { return t("note.collar-presets.record-shawl-collar-j"); }, get description() { return t("note.collar-presets.description-27"); },
      get source() { return t("note.collar-presets.source-27"); },
      type: "shawl-collar", baseMethod: "bunka-shawl-collar-j-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shawl-collar",
      shawl: { collarStandCm: 3, collarWidthCm: 4, lapelWidthCm: 6, layDownCm: 2.5, neckShiftCm: 1,
        frontNeckCm: 2, frontRiseCm: 1 }
    },
    {
      // 교재 k(P.81) — 본문 "Ⓙ와 같이 제도한다. 칼라 허리를 낮게 설정하면 칼라 외곽의 치수가 많이
      //   필요하다. 이 치수를 확보하기 위해 누임 치수를 6cm로 늘려서 칼라를 그린다."(테일러드 i 와 같은 인과)
      id: "bunka-shawl-collar-k", get label() { return t("note.collar-presets.record-shawl-collar-k"); }, get description() { return t("note.collar-presets.description-28"); },
      get source() { return t("note.collar-presets.source-28"); },
      type: "shawl-collar", baseMethod: "bunka-shawl-collar-k-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" }, familyId: "shawl-collar",
      shawl: { collarStandCm: 1, collarWidthCm: 4, lapelWidthCm: 6, layDownCm: 6, neckShiftCm: 0.6,
        frontNeckCm: 2, frontRiseCm: 1 }
    },
    {
      // 한 장 셔츠 칼라(family 2) 교재 G형. 아래 수치가 **유일한 출처**다(catalog 의 참고값과 중복 금지).
      //   제도 절차는 교재 P.147, 예시 도면은 P.63. 곡선 정리 규칙은 designCollar.ONE_PIECE_METHOD.
      id: "bunka-shirt-collar-G",
      get label() { return t("note.collar-presets.record-shirt-collar-g"); },
      get description() { return t("note.collar-presets.description-29"); },
      get source() { return t("note.collar-presets.source-29"); },
      type: "shirt-one-piece",
      baseMethod: "bunka-shirt-collar-G-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-one-piece",
      onePiece: { riseCm: 2.5, backCollarWidthCm: 3.5, collarStandCm: 3, frontCollarWidthCm: 6.5, tipProjectionCm: 3, attachCurveCm: 0.2 }
    },
    {
      // 교재 H(P.63) — G 와 같은 P.147 제도. 칼라 허리 1·올림 8·앞끝 4.5·달림선 곡률 0.3.
      //   교재 본문: 허리를 낮추면 뒤 칼라가 덜 서므로 외곽 길이를 확보하기 위해 올림 치수를 크게 한다.
      id: "bunka-shirt-collar-H",
      get label() { return t("note.collar-presets.record-shirt-collar-h"); },
      get description() { return t("note.collar-presets.description-30"); },
      get source() { return t("note.collar-presets.source-30"); },
      type: "shirt-one-piece",
      baseMethod: "bunka-shirt-collar-H-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-one-piece",
      onePiece: { riseCm: 8, backCollarWidthCm: 3.5, collarStandCm: 1, frontCollarWidthCm: 6.5, tipProjectionCm: 4.5, attachCurveCm: 0.3 }
    },
    {
      // 교재 I(P.64) — G/H 와 같은 P.147 제도. 칼라 허리 2·올림 4.5·앞끝 3.5·달림선 곡률 0.3.
      //   교재 본문: 칼라 허리가 낮은 셔츠 칼라로, 꺾임 각도와 어깨에 눕는 정도가 G/H의 중간이다.
      id: "bunka-shirt-collar-I",
      get label() { return t("note.collar-presets.record-shirt-collar-i"); },
      get description() { return t("note.collar-presets.description-31"); },
      get source() { return t("note.collar-presets.source-31"); },
      type: "shirt-one-piece",
      baseMethod: "bunka-shirt-collar-I-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-one-piece",
      onePiece: { riseCm: 4.5, backCollarWidthCm: 3.5, collarStandCm: 2, frontCollarWidthCm: 6.5, tipProjectionCm: 3.5, attachCurveCm: 0.3 }
    },
    {
      // 교재 J(P.64) — G와 같은 P.147 제도. 칼라 허리 4·올림 1·앞끝 2.5.
      //   달림선은 직선에 가까운 완만한 곡선이라고 설명하지만 별도 곡률 수치는 표기하지 않는다.
      //   attachCurveCm:0 은 "교재 수치 0cm"가 아니라 별도 볼록 오프셋을 주지 않는 구현 관례다.
      id: "bunka-shirt-collar-J",
      get label() { return t("note.collar-presets.record-shirt-collar-j"); },
      get description() { return t("note.collar-presets.description-32"); },
      get source() { return t("note.collar-presets.source-32"); },
      type: "shirt-one-piece",
      baseMethod: "bunka-shirt-collar-J-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-one-piece",
      onePiece: { riseCm: 1, backCollarWidthCm: 3.5, collarStandCm: 4, frontCollarWidthCm: 6.5, tipProjectionCm: 2.5, attachCurveCm: 0 }
    },
    {
      // 교재 K(P.65) — I와 같은 P.147 치수에서 앞 달림선 곡률만 반대로 0.6cm 둔다.
      //   방향은 signed 값에 숨기지 않고 attachCurveDirection 으로 보존한다.
      id: "bunka-shirt-collar-K",
      get label() { return t("note.collar-presets.record-shirt-collar-k"); },
      get description() { return t("note.collar-presets.description-33"); },
      get source() { return t("note.collar-presets.source-33"); },
      type: "shirt-one-piece",
      baseMethod: "bunka-shirt-collar-K-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-one-piece",
      onePiece: { riseCm: 4.5, backCollarWidthCm: 3.5, collarStandCm: 2, frontCollarWidthCm: 6.5, tipProjectionCm: 3.5, attachCurveCm: 0.6, attachCurveDirection: "reversed" }
    },
    {
      // 교재 L(P.65) — "꺾임선을 앞 중심에서 떨어뜨린다"(오픈 칼라). G~K 와 같은 family 2 지만
      //   **몸판 연동 제도**라 생성 계약이 다르다(designCollar.computeOpenCollar):
      //   교재 본문 "몸판의 목둘레와 앞 꺾임선을 그린 뒤 이 치수를 토대로 제도한다".
      //   · 몸판: 앞목점에서 목둘레 곡선을 따라 4cm 뒤 = 꺾임선 윗 끝 / 앞목점에서 직선 8cm = 꺾임 끝(여밈 끝선 위).
      //   · 칼라: CB 허리 3 + 뒤 폭 3.5, 앞 끝은 기초선 위 1, 앞 끝에서 4cm 직선, 외곽은 수평 직선.
      //   · 길이 책임: 달림선 실측 = ×+⊘(기초선 길이·꺾임점 들림은 파생값).
      id: "bunka-shirt-collar-L",
      get label() { return t("note.collar-presets.record-shirt-collar-l"); },
      get description() { return t("note.collar-presets.description-34"); },
      get source() { return t("note.collar-presets.source-34"); },
      type: "shirt-open-collar",
      baseMethod: "bunka-open-collar-L-v1",
      neckline: { requiredType: "shirt", enforcement: "metadata-only" },
      familyId: "shirt-collar-one-piece",
      openCollar: { backCollarWidthCm: 3.5, collarStandCm: 3, frontEndRiseCm: 1, frontStraightCm: 4, breakPointDistanceCm: 8 }
    }
  ];

  function clone(v) { return JSON.parse(JSON.stringify(v)); }

  // 글자 칸은 getter(get label() { return t("키"); })라 읽을 때마다 지금 언어로 만든다(2026-12-01 i18n 3-3b).
  //   목록을 만들 때 쓰는 복사는 getter 를 값으로 굳히지 않고 그대로 옮긴다(그 밖은 깊은 복사).
  function cloneLive(v) {
    if (Array.isArray(v)) return v.map(cloneLive);
    if (v === null || typeof v !== "object") return v;
    var o = {};
    Object.keys(v).forEach(function (k) {
      var d = Object.getOwnPropertyDescriptor(v, k);
      if (d.get) Object.defineProperty(o, k, { get: d.get, enumerable: true, configurable: true });
      else if (d.value !== undefined) o[k] = cloneLive(d.value);
    });
    return o;
  }
  function deepFreeze(o) {
    if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); Object.keys(o).forEach(function (k) { deepFreeze(o[k]); }); }
    return o;
  }
  function fail(reason, detail) { var e = new Error("collar-preset: " + reason + (detail ? " (" + detail + ")" : "")); e.reason = reason; e.detail = detail; throw e; }
  function isStr(v) { return typeof v === "string" && v.length > 0; }

  function validateSection(sec, fields, name, id) {
    if (!sec || typeof sec !== "object") fail("missing-section", id + "." + name);
    var keys = Object.keys(sec), want = fields.map(function (f) { return f.key; });
    if (keys.length !== want.length || keys.some(function (k, i) { return k !== want[i]; })) fail("bad-section-keys", id + "." + name);
    fields.forEach(function (f) {
      var v = sec[f.key];
      if (typeof v !== "number" || !isFinite(v)) fail("invalid-number", id + "." + name + "." + f.key);
      if (f.min !== undefined && (f.minExclusive ? v <= f.min : v < f.min)) fail("out-of-range", id + "." + name + "." + f.key);
    });
  }
  function validateOnePiece(sec, id) {
    if (!sec || typeof sec !== "object") fail("missing-section", id + ".onePiece");
    var keys = Object.keys(sec), want = ONE_PIECE_FIELDS.map(function (f) { return f.key; });
    var hasDir = keys.length === want.length + 1 && keys[keys.length - 1] === "attachCurveDirection";
    if (!(keys.length === want.length || hasDir) || want.some(function (k, i) { return keys[i] !== k; })) fail("bad-section-keys", id + ".onePiece");
    ONE_PIECE_FIELDS.forEach(function (f) {
      var v = sec[f.key];
      if (typeof v !== "number" || !isFinite(v)) fail("invalid-number", id + ".onePiece." + f.key);
      if (f.min !== undefined && (f.minExclusive ? v <= f.min : v < f.min)) fail("out-of-range", id + ".onePiece." + f.key);
    });
    if (hasDir && !CURVE_DIR[sec.attachCurveDirection]) fail("invalid-curve-direction", id + ".onePiece.attachCurveDirection");
  }
  // 한 레코드 검증(순수). 실패 시 throw(reason 포함).
  var RECORD_TYPES = { "shirt-two-piece": 1, "shirt-one-piece": 1, "shirt-open-collar": 1, "shirt-wing-collar": 1, "shirt-band-one-piece": 1, "flat-collar": 1, "flat-collar-overlap": 1, "sailor-collar": 1, "bow-collar": 1, "frill-collar": 1, "hood": 1, "tailored-collar": 1, "shawl-collar": 1, "stand-collar": 1 };
  function validateRecord(r) {
    if (!r || typeof r !== "object") fail("invalid-record");
    ["id", "label", "description", "source", "type", "baseMethod", "familyId"].forEach(function (k) { if (!isStr(r[k])) fail("missing-field", (r.id || "?") + "." + k); });
    if (!RECORD_TYPES[r.type]) fail("unknown-record-type", r.id);
    if (!r.neckline || !isStr(r.neckline.requiredType) || r.neckline.enforcement !== "metadata-only") fail("invalid-neckline", r.id);
    if (r.type === "shirt-one-piece") {
      // 한 장 칼라: 밴드/본체 섹션을 쓰지 않는다(M 전용 의미를 빌려오지 않음).
      ["stand", "body", "openCollar", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateOnePiece(r.onePiece, r.id);
      if (!(r.onePiece.frontCollarWidthCm > r.onePiece.tipProjectionCm)) fail("out-of-range", r.id + ".onePiece.frontCollarWidthCm");   // 엔진 계약: 앞 폭 > 칼라 끝(수평)
      return true;
    }
    if (r.type === "sailor-collar") {
      // 세일러 칼라: sailor 섹션 하나뿐. 다른 family 섹션을 빌려오지 않는다.
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "flatOverlap", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.sailor, SAILOR_COLLAR_FIELDS, "sailor", r.id);
      return true;
    }
    if (r.type === "bow-collar") {
      // 보 칼라: bow 섹션 하나뿐. 밴드·위 칼라·플랫·세일러 섹션을 빌려오지 않는다.
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "flatOverlap", "sailor", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.bow, BOW_COLLAR_FIELDS, "bow", r.id);
      return true;
    }
    if (r.type === "frill-collar") {
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.frill, FRILL_COLLAR_FIELDS, "frill", r.id);
      if (!(r.frill.styleCode === 0 || r.frill.styleCode === 1 || r.frill.styleCode === 2)) fail("out-of-range", r.id + ".frill.styleCode");
      return true;
    }
    if (r.type === "hood") {
      // 후드: hood 섹션 하나뿐. 다른 family 섹션을 빌려오지 않는다.
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "frill", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.hood, HOOD_FIELDS, "hood", r.id);
      if (r.hood.styleCode !== 0) fail("out-of-range", r.id + ".hood.styleCode");   // 현재 실행 가능한 도해는 d 뿐
      if (!(r.hood.headCircumferenceCm / 2 + r.hood.widthOffsetCm > 0)) fail("out-of-range", r.id + ".hood.widthOffsetCm");
      if (!(r.hood.hoodMeasureCm + r.hood.lengthOffsetCm > 0)) fail("out-of-range", r.id + ".hood.lengthOffsetCm");
      if (!(r.hood.topStraightCm < r.hood.headCircumferenceCm / 2 + r.hood.widthOffsetCm)) fail("out-of-range", r.id + ".hood.topStraightCm");
      return true;
    }
    if (r.type === "tailored-collar") {
      // 테일러드 칼라: tailored 섹션 하나뿐.
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "frill", "hood", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.tailored, TAILORED_FIELDS, "tailored", r.id);
      // 엔진 계약: 1-❸(칼라 허리 − 어깨선 연장 0.7) > 0
      if (!(r.tailored.collarStandCm > 0.7)) fail("out-of-range", r.id + ".tailored.collarStandCm");
      return true;
    }
    if (r.type === "shawl-collar") {
      // 숄 칼라: shawl 섹션 하나뿐. 테일러드의 tailored 섹션(깃아귀 수치 포함)을 빌려오지 않는다.
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "frill", "hood", "tailored"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.shawl, SHAWL_FIELDS, "shawl", r.id);
      if (!(r.shawl.collarStandCm > 0.7)) fail("out-of-range", r.id + ".shawl.collarStandCm");   // 1-❸ > 0
      return true;
    }
    if (r.type === "flat-collar-overlap") {
      // 플랫 칼라 T: flatOverlap 섹션 하나뿐(S 의 flat 과도 섞지 않는다).
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flat", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.flatOverlap, FLAT_COLLAR_T_FIELDS, "flatOverlap", r.id);
      if (!(r.flatOverlap.frontEndFromFnpCm > r.flatOverlap.frontEndOffsetCm)) fail("out-of-range", r.id + ".flatOverlap.frontEndFromFnpCm");
      return true;
    }
    if (r.type === "flat-collar") {
      // 플랫 칼라: flat 섹션 하나뿐. 밴드(stand)·위 칼라(body/upper)·한 장·오픈·끝 섹션을 빌려오지 않는다.
      ["stand", "body", "onePiece", "openCollar", "standalone", "construction", "tip", "upper", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.flat, FLAT_COLLAR_FIELDS, "flat", r.id);
      if (!(r.flat.frontEndFromFnpCm > r.flat.frontEndOffsetCm)) fail("out-of-range", r.id + ".flat.frontEndFromFnpCm");   // 안내선까지 닿아야 한다
      return true;
    }
    if (r.type === "shirt-band-one-piece") {
      // 밴드+위 칼라 한 장: 밴드(stand) + 위 칼라(upper). 2피스 body·칼라 끝 tip 을 빌려오지 않는다.
      ["body", "onePiece", "openCollar", "standalone", "construction", "tip", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.stand, STAND_FIELDS, "stand", r.id);
      validateSection(r.upper, UPPER_ONE_PIECE_FIELDS, "upper", r.id);
      return true;
    }
    if (r.type === "shirt-wing-collar") {
      // 윙 칼라: 밴드(stand) + 칼라 끝(tip). 위 칼라(body)·한 장·오픈 섹션을 빌려오지 않는다.
      ["body", "onePiece", "openCollar", "standalone", "construction", "upper", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.stand, STAND_FIELDS, "stand", r.id);
      validateSection(r.tip, WING_TIP_FIELDS, "tip", r.id);
      if (!(r.tip.tipEdgeCm > r.tip.tipSetbackCm)) fail("out-of-range", r.id + ".tip.tipEdgeCm");     // 파생 세로 성분 > 0
      if (!(r.tip.tipBaseCm > r.tip.tipSetbackCm)) fail("out-of-range", r.id + ".tip.tipBaseCm");     // 뒤 제도점이 꼭짓점보다 뒤
      if (!(r.stand.bandWidthCm > r.stand.frontRiseCm)) fail("out-of-range", r.id + ".stand.bandWidthCm");   // 수평 꺾임선 계약
      return true;
    }
    if (r.type === "shirt-open-collar") {
      // 오픈 칼라: 밴드/본체/한 장 섹션을 쓰지 않는다(각 제도의 의미를 빌려오지 않음).
      ["stand", "body", "onePiece", "standalone", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      validateSection(r.openCollar, OPEN_COLLAR_FIELDS, "openCollar", r.id);
      if (!(r.openCollar.frontEndRiseCm < r.openCollar.collarStandCm + r.openCollar.backCollarWidthCm)) fail("out-of-range", r.id + ".openCollar.frontEndRiseCm");   // 엔진 계약: 앞 끝선 길이 > 0
      return true;
    }
    if (r.type === "stand-collar") {
      ["stand", "body", "onePiece", "openCollar", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
      var c = r.construction;
      if (!c || typeof c.fitNeckSeam !== "boolean" || typeof c.baselineReductionCm !== "number" || !isFinite(c.baselineReductionCm) || c.baselineReductionCm < 0 ||
        typeof c.guideRiseCm !== "number" || !isFinite(c.guideRiseCm) || c.guideRiseCm < 0 ||
        (c.extendToFrontEdge !== undefined && typeof c.extendToFrontEdge !== "boolean") ||
        (c.requiresNecklineProfile !== undefined && c.requiresNecklineProfile !== "stand-f") ||
        (c.slashSpreadCm !== undefined && (typeof c.slashSpreadCm !== "number" || !isFinite(c.slashSpreadCm) || c.slashSpreadCm <= 0)) ||
        (c.slashCount !== undefined && (!Number.isInteger(c.slashCount) || c.slashCount <= 0))) fail("invalid-construction", r.id);
      validateSection(r.standalone, STANDALONE_FIELDS, "standalone", r.id);
      return true;
    }
    ["onePiece", "openCollar", "standalone", "tip", "upper", "flat", "flatOverlap", "sailor", "bow", "hood", "tailored", "shawl"].forEach(function (k) { if (k in r) fail("mixed-record-sections", r.id + "." + k); });
    // 선택적 형상 옵션(교재 O = D 방식 기초선 감산·안내점 올림). 없으면 기존 M·N·P 와 완전히 동일한 제도다.
    if ("construction" in r) {
      var bc = r.construction;
      if (!bc || typeof bc !== "object" || Array.isArray(bc)) fail("invalid-construction", r.id);
      var bk = Object.keys(bc);
      if (bk.length !== 2 || bk[0] !== "baselineReductionCm" || bk[1] !== "guideRiseCm") fail("invalid-construction", r.id);
      if (typeof bc.baselineReductionCm !== "number" || !isFinite(bc.baselineReductionCm) || bc.baselineReductionCm < 0
        || typeof bc.guideRiseCm !== "number" || !isFinite(bc.guideRiseCm) || bc.guideRiseCm < 0) fail("invalid-construction", r.id);
    }
    validateSection(r.stand, STAND_FIELDS, "stand", r.id);
    validateSection(r.body, BODY_FIELDS, "body", r.id);
    if (!(r.body.pointDiagonalCm > r.body.frontProjectionCm)) fail("out-of-range", r.id + ".body.pointDiagonalCm");   // 엔진 계약: 사선 > 돌출
    return true;
  }
  // 레코드 배열 → 동결 registry(순수). 중복 id·빈 목록은 throw.
  function buildRegistry(records) {
    if (!Array.isArray(records) || records.length === 0) fail("empty-registry");
    var seen = {};
    records.forEach(function (r) { validateRecord(r); if (seen[r.id]) fail("duplicate-id", r.id); seen[r.id] = true; });
    var list = deepFreeze(cloneLive(records));
    var byId = {}; list.forEach(function (r) { byId[r.id] = r; });
    return { list: list, byId: Object.freeze(byId) };
  }

  // ── catalog 검증·구성(순수) ── 교재 순서 1..N 연속·고유, 표식·페이지 필수, id 전역 고유(family/variant),
  //   available variant 만 실제 레코드를 가리키고, pending 은 presetId null·형상/수치 키 없음.
  var AVAIL = { available: 1, "pending-source": 1 };
  var SHAPE_KEYS = ["stand", "body", "parameters", "geometry"];
  var REFERENCE_KEYS = REFERENCE_FIELDS.map(function (f) { return f.key; }).concat(["attachCurveDirection"]);
  var CURVE_DIR = { "as-drawn": 1, reversed: 1 };
  // variant 참고 도면 수치: 알려진 키만, 값은 유한 숫자 또는 null(도면에 표기 없음). 형상·실행 데이터 금지.
  function validateVariantReference(v) {
    var ref = v.reference;
    if (ref === undefined) return;
    if (!ref || typeof ref !== "object" || Array.isArray(ref)) fail("invalid-reference", v.id);
    Object.keys(ref).forEach(function (k) {
      if (REFERENCE_KEYS.indexOf(k) < 0) fail("unknown-reference-key", v.id + "." + k);
      var val = ref[k];
      if (k === "attachCurveDirection") { if (!(val === null || CURVE_DIR[val])) fail("invalid-reference", v.id + "." + k); return; }
      if (!(val === null || (typeof val === "number" && isFinite(val) && val > 0))) fail("invalid-reference", v.id + "." + k);
    });
    if (typeof v.requiresMethodPage !== "number" || v.requiresMethodPage <= 0) fail("reference-without-method-page", v.id);
    if (v.availability !== "pending-source") fail("reference-on-available-variant", v.id);   // 참고값은 실행값이 아니다
  }
  // family 참고 메모: 문자열·유한 숫자·숫자 배열만(형상 키 금지).
  function validateFamilyReference(f) {
    var ref = f.reference;
    if (ref === undefined) return;
    if (!ref || typeof ref !== "object" || Array.isArray(ref)) fail("invalid-reference", f.id);
    Object.keys(ref).forEach(function (k) {
      if (SHAPE_KEYS.indexOf(k) >= 0) fail("invalid-reference", f.id + "." + k);
      var val = ref[k];
      var okVal = isStr(val) || (typeof val === "number" && isFinite(val))
        || (Array.isArray(val) && val.length > 0 && val.every(function (n) { return typeof n === "number" && isFinite(n); }));
      if (!okVal) fail("invalid-reference", f.id + "." + k);
    });
  }
  function validateFamily(f, presetIds, seenId, expectOrder) {
    if (!f || typeof f !== "object") fail("invalid-family");
    ["id", "label", "symbol"].forEach(function (k) { if (!isStr(f[k])) fail("missing-field", (f.id || "?") + "." + k); });
    if (f.order !== expectOrder) fail("bad-book-order", f.id);
    if (typeof f.page !== "number" || !isFinite(f.page) || f.page <= 0 || f.page !== Math.round(f.page)) fail("invalid-page", f.id);
    if (!AVAIL[f.availability]) fail("invalid-availability", f.id);
    if (f.availability === "available" ? !isStr(f.generator) : f.generator !== null) fail("invalid-generator", f.id);
    if (seenId[f.id]) fail("duplicate-id", f.id); seenId[f.id] = true;
    if (!Array.isArray(f.variants)) fail("invalid-variants", f.id);
    validateFamilyReference(f);
    var anyAvail = false;
    f.variants.forEach(function (v) {
      if (!v || !isStr(v.id) || !isStr(v.label) || !isStr(v.symbol)) fail("missing-field", f.id + ".variant");
      if (seenId[v.id]) fail("duplicate-id", v.id); seenId[v.id] = true;
      if (!AVAIL[v.availability]) fail("invalid-availability", v.id);
      SHAPE_KEYS.forEach(function (k) { if (k in v) fail("variant-shape-data", v.id); });   // 실행 수치·형상은 catalog 에 두지 않는다
      validateVariantReference(v);
      if (v.availability === "available") {
        if (f.availability !== "available") fail("unavailable-family-variant", v.id);
        if (!isStr(v.presetId) || !presetIds[v.presetId]) fail("unknown-variant-preset", v.id);
        anyAvail = true;
      } else if (v.presetId !== null) fail("pending-variant-preset", v.id);
    });
    if (f.availability === "available" && !anyAvail) fail("available-family-without-preset", f.id);
    return true;
  }
  function buildCatalog(families, records) {
    if (!Array.isArray(families) || families.length === 0) fail("empty-catalog");
    var presetIds = {}; (records || []).forEach(function (r) { presetIds[r.id] = 1; });
    var seenId = {};
    families.forEach(function (f, i) { validateFamily(f, presetIds, seenId, i + 1); });
    (records || []).forEach(function (r) {
      var f = families.filter(function (x) { return x.id === r.familyId; })[0];
      if (!f) fail("unknown-preset-family", r.id);
      if (!f.variants.some(function (v) { return v.presetId === r.id; })) fail("preset-without-variant", r.id);
    });
    var list = deepFreeze(cloneLive(families));
    var byId = {}; list.forEach(function (f) { byId[f.id] = f; });
    return { list: list, byId: Object.freeze(byId) };
  }

  var REG = buildRegistry(RECORDS);
  var CAT = buildCatalog(CATALOG, RECORDS);
  // 기존 프로젝트의 초기 선택은 M을 유지한다. catalog 에 A가 먼저 보여도 자동 기본형을 바꾸지 않는다.
  var DEFAULT_ID = "bunka-shirt-collar-M";
  var DEFAULT_FAMILY_ID = "shirt-collar-with-band";

  function list() { return REG.list; }                                   // 동결 배열(정의 순서, 결정론)
  function get(id) { return Object.prototype.hasOwnProperty.call(REG.byId, id) ? REG.byId[id] : null; }
  // 편집용 기본값(deep clone). 알 수 없는 id 는 거부.
  function defaults(id) {
    var r = get(id); if (!r) return { ok: false, reason: "unknown-collar-preset" };
    if (r.type === "shirt-one-piece") return { ok: true, id: r.id, type: r.type, onePiece: clone(r.onePiece) };
    if (r.type === "shirt-open-collar") return { ok: true, id: r.id, type: r.type, openCollar: clone(r.openCollar) };
    if (r.type === "shirt-wing-collar") return { ok: true, id: r.id, type: r.type, stand: clone(r.stand), tip: clone(r.tip) };
    if (r.type === "shirt-band-one-piece") return { ok: true, id: r.id, type: r.type, stand: clone(r.stand), upper: clone(r.upper) };
    if (r.type === "flat-collar") return { ok: true, id: r.id, type: r.type, flat: clone(r.flat) };
    if (r.type === "flat-collar-overlap") return { ok: true, id: r.id, type: r.type, flatOverlap: clone(r.flatOverlap) };
    if (r.type === "sailor-collar") return { ok: true, id: r.id, type: r.type, sailor: clone(r.sailor) };
    if (r.type === "bow-collar") return { ok: true, id: r.id, type: r.type, bow: clone(r.bow) };
    if (r.type === "frill-collar") return { ok: true, id: r.id, type: r.type, frill: clone(r.frill) };
    if (r.type === "hood") return { ok: true, id: r.id, type: r.type, hood: clone(r.hood) };
    if (r.type === "tailored-collar") return { ok: true, id: r.id, type: r.type, tailored: clone(r.tailored) };
    if (r.type === "shawl-collar") return { ok: true, id: r.id, type: r.type, shawl: clone(r.shawl) };
    if (r.type === "stand-collar") return { ok: true, id: r.id, type: r.type, standalone: clone(r.standalone), construction: clone(r.construction) };
    var d2 = { ok: true, id: r.id, type: r.type, stand: clone(r.stand), body: clone(r.body) };
    if (r.construction) d2.construction = clone(r.construction);
    return d2;
  }
  // 선택 UI 옵션 모델(registry 에서 생성).
  function options() { return REG.list.map(function (r) { return { value: r.id, label: r.label }; }); }
  // 섹션 필드 의미·단위(표시용).
  function fields(section) { return clone(section === "stand" ? STAND_FIELDS : section === "body" ? BODY_FIELDS : section === "onePiece" ? ONE_PIECE_FIELDS : section === "openCollar" ? OPEN_COLLAR_FIELDS : section === "tip" ? WING_TIP_FIELDS : section === "upper" ? UPPER_ONE_PIECE_FIELDS : section === "flat" ? FLAT_COLLAR_FIELDS : section === "flatOverlap" ? FLAT_COLLAR_T_FIELDS : section === "sailor" ? SAILOR_COLLAR_FIELDS : section === "bow" ? BOW_COLLAR_FIELDS : section === "frill" ? FRILL_COLLAR_FIELDS : section === "hood" ? HOOD_FIELDS : section === "tailored" ? TAILORED_FIELDS : section === "shawl" ? SHAWL_FIELDS : section === "standalone" ? STANDALONE_FIELDS : []); }
  // 편집값이 프리셋 기본값과 같은지(표시 판단용, 저장 없음).
  function matches(id, stand, body) {
    var r = get(id); if (!r) return false;
    var eq = function (a, b, fs) { return !!a && fs.every(function (f) { return a[f.key] === b[f.key]; }); };
    if (r.type === "shirt-one-piece") return eq(stand, r.onePiece, ONE_PIECE_FIELDS)
      && ((stand.attachCurveDirection || "as-drawn") === (r.onePiece.attachCurveDirection || "as-drawn"));   // 한 장: 방향은 선택적 안정 필드
    if (r.type === "shirt-open-collar") return eq(stand, r.openCollar, OPEN_COLLAR_FIELDS);
    if (r.type === "shirt-wing-collar") return eq(stand, r.stand, STAND_FIELDS) && eq(body, r.tip, WING_TIP_FIELDS);
    if (r.type === "shirt-band-one-piece") return eq(stand, r.stand, STAND_FIELDS) && eq(body, r.upper, UPPER_ONE_PIECE_FIELDS);
    if (r.type === "flat-collar") return eq(stand, r.flat, FLAT_COLLAR_FIELDS);
    if (r.type === "flat-collar-overlap") return eq(stand, r.flatOverlap, FLAT_COLLAR_T_FIELDS);
    if (r.type === "sailor-collar") return eq(stand, r.sailor, SAILOR_COLLAR_FIELDS);
    if (r.type === "bow-collar") return eq(stand, r.bow, BOW_COLLAR_FIELDS);
    if (r.type === "frill-collar") return eq(stand, r.frill, FRILL_COLLAR_FIELDS);
    if (r.type === "hood") return eq(stand, r.hood, HOOD_FIELDS);
    if (r.type === "tailored-collar") return eq(stand, r.tailored, TAILORED_FIELDS);
    if (r.type === "shawl-collar") return eq(stand, r.shawl, SHAWL_FIELDS);
    if (r.type === "stand-collar") return eq(stand, r.standalone, STANDALONE_FIELDS);
    return eq(stand, r.stand, STAND_FIELDS) && eq(body, r.body, BODY_FIELDS);
  }
  // 프리셋 전체 적용 계획(순수·원자): 스탠드·본체를 모두 계산·검증한 뒤 새 collarDraft 를 반환한다.
  //   호출부가 ok 일 때만 한 번에 교체한다(실패 시 기존 상태 불변). designCollar 는 인자로 받는다.
  function composeDraft(id, bodice, DC) {
    var d = defaults(id); if (!d.ok) return d;
    var r = get(id);
    if (!DC || !bodice) return { ok: false, stage: "stand", reason: "no-bodice" };
    if (r.type === "shirt-one-piece") {
      var oneRe = DC.computeOnePiece(bodice, d.onePiece);
      if (!oneRe.ok) return { ok: false, stage: "collar", reason: oneRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { onePiece: d.onePiece },
        onePiece: { geometry: oneRe.geometry, measure: oneRe.measure, anchors: oneRe.anchors }   // anchors = 표시 전용(hash 미포함)
      } };
    }
    if (r.type === "shirt-open-collar") {
      // 몸판 연동: 목둘레 길이뿐 아니라 **실제 앞 목둘레선·여밈 끝선**을 읽어 꺾임선까지 만든다.
      var openRe = DC.computeOpenCollar(bodice, d.openCollar);
      if (!openRe.ok) return { ok: false, stage: "collar", reason: openRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { openCollar: d.openCollar },
        // bodyLink = 몸판 프레임의 꺾임선 출처(제도 근거). 몸판 geometry 는 변경하지 않는다.
        openCollar: { geometry: openRe.geometry, measure: openRe.measure, anchors: openRe.anchors, bodyLink: openRe.bodyLink }
      } };
    }
    if (r.type === "sailor-collar") {
      // 앞뒤 어깨선을 겹쳐 놓고 V 목둘레(내부 파생) 위에 세일러 칼라를 그린다.
      var sailorRe = DC.computeSailorCollarU(bodice, d.sailor);
      if (!sailorRe.ok) return { ok: false, stage: "collar", reason: sailorRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { sailor: d.sailor },
        sailor: { geometry: sailorRe.geometry, measure: sailorRe.measure, anchors: sailorRe.anchors }
      } };
    }
    if (r.type === "bow-collar") {
      // 목둘레 치수(×+⊠)를 수평선에 올려 직사각형 한 장으로 제도한다(몸판은 바꾸지 않는다).
      var bowRe = DC.computeBowCollar(bodice, d.bow);
      if (!bowRe.ok) return { ok: false, stage: "collar", reason: bowRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { bow: d.bow },
        bow: { geometry: bowRe.geometry, measure: bowRe.measure, anchors: bowRe.anchors }
      } };
    }
    if (r.type === "frill-collar") {
      var frillRe = DC.computeFrillCollar(bodice, d.frill);
      if (!frillRe.ok) return { ok: false, stage: "collar", reason: frillRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { frill: d.frill },
        frill: { geometry: frillRe.geometry, measure: frillRe.measure, anchors: frillRe.anchors }
      } };
    }
    if (r.type === "hood") {
      // 앞 몸판 FNP 위에 직접 제도한다(몸판은 바꾸지 않는다). 달림선 실측 = 앞목 + 뒤목.
      var hoodRe = DC.computeHood(bodice, d.hood);
      if (!hoodRe.ok) return { ok: false, stage: "collar", reason: hoodRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { hood: d.hood },
        hood: { geometry: hoodRe.geometry, measure: hoodRe.measure, anchors: hoodRe.anchors }
      } };
    }
    if (r.type === "tailored-collar") {
      // 앞 몸판 위에 라펠 → 칼라 순으로 제도한다. 라펠·몸판 목둘레선은 bodyLink 로 파생 기록만 한다.
      var tlRe = DC.computeTailoredCollar(bodice, d.tailored);
      if (!tlRe.ok) return { ok: false, stage: "collar", reason: tlRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { tailored: d.tailored },
        tailored: { geometry: tlRe.geometry, measure: tlRe.measure, anchors: tlRe.anchors, bodyLink: tlRe.bodyLink }
      } };
    }
    if (r.type === "shawl-collar") {
      // 테일러드와 같은 1~4 단계 위에, 깃아귀 없이 외곽을 한 줄기 곡선으로 잇는다.
      var swRe = DC.computeShawlCollar(bodice, d.shawl);
      if (!swRe.ok) return { ok: false, stage: "collar", reason: swRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { shawl: d.shawl },
        shawl: { geometry: swRe.geometry, measure: swRe.measure, anchors: swRe.anchors, bodyLink: swRe.bodyLink }
      } };
    }
    if (r.type === "flat-collar-overlap") {
      // 앞뒤 어깨선을 3.5 겹쳐 놓고 한 장으로 제도한다(달림선은 0.5 올려 재작도).
      var flatTRe = DC.computeFlatCollarT(bodice, d.flatOverlap);
      if (!flatTRe.ok) return { ok: false, stage: "collar", reason: flatTRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { flatOverlap: d.flatOverlap },
        flat: { geometry: flatTRe.geometry, measure: flatTRe.measure, anchors: flatTRe.anchors }
      } };
    }
    if (r.type === "flat-collar") {
      // 몸판 목둘레선에 직접 그린 앞·뒤 칼라를 어깨선에서 맞대어 한 장으로 만든다.
      var flatRe = DC.computeFlatCollarS(bodice, d.flat);
      if (!flatRe.ok) return { ok: false, stage: "collar", reason: flatRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { flat: d.flat },
        flat: { geometry: flatRe.geometry, measure: flatRe.measure, anchors: flatRe.anchors }
      } };
    }
    if (r.type === "shirt-band-one-piece") {
      // 밴드 윗선을 경계로 위 칼라를 한 장으로 이어 그린다(외곽 뒤 구간은 몸판 뒤 목둘레 ×).
      var rRe = DC.computeBandOnePiece(bodice, d.stand, d.upper);
      if (!rRe.ok) return { ok: false, stage: "collar", reason: rRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { stand: d.stand, upper: d.upper },
        joined: { geometry: rRe.geometry, measure: rRe.measure, anchors: rRe.anchors }
      } };
    }
    if (r.type === "shirt-wing-collar") {
      // 밴드는 수평 꺾임선(type 계약), 위 칼라 대신 앞 위 끝의 칼라 끝만 그린다.
      var wingStand = DC.computeStand(bodice, d.stand, WING_STAND_OPTIONS);
      if (!wingStand.ok) return { ok: false, stage: "stand", reason: wingStand.reason };
      var wingTip = DC.computeWingTip(wingStand, d.tip);
      if (!wingTip.ok) return { ok: false, stage: "tip", reason: wingTip.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        parameters: { stand: d.stand, tip: d.tip },
        standGeometry: wingStand.standGeometry, standAnchors: wingStand.anchors,
        tip: { geometry: wingTip.geometry, measure: wingTip.measure, anchors: wingTip.anchors },
        measure: {
          lowerNeckSeamLenCm: wingStand.lowerNeckSeamLenCm, lowerExtensionLenCm: wingStand.lowerExtensionLenCm,
          upperNeckSegmentLenCm: wingStand.upperNeckSegmentLenCm, upperExtensionLenCm: wingStand.upperExtensionLenCm,
          upperTotalLenCm: wingStand.upperTotalLenCm, backNeckLenCm: wingStand.backNeckLenCm, frontNeckLenCm: wingStand.frontNeckLenCm,
          neckTargetCm: wingStand.neckTargetCm, cbTrimCm: wingStand.cbTrimCm,
          baseLineLenCm: wingStand.baseLineLenCm, baselineReductionCm: wingStand.baselineReductionCm, guideRiseCm: wingStand.guideRiseCm
        }
      } };
    }
    if (r.type === "stand-collar") {
      var standaloneRe = DC.computeStandaloneStand(bodice, d.standalone, d.construction);
      if (!standaloneRe.ok) return { ok: false, stage: "collar", reason: standaloneRe.reason };
      return { ok: true, draft: {
        sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
        construction: d.construction, parameters: { standalone: d.standalone },
        standalone: { geometry: standaloneRe.geometry, measure: standaloneRe.measure, anchors: standaloneRe.anchors }
      } };
    }
    var standRe = DC.computeStand(bodice, d.stand, d.construction);
    if (!standRe.ok) return { ok: false, stage: "stand", reason: standRe.reason };
    var bodyRe = DC.computeBody(standRe, d.body);
    if (!bodyRe.ok) return { ok: false, stage: "body", reason: bodyRe.reason };
    var twoPieceDraft = {
      sourceBodiceHash: bodice.hash, type: r.type, baseMethod: r.baseMethod, presetId: r.id,
      parameters: { stand: d.stand },
      standGeometry: standRe.standGeometry, standAnchors: standRe.anchors, collarGeometry: null,   // standAnchors·body.anchors = 표시 전용(hash 미포함)
      body: { parameters: d.body, geometry: bodyRe.bodyGeometry, attachLenCm: bodyRe.attachLenCm, measure: bodyRe.measure, anchors: bodyRe.anchors },
      measure: {
        lowerNeckSeamLenCm: standRe.lowerNeckSeamLenCm, lowerExtensionLenCm: standRe.lowerExtensionLenCm,
        upperNeckSegmentLenCm: standRe.upperNeckSegmentLenCm, upperExtensionLenCm: standRe.upperExtensionLenCm,
        upperTotalLenCm: standRe.upperTotalLenCm, backNeckLenCm: standRe.backNeckLenCm, frontNeckLenCm: standRe.frontNeckLenCm,
        neckTargetCm: standRe.neckTargetCm, cbTrimCm: standRe.cbTrimCm,   // P.148 ⑭ 목표 목둘레·뒤 중심 보정량
        baseLineLenCm: standRe.baseLineLenCm, baselineReductionCm: standRe.baselineReductionCm, guideRiseCm: standRe.guideRiseCm
      }
    };
    if (d.construction) twoPieceDraft.construction = d.construction;   // D 방식 형상 옵션(있을 때만)
    return { ok: true, draft: twoPieceDraft };
  }

  // ── catalog 조회(전부 동결 데이터 반환) ──
  var EMPTY = Object.freeze([]);
  function families() { return CAT.list; }                               // 교재 순서(order 1..N)
  function family(id) { return Object.prototype.hasOwnProperty.call(CAT.byId, id) ? CAT.byId[id] : null; }
  function variants(familyId) { var f = family(familyId); return f ? f.variants : EMPTY; }
  function variant(familyId, variantId) {
    var vs = variants(familyId);
    for (var i = 0; i < vs.length; i++) if (vs[i].id === variantId) return vs[i];
    return null;
  }
  // presetId → 그 프리셋을 가리키는 catalog variant(동결) 또는 null.
  //   표시 문구가 **적용된 초안의 교재 표식**(선택 select 가 아니라 collarDraft.presetId)을 써야 할 때 쓴다.
  //   같은 생성기를 공유하는 계열(예: 세일러 U·V·W)에서 어느 도해인지 문구에 남기는 용도 — 형상·hash 와 무관.
  function variantByPreset(presetId) {
    if (!presetId) return null;
    for (var i = 0; i < CAT.list.length; i++) {
      var vs = CAT.list[i].variants;
      for (var j = 0; j < vs.length; j++) if (vs[j].presetId === presetId) return vs[j];
    }
    return null;
  }
  // 종류 select 옵션(교재 표식·페이지 포함, 미구현은 available:false).
  function familyOptions() {
    return CAT.list.map(function (f) { return { value: f.id, label: f.label + " " + f.symbol + " (P" + f.page + ")", available: f.availability === "available" }; });
  }
  // 세부 제도 select 옵션. 미구현 family 는 슬롯만(available:false) 또는 빈 목록.
  function variantOptions(familyId) {
    return variants(familyId).map(function (v) { return { value: v.id, label: v.label, available: v.availability === "available" }; });
  }
  // 참고 도면 수치 표시 행(순수). 표기가 없는 항목(null)은 내보내지 않는다. **실행값이 아니다.**
  // 선택 variant 의 표시 제목 데이터(순수): 교재 분류명 + **선택 variant 의 표식·페이지**.
  //   variant 가 없으면 family 대표 표식·페이지로 떨어진다. label 파싱 금지.
  function displayTitle(familyId, variantId) {
    var f = family(familyId); if (!f) return null;
    var v = variant(familyId, variantId);
    return Object.freeze({ familyLabel: f.label, symbol: (v && v.symbol) || f.symbol,
      page: (v && typeof v.page === "number") ? v.page : f.page, variantId: v ? v.id : null });
  }
  function referenceRows(familyId, variantId) {
    var v = variant(familyId, variantId);
    if (!v || !v.reference) return EMPTY;
    var rows = [];
    REFERENCE_FIELDS.forEach(function (f) {
      var val = v.reference[f.key];
      if (typeof val === "number") rows.push({ key: f.key, label: f.label, value: val, unit: f.unit });
    });
    if (v.reference.attachCurveDirection === "reversed") rows.push({ key: "attachCurveDirection", get label() { return t("note.collar-presets.reference-attach-curve-direction"); }, value: null, unit: null, get text() { return t("note.collar-presets.reference-text-reversed"); } });
    return Object.freeze(rows);
  }

  // ★ 안전장치: (family, variant) → preset id 해석. **미구현·알 수 없음은 명시적으로 거부**하며
  //   절대 DEFAULT_ID(M) 로 대체하지 않는다. 호출부는 ok 일 때만 composeDraft 한다.
  function resolve(familyId, variantId) {
    var f = family(familyId); if (!f) return { ok: false, reason: "unknown-collar-family" };
    if (variantId === undefined || variantId === null || variantId === "") return { ok: false, reason: "unknown-collar-variant" };
    var v = variant(familyId, variantId); if (!v) return { ok: false, reason: "unknown-collar-variant" };
    if (f.availability !== "available" || v.availability !== "available" || !v.presetId || !get(v.presetId)) return { ok: false, reason: "collar-preset-unavailable" };
    return { ok: true, familyId: f.id, variantId: v.id, presetId: v.presetId };
  }

  window.collarPresets = Object.freeze({
    DEFAULT_ID: DEFAULT_ID, DEFAULT_FAMILY_ID: DEFAULT_FAMILY_ID, get PENDING_NOTE() { return pendingNote(); }, get PENDING_SHORT() { return pendingShort(); },
    list: list, get: get, defaults: defaults, options: options, fields: fields, matches: matches, composeDraft: composeDraft,
    WING_STAND_OPTIONS: Object.freeze(clone(WING_STAND_OPTIONS)),   // Q 밴드 계약(수평 꺾임선) — checkpoint 재계산 공용
    families: families, family: family, variants: variants, variant: variant,
    familyOptions: familyOptions, variantOptions: variantOptions, variantByPreset: variantByPreset, resolve: resolve, referenceRows: referenceRows, displayTitle: displayTitle, referenceFields: function () { return clone(REFERENCE_FIELDS); },
    validateRecord: validateRecord, buildRegistry: buildRegistry,   // 순수(하네스·향후 레코드 추가 검증)
    validateFamily: validateFamily, buildCatalog: buildCatalog
  });
})();
