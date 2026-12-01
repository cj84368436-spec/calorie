# 칼로리 — 스토어 등록 문구와 심사 메모

- 대상 빌드: `app.calorie.plate` (iOS·Android)
- 개인정보 처리방침: https://cj84368436-spec.github.io/calorie/privacy.html
- 이용약관: https://cj84368436-spec.github.io/calorie/terms.html
- 문의 메일: cjen8436@gmail.com
- 2026-12-01 기준 초안입니다. 스토어 콘솔에 그대로 붙일 수 있게 쓰고, 가격처럼 콘솔에서 확정하는 값은 표시해 두었습니다.

---

## 1. 공통 등록 정보

| 항목 | 값 |
|---|---|
| 앱 이름 (30자) | 칼로리 — 먹은 만큼 태우는 접시 |
| 부제 / 짧은 설명 (30자) | 걸을수록 타들어가는 칼로리 접시 |
| 카테고리 | 건강 및 피트니스 |
| 언어 | 한국어 (기본) |
| 가격 | 무료 (앱 내 구매) |
| 연령 등급 | 건강·피트니스 콘텐츠, 의료 조언 아님 고지 후 스토어 질문지로 확정 |
| 계정 | 없음 (로그인·회원가입 없음) |

### 키워드 (iOS 100자 이내)

```
칼로리,다이어트,걸음,만보,소모,운동,간식,야식,체중,위젯,건강,헬스
```

### Google Play 짧은 설명 (80자 이내)

```
먹은 간식·야식을 접시에 올리고 걸음으로 태우세요. 남은 칼로리가 눈에 보입니다.
```

### Google Play 전체 설명

```
먹은 걸 태워 없애는 다이어트, 칼로리.

밤에 먹은 치킨, 낮에 마신 라떼. 숫자로만 남기면 금방 잊혀집니다.
칼로리는 그 음식을 접시에 올려 두고, 걸음과 운동으로 조금씩 태워 없앱니다.

· 접시 위 음식이 걸을수록 실제로 타들어갑니다. 남은 양은 "68% · 5,500보 남음"처럼 한 줄로 보여 줍니다.
· 뛰거나 계단을 오르면 불꽃이 파랗게 커지고, 차감 속도도 빨라집니다.
· 다 태운 날은 소각 도장과 영수증으로 남고, 진열장에 하나씩 쌓입니다.
· 못 태운 음식은 다음 날로 가볍게 넘어갑니다. 하루 실패로 끝나지 않습니다.
· 홈 화면과 잠금화면 위젯에서 오늘 접시의 남은 양을 바로 확인할 수 있습니다.

걸음 수와 운동 기록은 Apple 건강 또는 Health Connect에서 읽기만 합니다.
기록은 기기 안에만 저장하고, 개발자 서버로 보내지 않습니다. 광고도 없습니다.

[선택] Pro 구독
· 긴 기록과 위젯 크기 확장, 영수증 테마, 꾸미기 테마
· 월간/연간 자동 갱신, 월간 구독은 7일 무료 체험

칼로리 소모량은 추정치이며 의료적 조언을 대신하지 않습니다. 무리한 운동은 전문가와 상담하세요.
```

### 스크린샷 6장 구성

| 순서 | 화면 | 문구 |
|---|---|---|
| 1 | 온보딩 40% 소각 연출 | "먹은 간식, 걸어서 태우세요" |
| 2 | 홈 접시와 게이지 | "68% 태움 · 5,500보 남음" |
| 3 | 강불 연출 | "뛰면 불이 파래집니다" |
| 4 | 진열장과 완료 도장 | "다 태우면 도장이 쌓입니다" |
| 5 | 잠금화면·홈 위젯 | "잠금화면에서 오늘 접시를" |
| 6 | 소각 영수증 | "오늘의 소각 영수증" |

- 실제 화면만 넣고, "살이 빠진다"처럼 결과를 단정하는 문구는 쓰지 않습니다.
- 데모 모드로 만든 화면도 실제 앱 화면이지만, 스크린샷에는 실제 기록처럼 보이는 개인정보가 없어야 합니다.

---

## 2. 심사용 데모 모드 (Apple·Google 공통)

심사 환경(시뮬레이터·에뮬레이터)에는 걸음 데이터가 없습니다. 앱의 데모 모드는 심사를 위해 준비한, 저장되지 않는 샘플입니다.

**켜는 방법**: 앱 실행 → 오른쪽 위 톱니바퀴(설정) → 맨 아래 "데모 모드" 스위치 켜기 → 뒤로.

**데모에서 보이는 것**

