// React 화면이 스토어 구매와 접근 권한 변경을 구독하게 한다.
import { useSyncExternalStore } from "react";
import { getAccess, subscribeBilling } from "../billing";

export function usePro() {
  return useSyncExternalStore(subscribeBilling, getAccess, getAccess);
}
