import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
import { makeSnapshot } from "../widgets/snapshot";
import { totalKcal } from "../data/rollover";
import { foodById } from "../data/foods";
import { useDayLog } from "../store/useDayLog";
import { color, styles as s } from "./theme";

export function WidgetPreview({ compare = false }: { compare?: boolean }) {
  const book = useDayLog();
  const snapshot = makeSnapshot(book, true, null);
  const [large, setLarge] = useState(true);
  const food = snapshot.foods[0];
  const [before, setBefore] = useState(false);
  const showBefore = compare && before && !!food;
  const percent = showBefore ? 0 : food ? snapshot.burnedPercent : 47;
  const remaining = showBefore ? Math.round(totalKcal(book.days[book.date])) : food ? snapshot.remaining : 148;
  const size = Math.round((large ? 76 : 30) * (1 - percent * 0.005));
  return <View style={{ gap: 8 }}>
    <View style={s.row}>
      <Text style={[s.small, {flex:1}]}>{food ? "내 접시로 미리보기" : "위젯 예시"}</Text>
      {["중형","대형"].map((name,i) => <Pressable key={name} accessibilityRole="button"
        accessibilityState={{selected:large===!!i}} onPress={()=>setLarge(!!i)}
        style={{minWidth:56,minHeight:44,alignItems:"center",justifyContent:"center",borderRadius:14,
          backgroundColor:large===!!i ? color.ink : color.paper}}>
        <Text style={[s.buttonText,large===!!i && s.white]}>{name}</Text>
      </Pressable>)}
    </View>
    <View style={{backgroundColor:color.stage,borderRadius:22,padding:16,gap:6}}>
      <Text style={s.small}>{showBefore ? "오늘 소각 전 예시" : "오늘의 접시"}</Text>
      <Text style={s.head}>태우기 {percent}%</Text>
      {percent===100 ? <Text style={s.text}>모두 태웠어요</Text> :
        <View style={s.row}>
          <Image source={foodById(food?.id ?? "pizza").icon} resizeMode="contain" style={{width:size,height:size}}/>
          <Text style={[s.text,{flex:1}]}>{food?.name ?? "피자"}</Text>
        </View>}
      {percent<100 && <Text style={s.text}>태울 칼로리 {remaining} kcal</Text>}
    </View>
    {compare && food && <View style={s.row}>
      {["소각 전 예시", "지금 내 접시"].map((name,i) => <Pressable key={name}
        accessibilityRole="button" accessibilityState={{ selected: showBefore === (i===0) }}
        onPress={() => setBefore(i===0)}
        style={[s.button, { flex:1, paddingHorizontal:4,
          backgroundColor: showBefore === (i===0) ? color.ink : color.surface }]}>
        <Text style={[s.buttonText, showBefore === (i===0) && s.white]}>{name}</Text>
      </Pressable>)}
    </View>}
  </View>;
}
