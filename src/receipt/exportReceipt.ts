// 영수증 PNG를 임시 저장하고 사진첩 또는 공유 대상으로 전달한다.
import { Directory, File, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";
import { Platform } from "react-native";
import { requireOptionalNativeModule } from "expo";
import Share, { Social } from "react-native-share";
import { getAccess, initBilling } from "../billing";
import { canExportDesign, type ReceiptDesign } from "./designs";
import { shareReceipt } from "./shareResult";

export type ReceiptAction = "save" | "stories" | "share";

export class ReceiptPermissionError extends Error {}

const cacheLifetime = 15 * 60 * 1000;

function remove(file: File) {
  try {
    if (file.exists) file.delete();
  } catch {
    // A later export can clean up files still held by another app.
  }
}

async function openInstagramStories(url: string, png: string) {
  const appId = process.env.EXPO_PUBLIC_META_APP_ID?.trim();
  if (!appId || !/^\d+$/.test(appId)) return false;
  try {
    if (Platform.OS === "ios") {
      const stories = requireOptionalNativeModule<{
        open(png: string, appId: string): Promise<boolean>;
      }>("ReceiptStories");
      return stories ? await stories.open(png, appId) : false;
    }
    if (!(await Share.isPackageInstalled("com.instagram.android")).isInstalled)
      return false;
    const result = await Share.shareSingle({
      social: Social.InstagramStories,
      appId,
      backgroundImage: url,
      useInternalStorage: true,
    });
    return result.success === true;
  } catch {
    return false;
  }
}

export async function exportReceipt(
  date: string,
  png: string,
  action: ReceiptAction,
  design: ReceiptDesign,
) {
  if (design !== "paper" && getAccess().status === "loading") await initBilling();
  if (!canExportDesign(design, getAccess())) return "locked";
  return (await deliverReceipt(date, png, action)) ? "exported" : "cancelled";
}

async function deliverReceipt(
  date: string,
  png: string,
  action: ReceiptAction,
) {
  const directory = new Directory(Paths.cache, "calorie-receipts");
  directory.create({ idempotent: true });
  for (const entry of directory.list()) {
    if (
      entry instanceof File &&
      Date.now() - (entry.modificationTime ?? Date.now()) >= cacheLifetime
    ) {
      remove(entry);
    }
  }

  const suffix = Math.random().toString(36).slice(2);
  const file = new File(directory, `calorie-${date}-${suffix}.png`);
  let handedOff = false;
  try {
    file.create();
    file.write(png, { encoding: "base64" });
    if (action === "save") {
      if (Platform.OS === "ios" || Number(Platform.Version) < 29) {
        const permission = await requestPermissionsAsync(true, ["photo"]);
        if (!permission.granted) throw new ReceiptPermissionError();
      }
      await Asset.create(file.uri);
      return true;
    }
    handedOff = await shareReceipt(
      action === "stories"
        ? () => openInstagramStories(file.uri, png)
        : undefined,
      async () =>
        (
          await Share.open({
            url: file.uri,
            type: "image/png",
            failOnCancel: false,
            useInternalStorage: true,
          })
        ).success === true,
    );
    return handedOff;
  } finally {
    // Android share recipients can open the content URI after the chooser resolves.
    if (handedOff) setTimeout(() => remove(file), cacheLifetime);
    else remove(file);
  }
}
