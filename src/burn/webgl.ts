// 화면을 그릴 때 스키아(CanvasKit)가 필요한 WebGL을 쓸 수 있는지 확인한다.
import { Skia } from "@shopify/react-native-skia";

let cached: boolean | undefined;

export function webglAvailable() {
  if (cached !== undefined) return cached;
  cached = true;
  try {
    const doc = (globalThis as { document?: any }).document;
    if (!doc) return cached;
    const canvas = doc.createElement("canvas");
    const context =
      canvas.getContext("webgl2") ??
      canvas.getContext("webgl") ??
      canvas.getContext("experimental-webgl");
    cached = !!context;
  } catch {
    cached = false;
  }
  return cached;
}

// 웹에서 CanvasKit을 아직 불러오지 못했으면 스키아 API가 비어 있다.
export function skiaReady() {
  try {
    return !!(globalThis as { CanvasKit?: unknown }).CanvasKit && !!Skia?.RuntimeEffect;
  } catch {
    return false;
  }
}
