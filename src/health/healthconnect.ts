// 헬스 커넥트의 읽기 권한과 우선순위가 적용된 분별 합계를 사용한다.
import type { Exercise } from "../data/met";
import type { Permission } from "react-native-health-connect";
import { combineMinutes, clipWorkout } from "./native";
import type { HealthStatus, NativeActivity, HealthWorkout } from "./types";

const native = () => import("react-native-health-connect");
const permissions: Permission[] = (
  ["Steps", "FloorsClimbed", "ExerciseSession"] as const
).map((recordType) => ({ accessType: "read", recordType }));

async function available() {
  const hc = await native();
  return (
    (await hc.getSdkStatus()) === hc.SdkAvailabilityStatus.SDK_AVAILABLE &&
    (await hc.initialize())
  );
}
export async function status(): Promise<HealthStatus> {
  if (!(await available())) return "unavailable";
  const granted = await (await native()).getGrantedPermissions();
  return permissions.every((p) =>
    granted.some(
      (g) => g.recordType === p.recordType && g.accessType === "read",
    ),
  )
    ? "ready"
    : "permission";
}
export async function request(): Promise<HealthStatus> {
  if (!(await available())) return "unavailable";
  await (await native()).requestPermission(permissions);
  return status();
}
export async function read(
  start: number,
  end: number,
): Promise<NativeActivity> {
  const hc = await native();
  const timeRangeFilter = {
    operator: "between",
    startTime: new Date(start).toISOString(),
    endTime: new Date(end).toISOString(),
  } as const;
  const query = {
    timeRangeFilter,
    dataOriginFilter: [] as string[],
    timeRangeSlicer: { duration: "MINUTES", length: 1 },
  } as const;
  const kind = hc.ExerciseType;
  const exercises: Partial<Record<number, Exercise>> = {
    [kind.RUNNING]: "run",
    [kind.RUNNING_TREADMILL]: "run",
    [kind.STAIR_CLIMBING]: "stairs",
    [kind.STAIR_CLIMBING_MACHINE]: "stairs",
    [kind.BIKING]: "bike",
    [kind.BIKING_STATIONARY]: "bike",
    [kind.STRENGTH_TRAINING]: "strength",
  };
  async function sessions() {
    const workouts: HealthWorkout[] = [];
    let pageToken: string | undefined;
    do {
      // 자정 전에 시작한 운동도 오늘과 겹치는 구간만 반영한다.
      const workoutRange = {
        ...timeRangeFilter,
        startTime: new Date(start - 86400000).toISOString(),
      };
      const res = await hc.readRecords("ExerciseSession", {
        timeRangeFilter: workoutRange,
        pageToken,
      });
      for (const s of res.records)
        workouts.push(
          ...clipWorkout(
            {
              id: s.metadata?.id,
              start: Date.parse(s.startTime),
              end: Date.parse(s.endTime),
              exercise: exercises[s.exerciseType] ?? "walk",
            },
            start,
            end,
          ),
        );
      pageToken = res.pageToken;
    } while (pageToken);
    return workouts;
  }
  const [steps, floors, workouts] = await Promise.all([
    hc.aggregateGroupByDuration({ ...query, recordType: "Steps" }),
    hc.aggregateGroupByDuration({ ...query, recordType: "FloorsClimbed" }),
    sessions(),
  ]);
  return {
    minutes: combineMinutes(
      steps.map((r) => ({
        at: Date.parse(r.startTime),
        value: r.result.COUNT_TOTAL,
      })),
      floors.map((r) => ({
        at: Date.parse(r.startTime),
        value: r.result.FLOORS_CLIMBED_TOTAL,
      })),
      start,
      end,
    ),
    workouts,
  };
}
