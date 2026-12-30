import {useAppToast} from '../../components/atoms/common/popup/app-toast';
import {useRef, useState} from 'react';
import {useDispatch} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {AuthApi} from '../../api/auth/auth.api';
import {clearAuthorizationSession} from '../../api/authorize-axios';
import {management} from '../../api/management/management.api';
import {UserApi} from '../../api/user/user.api';
import {MainText} from '../../components/atoms/common/text/main-text';
import {
  SettingsEdit,
  SettingsField,
  SettingsFrame,
  SettingsPanel,
  SettingsRow,
  SettingsSectionTitle,
  getSettingsSaveError,
} from '../../components/organisms/church-settings/settings-ui';
import {colors, typography} from '../../constants/style/tokens';
import {setUser} from '../../redux/reducers/user-reducer';

const initialForm = {
  name: '',
  pastor: '',
  phone: '',
  denomination: '',
  identifyNumber: '',
  address: '',
  detailAddress: '',
};
const churchFields = Object.keys(initialForm) as (keyof typeof initialForm)[];
const requiredFields = [
  'name',
  'phone',
  'denomination',
  'identifyNumber',
  'address',
] as const;

export default function ChurchOnboardingScreen() {
  const {t} = useTranslation();
  const dispatch = useDispatch();
  const showToast = useAppToast();
  const [page, setPage] = useState<'create' | 'join'>();
  const [form, setForm] = useState(initialForm);
  const [code, setCode] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const [feedback, setFeedback] = useState<string>();
  const [busy, setBusy] = useState<'refresh' | 'logout'>();
  const actionLock = useRef(false);
  const churchCreated = useRef(false);

  const refreshMembership = async () => {
    const {data} = await new UserApi(false).getUser();
    const user = data?.data ?? data;
    if (!user?.id) throw new Error('Invalid user response');
    if (!user.churchUser?.[0]?.churchId) return false;
    dispatch(setUser(user));
    return true;
  };

  const run = async (action: 'refresh' | 'logout') => {
    if (actionLock.current) return;
    actionLock.current = true;
    setBusy(action);
    setFeedback(undefined);
    try {
      if (action === 'logout') {
        await new AuthApi(false).getLogOut();
        await clearAuthorizationSession();
      } else if (!(await refreshMembership())) {
        setFeedback(t('settings.churchMembershipNotFound'));
      }
    } catch (error) {
      showToast(getSettingsSaveError(error, t), 'error');
    } finally {
      actionLock.current = false;
      setBusy(undefined);
    }
  };

  return (
    <SettingsFrame edges={['top', 'left', 'right', 'bottom']}>
      <SettingsSectionTitle>
        {t('settings.churchOnboardingTitle')}
      </SettingsSectionTitle>
      <MainText fontSize={typography.body} color={colors.muted}>
        {t('settings.churchOnboardingHint')}
      </MainText>
      {requestSent && (
        <MainText accessibilityLiveRegion="polite" fontSize={typography.body}>
          {t('settings.joinRequestPending')}
        </MainText>
      )}
      <SettingsPanel>
        <SettingsRow
          title={t('settings.createChurch')}
          onPress={busy ? undefined : () => setPage('create')}
        />
        <SettingsRow
          title={t('settings.joinByCode')}
          onPress={busy ? undefined : () => setPage('join')}
        />
      </SettingsPanel>
      <SettingsPanel>
        <SettingsRow
          title={t('settings.checkChurchMembership')}
          onPress={() => run('refresh')}
        />
        <SettingsRow
          title={t('account.logout')}
          onPress={() => run('logout')}
        />
      </SettingsPanel>
      {(busy === 'refresh' || feedback) && (
        <MainText accessibilityLiveRegion="polite" color={colors.muted}>
          {busy === 'refresh'
            ? t('settings.checkingChurchMembership')
            : feedback}
        </MainText>
      )}
      {page === 'create' && (
        <SettingsEdit
          title={t('settings.createChurch')}
          presentation="fullScreen"
          label={t('settings.createChurch')}
          close={() => setPage(undefined)}
          disabled={requiredFields.some(field => !form[field].trim())}
          save={async () => {
            if (await refreshMembership()) return;
            if (!churchCreated.current) {
              await management.createChurch({
                name: form.name.trim(),
                pastor: form.pastor.trim(),
                phone: form.phone.trim(),
                denomination: form.denomination.trim(),
                identifyNumber: form.identifyNumber.trim(),
                address: form.address.trim(),
                detailAddress: form.detailAddress.trim() || undefined,
              });
              churchCreated.current = true;
              showToast(t('toast.churchCreated'));
            }
            if (!(await refreshMembership())) {
              setFeedback(t('settings.churchCreatedCheckMembership'));
            }
          }}>
          <MainText color={colors.muted}>
            {t('settings.churchCreationTrialHint')}
          </MainText>
          {churchFields.map(field => (
            <SettingsField
              key={field}
              label={t(`settings.churchFields.${field}`)}
              value={form[field]}
              onChange={value =>
                setForm(current => ({...current, [field]: value}))
              }
            />
          ))}
        </SettingsEdit>
      )}
      {page === 'join' && (
        <SettingsEdit
          title={t('settings.joinByCode')}
          presentation="fullScreen"
          label={t('settings.sendJoinRequest')}
          successMessage={t('toast.joinRequested')}
          close={() => setPage(undefined)}
          disabled={!code.trim()}
          save={async () => {
            await management.requestChurchJoin(code.trim().toUpperCase());
            setCode('');
            setFeedback(undefined);
            setRequestSent(true);
          }}>
          <SettingsField
            label={t('settings.joinCode')}
            value={code}
            onChange={setCode}
          />
        </SettingsEdit>
      )}
    </SettingsFrame>
  );
}
