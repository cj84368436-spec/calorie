// 직접 입력한 칼로리가 오타로 보이는지 판단하는 규칙을 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { kcalWarning, kcalWarningText } from "./plateKcal";

test("자릿수를 지운 입력은 원래 값과 비교해 한 번 더 확인한다", () => {
  assert.equal(kcalWarning(57, 570), "drop");
  assert.equal(kcalWarning(40, 380), "drop");
  assert.equal(kcalWarning(570, 570), undefined);
  assert.equal(kcalWarning(380, 570), undefined);
  assert.equal(kcalWarning(200, 190), undefined);
});

test("세 배 넘게 늘어난 값과 한 끼로 보기 큰 값도 확인을 받는다", () => {
  assert.equal(kcalWarning(1800, 300), "high");
  assert.equal(kcalWarning(9000), "jump");
  assert.equal(kcalWarning(650), undefined);
});

test("처음 담는 음식이 100kcal 미만이면 적은 양이라고 알려 준다", () => {
  assert.equal(kcalWarning(63), "low");
  assert.equal(kcalWarning(99), "low");
  assert.equal(kcalWarning(100), undefined);
  // 원래 값이 있는 정정에서는 자릿수 실수를 먼저 알린다.
  assert.equal(kcalWarning(60, 1000), "drop");
});

test("안내 문구에는 원래 값과 새 값이 함께 들어간다", () => {
  assert.match(kcalWarningText("drop", 57, 570), /570kcal.*57kcal/);
  assert.match(kcalWarningText("high", 1800, 300), /3배|세 배/);
  assert.match(kcalWarningText("jump", 9000), /9,000kcal/);
  assert.match(kcalWarningText("low", 57), /57kcal/);
});
