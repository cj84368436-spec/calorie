// 운동 종류별 MET와 원터치 시간 선택지를 정의한다.
export const MET = {
  walk: 3.5,
  powerWalk: 5,
  run: 8.3,
  stairs: 8.8,
  strength: 6,
  bike: 7.5,
  rope: 11,
} as const;
export type Exercise = keyof typeof MET;
export const durations = {
  walk: [5, 10, 15, 20, 30],
  run: [5, 10, 15, 20, 30],
  strength: [10, 20, 30],
  stairs: [5, 10, 20, 30],
} as const;
export type Workout = keyof typeof durations;
export const labels = {
  walk: "산책",
  run: "러닝",
  stairs: "계단",
  strength: "근력",
} as const;
