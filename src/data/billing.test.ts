// 결제 권한 분리, 무료 체험 표시 조건과 스토어 응답 분류를 검증한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  readAccess,
  entitlementFor,
  hasSevenDayTrial,
  iosAnnualOffer,
  purchaseError,
} from "../billing/model";

test("Pro and the permanent pack are independent, including after revocation", () => {
  assert.deepEqual(readAccess({ pro: { isActive: true } }), {
    pro: true,
    receipt: false,
  });
  assert.deepEqual(
    readAccess({ pro: { isActive: false }, receipt: { isActive: true } }),
    { pro: false, receipt: true },
  );
  assert.deepEqual(readAccess({}), { pro: false, receipt: false });
  assert.equal(entitlementFor("monthly"), "pro");
  assert.equal(entitlementFor("yearly"), "pro");
  assert.equal(entitlementFor("receipt"), "receipt");
});

test("seven-day trial copy requires a confirmed free, single-cycle week", () => {
  assert.equal(hasSevenDayTrial(true, 0, "P7D", 1), true);
  assert.equal(hasSevenDayTrial(true, 0, "P1W", 1), true);
  assert.equal(hasSevenDayTrial(false, 0, "P1W", 1), false);
  assert.equal(hasSevenDayTrial(true, 4900, "P1W", 1), false);
  assert.equal(hasSevenDayTrial(true, 0, "P3D", 1), false);
  assert.equal(hasSevenDayTrial(true, 0, "P1W", 2), false);
});

test("store cancellation, pending and previous purchases receive distinct outcomes", () => {
  assert.equal(purchaseError({ userCancelled: true }), "cancelled");
  assert.equal(purchaseError({ code: "1" }), "cancelled");
  assert.equal(purchaseError({ code: "20" }), "pending");
  assert.equal(purchaseError({ code: "6" }), "restore-required");
  assert.equal(purchaseError({ code: "2" }), "failed");
});

test("iOS 연간 체험 조회 실패 시 일반 연간 상품으로 표시한다", async () => {
  const intro = { price: 0, period: "P1W", cycles: 1 };
  const unavailable = async () => { throw new Error("Store unavailable"); };
  assert.deepEqual(await iosAnnualOffer(intro, unavailable), { trial: false });
  assert.deepEqual(await iosAnnualOffer(intro, async () => false), { trial: false });
  assert.deepEqual(await iosAnnualOffer(intro, async () => true), { trial: true });
  assert.deepEqual(await iosAnnualOffer(null, unavailable), { trial: false });
  assert.equal(await iosAnnualOffer({ ...intro, price: 10 }, unavailable), undefined);
});
