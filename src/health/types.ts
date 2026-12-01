// 건강 기록을 현지 날짜별 분 단위 활동과 운동 구간으로 보관한다.
import type { Exercise } from "../data/met";

export type HealthMinute = {
  at: number;
  steps: number;
  floors: number;
  end?: number;
};
export type HealthWorkout = {
  id?: string;
  start: number;
  end: number;
  exercise: Exercise;
  kcal?: number;
};
export type StepSnapshot = {
  steps: number;
  runningSteps: number;
  cadence: number;
  changedAt: number;
  blueAt?: number;
  floors?: number;
  healthMinutes?: HealthMinute[];
  healthWorkouts?: HealthWorkout[];
};
export type HealthStatus = "unavailable" | "permission" | "ready" | "unknown";
export type NativeActivity = {
  minutes: HealthMinute[];
  workouts: HealthWorkout[];
};
