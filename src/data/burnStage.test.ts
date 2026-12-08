import { test } from "node:test";
import assert from "node:assert/strict";
import { burnEdge, displayedBurnPercent, selectBurnFront } from "../burn/burnProgress";

test("브라우저 소각은 전체 이미지를 흐리는 대신 아래에서 실제 면적을 줄인다", () => {
  for (const fraction of [0, .25, .5, .75, 1]) {
    const edge = burnEdge(80, 100, fraction);
    assert.equal(edge[0][1], 100 * (1 - fraction));
    assert.equal(edge.at(-1)?.[1], 100 * (1 - fraction));
    assert.ok(edge.every(([, y]) => Math.abs(y - 100 * (1 - fraction)) <= 4));
  }
});

test("실제로 완료하기 전에는 현재 음식과 접시의 표시가 100%가 되지 않는다", () => {
  assert.equal(displayedBurnPercent(0), 0);
  assert.equal(displayedBurnPercent(.2274), 22);
  assert.equal(displayedBurnPercent(.29), 29);
  assert.equal(displayedBurnPercent(.999999), 99);
  assert.equal(displayedBurnPercent(1), 100);
});

test("앞 음식의 완료 연출 뒤 다음 음식이 오고, 사라진 선택은 현재 대기로 대체한다", () => {
  const first = { uid:"first" }, next = { uid:"next" };
  assert.equal(selectBurnFront([first, next], next, first.uid, undefined), first);
  assert.equal(selectBurnFront([first, next], next, next.uid, undefined), next);
  assert.equal(selectBurnFront([next], next, first.uid, undefined), next);
  assert.equal(selectBurnFront([first, next], first, first.uid, next.uid), next);
  assert.equal(selectBurnFront([], undefined, first.uid, undefined), undefined);
});
