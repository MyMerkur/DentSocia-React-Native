import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, Download, ShieldCheck } from 'lucide-react-native';
import { generatePDF } from 'react-native-html-to-pdf';
import NativeShare from 'react-native-share';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { ModalShell } from '../../../components/ModalShell';
import { useTheme } from '../../../store/useThemeStore';
import type { UserProfile } from '../../../services/profileApi';

export function ProfileCvModal({ visible, profile, onClose }: { visible: boolean; profile: UserProfile; onClose: () => void }) {
  const { colors } = useTheme();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const experience = profile.career.experience;
  async function shareCv() {
    setExporting(true);
    setExportError(null);
    try {
      const escapeHtml = (value: string) => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]!));
      const specialties = profile.showcase.specialties.map(tag => `<span class="tag">${escapeHtml(tag)}</span>`).join('');
      const jobs = experience.map(item => `<div class="job"><b>${escapeHtml(item.title)}</b><div>${escapeHtml(item.workplace)}</div><small>${item.startYear} – ${item.endYear ?? 'Devam ediyor'}</small></div>`).join('');
      const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:-apple-system,Arial,sans-serif;color:#14212b;padding:38px;font-size:12px;line-height:1.55}h1{font-size:28px;margin:0 0 4px}h2{font-size:15px;margin:26px 0 9px;border-bottom:1px solid #dce5eb;padding-bottom:7px}.title{color:#168bc1;font-size:14px;font-weight:600}.meta,.muted,small{color:#657682}.verified{color:#16815c;margin-top:12px}.tag{display:inline-block;background:#e8f5fb;color:#087eae;border-radius:10px;padding:5px 9px;margin:2px 4px 2px 0}.job{padding:9px 0;border-top:1px solid #e4eaee}.nameplate{background:#f4f9fb;padding:20px;border-radius:14px}</style></head><body><div class="nameplate"><h1>${escapeHtml(profile.showcase.displayName)}</h1><div class="title">${escapeHtml(profile.showcase.title)}</div><div class="meta">${escapeHtml([profile.showcase.workplace, profile.showcase.city].filter(Boolean).join(' · '))}</div>${profile.kycLevel > 0 ? '<div class="verified">✓ Doğrulanmış profil</div>' : ''}</div>${profile.showcase.bio ? `<h2>Hakkında</h2><div class="muted">${escapeHtml(profile.showcase.bio).replace(/\n/g, '<br>')}</div>` : ''}<h2>Uzmanlık alanları</h2>${specialties || '<span class="muted">Henüz eklenmedi</span>'}<h2>İş deneyimi</h2>${jobs || '<span class="muted">Henüz deneyim eklenmedi</span>'}${profile.career.experienceYears != null ? `<p class="muted">Toplam deneyim: ${profile.career.experienceYears} yıl</p>` : ''}<footer class="muted" style="margin-top:30px">DentSocia · Özgeçmiş</footer></body></html>`;
      const pdf = await generatePDF({ html, fileName: 'dentsocia-ozgecmis', directory: 'Documents', padding: 28 });
      const url = pdf.filePath.startsWith('file://') ? pdf.filePath : `file://${pdf.filePath}`;
      await NativeShare.open({ title: `${profile.showcase.displayName} · Özgeçmiş`, url, type: 'application/pdf', filename: 'dentsocia-ozgecmis.pdf', failOnCancel: false, saveToFiles: true });
    } catch {
      setExportError('PDF oluşturulamadı. Tekrar deneyebilirsin.');
    } finally {
      setExporting(false);
    }
  }

  return <ModalShell visible={visible} onClose={onClose}>
    <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.back}><ArrowLeft size={17} color={colors.accentBlue}/><Text style={[styles.backText,{color:colors.accentBlue}]}>Profilim</Text></TouchableOpacity>
    <Text style={[styles.kicker,{color:colors.textSecondary}]}>DENTSOCIA  /  ÖZGEÇMİŞ</Text>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.document,{backgroundColor:colors.surface,borderColor:colors.border}]}>
        <Text style={[styles.name,{color:colors.textPrimary}]}>{profile.showcase.displayName}</Text>
        <Text style={[styles.title,{color:colors.accentBlue}]}>{profile.showcase.title}</Text>
        <Text style={[styles.meta,{color:colors.textSecondary}]}>{[profile.showcase.workplace,profile.showcase.city].filter(Boolean).join(' · ')}</Text>
        {profile.kycLevel > 0 ? <View style={styles.verified}><ShieldCheck size={14} color={colors.success}/><Text style={[styles.verifiedText,{color:colors.success}]}>Doğrulanmış profil</Text></View> : null}
        {profile.showcase.bio ? <Section title="Hakkında" color={colors.textPrimary}><Text style={[styles.body,{color:colors.textSecondary}]}>{profile.showcase.bio}</Text></Section> : null}
        <Section title="Uzmanlık alanları" color={colors.textPrimary}><View style={styles.tags}>{profile.showcase.specialties.length ? profile.showcase.specialties.map(item=><Text key={item} style={[styles.tag,{backgroundColor:colors.iceBg,color:colors.accentBlue}]}>{item}</Text>) : <Text style={[styles.body,{color:colors.textSecondary}]}>Henüz eklenmedi</Text>}</View></Section>
        <Section title="İş deneyimi" color={colors.textPrimary}>{experience.length ? experience.map((item,index)=><View key={`${item.title}-${index}`} style={[styles.experience,{borderTopColor:colors.border}]}><Text style={[styles.experienceTitle,{color:colors.textPrimary}]}>{item.title}</Text><Text style={[styles.body,{color:colors.textSecondary}]}>{item.workplace}</Text><Text style={[styles.date,{color:colors.textTertiary}]}>{item.startYear} – {item.endYear ?? 'Devam ediyor'}</Text></View>) : <Text style={[styles.body,{color:colors.textSecondary}]}>Henüz deneyim eklenmedi</Text>}</Section>
      </View>
    </ScrollView>
    {exportError ? <Text style={{ color: colors.danger, fontSize: 11, marginTop: 6 }}>{exportError}</Text> : null}
    <TouchableOpacity accessibilityRole="button" disabled={exporting} onPress={shareCv} style={[styles.export,{backgroundColor:colors.accentBlue,opacity:exporting ? 0.65 : 1}]}><Download size={16} color={colors.surface}/><Text style={[styles.exportText,{color:colors.surface}]}>{exporting ? 'PDF hazırlanıyor…' : 'CV indir / paylaş'}</Text></TouchableOpacity>
  </ModalShell>;
}

