import {useAppToast} from '../../atoms/common/popup/app-toast';
import V2IconButton, {
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {colors, spacing, typography} from '../../../constants/style/tokens';
import {Church, management} from '../../../api/management/management.api';
import {
  AdaptiveDetail,
  AdaptivePanes,
  useAdaptiveLayout,
} from '../../atoms/common/layout/adaptive-layout';
import {useEffect, useRef, useState} from 'react';
import {Clipboard, Share, StyleSheet, View} from 'react-native';
import {useDispatch, useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';
import {RootState} from '../../../redux/store';
import {setUser} from '../../../redux/reducers/user-reducer';
import {AuthApi} from '../../../api/auth/auth.api';
import {UserApi} from '../../../api/user/user.api';
import {clearAuthorizationSession} from '../../../api/authorize-axios';
import {showErrorAlert} from '../../../utils/error-handler';
import ConfirmationDialog from '../../atoms/common/popup/confirmation-dialog';
import {MainText} from '../../atoms/common/text/main-text';
import ChurchInformation from './church-information';
import ManagerSettings from './manager-settings';
import OrganizationSettings from './organization-settings';
import PermissionSettings from './permission-settings';
import {
  SettingsEdit,
  SettingsFrame,
  SettingsInlineAction,
  SettingsPanel,
  SettingsRow,
  SettingsSectionTitle,
  SettingsState,
  useSettingsResource,
} from './settings-ui';

const counts = [
  {key: 'memberCount', path: '/refresh-member-count'},
  {key: 'groupCount', path: '/management/groups/refresh-count'},
  {
    key: 'ministryGroupCount',
    path: '/management/ministry-groups/refresh-count',
  },
] as const;

type Page =
  | 'churchInformation'
  | 'group'
  | 'officer'
  | 'ministry'
  | 'manager'
  | 'joinRequests'
  | 'invite'
  | 'template';

export default function ChurchSettingsScreen() {
  const {t} = useTranslation();
  const {split, listWidth} = useAdaptiveLayout();
  const showToast = useAppToast();
  const churchUser = useSelector(
    (state: RootState) => state.user.user.churchUser?.[0],
  );
  const [page, setPage] = useState<Page>();
  const [copiedAt, setCopiedAt] = useState<number>();
  useEffect(() => {
    if (copiedAt === undefined) return;
    const timer = setTimeout(() => setCopiedAt(undefined), 2500);
    return () => clearTimeout(timer);
  }, [copiedAt]);
  const [countAction, setCountAction] =
    useState<(typeof counts)[number]['key']>();
  const dispatch = useDispatch();
  const [action, setAction] = useState<'logout' | 'withdraw'>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const churchId = churchUser?.churchId;
  const role = churchUser?.role;
  const allowed = Boolean(churchId && (role === 'owner' || role === 'manager'));
  const info = useSettingsResource(
    () =>
      allowed && churchId
        ? management.get<Church>(churchId, '')
        : Promise.resolve(undefined),
    JSON.stringify([churchId, allowed]),
  );
  const back = () => {
    setCopiedAt(undefined);
    setPage(undefined);
    info.reload();
  };
  const onLeave = async () => {
    setPage(undefined);
    try {
      const {data} = await new UserApi(false).getUser();
      dispatch(setUser(data?.data ?? data));
    } catch (error) {
      showErrorAlert(error);
    }
  };
  const runAccountAction = async () => {
    if (!action || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (action === 'withdraw') await new UserApi(false).withdraw();
      else await new AuthApi(false).getLogOut();
      await clearAuthorizationSession();
    } catch (error) {
      showErrorAlert(error, t('account.actionFailed'));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  let detail: React.ReactNode;
  if (churchId && allowed && page === 'churchInformation')
    detail = (
      <ChurchInformation
        churchId={churchId}
        info={info}
        owner={role === 'owner'}
        back={back}
        onLeave={onLeave}
      />
    );
  if (
    churchId &&
    allowed &&
    (page === 'group' || page === 'officer' || page === 'ministry')
  )
    detail = (
      <OrganizationSettings
        key={page}
        churchId={churchId}
        kind={page}
        back={back}
      />
    );
  if (churchId && allowed && (page === 'manager' || page === 'joinRequests'))
    detail = (
      <ManagerSettings
        key={page}
        churchId={churchId}
        churchUserId={String(churchUser!.id)}
        joins={page === 'joinRequests'}
        back={back}
        onLeave={onLeave}
      />
    );
  if (allowed && page === 'invite') {
    const church = info.data;
    const code = church?.joinCode?.trim();
    detail = (
      <SettingsFrame parentTitle={t('settings.churchInvite')} back={back}>
        <SettingsSectionTitle>{t('settings.joinCode')}</SettingsSectionTitle>
        <SettingsState {...info} empty={!code}>
          <SettingsPanel>
            <View style={styles.inviteCodeRow}>
              <MainText
                selectable
                fontSize={typography.section}
                fontWeight={600}
                style={styles.inviteCode}>
                {code}
              </MainText>
              <View style={v2ActionStyles.group}>
                <V2IconButton
                  icon={copiedAt === undefined ? 'copy' : 'check'}
                  emphasis={copiedAt !== undefined}
                  surface="solid"
                  label={t('settings.copyInviteCode')}
                  disabled={!code}
                  onPress={() => {
                    if (!code) return;
                    Clipboard.setString(code);
                    setCopiedAt(Date.now());
                    showToast(t('settings.inviteCodeCopied'));
                  }}
                />
                <V2IconButton
                  icon="share"
                  surface="solid"
                  label={t('settings.shareInviteCode')}
                  disabled={!code}
                  onPress={() => {
                    if (!code || !church) return;
                    Share.share({
                      message: t('settings.inviteShareMessage', {
                        church: church.name,
                        code,
                      }),
                    }).catch(error => showErrorAlert(error));
                  }}
                />
              </View>
            </View>
          </SettingsPanel>
          <MainText color={colors.muted} fontSize={typography.secondary}>
            {t('settings.inviteCodeHint')}
          </MainText>
        </SettingsState>
      </SettingsFrame>
    );
  }
  if (churchId && allowed && page === 'template')
    detail = <PermissionSettings churchId={churchId} back={back} />;
  return (
    <AdaptivePanes
      split={split && !!detail}
      listWidth={listWidth}
      detail={
        detail && (
          <AdaptiveDetail visible inline={split} onClose={back}>
            {detail}
          </AdaptiveDetail>
        )
      }>
      <SettingsFrame>
        {allowed && (
          <>
            <SettingsSectionTitle>{t('settings.summary')}</SettingsSectionTitle>
            <SettingsState {...info}>
              {info.data && (
                <SettingsPanel>
                  {counts.map(item => (
                    <SettingsRow
                      key={item.key}
                      title={t(`settings.${item.key}`)}
                      detail={String(info.data![item.key] ?? 0)}
                      trailing={
                        <SettingsInlineAction
                          icon="retry"
                          label={t('settings.refreshCount', {
                            label: t(`settings.${item.key}`),
                          })}
                          onPress={() => setCountAction(item.key)}
                        />
                      }
                    />
                  ))}
                </SettingsPanel>
              )}
            </SettingsState>
            <SettingsSectionTitle>{t('settings.church')}</SettingsSectionTitle>
            <SettingsPanel>
              {(
                ['churchInformation', 'group', 'officer', 'ministry'] as const
              ).map(id => (
                <SettingsRow
                  key={id}
                  title={t(`settings.${id}`)}
                  onPress={() => setPage(id)}
                />
              ))}
            </SettingsPanel>
            <SettingsSectionTitle>{t('settings.manager')}</SettingsSectionTitle>
            <SettingsPanel>
              <SettingsRow
                title={t('settings.manager')}
                onPress={() => setPage('manager')}
              />
              <SettingsRow
                title={t('settings.churchInvite')}
                onPress={() => setPage('invite')}
              />
              <SettingsRow
                title={t('settings.joinRequests')}
                onPress={() => setPage('joinRequests')}
              />
            </SettingsPanel>
            <SettingsSectionTitle>
              {t('settings.permission')}
            </SettingsSectionTitle>
            <SettingsPanel>
              <SettingsRow
                title={t('settings.template')}
                onPress={() => setPage('template')}
              />
            </SettingsPanel>
          </>
        )}
        <SettingsSectionTitle>{t('account.title')}</SettingsSectionTitle>
        <SettingsPanel>
          <SettingsRow
            title={t('account.logout')}
            onPress={() => setAction('logout')}
          />
          <SettingsRow
            title={t('account.withdraw')}
            onPress={() => setAction('withdraw')}
          />
        </SettingsPanel>
        <ConfirmationDialog
          visible={!!action}
          title={t(
            action === 'withdraw' ? 'account.withdraw' : 'account.logout',
          )}
          destructive={action === 'withdraw'}
          onClose={() => {
            if (!lock.current) setAction(undefined);
          }}
          confirm={{
            label: t(
              action === 'withdraw' ? 'account.withdraw' : 'account.logout',
            ),
            loading: busy,
            onPress: runAccountAction,
          }}>
          <MainText fontSize={typography.body}>
            {t(
              action === 'withdraw'
                ? 'account.withdrawConfirmation'
                : 'account.logoutConfirmation',
            )}
          </MainText>
        </ConfirmationDialog>
        {allowed && countAction && (
          <SettingsEdit
            presentation="dialog"
            title={t('settings.refreshCount', {
              label: t(`settings.${countAction}`),
            })}
            close={() => setCountAction(undefined)}
            label={t('common.confirm')}
            save={async () => {
              const count = counts.find(item => item.key === countAction);
              if (count && churchId)
                await management.write(churchId, 'patch', count.path);
              info.reload();
            }}>
            <MainText fontSize={typography.body}>
              {t('settings.refreshHint')}
            </MainText>
          </SettingsEdit>
        )}
      </SettingsFrame>
    </AdaptivePanes>
  );
}

const styles = StyleSheet.create({
  inviteCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  inviteCode: {flex: 1, minWidth: 0},
});
