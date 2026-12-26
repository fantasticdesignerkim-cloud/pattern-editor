// ══════════════════════════════════════════════
// 전체 회귀 하네스 러너 — 리팩터 전후 동일 결과 비교용.
//   node test/harness/runAll.js            # 전 스위트 실행(골든 대조 포함)
//   node test/harness/runAll.js --update "reason"   # 모든 골든 재생성
//
// 골든 시나리오(front*/multidart/oldest)는 --update를 그대로 전달받는다.
// backDeterministic/backRandomStress는 골든이 없으므로 --update를 무시한다.
// ══════════════════════════════════════════════
const { spawnSync } = require("child_process");
const path = require("path");

const passThrough = process.argv.slice(2); // 예: --update "reason"

const suites = [
  { file: "purityCheck.js",           golden: false },
  { file: "unrelatedNotchInvariant.js", golden: false },
  { file: "backDeterministic.js",     golden: false },
  { file: "backRandomStress.js",      golden: false, args: ["40", "8"] },
  { file: "frontDeterministic.js",    golden: true },
  { file: "multiDartScenarios.js",    golden: true },
  { file: "frontOldestDartAudit.js",  golden: true },
  // 순서 ③(evaluateMove 4계층) 안전망
  { file: "endpointEquivalence.js",   golden: false },
  { file: "nonMonotonicIntervals.js", golden: true },
  // C5: 프로덕션 ④ resolveRequestedAngle — 비단조·스냅·0/MIN·계약을 oracle과 대조.
  // (C5d에서 삭제된 applicableIntervals.js의 비단조 커버리지를 이어받는다. 자체 골든 없음)
  { file: "resolveRequestedAngle.js", golden: false },
  // C4: 부호 선택 — 분기별 계약(실기하 + 스텁)을 독립 oracle과 대조.
  { file: "rotationSignSelection.js", golden: false },
  // 잠긴 sign-selection.json 골든을 현재 C4 API로 재현·검증(legacy 삭제 후 최소 검증기).
  { file: "signSelectionFixture.js",  golden: true },
  { file: "perfBaseline.js",          golden: true },
  // 블록마스터(원형) 데이터 캡처: 실제 js/blockMaster.js 를 vm 으로 실행해 검증(골든 없음).
  { file: "blockMasterCheck.js",      golden: false },
  // 원형 완료 수명주기: 실제 blockMaster.js + blockWorkflow.js 를 vm 으로 실행해 검증.
  { file: "blockWorkflowCheck.js",    golden: false },
  { file: "dartSourceCheck.js",       golden: false },
  { file: "dartPointerCheck.js",      golden: false },
  { file: "touchLifecycleCheck.js",   golden: false },
  { file: "handleTouchBridgeCheck.js", golden: false },
  // 디자인 프로젝트(D1 세션 데이터): 실제 blockMaster+blockWorkflow+designProject vm 실행.
  { file: "designProjectCheck.js",    golden: false },
  // 디자인 geometry renderer(D2 builder): 실제 designRenderer.js 를 vm 으로 실행.
  { file: "designRendererCheck.js",   golden: false },
  // design stage 렌더 분기(D3a): 실제 render.js 를 vm 으로 실행해 분기 계약을 고정.
  { file: "designRenderBranchCheck.js", golden: false },
  // DB1a: 몸판 grain-기준 길이 연장 순수 변환. 실제 designBodice.js(+designRenderer 왕복) vm 실행.
  { file: "designBodiceCheck.js",       golden: false },
  // 몸판 라인 카탈로그([패턴학교] P.14–35): 22 변형 슬롯·보류 사유·레코드 → designBodice 배분 연동.
  { file: "bodicePresetsCheck.js",      golden: false },
  // 앞중심 여밈 파생(designPlacket): 현재 유효 앞판 외곽 → 여밈 스트립 순수 변환.
  // 처리 방법 161「닫는다·벌린다」(플레어): 면적 보존·다트 닫힘·잔여 sliver 기록·원자적 거부.
  { file: "designFlareCheck.js",        golden: false },
  // 처리 방법 157「맞댄다」: 강체 역방향 일치·중복 맞댐선 제거·면적 합 보존·형상 불일치 거부.
  { file: "designJoinCheck.js",         golden: false },
  { file: "designJoinSpreadCheck.js",   golden: false },
  { file: "designWaistSeamCheck.js",    golden: false },
  { file: "waistSeamPresetCheck.js",    golden: false },
  { file: "peplumFlarePresetCheck.js",  golden: false },
  { file: "peplumCutPresetCheck.js",    golden: false },
  { file: "peplumSeamLowPresetCheck.js", golden: false },
  // 요크 이음선 ① Ⓠ(P.30) 순수 geometry 연산(엔진만 — 프리셋·UI 미연결).
  { file: "yokeSeamCheck.js",           golden: false },
  // 요크 이음선 Ⓠ 체크포인트/결과 연결(bodiceCheckpoint) — 재계산 검증·완료본 보존·hash 가산·소매/카라/designResult 통과.
  { file: "yokeSeamCheckpointCheck.js", golden: false },
  // 요크 이음선 Ⓠ 렌더 검증·표시 배치(designRenderer/designLayout)·제작 정보·hash 불변.
  { file: "yokeSeamLayoutCheck.js",     golden: false },
  // 요크 이음선 ① Ⓡ(P.31) 개더 띠 — Ⓠ 가산 변형·분량 공식·이음 길이 차·체크포인트·표시·A~Ⓠ 바이트 불변.
  { file: "yokeGatherCheck.js",         golden: false },
  // 요크 이음선 ② Ⓢ(P.32) — 뒤 BL−5 · 앞 CF→BP→옆선 BL−5 꺾인 이음선·앞 AH 흡수·뒤 어깨 다트 보존·개더=이음선×½·체크포인트·표시·A~Ⓡ 바이트 불변.
  { file: "yokeSeamSCheck.js",          golden: false },
  // 요크 이음선 ② Ⓣ(P.33) — Ⓢ 요크 + 몸판 WL 3등분 수직 절개 2곳 밑단 벌림(∅ = BL 폭×½−2.5)·이음선 길이 보존·fairing·체크포인트·A~Ⓢ 바이트 불변.
  { file: "yokeSeamTCheck.js",          golden: false },
  // 요크 이음선 ③ Ⓤ(P.34) — 어깨 요크 한 장(뒤 다트 먼저 닫음 → 앞 요크와 어깨선 맞댐)·앞 어깨 평행 −6 이음선·앞 쐐기 개더·뒤 중심 개더 (이음선−2)×½·체크포인트·표시·A~Ⓣ 바이트 불변.
  { file: "yokeSeamUCheck.js",          golden: false },
  { file: "yokeSeamVCheck.js",          golden: false },
  { file: "yokeCrossingCheck.js",       golden: false },
  // 프린세스 라인 Ⓔ(P.18·P.160) — 앞 어깨 50%·최대 0.5cm 곡선·BP 18.25° 닫음·뒤 어깨 다트 입구·a·e 마름모·4조각 물리·체크포인트 재계산·변조 거부·표시·A~Ⓥ 15종 바이트 불변.
  { file: "princessPresetCheck.js",     golden: false },
  { file: "princessFPresetCheck.js",    golden: false },
  { file: "princessCurvedHemCheck.js",  golden: false },
  // 기본 진동 곡선(handles.js C안) × 프린세스 Ⓔ/Ⓕ × 5치수 + 소매 총 이세 — 헤드리스 원형 그리기
  { file: "armholeDefaultCurveCheck.js", golden: false },
  { file: "flareSlashPresetCheck.js",   golden: false },
  { file: "neckTuckPresetCheck.js",     golden: false },
  { file: "neckTuckJPresetCheck.js",    golden: false },
  { file: "neckGatherPresetCheck.js",   golden: false },
  { file: "neckGatherBandPresetCheck.js", golden: false },
  { file: "peplumAnnotationCheck.js",   golden: false },
  { file: "boxyAnnotationCheck.js",     golden: false },
  { file: "shapedAnnotationCheck.js",   golden: false },
  { file: "designPlacketCheck.js",      golden: false },
  // 몸판 모양 완료 체크포인트: 검사·완료 게이트·불변 스냅샷·스테일 판정(스텁 project).
  { file: "bodiceCheckpointCheck.js",   golden: false },
  // P0.3a 봉제 경계 안정 identity/lineage: 엔진 절단·반전·bake, 디자인 변환·manual 합성, fingerprint.
  { file: "boundaryIdentityCheck.js",   golden: false },
  // P0.2 보완: 다트이동 결과(부분 회전 잔여 다리·뒤집힌 조각)의 구조화 다트 선언 불변식.
  { file: "dartMoveSemanticsCheck.js",  golden: false },
  // P0.3b 다트 다리 경계 attachment: gen-0·새 다트·source 잔여·디자인 변환·manual 유지/절단/대체·fingerprint.
  { file: "dartAttachmentCheck.js",     golden: false },
  // P0.3b: draft 다트이동의 gen-0 허리다트 강체 carry(조각 소유권·누적·미해결 고정·공용 c 제외).
  { file: "waistDartCarryCheck.js",     golden: false },
  // seam-ready 연결성 gate: dart-moved 닫힌 외곽의 선언 기반 fallback(기존 ring 경로 우선·malformed 차단).
  { file: "connectivityFallbackCheck.js", golden: false },
  // 옆선 허리 조임 c 승격: draft 단일 원천·앞/뒤 옆선 끝점·c 다트 제거·a/b/d/e/f 불변·design·v7.
  { file: "sideWaistDartCheck.js",       golden: false },
  // 소매산 봉제선 순수 측정(읽기 전용): cap 곡선 apex 분할·앞/뒤 호길이·실패 계약.
  { file: "sleeveMeasureCheck.js",      golden: false },
  // 소매 모양 S1 파생: cap 고정·하부 실루엣·초기값 재현·착용 경고·실패/불변.
  { file: "designSleeveCheck.js",       golden: false },
  // 소매 Ⓐ 엔진 코어([패턴학교] P.137–139 타입 4): 진동 읽기·제도·이세 ⑧·bodiceResult 불변(UI·프리셋 미연결).
  { file: "designSleeveACheck.js",      golden: false },
  // 소매 Ⓑ 엔진 코어(P.41 타이트 슬리브): Ⓐ 읽기 전용 → 소맷부리 W×3/4 · 절개축 2개 강체 회전 · 길이/이세 보존 · 손바닥 경고 · 입력 불변(UI 미연결).
  { file: "designSleeveBCheck.js",      golden: false },
  // 소매 Ⓒ 엔진 코어 + 곡선 정리(P.41 하단): 최종 곡선 호 길이 cuff ●:2●:●·소매산 P_f/소맷부리 이음 G1·뒤 다트 닫힘 truing 정합·소매산 길이/이세 실측·독립 합집합·sweep 6720(UI 미연결, ≈50s).
  { file: "designSleeveCCheck.js",      golden: false },
  { file: "designSleeveDCheck.js",      golden: false },
  { file: "designSleeveECheck.js",      golden: false },
  { file: "designSleeveFCheck.js",      golden: false },
  { file: "designSleeveGCheck.js",      golden: false },
  { file: "designSleeveHCheck.js",      golden: false },
  { file: "designSleeveICheck.js",      golden: false },
  { file: "designSleeveJCheck.js",      golden: false },
  { file: "designSleeveKCheck.js",      golden: false },
  // 소매 Ⓐ UI/프리셋 연결: 카탈로그(sleevePresets)·적용 상태(sleeveAApply)·차단 사유·재제도 훅·표시 줄·완료 연결 차단·index/ui 배선.
  { file: "sleeveAUICheck.js",          golden: false },
  { file: "sleeveAResultCheck.js",      golden: false },
  // 소매 Ⓐ 커프스(한 장 접기) + 트임 ④ 덧단(P.91 · 김님 확정 2026-11-10): 길이 분리(가로/잠근 둘레/달림)·셔링 실측·sweep·거부·OFF=HEAD 바이트 동일·완료본 결속·왕복.
  { file: "designCuffCheck.js",         golden: false },
  // 소매 Ⓑ(P.41) UI/프리셋 연결 + 완료본·Design 통합: 카탈로그·sleeveBApply(손바닥 경고만)·차단·재제도·표시(지배 ease=geometry 실측)·배선 / origin·inputs·Ⓐ↔Ⓑ↔기본 전환·몸판 변경·게이트.
  { file: "sleeveBUICheck.js",          golden: false },
  { file: "sleeveBResultCheck.js",      golden: false },
  // 소매 Ⓒ(P.41 하단) UI/프리셋 연결 + 완료본·Design 통합: 카탈로그·sleeveCApply(EL 검증·잘못된 입력 차단)·재제도·표시(앞/뒤·목표/실제·EL·뒤 다트·지배 ease=geometry 실측)·배선 / origin·inputs(EL)·변경 감지·전환·몸판 변경·게이트.
  { file: "sleeveCUICheck.js",          golden: false },
  { file: "sleeveDUICheck.js",          golden: false },
  { file: "sleeveEUICheck.js",          golden: false },
  { file: "sleeveFUICheck.js",          golden: false },
  { file: "sleeveGUICheck.js",          golden: false },
  { file: "sleeveHUICheck.js",          golden: false },
  { file: "sleeveIUICheck.js",          golden: false },
  { file: "sleeveJUICheck.js",          golden: false },
  { file: "sleeveKUICheck.js",          golden: false },
  { file: "sleeveCapSplitCheck.js",     golden: false },
  { file: "designSleeveLCheck.js",      golden: false },
  { file: "sleeveLUICheck.js",          golden: false },
  { file: "designSleeveMCheck.js",      golden: false },
  { file: "sleeveMUICheck.js",          golden: false },
  { file: "designSleeveNCheck.js",      golden: false },
  { file: "sleeveNUICheck.js",          golden: false },
  { file: "designSleeveOCheck.js",      golden: false },
  { file: "sleeveOUICheck.js",          golden: false },
  { file: "sleeveOFoldStabilityCheck.js", golden: false },
  { file: "sleeveBodiceVariantCheck.js", golden: false },
  { file: "designSleevePCheck.js",      golden: false },
  { file: "sleevePUICheck.js",          golden: false },
  { file: "designSleeveQCheck.js",      golden: false },
  { file: "sleeveQUICheck.js",          golden: false },
  { file: "sleeveRCheck.js",            golden: false },
  { file: "sleeveSCheck.js",            golden: false },
  { file: "sleeveTCheck.js",            golden: false },
  { file: "sleeveUCheck.js",            golden: false },
  { file: "sleeveVCheck.js",            golden: false },
  { file: "sleeveWCheck.js",            golden: false },
  { file: "sleeveXCheck.js",            golden: false },
  { file: "sleeveYCheck.js",            golden: false },
  { file: "sleeveZCheck.js",            golden: false },
  { file: "sleeveIntegrationCheck.js",  golden: false },   // 소매 Ⓐ~Ⓩ 26종 통합(같은 조건 · designResult 연결 · 무효화 · 전환 · 몸판 경계)
  { file: "cutEditFinalBodiceCheck.js", golden: false },  // 몸판 탭 절개선 편집(snap·상태·분리) ↔ Design 완료의 같은 최종 몸판(Ⓡ~Ⓩ 파생 · 보류 · 원래 맥락 보존)
  { file: "lineOutsideHitCheck.js",    golden: false },  // 조각 hit rect 밖으로 휜 사용자 선·핸들 재선택/드래그(화면 px 허용폭 · rect 피스 우선 · off/stage 무동작)
  { file: "lineAutoSelectCheck.js",     golden: false },  // 패턴선 완료(Enter·더블클릭) 직후 방금 그린 선 자동 선택·역할 버튼 활성(실제 핸들러 · 한 점·Esc 제외 · 관리선 잠금·최종 몸판 정책 불변)
  { file: "lineQuickBarCheck.js",       golden: false },  // 패턴선 «선 가까이» 빠른 도구막대(UI 전용): 단계별 표시·완료 가능 = canFinishDraw·관리선 잠금·배치(위 우선·반전·클램프·가림 회피·결정적)·기존 명령만 호출
  { file: "canvasPanCheck.js",          golden: false },  // 화면 이동: 빈 곳 클릭/팬 임계값 · Space 즉시 팬 · 두 손가락 핀치+팬(뷰만) · 두 번째 손가락 = 진행 중 편집 되돌림 · Space blur 해제·입력칸 비가로채기 (2026-11-11)
  { file: "bodiceStatusNoteCheck.js",   golden: false },  // 몸판 상태 문구·완료 버튼 정합(2026-11-11): 변경됨 상태에서도 실제 차단 사유·옆선 앞뒤·차 · 통과면 다시 완료 가능 · 버튼 = c.ok
  { file: "bodiceDownstreamNoticeCheck.js", golden: false },  // 몸판 탭 안내(2026-12-21): 몸판 완료·무변경 + 뒤 단계 완료·유효일 때만 «다시 완료해야 합니다» 한 줄 · 표시 전용(hash·저장 무변경)
  { file: "designDoneMarksCheck.js",    golden: false },  // 디자인 «완료» 표시(UI 전용): 권위 check 캐시 → 소매·커프스·카라 외곽 녹색 + «소매/카라 완료» · 변경됨 · 접는선 제외 · 탭 이동 선택 해제
  { file: "sleevePartSplitCheck.js",   golden: false },  // 소매 파트 분리: 기본+Ⓐ~Ⓩ 그리기→절개선→분리(Ⓨ·Ⓩ 구체적 거부)·독립 검산(면적·공유 절개·연속·곡선)·Ⓒ 열린 V·물리 거부·현재성/무효화·몸판 분리 보존·Design hash 무관
  { file: "boundaryPreviewCheck.js",   golden: false },  // 외곽 대체 미리보기: 막대 «외곽» → «외곽 대체 미리보기»(같은 판정·명령) · 원래 몸판 종전 결과 동일 · 파생 몸판 거부 · 기본+Ⓐ~Ⓩ 소매(Ⓨ·Ⓩ 거부)·독립 검산·Ⓒ/Ⓦ V 보존·Ⓥ 같은 조각·현재성/무효화
  { file: "sideSeamMagnetCheck.js",   golden: false },  // 옆선 길이 자석 + 의도적인 여유량: 의미 승계·독립 호 길이·획득/해제·기준판 불변·잔차 0.1/0.3·hash 결속·소매 무효화
  { file: "measureGuideCheck.js",     golden: false },  // 옆선 길이 상시 표시(권위 계측·사유) + 그리기 거리 안내(직선·가로/세로·곡선 호·누적·기존 선 따라 · 2026-11-08)
  { file: "sideHemTaperCheck.js",     golden: false },  // 옆선 → 밑단 안쪽 테이퍼 = 새 옆선(남은 밑단 보존) · 라벨 = 완료 판정 · 반영 안내 실제 이유 · 승인 밖 거부 · 숨은 파생 상태 라벨(2026-11-09)
  { file: "projectUnsavedCheck.js",  golden: false },  // 저장하지 않은 작업 보호(beforeunload) + 64MB UTF-8 바이트 제한(한글 경계)
  { file: "curveSavePendingCheck.js", golden: false },  // 원형 곡선 250ms 예약 자동저장 전·저장 실패 시 떠나기 경고(판정만 · 기록 없음)
  { file: "projectFileCheck.js",      golden: false },  // 프로젝트 저장·열기(2026-11-09): 충실 그래프 인코딩 · 완료/변경됨/미완료 roundtrip(빈 세션) · 후속 편집 동일 · 깨짐·변조·버전·오염 거부 시 세션 0 변경
  { file: "seamFitCheck.js",          golden: false },  // 옆선 «길이 맞춤»: 두 점 직선 불가·세 점/곡선 미리보기(불변)→반영(정확히 목표)→완료·여유·불가능·기준판·취소·원자성·그리기 거부 안내
  { file: "bodyReflectCheck.js",      golden: false },  // «몸판 외곽으로 반영»: 클릭 전 불변 · 한 번에 역할+검증+합성 · 실패 원자성 · 편집 자동 재합성 · 여유 유지 · 기준판 auto
  { file: "sleeveOutlineEditCheck.js", golden: false },  // 소매 외곽 반영: 미리보기 확인 → «외곽 반영»(명시) · 원본 불변·출처 · 독립 재계측(옆선·소맷부리·소매산 SP 분할·이세) · 재완료 hash·Design 형상 · 절개선 재검증 · 의미 모호/SP/미완료/낡은 미리보기 거부·원자성 · 기본·Ⓐ·Ⓒ V·Ⓥ 두 장·두 번 연속 · 미편집 회귀
  { file: "sleeveCResultCheck.js",      golden: false },
  // 소매 Ⓐ/Ⓑ/Ⓒ 제작 정보 표시(sleeveAnnotation): 라벨·치수가 실제 geometry/meta 와 일치(독립 실측)·EL 변경/라인 전환/몸판 변경 동기화·기본 소매 모델 없음·표시 전용(상태·hash 불변)·글자 겹침·렌더/CSS/토글 배선.
  { file: "sleeveAnnotationCheck.js",   golden: false },
  // TEMP B83/W64/BL38 몸판 곡선 기본값(js/tempDefaultCurve.js): 우선순위·다른 치수 무영향·storage 0쓰기·import 동등성.
  { file: "tempDefaultCurveCheck.js",   golden: false },
  // 곡선 저장·복원 안전성(2026-11-12): 로드 순서(자동 복원이 render 를 안 부름)·잘못된 가져오기 거부(전후 동일)·깨진 로컬값 원문 보존·저장 실패 보고·markDirty 소매 입력 = 몸판 곡선 불변.
  { file: "curveStoreSafetyCheck.js",   golden: false },
  // 소매 모양 완료 체크포인트(S5): 완료 게이트·불변 스냅샷·형상전용 스테일·몸판 무효화(스텁 project).
  { file: "sleeveCheckpointCheck.js",   golden: false },
  // 카라 모양 C1(designCollar): bodiceResult → 칼라 스탠드 직선 스캐폴드 순수 파생·봉제/연장 분리.
  { file: "designCollarCheck.js",       golden: false },
  // 카라 모양 완료 체크포인트: 완료 게이트·불변 스냅샷·형상전용 스테일·몸판 무효화 vs 소매 순서 게이트·idempotent.
  { file: "collarCheckpointCheck.js",   golden: false },
  { file: "collarAnnotationCheck.js",   golden: false },
  // 카라 프리셋 registry(collarPresets): M 레코드·불변·검증·composeDraft=기존 M draft·hash 동일.
  { file: "collarPresetsCheck.js",      golden: false },
  // Design 형상 통합(designResult): 세 하위 result + structuralLines(cut) 묶음·hash·게이트·idempotent.
  { file: "designResultCheck.js",       golden: false },
  // Design 배치(piece layout): designLayout.js 의 순수 기하(bbox/auto 배치) 검증.
  { file: "designLayoutCheck.js",       golden: false },
  { file: "draftLayoutCheck.js",        golden: false },
  { file: "designLineToolCheck.js",     golden: false },
  // 라이트 테마 UI 레이어 통합 불변식(2026-11-13): 로드 순서·기능 보존·우선순위·저장 키·안내(원문 검사).
  { file: "appleUiCheck.js",            golden: false },
  // 맞춤 길이 카드(2026-11-13): 읽기 전용 파생 표시 — 권위 재사용·미측정/변경됨·입력 불변.
  { file: "seamMatchCheck.js",          golden: false },
  // 맞춤 길이 카드 실제 엔진 통합(2026-11-13): 박시 Ⓐ + 여밈 → 소매 Ⓐ → 카라 M — 카드 수치 = 측정 권위 · 불변 · 변경 시 숨김 · 저장 복원.
  { file: "seamMatchIntegrationCheck.js", golden: false },
  // 재단 준비 1단계(2026-11-13): Design 완료본 → 읽기 전용 재단 조각(시접 전) · 폐곡선 검사 · 누락 이유 · 무효화 · 저장 복원 · 소매 파생/분리 중복 방지.
  { file: "cutPrepIntegrationCheck.js", golden: false },
  { file: "cutPlacketSleeveTCheck.js",  golden: false },
  { file: "dartObserverLangCheck.js",  golden: false },
  // 1차 디자인 UI ①~④(2026-11-19): 공통 «Design 형상 완료» 위치 · 명시 «카라 없음» 완료→재단→저장/열기→카라 전환 · 버튼 문구 · 선택 화면 동명 없음.
  { file: "collarNoneCheck.js", golden: false },
  { file: "cutPlacketIntegrationCheck.js", golden: false },
  { file: "cutVentIntegrationCheck.js", golden: false },
  // 시접(2026-11-14): 순수 기하(평행 이동·모서리 교점·오목·다트 접기 복원·거부) + 실제 8조각·설정 소유권(working.cutSpec)·저장 복원
  { file: "seamAllowanceCheck.js", golden: false },
  { file: "cutSeamIntegrationCheck.js", golden: false },
  // 야간 리뷰 #2 ③(2026-11-15): 프로젝트 «열기» 연속 요청 — 마지막 요청만 반영(읽기 완료 순서를 뒤집어 실제 handler 검사)
  { file: "projectOpenRaceCheck.js", golden: false },
  // 맞춤 표시 1차(2026-11-15): 근거 있는 기본 너치(WL·소매산점·밴드 SNP) · 직각 · 시접 폭 기준 · 위치 불변 · 저장 없음
  { file: "cutNotchCheck.js", golden: false },
  // 사용자 신고(2026-11-15 v2026.11.15.2): 같은 숫자의 표현 차이(1.20·1.0·1.25)를 «적용 안 한 값»으로 막던 재단·열기 차단 — 숫자 비교 · 칸별 안내
  { file: "bodyInputsPendingCheck.js", golden: false },
  // 재단 화면(2026-11-15): 뒤→앞→소매 배치 · BL 정렬 · 골 펼침(면적·대칭·중복 중심 없음) · 골↔봉제선 · 재단 수량 저장
  { file: "cutLayoutCheck.js", golden: false },
  { file: "cutGrainCheck.js", golden: false },
  { file: "cutPrintCheck.js", golden: false },
  // 재단 인쇄 창 표시 보완(2026-12-18): 창이 열린 채 Esc = 창만 닫기 · 재단 화면이 닫히면 창도 닫기(옛 본문 방지) · 나뉜 앞판에 여밈 적용 시 «재단에서 아직 합치지 않음» 안내
  { file: "cutPanelUiCheck.js", golden: false },
  { file: "cutInspectorCheck.js", golden: false },   // 재단 설정바(DOROBO-INSPECTOR-CUT-01): 접힌 요약·확인 표시·선택 연동·출력 점검 건수
  { file: "cutDxfCheck.js", golden: false },
  { file: "cutPairCheck.js", golden: false },
  { file: "cutPrincessMateCheck.js", golden: false },
  { file: "cutMarkerCheck.js", golden: false },
  { file: "cutDartTrueCheck.js", golden: false },
  // 디자인 «디테일» 셔츠 앞 주머니(오각 패치, 2026-11-19): P.100 치수 · 완성선/시접(입구 접어박기) · 앞판 비재단 달림선(한쪽만) · DXF · 저장/열기 · 변경 추적 · 기존 프로젝트 회귀.
  { file: "designPocketCheck.js", golden: false },
  { file: "designPocketEditCheck.js", golden: false },   // 도면에서 주머니 위치·폭·높이·밑점 끌기(2026-12-04) · 놓기 = 숫자 적용 경로 한 번
  { file: "pocketInputsGuardCheck.js", golden: false },   // 주머니 미적용 입력: 끌기 보호 · 저장/재단 경고 ko/en/ja · «입력 되돌리기»(2026-12-05)
  // 디자인 앞여밈 단추 위치(2026-11-21): 균등 간격 · 개수 1·2 경계 · 시작=끝/역순/범위 밖 거부 · 저장본 검증.
  { file: "designButtonsCheck.js", golden: false },
  // 단추 지름 11.5mm · 단춧구멍 13mm(2026-11-23): 구멍 좌표 · 완료본/hash(구멍 적용 때만) · 오른앞판 한 조각 · 일반/AAMA DXF 실제 13mm · 쌍 아님 사유.
  { file: "designButtonHoleCheck.js", golden: false },
  // 다국어 0단계(2026-11-29): 화면 글자로 동작을 판정하던 곳 → 상태값·code 판정 · 보류 목록
  { file: "i18nLogicTextCheck.js", golden: false },
  { file: "i18nKeysCheck.js",       golden: false },
  { file: "i18nMsgCheck.js",        golden: false },   // 다국어 2b 뒷부분 ②: 안내 키 기억(i18n.msg · cat · show)
  { file: "inspectorMinimalCheck.js", golden: false },   // 디자인 패널 간결화(DOROBO-INSPECTOR-MINIMAL-01): 위쪽 상태 한 줄 · 꺼진 완료 버튼 숨김
  { file: "noteBriefCheck.js",      golden: false },   // 상태 줄 간소화(DOROBO-OUTLINE-1222 3단계): 짧은 한 줄 + «자세히» · 차단 사유·재완료 경고는 짧은 줄에
  { file: "sleeveInspectorCheck.js", golden: false },   // 소매 설정 그룹(DOROBO-INSPECTOR-SLEEVE-01): 배치·미적용/오류 표시·버튼별 안내·차단 사유 문구
  { file: "collarInspectorCheck.js", golden: false },   // 칼라 설정 그룹(DOROBO-INSPECTOR-COLLAR-01): 배치·밴드/본체 미적용·본체 잠김/무효 사유·칼라 없음 선택↔적용
  { file: "pocketInspectorCheck.js", golden: false },   // 주머니 설정 그룹(DOROBO-INSPECTOR-DETAIL-01): 배치·입력 요약↔도면 상태·미적용/오류 사유·끌기 안내
  { file: "i18nErrCheck.js",        golden: false },   // 다국어 2b 뒷부분 ③(2b-4a): i18n.ko · 저장되는 사유 글자가 언어와 무관
  { file: "i18nPresetCheck.js",     golden: false },   // 다국어 3-3b: 프리셋 글자가 파일 읽을 때 굳지 않음
  { file: "i18nSavedBytesCheck.js", golden: false },   // 저장 JSON·지문·완료 hash 가 언어와 무관(en 표지 · 기준 372b994)
  { file: "i18nSeamPocketCheck.js",  golden: false },   // 리뷰 A(2026-12-04): 옆선·주머니·패턴선 선택 팝업 영·일 표시 · ko→en→ja→ko · 저장값 불변
  { file: "i18nSleeveTLabelCheck.js", golden: false },  // 2026-12-16: 소매 Ⓣ 도면 라벨·계산 설명 영·일 · ko 종전 표기 · 좌표·상태 불변 · Ⓤ 기존 표시 유지
  { file: "i18nLoadFailCheck.js",    golden: false },   // 2026-12-17: en/ja 사전 로딩 실패 → 지금 언어·버튼 유지 · 안내 · 재시도 · 전환 단계별 실패 진단
  // UI 파일럿 1(2026-12-03): 시작 안내 스테퍼 — 단계·표시 모드·시작 버튼 표 · 기존 버튼 click() 만 · 관찰 노드 무기록 · 저장 키 하나
  { file: "onboardingStepperCheck.js", golden: false },
  { file: "checkBadgeCheck.js", golden: false },
  { file: "bodiceMenuRestoreCheck.js", golden: false },
  // 마이크로 인터랙션(L-019, 2026-12-10): 표시 전용 — 블록 위치 · 새 색/변수 0 · 버튼 누름 결정 테이블 · 동작 줄이기
  { file: "microInteractionCheck.js", golden: false },
  { file: "outlinePickerCheck.js",   golden: false },   // 설정바 윤곽선 선택 UI(DOROBO-OUTLINE-1222 · 표시 전용)
];

