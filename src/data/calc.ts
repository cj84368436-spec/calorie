// 체중과 활동량을 입력받아 소모량과 남은 운동량을 계산한다.
import { MET, type Exercise } from "./met";

export const DEFAULT_WEIGHT = 65;
export function fatEquivalentGrams(kcal: number) {
  return Math.round((Math.max(0, kcal) / 7700) * 1000);
}

export function kcalPerMinute(type: Exercise, kg = DEFAULT_WEIGHT) {
  return (MET[type] * 3.5 * kg) / 200;
}
export function stepsKcal(
  steps: number,
  kg = DEFAULT_WEIGHT,
  runningSteps = 0,
) {
  const total = Math.max(0, steps);
  const running = Math.min(total, Math.max(0, runningSteps));
  return ((total + 0.6 * running) * 0.04 * kg) / 70;
}
export function remainingSteps(kcal: number, kg = DEFAULT_WEIGHT) {
  return Math.round(Math.max(0, kcal) / stepsKcal(10, kg)) * 10;
}
export function remainingMinutes(
  kcal: number,
  type: Exercise,
  kg = DEFAULT_WEIGHT,
) {
  return Math.round(Math.max(0, kcal) / kcalPerMinute(type, kg));
}
export function summary(
  total: number,
  steps: number,
  workoutKcal: number,
  kg = DEFAULT_WEIGHT,
  runningSteps = 0,
) {
  const burnKcal = stepsKcal(steps, kg, runningSteps) + workoutKcal;
  return {
    burnKcal,
    remaining: Math.max(0, total - burnKcal),
    percent: total > 0 ? Math.min(100, (100 * burnKcal) / total) : 0,
  };
}

// 한 번에 500보 이하로 다음 진행률을 보여 준다. 기록에는 더하지 않는다.
export function nextWalk(total: number, burned: number, kg: number) {
  if (![total, burned, kg].every(Number.isFinite) || total <= 0 || kg <= 0 || burned < 0 || burned >= total) return null;
  const steps = Math.min(500, Math.ceil((total - burned) / stepsKcal(1, kg)));
  const estimate = burned + stepsKcal(steps, kg);
  const percent = estimate >= total ? 100 : Math.min(99, Math.round(estimate * 100 / total));
  return { steps, percent };
}
