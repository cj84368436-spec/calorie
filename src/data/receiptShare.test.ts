// 스토리 앱을 열지 못했을 때 취소된 시스템 공유가 무료 횟수를 소모하지 않도록 검증한다.
import assert from "node:assert/strict";
import test from "node:test";
import { shareReceipt } from "../receipt/shareResult";

test("스토리 전달 성공 시 공유 시트를 다시 열지 않는다", async () => {
  assert.equal(
    await shareReceipt(
      async () => true,
      () => assert.fail("duplicate share"),
    ),
    true,
  );
});
test("스토리 연결 실패 후에는 시스템 공유의 취소와 성공을 구분한다", async () => {
  for (const shared of [false, true]) {
    assert.equal(
      await shareReceipt(
        async () => false,
        async () => shared,
      ),
      shared,
    );
    assert.equal(await shareReceipt(undefined, async () => shared), shared);
  }
});
