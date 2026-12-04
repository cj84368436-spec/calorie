// 기존 무료 사용 표시와 스토어 구매 복원 결과가 실제 디자인 내보내기에 미치는 영향을 검증한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import { mockModule } from "./testSupport/mockModule";

const stub = (id: string, value: unknown) =>
  mockModule(require.resolve(id), value);
let nativeSaves = 0;
let nativeShares = 0;
let granted = true;
let shared = true;
let restoreCount = 0;
let restoredAccess: Record<string, { isActive: boolean }> = {};
const date = "2026-12-04";
Object.assign(globalThis, { __DEV__: false });
process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY = "appl_test";

stub("react-native", {
  Platform: { OS: "ios" },
  AppState: { addEventListener() {} },
});
stub("@react-native-async-storage/async-storage", {
  // A previous version has already recorded a successful free export.
  getItem: async (key: string) =>
    key === "calorie.receipt.free-export-used" ? "1" : null,
});
stub("expo", {});
stub("expo-file-system", {
  Paths: { cache: "/cache" },
  Directory: class {
    create() {}
    list() {
      return [];
    }
  },
  File: class {
    uri = "file:///cache/test.png";
    create() {}
    write() {}
    delete() {}
  },
});
stub("expo-media-library", {
  requestPermissionsAsync: async () => ({ granted }),
  Asset: {
    create: async () => {
      nativeSaves++;
    },
  },
});
stub("react-native-share", {
  open: async () => {
    nativeShares++;
    return { success: shared };
  },
});
stub("react-native-purchases", {
  configure() {},
  addCustomerInfoUpdateListener() {},
  invalidateCustomerInfoCache: async () => {},
  getCustomerInfo: async () => ({
    requestDate: date,
    entitlements: { active: {} },
  }),
  getOfferings: async () => ({}),
  restorePurchases: async () => {
    restoreCount++;
    return { requestDate: date, entitlements: { active: restoredAccess } };
  },
});

const { exportReceipt, ReceiptPermissionError } =
  require("../receipt/exportReceipt") as typeof import("../receipt/exportReceipt");
const { getAccess, initBilling, restoreBilling } =
  require("../billing") as typeof import("../billing");

test("첫 무료 사용 표시가 이미 있어도 종이 영수증을 두 번씩 사진 저장·공유한다", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const action of ["save", "share", "save", "share"] as const)
    assert.equal(await exportReceipt(date, "png", action, "paper"), "exported");
  assert.equal(nativeSaves, 2);
  assert.equal(nativeShares, 2);
  assert.equal(getAccess().status, "loading");
  granted = false;
  await assert.rejects(
    exportReceipt(date, "png", "save", "paper"),
    ReceiptPermissionError,
  );
  granted = true;
  shared = false;
  assert.equal(await exportReceipt(date, "png", "share", "paper"), "cancelled");
  shared = true;
  assert.equal(await exportReceipt(date, "png", "share", "paper"), "exported");
});

test("강불은 무료 상태에서 잠기고 기존 팩 또는 활성 Pro를 복원하면 내보낼 수 있다", async () => {
  await initBilling();
  const before = nativeSaves;
  assert.equal(await exportReceipt(date, "png", "save", "blue"), "locked");
  assert.equal(nativeSaves, before);
  for (const entitlement of ["receipt", "pro"] as const) {
    restoredAccess = { [entitlement]: { isActive: true } };
    assert.equal(await restoreBilling(), "restored");
    assert.equal(getAccess()[entitlement], true);
    assert.equal(await exportReceipt(date, "png", "save", "blue"), "exported");
  }
  assert.equal(nativeSaves, before + 2);
  restoredAccess = {};
  assert.equal(await restoreBilling(), "empty");
  assert.equal(await exportReceipt(date, "png", "save", "blue"), "locked");
  assert.equal(await exportReceipt(date, "png", "save", "paper"), "exported");
  assert.equal(restoreCount, 3);
});
