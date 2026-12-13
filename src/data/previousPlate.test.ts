// '지난번과 같게 담기'가 전날 접시를 정확히 가져오는지 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { emptyBook, previousPlate, type DayLog, type Item } from "./rollover";

function item(uid: string, foodId: string, qty: number, original: number, days = 0): Item {
  return { uid, foodId, qty, original, kcal: original, burned: 0, addedAt: 1, days };
}
function day(date: string, items: Item[]): DayLog {
  return {
    date,
    items,
    steps: 0,
    runningSteps: 0,
    cadence: 0,
    changedAt: 0,
    workouts: [],
    carried: false,
    burnKcal: 0,
    percent: 0,
  };
}

test("직전 기록이 있는 이전 날짜의 접시를 그날 담은 그대로 가져온다", () => {
  const book = emptyBook("2026-12-13");
  book.days["2026-12-12"] = day("2026-12-12", [
    item("a", "malatang", 1, 1250),
    item("b", "tteokbokki", 1.5, 570),
  ]);
  book.days["2026-12-13"] = day("2026-12-13", []);
  assert.deepEqual(previousPlate(book.days, "2026-12-13"), [
    { foodId: "malatang", qty: 1, original: 1250 },
    { foodId: "tteokbokki", qty: 1.5, original: 570 },
  ]);
});

test("오늘 이미 담은 음식이 있어도 전날 접시를 그대로 더한다", () => {
  const book = emptyBook("2026-12-13");
  book.days["2026-12-12"] = day("2026-12-12", [item("a", "malatang", 1, 1250)]);
  book.days["2026-12-13"] = day("2026-12-13", [
    item("c", "pizza", 1, 640),
    item("d", "malatang", 1, 1250),
  ]);
  assert.deepEqual(previousPlate(book.days, "2026-12-13"), [
    { foodId: "malatang", qty: 1, original: 1250 },
  ]);
});

test("버린 음식과 이월된 잔량은 다시 담지 않는다", () => {
  const book = emptyBook("2026-12-13");
  book.days["2026-12-12"] = day("2026-12-12", [
    item("a", "malatang", 1, 1250),
    { ...item("b", "pizza", 1, 640), discarded: true },
    item("c", "chicken_fried", 2, 480, 1),
  ]);
  assert.deepEqual(previousPlate(book.days, "2026-12-13"), [
    { foodId: "malatang", qty: 1, original: 1250 },
  ]);
});

test("전날 접시가 비어 있으면 그 전에 담은 날짜까지 거슬러 올라간다", () => {
  const book = emptyBook("2026-12-13");
  book.days["2026-12-10"] = day("2026-12-10", [item("a", "jokbal", 1, 520)]);
  book.days["2026-12-12"] = day("2026-12-12", []);
  assert.deepEqual(previousPlate(book.days, "2026-12-13"), [
    { foodId: "jokbal", qty: 1, original: 520 },
  ]);
});

test("오늘보다 뒤 날짜와 지난 기록이 없을 때는 빈 배열이다", () => {
  const book = emptyBook("2026-12-13");
  book.days["2026-12-13"] = day("2026-12-13", [item("a", "malatang", 1, 1250)]);
  assert.deepEqual(previousPlate(book.days, "2026-12-13"), []);
  book.days["2026-12-12"] = day("2026-12-12", [item("b", "unknown", 1, 0)]);
  assert.deepEqual(
    previousPlate(book.days, "2026-12-13", (foodId) => foodId !== "unknown"),
    [],
  );
});
