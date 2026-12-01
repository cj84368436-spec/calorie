// 스냅샷 변경을 순서대로 게시해 느린 저장이 새 구독 상태를 덮지 않게 한다.
import { Platform } from "react-native";
import type { Book } from "../data/rollover";
import { makeSnapshot, snapshotKey } from "./snapshot";

import { requestWidgetReload } from "./reload";

let pending = Promise.resolve();
let lastPayload: string | undefined;
export function publishWidget(
  book: Book,
  pro: boolean,
  proExpiresAt: number | null,
): Promise<void> {
  const snapshot = makeSnapshot(book, pro, proExpiresAt);
  const payload = JSON.stringify(snapshot);
  pending = pending
    .catch(() => undefined)
    .then(async () => {
      if (payload === lastPayload) return;
      if (Platform.OS === "ios") {
        const { ExtensionStorage } =
          require("@bacons/apple-targets") as typeof import("@bacons/apple-targets");
        const storage = new ExtensionStorage("group.app.calorie.plate");
        storage.set(snapshotKey, payload);
        requestWidgetReload(storage, () =>
          ExtensionStorage.reloadWidget("PlateWidget"),
        );
      } else if (Platform.OS === "android") {
        const { updateWidgets } =
          require("./android") as typeof import("./android");
        await updateWidgets(snapshot);
      }
      lastPayload = payload;
    });
  return pending;
}
