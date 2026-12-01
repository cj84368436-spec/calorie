// 최근 센서 기록과 완료 상태를 화면의 불꽃으로 변환한다.
export type FlameState = "idle" | "slow" | "fast" | "blue" | "done";
export function flameState(
  percent: number,
  cadence: number,
  changed: number,
  workoutAt: number,
  now: number,
  blueAt = 0,
): FlameState {
  const recent = (at: number, duration: number) =>
    at > 0 && now >= at && now - at < duration;
  if (percent >= 100) return "done";
  if (recent(workoutAt, 1000) || recent(blueAt, 180000)) return "blue";
  if (!recent(changed, 180000)) return "idle";
  return cadence >= 130 ? "fast" : "slow";
}
