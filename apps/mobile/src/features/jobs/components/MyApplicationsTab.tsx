import { DetailDisclosure } from '../../../components/DetailDisclosure';
import { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FileText } from 'lucide-react-native';
import { getApiErrorMessage } from '@dentsocia/api-client';
import { spacing, typography } from '@dentsocia/ui-tokens';
import {
  getMyApplications,
  type MyApplicationItem,
} from '../../../services/jobApi';
import {
  getMyPendingVerifications,
  answerVerification,
  type PostHireVerificationItem,
} from '../../../services/postHireVerificationApi';
import { statusLabel, statusBadgeVariant } from '../statusStyles';
import { InboxModal } from '../../inbox/components/InboxModal';
import { useTheme } from '../../../store/useThemeStore';
import { Card } from '../../../components/Card';
import { Badge } from '../../../components/Badge';
import { Button } from '../../../components/Button';
import { EmptyState } from '../../../components/EmptyState';
import { SkeletonRow } from '../../../components/Skeleton';
import { getMyAnsweredVerifications } from '../../../services/postHireVerificationApi';
import { getMyEmploymentReviews, submitEmploymentReview, type EmploymentReviewItem } from '../../../services/employmentReviewApi';
import { EmploymentReviewModal } from './EmploymentReviewModal';

