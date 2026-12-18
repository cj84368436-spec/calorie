import test from "node:test";
import assert from "node:assert/strict";
import { mockModule } from "./testSupport/mockModule";
import { emptyBook } from "./rollover";

const key = "calorie.daylog.v1";
const disk = new Map<string, string>();
let full = false;
mockModule(require.resolve("react-native"), { Platform: { OS: "android" } });
mockModule(require.resolve("expo"), {});
mockModule(require.resolve("@react-native-async-storage/async-storage"), {
  getItem: async (k: string) => disk.get(k) ?? null,
  setItem: async (k: string, v: string) => {
    if (full) throw new Error("full");
    disk.set(k, v);
  },
});
const { load, DamagedBook } = require("../store/storage") as typeof import("../store/storage");

test("손상 원본과 백업이 모두 일치해야 사용자가 새로 시작할 수 있다", async () => {
  for (const raw of ["", "{broken", "{}", '{"date":"bad","days":{"bad":{}}}']) {
    disk.set(key, raw);
    const error = await load().catch(e => e);
    assert.ok(error instanceof DamagedBook);
    assert.equal(disk.get(key), raw);
    assert.equal(disk.get(key + ".corrupt"), raw);
    disk.set(key, "changed");
    await assert.rejects(error.startFresh());
    disk.set(key, raw);
    await error.startFresh();
    assert.equal((await load()).date, emptyBook().date);
    assert.equal(disk.get(key + ".corrupt"), raw);
  }
});

test("백업 공간이 없으면 초기화하지 않는다", async () => {
  disk.set(key, "{bad");
  full = true;
  try {
    await assert.rejects(load(), /full/);
    assert.equal(disk.get(key), "{bad");
  } finally {
    full = false;
  }
});
