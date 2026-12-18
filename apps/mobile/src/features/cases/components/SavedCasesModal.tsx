import { useEffect, useState } from 'react';
import { FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Bookmark, BriefcaseBusiness, ChevronLeft, FileText, Trash2 } from 'lucide-react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { ModalShell } from '../../../components/ModalShell';
import { EmptyState } from '../../../components/EmptyState';
import { useTheme } from '../../../store/useThemeStore';
import { getSavedCases, unsaveCase, type CaseItem } from '../../../services/caseApi';
import { getSavedJobs, unsaveJob, type JobItem } from '../../../services/jobApi';
import { getSavedAnnouncements, unsaveAnnouncement, type AnnouncementItem } from '../../../services/announcementApi';

export function SavedCasesModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const [cases, setCases] = useState<CaseItem[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [activeTab, setActiveTab] = useState<'cases' | 'posts' | 'jobs'>('cases');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLoading(true);
    setError(null);
    setActiveTab('cases');
    Promise.all([
      getSavedCases().then(setCases),
      getSavedJobs().then(setJobs).catch(() => setJobs([])),
      getSavedAnnouncements().then(setAnnouncements).catch(() => setAnnouncements([])),
    ]).catch(err => setError(getApiErrorMessage(err, 'Kaydedilenler yüklenemedi'))).finally(() => setLoading(false));
  }, [visible]);

  async function remove(id: string) {
    try {
      await unsaveCase(id);
      setCases(current => current.filter(item => item.id !== id));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Vaka kaydedilenlerden çıkarılamadı'));
    }
  }
  async function removeJob(id: string) {
    try { await unsaveJob(id); setJobs(current => current.filter(item => item.id !== id)); }
    catch (err) { setError(getApiErrorMessage(err, 'İlan kaydedilenlerden çıkarılamadı')); }
  }
  async function removeAnnouncement(id: string) {
    try { await unsaveAnnouncement(id); setAnnouncements(current => current.filter(item => item.id !== id)); }
    catch (err) { setError(getApiErrorMessage(err, 'Yazı kaydedilenlerden çıkarılamadı')); }
  }

  return (
    <ModalShell visible={visible} onClose={onClose}>
      <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.back}><ChevronLeft size={17} color={colors.accentBlue}/><Text style={[styles.backText,{color:colors.accentBlue}]}>Geri</Text></TouchableOpacity>
      <Text style={[styles.kicker,{color:colors.textSecondary}]}>KİŞİSEL LİSTEN</Text>
      <View style={styles.titleRow}><Text style={[styles.title,{color:colors.textPrimary}]}>Kaydedilenler</Text><Text style={[styles.count,{color:colors.textSecondary}]}>{activeTab === 'cases' ? cases.length : activeTab === 'jobs' ? jobs.length : announcements.length}</Text></View>
      <View style={[styles.tabs,{backgroundColor:colors.surfaceElevated}]}>
        {([['cases', `Vakalar ${cases.length}`], ['posts', `Yazılar ${announcements.length}`], ['jobs', `İlanlar ${jobs.length}`]] as const).map(([key,label])=><TouchableOpacity key={key} accessibilityRole="tab" accessibilityState={{selected:activeTab===key}} onPress={()=>setActiveTab(key)} style={[styles.activeTab,activeTab===key&&{backgroundColor:colors.surface}]}><Text style={[styles.activeTabText,{color:activeTab===key?colors.accentBlue:colors.textSecondary}]}>{label}</Text></TouchableOpacity>)}
      </View>
      {error ? <Text style={[styles.error,{color:colors.danger}]}>{error}</Text> : null}
      {loading ? <Text style={[styles.empty,{color:colors.textSecondary}]}>Kaydedilenler yükleniyor…</Text> : activeTab === 'cases' ? cases.length === 0 ? <EmptyState icon={Bookmark} title="Henüz kayıtlı vaka yok" description="Akışta saklamak istediğin vakalara yer işareti ekle."/> : (
        <FlatList data={cases} numColumns={2} keyExtractor={item=>item.id} columnWrapperStyle={styles.gridRow} contentContainerStyle={styles.grid} renderItem={({item})=> (
          <View style={[styles.card,{backgroundColor:colors.surface,borderColor:colors.border}]}>
            {item.images[0] ? <Image source={{uri:item.images[0].url}} style={styles.image}/> : <View style={[styles.image,{backgroundColor:colors.surfaceElevated}]}/>}
            <Text numberOfLines={2} style={[styles.cardTitle,{color:colors.textPrimary}]}>{item.title}</Text>
            <Text numberOfLines={1} style={[styles.author,{color:colors.textSecondary}]}>{item.author.displayName}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Kaydedilenlerden çıkar" onPress={()=>remove(item.id)} style={styles.remove}><Trash2 size={15} color={colors.danger}/></TouchableOpacity>
          </View>
        )}/>
      ) : activeTab === 'jobs' ? jobs.length === 0 ? <EmptyState icon={BriefcaseBusiness} title="Henüz kayıtlı ilan yok" description="İlan listesindeki yer işaretini kullanarak ilanları kaydet."/> : <FlatList data={jobs} numColumns={2} keyExtractor={item=>item.id} columnWrapperStyle={styles.gridRow} contentContainerStyle={styles.grid} renderItem={({item})=><View style={[styles.card,{backgroundColor:colors.surface,borderColor:colors.border}]}><View style={[styles.jobArt,{backgroundColor:colors.iceBg}]}><BriefcaseBusiness size={26} color={colors.accentBlue}/></View><Text numberOfLines={2} style={[styles.cardTitle,{color:colors.textPrimary}]}>{item.title}</Text><Text numberOfLines={1} style={[styles.author,{color:colors.textSecondary}]}>{item.employer.displayName}</Text><Text numberOfLines={1} style={[styles.author,{color:colors.textSecondary}]}>{item.location}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Kaydedilenlerden çıkar" onPress={()=>removeJob(item.id)} style={styles.remove}><Trash2 size={15} color={colors.danger}/></TouchableOpacity></View>}/> : announcements.length === 0 ? <EmptyState icon={FileText} title="Henüz kayıtlı yazı yok" description="Duyurulardaki yer işaretini kullanarak yazıları kaydet."/> : <FlatList data={announcements} keyExtractor={item=>item.id} contentContainerStyle={styles.grid} renderItem={({item})=><View style={[styles.announcementCard,{backgroundColor:colors.surface,borderColor:colors.border}]}><Text style={[styles.cardTitle,{color:colors.textPrimary}]}>{item.title}</Text><Text numberOfLines={3} style={[styles.announcementBody,{color:colors.textSecondary}]}>{item.body}</Text><Text style={[styles.author,{color:colors.textTertiary}]}>{new Date(item.createdAt).toLocaleDateString('tr-TR')}</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Kaydedilenlerden çıkar" onPress={()=>removeAnnouncement(item.id)} style={styles.remove}><Trash2 size={15} color={colors.danger}/></TouchableOpacity></View>}/>}
    </ModalShell>
  );
}

