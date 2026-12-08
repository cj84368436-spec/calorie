// 영수증 PNG를 사진첩·공유 대상(네이티브) 또는 브라우저 내려받기(웹)로 전달한다.
import { Platform } from "react-native";
import { getAccess, initBilling } from "../billing";
import { canExportDesign, type ReceiptDesign } from "./designs";

export type ReceiptAction = "save" | "stories" | "share";
export type ReceiptOutcome = "exported" | "cancelled" | "locked" | "unsupported";

export { ReceiptPermissionError } from "./deliverNative";

// 웹 미리보기에는 사진첩이 없으므로 그림을 브라우저 다운로드나 공유 시트로 넘긴다.
async function exportOnWeb(
  date: string,
  png: string,
  action: ReceiptAction,
): Promise<ReceiptOutcome> {
  const url = `data:image/png;base64,${png}`;
  const name = `calorie-${date}.png`;
  const download = () => {
    const doc = (globalThis as { document?: any }).document;
    if (!doc) return false;
    const anchor = doc.createElement("a");
    anchor.href = url;
    anchor.download = name;
    doc.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return true;
  };
  if (action === "save") return download() ? "exported" : "unsupported";
  const nav = (globalThis as { navigator?: any }).navigator;
  if (action === "share" && typeof nav?.share === "function") {
    try {
      const blob = await (await fetch(url)).blob();
      const file = new (globalThis as { File?: any }).File([blob], name, {
        type: "image/png",
      });
      if (typeof nav.canShare !== "function" || nav.canShare({ files: [file] })) {
        await nav.share({ files: [file], title: "칼로리 태우기 영수증" });
        return "exported";
      }
    } catch {
      return "cancelled";
    }
  }
  // 스토리 공유는 앱에서만 열린다. 공유 시트도 없으면 내려받기로 대신한다.
  if (action === "share") return download() ? "exported" : "unsupported";
  return "unsupported";
}

export async function exportReceipt(
  date: string,
  png: string,
  action: ReceiptAction,
  design: ReceiptDesign,
): Promise<ReceiptOutcome> {
  if (design !== "paper" && getAccess().status === "loading") await initBilling();
  if (!canExportDesign(design, getAccess())) return "locked";
  if (Platform.OS === "web") return exportOnWeb(date, png, action);
  // 네이티브 모듈은 앱에서만 필요해 이때 불러온다(웹 번들에는 싣지 않는다).
  const { deliverReceiptNative } = await import("./deliverNative");
  return (await deliverReceiptNative(date, png, action))
    ? "exported"
    : "cancelled";
}
