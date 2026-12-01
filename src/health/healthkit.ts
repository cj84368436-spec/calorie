// Apple 건강의 누적 통계와 운동 기록을 읽는다. 읽기 승인 여부는 iOS가 공개하지 않는다.
import type { Exercise } from "../data/met";
import { combineMinutes, clipWorkout } from "./native";
import type { HealthStatus, NativeActivity } from "./types";

const native = () => import("@kingstinct/react-native-healthkit");
const step = "HKQuantityTypeIdentifierStepCount";
const floor = "HKQuantityTypeIdentifierFlightsClimbed";
const auth = { toRead: [step, floor, "HKWorkoutTypeIdentifier"] as const };

export async function status(): Promise<HealthStatus> {
  const hk = await native();
  if (!hk.isHealthDataAvailable()) return "unavailable";
  return (await hk.getRequestStatusForAuthorization(auth)) ===
    hk.AuthorizationRequestStatus.shouldRequest
    ? "permission"
    : "unknown";
}
export async function request(): Promise<HealthStatus> {
  const hk = await native();
  if (!hk.isHealthDataAvailable()) return "unavailable";
  await hk.requestAuthorization(auth);
  return status();
}
export async function read(
  start: number,
  end: number,
): Promise<NativeActivity> {
  const hk = await native();
  const anchor = new Date(start);
  const filter = { date: { startDate: anchor, endDate: new Date(end) } };
  const points = async (type: typeof step | typeof floor) => {
    const res = await hk.queryStatisticsCollectionForQuantity(
      type,
      ["cumulativeSum"],
      anchor,
      { minute: 1 },
      { filter, unit: "count" },
    );
    return res.map((r) => ({
      at: r.startDate?.getTime() ?? NaN,
      value: r.sumQuantity?.quantity ?? 0,
    }));
  };
  const [steps, floors, records] = await Promise.all([
    points(step),
    points(floor),
    hk.queryWorkoutSamples({ filter, limit: 0 }),
  ]);
  const kind = hk.WorkoutActivityType;
  const exercises: Partial<Record<number, Exercise>> = {
    [kind.running]: "run",
    [kind.stairClimbing]: "stairs",
    [kind.cycling]: "bike",
    [kind.functionalStrengthTraining]: "strength",
    [kind.traditionalStrengthTraining]: "strength",
    [kind.jumpRope]: "rope",
  };
  return {
    minutes: combineMinutes(steps, floors, start, end),
    workouts: records.flatMap((w) =>
      clipWorkout(
        {
          id: w.uuid,
          start: w.startDate.getTime(),
          end: w.endDate.getTime(),
          exercise: exercises[w.workoutActivityType] ?? "walk",
          kcal: w.totalEnergyBurned?.quantity,
        },
        start,
        end,
      ),
    ),
  };
}
