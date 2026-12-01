// 일별 접시 모델, 잔량 배분, 현지 날짜의 이월을 관리한다.
import { summary } from "./calc";
import type { Workout } from "./met";
import type { StepSnapshot } from "../health/types";

export type Item = {
  uid: string;
  foodId: string;
  qty: number;
  original: number;
  kcal: number;
  burned: number;
  addedAt: number;
  days: number;
  discarded?: boolean;
};
export type Session = { type: Workout; min: number; kcal: number; at: number };
export type DayLog = StepSnapshot & {
  date: string;
  items: Item[];
  workouts: Session[];
  selected?: string;
  carried: boolean;
  burnKcal: number;
  percent: number;
};
export type Settings = {
  weight: number;
  demo: boolean;
  reduceMotion: boolean;
  sound: boolean;
  onboarded: boolean;
};
export type Book = {
  date: string;
  days: Record<string, DayLog>;
  settings: Settings;
  unfinished: { uid: string; date: string; foodId: string }[];
  lastMinutes: Record<Workout, number>;
};

export function dateKey(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function newDay(date: string): DayLog {
  return {
    date,
    items: [],
    steps: 0,
    runningSteps: 0,
    cadence: 0,
    changedAt: 0,
    workouts: [],
    carried: false,
    burnKcal: 0,
    percent: 0,
  };
}
export function emptyBook(date = dateKey()): Book {
  return {
    date,
    days: { [date]: newDay(date) },
    unfinished: [],
    settings: {
      weight: 65,
      demo: false,
      reduceMotion: false,
      sound: false,
      onboarded: false,
    },
    lastMinutes: { run: 5, strength: 10, stairs: 5 },
  };
}
export function priority(day: DayLog) {
  return day.items
    .filter((i) => !i.discarded)
    .sort(
      (a, b) =>
        Number(b.uid === day.selected) - Number(a.uid === day.selected) ||
        Number(b.days > 0) - Number(a.days > 0) ||
        b.addedAt - a.addedAt,
    );
}
export function totalKcal(day: DayLog) {
  return day.items.reduce(
    (sum, i) => sum + (i.discarded ? i.burned : i.kcal),
    0,
  );
}
// 이미 태운 양은 음식에 남겨 두고, 절대 활동량에서 새로 쓸 수 있는 양만 배분한다.
export function settle(day: DayLog, weight: number): DayLog {
  const result = summary(
    totalKcal(day),
    day.steps,
    day.workouts.reduce((n, w) => n + w.kcal, 0),
    weight,
    day.runningSteps,
  );
  let available =
    result.burnKcal - day.items.reduce((sum, i) => sum + i.burned, 0);
  const order = priority(day);
  if (available < 0) order.reverse();
  const burns = new Map<string, number>();
  for (const i of order) {
    const change = Math.max(-i.burned, Math.min(i.kcal - i.burned, available));
    burns.set(i.uid, i.burned + change);
    available -= change;
  }
  return {
    ...day,
    burnKcal: result.burnKcal,
    percent: result.percent,
    items: day.items.map((i) => ({
      ...i,
      burned: burns.get(i.uid) ?? i.burned,
    })),
  };
}
export function advance(book: Book, now: Date, firstOpen = false): Book {
  const date = dateKey(now);
  let day = book.days[date] ?? newDay(date);
  const due = !day.carried && (firstOpen || now.getHours() >= 6);
  if (date === book.date && !due) return book;
  let unfinished = book.unfinished;
  if (due) {
    // 새벽에 만들어진 빈 날짜도 건너뛰어 처리 대기 중인 잔량을 찾는다.
    const previous: Item[] = [];
    for (const key of Object.keys(book.days)
      .filter((k) => k < date)
      .sort()
      .reverse()) {
      const past = book.days[key];
      const elapsed = Math.round(
        (Date.parse(date) - Date.parse(key)) / 86400000,
      );
      for (const i of past.items.filter(
        (i) => !i.discarded && i.burned < i.kcal,
      )) {
        const kcal = (i.kcal - i.burned) * (i.days === 0 ? 0.9 : 1);
        previous.push({ ...i, kcal, burned: 0, days: i.days + elapsed });
      }
      if (past.carried) break;
    }
    previous.sort((a, b) => b.addedAt - a.addedAt);
    unfinished = [
      ...unfinished,
      ...previous.slice(3).map((i) => ({ uid: i.uid, foodId: i.foodId, date })),
    ];
    day = settle(
      { ...day, carried: true, items: [...previous.slice(0, 3), ...day.items] },
      book.settings.weight,
    );
  }
  return { ...book, date, unfinished, days: { ...book.days, [date]: day } };
}
