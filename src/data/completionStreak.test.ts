// 하루 경계와 중복 완료를 포함한 연속 태우기 일수를 검증한다.
import assert from "node:assert/strict";
import { test } from "node:test";
import { completionStreak } from "./completionStreak";

test("completion streak counts distinct local dates across a month boundary", () => {
  const cards = ["2026-10-31", "2026-11-01", "2026-11-01", "2026-11-02"].map(
    (date) => ({ date }),
  );
  assert.equal(completionStreak(cards, "2026-11-02"), 3);
  assert.equal(completionStreak(cards, "2026-11-03"), 3);
  assert.equal(completionStreak(cards, "2026-11-04"), 0);
});

test("completion streak stops at a missing calendar day", () => {
  const cards = ["2026-11-30", "2026-12-02", "2026-12-03"].map((date) => ({
    date,
  }));
  assert.equal(completionStreak(cards, "2026-12-02"), 1);
  assert.equal(completionStreak([], "2026-12-02"), 0);
});
