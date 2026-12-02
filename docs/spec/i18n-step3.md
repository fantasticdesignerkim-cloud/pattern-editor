# 다국어 3단계 — en·ja 사전 채우기

## 3-1 화면 틀 (2026-12-01)

- 기준 `6df25e9`. 앱 v2026.12.01.4 · `i18n.js ?v=`·`LOCALE_VER` 2026120104. `ko.js`(그래서 그 `?v=`)·보호 파일·css 무변경.
- 채운 키: **en 490 · ja 490**(+ 이미 있던 `header.menu.language` = 각 491) + en 복수형 1(`dialog.storage.dxf-done_one`). 남은 allowMissing **en 2,048 · ja 2,048**(2,538 → 2,048).

| 영역 | ko 키 | i18n.ko 고정 | 묶음 |
|---|---|---|---|
| head · header · canvas · inspector · cut · dialog | 1 · 51 · 53 · 344 · 20 · 22 = 491 | 0 | 3-1 (완료) |
| note | 843 | 161 | 3-2 · 일부 3-4 |
| err | 1,205 | 329 | 3-3 · 3-4 |
| 합 | 2,539 | 490 | |

### 고른 표기 (전체에서 같게)

| 한국어 | en | ja |
|---|---|---|
| 칼라 | collar | 衿(종류 이름은 용어집대로 …カラー) |
| 암홀 | armhole | 袖ぐり |
| 너치 · 맞춤 표시 | notch | ノッチ |
| 골선 | fold | わ |
| 소맷부리 | sleeve opening | 袖口 |
| 재단선 · 완성선/봉제선 | cutting line · stitching line | 裁ち切り線 · 出来上がり線 |
| 소매산 | sleeve cap | 袖山 |
| 이세 | ease | いせ |
| 여밈분 | button extension | 打合い量 |
| 네크라인·목둘레 | neckline | 衿ぐり |
| 트임 | slit | あき |
| 옆선 | side seam | 脇線 |

### 쓴 «확인 필요» 후보

17 팔꿈치선 elbow line / エルボーライン · 21 소매통 sleeve width / 袖幅 · 23 소매단둘레 sleeve opening circumference / 袖口回り · 24 소매 밑선 underarm seam / 袖下線 · 30 앞 AH 다트 front armhole dart / 前AHダーツ · 31 옆 다트 side dart / わきダーツ · 32 목 다트 neck dart / 衿ぐりダーツ · 33 다트이동 dart transfer / ダーツ移動 · 34 다트 총량 total dart intake / 総ダーツ量 · 45 절개선(패턴선 역할) style line / 切替え線 · 46 절개·벌림 slash · spread / 切り開き · 58 여밈 closure / 打合せ · 70 후드 hood / フード · 83 어깨 길이 shoulder length / 肩幅. (14개 · 22 소맷부리 en 은 용어집 «보통» 칸의 sleeve opening.)

### 새 용어 표 («쓴 키 수»는 그 말이 든 ko 키를 글자로 센 값)

형건님 검토(2026-12-01): 아래 표 = 고친 뒤의 값. 승인 46줄 · 보류 2줄(소매 경사 · 해제 곡선). 목점은 첫 단추·끝 단추 두 키가 앞중심선 위 목점(`designButtons.frameFromPlacket`)에서 재므로 형건님 결정으로 FNP. 앱 v2026.12.01.6 · `i18n.js ?v=`·`LOCALE_VER` 2026120106.

| 한국어 | en 제안 | ja 제안 | 쓴 키 수 | 근거 |
|---|---|---|---|---|
| 여유량(품·옆 여유) | wearing ease | ゆとり量 | 6 | 이세(ease · いせ)와 en 이 겹쳐 «wearing»을 붙임 |
| 품 | body width | 身幅 | 1 | 표준 낱말 조합(출처 미확인) |
| 여밈량(커프스) | overlap | 持ち出し分 | 1 | 용어집 57 여밈분과 같은 뜻 · 커프스는 짧게 |
| 덧단(소매 트임) | placket | 剣ボロ | 5 | 용어집 56 메모: 앞여밈 前立て 와 다른 부품 |
| 목너비 | neck width | 衿ぐり幅 | 1 | 표준 낱말 조합(출처 미확인) |
| 앞목·뒤목 깊이 | front/back neck depth | 前/後ろ衿ぐりの深さ | 2 | 표준 낱말 조합(출처 미확인) |
| 목점(첫·끝 단추 — 앞중심) | front neck point (FNP) | フロントネックポイント(FNP) | 2 | 표준 낱말 조합(출처 미확인) |
| 엉덩이 길이 | hip length | 腰丈 | 1 | 허리선~엉덩이선 |
| 손목 둘레 | wrist circumference | 手首回り | 1 | 표준 낱말 조합(출처 미확인) |
| 손바닥 둘레 | palm circumference | 手のひら回り | 3 | 표준 낱말 조합(출처 미확인) |
| 위팔 둘레 | upper arm circumference | 上腕回り | 3 | 표준 낱말 조합(출처 미확인) |
| 위팔선 | bicep line | 上腕線 | 1 | E4 bicep line |
| 팔꿈치 둘레 | elbow circumference | 肘回り | 3 | 표준 낱말 조합(출처 미확인) |
| 팔꿈치 길이 | elbow length | 肘丈 | 1 | 표준 낱말 조합(출처 미확인) |
| 머리 둘레 | head circumference | 頭回り | 1 | 표준 낱말 조합(출처 미확인) |
| 소매통선 | sleeve width line | 袖幅線 | 6 | 소매통(sleeve width · 袖幅) + 선 |
| 암홀선 / 암홀 호 / 암홀 합류 | armhole line / arc / join | 袖ぐり線 / 弧 / 合流 | 17 | 암홀 합성어 |
| 암홀 아랫점 | armhole bottom point | 袖ぐり底点 | 11 | 표준 낱말 조합(출처 미확인) |
| 소매 아랫점 | sleeve underarm point | 袖下点 | 8 | 표준 낱말 조합(출처 미확인) |
| 소매 달림선 · 몸판 달림선 | sleeve attachment line · bodice attachment line | 袖付け線 / 付け線 | 11 | 용어집 47 은 칼라 쪽(en 후보 없음) |
| 커프스 달림 | cuff attachment | カフス付け | 3 | 표준 낱말 조합(출처 미확인) |
| 소매 중심선 | sleeve center line | 袖中心線 | 5 | 표준 낱말 조합(출처 미확인) |
| 소매 경사 | sleeve slope | 袖の傾斜 | 17 | 표준 낱말 조합(출처 미확인) |
| 어깨 끝 · 어깨 연장 | shoulder end · extension | 肩先 · 肩の延長 | 3 | 표준 낱말 조합(출처 미확인) |
| 절개(선) — 소매 벌림용 | slash (line) | 切り開き(線) | 6 | 용어집 46 · 스타일용 절개선(45 style line)과 나눔 |
| 벌림(분량) | spread | 開き量 | 5 | 용어집 46 에서 분량만 |
| 박기 끝 | stitching end | 縫い止まり | 3 | 표준 낱말 조합(출처 미확인) |
| 부풂·부풀림 / 부푼 정도 | bulge / fullness | ふくらみ | 8 | 표준 낱말 조합(출처 미확인) |
| 둥글림 | rounding | 丸み | 4 | 표준 낱말 조합(출처 미확인) |
| 다듬기 | smoothing | 線の修正 | 9 | 표준 낱말 조합(출처 미확인) |
| 해제 곡선 | release curve | 解除曲線 | 4 | 표준 낱말 조합(출처 미확인) |
| 핸들 · 현 · 접점 · 합류 | handle · chord · contact · join | ハンドル · 弦 · 接点 · 合流 | 33 | 표준 낱말 조합(출처 미확인) |
| 구현 관례 | app convention | アプリの慣例 | 11 | 표준 낱말 조합(출처 미확인) |
| 설정값 | setting | 設定値 | 74 | 표준 낱말 조합(출처 미확인) |
| 확정 시안 · 시안 | final option · option | 確定試案 · 試案 | 31 | 표준 낱말 조합(출처 미확인) |
| 외곽(선) | outline | 輪郭線 | 8 | 칼라 외곽 휨만 outer edge |
| 패턴선 | pattern line | パターン線 | 4 | 표준 낱말 조합(출처 미확인) |
| 기초선 · 안내점 · 종속선 | base line · guide point · dependent line | 基礎線 · 案内点 · 従属線 | 3 | 표준 낱말 조합(출처 미확인) |
| 보조선 · 안내선 | guide line | 補助線 · 案内線 | 20 | en 은 둘이 같다 |
| 몸판 라인 · 소매 라인 | bodice line · sleeve line | 身頃のライン · 袖のライン | 2 | 표준 낱말 조합(출처 미확인) |
| 세부 제도 · 제도 | drafting (variation) | 製図(の種類) | 3 | 표준 낱말 조합(출처 미확인) |
| 다트량 | dart intake | ダーツ量 | 1 | 용어집 34 에서 |
| 맞춤 길이 | seam match lengths | 縫い合わせ寸法 | 1 | 표준 낱말 조합(출처 미확인) |
| 칼라 본체 | collar body | 衿本体 | 4 | 용어집 51 위 칼라와 같은 뜻인지 확인 필요 |
| 칼라 끝 · 칼라 앞끝 돌출 · 외곽 휨 | collar point · front end projection · outer edge bow | 衿先 · 前端の突き出し · 輪郭線の反り | 3 | 표준 낱말 조합(출처 미확인) |
| 주머니 오각 패치 · 밑각 · 입구 접어박기 | pentagon patch · bottom point · opening fold-and-stitch | 五角形パッチ · 底角 · 口の折り縫い | 4 | 표준 낱말 조합(출처 미확인) |
| 조각 · 파트 | piece · part | パーツ(布片 1곳) | 8 | 표준 낱말 조합(출처 미확인) |
| Design 형상 | design shape | デザイン形状 | 3 | 표준 낱말 조합(출처 미확인) |

### 애매해서 원문으로 둔 것 (형건님 결정)

- 책 원문 인용 «치수는 적당하게» · «적당히» · «소매 아랫점 위치를 변경해서 조정» · «원래 암홀 둘레에 연결» · «SP 가 각지지 않도록 완만하게 수정» — 인용이라 en/ja 툴팁 안에 **한국어 그대로** 남겼다(11키). 책 이름 [패턴학교]·쪽수도 그대로. 앱 메뉴를 가리키는 «디자인 시작»·«적용»·«프로젝트 저장»·«PDF로 저장»은 번역했다.
- 언어 버튼 «한국어»(`header.ax-lang.button-1`)는 세 언어 모두 «한국어».
- `inspector.insp.sel-cap-formula-opt-recommended` «추천식» = Recommended / 推奨式.

### 검사

- `i18nKeysCheck`: 번역을 끝낸 영역(`DONE`)은 빠진 키 0 · 복수형 갈래까지 자리표시자 같음 · 태그 없음 · 줄 수 · ko 순서 · 한글 잔여 없음 · en/ja 화면에서 `i18n.ko` 는 2,539키 모두 한국어. 새 suite 없음(runAll 수 그대로).
- `i18nSavedBytesCheck`: 실제 en·ja 사전으로 저장 — 저장 JSON·지문·완료 hash·소매·칼라·재단·인쇄(«확인할 것» 제외) = ko 기준(`I18N_LANG`). 기준 파일 무변경.
- 통과: `i18nKeysCheck` 75 · `i18nMsgCheck` 38 · `i18nSavedBytesCheck` 29 · `i18nErrCheck` 33 · `i18nLogicTextCheck` 19 · `appleUiCheck` 39 · `cutDxfCheck` 52 × none/ko/en/ja(DXF 3종 바이트 같음) · `cutPrintCheck` 73.
- 하지 않은 것: 전체 runAll · 브라우저(화면 넘침·잘림 포함) — 지시대로 3-4 에서.

### 긴 문구 (좁은 요소 292키 중 ko 보다 긴 것 · 글자 수 · 차이 순)

title·aria·placeholder·안내 문장·대화상자는 뺐다. 글자 수라서 ja·ko 의 전각 폭과 en 의 반각 폭은 다르다.

#### en (286)

