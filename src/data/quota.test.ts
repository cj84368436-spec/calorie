// 일별 무료 소각 제한과 구독·기기 동기화 중 기록 보존을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  emptyBook,
  quotaReached,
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

test("같은 음식의 서로 다른 인스턴스 중 한 개만 완료하고 기존 배분은 보존한다", () => {
  const base = setup();
  const day = { ...base.days[date], selected: "second", steps: 10000 };
  const book = updateDay(base, day, 20);
  const capped = book.days[date];
  assert.deepEqual(
    capped.items.map((i) => i.burned),
    [40, 100],
  );
  assert.equal(capped.completionUid, "second");
  assert.equal(capped.percent, 70);
  assert.equal(capped.burnKcal, 140);
  assert.ok(quotaReached(book));
  assert.deepEqual(book.completedUids[date], ["second"]);
  const restored = restoreBook(
    JSON.parse(JSON.stringify({ ...book, showcase: [] })),
  );
  const poll = updateDay(
    restored,
    { ...capped, selected: "first", steps: 20000 },
    30,
  );
  assert.deepEqual(poll.days[date].items, capped.items);
  assert.deepEqual(poll.showcase, []);
  const pro = updateDay(poll, poll.days[date], 30, true);
  assert.equal(pro.days[date].percent, 100);
  assert.deepEqual(pro.completedUids[date], ["second", "first"]);
});

test("센서 보정으로 완료 상태가 풀려도 같은 날 새 음식은 소각할 수 없다", () => {
  const base = setup();
  const full = updateDay(base, { ...base.days[date], steps: 2500 }, 20);
  const correction = updateDay(full, { ...full.days[date], steps: 1000 }, 30);
  assert.equal(correction.days[date].completionUid, undefined);
  assert.ok(quotaReached(correction));
  const sync = updateDay(
    correction,
    { ...correction.days[date], selected: "second", steps: 5000 },
    40,
  );
  assert.deepEqual(
    sync.days[date].items.map((i) => i.burned),
    [100, 0],
  );
  assert.equal(sync.showcase.length, 1);
});

test("다음 현지 날짜는 이월 미완 음식 한 개를 무료로 완료한다", () => {
  const base = setup();
  const full = updateDay(base, { ...base.days[date], steps: 10000 }, 20);
  const next = advance(full, new Date(2026, 11, 1, 6));
  assert.equal(quotaReached(next), false);
  const carried = next.days[next.date];
  assert.equal(carried.items[0].kcal, 90);
  const done = updateDay(next, { ...carried, steps: 10000 }, 30);
  assert.ok(quotaReached(done));
  assert.equal(done.showcase.length, 2);
});

test("이전 버전의 카드와 완료 기록에서 일별 UID와 새 설정을 복구한다", () => {
  const base = setup();
  const pro = updateDay(base, { ...base.days[date], steps: 5000 }, 20, true);
  const legacy = JSON.parse(JSON.stringify(pro));
  delete legacy.completedUids;
  delete legacy.lastMinutes.walk;
  delete legacy.settings.notifications;
  legacy.showcase.pop();
  const migrated = restoreBook(legacy);
  assert.deepEqual(
    new Set(migrated.completedUids[date]),
    new Set(["first", "second"]),
  );
  assert.equal(migrated.lastMinutes.walk, emptyBook(date).lastMinutes.walk);
  assert.deepEqual(
    migrated.settings.notifications,
    emptyBook(date).settings.notifications,
  );
  assert.deepEqual(restoreBook(migrated), migrated);
});
