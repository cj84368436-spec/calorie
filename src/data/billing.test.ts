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
import { buyable, priceLabel, withListPrices } from "../billing/model";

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

test("iOS 연간 체험 조회 실패 시 일반 연간 상품으로 표시한다", async () => {  const intro = { price: 0, period: "P1W", cycles: 1 };
  const unavailable = async () => { throw new Error("Store unavailable"); };
  assert.deepEqual(await iosAnnualOffer(intro, unavailable), { trial: false });
  assert.deepEqual(await iosAnnualOffer(intro, async () => false), { trial: false });
  assert.deepEqual(await iosAnnualOffer(intro, async () => true), { trial: true });
  assert.deepEqual(await iosAnnualOffer(null, unavailable), { trial: false });
  assert.equal(await iosAnnualOffer({ ...intro, price: 10 }, unavailable), undefined);
});

test("스토어 상품이 비어 있어도 월·연·팩 세 상품의 가격이 남는다", () => {
  const plans = withListPrices([]);
  assert.deepEqual(
    plans.map((plan) => [plan.id, plan.price, plan.trial, plan.source]),
    [
      ["monthly", "4,900원", false, "list"],
      ["yearly", "19,900원", true, "list"],
      ["receipt", "1,900원", false, "list"],
    ],
  );
  assert.deepEqual(
    plans.map(priceLabel),
    ["월 4,900원", "연 19,900원", "1회 1,900원"],
  );
  // 목록 가격은 보여 주기만 하고 결제할 수는 없다.
  assert.equal(buyable(plans[0]), false);
});

test("스토어가 확인한 상품은 그 가격을 그대로 쓴다", () => {
  const store = [
    { id: "yearly" as const, price: "₩19,900", trial: true, source: "store" as const },
  ];
  const plans = withListPrices(store);
  assert.equal(plans.find((plan) => plan.id === "yearly")?.price, "₩19,900");
  assert.equal(plans.find((plan) => plan.id === "yearly")?.trial, true);
  assert.equal(priceLabel(plans[1]), "₩19,900 / 연");
  assert.equal(buyable(plans[1]), true);
  assert.equal(buyable(plans[0]), false);
  assert.equal(buyable(undefined), false);
});
