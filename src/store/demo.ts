// 실제 기록을 건드리지 않고 현재 접시의 유효 걸음으로 데모를 시작한다.
import type { Book } from "../data/rollover";

export function demoBook(real: Book): Book {
  const day = real.days[real.date];
  return {
    ...real,
    settings: { ...real.settings, demo: true },
    days: {
      ...real.days,
      [real.date]: {
        ...day,
        steps: Math.max(day.steps, day.onboardingSeedSteps ?? 0),
        blueAt: 0,
        floors: 0,
        onboardingSeedSteps: undefined,
        healthMinutes: undefined,
        healthWorkouts: undefined,
      },
    },
  };
}
