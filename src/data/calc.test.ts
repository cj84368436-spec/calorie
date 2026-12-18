// 기획서 4장의 환산값과 누적 걸음 경계 조건을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import {
  fatEquivalentGrams,
  kcalPerMinute,
  remainingMinutes,
  remainingSteps,
  stepsKcal,
  summary,
} from "./calc";
import { emptyBook, settle } from "./rollover";

test("MET와 남은 시간", () => {
  assert.equal(kcalPerMinute("walk", 70), 4.2875);
  assert.equal(remainingMinutes(220, "walk", 70), 51);
});
test("체중과 러닝 구간 보정", () => {
  assert.equal(stepsKcal(1000, 70), 40);
  assert.equal(stepsKcal(1000, 35, 500), 26);
});
test("남은 보를 10보 단위로 반올림", () => {
  assert.equal(remainingSteps(220.13, 70), 5500);
  assert.equal(remainingSteps(-5), 0);
});
test("동일한 5,000보 스냅샷은 매번 50%", () => {
  const date = "2026-11-30";
  const day = emptyBook(date).days[date];
  const item = {
    uid: "toast-1",
    foodId: "street_toast",
    qty: 1,
    original: 400,
    kcal: 400,
    burned: 0,
    addedAt: 0,
    days: 0,
  };
  const first = settle({ ...day, steps: 5000, items: [item] }, 70);
  const again = settle({ ...first, steps: 5000 }, 70);
  assert.equal(first.burnKcal, 200);
  assert.equal(first.percent, 50);
  assert.equal(first.items[0].burned, 200);
  assert.deepEqual(again, first);
});
test("빈 접시와 초과 소각", () => {
  assert.equal(summary(0, 100, 0).percent, 0);
  assert.deepEqual(summary(100, 5000, 50, 70), {
    burnKcal: 250,
    remaining: 0,
    percent: 100,
  });
});

test("태운 kcal를 체지방 등가 g로 환산하고 마지막에 반올림한다", () => {
  assert.equal(fatEquivalentGrams(0), 0);
  assert.equal(fatEquivalentGrams(3.84), 0);
  assert.equal(fatEquivalentGrams(3.86), 1);
  assert.equal(fatEquivalentGrams(650), 84);
  assert.equal(fatEquivalentGrams(7700), 1000);
});

import { nextWalk } from "./calc";
test("짧은 산책 예측은 오늘 기록과 구분하고 마지막 목표를 넘기지 않는다", () => {
  assert.deepEqual(nextWalk(650,305,65), {steps:500,percent:50});
  assert.deepEqual(nextWalk(650,649,70), {steps:25,percent:100});
  assert.equal(nextWalk(0,0,70),null);
  assert.equal(nextWalk(500,501,70),null);
  assert.equal(nextWalk(500,100,0),null);
});
