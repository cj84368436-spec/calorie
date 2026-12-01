// 앱 재시작과 연속 변경이 WidgetKit 갱신 주기를 단축하지 않는지 확인한다.
import test from "node:test";
import assert from "node:assert/strict";
import { requestWidgetReload } from "../widgets/reload";

test("기존 갱신 시각부터 5분 동안 요청을 한 번으로 모아 마지막 스냅샷을 반영한다", (t) => {
  const start = new Date("2026-12-01T12:00:00Z").getTime();
  t.mock.timers.enable({ apis: ["Date", "setTimeout"], now: start + 60_000 });
  let timestamp = String(start);
  const storage = {
    get: () => timestamp,
    set: (_key: string, value: string) => {
      timestamp = value;
    },
  };
  const displayed: number[] = [];
  let latest = 30;
  const reload = () => {
    displayed.push(latest);
  };
  requestWidgetReload(storage, reload);
  t.mock.timers.tick(2 * 60_000);
  latest = 60;
  requestWidgetReload(storage, reload);
  t.mock.timers.tick(2 * 60_000 - 1);
  assert.deepEqual(displayed, []);
  t.mock.timers.tick(1);
  assert.deepEqual(displayed, [60]);
  assert.equal(Number(timestamp), start + 5 * 60_000);
  t.mock.timers.tick(6 * 60_000);
  latest = 80;
  requestWidgetReload(storage, reload);
  assert.deepEqual(displayed, [60, 80]);
});
