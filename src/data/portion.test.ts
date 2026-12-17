import assert from "node:assert/strict";
import test from "node:test";
import { finishDuration, portion, traceOpacity } from "../burn/portion";

test("처음 담은 양과 활동 후 남은 양을 구분하고 걸음 정정을 반영한다", () => {
  const item = { original:650, kcal:650, burned:305 };
  const current = portion(item);
  assert.equal(current.left,345);
  assert.equal(current.percent,47);
  assert.equal(portion({...item,burned:650}).percent,100);
  assert.equal(portion({...item,burned:97}).left,553);
  assert.equal(portion(item).original,650);
});
test("이월분은 최초 음식 기준, 완료 직전까지 100%로 반올림하지 않는다", () => {
  assert.equal(portion({original:650,kcal:345,burned:0}).percent,47);
  assert.equal(portion({original:650,kcal:345,burned:344.99}).percent,99);
  assert.equal(portion({original:650,kcal:345,burned:345}).left,0);
  assert.equal(portion({original:0,kcal:0,burned:0}).percent,0);
});
test("빈 접시와 완료 후에는 잔상이 없고 진행 중에만 처음 양을 표시한다", () => {
  assert.equal(traceOpacity(0),0);
  assert.equal(traceOpacity(1),0);
  assert.ok(traceOpacity(0.47)>0 && traceOpacity(0.47)<0.2);
});

test("마지막 한 조각보다 한 접시를 통째로 태울 때 더 오래 보여 준다", () => {
  assert.equal(finishDuration(0),1100);
  assert.equal(finishDuration(0.5),700);
  assert.equal(finishDuration(0.99),308);
});
