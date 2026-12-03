// 건강 데이터 권한 요청 결과를 설정에 반영하고 오늘 기록을 갱신한다.
import { requestHealthPermission } from "../health";
import { pollSteps, setSettings } from "../store/useDayLog";

export { healthConnection } from "../health/connection";

export async function connectHealth() {
  const status = await requestHealthPermission();
  const enabled = status === "ready" || status === "unknown";
  setSettings({ healthEnabled: enabled });
  if (enabled) await pollSteps();
  return status;
}
