// 위젯에 필요한 당일 접시 정보만 공유한다.
import { foodById } from "../data/foods";
import { priority, totalKcal, type Book } from "../data/rollover";

export const snapshotKey = "calorie.widget.v1";
export function makeSnapshot(
  book: Book,
  pro: boolean,
  proExpiresAt: number | null,
) {
  const day = book.days[book.date];
  const items = priority(day);
  return {
    date: book.date,
    pro,
    proExpiresAt,
    percent: totalKcal(day) > 0 ? Math.round(100 - day.percent) : 0,
    remaining: Math.round(Math.max(0, totalKcal(day) - day.burnKcal)),
    foods: [
      ...items.filter((i) => i.burned < i.kcal),
      ...items.filter((i) => i.burned >= i.kcal),
    ]
      .slice(0, 3)
      .map((i) => ({ id: i.foodId, name: foodById(i.foodId).name })),
  };
}
export type Snapshot = ReturnType<typeof makeSnapshot>;
