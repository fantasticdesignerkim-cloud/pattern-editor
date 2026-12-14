// ══════════════════════════════════════════════════════════════════════════════
// bodicePresets.js — 몸판 라인 카탈로그 ([패턴학교] 기초 강의 1, P.14–35)
//
// 칼라(collarPresets.js)와 같은 구조다: family(라인) → variant(교재 표식) → record(실행 수치).
// **다른 점**: 칼라는 별도 조각을 만드는 생성기를 갖지만, 몸판 라인은 **원형을 변형**하는 것이라
//   record 가 곧 `designBodice.computeGeometry` 의 `body` 파라미터 묶음이다.
//
// ★ 출처 주의: 이 카탈로그는 **[패턴학교]** 쪽번호·표식이다. 우리 원형은 **[학교책]** 기준이라
//   허리 다트가 a~f(c=옆선, f=뒤중심)이고, [패턴학교]의 몸판 Ⓐ 는 a·b·d·e 넷만 쓴다.
//   자세한 대조는 docs/book/P130.md · docs/book/SCHOOL-BLOCK.md.
//
// ★ blockedBy: 아직 실행할 수 없는 라인은 **왜 못 그리는지**를 적는다(후드 e·f·g·하이넥과 같은
//   취급). 22개 변형은 전부 [패턴학교] 「처리 방법」(P.157–163) 연산 위에 올라앉는데, 우리는
//   160/161/163(dartMove 계열)을 원형 단계에만 갖고 있고 157·158·159(맞댄다)·162 는 없다.
// ══════════════════════════════════════════════════════════════════════════════
(function () {
  "use strict";

  function fail(reason, detail) {
    var e = new Error("bodicePresets: " + reason);
    e.reason = reason;
    if (detail !== undefined) e.detail = detail;
    throw e;
  }
  function clone(v) {
    if (v === null || typeof v !== "object") return v;
    if (typeof structuredClone === "function") return structuredClone(v);
    return JSON.parse(JSON.stringify(v));
  }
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
    if (!o || typeof o !== "object" || Object.isFrozen(o)) return o;
    Object.freeze(o);
    Object.keys(o).forEach(function (k) { deepFreeze(o[k]); });
    return o;
  }
  var isStr = function (v) { return typeof v === "string" && v.length > 0; };
  var isNum = function (v) { return typeof v === "number" && isFinite(v); };
  var EMPTY = Object.freeze([]);

  // body 파라미터로 허용하는 키 — `designBodice.computeGeometry` 의 body 계약과 1:1.
  //   여기에 없는 키는 레코드에 둘 수 없다(오타·추측 값이 조용히 형상을 바꾸는 걸 막는다).
  var BODY_FIELDS = [
    { key: "bustEaseCm", get label() { return t("note.bodice-presets.field-bust-ease-cm"); }, unit: "cm" },
    { key: "hemExtensionBelowWaistCm", get label() { return t("note.bodice-presets.field-hem-extension-below-waist-cm"); }, unit: "cm" },
    { key: "waistSideOffsetCm", get label() { return t("note.bodice-presets.field-waist-side-offset-cm"); }, unit: "cm" },
    { key: "hemSideOffsetCm", get label() { return t("note.bodice-presets.field-hem-side-offset-cm"); }, unit: "cm" },
    { key: "sideSeamCurve", get label() { return t("note.bodice-presets.field-side-seam-curve"); }, unit: "" },
    { key: "waistDartScales", get label() { return t("note.bodice-presets.field-waist-dart-scales"); }, unit: "" },
    { key: "waistDartExtraCm", get label() { return t("note.bodice-presets.field-waist-dart-extra-cm"); }, unit: "cm" },
    { key: "flare", get label() { return t("note.bodice-presets.field-flare"); }, unit: "" },
    { key: "flareSlash", get label() { return t("note.bodice-presets.field-flare-slash"); }, unit: "" },
    { key: "neckTuck", get label() { return t("note.bodice-presets.field-neck-tuck"); }, unit: "" },
    { key: "neckGather", get label() { return t("note.bodice-presets.field-neck-gather"); }, unit: "" },
    { key: "neckGatherBand", get label() { return t("note.bodice-presets.field-neck-gather-band"); }, unit: "" },
    { key: "waistSeam", get label() { return t("note.bodice-presets.field-waist-seam"); }, unit: "" },
    { key: "peplumFlare", get label() { return t("note.bodice-presets.field-peplum-flare"); }, unit: "" },
    { key: "peplumCut", get label() { return t("note.bodice-presets.field-peplum-cut"); }, unit: "" },
    { key: "yokeSeam", get label() { return t("note.bodice-presets.field-yoke-seam"); }, unit: "" },
    { key: "yokeGather", get label() { return t("note.bodice-presets.field-yoke-gather"); }, unit: "" },
    { key: "princess", get label() { return t("note.bodice-presets.field-princess"); }, unit: "" }
  ];
  var BODY_KEYS = BODY_FIELDS.map(function (f) { return f.key; });
  var DART_SYMBOLS = ["a", "b", "d", "e"];   // [패턴학교]가 쓰는 봉제 허리다트 넷

  function pendingNote() { return t("note.bodice-presets.pending-note-1"); }

  function pendingVariant(id, symbol, label, page, referenceNote, blockedBy) {
    return { id: id, symbol: symbol, label: label, page: page, availability: "pending-op",
      presetId: null, referenceNote: referenceNote, blockedBy: blockedBy, get note() { return pendingNote(); } };
  }
  function availVariant(id, symbol, label, page) {
    return { id: id, symbol: symbol, get label() { return typeof label === "function" ? label() : label; }, page: page, availability: "available",
      presetId: id, note: null };
  }

  // ── 카탈로그(교재 순서 = 기초 강의 1 의 교시 순서) ──
  var CATALOG = [
    { id: "boxy-line", order: 1, get label() { return t("note.bodice-presets.name-boxy-line"); }, symbol: "A", page: 14,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-1"); },
      variants: [
        availVariant("bunka-bodice-A", "A", function () { return t("note.bodice-presets.name-bodice-a"); }, 14),
        availVariant("bunka-bodice-B", "B", function () { return t("note.bodice-presets.name-bodice-b"); }, 15)
      ] },
    { id: "shaped-line", order: 2, get label() { return t("note.bodice-presets.name-shaped-line"); }, symbol: "C", page: 16,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-2"); },
      variants: [
        availVariant("bunka-bodice-C", "C", function () { return t("note.bodice-presets.name-bodice-c"); }, 16),
        availVariant("bunka-bodice-D", "D", function () { return t("note.bodice-presets.name-bodice-d"); }, 17)
      ] },
    { id: "princess-line", order: 3, get label() { return t("note.bodice-presets.name-princess-line"); }, symbol: "E", page: 18,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-3"); },
      variants: [
        availVariant("bunka-bodice-E", "E", function () { return t("note.bodice-presets.name-bodice-e"); }, 18),
        availVariant("bunka-bodice-F", "F", function () { return t("note.bodice-presets.name-bodice-f"); }, 19)
      ] },
    { id: "flare-line", order: 4, get label() { return t("note.bodice-presets.name-flare-line"); }, symbol: "G", page: 20,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-4"); },
      variants: [
        availVariant("bunka-bodice-G", "G", function () { return t("note.bodice-presets.name-bodice-g"); }, 20),
        availVariant("bunka-bodice-H", "H", function () { return t("note.bodice-presets.name-bodice-h"); }, 21)
     ] },
    { id: "neck-tuck", order: 5, get label() { return t("note.bodice-presets.name-neck-tuck"); }, symbol: "I", page: 22,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-5"); },
      variants: [
        availVariant("bunka-bodice-I", "I", function () { return t("note.bodice-presets.name-bodice-i"); }, 22),
        availVariant("bunka-bodice-J", "J", function () { return t("note.bodice-presets.name-bodice-j"); }, 23)
      ] },
    { id: "neck-gather", order: 6, get label() { return t("note.bodice-presets.name-neck-gather"); }, symbol: "K", page: 24,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-6"); },
      variants: [
        availVariant("bunka-bodice-K", "K", function () { return t("note.bodice-presets.name-bodice-k"); }, 24),
        availVariant("bunka-bodice-L", "L", function () { return t("note.bodice-presets.name-bodice-l"); }, 25)
      ] },
    { id: "waist-seam", order: 7, get label() { return t("note.bodice-presets.name-waist-seam"); }, symbol: "M", page: 26,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-7"); },
      variants: [
        availVariant("bunka-bodice-M", "M", function () { return t("note.bodice-presets.name-bodice-m"); }, 26),
        availVariant("bunka-bodice-N", "N", function () { return t("note.bodice-presets.name-bodice-n"); }, 27),
        availVariant("bunka-bodice-O", "O", function () { return t("note.bodice-presets.name-bodice-o"); }, 28),
        availVariant("bunka-bodice-P", "P", function () { return t("note.bodice-presets.name-bodice-p"); }, 29)
      ] },
    { id: "yoke-seam-1", order: 8, get label() { return t("note.bodice-presets.name-yoke-seam-1"); }, symbol: "Q", page: 30,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-8"); },
      variants: [
        availVariant("bunka-bodice-Q", "Q", function () { return t("note.bodice-presets.name-bodice-q"); }, 30),
        availVariant("bunka-bodice-R", "R", function () { return t("note.bodice-presets.name-bodice-r"); }, 31)
      ] },
    { id: "yoke-seam-2", order: 9, get label() { return t("note.bodice-presets.name-yoke-seam-2"); }, symbol: "S", page: 32,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-9"); },
      variants: [
        availVariant("bunka-bodice-S", "S", function () { return t("note.bodice-presets.name-bodice-s"); }, 32),
        availVariant("bunka-bodice-T", "T", function () { return t("note.bodice-presets.name-bodice-t"); }, 33)
      ] },
    { id: "yoke-seam-3", order: 10, get label() { return t("note.bodice-presets.name-yoke-seam-3"); }, symbol: "U", page: 34,
      availability: "available", note: null,
      get familyNote() { return t("note.bodice-presets.label-10"); },
      variants: [
        availVariant("bunka-bodice-U", "U", function () { return t("note.bodice-presets.name-bodice-u"); }, 34),
        availVariant("bunka-bodice-V", "V", function () { return t("note.bodice-presets.name-bodice-v"); }, 35)
      ] }
  ];

  // ── 실행 레코드 ──
  //   body 는 `designBodice.computeGeometry({ body })` 에 그대로 넘어간다.
  //   ★ waistDartScales 는 **원형(=[학교책]) 다트 대비 배율**이다. 교재 도해가 "쓰지 않는" 다트는 0.
  var RECORDS = [
    {
      id: "bunka-bodice-A", get label() { return t("note.bodice-presets.record-bodice-a"); }, familyId: "boxy-line", symbol: "A", page: 14,
      get description() { return t("note.bodice-presets.description-1"); },
      get source() { return t("note.bodice-presets.source-1"); },
      baseMethod: "bunka-bodice-A-v1",
      // ※ 교재 Ⓐ 는 다트 a·b·d·e 만 쓰지만(82%), 우리 원형은 [학교책] 기준이라 c(옆선)·f(뒤중심)까지
      //   포함한다. 그래서 **우리 Ⓐ 는 교재보다 허리가 조금 더 조인다**(완성 70.9 vs 교재 74.5).
      //   원형 형상을 바꾸지 않기로 한 결정에 따라 그대로 두고, 차이는 문서로만 남긴다.
      // ★ [패턴학교] P.14 Ⓐ: "허리선에서 **엉덩이 길이**를 더한 엉덩이선의 위치가 밑단선".
      // P.13 기본 체형(키 160·등 길이 38)의 엉덩이 길이가 **20cm** 다. 이게 없으면 `hemSideOffsetCm`
      // 이 **조용히 무시된다**(밑단이 없으니 옮길 것도 없다) — 실제로 Ⓑ·Ⓒ·Ⓓ 의 "밑단 +1" 이
      // 그렇게 사라지고 있었다.
      body: { hemExtensionBelowWaistCm: 20 }
    },
    {
      id: "bunka-bodice-B", get label() { return t("note.bodice-presets.record-bodice-b"); }, familyId: "boxy-line", symbol: "B", page: 15,
      get description() { return t("note.bodice-presets.description-2"); },
      get source() { return t("note.bodice-presets.source-2"); },
      baseMethod: "bunka-bodice-B-v1",
      // 교재: "오버 블라우스의 경우 엉덩이선에 8cm 이상의 여유분이 들어가 있는지 확인하자"
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1 }
    },
    {
      id: "bunka-bodice-G", get label() { return t("note.bodice-presets.record-bodice-g"); }, familyId: "flare-line", symbol: "G", page: 20,
      get description() { return t("note.bodice-presets.description-3"); },
      get source() { return t("note.bodice-presets.source-3"); },
      baseMethod: "bunka-bodice-G-v1",
      // ★ 허리 다트 배분 0 이 **필수**다 — 플레어가 그 조임을 대신하고(교재 도해에도 허리 다트가
      //   없다), 절개선이 앞판 다트 a 를 관통한다(a 의 apex 가 BP 바로 아래). designFlare 는
      //   봉제 허리다트가 남아 있으면 거부하므로 여기서 함께 지정한다.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 3,
              waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, flare: true }
    },
    {
      id: "bunka-bodice-H", get label() { return t("note.bodice-presets.record-bodice-h"); }, familyId: "flare-line", symbol: "H", page: 21,
      get description() { return t("note.bodice-presets.description-4"); },
      get source() { return t("note.bodice-presets.source-4"); },
      baseMethod: "bunka-bodice-H-v1",
      // Ⓖ 와 같은 몸판(허리 다트 0 · 밑단 +3 · 다트 닫기) + flareSlash. ∅ 는 교재 «■ 까지가 최대» 를 산식보다 우선해 clamp 한다(사용자 확정).
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 3,
              waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, flare: true, flareSlash: true }
    },
    {
      id: "bunka-bodice-I", get label() { return t("note.bodice-presets.record-bodice-i"); }, familyId: "neck-tuck", symbol: "I", page: 22,
      get description() { return t("note.bodice-presets.description-5"); },
      get source() { return t("note.bodice-presets.source-5"); },
      baseMethod: "bunka-bodice-I-v1",
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1,
              waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, neckTuck: true }
    },
    {
      id: "bunka-bodice-J", get label() { return t("note.bodice-presets.record-bodice-j"); }, familyId: "neck-tuck", symbol: "J", page: 23,
      get description() { return t("note.bodice-presets.description-6"); },
      get source() { return t("note.bodice-presets.source-6"); },
      baseMethod: "bunka-bodice-J-v1",
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1,
              waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, neckTuck: "J" }
    },
    {
      id: "bunka-bodice-K", get label() { return t("note.bodice-presets.record-bodice-k"); }, familyId: "neck-gather", symbol: "K", page: 24,
      get description() { return t("note.bodice-presets.description-7"); },
      get source() { return t("note.bodice-presets.source-7"); },
      baseMethod: "bunka-bodice-K-v1",
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1,
              waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, neckGather: true }
    },
    {
      id: "bunka-bodice-L", get label() { return t("note.bodice-presets.record-bodice-l"); }, familyId: "neck-gather", symbol: "L", page: 25,
      get description() { return t("note.bodice-presets.description-8"); },
      get source() { return t("note.bodice-presets.source-8"); },
      baseMethod: "bunka-bodice-L-v1",
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1,
              waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, neckGatherBand: true }
    },
    {
      id: "bunka-bodice-M", get label() { return t("note.bodice-presets.record-bodice-m"); }, familyId: "waist-seam", symbol: "M", page: 26,
      get description() { return t("note.bodice-presets.description-9"); },
      get source() { return t("note.bodice-presets.source-9"); },
      baseMethod: "bunka-bodice-M-v1",
      // 조합 연산(js/designWaistSeam.js): 몸판 = a·e 유지, b(앞)·d(뒤) 닫아 그 반동을 진동 둘레 여유분으로.
      //   페플럼 = a·b·d·e 를 몸판과 같은 분량으로 잡아 designJoin.buttJoin 으로 다트마다 맞댄다.
      //   허리 다트 배분(waistDartScales)은 지정하지 않는다 — 원형 배율(1)이 곧 "몸판과 같은 분량"이다.
      //   밑단(엉덩이 길이 20)이 있어야 페플럼이 생긴다.
      body: { hemExtensionBelowWaistCm: 20, waistSideOffsetCm: -1.5, hemSideOffsetCm: 1, waistSeam: true }
    },
    {
      id: "bunka-bodice-N", get label() { return t("note.bodice-presets.record-bodice-n"); }, familyId: "waist-seam", symbol: "N", page: 27,
      get description() { return t("note.bodice-presets.description-10"); },
      get source() { return t("note.bodice-presets.source-10"); },
      baseMethod: "bunka-bodice-N-v1",
      // Ⓜ 과 몸판이 같다. 페플럼만 다르다: 맞댄 뒤 앞·뒤 각각의 완성 허리길이(●+■) × 0.9 − 1cm 가 총 플레어 ∅ 이고,
      //   절개(다트 자리) 수로 균등 분배해(교재 도해 2곳 각 ∅/2) 허리선 입 점을 고정한 채 밑단 끝을 벌린다.
      //   교재의 «약 5cm» 는 고정값이 아니라 참고 결과다. 밑단 이음은 접선 연속 곡선(fairing).
      body: { hemExtensionBelowWaistCm: 20, waistSideOffsetCm: -1.5, hemSideOffsetCm: 1, waistSeam: true, peplumFlare: true }
    },
    {
      id: "bunka-bodice-O", get label() { return t("note.bodice-presets.record-bodice-o"); }, familyId: "waist-seam", symbol: "O", page: 28,
      get description() { return t("note.bodice-presets.description-11"); },
      get source() { return t("note.bodice-presets.source-11"); },
      baseMethod: "bunka-bodice-O-v1",
      // 몸판 = 박시 Ⓐ: 허리 다트 a·b·d·e 는 없고(배율 0) 옆선은 WL 까지 수직(−1.5 조정 없음). 앞 AH·뒤 어깨 다트는 원형 그대로다.
      //   페플럼: WL 을 3등분한 점에서 수직 절개 2곳 → 중심 조각 고정 · 중간·옆 조각을 바깥으로 순차 회전 ·
      //   각 절개는 WL 점 고정, 밑단 끝 chord ∅/2 · ∅ = 완성 허리 × 0.4 − 2 · 옆 밑단 +2 · 허리선·밑단 fairing.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 2, waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, waistSeam: true, peplumCut: true }
    },
    {
      id: "bunka-bodice-P", get label() { return t("note.bodice-presets.record-bodice-p"); }, familyId: "waist-seam", symbol: "P", page: 29,
      get description() { return t("note.bodice-presets.description-12"); },
      get source() { return t("note.bodice-presets.source-12"); },
      baseMethod: "bunka-bodice-P-v1",
      // 사용자 확정(2026-09-30): 몸판 옆선은 WL~이음선 수직 · +1.5 는 이음선 아래 페플럼에만 · ● = 이음선 완성 둘레 ·
      //   전체 길이 WL 아래 20cm(페플럼 15cm) · 이음선·밑단 fairing. hemSideOffsetCm 은 쓰지 않는다(옆선 전체 기울기 아님).
      body: { hemExtensionBelowWaistCm: 20, waistDartScales: { a: 0, b: 0, d: 0, e: 0 }, waistSeam: true, peplumCut: "P" }
    },
    {
      id: "bunka-bodice-Q", get label() { return t("note.bodice-presets.record-bodice-q"); }, familyId: "yoke-seam-1", symbol: "Q", page: 30,
      get description() { return t("note.bodice-presets.description-13"); },
      get source() { return t("note.bodice-presets.source-13"); },
      baseMethod: "bunka-bodice-Q-v1",
      // 사용자 확정(2026-09-30): 이음선 = 다트 apex 를 지나는 수평선(도해의 «11» 은 쓰지 않는다) · 앞·뒤 요크는 어깨에서
      //   합치지 않는 별도 조각 · 다트 전량 흡수(3cm·2cm 이동 조정은 이번 기본형에 없다) · 밑단 +1cm 는 앞·뒤 각각 옆선 방향.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1, yokeSeam: true }
    },
    {
      id: "bunka-bodice-R", get label() { return t("note.bodice-presets.record-bodice-r"); }, familyId: "yoke-seam-1", symbol: "R", page: 31,
      get description() { return t("note.bodice-presets.description-14"); },
      get source() { return t("note.bodice-presets.source-14"); },
      baseMethod: "bunka-bodice-R-v1",
      // 사용자 확정(2026-10-01): 개더 띠는 몸판에만(요크 geometry 불변) · 뒤 10cm 고정 · 앞 ⊠ = 앞중심→다트 끝 − 1cm · 주름 수·턱 형상은 책에 없어 만들지 않는다.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1, yokeSeam: true, yokeGather: true }
    },
    {
      id: "bunka-bodice-S", get label() { return t("note.bodice-presets.record-bodice-s"); }, familyId: "yoke-seam-2", symbol: "S", page: 32,
      get description() { return t("note.bodice-presets.description-15"); },
      get source() { return t("note.bodice-presets.source-15"); },
      baseMethod: "bunka-bodice-S-v1",
      // 사용자 확정(2026-10-01): 뒤 어깨 다트는 도해처럼 요크에 열린 봉제 다트로 남긴다(닫지도 이음선에 흡수하지도 않는다) · 개더 띠는 몸판에만 ·
      //   폭 = 앞·뒤 각자의 완성 이음선 전체 길이 × 0.5 · 주름 수·턱 형상은 책에 없어 만들지 않는다. yokeSeam "S" 는 개더 띠를 포함한다.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1, yokeSeam: "S" }
    },
    {
      id: "bunka-bodice-T", get label() { return t("note.bodice-presets.record-bodice-t"); }, familyId: "yoke-seam-2", symbol: "T", page: 33,
      get description() { return t("note.bodice-presets.description-16"); },
      get source() { return t("note.bodice-presets.source-16"); },
      baseMethod: "bunka-bodice-T-v1",
      // 사용자 확정(2026-10-01): ● = Ⓐ 몸판 BL 수평폭(교재 도해 호의 시작점·본문 «가슴 완성 치수», 앞 24.447cm → ∅ 9.72cm · 이음선 전체 길이 해석은 쓰지 않는다) ·
      //   절개 2곳 = WL 3등분점의 수직선 · 각 절개 chord ∅/2 · 밑단 옆 +2.5(= «−2.5» 가 이미 차지한 몫) · 주름·턱은 책에 없어 만들지 않는다.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 2.5, yokeSeam: "T" }
    },
    {
      id: "bunka-bodice-U", get label() { return t("note.bodice-presets.record-bodice-u"); }, familyId: "yoke-seam-3", symbol: "U", page: 34,
      get description() { return t("note.bodice-presets.description-17"); },
      get source() { return t("note.bodice-presets.source-17"); },
      baseMethod: "bunka-bodice-U-v1",
      // 사용자 확정(2026-10-02): 어깨 요크는 뒤 어깨 다트를 먼저 닫아 붙이고 그다음 앞 요크를 어깨선으로 붙인 한 장 · 앞·뒤 몸판은 별도 조각 ·
      //   앞 «6» = 어깨선에서의 수직거리 · BP 절개 = BP 와 앞 이음선 호길이 1/2점의 직선(연직 투영 아님 — 김님 최종 확정 2026-10-02) · 앞 쐐기 = 개더(●×0.6 은 결과 비율로만 기록) · 뒤 ∅ = 이음선 − 2 · 주름 수·턱은 책에 없어 만들지 않는다.
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1, yokeSeam: "U" }
    },
    {
      id: "bunka-bodice-V", get label() { return t("note.bodice-presets.record-bodice-v"); }, familyId: "yoke-seam-3", symbol: "V", page: 35,
      get description() { return t("note.bodice-presets.description-18"); },
      get source() { return t("note.bodice-presets.source-18"); },
      baseMethod: "bunka-bodice-V-v1",
      // 책이 정한 공식만: 뒤 ∅×1 · 앞 ●×1.2(총 초과분). 평행 벌림 d 는 «1.2● − Ⓤ 쐐기 g» 가 이음선에 더해지도록 수평 이동량을 푼다(주름 수·턱은 책에 없어 만들지 않는다).
      body: { hemExtensionBelowWaistCm: 20, hemSideOffsetCm: 1, yokeSeam: "V" }
    },
    {
      id: "bunka-bodice-C", get label() { return t("note.bodice-presets.record-bodice-c"); }, familyId: "shaped-line", symbol: "C", page: 16,
      get description() { return t("note.bodice-presets.description-19"); },
      get source() { return t("note.bodice-presets.source-19"); },
      baseMethod: "bunka-bodice-C-v1",
      // 교재 인쇄값: 허리둘레 여유분 17cm(기본 체형). 우리 계산과 차이가 있다 — docs/book/P016.md 참고.
      body: { hemExtensionBelowWaistCm: 20, waistSideOffsetCm: -1, hemSideOffsetCm: 1, waistDartScales: { a: 1, b: 0, d: 0, e: 1 } }
    },
    {
      id: "bunka-bodice-E", get label() { return t("note.bodice-presets.record-bodice-e"); }, familyId: "princess-line", symbol: "E", page: 18,
      get description() { return t("note.bodice-presets.description-20"); },
      get source() { return t("note.bodice-presets.source-20"); },
      baseMethod: "bunka-bodice-E-v1",
      // 사용자 확정(2026-10-03, 도해 실측 기준 A안): 앞 어깨 절개 시작점 = 목점에서 어깨 호길이 50% · 어깨→BP 이음선 = 기준 직선에서 진동 쪽으로 최대 0.5cm 곡선 ·
      //   뒤 = 기존 어깨 다트 입구에서 시작 · 허리 다트 a·e 마름모는 이음선 축(위쪽 다트 끝 x)에 맞춘다 · 앞 AH 다트만 BP 고정 기본각으로 닫는다 ·
      //   어깨는 강체 회전이라 길이·직선 연속 보존. 몸판 파라미터는 Ⓒ 와 같다.
      body: { hemExtensionBelowWaistCm: 20, waistSideOffsetCm: -1, hemSideOffsetCm: 1, waistDartScales: { a: 1, b: 0, d: 0, e: 1 }, princess: "E" }
    },
    {
      id: "bunka-bodice-F", get label() { return t("note.bodice-presets.record-bodice-f"); }, familyId: "princess-line", symbol: "F", page: 19,
      get description() { return t("note.bodice-presets.description-21"); },
      get source() { return t("note.bodice-presets.source-21"); },
      baseMethod: "bunka-bodice-F-v1",
      // 책 문장: «Ⓔ 와 같은 방법으로 더 줄인 디자인. 앞은 다트 a + 1cm, 뒤는 다트 e + 1.5cm, 옆선에서 각각 1.5cm 줄인다.» 도해 실측(마름모 폭 ≈ a+1 · e+1.5)이 «폭에 더한다»로 읽힘을 확인.
      //   다트 폭 +cm 는 마름모를 이음선 축 둘레 대칭으로 키운다(Ⓔ 의 잠긴 마름모 규칙 그대로). 어깨·BP·닫기 규칙은 Ⓔ 와 동일. 문서: docs/book/P019.md
      body: { hemExtensionBelowWaistCm: 20, waistSideOffsetCm: -1.5, hemSideOffsetCm: 1, waistDartScales: { a: 1, b: 0, d: 0, e: 1 }, waistDartExtraCm: { a: 1, e: 1.5 }, princess: "F" }
    },
    {
      id: "bunka-bodice-D", get label() { return t("note.bodice-presets.record-bodice-d"); }, familyId: "shaped-line", symbol: "D", page: 17,
      get description() { return t("note.bodice-presets.description-22"); },
      get source() { return t("note.bodice-presets.source-22"); },
      baseMethod: "bunka-bodice-D-v1",
      // 교재 인쇄값: 허리둘레 여유분 7.8cm(기본 체형).
      body: { hemExtensionBelowWaistCm: 20, waistSideOffsetCm: -1.5, hemSideOffsetCm: 1, waistDartScales: { a: 1, b: 1, d: 0.5, e: 1 } }
    }
  ];

  // ── 검증 ──
  var AVAIL = { available: 1, "pending-op": 1 };
  function validateBody(body, id) {
    if (!body || typeof body !== "object" || Array.isArray(body)) fail("invalid-body", id);
    Object.keys(body).forEach(function (k) {
      if (BODY_KEYS.indexOf(k) < 0) fail("unknown-body-key", id + "." + k);
      var v = body[k];
      if (k === "waistDartScales") {
        if (!v || typeof v !== "object" || Array.isArray(v)) fail("invalid-body", id + "." + k);
        Object.keys(v).forEach(function (sym) {
          if (DART_SYMBOLS.indexOf(sym) < 0) fail("unknown-dart-symbol", id + "." + k + "." + sym);
          if (!isNum(v[sym]) || v[sym] < 0) fail("invalid-body", id + "." + k + "." + sym);
        });
        return;
      }
      if (k === "flare") { if (v !== true) fail("invalid-body", id + ".flare"); return; }
      if (k === "flareSlash") { if (v !== true) fail("invalid-body", id + ".flareSlash"); if (body.flare !== true) fail("flare-slash-needs-flare", id); return; }
      if (k === "neckGather") { if (v !== true) fail("invalid-body", id + ".neckGather"); return; }   // true = Ⓚ(P.24)
      if (k === "neckGatherBand") { if (v !== true) fail("invalid-body", id + ".neckGatherBand"); return; }   // true = Ⓛ(P.25)
      if (k === "neckTuck") { if (v !== true && v !== "J") fail("invalid-body", id + ".neckTuck"); return; }   // true = Ⓘ(P.22) · "J" = Ⓙ(P.23)
      if (k === "waistSeam") { if (v !== true) fail("invalid-body", id + ".waistSeam"); return; }
      if (k === "yokeSeam") {
        if (v !== true && v !== "S" && v !== "T" && v !== "U" && v !== "V") fail("invalid-body", id + ".yokeSeam");   // true = Ⓠ·Ⓡ(P.30–31) · "S" = Ⓢ(P.32) · "T" = Ⓣ(P.33) · "U" = Ⓤ(P.34)
        if (body.waistSeam === true) fail("yoke-seam-waist-seam-conflict", id);
        if (body.flare != null) fail("yoke-seam-flare-conflict", id);
        return;
      }
      if (k === "waistDartExtraCm") {
        if (!v || typeof v !== "object" || Array.isArray(v)) fail("invalid-body", id + "." + k);
        Object.keys(v).forEach(function (sym) {
          if (DART_SYMBOLS.indexOf(sym) < 0) fail("unknown-dart-symbol", id + "." + k + "." + sym);
          if (!isNum(v[sym]) || v[sym] < 0) fail("invalid-body", id + "." + k + "." + sym);
        });
        return;
      }
      if (k === "princess") {
        if (v !== "E" && v !== "F") fail("invalid-body", id + ".princess");   // "E" = Ⓔ(P.18) · "F" = Ⓕ(P.19)
        if (body.waistSeam === true || body.yokeSeam != null || body.flare != null) fail("princess-conflict", id);
        return;
      }
      if (k === "yokeGather") {
        if (v !== true) fail("invalid-body", id + ".yokeGather");
        if (body.yokeSeam !== true) fail("yoke-gather-needs-yoke-seam", id);
        return;
      }
      if (k === "peplumCut") {
        if (v !== true && v !== "P") fail("invalid-body", id + ".peplumCut");
        if (body.waistSeam !== true) fail("peplum-cut-needs-waist-seam", id);
        if (body.peplumFlare === true) fail("peplum-cut-flare-conflict", id);
        return;
      }
      if (k === "peplumFlare") {
        if (v !== true) fail("invalid-body", id + ".peplumFlare");
        if (body.waistSeam !== true) fail("peplum-flare-needs-waist-seam", id);
        return;
      }
      if (!isNum(v)) fail("invalid-body", id + "." + k);
    });
  }
  function validateRecord(r) {
    if (!r || typeof r !== "object") fail("invalid-record");
    ["id", "label", "familyId", "symbol", "baseMethod"].forEach(function (k) {
      if (!isStr(r[k])) fail("missing-field", (r.id || "?") + "." + k);
    });
    if (!isNum(r.page) || r.page <= 0) fail("invalid-page", r.id);
    validateBody(r.body, r.id);
    // 형상·기하 데이터는 레코드에 두지 않는다(수치만).
    ["geometry", "outline", "construction", "parameters"].forEach(function (k) {
      if (k in r) fail("record-shape-data", r.id);
    });
    return true;
  }
  function validateFamily(f, presetIds, seen, expectOrder) {
    if (!f || typeof f !== "object") fail("invalid-family");
    ["id", "label", "symbol"].forEach(function (k) { if (!isStr(f[k])) fail("missing-field", (f.id || "?") + "." + k); });
    if (f.order !== expectOrder) fail("bad-book-order", f.id);
    if (!isNum(f.page) || f.page <= 0) fail("invalid-page", f.id);
    if (!AVAIL[f.availability]) fail("invalid-availability", f.id);
    if (seen[f.id]) fail("duplicate-id", f.id); seen[f.id] = true;
    if (!Array.isArray(f.variants) || !f.variants.length) fail("invalid-variants", f.id);
    var anyAvail = false;
    f.variants.forEach(function (v) {
      if (!v || !isStr(v.id) || !isStr(v.label) || !isStr(v.symbol)) fail("missing-field", f.id + ".variant");
      if (seen[v.id]) fail("duplicate-id", v.id); seen[v.id] = true;
      if (!AVAIL[v.availability]) fail("invalid-availability", v.id);
      if (!isNum(v.page) || v.page <= 0) fail("invalid-page", v.id);
      if (v.availability === "available") {
        if (f.availability !== "available") fail("unavailable-family-variant", v.id);
        if (!isStr(v.presetId) || !presetIds[v.presetId]) fail("unknown-variant-preset", v.id);
        anyAvail = true;
      } else {
        if (v.presetId !== null) fail("pending-variant-preset", v.id);
        // ★ 보류 슬롯은 **왜 못 그리는지**를 반드시 들고 있어야 한다 — 없으면 "그냥 아직 안 함"과
        //   구별이 안 되고, 다음 세션이 근거 없이 착수하게 된다.
        if (!isStr(v.blockedBy)) fail("pending-without-reason", v.id);
      }
    });
    if (f.availability === "available" && !anyAvail) fail("available-family-without-preset", f.id);
    return true;
  }
  function build(families, records) {
    var presetIds = {}, seen = {};
    records.forEach(function (r) { validateRecord(r); if (presetIds[r.id]) fail("duplicate-id", r.id); presetIds[r.id] = 1; });
    families.forEach(function (f, i) { validateFamily(f, presetIds, seen, i + 1); });
    records.forEach(function (r) {
      var f = families.filter(function (x) { return x.id === r.familyId; })[0];
      if (!f) fail("unknown-record-family", r.id);
      if (!f.variants.some(function (v) { return v.presetId === r.id; })) fail("record-without-variant", r.id);
    });
    var list = deepFreeze(cloneLive(families)), byId = {};
    list.forEach(function (f) { byId[f.id] = f; });
    var recById = {};
    deepFreeze(cloneLive(records)).forEach(function (r) { recById[r.id] = r; });
    return { list: list, byId: Object.freeze(byId), recById: Object.freeze(recById) };
  }
  var REG = build(CATALOG, RECORDS);

  // ── 공개 API ──
  function families() { return REG.list; }
  function family(id) { return Object.prototype.hasOwnProperty.call(REG.byId, id) ? REG.byId[id] : null; }
  function variants(familyId) { var f = family(familyId); return f ? f.variants : EMPTY; }
  function variant(familyId, variantId) {
    var vs = variants(familyId);
    for (var i = 0; i < vs.length; i++) if (vs[i].id === variantId) return vs[i];
    return null;
  }
  function get(presetId) {
    return Object.prototype.hasOwnProperty.call(REG.recById, presetId) ? REG.recById[presetId] : null;
  }
  function familyOptions() {
    return REG.list.map(function (f) {
      return { value: f.id, label: f.label + " " + f.symbol + " (P" + f.page + ")", available: f.availability === "available" };
    });
  }
  function variantOptions(familyId) {
    return variants(familyId).map(function (v) {
      return { value: v.id, label: v.label, available: v.availability === "available" };
    });
  }
  // 선택 해석 — 미구현은 **명시적 거부**. 절대 다른 프리셋으로 대체하지 않는다.
  function resolve(familyId, variantId) {
    var f = family(familyId); if (!f) return { ok: false, reason: "unknown-bodice-family" };
    var v = variant(familyId, variantId); if (!v) return { ok: false, reason: "unknown-bodice-variant" };
    if (v.availability !== "available" || !v.presetId) return { ok: false, reason: "bodice-preset-unavailable" };
    return { ok: true, presetId: v.presetId };
  }
  // 그 프리셋이 뜻하는 body 파라미터(새 복사본). 없는 키는 **넣지 않는다** — 호출부가
  //   "미지정 = 기본값" 계약(예: waistDartTotalCm 빈 값 = 원형 그대로)을 그대로 쓸 수 있게.
  function bodyParams(presetId) {
    var r = get(presetId);
    return r ? clone(r.body) : null;
  }
  // 요크 이음선 라인에서 body 파라미터에 해당하는 변형 기호(Q/R = 요크 ①, S = 요크 ②). 레코드의 body 와 비교한다. 없으면 null.
  function yokeVariantSymbol(body) {
    var ys = body && body.yokeSeam;
    if (ys !== true && ys !== "S" && ys !== "T" && ys !== "U" && ys !== "V") return null;
    var fam = (ys === "U" || ys === "V") ? "yoke-seam-3" : (ys === "S" || ys === "T") ? "yoke-seam-2" : "yoke-seam-1", want = body.yokeGather === true, hit = null;
    variants(fam).forEach(function (v) {
      var r = v.presetId ? get(v.presetId) : null;
      if (r && r.body.yokeSeam === ys && (ys !== true || (r.body.yokeGather === true) === want)) hit = v.symbol;
    });
    return hit;
  }
  function displayTitle(familyId, variantId) {
    var f = family(familyId); if (!f) return null;
    var v = variant(familyId, variantId);
    return Object.freeze({ familyLabel: f.label, symbol: (v && v.symbol) || f.symbol,
      page: (v && isNum(v.page)) ? v.page : f.page, variantId: v ? v.id : null });
  }
  // 저장된 몸판 body → 메뉴 선택(종류·세부) 역추적(2026-12-14 · 파일 열기 뒤 메뉴가 기본 박시로 남던 문제). 읽기 전용 · 추정 금지:
  //   ① 사용 가능한 프리셋 중 bodyParams 가 body 와 **정확히 같은 것이 하나**면 그것 ② 아니면 body.princess = "E"|"F" 면 프린세스 라인의 그 변형
  //   (프린세스는 조각 자체가 라인을 말한다) ③ 그 밖(직접 고친 값·여러 개 일치)은 null — 호출부는 메뉴를 그대로 둔다.
  function canonJSON(v) {
    if (Array.isArray(v)) return "[" + v.map(canonJSON).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + canonJSON(v[k]); }).join(",") + "}";
    return JSON.stringify(v);
  }
  function selectionForBody(body) {
    if (!body || typeof body !== "object") return null;
    var want = canonJSON(body), hits = [];
    families().forEach(function (f) { f.variants.forEach(function (v) {
      if (v.availability === "available" && v.presetId && canonJSON(bodyParams(v.presetId)) === want) hits.push({ familyId: f.id, variantId: v.id });
    }); });
    if (hits.length === 1) return Object.freeze(hits[0]);
    if (hits.length === 0 && (body.princess === "E" || body.princess === "F")) {
      var pf = null; families().forEach(function (f) { f.variants.forEach(function (v) { if (!pf && v.availability === "available" && v.presetId && v.symbol === body.princess) { var b = bodyParams(v.presetId); if (b && b.princess === body.princess) pf = { familyId: f.id, variantId: v.id }; } }); });
      if (pf) return Object.freeze(pf);
    }
    return null;
  }
  var DEFAULT_FAMILY_ID = "boxy-line";
  var DEFAULT_ID = "bunka-bodice-A";

  window.bodicePresets = Object.freeze({
    families: families, family: family, variants: variants, variant: variant,
    get: get, familyOptions: familyOptions, variantOptions: variantOptions,
    resolve: resolve, bodyParams: bodyParams, selectionForBody: selectionForBody, yokeVariantSymbol: yokeVariantSymbol, displayTitle: displayTitle,
    fields: function () { return clone(BODY_FIELDS); },
    validateRecord: validateRecord,
    get PENDING_NOTE() { return pendingNote(); }, DEFAULT_ID: DEFAULT_ID, DEFAULT_FAMILY_ID: DEFAULT_FAMILY_ID
  });
})();
