// 건강 모듈이 제공하는 현지 날짜의 누적 스냅샷 계약과 목업을 정의한다.
export type StepSnapshot = {
  steps: number;
  runningSteps: number;
  cadence: number;
  changedAt: number;
};
export interface HealthSource {
  readToday(saved: StepSnapshot): Promise<StepSnapshot>;
}
export const mockSource: HealthSource = {
  async readToday(saved) {
    return { ...saved };
  },
};
