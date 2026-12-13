// 오늘 접시 상태를 본문과 진열장이 같은 값으로 쓰는지 검증한다.
import test from "node:test";
import assert from "node:assert/strict";
import { emptyBook, updateDay, type Item, type ShowcaseCard } from "./rollover";
import { plateHeadline, plateState, plateStateLine } from "./plateState";

const date = "2026-12-13";
function item(uid: string, kcal: number): Item {
  return {
    uid,
    foodId: "donut",
    qty: 1,
    kcal,
    original: kcal,
    burned: 0,
    addedAt: Number(uid.replace(/\D/g, "")) || 1,
    days: 0,
  };
}
function card(id: string, kcal: number, at: number | null = 1): ShowcaseCard {
  return { id, foodId: "donut", date, kcal, at, blue: false, first: false };
}

test("빈 접시는 상태도 문구도 없다", () => {
  const book = emptyBook(date);
  const state = plateState(book.days[date], []);
  assert.equal(state.state, "empty");
  assert.equal(plateStateLine(state), undefined);
  assert.equal(plateHeadline(state), undefined);
});

test("음식을 더 담아 진행 중이면 완료 개수까지 같은 상태로 알린다", () => {
  const book = emptyBook(date);
  book.settings.weight = 65;
  // 1,300kcal(65kg·35,000보)를 모두 태운 뒤 5,090kcal로 늘어난 접시
  const day = { ...book.days[date], items: [item("1", 650), item("2", 650)], steps: 35000 };
  const full = updateDay(book, day, 100);
  assert.equal(full.days[date].percent, 100);
  const cards = full.showcase;
  assert.equal(cards.length, 2);
  const grown = updateDay(
    full,
    {
      ...full.days[date],
      items: [...full.days[date].items, item("3", 1895), item("4", 1895)],
    },
    200,
  );
  const state = plateState(grown.days[date], grown.showcase);
  assert.equal(state.state, "burning");
  assert.equal(state.count, 4);
  assert.equal(state.done, 2);
  assert.equal(state.percent, Math.round(grown.days[date].percent));
  assert.equal(plateStateLine(state), "4개 중 2개 완료");
  assert.equal(
    plateHeadline(state),
    "오늘 접시 태우는 중! · 4개 중 2개 완료",
  );
  // 진열장에 남은 카드와 개수가 어긋나지 않는다.
  assert.equal(state.cards, grown.showcase.filter((c) => c.date === date).length);
  assert.equal(state.cardKcal, 1300);
});

test("다 태운 접시는 완료 상태로 바뀌고 진열장 카드가 함께 늘어난다", () => {
  const book = emptyBook(date);
  book.settings.weight = 30;
  const day = { ...book.days[date], items: [item("1", 100), item("2", 100)], steps: 20000 };
  const done = updateDay(book, day, 100);
  const state = plateState(done.days[date], done.showcase);
  assert.equal(state.state, "done");
  assert.equal(state.count, 2);
  assert.equal(state.done, 2);
  assert.equal(plateStateLine(state), "2개 모두 태웠어요");
  assert.equal(state.cards, 2);
  assert.deepEqual(
    done.showcase.map((c) => c.kcal),
    [100, 100],
  );
});

test("다른 날짜의 카드는 오늘 접시 요약에 더하지 않는다", () => {
  const book = emptyBook(date);
  const state = plateState(book.days[date], [
    card("x", 300, 5),
    { ...card("y", 200, 5), date: "2026-12-12" },
  ]);
  assert.equal(state.cards, 1);
  assert.equal(state.cardKcal, 300);
});
