import { SafeAreaView } from 'react-native-safe-area-context';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { fontFamilies } from '@dentsocia/ui-tokens';
import {
  Briefcase,
  Building2,
  Check,
  GraduationCap,
  Users,
  UserRound,
} from 'lucide-react-native';
import {
  AuthButton as Button,
  AuthInput as Input,
  AuthHero,
  AuthHeading,
  authStyles,
  useAuthColors,
} from '../components/AuthDesign';
import { login, register } from '../../../services/authApi';
import { useAuthStore } from '../../../store/useAuthStore';
import {
  ROLE_LABELS,
  CANDIDATE_ROLE_LIST,
  EMPLOYER_ROLE_LIST,
  type UserRole,
} from '../roleLabels';

type Mode = 'login' | 'registerRole' | 'registerCredentials';

const PASSWORD_HINT =
  'En az 8 karakter; en az bir büyük harf, bir küçük harf ve bir rakam içermeli';

export function LoginScreen() {
  const colors = useAuthColors();
  const setSession = useAuthStore(state => state.setSession);

  const [mode, setMode] = useState<Mode>('login');
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function resetToLogin() {
    setMode('login');
    setSelectedRole(null);
    setPasswordConfirm('');
    setError(null);
  }

  async function handleLogin() {
    setLoading(true);
    setError(null);
    try {
      const result = await login(email, password);
      setSession(result);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Giriş başarısız'));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    if (!selectedRole) {
      return;
    }
    if (password !== passwordConfirm) {
      setError('Şifreler eşleşmiyor');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await register(email, password, selectedRole);
      setSession(result);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Kayıt başarısız'));
    } finally {
      setLoading(false);
    }
  }

  const roleList = [...CANDIDATE_ROLE_LIST, ...EMPLOYER_ROLE_LIST];
  const roleIcons = {
    hekim: UserRound,
    asistan: Users,
    teknisyen: GraduationCap,
    klinik: Building2,
    firma: Briefcase,
    dernek: Users,
  };
  const roleDescriptions = {
    hekim: 'Meslektaşlarınla buluş',
    asistan: 'Ekibinle bağlantı kur',
    teknisyen: 'Uzmanlığını paylaş',
    klinik: 'Ekibini büyüt',
    firma: 'Sektörle buluş',
    dernek: 'Topluluğunu birleştir',
  };
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          style={{ backgroundColor: colors.background }}
          contentContainerStyle={authStyles.page}
        >
          {mode === 'login' ? <AuthHero /> : null}
          <View style={authStyles.body}>
            {mode === 'login' ? (
              <>
                <Text
                  accessibilityRole="header"
                  style={[authStyles.title, { color: colors.text }]}
                >
                  Yeniden merhaba.
                </Text>
                <Input
                  placeholder="E-posta"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Input
                  placeholder="Şifre"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
                {error ? (
                  <Text
                    accessibilityRole="alert"
                    style={{ color: colors.danger }}
                  >
                    {error}
                  </Text>
                ) : null}
                <Button
                  label="Giriş yap →"
                  fullWidth
                  loading={loading}
                  onPress={handleLogin}
                />
                <Text style={[styles.divider, { color: colors.muted }]}>
                  DentSocia’da yeni misin?
                </Text>
                <Button
                  label="Aramıza katıl"
                  variant="secondary"
                  onPress={() => {
                    setError(null);
                    setMode('registerRole');
                  }}
                />
              </>
            ) : null}
            {mode === 'registerRole' ? (
              <>
                <AuthHeading
                  title="Senin için bir yer var."
                  subtitle="Seni tanıyarak başlayalım. Nasıl katılıyorsun?"
                />
                <Text style={[authStyles.stepLabel, { color: colors.muted }]}>
                  Hesap türün · 01 / 02
                </Text>
                <View
                  accessibilityLabel="Kayıt, adım 1 / 2"
                  style={authStyles.steps}
                >
                  <View style={authStyles.step} />
                  <View
                    style={[
                      authStyles.step,
                      { backgroundColor: colors.border },
                    ]}
                  />
                </View>
                <View style={styles.roles}>
                  {roleList.map(role => {
                    const selected = selectedRole === role;
                    const Icon = roleIcons[role];
                    return (
                      <TouchableOpacity
                        key={role}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: selected }}
                        accessibilityLabel={ROLE_LABELS[role]}
                        onPress={() => setSelectedRole(role)}
                        style={[
                          styles.role,
                          {
                            backgroundColor: selected
                              ? colors.tint
                              : colors.background,
                            borderColor: selected ? colors.blue : colors.border,
                          },
                        ]}
                      >
                        <View style={styles.roleTop}>
                          <Icon
                            size={23}
                            color={selected ? colors.blue : colors.muted}
                          />
                          <View
                            style={[
                              styles.choice,
                              {
                                borderColor: selected
                                  ? colors.blue
                                  : colors.border,
                                backgroundColor: selected
                                  ? colors.blue
                                  : colors.background,
                              },
                            ]}
                          >
                            {selected ? (
                              <Check size={12} color={colors.background} />
                            ) : null}
                          </View>
                        </View>
                        <Text
                          style={[styles.roleTitle, { color: colors.text }]}
                        >
                          {ROLE_LABELS[role]}
                        </Text>
                        <Text style={[styles.roleSub, { color: colors.muted }]}>
                          {roleDescriptions[role]}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <Button
                  label="Devam et →"
                  fullWidth
                  disabled={!selectedRole}
                  onPress={() => setMode('registerCredentials')}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={resetToLogin}
                >
                  <Text style={[authStyles.link, { color: colors.blue }]}>
                    Zaten üye misin? Giriş yap
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
            {mode === 'registerCredentials' && selectedRole ? (
              <>
                <AuthHeading
                  title="İyi ki geliyorsun."
                  subtitle="Mesleki çevrenle arandaki ilk adım."
                />
                <Text style={[authStyles.stepLabel, { color: colors.muted }]}>
                  Hesap bilgileri · {ROLE_LABELS[selectedRole]} · 02 / 02
                </Text>
                <View
                  accessibilityLabel="Kayıt, adım 2 / 2"
                  style={authStyles.steps}
                >
                  <View style={authStyles.step} />
                  <View style={authStyles.step} />
                </View>
                <Input
                  placeholder="E-posta"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Input
                  placeholder="Şifre"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                />
                <Input
                  placeholder="Şifre (tekrar)"
                  secureTextEntry
                  value={passwordConfirm}
                  onChangeText={setPasswordConfirm}
                  hint={PASSWORD_HINT}
                />
                {error ? (
                  <Text
                    accessibilityRole="alert"
                    style={{ color: colors.danger }}
                  >
                    {error}
                  </Text>
                ) : null}
                <Button
                  label="Hesap oluştur →"
                  fullWidth
                  loading={loading}
                  onPress={handleRegister}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => {
                    setError(null);
                    setMode('registerRole');
                  }}
                >
                  <Text style={[authStyles.link, { color: colors.blue }]}>
                    Hesap türünü değiştir
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create({
  flex: { flex: 1 },
  divider: { textAlign: 'center', fontSize: 11, marginTop: 24 },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  role: {
    width: '48%',
    flexGrow: 1,
    padding: 14,
    borderWidth: 1.5,
    borderRadius: 13,
    minHeight: 118,
  },
  roleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  choice: {
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roleTitle: { fontFamily: fontFamilies.bold, fontSize: 12 },
  roleSub: { fontSize: 10, marginTop: 6, lineHeight: 17 },
});
