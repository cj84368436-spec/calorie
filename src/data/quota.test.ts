// 무료 무제한 태우기와 걸음 정정·운동 취소 시의 기록 보존을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  emptyBook,
  removeWorkout,
  restoreBook,
  updateDay,
  type Item,
} from "./rollover";

const date = "2026-11-30";
function item(uid: string, addedAt: number): Item {
  return {
    uid,
    foodId: "donut",
    qty: 1,
    kcal: 100,
    original: 100,
    burned: 0,
    addedAt,
    days: 0,
  };
}

function setup() {
  const book = emptyBook(date);
  book.settings.weight = 70;
  const day = {
    ...book.days[date],
    carried: true,
    items: [item("first", 1), item("second", 2)],
  };
  return updateDay(book, { ...day, steps: 1000, selected: "first" }, 10);
}

test("무료로 하루에 같은 음식 두 개를 완료하고 반복 동기화 시 카드를 중복 발행하지 않는다", () => {
  const base = setup();
  const full = updateDay(
    base,
    { ...base.days[date], selected: "second", steps: 5000 },
    20,
  );
  assert.deepEqual(
    full.days[date].items.map((i) => i.burned),
    [100, 100],
  );
  assert.equal(full.days[date].percent, 100);
  assert.deepEqual(full.completedUids[date], ["second", "first"]);
  const repeated = updateDay(full, full.days[date], 30);
  assert.deepEqual(repeated.showcase, full.showcase);
});

test("수동 걸음은 당일 누계로 반영하며 센서와 중복 합산하거나 다음 날에 이월하지 않는다", () => {
  const base = setup();
  const day = { ...base.days[date], manualSteps: 2500 };
  const manual = updateDay(base, day, 20);
  assert.equal(manual.days[date].burnKcal, 100);
  const synced = updateDay(manual, { ...manual.days[date], steps: 3000 }, 30);
  assert.equal(synced.days[date].burnKcal, 120);
  const lowered = updateDay(
    synced,
    { ...synced.days[date], steps: 0, manualSteps: 500 },
    40,
  );
  assert.equal(lowered.days[date].burnKcal, 20);
  assert.deepEqual(lowered.showcase, []);
  assert.deepEqual(lowered.completedUids[date], []);
  const tomorrow = advance(synced, new Date(2026, 11, 1, 6));
  assert.equal(tomorrow.days[tomorrow.date].manualSteps, undefined);
  assert.equal(tomorrow.days[tomorrow.date].steps, 0);
  assert.equal(tomorrow.days[tomorrow.date].items[0].kcal, 72);
});

test("운동을 되돌리면 그 운동으로 생긴 완료만 취소하고 이후 받은 센서 걸음은 보존한다", () => {
  const base = setup(),
    before = base.days[date];
  const session = {
    id: "exercise-1",
    type: "walk" as const,
    min: 20,
    kcal: 150,
    at: 5000000,
  };
  const full = updateDay(base, { ...before, workouts: [session] }, session.at);
  assert.equal(full.showcase.length, 1);
  const synced = updateDay(
    full,
    { ...full.days[date], steps: 1500 },
    session.at + 1000,
  );
  const undone = removeWorkout(synced, before, session.id, session.at + 2000);
  assert.deepEqual(
    undone.days[date].items.map((i) => i.burned),
    [60, 0],
  );
  assert.deepEqual(undone.days[date].workouts, []);
  assert.equal(undone.days[date].steps, 1500);
  assert.deepEqual(undone.showcase, []);
  assert.deepEqual(undone.completedUids[date], []);
  assert.equal(
    removeWorkout(undone, before, session.id, session.at + 2500),
    undone,
  );
});

test("이전 버전의 카드와 완료 기록에서 일별 UID와 새 설정을 복구한다", () => {
  const base = setup();
  const pro = updateDay(base, { ...base.days[date], steps: 5000 }, 20);
  const legacy = JSON.parse(JSON.stringify(pro));
  delete legacy.completedUids;
  delete legacy.lastMinutes.walk;
  delete legacy.settings.notifications;
  delete legacy.settings.widgetPromptSeen;
  legacy.showcase.pop();
  const migrated = restoreBook(legacy);
  assert.deepEqual(
    new Set(migrated.completedUids[date]),
    new Set(["first", "second"]),
  );
  assert.equal(migrated.settings.widgetPromptSeen, true);
  assert.equal(migrated.lastMinutes.walk, emptyBook(date).lastMinutes.walk);
  assert.deepEqual(
    migrated.settings.notifications,
    emptyBook(date).settings.notifications,
  );
  assert.deepEqual(restoreBook(migrated), migrated);
});

test("운동 후 새로 담은 음식에도 취소 전 걸음을 중복 배분하지 않는다", () => {
  const base = emptyBook(date);
  base.settings.weight = 70;
  const initial = updateDay(
    base,
    { ...base.days[date], steps: 1000, items: [item("A", 1)] },
    10,
  );
  const before = initial.days[date];
  const session = {
    id: "walk-1",
    type: "walk" as const,
    min: 10,
    kcal: 70,
    at: 600000,
  };
  const exercised = updateDay(
    initial,
    { ...before, workouts: [session] },
    session.at,
  );
  const day = exercised.days[date];
  const added = updateDay(
    exercised,
    { ...day, items: [...day.items, item("B", 2)] },
    session.at + 1000,
  );
  assert.deepEqual(
    added.days[date].items.map((i) => i.burned),
    [100, 10],
  );
  const undone = removeWorkout(added, before, session.id, session.at + 2000);
  assert.deepEqual(
    undone.days[date].items.map((i) => i.burned),
    [40, 0],
  );
});
