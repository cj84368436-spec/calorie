// 영수증 PNG를 임시 저장하고 사진첩 또는 공유 대상으로 전달한다.
import { Directory, File, Paths } from "expo-file-system";
import { Asset, requestPermissionsAsync } from "expo-media-library";
import { Linking, Platform } from "react-native";
import Share, { Social } from "react-native-share";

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

async function openInstagramStories(url: string) {
  const appId = process.env.EXPO_PUBLIC_META_APP_ID?.trim();
  if (!appId || !/^\d+$/.test(appId)) return false;
  try {
    const installed =
      Platform.OS === "ios"
        ? await Linking.canOpenURL("instagram-stories://share")
        : (await Share.isPackageInstalled("com.instagram.android")).isInstalled;
    if (!installed) return false;
    const result = await Share.shareSingle({
      social: Social.InstagramStories,
      appId,
      backgroundImage: url,
      useInternalStorage: true,
    });
    return result.success;
  } catch {
    return false;
  }
}

export async function exportReceipt(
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
      return;
    }
    if (action === "stories" && (await openInstagramStories(file.uri))) {
      handedOff = true;
      return;
    }
    const result = await Share.open({
      url: file.uri,
      type: "image/png",
      failOnCancel: false,
      useInternalStorage: true,
    });
    handedOff = result.success;
  } finally {
    // Android share recipients can open the content URI after the chooser resolves.
    if (handedOff) setTimeout(() => remove(file), cacheLifetime);
    else remove(file);
  }
}
