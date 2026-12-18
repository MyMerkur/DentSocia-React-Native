import { useEffect, useRef, useState, type ComponentProps } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SvgXml } from 'react-native-svg';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import type { Button } from '../../../components/Button';
import type { Input } from '../../../components/Input';
import { brandLockup, brandMark } from './brandSvg';

export function useAuthColors() {
  const { scheme } = useTheme();
  return scheme === 'dark'
    ? {
        background: '#0c0b12',
        text: '#f5f3fa',
        muted: '#b3afbf',
        field: '#17151f',
        border: '#363342',
        tint: '#25263d',
        blue: '#8298ff',
        danger: '#ff9b9b',
      }
    : {
        background: '#f5f5fa',
        text: '#171624',
        muted: '#696878',
        field: '#ffffff',
        border: '#e5e3ed',
        tint: '#eef0fb',
        blue: '#263fad',
        danger: '#b43d3d',
      };
}
export function AuthLogo({ white = false }: { white?: boolean }) {
  const c = useAuthColors();
  return (
    <View accessible accessibilityLabel="DentSocia">
      <SvgXml
        xml={brandLockup}
        width={149}
        height={25}
        color={white ? '#ffffff' : c.text}
      />
    </View>
  );
}
export function AuthHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  const c = useAuthColors();
  return (
    <View style={s.heading}>
      <AuthLogo />
      <Text accessibilityRole="header" style={[s.title, { color: c.text }]}>
        {title}
      </Text>
      <Text style={[s.subtitle, { color: c.muted }]}>{subtitle}</Text>
    </View>
  );
}
export function AuthHero() {
  const progress = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    let mounted = true;
    const update = (reduce: boolean) => {
      progress.stopAnimation();
      if (reduce) {
        progress.setValue(1);
        return;
      }
      progress.setValue(0);
      Animated.timing(progress, {
        toValue: 1,
        duration: 4500,
        useNativeDriver: true,
      }).start();
    };
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (mounted) update(value);
      })
      .catch(() => {});
    const listener = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      update,
    );
    return () => {
      mounted = false;
      listener.remove();
      progress.stopAnimation();
    };
  }, [progress]);
  return (
    <View style={s.hero}>
      <Animated.View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[
          s.art,
          {
            opacity: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [0.03, 0.13],
            }),
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [16, 0],
                }),
              },
              {
                rotate: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['-30deg', '-14deg'],
                }),
              },
            ],
          },
        ]}
      >
        <SvgXml xml={brandMark} width={330} height={330} color="#ffffff" />
      </Animated.View>
      <AuthLogo white />
      <Text style={s.kicker}>MESLEĞİNİN BULUŞMA NOKTASI</Text>
      <Text accessibilityRole="header" style={s.heroTitle}>
        Birlikte daha{'\n'}iyi bir meslek hayatı.
      </Text>
      <Text style={s.heroCopy}>
        Deneyimini paylaş. Meslektaşlarınla tanış.{'\n'}Kariyerinin bir sonraki
        adımını bul.
      </Text>
      <Text style={s.topics}>Meslektaşlar · Fırsatlar · Gelişim</Text>
    </View>
  );
}
export function AuthButton({
  label,
  onPress,
  disabled,
  loading,
  variant,
  style,
}: ComponentProps<typeof Button>) {
  const c = useAuthColors();
  const secondary = variant === 'secondary' || variant === 'ghost';
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: secondary ? c.background : c.blue,
          borderColor: secondary ? c.border : c.blue,
          opacity: inactive ? 0.5 : 1,
          transform: [{ translateY: pressed ? 2 : 0 }],
          borderBottomWidth: pressed ? 1 : 3,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={secondary ? c.blue : '#fff'} />
      ) : (
        <Text
          style={[s.buttonText, secondary ? { color: c.blue } : s.whiteText]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export function AuthInput({
  label,
  hint,
  error,
  style,
  onFocus,
  onBlur,
  ...props
}: ComponentProps<typeof Input>) {
  const c = useAuthColors();
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.inputWrap}>
      <Text style={[s.label, { color: c.text }]}>
        {label || props.placeholder}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={
          props.accessibilityLabel || label || props.placeholder
        }
        placeholderTextColor={c.muted}
        onFocus={e => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={e => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          s.input,
          {
            backgroundColor: c.field,
            color: c.text,
            borderColor: error ? c.danger : focused ? c.blue : c.border,
          },
          style,
        ]}
      />
      {error || hint ? (
        <Text
          accessibilityRole={error ? 'alert' : undefined}
          style={[s.hint, { color: error ? c.danger : c.muted }]}
        >
          {error || hint}
        </Text>
      ) : null}
    </View>
  );
}
export const authStyles = StyleSheet.create({
  page: { flexGrow: 1 },
  body: { padding: 24, gap: 8 },
  stepLabel: {
    fontFamily: fontFamilies.semibold,
    fontSize: 11,
    marginBottom: 10,
  },
  steps: { flexDirection: 'row', gap: 7, marginBottom: 24 },
  step: { height: 3, flex: 1, backgroundColor: '#263fad', borderRadius: 3 },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 24,
    textAlign: 'center',
    marginBottom: 16,
  },
  link: {
    textAlign: 'center',
    fontFamily: fontFamilies.semibold,
    fontSize: 12,
    paddingVertical: 16,
  },
});
const s = StyleSheet.create({
  whiteText: { color: '#ffffff' },
  heading: { alignItems: 'center', marginTop: 12, marginBottom: 28 },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 27,
    lineHeight: 35,
    letterSpacing: -0.8,
    textAlign: 'center',
    marginTop: 28,
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 300,
  },
  hero: { backgroundColor: '#263fad', padding: 24, overflow: 'hidden' },
  art: { position: 'absolute', right: -116, top: -56 },
  kicker: {
    fontFamily: fontFamilies.bold,
    fontSize: 9,
    letterSpacing: 1.5,
    color: '#c0d1ff',
    marginTop: 38,
  },
  heroTitle: {
    fontFamily: fontFamilies.bold,
    fontSize: 29,
    lineHeight: 37,
    letterSpacing: -1,
    color: '#fff',
    marginVertical: 12,
  },
  heroCopy: { color: '#e1e9ff', fontSize: 12, lineHeight: 22 },
  topics: { color: '#c7d5ff', fontSize: 10, marginTop: 24 },
  button: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 11,
    paddingVertical: 13,
    paddingHorizontal: 16,
    marginTop: 12,
  },
  buttonText: { fontFamily: fontFamilies.bold, fontSize: 13 },
  inputWrap: { marginBottom: 16, gap: 7 },
  label: { fontFamily: fontFamilies.semibold, fontSize: 11 },
  input: {
    minHeight: 49,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
  },
  hint: { fontSize: 11, lineHeight: 17 },
});
