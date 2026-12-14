// 최근 7일 요약이 날짜·걸음·태운 열량을 정확히 모으는지 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { emptyBook, updateDay, type Item } from "./rollover";
import { barRatio, weekRows, weekStepsLabel, weekTotals } from "./weekly";

const today = "2026-12-13";
function item(uid: string, kcal: number): Item {
  return {
    uid,
    foodId: "donut",
    qty: 1,
    kcal,
    original: kcal,
    burned: 0,
    addedAt: 1,
    days: 0,
  };
}

function book() {
  const base = emptyBook(today);
  base.settings.weight = 65;
  const older = "2026-12-11";
  base.days[older] = {
    date: older,
    items: [item("a", 100)],
    steps: 10000,
    runningSteps: 0,
    cadence: 0,
    changedAt: 0,
    workouts: [],
    carried: true,
    manualSteps: 12000,
    burnKcal: 445,
    percent: 100,
  };
  base.completedUids[older] = ["a"];
  return updateDay(
    base,
    { ...base.days[today], items: [item("b", 200)], steps: 5000 },
    10,
  );
}

test("오늘을 마지막으로 한 7일을 오래된 날부터 만든다", () => {
  const rows = weekRows(book());
  assert.equal(rows.length, 7);
  assert.deepEqual(
    rows.map((row) => row.date),
    [
      "2026-12-07",
      "2026-12-08",
      "2026-12-09",
      "2026-12-10",
      "2026-12-11",
      "2026-12-12",
      "2026-12-13",
    ],
  );
  assert.deepEqual(
    rows.map((row) => row.weekday),
    ["월", "화", "수", "목", "금", "토", "일"],
  );
});

test("기록이 있는 날은 직접 입력한 걸음과 태운 열량을 쓰고 빈 날은 0이다", () => {
  const rows = weekRows(book());
  const old = rows.find((row) => row.date === "2026-12-11")!;
  assert.equal(old.steps, 12000);
  assert.equal(old.burn, 445);
  assert.equal(old.done, 1);
  const todayRow = rows[6];
  assert.equal(todayRow.date, today);
  assert.equal(todayRow.steps, 5000);
  assert.equal(todayRow.eaten, 200);
  const empty = rows.find((row) => row.date === "2026-12-12")!;
  assert.deepEqual([empty.steps, empty.burn, empty.done], [0, 0, 0]);
});

test("7일 합계는 기록이 있는 날의 평균과 가장 많이 태운 날을 함께 준다", () => {
  const rows = weekRows(book());
  const totals = weekTotals(rows);
  assert.equal(totals.steps, 17000);
  assert.equal(totals.done, 1);
  assert.equal(totals.days, 2);
  assert.equal(totals.best, Math.max(...rows.map((row) => row.burn)));
  assert.equal(totals.average, Math.round(totals.burn / 2));
  assert.equal(weekStepsLabel(17000), "17,000보");
});

test("막대 비율은 가장 큰 날을 1로 두고 0인 날은 그리지 않는다", () => {
  assert.equal(barRatio(0, 500), 0);
  assert.equal(barRatio(250, 500), 0.5);
  assert.equal(barRatio(500, 500), 1);
  assert.equal(barRatio(20, 500), 0.12);
  assert.equal(barRatio(500, 0), 0);
});

import { activityStory, foodEquivalent } from "./weekly";

test("장기 기록에서 걸음 누락을 구분하고 활동은 접시 열량으로 제한하지 않는다", () => {
  const b = book();
  b.days["2026-12-11"].healthArchived = true;
  const report = activityStory(b,30);
  assert.equal(report.partialSteps,true);
  assert.equal(report.rows.length,30);
  assert.equal(report.rows.find(r=>r.date==="2026-12-11")?.burn,445);
  assert.equal(foodEquivalent(560,280),2);
  assert.equal(foodEquivalent(0,280),0);
});

test("뺀 음식에 배분된 소모량은 활동 합계에서 한 번만 복구한다",()=>{
  const b=emptyBook(today);
  b.days[today].items=[{...item("removed",100),discarded:true,burned:60}];
  b.days[today].burnKcal=40;
  assert.equal(activityStory(b,7).burn,100);
});
