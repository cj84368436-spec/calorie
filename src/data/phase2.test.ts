// 데모 격리와 자정 이후 건강 기록 보정의 통합 경계를 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { demoBook, demoBookFor, demoFoods, demoSteps } from "../store/demo";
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
    { ...book.days[date], items: [item] },
    100,
  );
}
test("데모는 실제 접시를 읽지 않고 샘플만 진행하며 실제 기록을 바꾸지 않는다", () => {
  const real = setup();
  const now = new Date(2026, 11, 1, 9);
  const demo = demoBook(now);
  const day = demo.days[demo.date];

  assert.equal(demo.date, "2026-12-01");
  assert.equal(demo.settings.demo, true);
  assert.equal(demo.settings.weight, 65);
  assert.equal(demo.settings.onboarded, true);
  assert.equal(day.steps, demoSteps);
  assert.deepEqual(
    day.items.map((i) => i.foodId),
    demoFoods.map((f) => f.foodId),
  );

  const burned = updateDay(demo, { ...day, steps: 30000 }, 100);
  assert.equal(burned.days[burned.date].percent, 100);
  assert.equal(burned.completedUids[burned.date].length, 3);
  const receipt = receiptData(burned, burned.date);
  assert.equal(receipt?.total, 1080);
  assert.equal(receipt.fatGrams, 140);

  // 실제 기록은 데모를 한 번도 거치지 않은 상태 그대로다.
  assert.equal(real.date, date);
  assert.equal(real.days[date].steps, 0);
  assert.equal(real.days[date].percent, 0);
  assert.deepEqual(real.showcase, []);
  assert.deepEqual(real.completedUids[date], []);
});

test("데모는 날짜가 바뀌면 그날 샘플로 새로 시작하고 같은 날에는 그대로 둔다", () => {
  const now = new Date(2026, 11, 1, 9);
  const demo = demoBook(now);
  assert.equal(demoBookFor(demo, now), demo);

  const nextDate = new Date(2026, 11, 2, 7);
  const next = demoBookFor({ ...demo, date: "2026-11-30" }, nextDate);
  assert.equal(next.date, "2026-12-02");
  assert.equal(next.days[next.date].steps, demoSteps);
  assert.equal(next.days[next.date].items.length, demoFoods.length);
  assert.deepEqual(next.completedUids["2026-12-02"], []);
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
