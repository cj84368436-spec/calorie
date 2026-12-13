// 되돌리기 창이 실제로 누를 수 있는 길이인지 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { UNDO_WINDOW_MS, undoExpiresAt, undoOpen } from "./undo";

test("되돌리기 창은 실측 2.95초보다 넉넉한 5초 이상이다", () => {
  assert.ok(UNDO_WINDOW_MS >= 5000, `창이 너무 짧다: ${UNDO_WINDOW_MS}ms`);
  const now = 1_000_000;
  const expires = undoExpiresAt(now);
  assert.equal(expires - now, UNDO_WINDOW_MS);
  assert.equal(undoOpen(expires, now), true);
  // 토스트를 보고 누르기까지 4.9초가 걸려도 살아 있다.
  assert.equal(undoOpen(expires, now + 4900), true);
  assert.equal(undoOpen(expires, now + 5000), false);
});