| 키 | ko | en | 글자 수 | 차이 |
|---|---|---|---|---|
| `inspector.row-sleeve-z.span-1` | 책 수치 (P.55 아래 · 소매길이 = 위 공용 칸, 기본 12 · 끝 내림 없음) | Book values (P.55 bottom · sleeve length = shared field above, default 12 · no end drop) | 47 → 88 | +41 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-underarm-width-cm-label` | 앞 소매 아랫점 (폭선 위 중심에서, cm) | Front sleeve underarm point (on width line from center, cm) | 24 → 59 | +35 |
| `inspector.row-sleeve-y.span-1` | 책 수치 (P.55 위 · 소매길이 = 위 공용 칸, 기본 5) | Book values (P.55 top · sleeve length = shared field above, default 5) | 35 → 70 | +35 |
| `inspector.row-sleeve-v.inp-sleeve-v-back-underarm-width-cm-label` | 뒤 소매 아랫점 (폭선 위 중심에서, cm) | Back sleeve underarm point (on width line from center, cm) | 24 → 58 | +34 |
| `inspector.row-sleeve-x.span-2` | 구현 관례 (책에 수치 없음 · 수정 가능 시안값) | App convention (no value in the book · editable option values) | 28 → 62 | +34 |
| `inspector.insp.inp-pocket-fold-label` | 입구 접어박기 (cm · 앱 초깃값, 교재 수치 아님) | Opening fold-and-stitch (cm · app default, not a textbook value) | 30 → 64 | +34 |
| `inspector.insp.inp-pocket-tip-label` | 밑각 (cm · 옆 수직선 끝~맨아래 중심) | Bottom point (cm · end of vertical side ~ bottom center) | 24 → 56 | +32 |
| `inspector.insp.inp-button-start-label` | 첫 단추 (목점에서 cm) | First button (cm from front neck point (FNP)) | 14 → 45 | +31 |
| `inspector.row-sleeve-u.inp-sleeve-u-front-star1-label` | 앞 암홀 접점1 위치 (암홀 호 비율) | Front armhole contact 1 position (armhole arc ratio) | 21 → 52 | +31 |
| `inspector.row-sleeve-u.inp-sleeve-u-front-star2-label` | 앞 암홀 접점2 위치 (암홀 호 비율) | Front armhole contact 2 position (armhole arc ratio) | 21 → 52 | +31 |
| `inspector.insp.inp-button-end-label` | 끝 단추 (목점에서 cm) | Last button (cm from front neck point (FNP)) | 14 → 44 | +30 |
| `inspector.row-sleeve-v.span-2` | 이번 확정 시안 설정값 (일반 공식 아님) | Settings of this final option (not a general formula) | 23 → 53 | +30 |
| `inspector.row-sleeve-u.inp-sleeve-u-back-star-label` | 뒤 암홀 접점 위치 (암홀 호 비율) | Back armhole contact position (armhole arc ratio) | 20 → 49 | +29 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-lower-join-cm-label` | 앞 암홀 합류 (암홀 아랫점 위, cm) | Front armhole join (above armhole bottom point, cm) | 22 → 51 | +29 |
| `inspector.row-sleeve-h-ref.label-1` | 비교: 벌리기 전 도안(참고) | Compare: pattern before spreading (reference) | 16 → 45 | +29 |
| `inspector.row-sleeve-t.inp-sleeve-t-side-dart-drop-cm-label` | 옆 다트 위치 (암홀 아랫점 아래, cm) | Side dart position (below armhole bottom point, cm) | 23 → 51 | +28 |
| `inspector.row-sleeve-v.inp-sleeve-v-back-lower-join-cm-label` | 뒤 암홀 합류 (암홀 아랫점 위, cm) | Back armhole join (above armhole bottom point, cm) | 22 → 50 | +28 |
| `inspector.row-sleeve-y.inp-sleeve-y-side-dart-drop-cm-label` | 옆 다트 위치 (암홀 아랫점에서, cm) | Side dart position (from armhole bottom point, cm) | 22 → 50 | +28 |
| `inspector.insp.inp-sleeve-cuff-label` | 소매부리 완성둘레 (cm) | Finished sleeve opening circumference (cm) | 14 → 42 | +28 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-bulge-cm-label` | 앞 달림선 부풂 (cm) | Front sleeve attachment line bulge (cm) | 13 → 39 | +26 |
| `inspector.row-sleeve-y.inp-sleeve-y-join-from-bottom-cm-label` | 합류점 J (암홀 아랫점에서 호, cm) | Join point J (arc from armhole bottom point, cm) | 22 → 48 | +26 |
| `cut.cut-seam-card.cut-seam-kind-opt-seam` | 봉제선(시접 있음) | Stitching line (with seam allowance) | 10 → 36 | +26 |
| `inspector.row-sleeve-n-cut.inp-sleeve-n-cut-label` | 절개 위치 (중심선 좌우 각, cm) | Slash position (each side of center line, cm) | 20 → 45 | +25 |
| `inspector.insp.inp-sleeve-bicep-label` | 위팔 완성둘레 (cm) | Finished upper arm circumference (cm) | 12 → 37 | +25 |
| `inspector.row-sleeve-x.inp-sleeve-x-neck-dart-ratio-label` | 목 다트 위치 (목둘레 SNP 에서 비율) | Neck dart position (ratio from SNP on neckline) | 23 → 47 | +24 |
| `inspector.insp.label-10` | 소매단둘레 | Sleeve opening circumference | 5 → 28 | +23 |
| `inspector.row-sleeve-r.inp-sleeve-r-cap-height-cm-label` | 소매통선 위치 (새 SP 에서, cm) | Sleeve width line position (from new SP, cm) | 21 → 44 | +23 |
| `inspector.row-sleeve-n-stitch.inp-sleeve-n-stitch-label` | 박기 끝 (소맷부리에서, cm) | Stitching end (from sleeve opening, cm) | 17 → 39 | +22 |
| `inspector.row-sleeve-t.inp-sleeve-t-slope-run-cm-label` | 경사 안내 (어깨선 연장, cm) | Slope guide (shoulder line extended, cm) | 18 → 40 | +22 |
| `inspector.row-sleeve-t.inp-sleeve-t-cuff-ratio-label` | 소맷부리 (뒤 소매통 ×) | Sleeve opening (back sleeve width ×) | 14 → 36 | +22 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-under-handle-ratio-label` | 앞 소매 아래 곡선 핸들 비 | Front sleeve lower curve handle ratio | 15 → 37 | +22 |
| `inspector.row-sleeve-w.span-2` | 시안 설정값 (일반 공식 아님) | Option settings (not a general formula) | 17 → 39 | +22 |
| `canvas.main.span-2` | 빈 곳 드래그 · 두 손가락으로 이동 | Drag an empty area · pan with two fingers | 20 → 41 | +21 |
| `inspector.row-sleeve-v.inp-sleeve-v-back-under-handle-ratio-label` | 뒤 소매 아래 곡선 핸들 비 | Back sleeve lower curve handle ratio | 15 → 36 | +21 |
| `inspector.row-sleeve-v.inp-sleeve-v-shoulder-fair-cm-label` | 다듬기 — 뒤 어깨 닫은 자리 (cm) | Smoothing — closed back shoulder dart (cm) | 21 → 42 | +21 |
| `inspector.insp.inp-body-bust-ease-label` | 품·여유량 (cm) | Body width · wearing ease (cm) | 10 → 30 | +20 |
| `inspector.row-sleeve-r.inp-sleeve-r-armhole-handle-label` | 몸판 암홀 부푼 정도 (핸들 × 현) | Bodice armhole fullness (handle × chord) | 20 → 40 | +20 |
| `inspector.row-sleeve-t.inp-sleeve-t-front-star1-label` | 앞 ★1 위치 (암홀 호 비율) | Front ★1 position (armhole arc ratio) | 17 → 37 | +20 |
| `inspector.row-sleeve-t.inp-sleeve-t-front-star2-label` | 앞 ★2 위치 (암홀 호 비율) | Front ★2 position (armhole arc ratio) | 17 → 37 | +20 |
| `inspector.insp.inp-pocket-cx-label` | 앞중심에서 주머니 가운데까지 (cm · 앱 초깃값) | Center front to pocket center (cm · app default) | 28 → 48 | +20 |
| `inspector.row-sleeve-s.inp-sleeve-s-cap-gather-side-cm-label` | 띠 바깥 개더 범위 각 (cm) | Gather range outside band, each (cm) | 17 → 36 | +19 |
| `inspector.row-sleeve-t.inp-sleeve-t-front-slope-drop-cm-label` | 경사 직각 앞 (cm) | Slope perpendicular, front (cm) | 12 → 31 | +19 |
| `inspector.row-sleeve-t.inp-sleeve-t-cap-height-ratio-label` | 소매산 높이 (평균 어깨 길이 ×) | Cap height (average shoulder length ×) | 19 → 38 | +19 |
| `inspector.row-sleeve-t.inp-sleeve-t-back-star-label` | 뒤 ★ 위치 (암홀 호 비율) | Back ★ position (armhole arc ratio) | 16 → 35 | +19 |
| `inspector.row-sleeve-u.inp-sleeve-u-front-slope-drop-cm-label` | 경사 직각 앞 ★ (cm) | Slope perpendicular, front ★ (cm) | 14 → 33 | +19 |
| `inspector.row-sleeve-v.inp-sleeve-v-release-handle-ratio-label` | 뒤 해제 곡선 핸들 비 | Back release curve handle ratio | 12 → 31 | +19 |
| `inspector.row-sleeve-v.inp-sleeve-v-cuff-fair-cm-label` | 다듬기 — 소맷부리 모서리 (cm) | Smoothing — sleeve opening corner (cm) | 19 → 38 | +19 |
| `inspector.insp.inp-collar-body-projection-label` | 칼라 앞끝 돌출 (cm) | Collar front end projection (cm) | 13 → 32 | +19 |
| `cut.cut-view.cut-defaults` | 기본 시접 1cm · 골선 0cm | Default seam allowance 1cm · fold 0cm | 18 → 37 | +19 |
| `inspector.row-sleeve-palm.inp-sleeve-palm-label` | 손바닥 둘레 (cm, 선택) | Palm circumference (cm, optional) | 15 → 33 | +18 |
| `inspector.row-sleeve-upper-arm.inp-sleeve-upper-arm-label` | 위팔 둘레 (cm) | Upper arm circumference (cm) | 10 → 28 | +18 |
| `inspector.row-sleeve-r.inp-sleeve-r-cap-handle-label` | 소매산 부푼 정도 (핸들 × 현) | Sleeve cap fullness (handle × chord) | 18 → 36 | +18 |
| `inspector.row-sleeve-t.inp-sleeve-t-back-slope-drop-cm-label` | 경사 직각 뒤 (cm) | Slope perpendicular, back (cm) | 12 → 30 | +18 |
| `inspector.row-sleeve-u.inp-sleeve-u-back-slope-drop-cm-label` | 경사 직각 뒤 ★ (cm) | Slope perpendicular, back ★ (cm) | 14 → 32 | +18 |
| `inspector.row-sleeve-v.inp-sleeve-v-lower-handle-ratio-label` | 몸판 아래 곡선 핸들 (현 ×) | Bodice lower curve handle (chord ×) | 17 → 35 | +18 |
| `inspector.insp.label-22` | 제도 치수 표시 | Show drafting measurements | 8 → 26 | +18 |
| `canvas.line-quick-bar.line-quick-boundary` | 외곽 대체 미리보기 | Preview outline replacement | 10 → 27 | +17 |
| `inspector.insp.btn-generate` | 패턴 생성 / 다시 계산 | Generate / recalculate pattern | 13 → 30 | +17 |
| `inspector.row-sleeve-v.inp-sleeve-v-release-beyond-ap-cm-label` | 뒤 해제 곡선 끝 (Ap 너머, cm) | Back release curve end (beyond Ap, cm) | 21 → 38 | +17 |
| `inspector.row-sleeve-y.inp-sleeve-y-drop-cm-label` | 끝 내림 (연장선 직각, cm) | End drop (square to extension, cm) | 17 → 34 | +17 |
| `inspector.insp.div-2` | 계산·정합 결과 | Calculation · fit results | 8 → 25 | +17 |
| `inspector.insp.btn-pocket-book` | 교재 도해 값(15·16·3) | Textbook diagram values (15·16·3) | 16 → 33 | +17 |
| `inspector.row-sleeve-h-pieces.label-1` | 원래 종이 조각(녹색) | Original paper pieces (green) | 12 → 29 | +17 |
| `inspector.row-sleeve-ref.label-1` | 원형 소매 비교 | Compare with block sleeve | 8 → 25 | +17 |
| `inspector.insp.inp-body-waist-offset-label` | 허리 옆선 이동 (cm) | Side seam shift at waist (cm) | 13 → 29 | +16 |
| `inspector.row-sleeve-o-inner.inp-sleeve-o-inner-label` | 안쪽 절개 (중심에서 좌우 각, cm) | Inner slash (each side of center, cm) | 21 → 37 | +16 |
| `inspector.insp.label-20` | 앞 주머니 (오각 패치) | Front pocket (pentagon patch) | 13 → 29 | +16 |
| `inspector.insp.inp-pocket-top-label` | 가슴선에서 입구까지 (cm · 앱 초깃값) | Bust line to opening (cm · app default) | 23 → 39 | +16 |
| `inspector.insp.div-3` | 몸판과 소매를 드래그해 이동할 수 있습니다 | Drag the bodice and sleeve to move them | 23 → 39 | +16 |
| `inspector.insp.label-12` | 소매산 보정 | Sleeve cap adjustment | 6 → 21 | +15 |
| `inspector.insp.label-15` | 앞여밈 단추 | Front closure buttons | 6 → 21 | +15 |
| `inspector.row-sleeve-t.inp-sleeve-t-front-cap-in-cm-label` | 소매산 차이 앞 아래 (소매 쪽, cm) | Lower front cap gap (sleeve side, cm) | 22 → 37 | +15 |
| `inspector.row-sleeve-p-flare.inp-sleeve-p-flare-label` | 플레어 계수 (× 소매통) | Flare factor (× sleeve width) | 14 → 29 | +15 |
| `inspector.insp.inp-collar-body-front-width-label` | 칼라 끝 사선 길이 (cm) | Collar point slant length (cm) | 15 → 30 | +15 |
| `cut.cut-seam-card.cut-seam-kind-opt-fold` | 골선(시접 0) | Fold (seam allowance 0) | 8 → 23 | +15 |
| `canvas.insp.label-5` | 곡선핸들 전체리셋 | Reset all curve handles | 9 → 23 | +14 |
| `inspector.insp.label-8` | 등길이 | Back waist length | 3 → 17 | +14 |
| `inspector.insp.inp-body-hem-offset-label` | 밑단 옆선 이동 (cm) | Side seam shift at hem (cm) | 13 → 27 | +14 |
| `inspector.insp.label-14` | 앞중심 여밈 | Center front closure | 6 → 20 | +14 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-wrist-label` | 손목 둘레 (cm) | Wrist circumference (cm) | 10 → 24 | +14 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-star-above-m-cm-label` | 앞 ★ 위치 (M 위, cm) | Front ★ position (above M, cm) | 16 → 30 | +14 |
| `inspector.row-sleeve-z.inp-sleeve-z-side-leg-cm-label` | 둥글림 옆선 아래 C → H (cm) | Rounding down side seam C → H (cm) | 20 → 34 | +14 |
| `inspector.row-sleeve-o-spacing.inp-sleeve-o-spacing-label` | 절개 간격 (안쪽 → 바깥, cm) | Slash spacing (inner → outer, cm) | 19 → 33 | +14 |
| `inspector.insp.btn-reset-sleeve` | 원형 소매로 | Back to block sleeve | 6 → 20 | +14 |
| `inspector.insp.inp-collar-stand-height-label` | 밴드 폭 (cm) | Collar stand width (cm) | 9 → 23 | +14 |
| `inspector.insp.sel-pocket-side-label` | 다는 앞판 (착용자 기준) | Front bodice side (wearer's) | 14 → 28 | +14 |
| `cut.cut-view.btn-cut-widths` | 시접량 표시 | Show seam allowances | 6 → 20 | +14 |
| `inspector.row-peplum-info.label-1` | 제작 정보 표시 | Show construction info | 8 → 22 | +14 |
| `canvas.line-quick-bar.line-quick-reflect` | 몸판 외곽으로 반영 | Apply to bodice outline | 10 → 23 | +13 |
| `canvas.line-quick-bar.line-quick-complete-bodice` | 몸판 모양 완료 | Complete bodice shape | 8 → 21 | +13 |
| `inspector.insp.summary-1` | 원형 · 치수 | Block · Measurements | 7 → 20 | +13 |
| `inspector.seam-match-card.span-1` | 맞춤 길이 | Seam match lengths | 5 → 18 | +13 |
| `inspector.insp.sel-bodice-preset-label` | 세부 제도 | Drafting variation | 5 → 18 | +13 |
| `inspector.insp.inp-body-waist-dart-total-label` | 허리 다트량 (cm · 봉제 a·b·d·e) | Waist dart intake (cm · sewn a·b·d·e) | 24 → 37 | +13 |
| `inspector.insp.inp-body-waist-target-label` | 목표 완성 허리 (cm) | Target finished waist (cm) | 13 → 26 | +13 |
| `inspector.insp.inp-placket-overlap-label` | 여밈분 (cm) | Button extension (cm) | 8 → 21 | +13 |
| `inspector.row-sleeve-r.inp-sleeve-r-shoulder-ext-cm-label` | 어깨 연장 (cm) | Shoulder extension (cm) | 10 → 23 | +13 |
| `inspector.row-sleeve-r.inp-sleeve-r-elbow-girth-cm-label` | 팔꿈치 둘레 (cm) | Elbow circumference (cm) | 11 → 24 | +13 |
| `inspector.row-sleeve-r.inp-sleeve-r-hem-drop-cm-label` | 소맷부리 아래 (cm) | Below sleeve opening (cm) | 12 → 25 | +13 |
| `inspector.row-sleeve-v.inp-sleeve-v-back-star-above-m-cm-label` | 뒤 ★ 위치 (M 위, cm) | Back ★ position (above M, cm) | 16 → 29 | +13 |
| `inspector.insp.btn-complete-sleeve` | 소매 모양 완료 | Complete sleeve shape | 8 → 21 | +13 |
| `inspector.insp.inp-hood-head-label` | 머리 둘레 (cm) | Head circumference (cm) | 10 → 23 | +13 |
| `inspector.insp.btn-complete-collar` | 칼라 모양 완료 | Complete collar shape | 8 → 21 | +13 |
| `inspector.insp.btn-design-compose` | 디자인 외곽 합성 | Compose design outline | 9 → 22 | +13 |
| `header.menu-view.chk-dep-label` | 종속선 | Dependent lines | 3 → 15 | +12 |
| `canvas.main.btn-dart-move` | 다트이동 시작 | Start dart transfer | 7 → 19 | +12 |
| `inspector.insp.label-11` | 소매산 공식 | Sleeve cap formula | 6 → 18 | +12 |
| `inspector.insp.label-13` | 다트 총량 (cm) | Total dart intake (cm) | 10 → 22 | +12 |
| `inspector.insp.inp-button-count-label` | 단추 개수 | Number of buttons | 5 → 17 | +12 |
| `inspector.row-sleeve-h-palm.inp-sleeve-h-palm-label` | 손바닥 둘레 (cm) | Palm circumference (cm) | 11 → 23 | +12 |
| `inspector.row-sleeve-q-ratio.inp-sleeve-q-ratio-label` | 소매산 높이 비율 (기본 1/4 · 1/4 ~ 3/4) | Cap height ratio (default 1/4 · 1/4 ~ 3/4) | 30 → 42 | +12 |
| `inspector.row-sleeve-r.inp-sleeve-r-sleeve-length-cm-label` | 소매 길이 (새 SP 에서, cm) | Sleeve length (from new SP, cm) | 19 → 31 | +12 |
| `inspector.row-sleeve-t.inp-sleeve-t-cap-out-cm-label` | 소매산 차이 위 (몸판 쪽, cm) | Upper cap gap (bodice side, cm) | 19 → 31 | +12 |
| `canvas.dart-prop-source-row.label-1` | 소스 다트각 | Source dart angle | 6 → 17 | +11 |
| `inspector.insp.inp-neck-front-depth-label` | 앞목 깊이 (cm) | Front neck depth (cm) | 10 → 21 | +11 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-width-label` | 커프스 완성 폭 (cm) | Finished cuff width (cm) | 13 → 24 | +11 |
| `inspector.row-sleeve-z.inp-sleeve-z-bulge-front-cm-label` | 부풀림 앞 (가이드 E–C 에서, cm) | Bulge, front (from guide E–C, cm) | 22 → 33 | +11 |
| `inspector.insp.btn-sleeve-cap-revert` | 기본 소매산으로 돌아가기 | Back to basic sleeve cap | 13 → 24 | +11 |
| `inspector.insp.inp-hood-measure-label` | 후드 치수 (cm) | Hood measurement (cm) | 10 → 21 | +11 |
| `inspector.insp.btn-collar-body-revert` | 수치형으로 돌아가기 | Back to numeric shape | 10 → 21 | +11 |
| `inspector.insp.btn-design-line` | 선·곡선 그리기 | Draw lines · curves | 8 → 19 | +11 |
| `canvas.main.span-3` | + 드래그 · 두 손가락으로 이동 | + drag · pan with two fingers | 18 → 29 | +11 |
| `header.menu-view.chk-dim-label` | 치수 | Measurements | 2 → 12 | +10 |
| `header.menu-view.chk-pattern-label` | 패턴선 | Pattern lines | 3 → 13 | +10 |
| `canvas.insp.label-4` | 소매산 리셋 | Reset sleeve cap | 6 → 16 | +10 |
| `canvas.dart-side-row.btn-dart-side-front` | 앞판 | Front bodice | 2 → 12 | +10 |
| `canvas.context-strip.label-3` | 전체 다트각 | Total dart angle | 6 → 16 | +10 |
| `inspector.insp.inp-neck-back-depth-label` | 뒤목 깊이 (cm) | Back neck depth (cm) | 10 → 20 | +10 |
| `inspector.insp.inp-button-diameter-label` | 단추 지름 (cm) | Button diameter (cm) | 10 → 20 | +10 |
| `inspector.insp.inp-button-hole-label` | 단춧구멍 길이 (cm) | Buttonhole length (cm) | 12 → 22 | +10 |
| `inspector.insp.label-16` | 몸판 완료 | Complete bodice | 5 → 15 | +10 |
| `inspector.row-sleeve-r.inp-sleeve-r-front-side-ease-cm-label` | 옆 여유 앞 (cm) | Side ease, front (cm) | 11 → 21 | +10 |
| `inspector.row-sleeve-x.inp-sleeve-x-sp-fair-cm-label` | SP 다듬기 폭 (cm) | SP smoothing width (cm) | 13 → 23 | +10 |
| `inspector.row-sleeve-z.inp-sleeve-z-bulge-back-cm-label` | 부풀림 뒤 (가이드 E–C 에서, cm) | Bulge, back (from guide E–C, cm) | 22 → 32 | +10 |
| `inspector.row-sleeve-tuck.inp-sleeve-tuck-label` | 턱 분량 (각, cm) | Tuck amount (each, cm) | 12 → 22 | +10 |
| `inspector.insp.btn-apply-cap` | 소매산 적용 | Apply sleeve cap | 6 → 16 | +10 |
| `inspector.insp.label-17` | 소매 완료 | Complete sleeve | 5 → 15 | +10 |
| `inspector.insp.inp-collar-front-rise-label` | 앞 중심 올림 (cm) | Center front rise (cm) | 12 → 22 | +10 |
| `inspector.insp.inp-collar-body-bow-label` | 외곽 휨 (cm) | Outer edge bow (cm) | 9 → 19 | +10 |
| `inspector.insp.btn-collar-body-manual` | 본체 직접 수정 | Edit body directly | 8 → 18 | +10 |
| `inspector.insp.label-19` | 칼라 완료 | Complete collar | 5 → 15 | +10 |
| `inspector.row-sleeve-cuff.label-1` | 커프스·트임 (P.91 ④ 덧단) | Cuff · slit (P.91 ④ placket) | 18 → 28 | +10 |
| `header.menu-view.chk-guide-label` | 안내점 | Guide points | 3 → 12 | +9 |
| `header.menu-file.label-2` | 마지막 저장선 | Last saved curve | 7 → 16 | +9 |
| `header.project-open-confirm.btn-confirm-open-project` | 교체하고 열기 | Replace and open | 7 → 16 | +9 |
| `canvas.insp.label-1` | 암홀선 | Armhole line | 3 → 12 | +9 |
| `canvas.dart-side-row.btn-dart-side-back` | 뒤판 | Back bodice | 2 → 11 | +9 |
| `canvas.context-strip.label-1` | 이동 가능각 | Available angle | 6 → 15 | +9 |
| `inspector.insp.label-9` | 소매길이 | Sleeve length | 4 → 13 | +9 |
| `inspector.insp.btn-complete-draft` | 원형 완료 | Complete block | 5 → 14 | +9 |
| `inspector.insp.btn-complete-design` | Design 형상 완료 | Complete design shape | 12 → 21 | +9 |
| `inspector.insp.inp-body-side-curve-label` | 옆선 곡선화 (0–1) | Side seam curve (0–1) | 12 → 21 | +9 |
| `inspector.neckline-cards.button-2` | 셔츠 목선 | Shirt neckline | 5 → 14 | +9 |
| `inspector.insp.inp-neck-square-width-label` | 가로폭 (cm) | Width across (cm) | 8 → 17 | +9 |
| `inspector.insp.btn-neck-revert` | 기본형으로 돌아가기 | Back to basic shape | 10 → 19 | +9 |
| `inspector.insp.btn-clear-placket` | 여밈 제거 | Remove closure | 5 → 14 | +9 |
| `inspector.insp.btn-clear-buttons` | 단추 제거 | Remove buttons | 5 → 14 | +9 |
| `inspector.insp.inp-sleeve-length-label` | 소매길이 (cm) | Sleeve length (cm) | 9 → 18 | +9 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-ease-label` | 여유량 (cm) | Wearing ease (cm) | 8 → 17 | +9 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-placket-width-label` | 덧단 폭 (cm) | Placket width (cm) | 9 → 18 | +9 |
| `inspector.row-sleeve-rise.inp-sleeve-rise-label` | 소매산 상승 (cm) | Sleeve cap rise (cm) | 11 → 20 | +9 |
| `inspector.row-sleeve-n-side.inp-sleeve-n-side-label` | 양옆 벌림 (각, cm) | Side spread (each, cm) | 13 → 22 | +9 |
| `inspector.row-sleeve-r.inp-sleeve-r-back-side-ease-cm-label` | 옆 여유 뒤 (cm) | Side ease, back (cm) | 11 → 20 | +9 |
| `inspector.insp.btn-apply-collar-body` | 칼라 본체 적용 | Apply collar body | 8 → 17 | +9 |
| `inspector.insp.div-1` | 제도 입력값 | Drafting inputs | 6 → 15 | +9 |
| `inspector.insp.btn-layout-sleeve-right` | 소매 오른쪽 | Sleeve to right | 6 → 15 | +9 |
| `cut.cut-view.btn-cut-back` | 디자인으로 | Back to design | 5 → 14 | +9 |
| `canvas.insp.btn-arm-edit` | 편집 시작 | Start editing | 5 → 13 | +8 |
| `canvas.line-quick-bar.line-quick-cancel` | 그리기 취소 | Cancel drawing | 6 → 14 | +8 |
| `canvas.line-quick-bar.line-quick-finish` | 그리기 완료 | Finish drawing | 6 → 14 | +8 |
| `canvas.line-quick-bar.line-quick-boundary-apply` | 외곽 반영 | Apply outline | 5 → 13 | +8 |
| `inspector.insp.sel-cap-formula-opt-recommended` | 추천식 | Recommended | 3 → 11 | +8 |
| `inspector.insp.dirty-state` | 패턴 생성 버튼을 누르세요 | Press Generate pattern | 14 → 22 | +8 |
| `inspector.neckline-cards.button-3` | 스탠드 F 목선 | Stand F neckline | 8 → 16 | +8 |
| `inspector.insp.inp-neck-corner-radius-label` | 모서리 둥글기 (cm) | Corner rounding (cm) | 12 → 20 | +8 |
| `inspector.insp.inp-placket-facing-label` | 안단 폭 (cm) | Facing width (cm) | 9 → 17 | +8 |
| `inspector.insp.btn-apply-placket` | 여밈 적용 | Apply closure | 5 → 13 | +8 |
| `inspector.insp.btn-apply-buttons` | 단추 적용 | Apply buttons | 5 → 13 | +8 |
| `inspector.row-sleeve-s.inp-sleeve-s-spread-cm-label` | 총 벌림 G (cm) | Total spread G (cm) | 11 → 19 | +8 |
| `inspector.row-sleeve-z.inp-sleeve-z-chord-leg-cm-label` | 둥글림 가이드 위 C → T (cm) | Rounding on guide C → T (cm) | 20 → 28 | +8 |
| `inspector.row-sleeve-o-spread.inp-sleeve-o-spread-label` | 벌림 (틈마다, cm) | Spread (per gap, cm) | 12 → 20 | +8 |
| `inspector.insp.inp-collar-body-width-label` | CB 칼라 폭 (cm) | CB collar width (cm) | 12 → 20 | +8 |
| `inspector.insp.btn-layout-center-body` | 몸판 중앙 | Center bodice | 5 → 13 | +8 |
| `inspector.insp.btn-design-select` | 선택·편집 | Select · edit | 5 → 13 | +8 |
| `header.menu-view.chk-base-label` | 기초선 | Base lines | 3 → 10 | +7 |
| `header.menu-view.chk-dart-waist-label` | 허리다트 | Waist darts | 4 → 11 | +7 |
| `header.menu-file.label-7` | 패턴 내보내기 | Export pattern | 7 → 14 | +7 |
| `canvas.insp.label-3` | 소매산 | Sleeve cap | 3 → 10 | +7 |
| `canvas.context-strip.label-5` | 현재 단계 | Current step | 5 → 12 | +7 |
| `canvas.line-quick-bar.line-quick-role-cut` | 절개선 | Style line | 3 → 10 | +7 |
| `canvas.line-quick-bar.line-quick-role-guide` | 보조선 | Guide line | 3 → 10 | +7 |
| `inspector.insp.inp-neck-width-label` | 목너비 (cm) | Neck width (cm) | 8 → 15 | +7 |
| `inspector.insp.inp-neck-curve-amount-label` | 곡선 정도 (0–1) | Curve amount (0–1) | 11 → 18 | +7 |
| `inspector.insp.inp-neck-v-depth-label` | V끝점 깊이 (cm) | V point depth (cm) | 11 → 18 | +7 |
| `inspector.insp.chk-button-no-hole-label` | 단춧구멍 없음 | No buttonholes | 7 → 14 | +7 |
| `inspector.row-sleeve-n-center.inp-sleeve-n-center-label` | 가운데 벌림 (cm) | Center spread (cm) | 11 → 18 | +7 |
| `inspector.row-sleeve-v.span-1` | 책 수치 (P.52 · P.142–143) | Book values (P.52 · P.142–143) | 23 → 30 | +7 |
| `inspector.row-sleeve-w.span-1` | 책 수치 (P.53 · P.142–143) | Book values (P.53 · P.142–143) | 23 → 30 | +7 |
| `inspector.row-sleeve-x.span-1` | 책 수치 (P.54 · P.144–145) | Book values (P.54 · P.144–145) | 23 → 30 | +7 |
| `inspector.insp.sel-sleeve-side-label` | 옆선 | Side seam | 2 → 9 | +7 |
| `inspector.insp.sel-sleeve-side-opt-gentle` | 완만 곡선 | Gentle curve | 5 → 12 | +7 |
| `inspector.insp.btn-apply-sleeve` | 소매 적용 | Apply sleeve | 5 → 12 | +7 |
| `inspector.insp.btn-apply-collar` | 칼라 적용 | Apply collar | 5 → 12 | +7 |
| `inspector.insp.btn-clear-pocket` | 주머니 해제 | Remove pocket | 6 → 13 | +7 |
| `header.menu.language` | 언어 | Language | 2 → 8 | +6 |
| `header.menu-file.label-1` | 곡선 저장 | Save curves | 5 → 11 | +6 |
| `header.menu-file.btn-save-project` | 파일로 저장 | Save to file | 6 → 12 | +6 |
| `canvas.line-quick-bar.line-quick-to-curve` | 곡선으로 | Make curve | 4 → 10 | +6 |
| `canvas.line-quick-bar.line-quick-split` | 파트 분리 | Split parts | 5 → 11 | +6 |
| `inspector.insp.btn-start-design` | 디자인 시작 | Start design | 6 → 12 | +6 |
| `inspector.insp.sel-bodice-family-label` | 몸판 라인 | Bodice line | 5 → 11 | +6 |
| `inspector.insp.sel-sleeve-family-label` | 소매 라인 | Sleeve line | 5 → 11 | +6 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-vent-length-label` | 트임 길이 (cm) | Slit length (cm) | 10 → 16 | +6 |
| `inspector.row-sleeve-elbow.inp-sleeve-elbow-label` | 팔꿈치 길이 EL (cm) | Elbow length EL (cm) | 14 → 20 | +6 |
| `inspector.row-sleeve-r.inp-sleeve-r-cuff-add-cm-label` | 커프스 더하기 (cm) | Cuff addition (cm) | 12 → 18 | +6 |
| `inspector.row-sleeve-v.inp-sleeve-v-sp-fair-cm-label` | 다듬기 — SP (cm) | Smoothing — SP (cm) | 13 → 19 | +6 |
| `inspector.insp.sel-sleeve-side-opt-straight` | 직선 | Straight | 2 → 8 | +6 |
| `inspector.insp.btn-sleeve-cap-manual` | 소매산 직접 수정 | Edit sleeve cap | 9 → 15 | +6 |
| `inspector.insp.sel-collar-family-label` | 칼라 종류 | Collar type | 5 → 11 | +6 |
| `inspector.insp.label-18` | 칼라 본체 | Collar body | 5 → 11 | +6 |
| `inspector.insp.btn-apply-pocket` | 주머니 적용 | Apply pocket | 6 → 12 | +6 |
| `inspector.insp.btn-layout-reset` | 배치 초기화 | Reset layout | 6 → 12 | +6 |
| `header.main.span-1` | 문화식 원형 | Bunka block | 6 → 11 | +5 |
| `header.stage-bar.stage-cut` | 재단 | Cutting | 2 → 7 | +5 |
| `header.menu-file.label-5` | 프로젝트 저장 | Save project | 7 → 12 | +5 |
| `header.menu-file.label-6` | 프로젝트 열기 | Open project | 7 → 12 | +5 |
| `canvas.context-strip.label-2` | 회전량 | Rotation | 3 → 8 | +5 |
| `canvas.line-quick-bar.line-quick-role-boundary` | 외곽 | Outline | 2 → 7 | +5 |
| `inspector.insp.btn-apply-bodice-preset` | 라인 적용 | Apply line | 5 → 10 | +5 |
| `inspector.neckline-cards.button-1` | 원형 유지 | Keep block | 5 → 10 | +5 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-tip-label` | 뾰족 끝 높이 (cm) | Point height (cm) | 12 → 17 | +5 |
| `inspector.row-sleeve-drop.inp-sleeve-drop-label` | ★ 가운데 내림 (cm) | ★ Center drop (cm) | 13 → 18 | +5 |
| `inspector.row-sleeve-star.inp-sleeve-star-label` | ★ 가운데 상승 (cm) | ★ Center rise (cm) | 13 → 18 | +5 |
| `cut.cut-view.btn-cut-fit-sel` | 조각 보기 | View piece | 5 → 10 | +5 |
| `cut.cut-view.btn-cut-print` | 인쇄·DXF | Print · DXF | 6 → 11 | +5 |
| `header.stage-bar.button-3` | 출력 | Output | 2 → 6 | +4 |
| `header.main.button-3` | 화면 초기화 | Reset view | 6 → 10 | +4 |
| `header.menu-file.button-3` | JSON 다운로드 | Download JSON | 9 → 13 | +4 |
| `header.menu-file.btn-open-project` | 파일 열기 | Open file | 5 → 9 | +4 |
| `header.project-open-confirm.btn-cancel-open-project` | 취소 | Cancel | 2 → 6 | +4 |
| `header.menu-file.button-5` | DXF 다운로드 | Download DXF | 8 → 12 | +4 |
| `canvas.main.mode-body` | 몸판 | Bodice | 2 → 6 | +4 |
| `canvas.main.mode-sleeve` | 소매 | Sleeve | 2 → 6 | +4 |
| `canvas.insp.label-2` | 네크라인 | Neckline | 4 → 8 | +4 |
| `canvas.context-strip.label-4` | 대상 | Target | 2 → 6 | +4 |
| `inspector.design-subtabs.button-2` | 칼라 | Collar | 2 → 6 | +4 |
| `inspector.design-subtabs.button-3` | 디테일 | Details | 3 → 7 | +4 |
| `inspector.insp.inp-body-hem-extension-label` | 엉덩이 길이 (cm) | Hip length (cm) | 11 → 15 | +4 |
| `inspector.neckline-cards.button-5` | V넥 | V-neck | 2 → 6 | +4 |
| `inspector.insp.btn-neck-manual` | 세부 수정 | Fine-tune | 5 → 9 | +4 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-overlap-label` | 여밈량 (cm) | Overlap (cm) | 8 → 12 | +4 |
| `inspector.insp.inp-sleeve-cap-height-label` | 소매산 높이 (cm) | Cap height (cm) | 11 → 15 | +4 |
| `inspector.insp.btn-reset-collar-body` | 본체 초기화 | Reset body | 6 → 10 | +4 |
| `inspector.insp.inp-pocket-w-label` | 폭 (cm) | Width (cm) | 6 → 10 | +4 |
| `inspector.insp.inp-pocket-h-label` | 높이 (cm) | Height (cm) | 7 → 11 | +4 |
| `inspector.insp.label-21` | 배치 | Layout | 2 → 6 | +4 |
| `cut.cut-seam-card.label-1` | 폭 | Width | 1 → 5 | +4 |
| `header.stage-bar.button-1` | 원형 | Block | 2 → 5 | +3 |
| `header.stage-bar.button-2` | 디자인 | Design | 3 → 6 | +3 |
| `header.ax-theme.button-1` | 시스템 | System | 3 → 6 | +3 |
| `header.ax-theme.button-2` | 밝게 | Light | 2 → 5 | +3 |
| `header.menu-file.label-3` | 데이터 내보내기 | Export data | 8 → 11 | +3 |
| `header.menu-file.label-4` | 데이터 가져오기 | Import data | 8 → 11 | +3 |
| `canvas.insp.button-1` | 리셋 | Reset | 2 → 5 | +3 |
| `canvas.context-strip.btn-dart-apply` | 적용 | Apply | 2 → 5 | +3 |
| `canvas.line-quick-bar.line-quick-boundary-undo` | 반영 되돌리기 | Undo apply | 7 → 10 | +3 |
| `canvas.line-quick-bar.line-quick-expand` | 도구 | Tools | 2 → 5 | +3 |
| `inspector.neckline-cards.button-6` | 스퀘어 | Square | 3 → 6 | +3 |
| `inspector.insp.btn-reset-body-length` | 0으로 초기화 | Reset to 0 | 7 → 10 | +3 |
| `cut.cut-view.btn-cut-fit` | 전체 보기 | View all | 5 → 8 | +3 |
| `cut.cut-seam-card.btn-cut-seam-close` | 닫기 | Close | 2 → 5 | +3 |
| `header.menu-view.summary-1` | 보기 | View | 2 → 4 | +2 |
| `header.menu-file.summary-1` | 파일 | File | 2 → 4 | +2 |
| `header.menu-file.button-1` | 저장 | Save | 2 → 4 | +2 |
| `header.menu-file.save-count` | 저장 0건 | 0 saved | 5 → 7 | +2 |
| `inspector.insp.sel-cap-formula-opt-culture` | 문화식 | Bunka | 3 → 5 | +2 |
| `inspector.neckline-cards.button-4` | 라운드 | Round | 3 → 5 | +2 |
| `inspector.neckline-cards.button-7` | 보트 | Boat | 2 → 4 | +2 |
| `inspector.insp.btn-reset-collar` | 초기화 | Reset | 3 → 5 | +2 |
| `inspector.insp.sel-pocket-side-opt-left` | 왼쪽 | Left | 2 → 4 | +2 |
| `inspector.insp.sel-pocket-side-opt-right` | 오른쪽 | Right | 3 → 5 | +2 |
| `cut.cut-seam-card.cut-seam-kind-wrap` | 종류 | Type | 2 → 4 | +2 |
| `header.ax-theme.button-3` | 어둡게 | Dark | 3 → 4 | +1 |
| `canvas.main.mode-all` | 전체 | All | 2 → 3 | +1 |
| `canvas.line-quick-bar.line-quick-more` | 더보기 | More | 3 → 4 | +1 |
| `inspector.insp.label-7` | W 허리둘레 | W Waist | 6 → 7 | +1 |

#### ja (99)

| 키 | ko | ja | 글자 수 | 차이 |
|---|---|---|---|---|
| `inspector.insp.inp-button-start-label` | 첫 단추 (목점에서 cm) | 第1ボタン (フロントネックポイント(FNP)から cm) | 14 → 29 | +15 |
| `inspector.insp.inp-button-end-label` | 끝 단추 (목점에서 cm) | 最終ボタン (フロントネックポイント(FNP)から cm) | 14 → 29 | +15 |
| `canvas.line-quick-bar.line-quick-boundary` | 외곽 대체 미리보기 | 輪郭線の置き換えをプレビュー | 10 → 14 | +4 |
| `header.menu-view.chk-dart-waist-label` | 허리다트 | ウエストダーツ | 4 → 7 | +3 |
| `header.project-open-confirm.btn-cancel-open-project` | 취소 | キャンセル | 2 → 5 | +3 |
| `inspector.insp.dirty-state` | 패턴 생성 버튼을 누르세요 | パターン生成ボタンを押してください | 14 → 17 | +3 |
| `inspector.insp.inp-body-waist-target-label` | 목표 완성 허리 (cm) | 目標出来上がりウエスト (cm) | 13 → 16 | +3 |
| `inspector.insp.inp-neck-back-depth-label` | 뒤목 깊이 (cm) | 後ろ衿ぐりの深さ (cm) | 10 → 13 | +3 |
| `inspector.row-sleeve-v.inp-sleeve-v-back-star-above-m-cm-label` | 뒤 ★ 위치 (M 위, cm) | 後ろ ★ の位置 (M の上, cm) | 16 → 19 | +3 |
| `inspector.row-sleeve-o-spread.inp-sleeve-o-spread-label` | 벌림 (틈마다, cm) | 開き量 (すき間ごと, cm) | 12 → 15 | +3 |
| `inspector.insp.inp-sleeve-bicep-label` | 위팔 완성둘레 (cm) | 上腕の出来上がり回り (cm) | 12 → 15 | +3 |
| `cut.cut-seam-card.cut-seam-kind-opt-seam` | 봉제선(시접 있음) | 出来上がり線(縫い代あり) | 10 → 13 | +3 |
| `header.menu-view.chk-pattern-label` | 패턴선 | パターン線 | 3 → 5 | +2 |
| `header.menu-file.summary-1` | 파일 | ファイル | 2 → 4 | +2 |
| `header.menu-file.label-5` | 프로젝트 저장 | プロジェクトの保存 | 7 → 9 | +2 |
| `header.menu-file.label-6` | 프로젝트 열기 | プロジェクトを開く | 7 → 9 | +2 |
| `header.menu-file.btn-open-project` | 파일 열기 | ファイルを開く | 5 → 7 | +2 |
| `header.menu-file.label-7` | 패턴 내보내기 | パターンの書き出し | 7 → 9 | +2 |
| `canvas.insp.label-5` | 곡선핸들 전체리셋 | 曲線ハンドル全リセット | 9 → 11 | +2 |
| `canvas.insp.button-1` | 리셋 | リセット | 2 → 4 | +2 |
| `canvas.dart-side-row.btn-dart-side-back` | 뒤판 | 後ろ身頃 | 2 → 4 | +2 |
| `canvas.line-quick-bar.line-quick-more` | 더보기 | もっと見る | 3 → 5 | +2 |
| `canvas.line-quick-bar.line-quick-cancel` | 그리기 취소 | 描画をキャンセル | 6 → 8 | +2 |
| `inspector.design-subtabs.button-3` | 디테일 | ディテール | 3 → 5 | +2 |
| `inspector.seam-match-card.span-1` | 맞춤 길이 | 縫い合わせ寸法 | 5 → 7 | +2 |
| `inspector.insp.inp-body-bust-ease-label` | 품·여유량 (cm) | 身幅・ゆとり量 (cm) | 10 → 12 | +2 |
| `inspector.insp.inp-body-waist-dart-total-label` | 허리 다트량 (cm · 봉제 a·b·d·e) | ウエストダーツ量 (cm · 縫製 a·b·d·e) | 24 → 26 | +2 |
| `inspector.neckline-cards.button-5` | V넥 | Vネック | 2 → 4 | +2 |
| `inspector.insp.inp-neck-front-depth-label` | 앞목 깊이 (cm) | 前衿ぐりの深さ (cm) | 10 → 12 | +2 |
| `inspector.insp.label-15` | 앞여밈 단추 | 前打合せのボタン | 6 → 8 | +2 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-overlap-label` | 여밈량 (cm) | 持ち出し分 (cm) | 8 → 10 | +2 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-width-label` | 커프스 완성 폭 (cm) | カフスの出来上がり幅 (cm) | 13 → 15 | +2 |
| `inspector.row-sleeve-r.inp-sleeve-r-back-side-ease-cm-label` | 옆 여유 뒤 (cm) | 脇のゆとり 後ろ (cm) | 11 → 13 | +2 |
| `inspector.row-sleeve-r.inp-sleeve-r-armhole-handle-label` | 몸판 암홀 부푼 정도 (핸들 × 현) | 身頃の袖ぐりのふくらみ (ハンドル × 弦) | 20 → 22 | +2 |
| `inspector.row-sleeve-t.inp-sleeve-t-back-star-label` | 뒤 ★ 위치 (암홀 호 비율) | 後ろ ★ の位置 (袖ぐり弧の比率) | 16 → 18 | +2 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-star-above-m-cm-label` | 앞 ★ 위치 (M 위, cm) | 前 ★ の位置 (M の上, cm) | 16 → 18 | +2 |
| `inspector.row-sleeve-z.inp-sleeve-z-bulge-back-cm-label` | 부풀림 뒤 (가이드 E–C 에서, cm) | ふくらみ 後ろ (ガイド E–C から, cm) | 22 → 24 | +2 |
| `inspector.row-sleeve-o-spacing.inp-sleeve-o-spacing-label` | 절개 간격 (안쪽 → 바깥, cm) | 切り開きの間隔 (内側 → 外側, cm) | 19 → 21 | +2 |
| `inspector.insp.sel-sleeve-side-opt-gentle` | 완만 곡선 | ゆるやかな曲線 | 5 → 7 | +2 |
| `inspector.insp.inp-collar-body-bow-label` | 외곽 휨 (cm) | 輪郭線の反り (cm) | 9 → 11 | +2 |
| `inspector.insp.sel-pocket-side-label` | 다는 앞판 (착용자 기준) | 付ける前身頃 (着用者から見て) | 14 → 16 | +2 |
| `inspector.insp.inp-pocket-top-label` | 가슴선에서 입구까지 (cm · 앱 초깃값) | バストラインから口まで (cm · アプリ初期値) | 23 → 25 | +2 |
| `header.stage-bar.button-2` | 디자인 | デザイン | 3 → 4 | +1 |
| `header.main.button-3` | 화면 초기화 | 表示をリセット | 6 → 7 | +1 |
| `header.ax-theme.button-1` | 시스템 | システム | 3 → 4 | +1 |
| `header.ax-theme.button-2` | 밝게 | ライト | 2 → 3 | +1 |
| `header.menu-file.label-2` | 마지막 저장선 | 最後に保存した線 | 7 → 8 | +1 |
| `header.menu-file.button-3` | JSON 다운로드 | JSONダウンロード | 9 → 10 | +1 |
| `header.menu-file.btn-save-project` | 파일로 저장 | ファイルに保存 | 6 → 7 | +1 |
| `header.menu-file.button-5` | DXF 다운로드 | DXFダウンロード | 8 → 9 | +1 |
| `canvas.main.btn-dart-move` | 다트이동 시작 | ダーツ移動を開始 | 7 → 8 | +1 |
| `canvas.insp.label-1` | 암홀선 | 袖ぐり線 | 3 → 4 | +1 |
| `canvas.dart-side-row.btn-dart-side-front` | 앞판 | 前身頃 | 2 → 3 | +1 |
| `canvas.line-quick-bar.line-quick-role-cut` | 절개선 | 切替え線 | 3 → 4 | +1 |
| `canvas.line-quick-bar.line-quick-role-boundary` | 외곽 | 輪郭線 | 2 → 3 | +1 |
| `canvas.line-quick-bar.line-quick-to-curve` | 곡선으로 | 曲線に変換 | 4 → 5 | +1 |
| `canvas.line-quick-bar.line-quick-boundary-apply` | 외곽 반영 | 輪郭線に反映 | 5 → 6 | +1 |
| `canvas.line-quick-bar.line-quick-expand` | 도구 | ツール | 2 → 3 | +1 |
| `inspector.insp.sel-bodice-family-label` | 몸판 라인 | 身頃のライン | 5 → 6 | +1 |
| `inspector.insp.btn-apply-bodice-preset` | 라인 적용 | ラインを適用 | 5 → 6 | +1 |
| `inspector.insp.inp-body-waist-offset-label` | 허리 옆선 이동 (cm) | ウエスト脇線の移動 (cm) | 13 → 14 | +1 |
| `inspector.neckline-cards.button-2` | 셔츠 목선 | シャツ衿ぐり | 5 → 6 | +1 |
| `inspector.neckline-cards.button-4` | 라운드 | ラウンド | 3 → 4 | +1 |
| `inspector.neckline-cards.button-6` | 스퀘어 | スクエア | 3 → 4 | +1 |
| `inspector.neckline-cards.button-7` | 보트 | ボート | 2 → 3 | +1 |
| `inspector.insp.inp-neck-width-label` | 목너비 (cm) | 衿ぐり幅 (cm) | 8 → 9 | +1 |
| `inspector.insp.inp-neck-curve-amount-label` | 곡선 정도 (0–1) | 曲線の度合い (0–1) | 11 → 12 | +1 |
| `inspector.insp.label-14` | 앞중심 여밈 | 前中心の打合せ | 6 → 7 | +1 |
| `inspector.insp.inp-placket-overlap-label` | 여밈분 (cm) | 打合い量 (cm) | 8 → 9 | +1 |
| `inspector.insp.btn-apply-placket` | 여밈 적용 | 打合せを適用 | 5 → 6 | +1 |
| `inspector.insp.btn-clear-placket` | 여밈 제거 | 打合せを削除 | 5 → 6 | +1 |
| `inspector.insp.inp-button-diameter-label` | 단추 지름 (cm) | ボタンの直径 (cm) | 10 → 11 | +1 |
| `inspector.insp.btn-apply-buttons` | 단추 적용 | ボタンを適用 | 5 → 6 | +1 |
| `inspector.insp.btn-clear-buttons` | 단추 제거 | ボタンを削除 | 5 → 6 | +1 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-ease-label` | 여유량 (cm) | ゆとり量 (cm) | 8 → 9 | +1 |
| `inspector.row-sleeve-cuff-inputs.inp-cuff-placket-width-label` | 덧단 폭 (cm) | 剣ボロの幅 (cm) | 9 → 10 | +1 |
| `inspector.row-sleeve-n-side.inp-sleeve-n-side-label` | 양옆 벌림 (각, cm) | 両脇の開き量 (各, cm) | 13 → 14 | +1 |
| `inspector.row-sleeve-r.inp-sleeve-r-front-side-ease-cm-label` | 옆 여유 앞 (cm) | 脇のゆとり 前 (cm) | 11 → 12 | +1 |
| `inspector.row-sleeve-s.inp-sleeve-s-cap-gather-side-cm-label` | 띠 바깥 개더 범위 각 (cm) | 帯の外側のギャザー範囲 各 (cm) | 17 → 18 | +1 |
| `inspector.row-sleeve-t.inp-sleeve-t-back-slope-drop-cm-label` | 경사 직각 뒤 (cm) | 傾斜の直角 後ろ (cm) | 12 → 13 | +1 |
| `inspector.row-sleeve-t.inp-sleeve-t-front-star1-label` | 앞 ★1 위치 (암홀 호 비율) | 前 ★1 の位置 (袖ぐり弧の比率) | 17 → 18 | +1 |
| `inspector.row-sleeve-t.inp-sleeve-t-front-star2-label` | 앞 ★2 위치 (암홀 호 비율) | 前 ★2 の位置 (袖ぐり弧の比率) | 17 → 18 | +1 |
| `inspector.row-sleeve-u.inp-sleeve-u-back-slope-drop-cm-label` | 경사 직각 뒤 ★ (cm) | 傾斜の直角 後ろ ★ (cm) | 14 → 15 | +1 |
| `inspector.row-sleeve-v.inp-sleeve-v-front-bulge-cm-label` | 앞 달림선 부풂 (cm) | 前付け線のふくらみ (cm) | 13 → 14 | +1 |
| `inspector.row-sleeve-v.inp-sleeve-v-lower-handle-ratio-label` | 몸판 아래 곡선 핸들 (현 ×) | 身頃の下側曲線のハンドル (弦 ×) | 17 → 18 | +1 |
| `inspector.row-sleeve-v.inp-sleeve-v-sp-fair-cm-label` | 다듬기 — SP (cm) | 線の修正 — SP (cm) | 13 → 14 | +1 |
| `inspector.row-sleeve-x.inp-sleeve-x-neck-dart-ratio-label` | 목 다트 위치 (목둘레 SNP 에서 비율) | 衿ぐりダーツの位置 (衿ぐりのSNPからの比率) | 23 → 24 | +1 |
| `inspector.row-sleeve-z.inp-sleeve-z-bulge-front-cm-label` | 부풀림 앞 (가이드 E–C 에서, cm) | ふくらみ 前 (ガイド E–C から, cm) | 22 → 23 | +1 |
| `inspector.row-sleeve-tuck.inp-sleeve-tuck-label` | 턱 분량 (각, cm) | タック分量 (各, cm) | 12 → 13 | +1 |
| `inspector.insp.inp-sleeve-cuff-label` | 소매부리 완성둘레 (cm) | 袖口の出来上がり回り (cm) | 14 → 15 | +1 |
| `inspector.insp.btn-reset-sleeve` | 원형 소매로 | 原型の袖に戻す | 6 → 7 | +1 |
| `inspector.insp.label-20` | 앞 주머니 (오각 패치) | 前ポケット (五角形パッチ) | 13 → 14 | +1 |
| `inspector.insp.inp-pocket-fold-label` | 입구 접어박기 (cm · 앱 초깃값, 교재 수치 아님) | 口の折り縫い (cm · アプリ初期値、教科書の数値ではない) | 30 → 31 | +1 |
| `inspector.insp.btn-apply-pocket` | 주머니 적용 | ポケットを適用 | 6 → 7 | +1 |
| `inspector.insp.btn-clear-pocket` | 주머니 해제 | ポケットを解除 | 6 → 7 | +1 |
| `inspector.insp.btn-design-compose` | 디자인 외곽 합성 | デザイン輪郭線を合成 | 9 → 10 | +1 |
| `cut.cut-view.btn-cut-widths` | 시접량 표시 | 縫い代量を表示 | 6 → 7 | +1 |
| `cut.cut-seam-card.btn-cut-seam-close` | 닫기 | 閉じる | 2 → 3 | +1 |
| `inspector.row-sleeve-cuff.label-1` | 커프스·트임 (P.91 ④ 덧단) | カフス・あき (P.91 ④ 剣ボロ) | 18 → 19 | +1 |

## 3-2 안내 note.* (2026-12-01)

- 기준 `98be096`. 앱 v2026.12.01.7 · `i18n.js ?v=`·`LOCALE_VER` 2026120107. `ko.js`·보호 파일·css 무변경.
- `note.*` 843키 중 **751키**를 채움(en 751 · ja 751). 2c 에서 생긴 **92키**(`18296d9` 56 + `6df25e9` 36)는 지시서대로 3-4 몫. 남은 allowMissing **en 1,297 · ja 1,297**(2,048 → 1,297 = note 92 + err 1,205).
- 복수형 갈래를 더한 키 없음. `{count}` 키(602·606 계열)는 «manual outline edits: {count}» 꼴로 피함.
- 메뉴·버튼을 «…» 로 가리키는 말은 3-1 값과 같은 글자(«Save project» · «Finish drawing» · «Apply outline» 등).

### 고른 표기(3-1 에 더해)

칼라 밴드·밴드 = collar stand / 台衿 · 위 칼라 = top collar / 羽根衿 · 칼라 달림선 = attachment line / 付け線 · 꺾임선 = roll line / 折り返し線 · 이음선 = seam line / 切替え線(패턴선 역할 «절개선» style line 과 en 만 다름) · 다트 이동 dart transfer / ダーツ移動 · 목옆점 = SNP.

### 쓴 «확인 필요» 후보

17 팔꿈치선(EL 그대로) · 21 소매통 · 24 소매 밑선 · 30 앞 AH 다트 · 31 옆 다트 · 32 목 다트 · 33 다트이동 · 45 이음선(seam line / 切替え線) · 46 절개·벌림 · 47 달림선 · 48 꺾임선(roll line) · 51 위 칼라(top collar / 羽根衿) · 53 셔츠 칼라(シャツカラー) · 58 여밈(closure) · 69 페플럼 · 70 후드 · 71 래글런·돌먼(ラグラン·ドルマン) · 77 재단 수량(cut quantity / 裁断枚数) — 모두 후보.

### 새 용어 표 (형건님 승인 전 · «쓴 키 수»는 그 말이 든 ko 키를 글자로 센 값)

| 한국어 | en 제안 | ja 제안 | 쓴 키 수 | 근거 |
|---|---|---|---|---|
| 김님(확정·승인·지시) | Kim | キム氏 | 15 | 사람 이름 · «확정» = confirmed by / 確定 |
| 처리 방법(닫는다 · 벌린다) | method (close · spread) | 処理方法(閉じる・開く) | 32 | 책 방법 이름 |
| 기준점을 잡고 잘라서 벌린다 · 평행으로 잘라서 벌린다 | slash and spread from a pivot point · slash and spread parallel | 基準点を決めて切り開く · 平行に切り開く | 32 안 | 책 방법 이름 · 용어집 46 |
| 맞댄다 · 맞대면서 벌린다 · 2곳 이상 맞댄다 | butt · butt while spreading · butt at 2 or more places | 突き合わせる · 突き合わせながら開く · 2か所以上突き合わせる | 27 | join 은 «합류»에 이미 씀 |
| 기준점(벌림·회전) | pivot point | 基準点 | 18 | 길이 측정 기준점은 reference point |
| 쐐기 · 틈 | wedge · gap | くさび · すき間 | 7 · 19 | 표준 낱말 |
| 박시 라인 · 셰이프트 라인 | boxy line · shaped line | ボクシーライン · シェイプトライン | 9 · 2 | 책 라인 이름 |
| 칼라 허리 | collar stand(2026-12-01 형건님 결정 · 처음 값 stand height / stand) | 衿腰 | 16 | 칼라 밴드(台衿)와 다른 뜻이나 en 은 같은 말 |
| 누임 | tilt | 寝かし | 7 | 테일러드 제도 |
| 깃아귀 | collar notch | 衿のきざみ | 3 | 너치(notch)와 나눔 |
| 꺾임 끝 | roll line end | 折り返し止まり | 1 | 용어집 48 에서 |
| 앞 윗끝 물림 | front top setback | 前上端の控え | 5 | 자리표시자 이름 {setback} |
| 앞 중심 올림 · 앞끝 | center front rise · front end/edge | 前中心の上げ · 前端 | 10 | 앞 값은 3-1 |
| 리본 · 칼라 달림 끝 | ribbon · collar attachment end | リボン · 衿付け止まり | 7 | 표준 낱말 |
| 플랫 · 세일러 · 보 · 윙 · 테일러드 · 숄 · 오픈 · 프릴 칼라 | flat · sailor · bow · wing · tailored · shawl · open · frill collar | フラット · セーラー · ボー · ウイング · テーラード · ショール · オープン · フリルカラー | 55 | 표준 종류 이름 |
| 타이트 · 퍼프 · 캡 · 프렌치 · 기모노 · 턱트 소매 | tight · puff · cap · French · kimono · tucked sleeve | タイト · パフ · キャップ · フレンチ · キモノ · タックトスリーブ | 35 안 | 표준 종류 이름 |
| 한 장 소매 · 두 장 소매 | one-piece · two-piece sleeve | 1枚袖 · 2枚袖 | 11 | 표준 낱말 |
| 몸판 일체형 | cut in one with the bodice | 身頃続き | 9 | 표준 표현 |
| 덧천 | gusset | まち | 5 | 표준 낱말 |
| 덧댐 · 파임 | added paper · hollow | 足し紙 · えぐれ | 6 | 종이 작업 말 |
| 다트 다리 · 다트 입구 · 다트 끝 | dart leg · dart opening · dart point | ダーツ線 · ダーツ口 · ダーツ止まり | 9 · 6 · 11 | 표준 낱말 |
| 반폭 | half width | 半幅 | 3 | 표준 낱말 |
| 파생 몸판 · 파생 외곽선 | derived bodice · derived outline | 派生身頃 · 派生輪郭線 | 13 | 앱 말 |
| 관리선 · 대체선 | control line · replacement line | 管理線 · 置き換え線 | 6 · 여럿 | 앱 말 |
| 강체 · 감사용 · 권위값 · 산식 · 관찰값 | rigid · for audit · authoritative · formula · observed value | 剛体 · 監査用 · 正とする値 · 算式 · 観察値 | 5 · 9 · 11 · 6 · 4 | 앱 기록 말 |
| 봉제 상태 · 봉제 길이 · 봉제 암홀 | sewn state · sewn length · sewn armhole | 縫製状態 · 縫製の長さ · 縫製袖ぐり | 15 | 3-1 «봉제» sewn / 縫製 |
| 화면 검토용 시안 | option for on-screen review | 画面確認用の試案 | 18 | 3-1 시안 option / 試案 |
| 팔구멍 · 컷온 · 흡착 · 다트 예산 | arm opening · cut-on · snap · budget | 腕の開き口 · 裁ち出し · スナップ · 予算 | 2 · 1 · 1 · 1 | 표준 낱말 |
| 중심 솔기 | center seam | 中心の縫い目 | 4 | 표준 낱말 |

### 애매해서 원문으로 둔 것 (3-1 규칙 그대로 · 형건님 결정)

- 책 원문 인용 «5 정도» · «2 정도» · «(2 정도)» · «3.5 정도» · «5.5 정도» · «9 정도» · «직선 쪽이 편하다» · «치수는 적당하게» · «Ⓣ 와 같이» · «소매 달림 치수가 같도록» · «다트 끝» · «SP 가 각지지 않도록» · «소매산점» · «각 파트로 분리할 때: WL» · «칼라의 SNP와 뒤 중심» · 장 이름 «반소매의 변형» 은 en/ja 안에 한국어 그대로. 책 이름 [패턴학교]·『パターン製作の基礎』·쪽수도 그대로. 라인 이름·방법 이름·형(A형 → type A)은 번역.
- 앱이 정한 말을 가리키는 «어깨 요크» · «교차점 아래 길이 같음» 은 번역.

### 검사

- `i18nKeysCheck` 75(`DONE` = 3-1 영역 + note, 단 2c 92키 제외 · `BOOK_QUOTE` 에 위 인용 15개) · `i18nMsgCheck` 38 · `i18nSavedBytesCheck` 29 · `i18nErrCheck` 33 · `i18nLogicTextCheck` 19 · `appleUiCheck` 39 · `cutDxfCheck` 52 × none/ko/en/ja(DXF 3종 바이트 같음) · `cutPrintCheck` 73(ko).
- `i18nSavedBytesCheck` 첫 실행은 ja 덤프 자식 프로세스가 SIGSEGV(node 충돌)로 실패, 코드를 바꾸지 않고 다시 돌려 29 통과.
- `I18N_LANG=en/ja cutPrintCheck` 는 §5 에서 1 실패: §2b 가 언어를 바꿔 놓아 시작 때(en) 만든 조각 사본과 끝(ko)의 화면용 `note` 글자가 달라서다(en 에서 확인: 완료 hash · 저장 그래프 · working 은 같다). 이 검사를 그 언어로 시작하는 것은 묶음 확인 항목이 아니라 고치지 않았다.
- 하지 않은 것: 전체 runAll · 브라우저(화면 넘침·잘림) — 3-4.

### 남은 문제

- `bodicePresets` 55 · `collarPresets` 105 · `sleevePresets` 37 자리는 파일을 읽을 때 `t()` 를 부른다(`i18n-step2b-2.md` 에 적힌 기존 한계). en/ja 사전은 따로 늦게 실려서, 값을 채워도 시작 화면에서 한국어로 남거나 불러온 순서에 따라 달라질 수 있다(브라우저에서 보지 않음). 사전이 아니라 앱 코드 문제라 이번 묶음에서 고치지 않았다.

### 긴 문구 (버튼·선택 목록에 쓰는 짧은 키 51개 중 ko 보다 긴 것 · 글자 수 · 차이 순)

ko 26자 이하인 칼라·소매 프리셋 이름과 `note.ui` 버튼 글자를 골랐다(안내 문장·사유 제외 · 화면에서 잰 것이 아님).

#### en (51)

| 키 | ko | en | 글자 수 | 차이 |
|---|---|---|---|---|
| `note.collar-presets.note-3` | 몸판 연장형 — 별도 설계 필요 | Bodice extension type — needs a separate design | 17 → 47 | +30 |
| `note.collar-presets.note-8` | E · 몸판 앞끝까지 연장 | E · Extended to the bodice front edge | 14 → 37 | +23 |
| `note.collar-presets.note-9` | F · 넓힌 목선·잘라서 벌림 | F · Widened neckline · slash and spread | 16 → 39 | +23 |
| `note.ui.btn-start-title` | 완료본 v{version}으로 디자인 시작 | Start design with completed version v{version} | 23 → 46 | +23 |
| `note.collar-presets.note-5` | B · 달림선 수평 | B · Attachment line horizontal | 10 → 30 | +20 |
| `note.collar-presets.note-13` | K · 앞 달림선 곡선 반대 | K · Front attachment curve reversed | 15 → 35 | +20 |
| `note.collar-presets.note-18` | S · 몸판에 직접 · 어깨 맞댐 | S · On the bodice · butted at shoulder | 18 → 38 | +20 |
| `note.collar-presets.note-2` | 제도 구조 미확정 | Drafting structure undecided | 9 → 28 | +19 |
| `note.ui.btn-start-title-continue` | 원형 v{version} 디자인 계속 | Continue the design of block v{version} | 20 → 39 | +19 |
| `note.collar-presets.note-14` | L · 오픈 칼라(몸판 연동) | L · Open collar (linked to bodice) | 16 → 34 | +18 |
| `note.collar-presets.note-1` | 제도 기준 미확정 | Drafting basis undecided | 9 → 24 | +15 |
| `note.collar-presets.note-19` | T · 어깨선 3.5 겹침 | T · Shoulder line overlap 3.5 | 14 → 29 | +15 |
| `note.collar-presets.note-20` | U · FNP 12 내림 · 어깨 폭 10 | U · FNP lowered 12 · shoulder width 10 | 23 → 38 | +15 |
| `note.collar-presets.note-21` | V · FNP 12 내림 · 어깨 폭 7 | V · FNP lowered 12 · shoulder width 7 | 22 → 37 | +15 |
| `note.collar-presets.note-22` | W · FNP 22 내림 · 어깨 폭 10 | W · FNP lowered 22 · shoulder width 10 | 23 → 38 | +15 |
| `note.collar-presets.note-27` | a · 직사각형 · 목둘레 1배 개더 | a · Rectangle · gathers 1× neckline | 20 → 35 | +15 |
| `note.ui.btn-collar-body-edit` | 본체 선 편집 켜기 | Turn on body line editing | 10 → 25 | +15 |
| `note.collar-presets.note-31` | e · 중심에 덧천을 끼운다 | e · Gusset inserted at center | 15 → 29 | +14 |
| `note.ui.btn-collar-band` | 밴드 적용 | Apply collar stand | 5 → 18 | +13 |
| `note.collar-presets.note-23` | X · 칼라 폭 3 · 리본 45 | X · Collar width 3 · ribbon 45 | 18 → 30 | +12 |
| `note.collar-presets.note-24` | Y · 칼라 폭 7 · 리본 60 | Y · Collar width 7 · ribbon 60 | 18 → 30 | +12 |
| `note.collar-presets.note-25` | Z · 칼라 폭 15 · 리본 75 | Z · Collar width 15 · ribbon 75 | 19 → 31 | +12 |
| `note.ui.session-only` | 세션 전용 | This session only | 5 → 17 | +12 |
| `note.collar-presets.note-4` | A · 앞 중심 올림 1cm | A · Center front rise 1cm | 15 → 25 | +10 |
| `note.collar-presets.note-6` | C · 앞 중심 올림 3cm | C · Center front rise 3cm | 15 → 25 | +10 |
| `note.collar-presets.note-7` | D · 앞 중심 올림 8.5cm | D · Center front rise 8.5cm | 17 → 27 | +10 |
| `note.ui.dart-end` | 다트 이동 종료 | Stop dart transfer | 8 → 18 | +10 |
| `note.collar-presets.note-17` | P · 밴드 폭 5 · 올림 3 | P · Stand width 5 · rise 3 | 17 → 26 | +9 |
| `note.collar-presets.note-28` | b · 목둘레선 · 6분할 플레어 | b · Neckline · 6-part flare | 18 → 27 | +9 |
| `note.collar-presets.note-32` | i · 칼라 허리 1 · 누임 6 | i · Stand height 1 · tilt 6 | 18 → 27 | +9 |
| `note.collar-presets.note-33` | j · 칼라 허리 3 · 누임 2.5 | j · Stand height 3 · tilt 2.5 | 20 → 29 | +9 |
| `note.collar-presets.note-34` | k · 칼라 허리 1 · 누임 6 | k · Stand height 1 · tilt 6 | 18 → 27 | +9 |
| `note.sleeve-presets.note-11` | 반소매 | Short sleeve | 3 → 12 | +9 |
| `note.ui.btn-complete-again` | 다시 완료 | Complete again | 5 → 14 | +9 |
| `note.ui.btn-design-continue` | 디자인 계속 | Continue design | 6 → 15 | +9 |
| `note.sleeve-presets.note-17` | 돌먼 소매 | Dolman sleeve | 5 → 13 | +8 |
| `note.collar-presets.pending-short-1` | 준비 중 | Coming soon | 4 → 11 | +7 |
| `note.collar-presets.note-10` | H · 칼라 허리 1cm | H · Stand height 1cm | 13 → 20 | +7 |
| `note.collar-presets.note-11` | I · 칼라 허리 2cm | I · Stand height 2cm | 13 → 20 | +7 |
| `note.collar-presets.note-12` | J · 칼라 허리 4cm | J · Stand height 4cm | 13 → 20 | +7 |
| `note.collar-presets.note-26` | 프릴 칼라 | Frill collar | 5 → 12 | +7 |
| `note.sleeve-presets.note-5` | 턱 소매 | Tuck sleeve | 4 → 11 | +7 |
| `note.sleeve-presets.note-19` | 셔츠 소매 | Shirt sleeve | 5 → 12 | +7 |
| `note.sleeve-presets.note-21` | 래글런 소매 | Raglan sleeve | 6 → 13 | +7 |
| `note.sleeve-presets.note-23` | 기모노 소매 | Kimono sleeve | 6 → 13 | +7 |
| `note.collar-presets.note-29` | c · V넥 22 · 플레어 | c · V-neck 22 · flare | 15 → 21 | +6 |
| `note.sleeve-presets.note-1` | 타이트 소매 | Tight sleeve | 6 → 12 | +6 |
| `note.sleeve-presets.note-3` | 플레어 소매 | Flare sleeve | 6 → 12 | +6 |
| `note.sleeve-presets.note-7` | 퍼프 소매 | Puff sleeve | 5 → 11 | +6 |
| `note.collar-presets.note-15` | M · 올림 1 · 간격 3 | M · Rise 1 · gap 3 | 15 → 18 | +3 |
| `note.collar-presets.note-16` | N · 올림 3 · 간격 7 | N · Rise 3 · gap 7 | 15 → 18 | +3 |

#### ja (15)

| 키 | ko | ja | 글자 수 | 차이 |
|---|---|---|---|---|
| `note.sleeve-presets.note-5` | 턱 소매 | タックスリーブ | 4 → 7 | +3 |
| `note.sleeve-presets.note-17` | 돌먼 소매 | ドルマンスリーブ | 5 → 8 | +3 |
| `note.ui.btn-start-title-continue` | 원형 v{version} 디자인 계속 | 原型 v{version} のデザインを続ける | 20 → 23 | +3 |
| `note.collar-presets.note-29` | c · V넥 22 · 플레어 | c · Vネック 22 · フレア | 15 → 17 | +2 |
| `note.sleeve-presets.note-19` | 셔츠 소매 | シャツスリーブ | 5 → 7 | +2 |
| `note.sleeve-presets.note-21` | 래글런 소매 | ラグランスリーブ | 6 → 8 | +2 |
| `note.ui.session-only` | 세션 전용 | セッション限定 | 5 → 7 | +2 |
| `note.ui.btn-design-continue` | 디자인 계속 | デザインを続ける | 6 → 8 | +2 |
| `note.collar-presets.note-14` | L · 오픈 칼라(몸판 연동) | L · オープンカラー(身頃連動) | 16 → 17 | +1 |
| `note.collar-presets.note-18` | S · 몸판에 직접 · 어깨 맞댐 | S · 身頃に直接 · 肩で突き合わせ | 18 → 19 | +1 |
| `note.collar-presets.note-26` | 프릴 칼라 | フリルカラー | 5 → 6 | +1 |
| `note.sleeve-presets.note-1` | 타이트 소매 | タイトスリーブ | 6 → 7 | +1 |
| `note.sleeve-presets.note-3` | 플레어 소매 | フレアスリーブ | 6 → 7 | +1 |
| `note.sleeve-presets.note-7` | 퍼프 소매 | パフスリーブ | 5 → 6 | +1 |
| `note.sleeve-presets.note-23` | 기모노 소매 | キモノスリーブ | 6 → 7 | +1 |

## 3-3 오류 ① err.sleeve* (2026-12-01)

- 기준 `1f33c62`. 앱 v2026.12.01.8 · `i18n.js ?v=`·`LOCALE_VER` 2026120108. `ko.js`·보호 파일·css 무변경.
- `err.sleeve*` = `err.sleeve` · `err.sleeve-a` ~ `-z` · `err.sleeve-split` · `err.sleeve-outline-edit` · `err.sleeve-presets` **369키**를 채움(en 369 · ja 369). 남은 allowMissing **en 928 · ja 928**(1,297 − 369 = note 92 + err 836). `err.design-sleeve-*` 2키는 이름이 `err.sleeve` 로 시작하지 않아 3-4 몫.
- 복수형 갈래를 더한 키 없음. `{n}` 은 «place(s)» · «segment(s)» 꼴.
- 프리셋이 파일을 읽을 때 `t()` 를 부르는 자리(3-2 «남은 문제»)는 손대지 않음(따로 한 묶음).

### 시작 전 확인: `I18N_LANG=ja` 의 cutPrintCheck 실패

en 과 **같은 원인**. 둘 다 §5 한 건만 실패(72/73)하고, 시작 때 사본과 끝의 재단 조각에서 다른 값은 조각 6·7 의 화면용 `note` 2곳뿐이다(«뒤중심 접힘 반쪽(펼치기 전)» 의 en/ja 글자 ↔ ko). 완료 hash · 저장 그래프 · working 은 같다. ko 는 차이 0. 묶음을 채운 뒤에도 같다. 검사는 고치지 않음.

### 고른 표기(3-1·3-2 에 더해)

소매 밑점 = sleeve underarm point / 袖下点(소매 아랫점과 같은 말) · 진동밑 = armhole bottom / 袖ぐり底 · 소매 제도의 절개선 = slash line / 切り開き線, 파트 분리(`err.sleeve-split`)의 절개선 = style line / 切替え線(버튼 글자와 같게) · 대체선 = replacement line / 置き換え線 · «외곽 반영» = «Apply outline» / «輪郭線に反映»(버튼 글자와 같게) · 이음선 = seam line / 切替え線 · 꺾임 = bend / 折れ · 정리 = adjust(ment) / 整理 · AH 다트 = armhole dart / AHダーツ.

칼라 허리 = **collar stand**(형건님 지시): 이번 369키에는 «칼라»가 든 키가 없어 쓸 곳이 없음. 이미 채운 `note.*` 16키는 15키가 «stand height»·«stand», 1키가 «collar stand» — `err.sleeve*` 밖이라 고치지 않음. 3-4 의 `err.ui` 4키에는 collar stand 를 쓴다.

### 쓴 «확인 필요» 후보

17 팔꿈치선(EL 그대로) · 21 소매통(sleeve width / 袖幅) · 24 소매 밑선(underarm seam / 袖下線) · 30 앞 AH 다트 · 31 옆 다트 · 32 목 다트(neck dart / 衿ぐりダーツ) · 45 이음선 · 46 절개·벌림 · 47 달림선 · 58 여밈(closure / 打合せ) · 71 래글런(raglan / ラグラン) — 모두 후보. 보류 중인 소매 경사(slope / 傾斜) · 해제 곡선(release curve / 解除曲線)도 지금 값 그대로.

### 새 용어 표 (형건님 승인 전 · «쓴 키 수»는 그 말이 든 ko 키를 글자로 센 값)

| 한국어 | en 제안 | ja 제안 | 쓴 키 수 | 근거 |
|---|---|---|---|---|
| 지원 범위 밖 | outside the supported range | 対応範囲外 | 53 | 앱 말 |
| (기하) · (수치) | (geometry) · (numerical) | (幾何) · (数値計算) | 42 · 2 | 실패 종류 표시 |
| 변곡 | inflection | 変曲 | 20 | 3-2 값과 같음 |
| 출발 Ⓐ · 출발 소매 Ⓐ | starting sleeve Ⓐ | 元になる袖 Ⓐ | 18 | 변형의 바탕 |
| 제1법칙 | First Law | 第1法則 | 10 | 앱 원칙 이름 |
| 재제도 | redraft | 再製図 | 9 | 3-2 값과 같음 |
| 자기 교차 · 스스로 꼬임 | self-intersect · twist over itself | 自己交差 · 自身とねじれる | 7 · 2 | 표준 낱말 |
| (외곽) 고리 | loop | 輪 | 6 | 표준 낱말 |
| 절개축 | slash axis | 切り開き軸 | 5 | 용어집 46 에서 |
| 맞댐량 · 맞댐 회전각 | butt amount · butt rotation angle | 突き合わせ量 · 突き合わせの回転角 | 5 안 | 3-2 «맞댄다» |
| 수치 가드 · 구현 가드 | numeric guard · app guard | 数値ガード · アプリのガード | 4 | 3-1 «구현 관례» app convention |
| 턱 겹 · 접힘 모델 · 접힘 중간선 · 접는 선 | tuck layer · fold model · middle line of the fold · fold line | タックの重なり · 折りモデル · 折りの中間線 · 折り線 | 15 안 | 표준 낱말 |
| 원형 등가 복원 기록 | block-equivalent restore record | 原型等価の復元記録 | 2 | 3-2 «원형 등가» |
| 진동 어깨점 · 어깨 높이 | armhole shoulder point · shoulder height | 袖ぐりの肩点 · 肩の高さ | 1 · 1 | 용어집 14·10 |
| 이세 조정량 | ease adjustment | いせの調整量 | 1 | 용어집 26 |
| 완성 가정선 | assumed finished line | 仮の出来上がり線 | 1 | 용어집 36 |
| 검증 불감대 | validation dead band | 検証の不感帯 | 1 | 공학 낱말 |
| 절개 다리 · 턱 다리 | slash leg · tuck leg | 切り開き線 · タック線 | 1 · 1 | 3-2 다트 다리 ダーツ線 |
| 플레어 계수 · 핸들 계수 | flare factor · handle factor | フレア係数 · ハンドル係数 | 3 안 | 3-1 개더 계수 gather factor |
| 반쪽 소매산 | half sleeve cap | 半分の袖山 | 1 | 표준 낱말 |
| 퇴화(구간) | degenerate (section) | 退化 | 1 | 기하 낱말 |
| 도메인 확정 | domain decisions | 専門的な確定 | 1 | 앱 기록 말 |

### 애매해서 원문으로 둔 것 (3-1 규칙 그대로 · 형건님 결정)

- 쪽수와 함께 인용한 책 글 4개 «예는 몸판 Ⓐ»(P.51) · «예: 소매 Ⓥ»(P.142) · «아래 예는 몸판 Ⓐ 를 사용»(P.53·P.55) · «같은 치수 안에서 곡선 모양이나 소매 아랫점 위치를 변경»(P.143)은 en/ja 안에 한국어 그대로(`BOOK_QUOTE` 에 더함).
- `err.sleeve-z.right-angle-inward` 의 «직각 출발 → 가이드 바깥으로 부풂» 은 쪽수 없는 앱의 요약으로 보고 번역.

### 검사

- `i18nKeysCheck` 75(`DONE` 에 `err.sleeve*`) · `i18nMsgCheck` 38 · `i18nSavedBytesCheck` 29 · `i18nErrCheck` 33 · `i18nLogicTextCheck` 19 · `appleUiCheck` 39 · `cutDxfCheck` 52 × none/ko/en/ja · `cutPrintCheck` 73(ko).
- 바이트: DXF 3종 × none/ko/en/ja 같음(`i18nKeysCheck` §6) · 저장값 검사 통과. `6df25e9` 뒤 바뀐 앱 파일은 `index.html` · `i18n.js`(버전 토큰) · `locales/en.js` · `ja.js` 뿐. `6df25e9` 판을 다시 뽑아 나란히 비교하지는 않음.
- 따로 본 것: 값마다 자리표시자 · 숫자 · 기호(Ⓐ~Ⓩ ★ ● ■ …)를 ko 와 비교 — 다른 숫자는 «한 장 → 1枚» · «2등분 → half» · «제1법칙 → First Law» 처럼 말로 바뀐 것뿐.
- 하지 않은 것: 전체 runAll · 브라우저(화면 넘침·잘림) — 3-4.

### 긴 문구 (ko 12자 이하인 짧은 사유 22키 중 ko 보다 긴 것 · 글자 수 · 차이 순)

이 묶음은 안내 줄에 나오는 사유라 버튼·탭·입력칸 이름이 없다. 짧은 상태 글자만 골랐다(화면에서 잰 것이 아님). 369키 전체로는 en 이 ko 의 평균 2.4배 길다.

#### en (21)

| 키 | ko | en | 글자 수 | 차이 |
|---|---|---|---|---|
| `err.sleeve-outline-edit.stale-blocked` | 소매 적용이 차단됨 | The sleeve is blocked from being applied | 10 → 40 | +30 |
| `err.sleeve-outline-edit.hem-cut-of-3` | 양쪽 옆선이 남지 않음 | The side seams on both sides do not remain | 12 → 42 | +30 |
| `err.sleeve-outline-edit.replay-1` | 반영 기록과 다른 구간 | Section differs from the apply record | 12 → 37 | +25 |
| `err.sleeve.discontinuous` | 소매 외곽이 끊김 | The sleeve outline is broken | 9 → 28 | +19 |
| `err.sleeve-outline-edit.stale-reapplied` | 소매를 새로 적용함 | The sleeve was applied anew | 10 → 27 | +17 |
| `err.sleeve.invalid-width` | 소매폭을 읽을 수 없음 | Cannot read the sleeve width | 12 → 28 | +16 |
| `err.sleeve.no-bodice` | 완료된 몸판이 없습니다 | There is no completed bodice | 12 → 28 | +16 |
| `err.sleeve-outline-edit.apply-status-2` | 대체선 아님 | Not a replacement line | 6 → 22 | +16 |
| `err.sleeve.discontinuous-2` | 외곽이 끊김 | The outline is broken | 6 → 21 | +15 |
| `err.sleeve-s.no-r-draft` | Ⓡ 제도 결과가 없음 | There is no Ⓡ draft result | 11 → 26 | +15 |
| `err.sleeve-outline-edit.stale-line` | 소매 라인이 바뀜 | The sleeve line changed | 9 → 23 | +14 |
| `err.sleeve-split.boundary-sleeve-2` | 대체선 없음 | No replacement line | 6 → 19 | +13 |
| `err.sleeve-a.invalid-elbow-length` | 팔꿈치 길이 값 확인 | Check the elbow length | 11 → 22 | +11 |
| `err.sleeve.invalid-input` | 입력 값을 확인하세요 | Check the input values | 11 → 22 | +11 |
| `err.sleeve-outline-edit.apply-status-3` | 소매 기준 없음 | No sleeve reference | 8 → 19 | +11 |
| `err.sleeve-split.split-sleeve-2` | 절개선 없음 | No style line | 6 → 13 | +7 |
| `err.sleeve-split.cut-status-1` | 분리 가능 | Can be split | 5 → 12 | +7 |
| `err.sleeve.no-project` | 디자인 프로젝트 없음 | No design project | 11 → 17 | +6 |
| `err.sleeve-split.build-closed-ring-1` | 외곽선 없음 | No outline | 6 → 10 | +4 |
| `err.sleeve-outline-edit.plan-edit-17` | 조각 없음 | No piece | 5 → 8 | +3 |
| `err.sleeve-a.cuff` | 커프스: {text} | Cuff: {text} | 11 → 12 | +1 |

#### ja (15)

| 키 | ko | ja | 글자 수 | 차이 |
|---|---|---|---|---|
| `err.sleeve-outline-edit.apply-status-2` | 대체선 아님 | 置き換え線ではありません | 6 → 12 | +6 |
| `err.sleeve.no-project` | 디자인 프로젝트 없음 | デザインプロジェクトがありません | 11 → 16 | +5 |
| `err.sleeve.discontinuous-2` | 외곽이 끊김 | 輪郭線が途切れています | 6 → 11 | +5 |
| `err.sleeve-split.boundary-sleeve-2` | 대체선 없음 | 置き換え線がありません | 6 → 11 | +5 |
| `err.sleeve.discontinuous` | 소매 외곽이 끊김 | 袖の輪郭線が途切れています | 9 → 13 | +4 |
| `err.sleeve-outline-edit.stale-blocked` | 소매 적용이 차단됨 | 袖の適用がブロックされました | 10 → 14 | +4 |
| `err.sleeve-split.split-sleeve-2` | 절개선 없음 | 切替え線がありません | 6 → 10 | +4 |
| `err.sleeve-outline-edit.plan-edit-17` | 조각 없음 | パーツがありません | 5 → 9 | +4 |
| `err.sleeve-outline-edit.stale-line` | 소매 라인이 바뀜 | 袖のラインが変わりました | 9 → 12 | +3 |
| `err.sleeve-split.build-closed-ring-1` | 외곽선 없음 | 輪郭線がありません | 6 → 9 | +3 |
| `err.sleeve-s.no-r-draft` | Ⓡ 제도 결과가 없음 | Ⓡ の製図結果がありません | 11 → 13 | +2 |
| `err.sleeve-outline-edit.apply-status-3` | 소매 기준 없음 | 袖の基準がありません | 8 → 10 | +2 |
| `err.sleeve.invalid-input` | 입력 값을 확인하세요 | 入力値を確認してください | 11 → 12 | +1 |
| `err.sleeve-outline-edit.mixed-or` |  또는  |  または  | 4 → 5 | +1 |
| `err.sleeve-outline-edit.stale-reapplied` | 소매를 새로 적용함 | 袖を新しく適用しました | 10 → 11 | +1 |

## 3-3 뒤 용어 고침: 칼라 허리 en = collar stand (2026-12-01)

- 형건님 결정. 앱 v2026.12.01.9 · `i18n.js ?v=`·`LOCALE_VER` 2026120109. `ko.js`·`ja.js` 무변경. 용어집에도 적음(커밋하지 않는 파일).
- ko 에 «칼라 허리»가 든 채운 키 16개 중 **15키**의 en 을 고침(`note.collar-annotation.note-6`·`-14`, `note.collar-presets.note-10`·`-11`·`-12`·`-32`·`-33`·`-34`, `description-25`~`-28`·`-30`~`-32`). `note.collar-annotation.note-3` 은 이미 collar stand. `description-32` 의 «높은 허리»도 high collar stand 로 맞춤.
- 칼라 밴드를 줄여 stand 로 쓴 키(밴드 폭 = Stand width 등)는 «칼라 허리»가 아니어서 그대로. 남은 `err.ui` 의 칼라 허리 4키는 3-4 에서 collar stand 로 채운다.
- 글자 수: «Stand height» 와 «Collar stand» 는 12자로 같아 3-2 긴 문구 표의 길이는 그대로(표의 글자만 예전 값).

## 3-3b 앞 용어 고침: 칼라 밴드 en = collar band (2026-12-01)

- 형건님 결정. 앱 v2026.12.01.10 · `i18n.js ?v=`·`LOCALE_VER` 2026120110. `ko.js`·`ja.js` 무변경.
- ko 에 «밴드»가 든 채운 키 **30키**의 en 을 고침: 칼라 밴드 = collar band, 줄인 «밴드» = band(밴드 폭 = Band width, «밴드 적용» = «Apply collar band», 입력칸 = Collar band width). 스탠드 칼라(stand collar)와 칼라 허리(collar stand)는 그대로.
- 남은 `err.*` 의 «밴드» 키는 3-4 에서 같은 말(band)로 채운다.
- 3-2·3-3 절의 표에 있는 예전 값(collar stand · Apply collar stand)은 그때 기록으로 둔다. 용어집 50번 칸(읽기 전용)은 고치지 않음.

## 3-3b 프리셋 문구가 파일을 읽을 때 굳던 것 (2026-12-01)

- 기준 `cc8c1be`(그 앞 `ab1461e`). 앱 v2026.12.01.11 · 고친 파일 `?v=`·`LOCALE_VER` 2026120111. locales·보호 파일·css·요소 id·핸들러 무변경.
- 대상: 몸판 55 · 칼라 105 · 소매 39 = `t()` **199곳**(고유 키 199 · 지시의 197 은 앞 묶음에서 센 값).

### 고친 것

- `bodicePresets`·`collarPresets`·`sleevePresets`: 글자 칸을 getter(`get label() { return t("키"); }`)로 바꿔 **읽을 때마다** 지금 언어로 만든다. `PENDING_NOTE`·`PENDING_SHORT`·보류 사유는 함수로, 공개 API 의 `PENDING_*` 도 getter. 목록을 만드는 복사만 `cloneLive`(getter 를 굳히지 않음). 동결·검증·해석·수치는 그대로.
- `ui.js` `redrawPresetTexts`(`i18n.onChange`): 선택 목록 6개의 **글자만** 다시 쓴다(옵션을 다시 만들지 않아 선택값·비활성 그대로). 이미 그린 안내 4줄(몸판 라인 · 소매 라인 · 소매 적용 대상 · 칼라 종류)도 다시 쓴다. 보류 안내(`collarSelectionStr`·`collarFailStr`·`bodiceSelectionStr`)는 `i18n.lazy` 로 넘겨 언어를 바꾸면 따라온다.
- `i18n.js`: 처음 켤 때 en/ja 사전이 화면보다 늦게 읽히면 `onChange` 를 한 번 부른다(ko 는 안 부름 · `render()` 는 안 부름).
- 프리셋 글자는 저장·지문·완료 hash 에 들어가지 않는다(저장하는 것은 id·baseMethod·수치). 새 `i18n.ko` 자리 없음.

### 손대지 않은 것

아직 `t()` 가 아닌 한국어 글자(라인·종류 이름 일부, 변형 이름 일부, «준비 중»·«적용 가능»·«카라 없음»·`blockedBy` 문장, `ui.js` 의 설명 문장)는 en/ja 화면에서도 한국어로 남는다.

### 검사

- 새 suite `i18nPresetCheck` 32(runAll 에 등록 — 1개 늘어남): 언어를 바꾸면 세 파일의 글자가 따라오고 ko 로 돌아오면 처음과 같음 · 동결 · 수치 같음 · t() 를 읽을 때 굳히는 자리 없음.
- 세 프리셋의 공개 값 전체(ko)가 고치기 전과 같음(JSON 바이트 비교).
- **`ab1461e` 와 바이트 비교**: 같은 컴퓨터에서 고치기 전에 뽑은 값과 DXF 3종 × none/ko/en/ja 12개 · 인쇄 HTML(기본 · 여백 7/겹침 20 · 안내 ko/en/ja) · `projectFileCheck` 덤프 ko/en/ja 가 전부 같음. `i18nSavedBytesCheck` 29.
- 프리셋·ui·i18n 을 쓰는 검사 130개(`*Check.js`) 전부 통과. 전체 runAll 은 돌리지 않음(3-4).
- 브라우저(격리 `127.0.0.1:8437` · localStorage 시작·끝 0키 · 콘솔 오류 0): 원형 → 디자인 시작 → 플레어 라인 · 소매 Ⓙ · 스탠드 칼라 · 후드 e(보류)를 고르고 ko → en → ja → ko. 선택값 그대로, 글자 따라옴, ko 로 돌아오면 처음과 같음. 저장 언어 en 으로 새로 열어도 en.

## 3-4a 남은 err.* 와 2c 키 (2026-12-01 · 토큰 경고로 여기서 끊음)

- 기준 `4ee7ca2`. 앱 v2026.12.01.12 · `i18n.js ?v=`·`LOCALE_VER`·`designLineTool.js ?v=` 2026120112. `ko.js`·보호 파일·css·요소 id·핸들러 무변경.
- 채운 키: **en 928 · ja 928**(err.* 836 + 2c note 92 — 지시의 92 는 2c 키만 센 수). 더한 복수형 0. 남은 allowMissing **en 0 · ja 0**(928 → 0). `i18nKeysCheck` 의 `DONE` = 모든 키.
- `designLineTool`: `err.design-line-tool.side-seam-labels-1` 의 `{josa}`(와/과)를 ko 화면에서만 넣는다(en/ja 는 빈 글자). 저장하지 않는 화면 글자.
- `cutDxfCheck` 의 2 검사가 en/ja 화면 알림을 한국어로만 찾던 것을 세 언어로 찾게 고침(DXF 바이트 검사는 그대로).
- 종이에 한국어로 고정된 «수량 미정»·«식서 보류»·«식서 미정»은 en/ja 안내에서도 종이 글자를 그대로 쓰고 괄호에 뜻을 붙임(`BOOK_QUOTE` 에 더함).
- 용어집(커밋하지 않음): 50번 en 칸 = collar band · J절에 칼라 밴드 줄을 더하고 «같은 말이 된다» 메모를 고침.
- 쓴 «확인 필요» 후보: 23 sleeve opening circumference / 袖口回り · 30 armhole dart / AHダーツ · 45 style line / 切替え線 · 46 slash · spread / 切り開き · 47 attachment line / 付け線 · 48 roll line / 折り返し線 · 51 top collar / 羽根衿 · 69 peplum / ペプラム · 70 hood / フード.

### 새 용어 표 (제안 · 형건님 승인 전 · «키 수»는 이 묶음 ko 키에서 글자로 센 값)

| 한국어 | en 제안 | ja 제안 | 키 수 | 근거 |
|---|---|---|---|---|
| 옆선 자석 · 자석 | side seam magnet · magnet | 脇線マグネット | 5 | 앱 기능 이름 · 낱말 그대로 |
| 스냅 · 붙음 | snap | スナップ · 吸着 | 3 | 화면 조작 말 |
| 접는선 | fold line | 折り線 | 4 | 골(fold · わ)과 구별 |
| 앞단 | front edge | 前端 | 10 | 3-2 값 그대로(같은 키 1개) |
| 가위집 | snip | 切り込み | 2 | 출처 미확인 |
| 박음 칸(덧단) | stitching box | 縫い枠 | 1 | 출처 미확인 |
| 시접선 | seam allowance line | 縫い代線 | 12 | 용어집 35 + 선 |
| 옆허리 다트 | side waist dart | 脇ウエストダーツ | 8 | 용어집 11 · 29 조합 |
| 기준판 | reference side | 基準側 | 4 | 앞·뒤 중 고정하는 쪽 |
| 다트 정리 · 입구 정리 | dart finish · opening finish | ダーツの整理 · ダーツ口の整理 | 4 | 3-2 값 그대로 |
| 좌우 한 쌍 | left/right pair | 左右1組 | 6 | 3-2 값 그대로 |
| 외곽 검사 | outline check | 輪郭線の検査 | 3 | 검사 = check |
| 서명(설정의) | signature | 署名 | 4 | 공학 낱말 |
| 무결성 | integrity | 整合性 | 2 | 공학 낱말 |
| 오목 모서리 · 내각 | concave corner · interior angle | くぼんだ角 · 内角 | 4 | 기하 낱말 |
| 몸판 탭의 여밈(완료 몸판) | closure | 打合せ | 24 | 3-2 값 그대로 |
| 윗변 · 뒤 위 모서리(후드) | top edge · back top corner | 上辺 · 後ろ上の角 | 2 | 출처 미확인 |
| 재단 길이(개더용) | cut length | 裁断の長さ | 1 | 출처 미확인 |
| 외곽 처짐 | outer edge sag | 輪郭線の下がり | 1 | 외곽 휨(bow · 反り)과 구별 |
| 칼라 끝 밑변 · 앞변 | collar point base · front edge | 衿先の底辺 · 前辺 | 2 | 윙 칼라 끝 삼각형 |
| V선 휨 | V line bow | V 線の反り | 1 | 3-1 휨 bow |
| 목점(칼라 제도) | neck point | ネックポイント | 3 | 3-1 은 앞중심 목점 = FNP |
| 달림변(프릴) | attachment edge | 付け辺 | 1 | 달림선과 구별 |
| 저장 이력 · 원문 | save history · original | 保存履歴 · 元の内容 | 2 | 앱 저장 말 |

### 검사

- `4ee7ca2` 와 바이트: 고치기 전에 뽑은 값과 DXF 3종 × none/ko/en/ja · 인쇄 HTML(`cutPrintCheck` 출력) · ko 저장 덤프가 전부 같음. en/ja 덤프는 `cut.print`(«확인할 것» 목록 · `i18nSavedBytesCheck` 가 목록 밖 같음을 확인)와 `cut.screenWhy`(화면 사유)만 다름.
- `i18nKeysCheck` 75 · `i18nMsgCheck` 38 · `i18nSavedBytesCheck` 29 · `i18nErrCheck` 33 · `i18nLogicTextCheck` 19 · `i18nPresetCheck` 32 · `appleUiCheck` 39 · `cutPrintCheck` 73 · `cutPrepIntegrationCheck` 64 · `designLineToolCheck` 165 · `sideSeamMagnetCheck` 102 · `cutDxfCheck` 52 × none/ko/en/ja.
- 하지 않은 것(3-4b): 프리셋 글자를 키로 옮기기 · 전체 runAll 168 · 브라우저(en/ja 넘침, 실제 인쇄 창, 저장 알림 창, 프릴 외 칼라 안내).

### 3-4b 에서 이어 할 것

- 프리셋 남은 한국어: 세 파일의 이름·입력 이름·보류 사유가 든 줄 약 370(`grep` 기준 · 수치 이름 `label` 포함), `ui.js` 의 «준비 중» 4곳(483·501·512·1867·1880 줄 부근)·«적용 가능» 3007·«카라 없음» 2968·3003·3728·4048·4468, `collarPresets` `reference.structure` 등과 `blockedBy`.
- 주의: `ui.js` 1339·1481·1493 은 `f.label` 을 `i18n.ko("err.ui.read-sleeve-t-inputs-*")` 에 넣는다 — 저장되는 글자인지 먼저 확인하고, 저장되면 ko 이름을 넘겨야 한다.
- `designLineTool` 의 `EDGE_KO`·앞/뒤 이름, `cutPrep` 의 `DART_MODE_LABEL` 등 파일 안 한국어 이름은 en/ja 문구 안에 그대로 끼어든다(이 묶음 범위 밖).

### 긴 문구 (ko 8자 이하 키 중 ko 보다 긴 것 · 글자 수 · 화면에서 잰 것이 아님)

| 키 | ko | en | 글자 수 | ja | 글자 수 |
|---|---|---|---|---|---|
| `err.ui.no-stand` | 밴드 적용 필요 | Collar band needs to be applied | 8 → 31 | 台衿の適用が必要 | 8 → 8 |
| `err.design-line-tool.seam-fit-gate-1` | 외곽 합성 불가 | The outline cannot be composed | 8 → 30 | 輪郭線を合成できません | 8 → 11 |
| `err.cut-prep.unfold-of-3` | 시접 미완 | Seam allowance incomplete | 5 → 25 | 縫い代が未完成 | 5 → 7 |
| `err.design-line-tool.check-part-3` | 폐곡선 미연결 | Closed curve not connected | 7 → 26 | 閉曲線が未接続 | 7 → 7 |
| `err.ui.ease-unmeasured` | 이세 측정 불가 | The ease cannot be measured | 8 → 27 | いせを測定できません | 8 → 10 |
| `err.ui.no-collar` | 칼라 적용 필요 | Collar needs to be applied | 8 → 26 | 衿の適用が必要 | 8 → 7 |
| `err.ui.invalid-side-shape` | 옆선 형태 확인 | Check the side seam shape | 8 → 25 | 脇線の形を確認 | 8 → 7 |
| `err.design-line-tool.do-reflect-to-bodice-2` | 대체선 아님 | Not a replacement line | 6 → 22 | 置き換え線ではありません | 6 → 12 |
| `err.ui.no-bodice-2` | 몸판 완료 필요 | Bodice completion needed | 8 → 24 | 身頃の完了が必要 | 8 → 8 |
| `err.ui.invalid-overlap` | 여밈 값 확인 | Check the closure value | 7 → 23 | 打合せの値を確認 | 7 → 8 |
| `err.ui.degenerate-area` | 형상이 퇴화됨 | The shape is degenerate | 7 → 23 | 形が退化しています | 7 → 9 |
| `err.ui.no-hood` | 후드 적용 필요 | Hood needs to be applied | 8 → 24 | フードの適用が必要 | 8 → 9 |
| `err.ui.no-sleeve-4` | 소매 완료 필요 | Sleeve completion needed | 8 → 24 | 袖の完了が必要 | 8 → 7 |
| `err.cut-prep.notch-line-1` | 변을 찾지 못함 | The edge was not found | 8 → 22 | 辺が見つかりません | 8 → 9 |
| `err.design-line-tool.check-part-2` | 연속성 끊김 | Continuity is broken | 6 → 20 | 連続性が途切れています | 6 → 11 |
| `err.design-line-tool.replace-arc-on-ring-2` | 결과 방향 오류 | Result direction error | 8 → 22 | 結果の方向エラー | 8 → 8 |
| `err.design-line-tool.boundary-plan-1` | 대체선 없음 | No replacement line | 6 → 19 | 置き換え線がありません | 6 → 11 |
| `err.ui.unmeasured` | 측정 불가 | Cannot be measured | 5 → 18 | 測定不可 | 5 → 4 |
| `err.design-line-tool.check-part-1` | 세그먼트 부족 | Not enough segments | 7 → 19 | セグメント不足 | 7 → 7 |
| `err.design-line-tool.check-part-4` | 자기 교차 | Self-intersection | 5 → 17 | 自己交差 | 5 → 4 |
| `err.design-line-tool.split-ring-by-cut-9` | 파트 방향 오류 | Part direction error | 8 → 20 | パーツの方向エラー | 8 → 9 |
| `err.design-line-tool.seam-info-for-9` | 옆선 자석 꺼짐 | Side seam magnet off | 8 → 20 | 脇線マグネット オフ | 8 → 10 |
| `err.ui.no-attach` | 부착선 없음 | No attachment line | 6 → 18 | 付け線がありません | 6 → 9 |
| `note.cut-prep.why-fold-zero` | 골선 길이가 0 | The fold length is 0 | 8 → 20 | わの長さが 0 | 8 → 7 |
| `err.design-done-marks.apply-1` | 몸판 완료 | Bodice completed | 5 → 16 | 身頃 完了 | 5 → 5 |
| `err.design-done-marks.apply-3` | 소매 완료 | Sleeve completed | 5 → 16 | 袖 完了 | 5 → 4 |
| `err.design-done-marks.apply-5` | 칼라 완료 | Collar completed | 5 → 16 | 衿 完了 | 5 → 4 |
| `err.design-line-tool.validate-cut-2` | 선이 비었음 | The line is empty | 6 → 17 | 線が空です | 6 → 5 |
| `err.design-line-tool.boundary-reason-of-1` | 대체 가능 | Can be replaced | 5 → 15 | 置き換え可能 | 5 → 6 |
| `err.project-file.empty-file` | 빈 파일입니다 | The file is empty | 7 → 17 | 空のファイルです | 7 → 8 |
| `err.seam-allowance.build-4` | 변 형식 오류 | Edge format error | 7 → 17 | 辺の形式エラー | 7 → 7 |
| `err.ui.read-pos-2` | 0 초과 | greater than 0 | 4 → 14 | 0 超過 | 4 → 4 |
| `note.cut-print.check-title` | 확인할 것 | Things to check | 5 → 15 | 確認すること | 5 → 6 |
| `err.design-line-tool.validate-cut-1` | 절개선이 아님 | Not a style line | 7 → 16 | 切替え線ではありません | 7 → 11 |
| `err.seam-match.shoulder-of-1` | 몸판 외곽 없음 | No bodice outline | 8 → 17 | 身頃の輪郭線がありません | 8 → 12 |
| `err.ui.no-line` | 관리선 없음 | No control line | 6 → 15 | 管理線がありません | 6 → 9 |
| `err.design-line-tool.validate-cut-11` | 분리 가능 | Can be split | 5 → 12 | 分割できます | 5 → 6 |
| `err.design-line-tool.split-ring-by-cut-1` | 절개선 없음 | No style line | 6 → 13 | 切替え線がありません | 6 → 10 |
| `err.inspector-insights.render-sleeve-compare-1` | 다름 | Different | 2 → 9 | 違い | 2 → 2 |
| `err.cut-prep.compose-placket-12` | 안단 0 | Facing 0 | 4 → 8 | 見返し 0 | 4 → 5 |
| `err.cut-print.preflight-10` | 이유 없음 | No reason | 5 → 9 | 理由なし | 5 → 4 |
| `err.design-line-tool.build-piece-ring-1` | 외곽선 없음 | No outline | 6 → 10 | 輪郭線がありません | 6 → 9 |
| `err.ui.no-project` | 프로젝트 없음 | No project | 7 → 10 | プロジェクトがありません | 7 → 12 |
| `err.ui.read-elbow-1` | 10–60 범위 | range 10–60 | 8 → 11 | 10–60 の範囲 | 8 → 9 |
| `err.design-line-tool.check-part-5` | 면적 0 | Area 0 | 4 → 6 | 面積 0 | 4 → 4 |
| `err.ui.read-pos-1` | 비어 있음 | Empty | 5 → 5 | 空欄 | 5 → 2 |

## 3-4b 프리셋 남은 한국어 · ui «준비 중»·«적용 가능»·«칼라 없음» (2026-12-02)

- 기준 `a013b20`. 앱 v2026.12.02.1 · `ko.js`·`i18n.js`·세 프리셋 `?v=`·`LOCALE_VER` 2026120201 · `ui.js ?v=` 2026120202(브라우저 확인 중 고친 판). 보호 파일·css·요소 id·핸들러 무변경.
- 새 키 **300**(ko·en·ja 각각 · ko 는 더하기만): 몸판 72 · 칼라 135 · 소매 83 · `note.ui` 10. 같은 글자는 한 키(칼라 158 → 135, 소매 149 → 83). allowMissing en 0 · ja 0 유지.
- 프리셋: 이름·입력 이름·단위·참고 문장·보류 사유(`referenceNote`·`blockedBy`)를 getter(`get label() { return t("키"); }`)로. 함수 인자로 넘기던 글자는 `function () { return t("키"); }` 로 넘기고 `availVariant`·`hoodRefVariant`·`highNeckRefVariant`·`bandRefVariant` 가 getter 로 담는다(칼라 `liveText`). 칸 순서·동결·수치 그대로.
- 소매 입력 칸은 `inp(칸, "키", {나머지})` — 화면 이름은 지금 언어, **`sleevePresets.koLabel(f)`** 은 늘 ko. `ui.js` 의 Ⓣ~Ⓩ·Ⓡ·Ⓢ 입력 거부 글자(`i18n.ko("err.ui.read-sleeve-t-inputs-*", { label })`)는 저장되므로 `koLabel` 을 넣는다.
- `ui.js`: «준비 중»(선택 목록 6곳) · «적용 가능» · «칼라 없음»(선택 옵션 · 안내 3줄 · 완료 검사 줄 2갈래 · 제도 치수 안내 3갈래)을 키로. 언어를 바꾸면 «칼라 없음» 옵션 글자도 다시 쓴다. 같은 함수 안의 지역 변수 `t`(displayTitle 등)가 전역 `t` 를 가려서 **`i18n.t(…)`** 로 부른다(처음엔 `t is not a function` — 하네스는 못 잡고 브라우저에서 잡음).
- ko 표기: 화면 전용 `note.ui.*` 새 값은 용어집대로 «칼라»(옛 «카라» 아님 · 화면 ko 글자가 이 몇 줄만 바뀜). 프리셋 값은 바이트 유지라 «소매 폭» 두 칸(`input-flare-ratio`·`input-cuff-ratio`)은 옛 표기 그대로 — 소매 입력 이름은 `koLabel` 로 저장 글자에 들어가므로 `i18nKeysCheck` 5 가 저장 키로 친다.

### 새 용어 표 (제안 · 형건님 승인 전)

| 한국어 | en | ja | 근거 |
|---|---|---|---|
| 교재 (레코드 이름 앞) | Textbook | 教科書 | 3-3b·3-4a 값 그대로 |
| 기본형 · 수평형 · 올림형 · 연장형 | basic type · horizontal type · rise type · extension type | 基本形 · 水平形 · 上げ形 · 延長形 | «형» = type |
| 몸판 이음선(허리·요크·프린세스) | (waist/yoke/princess) seam line | 切替え線 | 용어집 45 후보 · 3-3b 값 |
| 칼라 이음선(후드·위칼라) | joining line | 縫い合わせ線 | 3-4a 값 |
| 가봉 | fitting | 仮縫い | 표준 낱말 |
| 반전 기준 | mirror reference | 反転基準 | 3-4a «반전» |
| 단위 배 · 개(절개 수) | × · pcs | 倍 · 本 | 입력 칸 단위 |

### 검사

- 세 프리셋 공개 값 전체(ko · 모든 공개 함수 × 모든 family/variant/preset): 고치기 전과 JSON 바이트 같음(새 `koLabel` 하나만 더해짐).
- `a013b20`(= `4ee7ca2` 바이트) 과 같음: DXF 3종 × none/ko/en/ja · 인쇄 HTML 6개(`CUTPRINT_OUT`) · 저장 덤프 ko/en/ja(`PROJECT_DUMP`).
- `i18nPresetCheck` 34(+2: en/ja 에서 소매 입력 칸 이름은 그 언어 · `koLabel` 은 ko) · `i18nKeysCheck` 75 · `i18nSavedBytesCheck` 29 · `i18nMsgCheck` 38 · `i18nErrCheck` 33 · `i18nLogicTextCheck` 19.
- 전체 runAll(모든 수정 뒤 한 번에 · 배경 실행): **169 suite 전부 통과** · 골든 diff 0 · 충돌 없음. (처음 돌린 것은 브라우저에서 `ui.js` 를 고치느라 도중에 멈추고 다시 돌림.)
- 브라우저(격리 `127.0.0.1:8441` · localStorage 시작 0 · 끝 0 · `dorobo.ui.lang` 지움 · 콘솔 오류 0):
  - 원형 완료 → 디자인 → 요크 ③ · 셔츠 소매 · 하이넥 l(보류)을 고르고 ko → en → ja → ko: 선택값 그대로, 목록·안내가 따라오고 ko 로 돌아오면 처음과 바이트 같음.
  - 프릴 외 칼라 안내: 셔츠 칼라 G «Shirt collar · Collar stand 3cm · Can be applied» / «シャツカラー · 衿腰 3cm · 適用可能» · 칼라 없음 안내 en/ja.
  - 몸판 Ⓐ 완료 → 원형 소매 완료 → «Apply no collar» → Design 완료(«Bodice · sleeve complete · no collar · 0 valid style lines»). ko/en/ja 에서 저장한 파일이 시각만 빼고 같음 · en/ja 에서 다시 열면 완료 hash 4개 같음 · 저장 안 된 변경 없음(실제 `onSave`·`onOpenFile`, 내려받기는 페이지 안에서 가로챔).
  - 저장 알림: 용량(QuotaExceededError) · 저장 이력 손상(`armhole_data` 깨짐) 문구가 en/ja 로 나옴(`alert` 를 가로채 글자를 봄 — 알림 창 모양은 미검증).
  - 인쇄: «인쇄 창 열기»를 눌러 `print()` 가 불리고 `html lang` = en/ja (네이티브 인쇄 창은 `print` 를 가로채 **미검증**). 인쇄 패널·안내 쪽 문구는 아직 한국어(범위 밖).
  - en 넘침(화면 실측 · 3-1 키): `btnLayoutCenterBody` · `btnLayoutSleeveRight` · `btnLayoutReset` · `btnDesignLine` · `btnDesignFinish` 가 78px 버튼에서 잘림. ja 넘침 0. 프리셋 선택 목록(폭 96px)은 세 언어 모두 긴 이름이 잘림(원래 그랬음).

### 긴 문구 (ko 12자 이하 프리셋 이름·입력 이름 중 ko 보다 긴 것 · 글자 수 · 상위 5)

en 130/133 · ja 78/133. en: `sleeve-presets.input-drop-cm-2` 12→39 · `collar-presets.record-stand-collar-e` 11→35 · `collar-presets.input-tip-edge-cm` 11→34 · `sleeve-presets.input-stitch-end-cm` 12→35 · `collar-presets.input-tip-setback-cm` 10→31. ja: `collar-presets.input-break-point-distance-cm` 12→23 · 나머지는 +3 이하.

### 남은 한국어(범위 밖 · 다음 묶음 후보)

`ui.js` «소매 적용» 안내 앞부분 · «보류 사유: » · «원형 소매 기준 (기본)» · `collarSelectionStr` 의 다른 사유 · `seamMatchSummary` · 인쇄 패널·안내 쪽(`cutPrint.js`) · `designLineTool` `EDGE_KO` · `cutPrep` `DART_MODE_LABEL` · 소매 Ⓐ/Ⓑ `infoLines`.

## 3-4c 새 용어 승인 반영 · en 버튼 5개 줄임 (2026-12-02)

- 기준 `b89d372`. 앱 v2026.12.02.3 · `i18n.js ?v=`·`LOCALE_VER` 2026120203. `ko.js`·보호 파일·css·요소 id·핸들러 무변경.
- 형건님 결정 반영(en/ja 만):
  - ① 목점(칼라 제도) — 코드(`designCollar.js`)를 보고 나눔. SNP 로 읽히는 키는 없음(모두 목둘레선 ∩ 중심선 점).

    | 키 | 쓰는 곳 | 점 | 고친 것 |
    |---|---|---|---|
    | `err.ui.ambiguous-neck-point` | `bodiceSeamFrame(…, "back")` 다음 `"front"` (평칼라·후드 등 6곳) — 사유 글자에 조각이 없음 | BNP 또는 FNP | en back or front neck point (BNP/FNP) · ja バックネックポイント(BNP)またはフロントネックポイント(FNP) |
    | `err.ui.ambiguous-front-neck-point` | `frontNecklineFromBodice` (앞판만) | FNP | en front neck point (FNP) · ja フロントネックポイント(FNP) |
    | `err.ui.invalid-break-point` | `buildBreakLine` 앞목점→꺾임 끝 | FNP | en «The FNP» → front neck point (FNP) · ja (FNP) 덧붙임 |
    | `note.collar-presets.input-break-point-distance-cm` | 같은 값의 입력 칸 이름 | FNP | 이미 FNP — 그대로(칸 이름 길이) |
    | `inspector.insp.inp-button-*` · `note.ui.set-buttons-note-5/6` | 단추 위치 | FNP | 3-1 값 그대로 |
  - ② 시접선 12키 → en cut line · ja 裁ち切り線 (`err.cut-prep.*` 3 · `err.cut-print.preflight-12/13` · `err.seam-allowance.*` 7).
  - ③ `note.ui.frill-summary-gather` ja 付け辺 → 付け線.
  - ④ 올림형 보류(값 그대로): 스탠드 칼라 C·D(`record-stand-collar-c/d`) — 칼라 기초 수평선의 앞 중심 끝 Ⓑ 를 위로 올리는 양 `frontRiseCm`(C 3 · D 8.5, A 1 · B 0). D 는 기초선 감산 2.5 · 안내점 Ⓐ 올림 2 를 더함(`computeStand`).
  - ⑤ 위칼라 보류(값 그대로).
- en 버튼(78px, 글자 칸 66 · 72px): Center bodice → **Bodice mid**(64.3/66) · Sleeve to right → **Sleeve →** · Reset layout → **Reset** · Draw lines · curves → **Draw lines** · Finish drawing → **Finish**(`canvas.line-quick-bar.line-quick-finish` — 빠른 막대 «그리기 완료» 와 같은 키). 브라우저(격리 `127.0.0.1:8420`, localStorage 시작 0 · 끝 0, 원형 완료 → 디자인)에서 다섯 개 모두 scrollWidth = clientWidth · 콘솔 오류 0. ja·ko 는 원래 안 잘림.
- `cutDxfCheck` 2b 가 en/ja 알림을 옛 글자(seam allowance line · 縫い代線)로 찾던 것을 새 글자로.
- 바이트: `b89d372` 와 같음 — 인쇄 HTML 6 · DXF 3종 × none/ko/en/ja · 저장 덤프 ko(기본) · 실제 ko/en/ja.
- 검사: `i18nKeysCheck` 75 · `i18nMsgCheck` 38 · `i18nSavedBytesCheck` 29 · `i18nErrCheck` 33 · `i18nLogicTextCheck` 19 · `i18nPresetCheck` 34 · `appleUiCheck` 39 · `seamAllowanceCheck` 44 · `cutPrintCheck` 73 · `cutPrepIntegrationCheck` 64 · `designLineToolCheck` 165 · `sideSeamMagnetCheck` 102 · `collarPresetsCheck` 532 · `seamMatchCheck` 55 · `projectFileCheck` 113 · `cutDxfCheck` 52 × none/ko/en/ja. 전체 runAll 은 돌리지 않음.
- 용어집(커밋하지 않음): K 절 승인 33줄 · 보류 2줄(올림형 · 위칼라).

## 3-4d 올림형 · 몸판 중앙 버튼 (2026-12-02)

- 기준 `063b334`. 앱 v2026.12.02.4 · `i18n.js ?v=`·`LOCALE_VER` 2026120204. `ko.js`·보호 파일·css·요소 id·핸들러 무변경.
- 형건님 결정: 올림형 = en **front rise type** · ja **前上がり形** (`note.collar-presets.record-stand-collar-c/d` · 예전 rise type / 上げ形). 용어집 K 절 보류 → 승인으로 옮김(커밋하지 않음 · 보류는 위칼라 1줄).
- `inspector.insp.btn-layout-center-body` en Bodice mid → **Center**. 브라우저(격리 `127.0.0.1:8420`, localStorage 시작 0 · 끝 0, 원형 완료 → 디자인): 글자 39.1/66px · scrollWidth = clientWidth = 78 · 나머지 4개도 그대로 안 잘림 · 콘솔 오류 0. C/D 이름이 en/ja 에서 새 글자, ko 는 그대로.
- 바이트: `063b334` 와 같음 — 인쇄 HTML 6 · DXF 3종 × none/ko/en/ja · 저장 덤프 ko(기본) · 실제 ko/en/ja.
- 전체 runAll(모든 수정 뒤 한 번 · 배경 실행): **169 suite 전부 통과** · 실패 줄 0 · 골든 파일 변경 없음.