- 5,000보(65kg 기준), 음식 3종: 치즈버거·피자·감자튀김
- 홈 상단에 "심사용 데모 모드 진행 중" 배지
- 홈의 "데모 걸음" 버튼으로 5,000보 주입, 1,000보 더 걷기, 0보 초기화

**데모에서 바뀌지 않는 것**

- 실제 접시·완료 기록·진열장·무료 이용 횟수: 읽지도 쓰지도 않습니다(메모리 전용).
- 위젯 스냅샷: 실제 기록만 게시합니다.
- 건강 데이터: 읽기·쓰기를 하지 않습니다(데모 중 설정의 건강 항목이 숨겨짐).
- 알림: 예약하지 않습니다.
- 앱을 완전히 종료했다 다시 열면 실제 기록으로 돌아옵니다.
- 데모 영수증은 미리보기만 되고 "사진에 저장"·"공유" 버튼이 나오지 않습니다.
- 구독 권한은 실제 구매 권한을 그대로 씁니다. 데모가 Pro를 열어 주지 않습니다.

**결제 목업**: 개발 빌드(`__DEV__`)에서만 설정 → "결제 목업"이 보입니다. 배포 빌드에는 이 스위치가 없습니다.

---

## 3. Apple App Store 심사 메모 (한국어)

> 칼로리(app.calorie.plate)는 먹은 음식의 칼로리를 걸음·운동으로 태우는 과정을 보여 주는 기록 앱입니다. 회원가입과 로그인이 없고, 기록은 기기 안에만 저장합니다.

1. **데모 모드**: 시뮬레이터에는 걸음 데이터가 없어 심사용 샘플을 준비했습니다. 앱 실행 → 설정(오른쪽 위 톱니바퀴) → "데모 모드" 켜기. 홈 상단에 "심사용 데모 모드 진행 중" 배지가 뜨고, 5,000보·65kg·음식 3종(치즈버거·피자·감자튀김)이 보입니다. 홈의 "데모 걸음"에서 걸음 수를 조정할 수 있습니다. 데모는 저장되지 않으며 앱을 다시 열면 실제 기록으로 돌아옵니다.
2. **건강 데이터(HealthKit)**: 걸음 수·오른 층수·운동 기록을 읽기 전용으로만 요청합니다. 쓰기 권한은 요청하지 않으며(`NSHealthUpdateUsageDescription` 없음), 건강 앱에 기록을 남기지 않습니다. 연결은 선택 사항이고, 거부해도 원터치 운동 버튼으로 앱이 완전히 동작합니다. 건강 데이터는 개발자 서버로 전송하지 않고 제3자에게 제공하지 않으며 광고에 쓰지 않습니다.
3. **자동 갱신 구독**: 월간·연간 구독은 해지 전까지 자동 갱신되며, 페이월에 가격·주기·자동 갱신 고지·구독 관리 링크·"구매 내역 복원" 버튼·이용약관·개인정보 처리방침 링크를 모두 배치했습니다. 월간 구독의 7일 무료 체험은 스토어가 자격을 판정하며, 화면에는 자격이 확인된 경우에만 "7일 무료 체험" 문구가 나옵니다.
4. **일회성 구매**: 영수증·테마 팩은 비소모성 상품이며 구매 복원으로 되살릴 수 있습니다.
5. **안전 고지**: 온보딩 하단과 설정 하단에 "칼로리 소모량은 추정치이며 의료적 조언을 대신하지 않습니다. 무리한 운동은 전문가와 상담하세요."를 표시합니다.
6. **개인정보·약관**: 앱 설정 → 약관과 방침에서 https://cj84368436-spec.github.io/calorie/privacy.html 와 https://cj84368436-spec.github.io/calorie/terms.html 를 엽니다.
7. **문의**: cjen8436@gmail.com

### Review notes (English)

> Calorie (app.calorie.plate) is a food-burning tracker: users place what they ate on a plate and burn it off with steps and workouts. There is no account or sign-in, and all records stay on the device.

1. **Demo mode (no health data needed)**: Launch the app, tap the gear icon (Settings), turn on "데모 모드" (Demo mode). A badge "심사용 데모 모드 진행 중" appears on Home with a non-persistent sample: 5,000 steps, 65 kg, and three foods (cheese burger, pizza, fries). Use "데모 걸음" on Home to change the sample step count. Nothing is saved; relaunching the app returns to the real records.
2. **HealthKit**: Read-only access to steps, flights climbed and workouts. No write permission is requested and no data is written back to Health. Health access is optional; without it the app still works fully through one-tap workout buttons. Health data is never sent to a developer server, shared with third parties, or used for advertising.
3. **Auto-renewable subscriptions**: Monthly and yearly plans renew automatically unless cancelled. The paywall shows price, period, auto-renewal disclosure, a subscription management link, a "구매 내역 복원" (Restore Purchases) button, and links to the Terms of Use and Privacy Policy. The 7-day free trial for the monthly plan is eligibility-checked with StoreKit, and the trial copy is only shown when StoreKit confirms eligibility.
4. **One-time purchase**: The receipt/theme pack is a non-consumable product and can be restored.
5. **Safety notice**: Shown at the bottom of onboarding and Settings (calorie estimates are not medical advice; consult a professional before strenuous exercise).
6. **Legal**: Settings → "약관과 방침" opens the privacy policy and terms above.
7. **Contact**: cjen8436@gmail.com

