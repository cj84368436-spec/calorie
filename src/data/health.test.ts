// 강도 임계값, 오래된 기록, 운동 구간 중복 제거 및 날짜 경계를 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { activityKcal, MINUTE, snapshot } from "../health/activity";
import { correctRecentCadence } from "../health/history";
import { flameState } from "../health/cadence";
import { clipWorkout, combineMinutes } from "../health/native";
import { emptyBook } from "./rollover";
import { stepsKcal } from "./calc";

const start = new Date("2026-11-30T00:00:00").getTime();
const day = emptyBook("2026-11-30").days["2026-11-30"];
function samples(steps: number[], floors: number[] = []) {
  return steps.map((n, i) => ({
    at: start + i * MINUTE,
    steps: n,
    floors: floors[i] ?? 0,
  }));
}
function sample(
  steps: number[],
  floors: number[] = [],
  now = start + steps.length * MINUTE,
) {
  return snapshot({ minutes: samples(steps, floors), workouts: [] }, now);
}

test("연속 150보 3분을 채운 걸음만 러닝으로 집계", () => {
  assert.equal(sample([130, 130, 130, 130]).runningSteps, 0);
  assert.equal(sample([130, 130, 130, 130, 130]).runningSteps, 0);
  assert.equal(sample([150, 150]).blueAt, 0);
  assert.equal(sample([150, 150, 150]).runningSteps, 450);
  assert.equal(sample([150, 150, 0, 150]).runningSteps, 0);
  assert.equal(sample([130, 130, 150, 150, 150]).runningSteps, 450);
});

test("70kg 파워워킹 130~149보 5분은 기본 열량, 러닝 150보 3분은 1.6배이며 둘 다 강불이다", () => {
  for (const [pace, duration, kcal] of [
    [130, 5, 26],
    [149, 5, 29.8],
    [150, 3, 28.8],
  ]) {
    const now = start + duration * MINUTE;
    const d = sample(Array(duration).fill(pace));
    assert.equal(
      flameState(0, d.cadence, d.changedAt, 0, now, d.blueAt),
      "blue",
    );
    assert.ok(Math.abs(activityKcal({ ...day, ...d }, 70) - kcal) < 1e-9);
  }
});

test("부분 분과 과거 기록을 현재 러닝으로 처리하지 않는다", () => {
  const now = start + 2.5 * MINUTE;
  const minutes = samples([150, 150, 150]).map((m) => ({
    ...m,
    end: Math.min(now, m.at + MINUTE),
  }));
  assert.equal(snapshot({ minutes, workouts: [] }, now).blueAt, 0);
  const delayed = sample([150, 150, 150], [], start + 30 * MINUTE);
  assert.equal(delayed.cadence, 0);
  assert.equal(
    flameState(
      10,
      delayed.cadence,
      delayed.changedAt,
      0,
      start + 30 * MINUTE,
      delayed.blueAt,
    ),
    "idle",
  );
});
test("연속으로 오른 3층은 강도 보정 및 파란 불꽃에 반영", () => {
  const d = sample([15, 18], [1, 2]);
  assert.equal(d.floors, 3);
  assert.equal(
    flameState(10, d.cadence, d.changedAt, 0, start + 2 * MINUTE, d.blueAt),
    "blue",
  );
  assert.ok(activityKcal({ ...day, ...d }, 70) > stepsKcal(33, 70));
});

test("수동 운동 추가 즉시 기기 운동과 걸음을 겹치는 시간만큼 대체", () => {
  const d = {
    ...day,
    ...sample([100, 100, 100, 100]),
    healthWorkouts: [
      {
        start: start + MINUTE,
        end: start + 3 * MINUTE,
        exercise: "run" as const,
        kcal: 20,
      },
    ],
  };
  assert.equal(activityKcal(d, 70), 28);
  const late = {
    ...d,
    workouts: [
      { type: "run" as const, at: start + 2.5 * MINUTE, min: 1, kcal: 12 },
    ],
  };
  assert.equal(activityKcal(late, 70), 30);
  assert.equal(
    activityKcal(
      { ...late, healthWorkouts: [...d.healthWorkouts, ...d.healthWorkouts] },
      70,
    ),
    30,
  );
  assert.equal(activityKcal({ ...day, steps: 100 }, 70), 4);
});

test("날짜 경계에 걸친 세션과 마지막 부분 분을 잘라낸다", () => {
  const w = {
    start: start - MINUTE,
    end: start + MINUTE,
    kcal: 12,
    exercise: "walk" as const,
  };
  assert.equal(clipWorkout(w, start, start + MINUTE)[0].kcal, 6);
  assert.deepEqual(clipWorkout(w, start + MINUTE, start + 2 * MINUTE), []);
  const minute = combineMinutes(
    [{ at: start, value: 12 }],
    [{ at: start, value: 1 }],
    start,
    start + 1000,
  );
  assert.deepEqual(minute, [
    { at: start, steps: 12, floors: 1, end: start + 1000 },
  ]);
});

test("걸음 없이 도착한 최근 운동만 강불을 켜고, 같은 기록의 수정본을 한 번 반영한다", () => {
  const now = start + 30 * MINUTE;
  const run = {
    id: "watch-1",
    start: now - 5 * MINUTE,
    end: now,
    exercise: "run" as const,
    kcal: 25,
  };
  const current = snapshot(
    { minutes: [], workouts: [run, { ...run, kcal: 30 }] },
    now,
  );
  assert.equal(current.healthWorkouts?.length, 1);
  assert.equal(activityKcal({ ...day, ...current }, 70), 30);
  assert.equal(flameState(10, 0, 0, 0, now, current.blueAt), "blue");
  assert.equal(
    flameState(10, 0, 0, 0, now + 10 * MINUTE, current.blueAt),
    "idle",
  );
});

test("오프라인 복원에서도 이전 버전의 파워워킹 보정과 이월 잔량을 바로잡는다", () => {
  const date = "2026-11-30";
  const today = "2026-12-01";
  const book = emptyBook(today);
  book.settings.weight = 70;
  const food = {
    uid: "a",
    foodId: "donut",
    qty: 1,
    original: 100,
    kcal: 100,
    burned: 41.6,
    addedAt: 0,
    days: 0,
  };
  book.days[date] = {
    ...day,
    ...sample(Array(5).fill(130)),
    runningSteps: 650,
    carried: true,
    items: [food],
    burnKcal: 41.6,
    percent: 41.6,
  };
  book.days[today] = {
    ...book.days[today],
    carried: true,
    items: [{ ...food, days: 1, kcal: (100 - 41.6) * 0.9, burned: 0 }],
  };
  const now = new Date(2026, 11, 1, 9);
  const fixed = correctRecentCadence(book, now, false);
  assert.equal(fixed.days[date].runningSteps, 0);
  assert.ok(Math.abs(fixed.days[date].burnKcal - 26) < 1e-9);
  assert.equal(fixed.days[today].items[0].kcal, (100 - 26) * 0.9);
  assert.equal(correctRecentCadence(fixed, now, false), fixed);
});
