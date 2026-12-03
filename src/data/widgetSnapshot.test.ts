// 위젯 진행률과 이전 버전 스냅샷의 변환을 확인한다.
import assert from "node:assert/strict";
import test from "node:test";
import { emptyBook } from "./rollover";

// Node does not use Metro's image loader.
const previousImageLoader = require.extensions[".png"];
require.extensions[".png"] = (module) => {
  module.exports = 1;
};
const { makeSnapshot, readSnapshot } =
  require("../widgets/snapshot") as typeof import("../widgets/snapshot");
const { makeCustomFood } = require("./foods") as typeof import("./foods");
if (previousImageLoader) require.extensions[".png"] = previousImageLoader;
else delete require.extensions[".png"];

test("위젯 진행률은 태운 비율을 0%부터 100%까지 표시한다", () => {
  const book = emptyBook("2026-12-01");
  const day = book.days[book.date];
  assert.equal(makeSnapshot(book, false, null).burnedPercent, 0);
  day.items.push({
    uid: "one",
    foodId: "cheese_burger",
    qty: 1,
    original: 500,
    kcal: 500,
    burned: 0,
    addedAt: 1,
    days: 0,
  });
  for (const [percent, remaining, shown] of [
    [0, 500, 0],
    [42, 290, 42],
    [99.8, 1, 99],
    [100, 0, 100],
  ]) {
    day.percent = percent;
    day.burnKcal = 500 - remaining;
    const snapshot = makeSnapshot(book, false, null);
    assert.equal(snapshot.burnedPercent, shown);
    assert.equal(snapshot.remaining, remaining);
    assert.deepEqual(readSnapshot(JSON.stringify(snapshot)), snapshot);
  }
});

test("v1 남은 비율은 기존 스냅샷을 읽을 때만 태운 비율로 바꾼다", () => {
  const previous = {
    date: "2026-12-01",
    pro: true,
    proExpiresAt: 1_800_000_000_000,
    foods: [{ id: "cheese_burger", name: "치즈버거" }],
  };
  const remaining = JSON.stringify({ ...previous, percent: 72, remaining: 360 });
  assert.equal(readSnapshot(remaining), null);
  assert.deepEqual(readSnapshot(remaining, true), {
    ...previous,
    burnedPercent: 28,
    remaining: 360,
  });
  assert.equal(
    readSnapshot(JSON.stringify({ ...previous, percent: 0, remaining: 2 }), true)?.burnedPercent,
    99,
  );
  assert.equal(
    readSnapshot(JSON.stringify({ ...previous, percent: 0, remaining: 0 }), true)?.burnedPercent,
    100,
  );
  assert.equal(
    readSnapshot(JSON.stringify({ ...previous, percent: 0, remaining: 0, foods: [] }), true)?.burnedPercent,
    0,
  );
});

test("위젯은 직접 입력한 음식 이름을 그대로 쓴다", () => {
  const book = emptyBook("2026-12-01");
  const food = makeCustomFood("우리집 김밥", 300);
  assert.ok(food);
  book.days[book.date].items.push({
    uid: "custom",
    foodId: food.id,
    qty: 1,
    original: food.kcal,
    kcal: food.kcal,
    burned: 0,
    addedAt: 1,
    days: 0,
  });
  assert.deepEqual(makeSnapshot(book, false, null).foods, [
    { id: food.id, name: "우리집 김밥" },
  ]);
});
