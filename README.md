# 칼로리

걸음·운동으로 접시 위 음식을 태우는 Expo SDK 58 앱입니다. 기록은 기기에 저장합니다.

## 실행과 검증

Node와 npm에서 `npm ci`로 설치합니다. iOS는 Xcode가 있는 Mac에서 `npm run ios -- --device`, Android는 Android SDK가 있는 환경에서 `npm run android -- --device`로 개발 빌드를 설치합니다. 네이티브 패키지나 위젯 설정을 바꾼 뒤에는 개발 빌드를 다시 만듭니다.

```sh
npm test
npx tsc --noEmit
npx expo export --platform ios
```

## 아이콘과 마스코트

`assets/icon.png`(1024×1024, iOS·Android 공통)는 덤벨을 든 버거 마스코트이고, Android 적응형 아이콘은 `assets/adaptive-icon.png`를 전경으로, 배경색 `#71BBDF`를 씁니다(`app.json`의 `android.adaptiveIcon`). 마스코트 세 종은 `assets/mascots/`에 두고 `src/ui/Mascot.tsx`가 원본 배경색이 이어지는 둥근 배지로 그립니다 — 버거는 온보딩 첫 화면과 페이월 Pro 구독 카드, 피자는 태우기 진열장의 빈 상태, 치킨은 운동 시간 시트에 들어갑니다. 원본 일러스트는 오른쪽 아래 생성 도구 워터마크를 지운 뒤 잘라 썼습니다.

## 결제 설정

`.env.example`의 변수를 로컬 또는 EAS 빌드 환경에 설정합니다. RevenueCat의 iOS·Android **공개 SDK 키**를 사용합니다. 페이월의 이용약관과 개인정보처리방침 링크는 `EXPO_PUBLIC_TERMS_URL`·`EXPO_PUBLIC_PRIVACY_URL`이 유효한 `https://` 주소일 때 그 주소를 쓰고, 비어 있으면 `docs/`의 GitHub Pages 주소(`https://cj84368436-spec.github.io/calorie/…`)로 대체합니다(`src/legal/links.ts`).

| 상품 | 스토어 상품 ID 예시 | RevenueCat 현재 Offering의 패키지 | Entitlement |
|---|---|---|---|
| 월 구독 | calorie.pro.monthly | $rc_monthly | pro |
| 연 구독 | calorie.pro.yearly | $rc_annual | pro |
| 영수증 팩 | calorie.theme.all | receipt_pack | receipt |

한국 기준 월간 Pro는 ₩4,900, 연간 Pro는 ₩19,900, 일회성 영수증 팩은 ₩1,900입니다. 각 스토어 콘솔에서 가격과 연간 Pro의 7일 무료 체험을 구성합니다. 체험은 스토어에서 자격이 확인된 연간 구독자에게만 제공됩니다. Android에서는 스토어가 자격을 판정하는 7일 체험 오퍼에 `trial-7-days` 태그를 붙입니다. 영수증 팩은 비소모성으로 등록하고 Play 상품은 RevenueCat에서도 비소모성으로 지정합니다. 가입·복원·만료 흐름은 iOS Sandbox 테스터 및 Google Play 내부 테스트 트랙에서 확인합니다. 개발 빌드의 **설정 → 결제 목업**으로 스토어 계정 없이 페이월과 잠금 해제를 시험할 수 있고, 이 스위치는 `__DEV__` 빌드에만 나옵니다.

## 개발 빌드 데모와 스토어 심사

개발 빌드(`__DEV__`)의 설정에서 **데모 모드**를 켜면 샘플(5,000보, 65kg, 치즈버거·피자·감자튀김)로 홈이 바뀌고 상단에 "개발용 데모 모드 진행 중" 배지가 뜹니다. 데모는 메모리에만 있고 저장하지 않으므로 앱을 다시 열면 실제 기록으로 돌아갑니다. 데모 중에는 건강 데이터를 읽지 않고, 위젯에는 실제 기록만 게시하며, 알림을 예약하지 않습니다. 데모 영수증은 미리보기만 되고 저장·공유가 막힙니다. 구현은 `src/store/demo.ts`와 `src/store/useDayLog.ts`에 있습니다.

온보딩에서 배달 메뉴를 고르면 저장되지 않는 40% 예시 접시를 먼저 봅니다. "건강 앱 연결"을 눌렀을 때만 읽기 권한을 요청합니다. 연결 버튼 옆의 입력란에 오늘의 누적 걸음을 입력하면 권한 요청 없이 첫 접시를 시작할 수 있습니다. 0보로 시작한 뒤 홈에서 걸음을 입력해도 됩니다. 홈의 "지난번과 같게 담기"는 한 번 누르면 최근 음식의 분량과 정정한 kcal를 그대로 담으며, 3초 안에 되돌릴 수 있습니다. 운동은 "활동 추가"에서 종류와 시간을 고릅니다.

## 약관·방침·라이선스