const styles=StyleSheet.create({
  back:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',paddingVertical:8},backText:{fontFamily:fontFamilies.semibold,fontSize:12},
  kicker:{fontFamily:fontFamilies.semibold,fontSize:9,letterSpacing:1,marginTop:18},titleRow:{flexDirection:'row',alignItems:'center',gap:9,marginTop:6,marginBottom:15},title:{fontFamily:fontFamilies.bold,fontSize:26,letterSpacing:-.6},count:{fontFamily:fontFamilies.semibold,fontSize:11},
  tabs:{padding:4,borderRadius:13,alignSelf:'flex-start',marginBottom:14},activeTab:{paddingHorizontal:18,paddingVertical:9,borderRadius:10},activeTabText:{fontFamily:fontFamilies.semibold,fontSize:11},
  grid:{paddingBottom:30},gridRow:{justifyContent:'space-between'},card:{width:'48.5%',borderWidth:1,borderRadius:15,overflow:'hidden',marginBottom:11,paddingBottom:12},image:{width:'100%',height:138},cardTitle:{fontFamily:fontFamilies.bold,fontSize:12,lineHeight:17,marginHorizontal:10,marginTop:9,minHeight:34},author:{fontFamily:fontFamilies.regular,fontSize:10,marginHorizontal:10,marginTop:4},remove:{position:'absolute',top:8,right:8,width:29,height:29,borderRadius:10,backgroundColor:'rgba(255,255,255,.92)',alignItems:'center',justifyContent:'center'},empty:{fontFamily:fontFamilies.regular,fontSize:12,padding:20},error:{fontFamily:fontFamilies.regular,fontSize:12,marginBottom:10},
  jobArt:{width:'100%',height:138,alignItems:'center',justifyContent:'center'},
  announcementCard:{borderWidth:1,borderRadius:15,padding:13,paddingRight:48,marginBottom:10},announcementBody:{fontFamily:fontFamilies.regular,fontSize:11,lineHeight:17,marginHorizontal:10,marginTop:8},
});
