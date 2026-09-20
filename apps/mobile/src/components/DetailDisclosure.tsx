import { useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { useTheme } from '../store/useThemeStore';
import { ModalShell } from './ModalShell';

interface Props {
  screenId: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  summary?: ReactNode;
  error?: string | null;
}
/** A presentation-only boundary: the owning feature keeps all data and handlers. */
export function DetailDisclosure({
  screenId,
  title,
  subtitle,
  children,
  summary,
  error,
}: Props) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={title}
        testID={`open-${screenId}`}
        onPress={() => setOpen(true)}
        style={[styles.entry, { borderBottomColor: colors.border }]}
      >
        <View style={styles.text}>
          <Text style={[styles.entryTitle, { color: colors.textPrimary }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          ) : null}
          {summary}
        </View>
        <ChevronRight size={19} color={colors.accentBlue} />
      </TouchableOpacity>
      <ModalShell visible={open} onClose={() => setOpen(false)}>
        <View testID={`screen-${screenId}`} style={styles.page}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Geri"
            onPress={() => setOpen(false)}
            style={styles.back}
          >
            <ArrowLeft size={21} color={colors.accentBlue} />
            <Text style={[styles.backText, { color: colors.accentBlue }]}>
              Geri
            </Text>
          </TouchableOpacity>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.textPrimary }]}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text style={[styles.lead, { color: colors.textSecondary }]}>
                {subtitle}
              </Text>
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={{ color: colors.danger }}>
                {error}
              </Text>
            ) : null}
            {children}
          </ScrollView>
        </View>
      </ModalShell>
    </>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1 },
  entry: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingVertical: 19,
    borderBottomWidth: 1,
  },
  text: { flex: 1 },
  entryTitle: { fontFamily: fontFamilies.bold, fontSize: 14, lineHeight: 21 },
  subtitle: { fontSize: 11, lineHeight: 19, marginTop: 5 },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    marginBottom: 8,
  },
  backText: { fontFamily: fontFamilies.semibold, fontSize: 12 },
  content: { paddingVertical: 12, paddingBottom: 32 },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 25,
    lineHeight: 34,
    letterSpacing: -0.6,
    marginBottom: 12,
  },
  lead: { fontSize: 13, lineHeight: 22, marginBottom: 24 },
});
