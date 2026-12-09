// 첫 간식 분량, 직접 입력 음식 복원과 미확인 열량 표시를 검증한다.
import assert from "node:assert/strict";
import test from "node:test";
import { basename } from "node:path";

const previousPngLoader = require.extensions[".png"];
require.extensions[".png"] = (asset, filename) => {
  asset.exports = filename;
};
const {
  foods,
  starterFoods,
  foodById,
  foodCalorieLabel,
  makeCustomFood,
  searchFoods,
} = require("./foods") as typeof import("./foods");
if (previousPngLoader) require.extensions[".png"] = previousPngLoader;
else delete require.extensions[".png"];

test("온보딩에는 기본 커피 대신 기준 분량이 명시된 배달 메뉴를 추천한다", () => {
  const expected = {
    malatang: 650,
    rose_tteokbokki: 550,
    cheese_balls: 320,
    whole_chicken: 1800,
    gopchang_makchang: 600,
    bossam: 620,
    tonkatsu: 650,
    jeyuk_deopbap: 720,
    guobaorou: 580,
    brown_sugar_bubble_tea: 420,
    croffle: 380,
    pizza: 280,
  };
  assert.equal(foods.length, 50);
  assert.equal(new Set(foods.map((food) => food.id)).size, foods.length);
  assert.deepEqual(
    Object.fromEntries(starterFoods.map(({ id, kcal }) => [id, kcal])),
    expected,
  );
  for (const food of starterFoods) {
    assert.equal(foodById(food.id), food);
    assert.ok(food.unit);
    assert.notEqual(basename(String(food.icon)), "custom.png");
    assert.match(String(food.icon), /assets[/\\]foods[/\\].+\.png$/);
  }
  assert.equal(foodById("cheese_balls").unit, "4개");
  assert.equal(foodById("whole_chicken").unit, "1마리");
});

test("음식마다 서로 다른 그림 파일을 써서 다른 음식으로 보이지 않게 한다", () => {
  const seen = new Map<string, string>();
  for (const food of foods) {
    const file = basename(String(food.icon));
    const previous = seen.get(file);
    assert.equal(
      previous,
      undefined,
      `${food.id}와 ${previous}가 같은 그림(${file})을 쓴다`,
    );
    assert.notEqual(file, "custom.png");
    seen.set(file, food.id);
  }
  assert.equal(seen.size, foods.length);
});

test("기존 커피 메뉴와 소분 ID는 온보딩 교체 후에도 원래 분량과 아이콘으로 복원한다", () => {
  assert.equal(foodById("americano").kcal, 10);
  assert.equal(foodById("cafe_latte").kcal, 180);
  for (const [id, kcal] of Object.entries({
    chocolate_bar: 63,
    cookie: 100,
    cola: 105,
    nugget: 138,
    pizza: 140,
  })) {
    const old = foodById("starter_" + id);
    assert.equal(old.kcal, kcal);
    assert.equal(old.icon, foodById(id).icon);
  }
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

test("검색은 카테고리와 무관하게 이름에 들어간 음식을 모두 찾는다", () => {
  const latte = searchFoods(foods, "라떼").map((food) => food.id);
  assert.ok(latte.includes("cafe_latte"));
  assert.ok(latte.length >= 2); // 카페라떼·바닐라라떼처럼 다른 카테고리에 있어도 찾는다
  assert.ok(searchFoods(foods, "  ").length === foods.length);
  // 띄어쓰기와 대소문자는 무시한다
  const noSpace = searchFoods(foods, "아메리카 노");
  assert.ok(noSpace.some((food) => food.id === "americano"));
  assert.equal(searchFoods(foods, "없는음식이름").length, 0);
});
