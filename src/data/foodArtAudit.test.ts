import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import test from "node:test";
import deliveryMenus from "./deliveryFoods.json";

const previousPngLoader = require.extensions[".png"];
require.extensions[".png"] = (asset, filename) => {
  asset.exports = filename;
};
const { foodById, foods } = require("./foods") as typeof import("./foods");
if (previousPngLoader) require.extensions[".png"] = previousPngLoader;
else delete require.extensions[".png"];

test("카탈로그 전체에서 다른 음식에 동일 PNG를 재사용하지 않는다", () => {
  const byHash = new Map<string, string>();
  for (const food of foods) {
    const path = String(food.icon);
    assert.notEqual(basename(path), "custom.png", food.id);
    const png = readFileSync(path);
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    const hash = createHash("sha256").update(png).digest("hex");
    assert.ok(!byHash.has(hash), `${food.id}의 그림이 ${byHash.get(hash)}와 같다`);
    byHash.set(hash, food.id);
  }
  assert.equal(byHash.size, 50);
});

test("배달 메뉴는 다른 음식의 기존 그림이 아닌 전용 PNG에 연결된다", () => {
  assert.equal(deliveryMenus.length, 10);
  for (const { id } of deliveryMenus) {
    const expected = id === "gopchang_makchang" ? "gopchang" : id;
    assert.equal(basename(String(foodById(id).icon)), expected + ".png", id);
  }
});
