// 첫 간식 분량, 직접 입력 음식 복원과 미확인 열량 표시를 검증한다.
import assert from "node:assert/strict";
import test from "node:test";
import { remainingSteps } from "./calc";

const previousPngLoader = require.extensions[".png"];
require.extensions[".png"] = (asset, filename) => { asset.exports = filename; };
const {
  foods,
  starterFoods,
  foodById,
  foodCalorieLabel,
  makeCustomFood,
} = require("./foods") as typeof import("./foods");
if (previousPngLoader) require.extensions[".png"] = previousPngLoader;
else delete require.extensions[".png"];

test("첫 음식 12개의 기준량을 65 kg에서 270~6,500걸음으로 계산한다", () => {
  assert.equal(foods.length, 40);
  assert.equal(starterFoods.length, 12);
  assert.equal(new Set(starterFoods.map((food) => food.id)).size, 12);
  for (const food of starterFoods) {
    const steps = remainingSteps(food.kcal, 65);
    assert.ok(steps >= 270 && steps <= 6500, food.name);
    assert.equal(foodById(food.id), food);
  }
  assert.equal(foodById("pizza").kcal, 280);
  assert.equal(foodById("starter_pizza").kcal, 140);
});

test("직접 입력한 음식은 저장된 ID에서 복원한다", () => {
  const food = makeCustomFood("  견과류: 한 줌 / 🥜  ", 143);
  assert.ok(food);
  assert.deepEqual(foodById(food.id), food);
  assert.equal(food.name, "견과류: 한 줌 / 🥜");
  for (const value of [NaN, Infinity, -1, 0, 1.5, 10000])
    assert.equal(makeCustomFood("견과류", value), undefined);
  assert.equal(makeCustomFood(" ", 143), undefined);
});

test("모르는 ID는 원래 음식으로 표시하지 않고 열량 확인이 필요하다고 표시한다", () => {
  for (const id of ["missing", "custom:1:%", "custom:001:test"]) {
    const food = foodById(id);
    assert.equal(food.kcal, null);
    assert.notEqual(food.icon, foodById("chicken_fried").icon);
    assert.equal(foodCalorieLabel(food), "칼로리 확인 필요");
  }
});
