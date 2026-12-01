// 늦게 동기화된 전날 활동을 원래 날짜에 배분하고 오늘 이월 잔량을 보정한다.
import { updateDay, type Book, type DayLog } from "../data/rollover";
import type { StepSnapshot } from "./types";

export function reconcileYesterday(
  book: Book,
  day: DayLog,
  snapshot: StepSnapshot,
  now: number,
  pro: boolean,
): Book {
  const today = book.days[book.date];
  const midnight = new Date(today.date + "T00:00:00").getTime();
  const revised = updateDay(book, { ...day, ...snapshot }, midnight - 1, pro);
  if (!today.carried) return { ...revised, date: today.date };
  const priorItems = new Map(
    revised.days[day.date].items.map((i) => [i.uid, i]),
  );
  const moved = new Set<string>();
  const items = today.items.flatMap((item) => {
    const prior = priorItems.get(item.uid);
    if (!item.days || !prior) return [item];
    const kcal =
      Math.max(0, prior.kcal - prior.burned) * (prior.days === 0 ? 0.9 : 1);
    if (kcal === 0) {
      moved.add(item.uid);
      return [];
    }
    return [{ ...item, kcal, burned: Math.min(kcal, item.burned) }];
  });
  const corrected = {
    ...revised,
    completedUids: {
      ...revised.completedUids,
      [today.date]: (revised.completedUids[today.date] ?? []).filter(
        (id) => !moved.has(id),
      ),
    },
    showcase: revised.showcase.map((card) =>
      card.date === today.date && moved.has(card.id)
        ? { ...card, date: day.date, at: midnight - 1 }
        : card,
    ),
  };
  return updateDay(corrected, { ...today, items }, now, pro);
}
