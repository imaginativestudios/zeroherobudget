import Constants from "expo-constants";
import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useToast } from "@/components/ui/Toast";
import { Hairline, Icon, PrimaryButton, Row, SectionTitle, T } from "@/components/zh/ui";
import { readable } from "@/lib/layout";
import { emptyData } from "@/lib/plan";
import { getData, update, useData } from "@/lib/store";

const SITE = "https://zeroherobudget.com";

export default function AboutScreen() {
  const data = useData();
  const toast = useToast();
  const insets = useSafeAreaInsets();

  const clear = () => {
    const before = getData();
    update((d) => ({ ...emptyData, strategy: d.strategy }));
    router.back();
    toast.show({ message: "Example cleared", action: { label: "Undo", onPress: () => update(() => before) } });
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerStyle={[readable, { paddingTop: 20, paddingBottom: insets.bottom + 32 }]}>
      <View className="px-margin">
        <T w={7} accessibilityRole="header" className="text-[28px] leading-[34px]">
          Zero Hero™
        </T>
        <T className="pt-stack text-muted-foreground">From balances due to a more balanced you.</T>
      </View>

      {data.sample ? (
        <View className="gap-item px-margin pt-group">
          <T className="text-muted-foreground">You are looking at an example household. Clear it to enter your own budget and debts.</T>
          <PrimaryButton onPress={clear}>Clear example and start mine</PrimaryButton>
        </View>
      ) : null}

      <SectionTitle>Legal</SectionTitle>
      <Row onPress={() => void WebBrowser.openBrowserAsync(`${SITE}/privacy`)}>
        <T className="flex-1">Privacy policy</T>
        <Icon name="chevron.right" size={16} />
      </Row>
      <Hairline />
      <Row onPress={() => void WebBrowser.openBrowserAsync(`${SITE}/legal`)}>
        <T className="flex-1">Terms and legal center</T>
        <Icon name="chevron.right" size={16} />
      </Row>

      <T className="px-margin pt-group text-[15px] text-muted-foreground">
        Educational information, not personalized financial, legal, or tax advice. Your budget and debts are kept on this phone.
      </T>
      <T num className="px-margin pt-stack text-[15px] text-muted-foreground">
        Version {Constants.expoConfig?.version ?? "1.0.0"}
      </T>
    </ScrollView>
  );
}
