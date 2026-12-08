// 동일한 노이즈 경계에서 불씨, 연기와 상태별 불꽃을 교차 페이드한다.
import { useEffect } from "react";
import { Rect, Shader, Skia } from "@shopify/react-native-skia";
import {
  useDerivedValue,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import type { FlameState } from "../health/cadence";
import { color, rgb } from "../ui/theme";
import { boundary } from "./burnMask";
const source = `
uniform float bottom,h,p,cx,w,height,time,level,blue,idle,alpha;
${boundary}
half4 main(float2 xy) {
  float x=(xy.x-cx)/w;
  float envelope=max(0.0,1.0-4.0*x*x);
  float y=edge(xy.x)-xy.y;
  float t=floor(time*level)/level;
  float wave=.48+.24*sin(x*34.0+t*6.0)+.18*sin(x*65.0-t*9.0)+.09*sin(x*117.0+t*10.0);
  float tip=height*envelope*wave;
  float a=smoothstep(-2.0,1.0,y)*(1.0-smoothstep(tip-1.5,tip+1.5,y))*envelope;
  float smoke=.13*envelope*exp(-abs(y-tip-14.0)/8.0)*(.5+.5*sin(x*41.0+t*3.0));
  float sparks=0.0;
  for(int i=0;i<4;i++) {
    float k=float(i); float age=fract(time*.56+k*.26);
    float2 at=float2(cx+(k-1.5)*w*.14+sin(time*2.0+k)*4.0,bottom-h*p-6.0-age*42.0);
    sparks+= (1.0-smoothstep(1.0,2.4,distance(at,xy)))*(1.0-age);
  }
  if(idle>.5) {
    float dots=min(distance(xy,float2(cx-9.0,bottom-h*p-3.0)),distance(xy,float2(cx+8.0,bottom-h*p-5.0)));
    a=(1.0-smoothstep(1.5,3.5,dots))*(.75+.25*sin(t*3.0)); smoke=0.0; sparks=0.0;
  }
  half3 outer=mix(half3(${rgb(color.orange)}),half3(${rgb(color.blue)}),blue);
  half3 core=mix(half3(${rgb(color.yellow)}),half3(${rgb(color.whiteCore)}),blue);
  half3 fire=mix(core,outer,smoothstep(0.0,max(1.0,tip*.8),y));
  float opacity=clamp(a+smoke+sparks,0.0,1.0)*alpha;
  return half4(mix(half3(.48,.45,.43),fire,clamp((a+sparks)/max(.001,a+smoke+sparks),0.0,1.0))*opacity,opacity);
}`;
// 셰이더는 불꽃을 처음 그릴 때 만든다.
let cached: ReturnType<typeof Skia.RuntimeEffect.Make>;
const effect = () => (cached ??= Skia.RuntimeEffect.Make(source)!);
const specs = { idle: [6, 8], slow: [24, 12], fast: [40, 20], blue: [64, 30] };
export function Flame({
  kind,
  state,
  p,
  clock,
  bottom,
  h,
  cx,
  w,
  canvasH,
  canvasW,
}: {
  kind: keyof typeof specs;
  state: FlameState;
  p: SharedValue<number>;
  clock: SharedValue<number>;
  bottom: number;
  h: number;
  cx: number;
  w: number;
  canvasH: number;
  canvasW: number;
}) {
  const alpha = useSharedValue(0);
  useEffect(() => {
    alpha.value = withTiming(kind === state ? 1 : 0, { duration: 250 });
  }, [state, kind, alpha]);
  const [height, level] = specs[kind];
  const uniforms = useDerivedValue(() => ({
    bottom,
    h,
    p: p.value,
    cx,
    w,
    height,
    time: clock.value / 1000,
    level,
    blue: Number(kind === "blue"),
    idle: Number(kind === "idle"),
    alpha: alpha.value,
  }));
  return (
    <Rect x={0} y={0} width={canvasW} height={canvasH}>
      <Shader source={effect()} uniforms={uniforms} />
    </Rect>
  );
}
