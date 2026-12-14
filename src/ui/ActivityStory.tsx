import { usePro } from "../store/usePro";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { foodById } from "../data/foods";
import { activityStory, barRatio, foodEquivalent, weekStepsLabel } from "../data/weekly";
import type { Book } from "../data/rollover";
import { color, styles as s } from "./theme";

export function ActivityStory({book, onPro}: {book: Book; onPro:()=>void}) {
  const access = usePro();
  const [period, set] = useState<7|30>(7);
  const story = activityStory(book, period);
  const pizza = foodById("pizza");
  const unit = pizza.kcal ?? 280;
  const slices = foodEquivalent(story.burn, unit);
  const shown = Math.min(6, Math.ceil(slices));
  return <View style={{gap:16}}>
    <View style={s.row}>
      {([7,30] as const).map(n =>
        <Pressable key={n} accessibilityRole="button" accessibilityState={{selected:period===n}}
          style={[s.button,{flex:1, backgroundColor:period===n ? color.ink : color.surface}]} onPress={()=>set(n)}>
          <Text style={[s.buttonText, period===n && s.white]}>최근 {n}일</Text>
        </Pressable>)}
    </View>
    <View style={[s.block, {backgroundColor:"#FFE9BE",gap:8}]}>
      <Text style={s.buttonText}>기록한 활동의 추정 소모량</Text>
      <Text style={s.primaryValue}>{story.burn.toLocaleString("ko-KR")} kcal</Text>
      {slices > 0 ? <>
        <View style={{flexDirection:"row",gap:4,alignItems:"center"}}>
          {Array.from({length:shown},(_,i)=>
            <Image key={i} source={pizza.icon} resizeMode="contain"
              style={{width:"13%",height:44,opacity:i+1>slices?0.45:1}}/>)}
          {slices>6 && <Text style={s.head}>+</Text>}
        </View>
        <Text style={s.head}>피자 약 {slices}조각에 해당해요</Text>
        <Text style={s.small}>한 조각 {unit} kcal 기준 · 실제 체중 변화와는 달라요.</Text>
      </> : <Text style={s.text}>작은 움직임도 하루씩 쌓여요.</Text>}
    </View>
    <View style={s.block}>
      <View style={s.spread}>
        <Text style={s.buttonText}>활동 {story.movingDays}일</Text>
        <Text style={s.buttonText}>음식 {story.done}개 완료</Text>
      </View>
      <View style={{flexDirection:"row",height:86,alignItems:"flex-end",gap:3}}>
        {story.rows.map(r=><View key={r.date} accessible accessibilityLabel={r.date+" "+r.burn+" kcal"}
          style={{flex:1, height:Math.max(2,barRatio(r.burn,story.best)*86), borderRadius:6,
            backgroundColor:!r.burn ? color.track : r.date===book.date ? color.accent : color.orange}}/>)}
      </View>
      <View style={s.spread}><Text style={s.small}>{story.rows[0].date.slice(5)}</Text>
        <Text style={s.small}>최고 {story.best} kcal</Text><Text style={s.small}>오늘</Text></View>
      <Text style={s.text}>{story.partialSteps ? "걸음 기록이 남은 날만 " : "누적 "}{weekStepsLabel(story.steps)}</Text>
      {story.partialSteps && <Text style={s.small}>오래된 기록은 소모량만 남기고 걸음 수는 지워요.</Text>}
    </View>
    {!access.pro && story.burn>0 && <Pressable accessibilityRole="button" onPress={onPro}
      style={[s.button,{backgroundColor:color.ink}]}>
      <Text style={[s.buttonText,s.white]}>홈 화면에서도 접시 보기 · Pro 위젯 살펴보기</Text>
    </Pressable>}
    <Text style={s.muted}>접시에서 뺀 음식에 쓴 활동량도 포함해요.</Text>
  </View>;
}
