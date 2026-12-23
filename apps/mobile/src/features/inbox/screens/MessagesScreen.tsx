import { StyleSheet, View } from "react-native";
import { useTheme } from "../../../store/useThemeStore";
import { InboxView } from "../components/InboxView";

export function MessagesScreen() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <InboxView active variant="screen" />
    </View>
  );
}

const styles = StyleSheet.create({ container: { flex: 1 } });
