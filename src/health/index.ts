// 권한 요청은 사용자가 건강 앱 연결을 선택할 때만 수행하며, 사용할 수 없는 기기에서는 저장된 측정값을 유지한다.
import { Platform } from "react-native";
import { isDevice } from "expo-device";
import type { DayLog } from "../data/rollover";
import { snapshot } from "./activity";
import type { HealthStatus, StepSnapshot } from "./types";
export type { HealthStatus } from "./types";

async function source() {
  if (!isDevice) return undefined;
  if (Platform.OS === "ios") return import("./healthkit");
  if (Platform.OS === "android") return import("./healthconnect");
}
export async function getHealthStatus(): Promise<HealthStatus> {
  try {
    return (await (await source())?.status()) ?? "unavailable";
  } catch {
    return "unavailable";
  }
}
export async function requestHealthPermission(): Promise<HealthStatus> {
  try {
    return (await (await source())?.request()) ?? "unavailable";
  } catch {
    return "unavailable";
  }
}
export async function readHealth(
  day: DayLog,
  _kg: number,
  now = Date.now(),
): Promise<StepSnapshot> {
  const {
    steps,
    runningSteps,
    cadence,
    changedAt,
    blueAt,
    floors,
    healthMinutes,
    healthWorkouts,
  } = day;
  const saved = {
    steps,
    runningSteps,
    cadence,
    changedAt,
    blueAt,
    floors,
    healthMinutes,
    healthWorkouts,
  };
  try {
    const device = await source();
    if (!device) return saved;
    const access = await device.status();
    if (access === "permission" || access === "unavailable") return saved;
    const start = new Date(day.date + "T00:00:00");
    const tomorrow = new Date(start);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const end = Math.min(now, tomorrow.getTime());
    if (!(end > start.getTime())) return saved;
    const result = await device.read(start.getTime(), end);
    if (access === "unknown") {
      // 읽기 거절과 빈 기록을 구분할 수 없어 비어 있는 항목은 이전 값을 유지한다.
      if (!result.minutes.length && !result.workouts.length) return saved;
      if (!result.workouts.length) result.workouts = healthWorkouts ?? [];
      const previous = healthMinutes ?? [];
      for (const key of ["steps", "floors"] as const) {
        if (result.minutes.some((m) => m[key] > 0)) continue;
        const byMinute = new Map(result.minutes.map((m) => [m.at, m]));
        for (const m of previous.filter((m) => m[key] > 0)) {
          const merged = byMinute.get(m.at);
          if (merged) merged[key] = m[key];
          else
            result.minutes.push({ ...m, steps: 0, floors: 0, [key]: m[key] });
        }
      }
    }
    return snapshot(result, now);
  } catch {
    return saved;
  }
}