---

## 4. Google Play 심사 메모

> 칼로리(app.calorie.plate)는 먹은 음식의 칼로리를 걸음·운동으로 태우는 기록 앱입니다. 로그인 없이 동작하고, 기록은 기기 안에만 저장합니다.

1. **데모 진입 경로**: 앱 실행 → 오른쪽 위 톱니바퀴(설정) → 아래쪽 "데모 모드" 켜기 → 홈. 홈 상단에 "심사용 데모 모드 진행 중" 배지와 5,000보·65kg·음식 3종 샘플이 나옵니다. 홈의 "데모 걸음"에서 5,000보 주입·1,000보 더 걷기·0보 초기화를 시험할 수 있습니다. 데모는 메모리에만 있고 앱을 다시 열면 실제 기록으로 돌아갑니다.
2. **건강 권한 없이 테스트하는 방법**: 설정의 "건강 기록 연결"을 누르지 않아도 앱 전체를 쓸 수 있습니다. 홈 아래 원터치 운동 버튼(산책·달리기·계단·근력)과 데모 모드로 소각·완료·영수증 흐름을 모두 확인할 수 있습니다. Health Connect 권한을 거부해도 수동 입력으로 동작합니다.
3. **Health Connect 선언**: Activity and fitness 유형입니다. 읽는 항목은 `READ_STEPS`, `READ_FLOORS_CLIMBED`, `READ_EXERCISE` 세 가지이며, 모두 소각량 계산에만 씁니다. 권한 사유 화면은 `androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE` 인텐트로 앱이 열리도록 선언했고, 앱 설정 → "건강 데이터 개인정보 안내"와 "개인정보 처리방침"에서 같은 내용을 확인할 수 있습니다.
4. **데이터 안전성 양식**: 건강·활동 데이터는 기기 내에서만 처리하고 수집·전송하지 않습니다. 사진은 사용자가 영수증 저장을 선택할 때만 기기 사진첩에 기록하며 서버로 보내지 않습니다. 제3자 공유 없음, 광고 없음.
5. **구독과 Sandbox**: 월간(7일 무료 체험 오퍼)·연간 구독, 그리고 비소모성 영수증·테마 팩이 있습니다. Play 내부 테스트 트랙의 라이선스 테스터 계정으로 구매·복원·해지를 확인할 수 있습니다. 페이월의 "구매 내역 복원" 버튼으로 이전 구매를 복원합니다.
6. **문의**: cjen8436@gmail.com

### Health apps declaration (복사용)

```
The app reads steps, floors climbed and exercise sessions from Health Connect, read-only,
to estimate how much of the food on the user's plate has been burned off.
Data is processed on-device only. It is never sent to a server, shared with third parties,
or used for advertising. Users can revoke access in Health Connect or in the app settings,
and can delete all records from Settings > 내 기록 지우기.
```

---

## 5. 제출 전 확인 목록

- [ ] App Store Connect에 개인정보 처리방침 URL과 이용약관 URL 등록
- [ ] Play Console 앱 콘텐츠 → 건강 앱 선언, 데이터 안전성 양식 작성
- [ ] Health Connect 권한 사유 화면이 앱으로 열리는지 실제 기기에서 확인
- [ ] 구독 상품 3종(월·연·팩)과 7일 체험 오퍼를 양 스토어에 등록하고 RevenueCat Offering 연결
- [ ] `EXPO_PUBLIC_PRIVACY_URL`·`EXPO_PUBLIC_TERMS_URL`을 비워 두어 기본 GitHub Pages 주소가 쓰이는지 확인
- [ ] iOS는 `APPLE_TEAM_ID`와 App Group·HealthKit capability를 EAS 자격 증명에 설정
- [ ] TestFlight 내부 테스트 3일, 크래시 0 확인
- [ ] 데모 모드로 실제 심사 시나리오(온보딩 → 데모 → 걸음 주입 → 완료 → 영수증 차단) 한 번 통과
