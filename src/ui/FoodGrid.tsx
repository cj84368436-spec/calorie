// 화면 폭에 따라 카드 간격을 맞추고 세 열의 음식 목록을 표시한다.
import { FlatList, Text, useWindowDimensions } from "react-native";
import type { Food } from "../data/foods";
import { FoodCard } from "./FoodCard";
import { space, styles as s } from "./theme";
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
  const { width } = useWindowDimensions();
  const w = (width - 2 * space.md - 2 * space.xs) / 3;
  return (
    <FlatList
      data={data}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={
        emptyMessage ? <Text style={s.muted}>{emptyMessage}</Text> : undefined
      }
      numColumns={3}
      keyExtractor={(f) => f.id}
      contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.md, gap: space.xs }}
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
