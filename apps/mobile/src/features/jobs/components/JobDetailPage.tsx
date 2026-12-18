import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { fontFamilies } from '@dentsocia/ui-tokens';
import { useTheme } from '../../../store/useThemeStore';
import type { JobItem } from '../../../services/jobApi';
import { Button } from '../../../components/Button';
import { Badge } from '../../../components/Badge';
interface Props {
  job: JobItem;
  applied: boolean;
  onApply: () => void;
  onEmployer: () => void;
}
export function JobDetailPage({ job, applied, onApply, onEmployer }: Props) {
  const { colors } = useTheme();
  const rows = [
    ['Pozisyon', job.position],
    ['Branş', job.branch],
    ['Çalışma tipi', job.workType],
    ['Günler', job.workDays.join(', ')],
    [
      'Saatler',
      [job.workHoursStart, job.workHoursEnd].filter(Boolean).join('–'),
    ],
    ['Deneyim', job.experienceLevel],
    ['Ödeme modeli', job.paymentModel],
    [
      'Sigorta',
      job.hasSgk === null
        ? 'Belirtilmemiş'
        : job.hasSgk
        ? 'SGK var'
        : 'SGK yok',
    ],
    [
      'Prim',
      job.premiumPercentage === null
        ? 'Belirtilmemiş'
        : `%${job.premiumPercentage}`,
    ],
    [
      'Ünit / hekim',
      `${job.unitCount ?? '—'} / ${job.employeeDentistCount ?? '—'}`,
    ],
  ];
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.orgPill,{backgroundColor:colors.iceBg}]}><Text style={[styles.orgText,{color:colors.accentBlue}]}>{job.employer.displayName}</Text></View>
      <Text style={[styles.employer, { color: colors.textSecondary }]}>
        {job.location}
      </Text>
      <Text style={[styles.title, { color: colors.textPrimary }]}>
        {job.title}
      </Text>
      <Text style={[styles.salary, { color: colors.textPrimary }]}>
        {job.salaryMin !== null && job.salaryMax !== null
          ? `₺${job.salaryMin.toLocaleString(
              'tr-TR',
            )}–${job.salaryMax.toLocaleString('tr-TR')}`
          : 'Maaş belirtilmemiş'}
      </Text>
      {job.salaryType ? (
        <Text style={[styles.meta, { color: colors.textSecondary }]}>
          {job.salaryType}
        </Text>
      ) : null}
      {job.isTransparent ? <Badge label="Şeffaf ilan" variant="blue" /> : null}
      <View style={styles.rows}>
        {rows.map(([key, value]) => (
          <View
            key={key}
            style={[styles.row, { borderBottomColor: colors.border }]}
          >
            <Text style={[styles.key, { color: colors.textSecondary }]}>
              {key}
            </Text>
            <Text style={[styles.value, { color: colors.textPrimary }]}>
              {value || 'Belirtilmemiş'}
            </Text>
          </View>
        ))}
      </View>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>
        İş tanımı
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        {job.description}
      </Text>
      <Text style={[styles.heading, { color: colors.textPrimary }]}>
        Yetkinlikler
      </Text>
      <View style={styles.tags}>
        {job.specialties.map(tag => (
          <Badge key={tag} label={tag} />
        ))}
      </View>
      {job.clinicAmenities.length ? (
        <>
          <Text style={[styles.heading, { color: colors.textPrimary }]}>
            Klinik olanakları
          </Text>
          <View style={styles.tags}>
            {job.clinicAmenities.map(tag => (
              <Badge key={tag} label={tag} />
            ))}
          </View>
        </>
      ) : null}
      <Button
        label={applied ? 'Başvuruldu' : 'Başvur'}
        disabled={applied}
        onPress={onApply}
        fullWidth
        style={styles.cta}
      />
      <Button
        label="Kurum profili"
        variant="secondary"
        onPress={onEmployer}
        fullWidth
        style={styles.cta}
      />
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  orgPill: { alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, marginTop: 10 },
  orgText: { fontFamily: fontFamilies.semibold, fontSize: 11 },
    content: { paddingBottom: 30, paddingHorizontal: 2 },
  employer: { fontSize: 12, lineHeight: 20, marginTop: 12 },
  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 27,
    lineHeight: 35,
    marginVertical: 14,
  },
  salary: {
    fontFamily: fontFamilies.bold,
    fontSize: 23,
    lineHeight: 31,
    marginBottom: 6,
  },
  meta: { fontSize: 11, marginBottom: 10 },
  rows: { marginTop: 20, backgroundColor: 'transparent' },
  row: {
    flexDirection: 'row',
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 15,
  },
  key: { fontSize: 12, flex: 1 },
  value: {
    fontFamily: fontFamilies.semibold,
    fontSize: 12,
    flex: 1,
    lineHeight: 19,
    textAlign: 'right',
  },
  heading: {
    fontFamily: fontFamilies.bold,
    fontSize: 17,
    marginTop: 24,
    marginBottom: 12,
  },
  body: { fontSize: 13, lineHeight: 23 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  cta: { marginTop: 16 },
});
