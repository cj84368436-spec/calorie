// 선택한 날짜에 실제로 완료한 음식을 영수증 항목으로 집계한다.
import { fatEquivalentGrams } from "../data/calc";
import type { Book } from "../data/rollover";

export const receiptEncouragement = "오늘도 접시에 도장을 남겼어요!";

export function receiptData(book: Book, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const day = book.days[date];
  if (!day) return null;

  const excluded = new Set(book.unfinished.map((item) => item.uid));
  const entries = new Map<
    string,
    { foodId: string; kcal: number; qty: number }
  >();
  const itemsById = new Map(day.items.map((item) => [item.uid, item]));
  for (const card of book.showcase) {
    if (card.date !== date || excluded.has(card.id)) continue;
    const item = itemsById.get(card.id);
    if (item?.discarded || (item && item.burned < item.kcal)) continue;
    entries.set(card.id, {
      foodId: card.foodId,
      kcal: card.kcal,
      qty: item?.qty ?? 1,
    });
  }
  for (const item of day.items) {
    if (
      item.discarded ||
      excluded.has(item.uid) ||
      item.kcal <= 0 ||
      item.burned < item.kcal
    )
      continue;
    entries.set(item.uid, {
      foodId: item.foodId,
      kcal: item.original,
      qty: item.qty,
    });
  }
  if (!entries.size) return null;

  const foods = new Map<
    string,
    { foodId: string; kcal: number; qty: number }
  >();
  let total = 0;
  for (const entry of entries.values()) {
    const previous = foods.get(entry.foodId);
    foods.set(entry.foodId, {
      foodId: entry.foodId,
      kcal: (previous?.kcal ?? 0) + entry.kcal,
      qty: (previous?.qty ?? 0) + entry.qty,
    });
    total += entry.kcal;
  }
  return {
    date,
    foods: [...foods.values()],
    total,
    fatGrams: fatEquivalentGrams(total),
    steps: day.healthArchived ? null : Math.max(day.steps, day.manualSteps ?? 0),
    percent: day.percent,
  };
}

export type ReceiptData = NonNullable<ReturnType<typeof receiptData>>;
