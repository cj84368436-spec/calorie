import assert from "node:assert/strict";
import { test } from "node:test";
import { burnDisplay } from "./burnDisplay";

test("no burn and a measured sub-kcal burn are distinct display states", () => {
  assert.equal(burnDisplay(0).hasBurn, false);
  assert.equal(burnDisplay(0).fatLabel, null);
  assert.equal(burnDisplay(0.25).hasBurn, true);
  assert.equal(burnDisplay(0.25).kcalLabel, "1 kcal 미만");
  assert.equal(burnDisplay(0.25).spokenKcal, "1 킬로칼로리 미만");
});

test("positive burns that round to zero grams retain calories without a fat claim", () => {
  assert.equal(burnDisplay(3).kcalLabel, "3 kcal");
  assert.equal(burnDisplay(3.84).fatLabel, null);
  assert.equal(burnDisplay(3.86).fatLabel, "체지방 약 1g에 해당해요");
  assert.equal(burnDisplay(7700).fatGrams, 1000);
});
