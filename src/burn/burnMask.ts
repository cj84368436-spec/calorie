// 스키아 셰이더로 음식 알파를 보존하며 아래부터 그을리고 사라지게 한다.
import { Skia } from "@shopify/react-native-skia";
import { color, rgb } from "../ui/theme";
// 불꽃과 음식이 공유하는 완만한 경계. 진행률 0/1 근처에서는 물결 폭을 접는다.
export const boundary = `float edge(float x) {
  float travel=clamp(p,0.0,1.0);
  float amplitude=min(1.0,max(0.0,min(travel,1.0-travel)*h/6.0));
  return bottom-h*travel + amplitude*(sin(x*.017)*3.8 + sin(x*.051+1.7)*1.8);
}`;
const source = `
uniform shader food;
uniform float bottom,h,p,heat,blue,time;
${boundary}
half4 main(float2 xy) {
  half4 c=food.eval(xy);
  if(p<=0.0) return c;
  if(p>=1.0) return half4(0);
  if(c.a<=0.003) return c;
  float d=xy.y-edge(xy.x);
  float unit=clamp(h/160.0,0.65,1.65);
  float onset=smoothstep(0.0,0.09,p);
  float finish=1.0-smoothstep(0.91,1.0,p);
  // 수분이 마르는 넓은 띠, 그을음, 불씨, 그리고 사라지는 면을 서로 겹친다.
  float cut=smoothstep(-6.5*unit,2.5*unit,d);
  float fade=(1.0-cut*smoothstep(0.0,0.035,p))*(1.0-smoothstep(0.975,1.0,p));
  float toast=smoothstep(-30.0*unit,-8.0*unit,d)*onset;
  float charred=smoothstep(-16.0*unit,-1.0*unit,d)*onset;
  float patch=.58+.22*sin(xy.x*.081+xy.y*.019)+.20*sin(xy.x*.157-xy.y*.043);
  float glow=1.0-smoothstep(0.4*unit,5.0*unit,abs(d+4.0*unit));
  float emberPulse=.83+.17*sin(time*4.0+xy.x*.043);
  half3 toasted=mix(c.rgb,half3(.48,.27,.15)*c.a,toast*(.34+.28*patch));
  half3 lit=mix(toasted,half3(${rgb(color.char)})*c.a,charred*(.74+.18*patch));
  half3 hot=mix(half3(${rgb(color.orange)}),half3(${rgb(color.blue)}),blue);
  lit=mix(lit,hot*c.a,glow*(.08+heat*.64)*patch*emberPulse*onset*finish);
  return half4(lit*fade,c.a*fade);
}`;
// 셰이더는 무대를 처음 그릴 때 만든다(웹에서 스키아가 준비되기 전에 부르지 않는다).
let cached: ReturnType<typeof Skia.RuntimeEffect.Make>;
export function maskEffect() {
  return (cached ??= Skia.RuntimeEffect.Make(source)!);
}
