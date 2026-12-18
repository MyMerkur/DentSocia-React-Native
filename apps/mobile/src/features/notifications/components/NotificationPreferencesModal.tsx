import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { ChevronLeft, BellRing } from 'lucide-react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { ModalShell } from '../../../components/ModalShell';
import { useTheme } from '../../../store/useThemeStore';
import { getNotificationPreferences, updateNotificationPreferences, type NotificationPreferences } from '../../../services/notificationApi';

type PreferenceKey = keyof NotificationPreferences;
const PREFERENCES: { key: PreferenceKey; title: string; subtitle: string }[] = [
  { key: 'applications', title: 'Başvuru ve ilanlar', subtitle: 'Yeni başvurular, durum değişiklikleri ve ilan eşleşmeleri' },
  { key: 'messages', title: 'Mesajlar', subtitle: 'Yeni mesajlar ve sohbet güncellemeleri' },
  { key: 'matches', title: 'Eşleşmeler', subtitle: 'Yeni aday ve pozisyon eşleşmeleri' },
  { key: 'references', title: 'Referanslar', subtitle: 'Referans istekleri ve profil referansları' },
  { key: 'verification', title: 'Doğrulama', subtitle: 'Kimlik ve işe giriş doğrulama durumları' },
  { key: 'community', title: 'Topluluk ve etkinlikler', subtitle: 'Kurslar, etkinlikler ve topluluk güncellemeleri' },
];

export function NotificationPreferencesModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [loading, setLoading] = useState(false);
  const [savingKey, setSavingKey] = useState<PreferenceKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    getNotificationPreferences().then(setPreferences).catch(err => setError(getApiErrorMessage(err, 'Bildirim tercihleri yüklenemedi'))).finally(() => setLoading(false));
  }, [visible]);

  async function toggle(key: PreferenceKey, value: boolean) {
    if (!preferences) return;
    const previous = preferences;
    setPreferences({ ...previous, [key]: value });
    setSavingKey(key);
    setError(null);
    try { setPreferences(await updateNotificationPreferences({ [key]: value })); }
    catch (err) { setPreferences(previous); setError(getApiErrorMessage(err, 'Tercih kaydedilemedi')); }
    finally { setSavingKey(null); }
  }

  return (
    <ModalShell visible={visible} onClose={onClose}>
      <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.back}><ChevronLeft size={17} color={colors.accentBlue}/><Text style={[styles.backText,{color:colors.accentBlue}]}>Ayarlar</Text></TouchableOpacity>
      <Text style={[styles.kicker,{color:colors.textSecondary}]}>TERCİHLER</Text>
      <View style={styles.titleRow}><View style={[styles.iconBox,{backgroundColor:colors.iceBg}]}><BellRing size={20} color={colors.accentBlue}/></View><Text style={[styles.title,{color:colors.textPrimary}]}>Bildirim ayarları</Text></View>
      <Text style={[styles.intro,{color:colors.textSecondary}]}>Push ve e-posta ile almak istediğin konu başlıklarını seç. Uygulama içi bildirimlerin listede kalmaya devam eder.</Text>
      {error ? <Text style={[styles.error,{color:colors.danger}]}>{error}</Text> : null}
      {loading || !preferences ? <ActivityIndicator color={colors.accentBlue} style={styles.loader}/> : PREFERENCES.map(item => (
        <View key={item.key} style={[styles.row,{backgroundColor:colors.surface,borderColor:colors.border}]}>
          <View style={styles.copy}><Text style={[styles.rowTitle,{color:colors.textPrimary}]}>{item.title}</Text><Text style={[styles.subtitle,{color:colors.textSecondary}]}>{item.subtitle}</Text></View>
          {savingKey === item.key ? <ActivityIndicator color={colors.accentBlue}/> : <Switch value={preferences[item.key]} onValueChange={value=>toggle(item.key,value)} trackColor={{false:colors.surfaceTertiary,true:colors.accentBlue}} thumbColor={colors.surface} />}
        </View>
      ))}
    </ModalShell>
  );
}

const styles=StyleSheet.create({back:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',paddingVertical:8},backText:{fontFamily:fontFamilies.semibold,fontSize:12},kicker:{fontFamily:fontFamilies.semibold,fontSize:9,letterSpacing:1,marginTop:18},titleRow:{flexDirection:'row',alignItems:'center',gap:11,marginTop:8},iconBox:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},title:{fontFamily:fontFamilies.bold,fontSize:24,letterSpacing:-.6},intro:{fontFamily:fontFamilies.regular,fontSize:12,lineHeight:19,marginTop:9,marginBottom:17},row:{minHeight:70,borderWidth:1,borderRadius:14,paddingHorizontal:13,paddingVertical:11,flexDirection:'row',alignItems:'center',gap:10,marginBottom:8},copy:{flex:1},rowTitle:{fontFamily:fontFamilies.semibold,fontSize:12},subtitle:{fontFamily:fontFamilies.regular,fontSize:10,lineHeight:15,marginTop:3},loader:{marginTop:30},error:{fontFamily:fontFamilies.regular,fontSize:11,marginBottom:8}});
