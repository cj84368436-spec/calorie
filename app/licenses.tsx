// 앱에 포함된 오픈소스 라이선스 전문을 인터넷 없이 보여 준다.
import { Platform, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { licenseEntries } from "../src/legal/licenses";
import { Button, Page } from "../src/ui/Controls";
import { color, space, styles as s } from "../src/ui/theme";

const mono = Platform.select({ ios: "Menlo", android: "monospace" });

export default function Licenses() {
  return (
    <Page>
      <View style={s.bar}>
        <Text style={s.title}>오픈소스 라이선스</Text>
        <Button
          label="닫기"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/settings");
          }}
        />
      </View>
      <ScrollView
        contentContainerStyle={[
          s.body,
          { paddingVertical: space.md, paddingBottom: space.xl },
        ]}
      >
        <Text style={s.muted}>
          앱에 포함된 글꼴과 라이브러리의 라이선스 전문입니다. 인터넷 연결 없이
          볼 수 있어요.
        </Text>
        {licenseEntries.map((entry) => (
          <View key={entry.name} style={s.block}>
            <Text style={s.head}>{entry.name}</Text>
            <Text style={s.muted}>{entry.summary}</Text>
            <Text
              selectable
              style={{
                fontFamily: mono,
                fontSize: 12,
                lineHeight: 18,
                color: color.kcal,
              }}
            >
              {entry.text}
            </Text>
          </View>
        ))}
      </ScrollView>
    </Page>
  );
}
