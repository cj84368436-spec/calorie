// 스키아 셰이더로 음식 알파를 보존하며 아래부터 그을리고 사라지게 한다.
import { Skia } from "@shopify/react-native-skia";
import { color, rgb } from "../ui/theme";
// 경계는 완만한 물결 두 개로만 흔들어 모래알 같은 노이즈가 생기지 않게 한다.
export const boundary = `float edge(float x) {
  return bottom-h*p + sin(x*.019)*3.4 + sin(x*.057+1.7)*1.5;
}`;
const source = `
uniform shader food; uniform float bottom,h,p;
${boundary}
half4 main(float2 xy) {
  if(p<=0.0) return food.eval(xy);
  if(p>=1.0) return half4(0);
  half4 c=food.eval(xy);
  if(c.a<=0.003) return c;
  float d=xy.y-edge(xy.x);
  // 경계를 지난 픽셀은 짧게 지워지고, 남은 위쪽은 경계에서부터 그을음으로 어두워진다.
  float fade=1.0-smoothstep(-10.0,2.0,d);
  float charred=smoothstep(-18.0,-1.0,d);
  float ember=1.0-smoothstep(0.0,3.5,abs(d+2.5));
  half3 lit=mix(c.rgb,half3(${rgb(color.char)})*c.a,charred*.8);
  lit=mix(lit,half3(${rgb(color.orange)})*c.a,ember*.4);
  return half4(lit*fade,c.a*fade);
}`;
// 셰이더는 무대를 처음 그릴 때 만든다(웹에서 스키아가 준비되기 전에 부르지 않는다).
let cached: ReturnType<typeof Skia.RuntimeEffect.Make>;
export function maskEffect() {
  return (cached ??= Skia.RuntimeEffect.Make(source)!);
}
