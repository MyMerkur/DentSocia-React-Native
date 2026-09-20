import React from 'react';
import Renderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import { CreateCaseScreen } from '../src/features/cases/screens/CreateCaseScreen';
import { Button } from '../src/components/Button';
import { ProfileOverview } from '../src/features/profile/components/ProfileOverview';
import { JobDetailPage } from '../src/features/jobs/components/JobDetailPage';
import { createCase } from '../src/services/caseApi';
import type { UserProfile } from '../src/services/profileApi';
import type { JobItem } from '../src/services/jobApi';

jest.mock('../src/services/caseApi', () => ({
  createCase: jest.fn().mockResolvedValue({ id: 'case-1' }),
  requestImageUploadUrl: jest.fn(),
  generateCaseDraft: jest.fn(),
}));
jest.mock('../src/features/cases/components/InstagramImportModal', () => ({
  InstagramImportModal: () => null,
}));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: require('react-native').View,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

test('case wizard retains fields between pages and submits the existing API payload only on Publish', async () => {
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {
    tree = Renderer.create(<CreateCaseScreen />);
  });
  const press = async (label: string) => {
    await act(async () => {
      tree.root
        .findAllByType(Button)
        .find(b => b.props.label === label)!
        .props.onPress();
    });
  };
  await act(async () => {
    tree.root
      .findAllByType(TextInput)
      .find(i => i.props.placeholder === 'Vaka başlığı')!
      .props.onChangeText('Restorasyon planlaması');
    tree.root
      .findAllByType(TextInput)
      .find(i => i.props.placeholder === 'Açıklama')!
      .props.onChangeText('Klinik süreç notları');
  });
  await press('Görsellere geç →');
  await press('Önceki adım');
  expect(
    tree.root
      .findAllByType(TextInput)
      .find(i => i.props.placeholder === 'Vaka başlığı')!.props.value,
  ).toBe('Restorasyon planlaması');
  await press('Görsellere geç →');
  await press('Önizlemeyi gör →');
  expect(createCase).not.toHaveBeenCalled();
  await press('Paylaş');
  expect(createCase).toHaveBeenCalledWith({
    title: 'Restorasyon planlaması',
    description: 'Klinik süreç notları',
    specialties: [],
    images: [],
  });
  await act(async () => tree.unmount());
});
test('profile overview displays actual profile fields without fabricated status or counts', async () => {
  const profile: UserProfile = {
    id: 'p',
    email: '',
    role: 'hekim',
    kycLevel: 0,
    isAdmin: false,
    showcase: {
      displayName: 'Deniz Kaya',
      title: 'Diş Hekimi',
      bio: 'Klinik deneyim',
      avatarUrl: null,
      workplace: 'Klinik',
      city: 'İzmir',
      specialties: [],
      isVerifiedOrg: false,
      affiliatedOrg: null,
    },
    career: {
      openToWork: false,
      hiddenSearch: false,
      desiredPositions: [],
      experienceYears: null,
      experience: [],
    },
  };
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {
    tree = Renderer.create(
      <ProfileOverview
        profile={profile}
        onEdit={jest.fn()}
        onCareer={jest.fn()}
      />,
    );
  });
  const output = JSON.stringify(tree.toJSON());
  expect(output).toContain('Deniz Kaya');
  expect(output).not.toContain('Kimlik doğrulandı');
  expect(output).not.toContain('İş fırsatlarına açık');
  await act(async () => tree.unmount());
});
test('job detail preserves missing salary and negative insurance values and the apply callback', async () => {
  const job: JobItem = {
    id: 'j',
    title: 'Diş Hekimi',
    description: 'Pozisyon açıklaması',
    location: 'İzmir',
    specialties: [],
    status: 'open',
    position: null,
    branch: null,
    workType: null,
    workDays: [],
    workHoursStart: '',
    workHoursEnd: '',
    paymentModel: null,
    experienceLevel: null,
    hasSgk: false,
    salaryMin: null,
    salaryMax: null,
    salaryType: null,
    premiumPercentage: 0,
    clinicAmenities: [],
    unitCount: null,
    employeeDentistCount: null,
    isTransparent: false,
    expiresAt: null,
    closeReason: null,
    filledApplicationId: null,
    employer: { id: 'o', displayName: 'Klinik', avatarUrl: null },
    createdAt: '2026-09-20',
  };
  const onApply = jest.fn();
  let tree!: Renderer.ReactTestRenderer;
  await act(async () => {
    tree = Renderer.create(
      <JobDetailPage
        job={job}
        applied={false}
        onApply={onApply}
        onEmployer={jest.fn()}
      />,
    );
  });
  const output = JSON.stringify(tree.toJSON());
  expect(output).toContain('Maaş belirtilmemiş');
  expect(output).toContain('SGK yok');
  expect(output).toContain('%0');
  await act(async () =>
    tree.root
      .findAllByType(Button)
      .find(b => b.props.label === 'Başvur')!
      .props.onPress(),
  );
  expect(onApply).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());
});
