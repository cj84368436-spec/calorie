// 걸음 빈도와 마지막 활동 시각을 불꽃 상태로 변환한다.
export type FlameState = "idle" | "slow" | "fast" | "blue" | "done";
export function flameState(
  percent: number,
  cadence: number,
  changed: number,
  workoutAt: number,
  now: number,
): FlameState {
  if (percent >= 100) return "done";
  if (now - workoutAt < 1000) return "blue";
  if (now - changed >= 180000) return "idle";
  return cadence >= 150 ? "blue" : cadence >= 130 ? "fast" : "slow";
}
