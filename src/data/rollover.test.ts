// 버리기, 날짜 이월과 진열장 적립의 경계 조건을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import {
  settle,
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
test("온보딩에서 고른 음식은 가상의 걸음 없이 실제 접시에만 들어간다", () => {
  const book = emptyBook(date);
  book.settings.weight = 65;
  const food = { ...item("1", 0, 0), kcal: 240, original: 240 };
  const next = updateDay(book, { ...book.days[date], items: [food] }, 100);
  assert.equal(next.days[date].steps, 0);
  assert.equal(next.days[date].burnKcal, 0);
  assert.equal(next.days[date].percent, 0);
  assert.deepEqual(
    next.days[date].items.map((i) => i.burned),
    [0],
  );
});
