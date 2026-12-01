# 칼로리

걸음·운동으로 접시 위 음식을 태우는 Expo SDK 58 앱입니다. 기록은 기기에 저장합니다.

## 실행과 검증

Node와 npm에서 `npm ci`로 설치합니다. iOS는 Xcode가 있는 Mac에서 `npm run ios -- --device`, Android는 Android SDK가 있는 환경에서 `npm run android -- --device`로 개발 빌드를 설치합니다. 네이티브 패키지나 위젯 설정을 바꾼 뒤에는 개발 빌드를 다시 만듭니다.

```sh
npm test
npx tsc --noEmit
npx expo export --platform ios
```

## 결제 설정

`.env.example`의 변수를 로컬 또는 EAS 빌드 환경에 설정합니다. RevenueCat의 iOS·Android **공개 SDK 키**를 사용합니다. 페이월의 이용약관과 개인정보처리방침에는 공개 HTTPS 주소를 지정합니다.

| 상품 | 스토어 상품 ID 예시 | RevenueCat 현재 Offering의 패키지 | Entitlement |
|---|---|---|---|
| 월 구독 | calorie.pro.monthly | $rc_monthly | pro |
| 연 구독 | calorie.pro.yearly | $rc_annual | pro |
| 영수증 팩 | calorie.theme.all | receipt_pack | receipt |

월 구독의 7일 무료체험과 한국 가격은 각 스토어 콘솔에서 구성합니다. Android에서는 스토어가 자격을 판정하는 7일 체험 오퍼에 `trial-7-days` 태그를 붙입니다. 영수증 팩은 비소모성으로 등록하고 Play 상품은 RevenueCat에서도 비소모성으로 지정합니다. 가입·복원·만료 흐름은 iOS Sandbox 테스터 및 Google Play 내부 테스트 트랙에서 확인합니다. 개발 빌드의 **설정 → 결제 목업**으로 스토어 계정 없이 페이월과 잠금 해제를 시험할 수 있습니다.

## 기기 연동

- **건강 데이터**는 설정에서 연결을 선택하면 읽기 권한을 요청합니다. Android에서 자동 연동하려면 Health Connect를 사용할 수 있는 기기가 필요합니다. 시뮬레이터나 데이터가 없는 환경에서는 원터치 운동과 접시 데모를 사용할 수 있습니다. 접시 데모를 종료하면 기존 기록으로 돌아갑니다.
- **iOS 위젯**은 본 앱 `app.calorie.plate`와 확장 `app.calorie.plate.widget` 양쪽에서 App Group `group.app.calorie.plate`를 활성화합니다. 본 앱에 HealthKit capability를 추가하고 `APPLE_TEAM_ID`와 프로비저닝 프로필을 설정합니다. Android에서는 런처 위젯 선택기에 세 가지 크기가 등록됩니다.
- **영수증**은 완료 화면·진열장에서 열 수 있습니다. 인스타그램 스토리 직접 전송에는 Meta 앱 ID와 Instagram 설치가 필요합니다. 시스템 공유와 사진 저장도 지원합니다.
- **알림**은 설정에서 종류별로 켭니다. 기기 현지 시각 08:30 이월, 19:00 미소각, 하루 첫 완료에 대해 로컬 알림을 사용합니다.
