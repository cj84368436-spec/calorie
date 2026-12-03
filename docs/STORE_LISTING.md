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
먹은 간식·야식을 접시에 올리고 걸음으로 태우세요. 얼마나 태웠는지 한눈에 보입니다.
```

### Google Play 전체 설명

```
먹은 걸 태워 없애는 다이어트, 칼로리.

밤에 먹은 치킨, 낮에 마신 라떼. 숫자로만 남기면 금방 잊혀집니다.
칼로리는 그 음식을 접시에 올려 두고, 걸음과 운동으로 조금씩 태워 없앱니다.

· 접시 위 음식이 걸을수록 실제로 타들어갑니다. 태운 비율과 남은 걸음을 함께 보여 줍니다.
· 뛰거나 계단을 오르면 불꽃이 파랗게 커지고, 차감 속도도 빨라집니다.
· 다 태운 날은 태우기 도장과 영수증으로 남고, 진열장에 하나씩 쌓입니다.
· 못 태운 음식은 다음 날로 가볍게 넘어갑니다. 하루 실패로 끝나지 않습니다.
· 홈 화면 위젯과 iOS 잠금화면 위젯에서 오늘 접시에서 태운 비율을 바로 확인할 수 있습니다. 소형 홈 위젯과 iOS 잠금화면 위젯은 무료입니다.

걸음 수와 운동 기록은 Apple 건강 또는 Health Connect에서 읽기만 합니다.
기록은 기기 안에만 저장하고, 개발자 서버로 보내지 않습니다. 광고도 없습니다.

대표 음식 40종을 무료로 횟수 제한 없이 태울 수 있습니다. 태우기 영수증 첫 내보내기는 무료이며 이후 저장·공유는 Pro 또는 영수증 팩으로 이용할 수 있습니다.

[선택] Pro 구독과 영수증 팩
· Pro에는 전체 진열장, 중형·대형 홈 위젯, 영수증 저장·공유가 포함됩니다.
· 한국 기준 월간 ₩4,900, 연간 ₩19,900이며 자동 갱신됩니다. 자격이 확인된 연간 구독에만 7일 무료 체험이 제공됩니다.
· 영수증 팩은 한국 기준 ₩1,900의 일회성 구매입니다.

