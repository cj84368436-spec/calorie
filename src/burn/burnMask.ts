// 스키아 셰이더로 음식 알파를 보존하며 아래부터 그을리고 사라지게 한다.
import { Skia } from "@shopify/react-native-skia";
import { color, rgb } from "../ui/theme";
export const boundary = `float edge(float x) {
  return bottom-h*p + sin(x*.087)*2.6 + sin(x*.205+.7)*1.55 + sin(x*.43)*.95;
}`;
export const mask = Skia.RuntimeEffect.Make(`
uniform shader food; uniform float bottom,h,p;
${boundary}
half4 main(float2 xy) {
  half4 c=food.eval(xy);
  if(p<=0.0) return c;
  if(p>=1.0) return half4(0);
  float dist=edge(xy.x)-xy.y;
  if(dist<0.0) {
    float grit=fract(sin(dot(floor(xy),float2(12.99,78.23)))*43758.5);
    float a=c.a*.6*step(.8,grit)*(1.0-smoothstep(0.0,9.0,-dist));
    return half4(half3(${rgb(color.ash)})*a,a);
  }
  return half4(mix(half3(${rgb(color.char)})*c.a,c.rgb,smoothstep(0.0,6.0,dist)),c.a);
}`)!;
