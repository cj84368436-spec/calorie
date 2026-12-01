// 데모 격리와 자정 이후 건강 기록 보정의 통합 경계를 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { demoBook } from "../store/demo";
import { advance, emptyBook, updateDay, type Item } from "./rollover";
import { reconcileYesterday } from "../health/history";
import { receiptData } from "../receipt/receiptData";
const date = "2026-11-30";
const item: Item = {
  uid: "1",
  foodId: "street_toast",
  original: 400,
  kcal: 400,
  addedAt: 1,
  days: 0,
  qty: 1,
  burned: 0,
};
function setup() {
  const book = emptyBook(date);
  book.settings.weight = 70;
  return updateDay(
    book,
    { ...book.days[date], items: [item], onboardingSeedSteps: 4000 },
    100,
  );
}
test("데모 추가·초기화·완료는 실접시나 무료 횟수를 변경하지 않는다", () => {
  const real = setup();
  const demo = demoBook(real);
  const day = demo.days[date];
  assert.equal(day.steps, 4000);
  assert.equal(
    updateDay(demo, { ...day, steps: 5000 }, 100).days[date].percent,
    50,
  );
  assert.equal(
    updateDay(demo, { ...day, steps: 0 }, 100).days[date].percent,
    0,
  );
  assert.equal(
    updateDay(demo, { ...day, steps: 10000 }, 100).completedUids[date].length,
    1,
  );
  assert.equal(real.days[date].steps, 0);
  assert.equal(real.days[date].percent, 40);
  assert.deepEqual(real.showcase, []);
  assert.deepEqual(real.completedUids[date], []);
});
test("어제 운동이 늦게 도착해도 어제 카드만 발행하고 오늘 이월분은 중복 소각하지 않는다", () => {
  const real = setup();
  const now = new Date(2026, 11, 1, 9);
  const today = advance(real, now);
  const sample = {
    steps: 10000,
    runningSteps: 0,
    cadence: 0,
    changedAt: now.getTime() - 86400000,
  };
  const corrected = reconcileYesterday(
    today,
    today.days[date],
    sample,
    now.getTime(),
    false,
  );
  assert.equal(corrected.date, "2026-12-01");
  assert.equal(corrected.days[corrected.date].steps, 0);
  assert.equal(corrected.days[corrected.date].items.length, 0);
  assert.equal(corrected.days[date].percent, 100);
  assert.deepEqual(
    corrected.showcase.map((c) => c.date),
    [date],
  );
  assert.equal(receiptData(corrected, date)?.total, 400);
});
