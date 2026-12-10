// Compile the actual production SkSL against software Skia; no phone/WebGL required.
import assert from "node:assert/strict";
import { test } from "node:test";
import CanvasKitInit from "canvaskit-wasm";
import { mockModule } from "./testSupport/mockModule";

test("소각 셰이더가 Skia에서 컴파일되고 아래쪽부터 지우며 불씨만 데운다", async () => {
  const kit = await CanvasKitInit();
  mockModule(require.resolve("@shopify/react-native-skia"), { Skia: kit });
  mockModule(require.resolve("react-native"), { Platform: { OS: "android" }, StyleSheet: { create: (x: unknown) => x } });
  const { maskEffect } = require("../burn/burnMask") as typeof import("../burn/burnMask");
  const effect = maskEffect() as unknown as ReturnType<typeof kit.RuntimeEffect.Make>;
  assert.ok(effect, "production burn SkSL must compile");
  assert.strictEqual(maskEffect(), effect, "do not recompile per animation frame");
  const surface = kit.MakeSurface(160, 80);
  assert.ok(surface);
  const canvas = surface.getCanvas();
  const original = kit.Shader.MakeColor(kit.Color(180, 125, 80, 0.8), kit.ColorSpace.SRGB);
  const paint = new kit.Paint();
  const info = { width: 1, height: 1, colorType: kit.ColorType.RGBA_8888,
    alphaType: kit.AlphaType.Unpremul, colorSpace: kit.ColorSpace.SRGB };
  function render(progress: number, heat = 0, blue = 0) {
    const shader = effect!.makeShaderWithChildren([80, 80, progress, heat, blue, 0], [original]);
    canvas.clear(kit.TRANSPARENT);
    paint.setShader(shader);
    canvas.drawRect(kit.LTRBRect(0, 0, 160, 80), paint);
    surface!.flush();
    shader.delete();
    return (y: number) => {
      const pixel = canvas.readPixels(80, y, info);
      assert.ok(pixel instanceof Uint8Array);
      return [...pixel];
    };
  }
  try {
    const start = render(0);
    const plain = start(15);
    assert.deepEqual(start(70), plain);
    assert.ok(plain[3] > 190 && plain[3] < 215);
    assert.ok(render(.005)(78)[3] > plain[3] * .9, "the first step does not jump-cut the bottom");
    const half = render(0.5);
    assert.deepEqual(half(10), plain);
    assert.ok(half(43)[3] > 0 && half(43)[3] < plain[3]);
    assert.equal(half(70)[3], 0);
    const cold = half(38);
    const warm = render(0.5, 1)(38);
    const blue = render(0.5, 1, 1)(38);
    assert.ok(warm[0] > cold[0] && blue[2] > cold[2]);
    assert.equal(warm[3], cold[3], "heat changes color, not remaining area");
    assert.equal(render(1)(10)[3], 0);
  } finally {
    paint.delete();
    original.delete();
    surface.delete();
  }
});
