import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Star } from 'lucide-react-native';
import { ModalShell } from '../../../components/ModalShell';
import { Input } from '../../../components/Input';
import { Button } from '../../../components/Button';
import { useTheme } from '../../../store/useThemeStore';

export function EmploymentReviewModal({visible,jobTitle,onClose,onSubmit,loading}:{visible:boolean;jobTitle:string;onClose:()=>void;onSubmit:(rating:number,comment:string)=>Promise<void>;loading:boolean}) {
  const {colors}=useTheme();
  const [rating,setRating]=useState(0);
  const [comment,setComment]=useState('');
  async function submit(){if(!rating)return;await onSubmit(rating,comment.trim());setRating(0);setComment('');}
  return <ModalShell visible={visible} onClose={onClose}>
    <TouchableOpacity accessibilityRole="button" onPress={onClose} style={styles.back}><Text style={[styles.backText,{color:colors.accentBlue}]}>← Başvurularım</Text></TouchableOpacity>
    <Text style={[styles.kicker,{color:colors.textSecondary}]}>İŞ DENEYİMİ</Text>
    <Text style={[styles.title,{color:colors.textPrimary}]}>İşe giriş yorumun</Text>
    <Text style={[styles.copy,{color:colors.textSecondary}]}>{jobTitle} deneyimini değerlendir. Yorumun yayınlanmadan önce incelenecek.</Text>
    <Text style={[styles.label,{color:colors.textPrimary}]}>Deneyimini puanla</Text>
    <View style={styles.stars}>{[1,2,3,4,5].map(value=><TouchableOpacity key={value} accessibilityRole="button" accessibilityLabel={`${value} yıldız`} onPress={()=>setRating(value)}><Star size={30} color={value<=rating?colors.accentBlue:colors.border} fill={value<=rating?colors.accentBlue:'transparent'}/></TouchableOpacity>)}</View>
    <Input label="Yorumun" placeholder="Çalışma deneyimini paylaş" value={comment} onChangeText={setComment} multiline style={styles.comment}/>
    <Button label="İncelemeye gönder" fullWidth disabled={!rating} loading={loading} onPress={submit}/>
  </ModalShell>;
}
const styles=StyleSheet.create({back:{paddingVertical:8,alignSelf:'flex-start'},backText:{fontFamily:'Manrope-Bold',fontSize:12},kicker:{fontFamily:'Manrope-Bold',fontSize:9,letterSpacing:1,marginTop:16},title:{fontFamily:'Manrope-Bold',fontSize:24,letterSpacing:-.5,marginTop:7},copy:{fontFamily:'Manrope-Regular',fontSize:12,lineHeight:19,marginTop:6,marginBottom:20},label:{fontFamily:'Manrope-Bold',fontSize:12},stars:{flexDirection:'row',gap:10,marginVertical:12},comment:{minHeight:110,marginBottom:14}});