- `docs/privacy.html`, `docs/terms.html`: 스토어와 앱이 함께 쓰는 정적 문서입니다. 저장소 `docs/`를 GitHub Pages로 공개해 위 기본 주소로 엽니다.
- `src/legal/links.ts`: 기본 주소와 `EXPO_PUBLIC_*` 재정의 규칙.
- `src/legal/notices.ts`: 안전 고지와 데모 문구. 온보딩 하단·설정 하단에 그대로 표시합니다.
- `app/licenses.tsx`: `src/legal/licenses.ts`에 담아 둔 오픈소스 라이선스 전문(영수증 글꼴 OFL 1.1, Expo·React Native MIT)을 오프라인으로 보여 줍니다.

`docs/STORE_LISTING.md`에 스토어 등록 문구·키워드·스크린샷 구성과 Apple/Google 심사 메모(한/영)를 정리했습니다.

## 기기 연동

- **건강 데이터**는 온보딩이나 설정에서 연결을 선택하면 읽기 권한을 요청합니다(걸음 수, 오른 층수, 운동 기록 · 읽기 전용). Android에서 자동 연동하려면 Health Connect를 사용할 수 있는 기기가 필요합니다. 건강 기록을 사용하지 않는 경우 홈이나 설정에서 오늘의 누적 걸음을 직접 입력할 수 있습니다.
- **Health Connect 권한 안내**: `plugins/withHealthPrivacy.js`가 `androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE`과 `android.intent.action.VIEW_PERMISSION_USAGE` 인텐트를 받는 액티비티 별칭을 AndroidManifest에 추가합니다. Health Connect에서 권한 사유를 열면 앱이 열리고, 같은 내용은 설정 → "건강 데이터 개인정보 안내"에서 개인정보 처리방침으로 연결됩니다.
- **건강 기록 백업 제외**: 같은 플러그인이 iOS `AppDelegate`에서 Application Support 폴더에 `isExcludedFromBackup`을 설정하고, Android는 `android:allowBackup="false"`와 `data_extraction_rules.xml`(클라우드 백업·기기 간 이전 제외)을 적용합니다.
- **iOS 위젯**은 본 앱 `app.calorie.plate`와 확장 `app.calorie.plate.widget` 양쪽에서 App Group `group.app.calorie.plate`를 활성화합니다. 본 앱에 HealthKit capability를 추가하고 `APPLE_TEAM_ID`와 프로비저닝 프로필을 설정합니다.
  - 홈 화면: 소형(무료)·중형·대형(Pro).
  - 잠금화면: `accessoryCircular`·`accessoryRectangular`·`accessoryInline` 세 가지를 모두 무료로 제공합니다. Live Activity는 넣지 않았습니다.
  - 잠금화면 위젯은 날짜가 지난 스냅샷, 데이터 없음, 태우기 완료(100% 태움)를 서로 다르게 표시하고, 음식 이름과 남은 kcal에는 `privacySensitive`를 적용합니다.
- Android에서는 런처 위젯 선택기에 소형(무료)·중형·대형(Pro)이 등록됩니다. 접시 위젯은 태운 비율을 보여 줍니다.
- **무료 이용**으로 대표 음식 50종을 횟수 제한 없이 태울 수 있습니다. Pro는 전체 진열장과 중형·대형 위젯을 제공합니다.
- **태우기 영수증**은 완료 화면·진열장에서 열 수 있습니다. 기본 종이 디자인은 횟수 제한 없이 무료로 저장·공유할 수 있습니다. 일회성 영수증 팩은 강불 디자인을 엽니다. 기존 팩 구매자와 활성 Pro 사용자도 이 디자인을 이용할 수 있습니다. 인스타그램 스토리 직접 전송에는 Meta 앱 ID와 Instagram 설치가 필요합니다. 시스템 공유와 사진 저장도 지원합니다.
- **알림**은 설정에서 종류별로 켭니다. 기기 현지 시각 08:30 이월, 19:00 태우기 미완료, 하루 첫 완료에 대해 로컬 알림을 사용합니다.

## EAS 빌드

`eas.json`에 세 프로필을 두었습니다. 앱 식별자(`app.calorie.plate`)와 프로젝트 ID·팀 ID는 저장소에 넣지 않았고, `eas init`과 EAS 자격 증명에서 채웁니다.

| 프로필 | 용도 | 특징 |
|---|---|---|
| development | 개발 빌드 | `developmentClient`, 내부 배포, Android APK |
| preview | 내부 테스트 | 내부 배포, Android APK |
| production | 스토어 제출 | `autoIncrement`, Android AAB |

`npx expo prebuild --clean`으로 네이티브 폴더를 다시 만들면 위 플러그인들의 결과(백업 제외 규칙, 인텐트 필터, 위젯 타깃)가 함께 생성됩니다. `ios/`·`android/`는 저장소에 커밋하지 않습니다(`.gitignore`).
