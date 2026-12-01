// 플랫폼별 분 집계와 날짜 경계에서 잘린 운동을 공통 형식으로 맞춘다.
import { MINUTE } from "./activity";
import type { HealthMinute, HealthWorkout } from "./types";

type Point = { at: number; value: number };
export function combineMinutes(
  steps: Point[],
  floors: Point[],
  start: number,
  end: number,
) {
  const byMinute = new Map<number, HealthMinute>();
  for (const [key, points] of [
    ["steps", steps],
    ["floors", floors],
  ] as const) {
    for (const p of points) {
      if (!(
        p.at >= start &&
        p.at < end &&
        p.value > 0 &&
        Number.isFinite(p.value)
      ))
        continue;
      const m = byMinute.get(p.at) ?? {
        at: p.at,
        steps: 0,
        floors: 0,
        end: Math.min(end, p.at + MINUTE),
      };
      m[key] += p.value;
      byMinute.set(p.at, m);
    }
  }
  return [...byMinute.values()].sort((a, b) => a.at - b.at);
}

export function clipWorkout(
  w: HealthWorkout,
  start: number,
  end: number,
): HealthWorkout[] {
  const from = Math.max(start, w.start);
  const to = Math.min(end, w.end);
  if (!(to > from)) return [];
  return [
    {
      ...w,
      start: from,
      end: to,
      kcal: w.kcal && (w.kcal * (to - from)) / (w.end - w.start),
    },
  ];
}
