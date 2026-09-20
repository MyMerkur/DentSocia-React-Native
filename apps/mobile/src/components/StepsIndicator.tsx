import { StyleSheet, Text, View } from 'react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { useTheme } from '../store/useThemeStore';
interface StepsIndicatorProps {
  steps: string[];
  activeIndex: number;
}
export function StepsIndicator({ steps, activeIndex }: StepsIndicatorProps) {
  const { colors } = useTheme();
  return (
    <View
      accessibilityLabel={`Adım ${activeIndex + 1}/${steps.length}: ${
        steps[activeIndex]
      }`}
      style={styles.container}
    >
      <View style={styles.labels}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>
          {steps[activeIndex]}
        </Text>
        <Text style={[styles.label, { color: colors.accentBlue }]}>
          {String(activeIndex + 1).padStart(2, '0')} /{' '}
          {String(steps.length).padStart(2, '0')}
        </Text>
      </View>
      <View style={styles.row}>
        {steps.map((step, i) => (
          <View
            key={step}
            style={[
              styles.line,
              {
                backgroundColor:
                  i <= activeIndex ? colors.accentBlue : colors.border,
              },
            ]}
          />
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  container: { marginBottom: 24 },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 11,
  },
  label: { fontFamily: fontFamilies.semibold, fontSize: 11 },
  row: { flexDirection: 'row', gap: 7 },
  line: { height: 3, flex: 1 },
});
