// 버리기, 날짜 이월과 진열장 적립의 경계 조건을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import {
  settle,
  seedOnboarding,
  advance,
  discardItem,
  emptyBook,
  updateDay,
  totalKcal,
  restoreBook,
  type Item,
} from "./rollover";
const date = "2026-11-30";
function item(uid: string, burned: number, days = 3): Item {
  return {
    uid,
    foodId: "donut",
    kcal: 100,
    original: 100,
    qty: 1,
    burned,
    addedAt: Number(uid),
    days,
  };
}
function plate(items: Item[], steps: number, pro = false) {
  const book = emptyBook(date);
  book.settings.weight = 70;
  return updateDay(
    book,
    { ...book.days[date], carried: true, items, steps },
    100,
    pro,
  );
}
test("단독 미완 음식을 버리면 분모·분자와 소각률은 0이다", () => {
  const before = plate([item("1", 40)], 1000);
  const after = discardItem(before, "1");
  const day = after.days[date];
  assert.deepEqual([totalKcal(day), day.burnKcal, day.percent], [0, 0, 0]);
  assert.equal(day.completionUid, undefined);
  assert.equal(after.showcase.length, 0);
  assert.equal(after.unfinished.length, 1);
  assert.equal(discardItem(after, "1"), after);
});
test("버린 음식의 소모량을 다른 음식에 다시 배분하지 않는다", () => {
  const after = discardItem(plate([item("1", 40), item("2", 20)], 1500), "1");
  const day = after.days[date];
  assert.deepEqual([totalKcal(day), day.burnKcal, day.percent], [100, 20, 20]);
  const updated = updateDay(after, { ...day, steps: 2000 }, 200);
  assert.equal(updated.days[date].percent, 40);
});
test("버려서 이미 완료한 음식만 남아도 완료 연출을 발동하지 않는다", () => {
  const before = plate([item("1", 0), item("2", 0)], 3000);
  const after = discardItem(before, "1");
  assert.equal(after.days[date].percent, 100);
  assert.equal(after.days[date].completionUid, undefined);
  assert.deepEqual(
    after.showcase.map((c) => c.id),
    ["2"],
  );
});
test("완료·이월 2일차 항목은 버릴 수 없다", () => {
  const book = plate([item("1", 0, 2), item("2", 0)], 2500);
  assert.equal(discardItem(book, "1"), book);
  assert.equal(discardItem(book, "2"), book);
});
test("06시 이월은 한 번만 할인하고 가장 오래된 초과분을 한 번만 기록한다", () => {
  const before = plate(
    ["1", "2", "3", "4"].map((id) => item(id, 0, 0)),
    0,
  );
  before.unfinished = [{ uid: "1", foodId: "donut", date }];
  const midnight = advance(before, new Date(2026, 11, 1, 0));
  assert.equal(midnight.days[midnight.date].items.length, 0);
  const morning = advance(midnight, new Date(2026, 11, 1, 6));
  assert.deepEqual(
    morning.days[morning.date].items.map((i) => [i.uid, i.kcal, i.days]),
    [
      ["4", 90, 1],
      ["3", 90, 1],
      ["2", 90, 1],
    ],
  );
  assert.equal(morning.unfinished.length, 1);
  assert.equal(advance(morning, new Date(2026, 11, 1, 8), true), morning);
  const next = advance(morning, new Date(2026, 11, 2, 2), true);
  assert.equal(next.days[next.date].items[0].kcal, 90);
  assert.equal(next.days[next.date].items[0].days, 2);
});
test("한 번에 여러 음식을 완료해도 음식 인스턴스마다 카드 한 장을 저장한다", () => {
  const book = plate([item("1", 0), item("2", 0)], 5000, true);
  assert.equal(book.showcase.length, 2);
  assert.ok(book.days[date].completionUid);
  assert.deepEqual(
    updateDay(book, book.days[date], 300, true).showcase,
    book.showcase,
  );
});
test("이전 기록의 완료 음식은 복원하고 미완 중복은 제거한다", () => {
  const book = plate([item("1", 0)], 2500);
  const old = {
    ...book,
    showcase: undefined,
    unfinished: [
      { uid: "2", foodId: "donut", date },
      { uid: "2", foodId: "donut", date },
    ],
  };
  const restored = restoreBook(JSON.parse(JSON.stringify(old)));
  assert.equal(restored.unfinished.length, 1);
  assert.deepEqual(
    restored.showcase.map((c) => c.id),
    ["1"],
  );
  assert.deepEqual(restoreBook(restored), restored);
});
test("온보딩 시드를 복원한 뒤 0보·적은 걸음·많은 걸음을 폴링해도 중복 합산하지 않는다", () => {
  for (const weight of [65, 70]) {
    const day = emptyBook(date).days[date];
    const food = { ...item("1", 0, 0), kcal: 240, original: 240 };
    const seeded = seedOnboarding({ ...day, items: [food] }, 240, weight, 100);
    assert.equal(seeded.steps, 0);
    assert.equal(
      seeded.onboardingSeedSteps,
      Math.round(96 / ((0.04 * weight) / 70)),
    );
    assert.equal(seedOnboarding(seeded, 240, weight, 200), seeded);
    const restored = JSON.parse(JSON.stringify(seeded));
    for (const steps of [0, 1000, 5000]) {
      const polled = settle({ ...restored, steps }, weight);
      assert.equal(polled.steps, steps);
      assert.equal(
        Math.round(polled.percent),
        steps < 5000
          ? 40
          : Math.round(((5000 * 0.04 * weight) / 70 / 240) * 100),
      );
    }
  }
});
test("온보딩 시드는 다음 날 걸음이나 소각량으로 이월되지 않는다", () => {
  const book = emptyBook(date);
  const day = seedOnboarding(
    { ...book.days[date], items: [item("1", 0, 0)] },
    100,
    65,
    100,
  );
  const next = advance(updateDay(book, day, 100), new Date(2026, 11, 1, 6));
  assert.equal(next.days[next.date].onboardingSeedSteps, undefined);
  assert.equal(next.days[next.date].burnKcal, 0);
});
