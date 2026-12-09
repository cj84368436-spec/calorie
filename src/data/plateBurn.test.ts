// 소각 경계가 타는 동안에도 접시 면에 머무는지 확인한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import { burnPlacement, cutEdgeY } from "../burn/plate";

const FOOD_HEIGHT = 240;
const PLATE_FACE = 300;

test("타는 동안 잘린 아래끝이 접시 면에 붙어 있고 조금만 가라앉는다", () => {
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const y = cutEdgeY(PLATE_FACE, p, FOOD_HEIGHT);
    const sink = (y - PLATE_FACE) / FOOD_HEIGHT;
    assert.ok(
      sink >= -1e-9 && sink <= 0.061,
      `p=${p.toFixed(2)}에서 경계가 접시 면에서 ${(sink * 100).toFixed(1)}% 떨어졌다`,
    );
  }
});

test("타는 만큼 남은 조각이 줄어들어 다 타면 한 점으로 모인다", () => {
  const start = burnPlacement(0, FOOD_HEIGHT);
  assert.equal(start.scale, 1);
  assert.equal(start.translateY, 0);
  const end = burnPlacement(1, FOOD_HEIGHT);
  assert.ok(Math.abs(end.scale - 0.7) < 1e-9);
  // 다 탔을 때 남은 조각의 높이는 0(경계가 윗변까지 올라간다)이다.
  const top = PLATE_FACE - FOOD_HEIGHT * end.scale + end.translateY;
  assert.ok(Math.abs(cutEdgeY(PLATE_FACE, 1, FOOD_HEIGHT) - top) < 1e-9);
});

test("범위를 벗어난 진행률과 모션 줄임에도 값이 안전하다", () => {
  assert.equal(burnPlacement(-1, FOOD_HEIGHT).scale, 1);
  assert.equal(burnPlacement(2, FOOD_HEIGHT).scale, 0.7);
  assert.ok(Number.isFinite(burnPlacement(0.5, 0).translateY));
});
