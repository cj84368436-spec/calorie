// 영수증 무료 내보내기의 성공, 취소, 동시 요청과 저장 복구를 검증한다.
import assert from "node:assert/strict";
import test from "node:test";
import { createReceiptQuota } from "./quota";

function storage() {
  let used = false;
  return {
    readUsed: async () => used,
    markUsed: async () => {
      used = true;
    },
  };
}

test("preview, paid exports, cancellation and errors leave the free export available", async () => {
  const marker = storage();
  const quota = createReceiptQuota(marker);
  assert.equal(await quota.hasUsedFreeExport(), false);
  assert.equal(await quota.runExport(() => true, async () => true), "exported");
  assert.equal(await quota.runExport(() => false, async () => false), "cancelled");
  await assert.rejects(quota.runExport(() => false, async () => {
    throw new Error("failed export");
  }), /failed export/);
  assert.equal(await quota.hasUsedFreeExport(), false);
  assert.equal(await quota.runExport(() => false, async () => true), "exported");

  const reopened = createReceiptQuota(marker);
  assert.equal(await reopened.hasUsedFreeExport(), true);
  assert.equal(await reopened.runExport(() => false, async () => true), "locked");
  assert.equal(await reopened.runExport(() => true, async () => true), "exported");
});

test("only the first concurrent free export reaches the native operation", async () => {
  const quota = createReceiptQuota(storage());
  let finish: (saved: boolean) => void = () => assert.fail("export did not start");
  let reportStarted = () => {};
  const started = new Promise<void>((resolve) => {
    reportStarted = resolve;
  });
  const first = quota.runExport(() => false, () => new Promise((resolve) => {
    finish = resolve;
    reportStarted();
  }));
  const second = quota.runExport(() => false, () => assert.fail("second export started"));
  await started;
  finish(true);
  assert.deepEqual(await Promise.all([first, second]), ["exported", "locked"]);
});

test("a completed handoff stays exported while its failed marker write is retried", async () => {
  const marker = storage();
  let writes = 0;
  const quota = createReceiptQuota({
    ...marker,
    markUsed: async () => {
      writes++;
      if (writes === 1) throw new Error("storage temporarily unavailable");
      await marker.markUsed();
    },
  });
  assert.equal(await quota.runExport(() => false, async () => true), "exported");
  assert.equal(await marker.readUsed(), false);
  assert.equal(
    await quota.runExport(() => false, () => assert.fail("another free export started")),
    "locked",
  );
  assert.equal(await createReceiptQuota(marker).hasUsedFreeExport(), true);
  assert.equal(await quota.runExport(() => true, async () => true), "exported");
  assert.equal(writes, 2);
});