const tailLines = (buf, n) => (buf || "").toString().trim().split("\n").slice(-n).join("\n");

let anyFail = false;
for (const s of suites) {
  const args = [path.join(__dirname, s.file), ...(s.args || []), ...(s.golden ? passThrough : [])];
  process.stdout.write(`\n### ${s.file} ###\n`);
  // spawnSync: 실행 오류(ENOENT·버퍼 초과)·시그널·종료 코드를 예외 없이 그대로 받는다.
  const r = spawnSync(process.execPath, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  if (!r.error && r.status === 0 && !r.signal) {
    process.stdout.write(tailLines(r.stdout, 2) + "\n");
    continue;
  }
  anyFail = true;
  const out = tailLines(r.stdout, 40), err = tailLines(r.stderr, 40);
  process.stdout.write(
    `[FAILED] ${s.file} · exit=${r.status} · signal=${r.signal} · error=${r.error ? r.error.message : "none"}\n` +
    (out ? `--- stdout (마지막 40줄) ---\n${out}\n` : "") +
    (err ? `--- stderr (마지막 40줄) ---\n${err}\n` : "") +
    (!out && !err ? "(stdout/stderr 출력 없음)\n" : ""));
}

console.log(`\n══════════════════════════════════════════════`);
console.log(anyFail ? "전체 결과: 실패 있음 ✗" : "전체 결과: 모두 통과 ✓");
if (anyFail) process.exitCode = 1;
