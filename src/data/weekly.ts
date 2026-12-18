// 최근 7일의 태운 열량과 걸음을 한 화면에서 볼 수 있게 날짜별로 모은다.
import { dateKey, totalKcal, type Book } from "./rollover";

export type WeekRow = {
  date: string;
  weekday: string;
  steps: number;
  burn: number;
  eaten: number;
  percent: number;
  done: number;
};

const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

// book.date를 마지막 날로 삼아 오래된 날부터 최근 7일을 만든다. 기록이 없는 날은 0으로 남긴다.
export function weekRows(book: Book, count = 7): WeekRow[] {
  const [year, month, day] = book.date.split("-").map(Number);
  const rows: WeekRow[] = [];
  for (let back = count - 1; back >= 0; back--) {
    const at = new Date(year, month - 1, day - back, 12);
    const key = dateKey(at);
    const log = book.days[key];
    rows.push({
      date: key,
      weekday: weekdays[at.getDay()],
      steps: log ? Math.max(log.steps, log.manualSteps ?? 0) : 0,
      burn: log ? Math.round(Math.max(0, log.burnKcal)) : 0,
      eaten: log ? Math.round(totalKcal(log)) : 0,
      percent: log ? Math.min(100, Math.round(log.percent)) : 0,
      done: (book.completedUids[key] ?? []).length,
    });
  }
  return rows;
}

export function weekTotals(rows: ReadonlyArray<WeekRow>) {
  const active = rows.filter((row) => row.steps > 0 || row.burn > 0 || row.eaten > 0);
  const burn = rows.reduce((sum, row) => sum + row.burn, 0);
  return {
    days: active.length,
    steps: rows.reduce((sum, row) => sum + row.steps, 0),
    burn,
    eaten: rows.reduce((sum, row) => sum + row.eaten, 0),
    done: rows.reduce((sum, row) => sum + row.done, 0),
    best: rows.reduce((max, row) => Math.max(max, row.burn), 0),
    average: active.length ? Math.round(burn / active.length) : 0,
  };
}

// 막대 높이 비율. 기록이 있는 가장 큰 날을 기준으로 하고 0인 날도 최소 높이를 남긴다.
export function barRatio(value: number, max: number) {
  if (max <= 0 || value <= 0) return 0;
  return Math.max(0.12, Math.min(1, value / max));
}

export function weekStepsLabel(steps: number) {
  return steps.toLocaleString("ko-KR") + "보";
}

// 접시에서 뺀 음식에 이미 배분한 열량도 실제로 움직인 기록에 포함한다.
// 보관 기간이 지난 센서 원본은 복원하지 않고 저장된 요약만 사용한다.
export function activityStory(book: Book, count: 7 | 30) {
  const rows = weekRows(book, count).map(row => {
    const day = book.days[row.date];
    const removed = day?.items.reduce((sum, item) => sum + (item.discarded ? item.burned : 0), 0) ?? 0;
    return { ...row, burn: day ? Math.round(Math.max(0, day.burnKcal + removed)) : 0 };
  });
  const total = weekTotals(rows);
  return { rows, ...total, movingDays: rows.filter(r => r.burn > 0 || r.steps > 0).length,
    partialSteps: rows.some(row => book.days[row.date]?.healthArchived) };
}

export function foodEquivalent(kcal: number, portion: number) {
  if (portion <= 0 || kcal <= 0) return 0;
  return Math.floor(kcal * 10 / portion) / 10;
}
