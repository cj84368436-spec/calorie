// 화면 폭에 따라 카드 간격을 맞추고 세 열의 음식 목록을 표시한다.
import { FlatList, Text, useWindowDimensions } from "react-native";
import type { Food } from "../data/foods";
import { FoodCard } from "./FoodCard";
import { size, space, styles as s } from "./theme";
export function FoodGrid({
  data,
  pick,
  favoriteIds = [],
  emptyMessage,
}: {
  data: Food[];
  pick: (food: Food) => void;
  favoriteIds?: string[];
  emptyMessage?: string;
}) {
  const { width, fontScale } = useWindowDimensions();
  const columns = width < 350 || fontScale > 1.2 ? 2 : 3;
  const w = Math.floor((Math.min(width, size.maxWidth) - 2 * space.md - (columns - 1) * space.xs) / columns);
  return (
    <FlatList
      data={data}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        emptyMessage ? <Text style={s.muted}>{emptyMessage}</Text> : undefined
      }
      key={columns}
      numColumns={columns}
      keyExtractor={(f) => f.id}
      contentContainerStyle={{ padding: space.md, gap: space.sm }}
      columnWrapperStyle={{
        justifyContent: "flex-start",
        gap: space.xs,
      }}
      renderItem={({ item }) => (
        <FoodCard
          food={item}
          width={w}
          favorite={favoriteIds.includes(item.id)}
          onPress={() => pick(item)}
        />
      )}
    />
  );
}
