// 소각 경계가 접시 면에 머물도록 남은 음식의 이동·축소 값을 계산한다.
export type BurnPlacement = { scale: number; translateY: number };
// 조각이 접시 위에서 아주 조금 가라앉는 비율(음식 높이 기준).
const SINK_RATIO = 0.06;

/**
 * 음식은 아래에서부터 타므로 경계는 음식 아래끝에서 위로 올라간다.
 * 축소는 접시 면(그룹 원점)을 기준으로 하므로, 그대로 두면 잘린 아래쪽이
 * 접시에서 떨어져 허공에 뜬다. 축소로 올라간 만큼 다시 내려 경계를 접시 면에
 * 붙이고, 타는 동안 아주 조금씩 가라앉혀 접시에 안착한 것처럼 보이게 한다.
 */
export function burnPlacement(p: number, foodHeight: number): BurnPlacement {
  "worklet";
  const t = Math.min(1, Math.max(0, p));
  const scale = 1 - 0.3 * t;
  return { scale, translateY: foodHeight * t * (scale + SINK_RATIO) };
}

// 타는 경계(잘린 아래끝)가 변환 뒤 놓이는 y 좌표. 테스트와 점검용.
export function cutEdgeY(plateFace: number, p: number, foodHeight: number) {
  const { scale, translateY } = burnPlacement(p, foodHeight);
  const t = Math.min(1, Math.max(0, p));
  return plateFace - foodHeight * t * scale + translateY;
}