function Section({ title, color, children }: { title: string; color: string; children: ReactNode }) {
  return <View style={styles.section}><Text style={[styles.sectionTitle,{color}]}>{title}</Text>{children}</View>;
}

const styles=StyleSheet.create({back:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',paddingVertical:8},backText:{fontFamily:fontFamilies.semibold,fontSize:12,marginLeft:4},kicker:{fontFamily:fontFamilies.semibold,fontSize:9,letterSpacing:1,marginTop:14},content:{paddingVertical:14},document:{borderWidth:1,borderRadius:18,padding:20},name:{fontFamily:fontFamilies.bold,fontSize:25,letterSpacing:-.5},title:{fontFamily:fontFamilies.semibold,fontSize:13,marginTop:4},meta:{fontFamily:fontFamilies.regular,fontSize:11,marginTop:5},verified:{flexDirection:'row',alignItems:'center',gap:5,marginTop:11},verifiedText:{fontFamily:fontFamilies.semibold,fontSize:10},section:{marginTop:22},sectionTitle:{fontFamily:fontFamilies.bold,fontSize:13,marginBottom:8},body:{fontFamily:fontFamilies.regular,fontSize:11,lineHeight:18},tags:{flexDirection:'row',flexWrap:'wrap',gap:6},tag:{fontFamily:fontFamilies.medium,fontSize:10,borderRadius:9,paddingHorizontal:9,paddingVertical:6},experience:{borderTopWidth:1,paddingTop:10,marginTop:7},experienceTitle:{fontFamily:fontFamilies.semibold,fontSize:11},date:{fontFamily:fontFamilies.regular,fontSize:9,marginTop:4},export:{height:46,borderRadius:13,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,marginTop:8},exportText:{fontFamily:fontFamilies.bold,fontSize:12}});
