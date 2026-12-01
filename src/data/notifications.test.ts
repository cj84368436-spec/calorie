import assert from "node:assert/strict";
import test from "node:test";
import { emptyBook, type Item } from "./rollover";
import { completedToday, planReminders } from "../notifications/plan";

const date = "2026-12-01";
const item: Item = {
  uid: "food",
  foodId: "food",
  qty: 1,
  original: 100,
  kcal: 100,
  burned: 0,
  addedAt: 0,
  days: 0,
};

function bookWithReminders() {
  const book = emptyBook(date);
  book.settings.notifications = {
    carry: true,
    outstanding: true,
    complete: true,
  };
  return book;
}

test("잔량이 있을 때만 저녁과 다음 날 아침에 현지 시각 알림을 잡는다", () => {
  const now = new Date(2026, 11, 1, 10);
  const book = bookWithReminders();
  assert.deepEqual(planReminders(book, now), []);
  book.days[date].items = [item];
  assert.deepEqual(planReminders(book, now), [
    {
      kind: "carry",
      id: "calorie.reminder.carry.2026-12-02",
      at: new Date(2026, 11, 2, 8, 30),
    },
    {
      kind: "outstanding",
      id: "calorie.reminder.outstanding.2026-12-01",
      at: new Date(2026, 11, 1, 19),
    },
  ]);
  book.days[date].items = [
    { ...item, burned: 100 },
    { ...item, discarded: true },
  ];
  assert.deepEqual(planReminders(book, now), []);
});

test("이월 처리가 실행되기 전에도 이전 날짜 기록으로 오늘 아침 알림을 유지한다", () => {
  const book = bookWithReminders();
  book.days[date].items = [item];
  const reminders = planReminders(book, new Date(2026, 11, 2, 2));
  assert.ok(
    reminders.some(({ id }) => id === "calorie.reminder.carry.2026-12-02"),
  );
});

test("설정과 데모 모드의 변경을 독립적으로 반영한다", () => {
  const book = bookWithReminders();
  book.days[date].items = [{ ...item, days: 1 }];
  book.settings.notifications.carry = false;
  assert.deepEqual(
    planReminders(book, new Date(2026, 11, 1, 8)).map(({ kind }) => kind),
    ["outstanding"],
  );
  book.settings.demo = true;
  assert.deepEqual(planReminders(book, new Date(2026, 11, 1, 8)), []);
});

test("앱 복원과 스위치 활성화 대신 새로 감지한 완료만 알린다", () => {
  const before = bookWithReminders();
  const after = bookWithReminders();
  after.days[date].completionUid = item.uid;
  assert.equal(completedToday(undefined, after), false);
  assert.equal(completedToday(after, after), false);
  assert.equal(completedToday(before, after), true);
  before.settings.notifications.complete = false;
  assert.equal(completedToday(before, after), false);
});
