// 기기 권한 상태와 읽은 건강 기록에 따라 연결 안내가 달라지는지 확인한다.
import assert from "node:assert/strict";
import test from "node:test";
import { healthConnection } from "../health/connection";

test("Health Connect is connected with permission even on a day with no activity", () => {
  const display = healthConnection(true, "ready", {});
  assert.equal(display.connected, true);
  assert.match(display.message, /건강 기록에서 가져와요/);
});

test("Health Connect asks for permission when read access is denied", () => {
  const display = healthConnection(true, "permission", {});
  assert.equal(display.connected, false);
  assert.match(display.message, /권한이 필요해요/);
});

test("unavailable health data keeps manual entry available", () => {
  const display = healthConnection(false, "unavailable", {});
  assert.equal(display.connected, false);
  assert.match(display.message, /이 기기에서 건강 기록을 읽을 수 없어요/);
});

test("HealthKit with unknown permission and no readable samples keeps manual entry available", () => {
  const display = healthConnection(true, "unknown", {
    healthMinutes: [],
    healthWorkouts: [],
  });
  assert.equal(display.connected, false);
  assert.match(display.message, /Apple 건강에서 권한을 확인/);
});

test("HealthKit reports readable records without claiming permission was granted", () => {
  const displays = [
    healthConnection(true, "unknown", {
      healthMinutes: [{ at: 0, steps: 120, floors: 0 }],
    }),
    healthConnection(true, "unknown", {
      healthWorkouts: [{ start: 0, end: 60_000, exercise: "walk" }],
    }),
  ];
  for (const display of displays) {
    assert.equal(display.connected, true);
    assert.match(display.message, /오늘 가져온 건강 기록이 있어요/);
  }
});

test("disabled integration stays disconnected even with system permission or cached samples", () => {
  const samples = { healthMinutes: [{ at: 0, steps: 120, floors: 0 }] };
  for (const status of ["ready", "unknown", undefined] as const) {
    const display = healthConnection(false, status, samples);
    assert.equal(display.connected, false);
    assert.match(display.message, /연결이 꺼져 있어요/);
  }
});
