import { DetailDisclosure } from '../../../components/DetailDisclosure';
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { CheckCircle2, Users } from 'lucide-react-native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { radii, spacing, typography } from '@dentsocia/ui-tokens';
import { ModalShell } from '../../../components/ModalShell';
import { Avatar } from '../../../components/Avatar';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { EmptyState } from '../../../components/EmptyState';
import { SkeletonRow } from '../../../components/Skeleton';
import {
  getJobApplications,
  updateApplicationStatus,
  markJobFilled,
  markJobFilledExternally,
  type JobApplicantItem,
  type JobItem,
} from '../../../services/jobApi';
import { statusLabel, statusBadgeVariant } from '../statusStyles';
import { InboxModal } from '../../inbox/components/InboxModal';
import { UserProfileModal } from '../../profiles/components/UserProfileModal';
import { useTheme } from '../../../store/useThemeStore';

interface ApplicantsModalProps {
  visible: boolean;
  job: JobItem | null;
  onClose: () => void;
  onFilled?: (job: JobItem) => void;
}

const SHEET_HEIGHT: ViewStyle = { maxHeight: '80%' };

export function ApplicantsModal({
  visible,
  job,
  onClose,
  onFilled,
}: ApplicantsModalProps) {
  const { colors } = useTheme();
  const [applicants, setApplicants] = useState<JobApplicantItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [messageTargetId, setMessageTargetId] = useState<string | null>(null);
  const [profileTargetId, setProfileTargetId] = useState<string | null>(null);
  const [fillingId, setFillingId] = useState<string | null>(null);
  const [filledApplicantName, setFilledApplicantName] = useState<string | null>(null);
  const [fillPickerVisible,setFillPickerVisible]=useState(false);

  useEffect(() => {
    if (!visible || !job) {
      return;
    }
    setLoading(true);
    setError(null);
    getJobApplications(job.id)
      .then(setApplicants)
      .catch(err => setError(getApiErrorMessage(err, 'Başvurular yüklenemedi')))
      .finally(() => setLoading(false));
  }, [visible, job]);

  async function handleDecision(
    applicationId: string,
    status: 'accepted' | 'rejected',
  ) {
    setUpdatingId(applicationId);
    try {
      const updated = await updateApplicationStatus(applicationId, status);
      setApplicants(current =>
        current.map(item => (item.id === applicationId ? updated : item)),
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Güncellenemedi'));
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleMarkFilled(applicationId: string) {
    if (!job) {
      return;
    }
    setFillingId(applicationId);
    try {
      const updatedJob = await markJobFilled(job.id, applicationId);
      onFilled?.(updatedJob);
      setFilledApplicantName(applicants.find(item => item.id === applicationId)?.applicant.displayName ?? null);
      setFillPickerVisible(false);
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Pozisyon doldu olarak işaretlenemedi'));
    } finally {
      setFillingId(null);
    }
  }

  async function handleExternalFill(){
    if(!job)return;
    setFillingId('external');
    try { const updatedJob=await markJobFilledExternally(job.id); onFilled?.(updatedJob); setFilledApplicantName('Platform dışından bir aday'); setFillPickerVisible(false); onClose(); }
    catch(err){setError(getApiErrorMessage(err,'Pozisyon kapatılamadı'));}
    finally{setFillingId(null);}
  }

  return (
    <>
      <ModalShell
        visible={visible}
        onClose={onClose}
        variant="sheet"
        contentStyle={SHEET_HEIGHT}
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            {job?.title ?? ''}
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={[styles.closeText, { color: colors.accentGold }]}>
              ← Geri
            </Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.skeletonList}>
            <SkeletonRow />
            <SkeletonRow />
          </View>
        ) : (
          <ScrollView>
            {error ? (
              <Text style={[styles.error, { color: colors.danger }]}>
                {error}
              </Text>
            ) : null}
            {applicants.length === 0 ? (
              <EmptyState icon={Users} title="Henüz başvuru yok" />
            ) : null}
            {applicants.map(applicant => (
              <DetailDisclosure
                key={applicant.id}
                screenId="D07"
                title={applicant.applicant.displayName}
                subtitle={statusLabel(applicant.status)}
                error={error}
              >
                <View
                  key={applicant.id}
                  style={[styles.row, { borderTopColor: colors.border }]}
                >
                  <Avatar
                    name={applicant.applicant.displayName}
                    imageUrl={applicant.applicant.avatarUrl}
                    size="md"
                  />
                  <View style={styles.rowContent}>
                    <TouchableOpacity
                      onPress={() => setProfileTargetId(applicant.applicant.id)}
                    >
                      <Text
                        style={[
                          styles.applicantName,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {applicant.applicant.displayName}
                      </Text>
                    </TouchableOpacity>
                    {applicant.message ? (
                      <Text
                        style={[
                          styles.message,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {applicant.message}
                      </Text>
                    ) : null}
                    <View style={styles.statusRow}>
                      <Badge
                        label={statusLabel(applicant.status)}
                        variant={statusBadgeVariant(applicant.status)}
                      />
                    </View>
                    <TouchableOpacity
                      onPress={() => setMessageTargetId(applicant.applicant.id)}
                    >
                      <Text
                        style={[
                          styles.messageLink,
                          { color: colors.accentGold },
                        ]}
                      >
                        Mesaj Gönder
                      </Text>
                    </TouchableOpacity>
                    {applicant.status === 'pending' ? (
                      <View style={styles.decisionRow}>
                        <TouchableOpacity
                          style={[
                            styles.acceptButton,
                            { backgroundColor: colors.success },
                          ]}
                          onPress={() =>
                            handleDecision(applicant.id, 'accepted')
                          }
                          disabled={updatingId === applicant.id}
                        >
                          <Text
                            style={[
                              styles.acceptButtonText,
                              { color: colors.background },
                            ]}
                          >
                            Onayla
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[
                            styles.rejectButton,
                            { borderColor: colors.danger },
                          ]}
                          onPress={() =>
                            handleDecision(applicant.id, 'rejected')
                          }
                          disabled={updatingId === applicant.id}
                        >
                          <Text
                            style={[
                              styles.rejectButtonText,
                              { color: colors.danger },
                            ]}
                          >
                            Reddet
                          </Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                    {applicant.status === 'accepted' &&
                    job?.status === 'open' ? (
                      <TouchableOpacity
                        style={[
                          styles.acceptButton,
                          styles.fillButton,
                          { backgroundColor: colors.accentGold },
                        ]}
                        onPress={() => setFillPickerVisible(true)}
                        disabled={fillingId === applicant.id}
                      >
                        <Text
                          style={[
                            styles.acceptButtonText,
                            { color: colors.background },
                          ]}
                        >
                          Pozisyon Doldu — Bu Adayı İşe Aldım
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </View>
              </DetailDisclosure>
            ))}
          </ScrollView>
        )}
      </ModalShell>

      <ModalShell visible={fillPickerVisible} onClose={()=>setFillPickerVisible(false)}>
        <Text style={[styles.filledKicker,{color:colors.textSecondary}]}>İLAN GÜNCELLEMESİ</Text>
        <Text style={[styles.filledTitle,{color:colors.textPrimary}]}>Pozisyonu kimle doldurdun?</Text>
        <Text style={[styles.filledCopy,{color:colors.textSecondary}]}>İşe aldığın adayı seç veya platform dışından birini belirt.</Text>
        {applicants.filter(item=>item.status==='accepted').map(item=><TouchableOpacity key={item.id} accessibilityRole="button" onPress={()=>handleMarkFilled(item.id)} disabled={fillingId!==null} style={[styles.fillChoice,{backgroundColor:colors.surface,borderColor:colors.border}]}><Avatar name={item.applicant.displayName} imageUrl={item.applicant.avatarUrl} size="sm"/><Text style={[styles.fillChoiceName,{color:colors.textPrimary}]}>{item.applicant.displayName}</Text><CheckCircle2 size={17} color={colors.accentBlue}/></TouchableOpacity>)}
        <TouchableOpacity accessibilityRole="button" onPress={handleExternalFill} disabled={fillingId!==null} style={[styles.externalChoice,{borderColor:colors.border}]}><Text style={[styles.fillChoiceName,{color:colors.textPrimary}]}>Platform dışından biri</Text><Text style={[styles.message,{color:colors.textSecondary}]}>Başka bir kanaldan işe alım yaptım</Text></TouchableOpacity>
        {error?<Text style={[styles.error,{color:colors.danger}]}>{error}</Text>:null}
      </ModalShell>

      <ModalShell visible={filledApplicantName !== null} onClose={() => setFilledApplicantName(null)}>
        <View style={[styles.filledIcon,{backgroundColor:colors.iceBg}]}><CheckCircle2 size={26} color={colors.success}/></View>
        <Text style={[styles.filledKicker,{color:colors.textSecondary}]}>İLAN GÜNCELLEMESİ</Text>
        <Text style={[styles.filledTitle,{color:colors.textPrimary}]}>Pozisyonun doldu.</Text>
        <Text style={[styles.filledCopy,{color:colors.textSecondary}]}>{filledApplicantName ? `${filledApplicantName} ekibine katılıyor.` : 'İlanın pozisyonu dolduruldu olarak işaretlendi.'}</Text>
        <Button label="İlanlarıma dön" fullWidth onPress={() => setFilledApplicantName(null)} style={styles.filledButton}/>
      </ModalShell>

      <InboxModal
        visible={messageTargetId !== null}
        onClose={() => setMessageTargetId(null)}
        startTarget={
          messageTargetId && job
            ? { userId: messageTargetId, context: { type: 'job', id: job.id } }
            : null
        }
      />
      <UserProfileModal
        visible={profileTargetId !== null}
        userId={profileTargetId}
        onClose={() => setProfileTargetId(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    flexShrink: 1,
    fontFamily: 'Manrope-Bold',
  },
  closeText: {
    fontSize: typography.sizes.sm,
  },
  skeletonList: {
    gap: spacing.md,
  },
  error: {
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  rowContent: {
    flex: 1,
  },
  applicantName: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.medium,
  },
  message: {
    fontSize: typography.sizes.sm,
    marginTop: 2,
  },
  statusRow: {
    marginTop: spacing.xs,
  },
  messageLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    marginTop: spacing.xs,
  },
  decisionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  acceptButton: {
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  acceptButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  fillButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  filledIcon: { width: 54, height: 54, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  filledKicker: { fontSize: 9, letterSpacing: 1, fontFamily: 'Manrope-Bold' },
  filledTitle: { fontFamily: 'Manrope-Bold', fontSize: 25, letterSpacing: -0.5, marginTop: 7 },
  filledCopy: { fontSize: 12, lineHeight: 18, marginTop: 6 },
  filledButton: { marginTop: 20 },
  fillChoice:{minHeight:54,borderWidth:1,borderRadius:13,paddingHorizontal:11,flexDirection:'row',alignItems:'center',gap:10,marginTop:8},
  fillChoiceName:{fontFamily:'Manrope-Bold',fontSize:12,flex:1},
  externalChoice:{borderWidth:1,borderRadius:13,padding:12,marginTop:8},
  rejectButton: {
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
  },
  rejectButtonText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
});
