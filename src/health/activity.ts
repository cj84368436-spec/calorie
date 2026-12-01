// 분 단위 강도 판정과 구간별 소모량을 계산해 같은 활동의 중복 합산을 막는다.
import { kcalPerMinute, stepsKcal } from "../data/calc";
import type { DayLog } from "../data/rollover";
import type { HealthMinute, NativeActivity, StepSnapshot } from "./types";

export const MINUTE = 60000;
// 한 층을 16계단으로 보고, 70kg 기준 계단당 0.15kcal를 추정한다.
const FLOOR_KCAL_AT_70_KG = 16 * 0.15;

function minuteIntensity(minutes: HealthMinute[]) {
  const intense = new Set<number>();
  let brisk = 0;
  let run = 0;
  let floors = 0;
  for (let i = 0; i < minutes.length; i++) {
    const m = minutes[i];
    if (i === 0 || m.at - minutes[i - 1].at !== MINUTE)
      brisk = run = floors = 0;
    const complete = (m.end ?? m.at + MINUTE) >= m.at + MINUTE;
    brisk = complete && m.steps >= 130 ? brisk + 1 : 0;
    run = complete && m.steps >= 150 ? run + 1 : 0;
    floors = m.floors > 0 ? floors + m.floors : 0;
    const count = brisk >= 5 ? 5 : run >= 3 ? 3 : 0;
    for (let j = i - count + 1; j <= i; j++) intense.add(minutes[j].at);
    if (floors >= 3) intense.add(m.at);
  }
  return intense;
}

export function snapshot(raw: NativeActivity, now: number): StepSnapshot {
  const minutes = raw.minutes
    .filter((m) => m.at <= now && (m.steps > 0 || m.floors > 0))
    .sort((a, b) => a.at - b.at);
  const intense = minuteIntensity(minutes);
  const workouts = [
    ...new Map(
      raw.workouts.map((w) => [
        w.id ?? [w.start, w.end, w.exercise].join(":"),
        w,
      ]),
    ).values(),
  ];
  const latest = minutes[minutes.length - 1];
  const endOf = (m: HealthMinute) => Math.min(now, m.end ?? m.at + MINUTE);
  const changedAt = latest ? endOf(latest) : 0;
  return {
    steps: Math.round(minutes.reduce((n, m) => n + m.steps, 0)),
    runningSteps: Math.round(
      minutes.reduce((n, m) => n + (intense.has(m.at) ? m.steps : 0), 0),
    ),
    floors: minutes.reduce((n, m) => n + m.floors, 0),
    cadence:
      latest && now - changedAt < 3 * MINUTE ? Math.round(latest.steps) : 0,
    changedAt,
    blueAt: Math.max(
      minutes.reduce((at, m) => (intense.has(m.at) ? endOf(m) : at), 0),
      workouts.reduce(
        (at, w) =>
          w.start <= now &&
          ["run", "stairs", "strength", "rope"].includes(w.exercise)
            ? Math.max(at, Math.min(now, w.end))
            : at,
        0,
      ),
    ),
    healthMinutes: minutes,
    healthWorkouts: workouts,
  };
}

export function activityKcal(day: DayLog, kg: number) {
  const manual = day.workouts
    .filter((w) => w.min > 0 && w.kcal > 0)
    .map((w) => ({
      start: w.at - w.min * MINUTE,
      end: w.at,
      rate: w.kcal / (w.min * MINUTE),
    }));
  const watch = (day.healthWorkouts ?? [])
    .filter((w) => w.end > w.start)
    .map((w) => ({
      start: w.start,
      end: w.end,
      rate:
        w.kcal && w.kcal > 0
          ? w.kcal / (w.end - w.start)
          : kcalPerMinute(w.exercise, kg) / MINUTE,
    }));
  const minutes = day.healthMinutes ?? [];
  const intense = minuteIntensity(minutes);
  const steps = minutes.map((m) => {
    const end = m.end ?? m.at + MINUTE;
    const kcal = Math.max(
      stepsKcal(m.steps, kg, intense.has(m.at) ? m.steps : 0),
      (m.floors * FLOOR_KCAL_AT_70_KG * kg) / 70,
    );
    return { start: m.at, end, rate: kcal / Math.max(1, end - m.at) };
  });
  // 구간이 겹치면 가장 큰 소모량 한 개만 인정한다.
  const groups = [manual, watch, steps];
  const events = groups
    .flatMap((group, priority) =>
      group.flatMap((s) => [
        { at: s.start, priority, rate: s.rate, add: true },
        { at: s.end, priority, rate: s.rate, add: false },
      ]),
    )
    .sort((a, b) => a.at - b.at);
  const active = groups.map(() => new Map<number, number>());
  let sum = 0;
  let prev = events[0]?.at ?? 0;
  for (const e of events) {
    if (e.at > prev) {
      // 원터치 한 번은 사용자가 기록한 독립적인 운동량이다.
      const manualRate = [...active[0]].reduce(
        (n, [r, count]) => n + r * count,
        0,
      );
      const rate = Math.max(
        manualRate,
        ...active[1].keys(),
        ...active[2].keys(),
      );
      sum += (e.at - prev) * rate;
    }
    const g = active[e.priority];
    const count = (g.get(e.rate) ?? 0) + (e.add ? 1 : -1);
    if (count > 0) g.set(e.rate, count);
    else g.delete(e.rate);
    prev = e.at;
  }
  const legacy = !day.healthMinutes
    ? stepsKcal(day.steps, kg, day.runningSteps)
    : 0;
  const stepTotal =
    legacy + steps.reduce((n, s) => n + (s.end - s.start) * s.rate, 0);
  return (
    sum +
    legacy +
    Math.max(0, stepsKcal(day.onboardingSeedSteps ?? 0, kg) - stepTotal)
  );
}
