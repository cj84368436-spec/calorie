// 화면을 그릴 때 스키아(CanvasKit)가 필요한 WebGL을 쓸 수 있는지 확인한다.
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
