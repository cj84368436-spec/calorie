// 영수증 디자인별 내보내기 권한을 미리보기와 실제 저장·공유에 동일하게 적용한다.
import type { Access } from "../billing/model";

export type ReceiptDesign = "paper" | "blue";

export function canExportDesign(design: ReceiptDesign, access: Access) {
  return design === "paper" || access.receipt || access.pro;
}