export function MyApplicationsTab() {
  const { colors } = useTheme();
  const [applications, setApplications] = useState<MyApplicationItem[]>([]);
  const [verifications, setVerifications] = useState<
    PostHireVerificationItem[]
  >([]);
  const [answeredVerifications,setAnsweredVerifications]=useState<PostHireVerificationItem[]>([]);
  const [employmentReviews,setEmploymentReviews]=useState<EmploymentReviewItem[]>([]);
  const [reviewTarget,setReviewTarget]=useState<PostHireVerificationItem|null>(null);
  const [reviewSaving,setReviewSaving]=useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messageTarget, setMessageTarget] = useState<{
    employerId: string;
    jobId: string;
  } | null>(null);
  const [answeringId, setAnsweringId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [items, pending, answered, reviews] = await Promise.all([
        getMyApplications(),
        getMyPendingVerifications(),
        getMyAnsweredVerifications(),
        getMyEmploymentReviews(),
      ]);
      setApplications(items);
      setVerifications(pending);
      setAnsweredVerifications(answered);
      setEmploymentReviews(reviews);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Başvurular yüklenemedi'));
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function handleAnswer(id: string, answer: boolean) {
    setAnsweringId(id);
    try {
      const answered = await answerVerification(id, answer);
      setVerifications(current => current.filter(item => item.id !== id));
      if (answer) setAnsweredVerifications(current => [answered, ...current.filter(item => item.id !== id)]);
    } catch {
      // sessizce yut — kullanıcı listeyi yenileyerek tekrar deneyebilir
    } finally {
      setAnsweringId(null);
    }
  }

  async function handleSubmitReview(rating:number,comment:string){
    if(!reviewTarget)return;
    setReviewSaving(true);
    try { const review=await submitEmploymentReview(reviewTarget.jobId,rating,comment); setEmploymentReviews(current=>[review,...current.filter(item=>item.jobId!==review.jobId)]); setReviewTarget(null); }
    catch(err){setError(getApiErrorMessage(err,'Yorum gönderilemedi'));}
    finally{setReviewSaving(false);}
  }

  if (loading) {
    return (
      <View style={styles.skeletonList}>
        <SkeletonRow />
        <SkeletonRow />
        <SkeletonRow />
      </View>
    );
  }

  return (
    <>
      <FlatList
        data={applications}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.accentGold}
          />
        }
        ListHeaderComponent={
          verifications.length > 0 || answeredVerifications.length > 0 ? (
            <View>
              {answeredVerifications.map(item=>{
                const review=employmentReviews.find(value=>value.jobId===item.jobId);
                return <Card key={`review-${item.id}`} style={[styles.verificationCard,{marginBottom:8}]}>
                  <Text style={[styles.title,{color:colors.textPrimary}]}>{item.jobTitle}</Text>
                  {review ? <View style={styles.reviewStatus}><Badge label={review.status==='pending'?'Yorum incelemede':review.status==='approved'?'Yayınlandı':'Düzenleme gerekli'} variant={review.status==='approved'?'success':review.status==='rejected'?'danger':'warning'}/><Text style={[styles.message,{color:colors.textSecondary}]}>{'★'.repeat(review.rating)}{'☆'.repeat(5-review.rating)}{review.comment?` · ${review.comment}`:''}</Text>{review.status==='rejected'&&review.reviewNote?<Text style={[styles.message,{color:colors.danger}]}>{review.reviewNote}</Text>:null}{review.status==='rejected'?<Button label="Yorumu düzenle" variant="secondary" onPress={()=>setReviewTarget(item)} style={{marginTop:8}}/>:null}</View> : <Button label="İşe giriş yorumu yaz" variant="secondary" onPress={()=>setReviewTarget(item)} style={{marginTop:10}}/>}
                </Card>;
              })}
              {verifications.map(verification => (
                <DetailDisclosure
                  key={verification.id}
                  screenId="C10"
                  title={verification.jobTitle}
                  subtitle={'İşe giriş doğrulaması'}
                  error={error}
                >
                  <Card key={verification.id} style={styles.verificationCard}>
                    <Text style={[styles.title, { color: colors.textPrimary }]}>
                      "{verification.jobTitle}" ilanında belirtilen şartlar
                      gerçekleşti mi?
                    </Text>
                    <View style={styles.verificationButtonRow}>
                      <Button
                        label="Evet"
                        onPress={() => handleAnswer(verification.id, true)}
                        loading={answeringId === verification.id}
                        style={styles.verificationButton}
                      />
                      <Button
                        label="Hayır"
                        variant="secondary"
                        onPress={() => handleAnswer(verification.id, false)}
                        loading={answeringId === verification.id}
                        style={styles.verificationButton}
                      />
                    </View>
                  </Card>
                </DetailDisclosure>
              ))}
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.centered}>
            {error ? (
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {error}
              </Text>
            ) : (
              <EmptyState
                icon={FileText}
                title="Henüz başvurun yok"
                description="Beğendiğin bir ilana başvurduğunda burada göreceksin."
              />
            )}
          </View>
        }
        renderItem={({ item }) => (
          <DetailDisclosure
            screenId="C05"
            title={item.job.title}
            subtitle={statusLabel(item.status)}
            error={error}
          >
            <Card style={[styles.card, { borderRadius: 16, marginHorizontal: 16, marginBottom: 10, borderWidth: 1 }]}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {item.job.title}
              </Text>
              {item.message ? (
                <Text style={[styles.message, { color: colors.textSecondary }]}>
                  {item.message}
                </Text>
              ) : null}
              <Badge
                label={statusLabel(item.status)}
                variant={statusBadgeVariant(item.status)}
              />
              <TouchableOpacity
                onPress={() =>
                  setMessageTarget({
                    employerId: item.job.employerId,
                    jobId: item.job.id,
                  })
                }
              >
                <Text
                  style={[styles.messageLink, { color: colors.accentGold }]}
                >
                  İşverene Mesaj Gönder
                </Text>
              </TouchableOpacity>
            </Card>
          </DetailDisclosure>
        )}
      />

      <InboxModal
        visible={messageTarget !== null}
        onClose={() => setMessageTarget(null)}
        startTarget={
          messageTarget
            ? {
                userId: messageTarget.employerId,
                context: { type: 'job', id: messageTarget.jobId },
              }
            : null
        }
      />
      <EmploymentReviewModal visible={reviewTarget!==null} jobTitle={reviewTarget?.jobTitle??''} onClose={()=>setReviewTarget(null)} onSubmit={handleSubmitReview} loading={reviewSaving}/>
    </>
  );
}

const styles = StyleSheet.create({
  skeletonList: {
    padding: spacing.md,
    gap: spacing.md,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.md,
  },
  errorText: {
    fontSize: typography.sizes.md,
  },
  card: {
    margin: spacing.md,
    marginBottom: 0,
    gap: spacing.sm,
  },
  verificationCard: {
    margin: spacing.md,
    marginBottom: 0,
    gap: spacing.sm,
  },
  reviewStatus:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8,marginTop:8},
  verificationButtonRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  verificationButton: {
    flex: 1,
  },
  title: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.semibold,
    fontFamily: 'Manrope-Bold',
  },
  message: {
    fontSize: typography.sizes.sm,
  },
  messageLink: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
});