칼로리 소모량은 추정치이며 의료적 조언을 대신하지 않습니다. 무리한 운동은 전문가와 상담하세요.
```

### 스크린샷 6장 구성

| 순서 | 화면 | 문구 |
|---|---|---|
| 1 | 가벼운 간식 선택과 첫 태우기 | "먹은 간식, 걸어서 태우세요" |
| 2 | 홈 접시와 게이지 | "68% 태움 · 5,500보 남음" |
| 3 | 강불 연출 | "뛰면 불이 파래집니다" |
| 4 | 진열장과 완료 도장 | "다 태우면 도장이 쌓입니다" |
| 5 | 잠금화면·홈 위젯 | "잠금화면에서 오늘 접시를" |
| 6 | 태우기 영수증 | "오늘의 태우기 영수증" |

- 실제 화면만 넣고, "살이 빠진다"처럼 결과를 단정하는 문구는 쓰지 않습니다.
- 스크린샷에는 개인 건강 기록이 드러나지 않게 합니다.

---

## 2. 스토어 배포 빌드 테스트 (Apple·Google 공통)

1. 앱을 처음 실행하고 온보딩에서 가벼운 간식을 고릅니다. 건강 기록 읽기 권한 요청이 나오면 거부합니다.
2. "걸음 수 직접 입력"에 오늘의 전체 걸음 수를 입력하고 "걸음 수 저장"을 누릅니다. 진행률이 바뀌면 "오늘의 접시 시작하기"를 누릅니다.
3. 홈의 태우기 진행률을 확인합니다. 걸음만으로 음식이 완료되지 않았으면 설정의 "걸음 수 직접 입력"에서 오늘의 전체 걸음 수를 높여 저장합니다. 운동은 홈의 운동 종류를 누른 다음 시간 시트에서 기록을 확정합니다.
4. 완료 화면 또는 태우기 진열장에서 영수증을 엽니다. 첫 사진 저장 또는 공유는 무료이며 이후 내보내기에는 Pro 또는 영수증 팩이 필요합니다. 구매·복원은 각 스토어 테스트 계정으로 확인합니다.

개발용 "데모 모드"와 "결제 목업" 스위치는 개발 빌드(`__DEV__`)에서만 표시됩니다.

---

## 3. Apple App Store 심사 메모 (한국어)

> 칼로리(app.calorie.plate)는 먹은 음식의 칼로리를 걸음·운동으로 태우는 과정을 보여 주는 기록 앱입니다. 회원가입과 로그인이 없고, 기록은 기기 안에만 저장합니다.

1. **수동 걸음으로 테스트**: 앱을 처음 열고 가벼운 간식을 고릅니다. Apple 건강 권한을 거부한 뒤 "걸음 수 직접 입력" → "걸음 수 저장" → "오늘의 접시 시작하기"를 누릅니다. 설정에서도 오늘의 전체 걸음 수를 다시 입력할 수 있습니다. 홈에서 태우기 진행률을 확인하고 완료 화면 또는 진열장에서 영수증을 엽니다.
2. **건강 데이터(HealthKit)**: 걸음 수·오른 층수·운동 기록을 읽기 전용으로만 요청합니다. 쓰기 권한은 요청하지 않으며(`NSHealthUpdateUsageDescription` 없음), 건강 앱에 기록을 남기지 않습니다. 연결은 선택 사항이고, 거부해도 걸음 수를 직접 입력하고 홈에서 운동을 선택해 시간을 확정할 수 있습니다. 건강 데이터는 개발자 서버로 전송하지 않고 제3자에게 제공하지 않으며 광고에 쓰지 않습니다.
3. **자동 갱신 구독**: 월간·연간 구독은 해지 전까지 자동 갱신되며, 페이월에 가격·주기·자동 갱신 고지·구독 관리 링크·"구매 내역 복원" 버튼·이용약관·개인정보 처리방침 링크를 모두 배치했습니다. 연간 구독의 7일 무료 체험은 스토어가 자격을 판정하며, 화면에는 자격이 확인된 경우에만 "7일 무료 체험" 문구가 나옵니다.
4. **일회성 구매**: 첫 영수증 내보내기는 무료입니다. 이후 저장·공유를 여는 비소모성 영수증 팩(한국 기준 ₩1,900)은 구매 복원으로 되살릴 수 있습니다.
5. **안전 고지**: 온보딩 하단과 설정 하단에 "칼로리 소모량은 추정치이며 의료적 조언을 대신하지 않습니다. 무리한 운동은 전문가와 상담하세요."를 표시합니다.
6. **개인정보·약관**: 앱 설정 → 약관과 방침에서 https://cj84368436-spec.github.io/calorie/privacy.html 와 https://cj84368436-spec.github.io/calorie/terms.html 를 엽니다.
7. **문의**: cjen8436@gmail.com

### Review notes (English)

> Calorie (app.calorie.plate) is a food-burning tracker: users place what they ate on a plate and burn it off with steps and workouts. There is no account or sign-in, and all records stay on the device.

1. **Test with manual steps**: On first launch, choose a light snack and decline Apple Health access. Enter the total steps for today under "걸음 수 직접 입력" (Enter steps manually), tap "걸음 수 저장" (Save steps), then "오늘의 접시 시작하기" (Start today’s plate). Update the total in Settings to test completion, then open the receipt from the completion screen or showcase.
2. **HealthKit**: Read-only access to steps, flights climbed and workouts. No write permission is requested and no data is written back to Health. Health access is optional; users can enter steps manually and log workouts on Home by choosing an activity and confirming its duration. Health data is never sent to a developer server, shared with third parties, or used for advertising.
3. **Auto-renewable subscriptions**: Monthly and yearly plans renew automatically unless cancelled. The paywall shows price, period, auto-renewal disclosure, a subscription management link, a "구매 내역 복원" (Restore Purchases) button, and links to the Terms of Use and Privacy Policy. The 7-day free trial for the yearly plan is eligibility-checked with StoreKit, and the trial copy is only shown when StoreKit confirms eligibility.
4. **One-time purchase**: The first receipt export is free. The one-time receipt pack (₩1,900 in Korea) unlocks future exports and can be restored.
5. **Safety notice**: Shown at the bottom of onboarding and Settings (calorie estimates are not medical advice; consult a professional before strenuous exercise).
6. **Legal**: Settings → "약관과 방침" opens the privacy policy and terms above.
7. **Contact**: cjen8436@gmail.com

---

## 4. Google Play 심사 메모

> 칼로리(app.calorie.plate)는 먹은 음식의 칼로리를 걸음·운동으로 태우는 기록 앱입니다. 로그인 없이 동작하고, 기록은 기기 안에만 저장합니다.

1. **수동 걸음으로 테스트**: 앱을 처음 열고 가벼운 간식을 선택합니다. Health Connect 권한을 거부하거나 사용할 수 없는 경우 "걸음 수 직접 입력" → "걸음 수 저장" → "오늘의 접시 시작하기"를 누릅니다. 설정에서 오늘의 전체 걸음 수를 다시 입력해 진행률과 완료를 확인한 뒤 영수증을 엽니다.
2. **수동 운동 기록**: 홈에서 운동 종류(산책·달리기·계단·근력)를 누른 다음 시간 시트에서 기록을 확정합니다.
3. **Health Connect 선언**: Activity and fitness 유형입니다. 읽는 항목은 `READ_STEPS`, `READ_FLOORS_CLIMBED`, `READ_EXERCISE` 세 가지이며, 모두 태우기 진행률 계산에만 씁니다. 권한 사유 화면은 `androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE` 인텐트로 앱이 열리도록 선언했고, 앱 설정 → "건강 데이터 개인정보 안내"와 "개인정보 처리방침"에서 같은 내용을 확인할 수 있습니다.
4. **데이터 안전성 양식**: 건강·활동 데이터는 기기 내에서만 처리하고 수집·전송하지 않습니다. 사진은 사용자가 영수증 저장을 선택할 때만 기기 사진첩에 기록하며 서버로 보내지 않습니다. 제3자 공유 없음, 광고 없음.
5. **구독과 Sandbox**: 한국 기준 월간 Pro(₩4,900), 연간 Pro(₩19,900), 비소모성 영수증 팩(₩1,900)이 있습니다. 7일 무료 체험은 스토어가 자격을 확인한 연간 구독에만 제공되며, 첫 영수증 내보내기는 무료입니다. Play 내부 테스트 트랙의 라이선스 테스터 계정으로 구매·복원·해지를 확인할 수 있습니다. 페이월의 "구매 내역 복원" 버튼으로 이전 구매를 복원합니다.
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
- [ ] 월간·연간 Pro와 일회성 영수증 팩, 연간 Pro의 7일 체험 오퍼를 양 스토어에 등록하고 RevenueCat Offering 연결
- [ ] `EXPO_PUBLIC_PRIVACY_URL`·`EXPO_PUBLIC_TERMS_URL`을 비워 두어 기본 GitHub Pages 주소가 쓰이는지 확인
- [ ] iOS는 `APPLE_TEAM_ID`와 App Group·HealthKit capability를 EAS 자격 증명에 설정
- [ ] TestFlight 내부 테스트 3일, 크래시 0 확인
- [ ] 배포 빌드에서 심사 시나리오(간식 선택 → 건강 권한 거부 → 수동 걸음 저장 → 완료 → 첫 영수증 내보내기) 확인
