// 건강 데이터 권한과 오늘 읽은 기록으로 연결 상태를 판단한다.
import type { HealthStatus, StepSnapshot } from "./types";

export function healthConnection(
  enabled: boolean,
  status: HealthStatus | undefined,
  day: Pick<StepSnapshot, "healthMinutes" | "healthWorkouts">,
) {
  if (status === "unavailable")
    return {
      connected: false,
      message: "이 기기에서 건강 기록을 읽을 수 없어요.",
    };
  if (status === "permission")
    return {
      connected: false,
      message: "건강 기록을 읽으려면 권한이 필요해요.",
    };
  if (!enabled)
    return { connected: false, message: "건강 기록 연결이 꺼져 있어요." };
  if (status === "ready")
    return {
      connected: true,
      message: "걸음·오른 층수·운동을 건강 기록에서 가져와요.",
    };
  if (status === "unknown") {
    // HealthKit keeps read permissions private, even after a request.
    if (day.healthMinutes?.length || day.healthWorkouts?.length)
      return {
        connected: true,
        message: "오늘 가져온 건강 기록이 있어요.",
      };
    return {
      connected: false,
      message: "오늘 읽을 수 있는 건강 기록이 없어요. Apple 건강에서 권한을 확인할 수 있어요.",
    };
  }
  return { connected: false, message: "건강 기록 연결을 확인하고 있어요." };
}
