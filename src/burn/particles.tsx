// 완료 시간축을 따라 재와 세 개의 파란 불씨를 중력 궤적으로 그린다.
import { Circle, Group } from "@shopify/react-native-skia";
import { useDerivedValue, type SharedValue } from "react-native-reanimated";
import { color } from "../ui/theme";
type BurstProps = {
  elapsed: SharedValue<number>;
  cx: number;
  cy: number;
  count: number;
};
function Spark({ elapsed, cx, cy, count, i }: { i: number } & BurstProps) {
  const angle = i * 2.39996,
    speed = 75 + (i % 5) * 20;
  const t = useDerivedValue(() => Math.max(0, (elapsed.value - 250) / 1000));
  const x = useDerivedValue(() => cx + Math.cos(angle) * speed * t.value);
  const y = useDerivedValue(
    () =>
      cy + (Math.sin(angle) * speed - 62) * t.value + 106 * t.value * t.value,
  );
  return (
    <Circle
      cx={x}
      cy={y}
      r={2 + (i % 3)}
      color={i < count && i < 3 ? color.blue : i % 2 ? color.ash : color.orange}
    />
  );
}
export function Particles(props: BurstProps) {
  const opacity = useDerivedValue(() =>
    props.elapsed.value < 250
      ? 0
      : Math.max(0, 1 - (props.elapsed.value - 250) / 650),
  );
  return (
    <Group opacity={opacity}>
      {Array.from({ length: props.count }, (_, i) => (
        <Spark key={i} {...props} i={i} />
      ))}
    </Group>
  );
}
