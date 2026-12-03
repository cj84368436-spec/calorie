// Phase 3: 데모 격리, 법적 링크 폴백, 고지·라이선스 문구와 네이티브 설정을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { demoBook, demoCadence, demoFoods, demoSteps, isDemoItem } from "../store/demo";
import { legalDefaults, legalUrl, privacyUrl, termsUrl } from "../legal/links";
import {
  demoBadge,
  demoDetail,
  demoReceiptNotice,
  safetyNotice,
} from "../legal/notices";
import {
  expoLicense,
  licenseEntries,
  receiptFontLicense,
} from "../legal/licenses";

const read = (file: string) => readFileSync(path.join(process.cwd(), file), "utf8");

test("안전 고지와 개발용 데모 문구를 확인한다", () => {
  assert.equal(
    safetyNotice,
    "칼로리 소모량은 추정치이며 의료적 조언을 대신하지 않습니다. 무리한 운동은 전문가와 상담하세요.",
  );
  assert.equal(demoBadge, "개발용 데모 모드 진행 중");
  assert.match(demoDetail, /이 세션에서만/);
  assert.match(demoReceiptNotice, /저장·공유는 할 수 없/);
});

test("약관·방침 주소는 유효한 HTTPS 재정의가 없으면 저장소 페이지로 대체한다", () => {
  assert.equal(legalUrl("privacy"), legalDefaults.privacy);
  assert.equal(legalUrl("terms"), legalDefaults.terms);
  assert.equal(
    legalDefaults.privacy,
    "https://cj84368436-spec.github.io/calorie/privacy.html",
  );
  assert.equal(
    legalDefaults.terms,
    "https://cj84368436-spec.github.io/calorie/terms.html",
  );
  for (const value of ["", "   ", null, undefined]) {
    assert.equal(legalUrl("privacy", value), legalDefaults.privacy);
  }
  for (const value of [
    "http://example.com/privacy",
    "ftp://example.com/privacy",
    "cj84368436-spec.github.io/calorie/privacy.html",
    "https://",
    "javascript:alert(1)",
  ]) {
    assert.equal(legalUrl("terms", value), legalDefaults.terms);
  }
  assert.equal(
    legalUrl("privacy", "  https://example.com/private  "),
    "https://example.com/private",
  );
  assert.equal(privacyUrl(undefined), legalDefaults.privacy);
  assert.equal(termsUrl(undefined), legalDefaults.terms);
  assert.equal(privacyUrl("https://example.com/p"), "https://example.com/p");
});

