import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../store/useThemeStore';

export type ModalShellVariant = 'sheet' | 'center';
interface ModalShellProps {
  visible: boolean;
  onClose: () => void;
  variant?: ModalShellVariant;
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
}
// Kept as a compatibility boundary for existing feature state/callbacks.
// All feature surfaces now occupy a full page; there is no backdrop or sheet.
export function ModalShell({
  visible,
  onClose,
  children,
  contentStyle,
}: ModalShellProps) {
  const { colors } = useTheme();
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.page, { backgroundColor: colors.surface }]}>
        <KeyboardAvoidingView
          style={styles.page}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[styles.content, contentStyle, styles.fill]}>
            {children}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  fill: { flex: 1, height: '100%', maxHeight: '100%', borderRadius: 0 },
});
