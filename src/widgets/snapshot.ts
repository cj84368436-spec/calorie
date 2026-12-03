// 위젯에 필요한 당일 접시 정보만 공유한다.
import { foodById } from "../data/foods";
import { priority, totalKcal, type Book } from "../data/rollover";

export const snapshotKey = "calorie.widget.v2";
export const legacySnapshotKey = "calorie.widget.v1";

export type Snapshot = {
  date: string;
  pro: boolean;
  proExpiresAt: number | null;
  burnedPercent: number;
  remaining: number;
  foods: { id: string; name: string }[];
};

export function makeSnapshot(
  book: Book,
  pro: boolean,
  proExpiresAt: number | null,
): Snapshot {
  const day = book.days[book.date];
  const items = priority(day);
  const total = totalKcal(day);
  const progress =
    day.percent >= 100 ? 100 : Math.min(99, Math.round(day.percent));
  return {
    date: book.date,
    pro,
    proExpiresAt,
    burnedPercent: total <= 0 ? 0 : progress,
    remaining: Math.round(Math.max(0, total - day.burnKcal)),
    foods: [
      ...items.filter((i) => i.burned < i.kcal),
      ...items.filter((i) => i.burned >= i.kcal),
    ]
      .slice(0, 3)
      .map((i) => ({ id: i.foodId, name: foodById(i.foodId).name })),
  };
}

export function readSnapshot(
  raw: string | null,
  legacy = false,
): Snapshot | null {
  if (!raw) return null;
  try {
    const { date, pro, proExpiresAt, burnedPercent, remaining, foods, percent } =
      JSON.parse(raw);
    const value = legacy ? percent : burnedPercent;
    if (
      typeof date !== "string" ||
      typeof pro !== "boolean" ||
      (proExpiresAt != null && !Number.isFinite(proExpiresAt)) ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > 100 ||
      !Number.isInteger(remaining) ||
      remaining < 0 ||
      !Array.isArray(foods) ||
      !foods.every(
        (food) => typeof food?.id === "string" && typeof food.name === "string",
      )
    ) {
      return null;
    }

    // v1은 남은 비율을 반올림했으므로 남은 칼로리가 있으면 완료로 표시하지 않는다.
    const progress = !foods.length
      ? 0
      : legacy
        ? Math.min(remaining > 0 ? 99 : 100, 100 - value)
        : value;
    return {
      date,
      pro,
      proExpiresAt: proExpiresAt ?? null,
      burnedPercent: progress,
      remaining,
      foods,
    };
  } catch {
    return null;
  }
}