test("라이선스 화면은 저장소의 글꼴 라이선스 전문을 그대로 담는다", () => {
  const original = read("src/receipt/OFL.txt").trimEnd();
  assert.equal(receiptFontLicense.text, original);
  assert.match(receiptFontLicense.text, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(receiptFontLicense.text, /Reserved Font Name 'Source'/);
  assert.match(receiptFontLicense.summary, /Open Font License/);
  assert.match(expoLicense.text, /650 Industries/);
  assert.match(expoLicense.text, /MIT License/);
  assert.equal(licenseEntries.length, 2);
  assert.deepEqual(
    licenseEntries.map((entry) => entry.name),
    [receiptFontLicense.name, expoLicense.name],
  );
});

test("라이선스 주소가 expect한 파일과 약관·방침 문서가 저장소에 있다", () => {
  const privacy = read("docs/privacy.html");
  const terms = read("docs/terms.html");
  for (const document of [privacy, terms]) {
    assert.match(document, /<meta name="viewport"/);
    assert.match(document, /cjen8436@gmail\.com/);
    assert.match(document, /2026년 12월 1일/);
  }
  assert.match(privacy, /Health Connect/);
  assert.match(privacy, /걸음 수/);
  assert.match(privacy, /오른 층수/);
  assert.match(privacy, /운동 기록/);
  assert.match(privacy, /RevenueCat/);
  assert.match(privacy, /제3자에게 제공하지 않/);
  assert.match(privacy, /광고/);
  assert.match(privacy, /2일치/);
  assert.match(terms, /자동으로 갱신/);
  assert.match(terms, /7일 무료 체험/);
  assert.match(terms, /구매 내역 복원/);
  assert.match(terms, /추정치이며 의료적 조언을 대신하지 않습니다/);
});

test("데모 샘플의 음식 칼로리는 앱 음식 목록과 같다", () => {
  const source = read("src/data/foods.ts");
  for (const food of demoFoods) {
    const match = source.match(
      new RegExp(`id: "${food.foodId}"[\\s\\S]{0,240}?kcal: (\\d+)`),
    );
    assert.ok(match, food.foodId + " 음식이 foods.ts에 없습니다.");
    assert.equal(Number(match[1]), food.kcal, food.foodId + " 칼로리 불일치");
  }
});

test("데모 모드는 5,000보·65kg·3종 샘플을 메모리에서만 만들고 알림을 예약하지 않는다", () => {
  const now = new Date(2026, 11, 1, 9);
  const book = demoBook(now);
  const day = book.days[book.date];

  assert.equal(book.date, "2026-12-01");
  assert.equal(book.settings.demo, true);
  assert.equal(book.settings.weight, 65);
  assert.equal(day.steps, 5000);
  assert.equal(day.cadence, demoCadence);
  assert.equal(day.items.length, 3);
  assert.ok(day.items.every(isDemoItem));
  assert.deepEqual(
    day.items.map((item) => item.foodId),
    ["cheese_burger", "pizza", "fries"],
  );
  assert.deepEqual(Object.values(book.settings.notifications), [
    false,
    false,
    false,
  ]);
  assert.deepEqual(book.completedUids, { "2026-12-01": [] });
  assert.deepEqual(book.showcase, []);
  assert.deepEqual(book.unfinished, []);
  assert.equal(book.settings.healthEnabled, undefined);
  // 샘플은 걸음만으로 일부가 타 있어 심사 중 바로 진행이 보인다.
  assert.ok(day.percent > 0 && day.percent < 100);
});

test("앱 설정은 건강 기록 백업 제외와 Health Connect 권한 안내를 연결한다", () => {
  const appConfig = JSON.parse(read("app.json")).expo;
  assert.ok(appConfig.plugins.includes("./plugins/withHealthPrivacy"));
  assert.ok(appConfig.plugins.includes("./plugins/withPlateAndroidWidgets"));
  assert.deepEqual(appConfig.android.permissions, [
    "android.permission.health.READ_STEPS",
    "android.permission.health.READ_FLOORS_CLIMBED",
    "android.permission.health.READ_EXERCISE",
  ]);
  assert.equal(appConfig.ios.bundleIdentifier, "app.calorie.plate");
  assert.equal(appConfig.android.package, "app.calorie.plate");

  const plugin = read("plugins/withHealthPrivacy.js");
  assert.match(plugin, /androidx\.health\.ACTION_SHOW_PERMISSIONS_RATIONALE/);
  assert.match(plugin, /android\.intent\.action\.VIEW_PERMISSION_USAGE/);
  assert.match(plugin, /HEALTH_PERMISSIONS/);
  assert.match(plugin, /isExcludedFromBackup/);
  assert.match(plugin, /applicationSupportDirectory/);
  assert.match(plugin, /allowBackup/);
  assert.match(plugin, /dataExtractionRules/);
  assert.match(plugin, /data_extraction_rules\.xml/);
  assert.match(plugin, /backup_rules\.xml/);
  assert.match(plugin, /cloud-backup/);
  assert.match(plugin, /device-transfer/);
});

test("iOS 위젯은 잠금화면 3종을 무료로 열고 Live Activity를 쓰지 않는다", () => {
  const widget = read("targets/plate/PlateWidget.swift");
  for (const family of [
    ".accessoryCircular",
    ".accessoryRectangular",
    ".accessoryInline",
  ]) {
    assert.match(widget, new RegExp(family.replace(".", "\\.")));
  }
  assert.match(widget, /privacySensitive\(\)/);
  assert.match(widget, /isExcludedFromBackup|isAccessory/);
  assert.match(widget, /group\.app\.calorie\.plate/);
  assert.match(widget, /calorie\.widget\.v1/);
  assert.match(widget, /calorie\.widget\.v2/);
  assert.match(widget, /태우기 진행률/);
  assert.match(widget, /Double\(snapshot\.burnedPercent\) \/ 100/);
  assert.match(widget, /family == \.systemSmall \|\| family\.isAccessory/);
  assert.match(widget, /questionmark\.circle/);
  assert.match(widget, /지난 접시|앱에서 확인/);
  assert.doesNotMatch(widget, /ActivityConfiguration|LiveActivity/);
});

test("EAS 프로필은 세 단계이고 스토어 식별자나 프로젝트 ID를 임의로 넣지 않는다", () => {
  const eas = JSON.parse(read("eas.json"));
  assert.deepEqual(Object.keys(eas.build).sort(), [
    "development",
    "preview",
    "production",
  ]);
  assert.equal(eas.build.development.developmentClient, true);
  assert.equal(eas.build.production.autoIncrement, true);
  for (const profile of Object.values(eas.build) as Record<string, unknown>[]) {
    assert.equal("projectId" in profile, false);
    assert.equal("env" in profile, false);
  }
  const appConfig = read("app.json");
  assert.doesNotMatch(appConfig, /teamId|projectId/i);
});
