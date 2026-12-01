// 장기간 분 단위 원본의 크기, 이월 요약 및 저장 배치의 수명을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { advance, dateKey, emptyBook, restoreBook } from "./rollover";
import { createBookWriter } from "../store/bookWriter";

function history() {
  const today = new Date();
  const book = emptyBook(dateKey(today));
  for (let offset = 34; offset >= 0; offset--) {
    const d = new Date(today);
    d.setDate(d.getDate() - offset);
    d.setHours(0, 0, 0, 0);
    const key = dateKey(d);
    book.days[key] = {
      ...emptyBook(key).days[key],
      items: [
        {
          uid: key,
          foodId: "donut",
          qty: 1,
          original: 100,
          kcal: 100,
          burned: 70,
          addedAt: +d,
          days: 0,
        },
      ],
      percent: 70,
      burnKcal: 70,
      carried: true,
      steps: 14400,
      runningSteps: 500,
      floors: 3,
      cadence: 130,
      changedAt: +d,
      healthMinutes: Array.from({ length: 1440 }, (_, i) => ({
        at: +d + i * 60000,
        steps: 10,
        floors: 0,
      })),
      healthWorkouts: [{ start: +d, end: +d + 180000, exercise: "run" }],
    };
    book.completedUids[key] = ["earlier-" + key];
  }
  return book;
}

test("35일치 기존 저장 복원 및 직접 저장은 오늘·어제만 원본을 보관한다", async (t) => {
  const book = history();
  const original = JSON.stringify(book);
  assert.ok(Buffer.byteLength(original) > 2 * 1024 ** 2);
  const restored = restoreBook(JSON.parse(original));
  let saved = "";
  const writer = createBookWriter(async (payload) => {
    saved = payload;
  });
  const pending = writer.save(book);
  writer.flush();
  await pending;
  assert.deepEqual(JSON.parse(saved), JSON.parse(JSON.stringify(restored)));
  assert.ok(Buffer.byteLength(saved) < Buffer.byteLength(original) / 10);
  t.diagnostic(
    `35일 JSON 바이트: ${Buffer.byteLength(original)} → ${Buffer.byteLength(saved)}`,
  );
  const dates = Object.keys(book.days).sort();
  for (const key of dates.slice(-2))
    assert.deepEqual(restored.days[key], book.days[key]);
  for (const key of dates.slice(0, -2)) {
    const d = restored.days[key];
    assert.equal(d.healthMinutes, undefined);
    assert.equal(d.healthWorkouts, undefined);
    assert.deepEqual(
      [d.steps, d.runningSteps, d.burnKcal, d.percent],
      [0, 0, 70, 70],
    );
    assert.deepEqual(d.items, book.days[key].items);
  }
  assert.deepEqual(restored.completedUids, book.completedUids);
  assert.deepEqual(restoreBook(restored), restored);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const next = advance(restored, tomorrow, true);
  assert.equal(next.days[dates.at(-2)!].healthMinutes, undefined);
  assert.deepEqual(
    next.days[next.date].items.map((i) => i.kcal),
    [27],
  );
});

test("연속 변경은 마지막 변경 500ms 후 한 번만 직렬화하고 기록한다", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let serializations = 0;
  const writes: string[] = [];
  const writer = createBookWriter(async (payload) => {
    writes.push(payload);
  });
  const book = emptyBook();
  const observed = (weight: number) => ({
    ...book,
    settings: {
      ...book.settings,
      weight,
      toJSON() {
        serializations++;
        return { ...book.settings, weight };
      },
    },
  });
  const first = writer.save(observed(65));
  t.mock.timers.tick(450);
  const second = writer.save(observed(70));
  t.mock.timers.tick(499);
  await Promise.resolve();
  assert.equal(serializations, 0);
  t.mock.timers.tick(1);
  await Promise.all([first, second]);
  assert.equal(serializations, 1);
  assert.equal(writes.length, 1);
  assert.equal(JSON.parse(writes[0]).settings.weight, 70);
});

test("백그라운드 전환 시 대기 저장을 시작하고 이전 쓰기가 실패해도 다음 변경을 순서대로 기록한다", async () => {
  const weights: number[] = [];
  let failFirst!: (error: Error) => void;
  const writer = createBookWriter(async (payload) => {
    weights.push(JSON.parse(payload).settings.weight);
    if (weights.length === 1)
      await new Promise<void>((_, reject) => {
        failFirst = reject;
      });
  });
  const book = emptyBook();
  const first = writer.save(book);
  writer.flush();
  const second = writer.save({
    ...book,
    settings: { ...book.settings, weight: 80 },
  });
  writer.flush();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(weights, [65]);
  failFirst(new Error("disk full"));
  await assert.rejects(first, /disk full/);
  await second;
  assert.deepEqual(weights, [65, 80]);
});
