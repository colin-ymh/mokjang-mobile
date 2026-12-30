import {V2SearchInput} from '../../atoms/common/layout/v2-list-controls';
import {CONCEALED_MEMBER_VALUE} from '../../../constants/member-privacy';
import {formatVisibleMobilePhone} from '../../../utils/format';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  getOrganizations,
  JoinRequest,
  management,
  Manager,
  Template,
  updateScopeSelection,
} from '../../../api/management/management.api';
import {Member} from '../../../models/member/member';
import {getDateFromString, getDateStringFromDate} from '../../../utils/date';
import V2IconButton from '../../atoms/common/button/v2-icon-button';
import DateField from '../../atoms/common/date-field/date-field';
import HierarchyList from '../../atoms/common/layout/hierarchy-list';
import {Field} from '../../atoms/common/layout/domain-elements';
import {PeopleLabels} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import SelectField from '../../atoms/common/input/select-field';
import MemberPicker from '../visitation-screen/member-picker';
import {
  SettingsEdit,
  SettingsDecisionButton,
  SettingsFrame,
  SettingsPanel,
  SettingsRow,
  SettingsSectionTitle,
  SettingsState,
  useSettingsResource,
} from './settings-ui';

type Props = {
  churchId: number;
  churchUserId: string;
  back: () => void;
  joins?: boolean;
  onLeave: () => void;
};
const allGroups = (manager: Manager) =>
  manager.role === 'owner' ||
  manager.permissionScopes?.some(scope => scope.isAllGroups) === true;
const managerName = (manager: Manager) =>
  getMemberDisplayName(manager.member) || manager.user?.name || '';

function ScopeEditor({
  churchId,
  manager,
  close,
  reload,
}: {
  churchId: number;
  manager: Manager;
  close: () => void;
  reload: () => void;
}) {
  const {t} = useTranslation();
  const groups = useSettingsResource(
    () => getOrganizations(churchId, 'group'),
    String(churchId),
  );
  const [all, setAll] = useState(allGroups(manager));
  const [ids, setIds] = useState(
    manager.permissionScopes?.flatMap(scope =>
      scope.group?.id != null ? [String(scope.group.id)] : [],
    ) ?? [],
  );
  const [query, setQuery] = useState('');
  const rows = groups.data ?? [];
  const keyword = query.trim().toLocaleLowerCase();
  const matches = new Set<string>();
  if (keyword)
    rows
      .filter(row => row.label.toLocaleLowerCase().includes(keyword))
      .forEach(row => {
        matches.add(row.value);
        row.ancestorIds.forEach(id => matches.add(id));
      });
  return (
    <SettingsEdit
      title={t('settings.scope')}
      close={close}
      successMessage={t('toast.saved')}
      disabled={!all && (groups.loading || groups.error)}
      save={async () => {
        await management.write(
          churchId,
          'patch',
          `/managers/${manager.id}/permission-scope`,
          {isAllGroups: all, groupIds: all ? [] : ids},
        );
        reload();
      }}>
      <SettingsPanel>
        <SettingsRow
          title={t('settings.allGroups')}
          onPress={() => setAll(true)}
          checked={all}
        />
        <SettingsRow
          title={t('settings.selectedGroups')}
          onPress={() => setAll(false)}
          checked={!all}
        />
      </SettingsPanel>
      {!all && (
        <>
          <V2SearchInput
            label={t('settings.searchGroups')}
            value={query}
            onChange={setQuery}
          />
          <SettingsState
            {...groups}
            empty={keyword ? matches.size === 0 : !rows.length}>
            <HierarchyList
              roomy
              key={keyword ? 'results' : 'tree'}
              items={
                keyword ? rows.filter(row => matches.has(row.value)) : rows
              }
              expandedByDefault={!!keyword}
              selection={id => {
                if (ids.includes(id)) return 'selected';
                const row = rows.find(item => item.value === id);
                return row?.ancestorIds.some(parent => ids.includes(parent))
                  ? 'included'
                  : 'unselected';
              }}
              onSelect={id =>
                setIds(previous => updateScopeSelection(previous, id, rows))
              }
            />
          </SettingsState>
          <MainText>{t('settings.scopeHint')}</MainText>
        </>
      )}
      {all && <MainText>{t('settings.allGroupsHint')}</MainText>}
    </SettingsEdit>
  );
}

function ManagerDetail({
  churchId,
  id,
  currentId,
  back,
  changed,
  onLeave,
}: {
  churchId: number;
  id: string;
  currentId: string;
  back: () => void;
  changed: () => void;
  onLeave: () => void;
}) {
  const {t} = useTranslation();
  const resource = useSettingsResource(
    () => management.get<Manager>(churchId, `/managers/${id}`),
    `${churchId}:${id}`,
  );
  const [edit, setEdit] = useState<
    'scope' | 'template' | 'status' | 'unlink' | 'delete'
  >();
  const [picker, setPicker] = useState(false);
  const [pendingMember, setPendingMember] = useState<Member>();
  const [template, setTemplate] = useState('');
  const templates = useSettingsResource(
    () =>
      edit === 'template'
        ? management.list<Template>(churchId, '/permissions/templates')
        : Promise.resolve([]),
    `${churchId}:${edit}`,
  );
  const manager = resource.data;
  const self = id === currentId;
  const owner = manager?.role === 'owner';
  const canEdit = !self && !owner;
  const close = () => setEdit(undefined);
  const reload = () => {
    resource.reload();
    changed();
  };
  return (
    <SettingsFrame
      personName={
        manager
          ? managerName(manager) || t('settings.manager')
          : t('settings.manager')
      }
      parentTitle={t('settings.manager')}
      person={manager?.member ?? manager?.user}
      context={
        manager
          ? [
              owner ? t('settings.owner') : manager.permissionTemplate?.title,
              t(
                owner || manager.isPermissionActive
                  ? 'settings.active'
                  : 'settings.inactive',
              ),
            ]
              .filter(Boolean)
              .join(' · ')
          : undefined
      }
      back={back}>
      <SettingsState {...resource}>
        {manager && (
          <>
            <SettingsPanel>
              <SettingsRow
                title={t('settings.linkedMember')}
                detail={getMemberDisplayName(manager.member)}
                person={manager.member}
                onPress={!self ? () => setPicker(true) : undefined}
              />
              {!self && manager.member?.id && (
                <SettingsRow
                  title={t('settings.unlinkMember')}
                  onPress={() => setEdit('unlink')}
                />
              )}
            </SettingsPanel>
            <SettingsSectionTitle>
              {t('settings.permission')}
            </SettingsSectionTitle>
            <SettingsPanel>
              <SettingsRow
                title={t('settings.template')}
                detail={
                  owner
                    ? t('settings.owner')
                    : manager.permissionTemplate?.title || ''
                }
                onPress={
                  canEdit
                    ? () => {
                        setTemplate(
                          String(manager.permissionTemplate?.id || ''),
                        );
                        setEdit('template');
                      }
                    : undefined
                }
              />
              {!!manager.permissionTemplate?.description && (
                <SettingsRow
                  title={t('settings.description')}
                  detail={manager.permissionTemplate.description}
                />
              )}
              <SettingsRow
                title={t('settings.scope')}
                detail={
                  allGroups(manager)
                    ? t('settings.allGroups')
                    : manager.permissionScopes
                        ?.map(scope => scope.group?.name)
                        .filter(Boolean)
                        .join(' · ') || t('settings.noGroups')
                }
                onPress={canEdit ? () => setEdit('scope') : undefined}
              />
              <SettingsRow
                title={t('settings.permissionUnits')}
                detail={
                  owner
                    ? t('settings.allPermissions')
                    : (manager.permissionTemplate?.permissionUnits ?? [])
                        .map(unit => unitLabel(t, unit))
                        .join(' · ')
                }
              />
            </SettingsPanel>
            <SettingsSectionTitle>{t('settings.account')}</SettingsSectionTitle>
            <SettingsPanel>
              <SettingsRow
                title={t('settings.joinedAt')}
                detail={manager.joinedAt?.slice(0, 10) || ''}
              />
              <SettingsRow
                title={t('domain.status')}
                detail={t(
                  manager.isPermissionActive || owner
                    ? 'settings.active'
                    : 'settings.inactive',
                )}
                onPress={canEdit ? () => setEdit('status') : undefined}
              />
              {!owner && (
                <SettingsRow
                  title={t(self ? 'settings.leave' : 'settings.removeManager')}
                  destructive
                  onPress={() => setEdit('delete')}
                />
              )}
            </SettingsPanel>
            {edit === 'scope' && (
              <ScopeEditor
                churchId={churchId}
                manager={manager}
                close={close}
                reload={reload}
              />
            )}
            {edit === 'template' && (
              <SettingsEdit
                title={t('settings.template')}
                close={close}
                successMessage={t('toast.saved')}
                disabled={templates.loading || templates.error}
                save={async () => {
                  await management.write(
                    churchId,
                    'patch',
                    `/managers/${id}/${
                      template ? 'assign' : 'unassign'
                    }-permission-template`,
                    template ? {permissionTemplateId: template} : undefined,
                  );
                  reload();
                }}>
                <SettingsState {...templates}>
                  <SelectField
                    label={t('settings.template')}
                    inline
                    value={template}
                    options={[
                      {value: '', label: t('settings.noTemplate')},
                      ...(templates.data ?? [])
                        .filter(item => item.id !== 'owner')
                        .map(item => ({
                          value: String(item.id),
                          label: item.title,
                        })),
                    ]}
                    onChange={setTemplate}
                  />
                </SettingsState>
              </SettingsEdit>
            )}
            {(edit === 'status' || edit === 'delete' || edit === 'unlink') && (
              <SettingsEdit
                presentation={
                  edit === 'delete' ? 'destructiveDialog' : 'dialog'
                }
                title={t(
                  edit === 'status'
                    ? 'domain.status'
                    : edit === 'unlink'
                    ? 'settings.unlinkMember'
                    : self
                    ? 'settings.leave'
                    : 'settings.removeManager',
                )}
                close={close}
                successMessage={t(
                  edit === 'delete' && !self ? 'toast.deleted' : 'toast.saved',
                )}
                label={t('common.confirm')}
                save={async () => {
                  if (edit === 'status')
                    await management.write(
                      churchId,
                      'patch',
                      `/managers/${id}/toggle-permission-activity`,
                    );
                  if (edit === 'unlink')
                    await management.write(
                      churchId,
                      'patch',
                      `/church-users/${id}/unlink-member`,
                    );
                  if (edit !== 'delete') {
                    reload();
                    return;
                  }
                  await management.write(
                    churchId,
                    'patch',
                    `/church-users/${id}/leave-church`,
                  );
                  if (self) onLeave();
                  else {
                    changed();
                    back();
                  }
                }}>
                <MainText fontSize={typography.body}>
                  {t(
                    edit === 'status'
                      ? manager.isPermissionActive
                        ? 'settings.deactivateConfirm'
                        : 'settings.activateConfirm'
                      : 'settings.confirmChange',
                  )}
                </MainText>
              </SettingsEdit>
            )}
            {picker && (
              <MemberPicker
                visible
                churchId={churchId}
                mode="single"
                onClose={() => setPicker(false)}
                onConfirm={items => setPendingMember(items[0])}
              />
            )}
            {pendingMember && (
              <SettingsEdit
                title={t('settings.linkedMember')}
                successMessage={t('toast.saved')}
                close={() => setPendingMember(undefined)}
                save={async () => {
                  await management.write(
                    churchId,
                    'patch',
                    `/church-users/${id}/${
                      manager.member?.id ? 'change-member' : 'link-member'
                    }`,
                    manager.member?.id
                      ? {memberId: pendingMember.id}
                      : {linkMemberId: pendingMember.id},
                  );
                  reload();
                }}>
                <PeopleLabels people={[pendingMember]} />
              </SettingsEdit>
            )}
          </>
        )}
      </SettingsState>
    </SettingsFrame>
  );
}

export function unitLabel(
  t: (key: string, options?: {defaultValue?: string}) => string,
  unit: {domain: string; action: string},
) {
  return `${t(`settings.unitDomains.${unit.domain}`, {
    defaultValue: unit.domain,
  })} · ${t(`settings.${unit.action}`, {defaultValue: unit.action})}`;
}

export default function ManagerSettings({
  churchId,
  churchUserId,
  back,
  joins = false,
  onLeave,
}: Props) {
  const {t} = useTranslation();
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setQuery(name.trim()), 300);
    return () => clearTimeout(timer);
  }, [name]);
  const [active, setActive] = useState<'all' | 'active' | 'inactive'>('all');
  const [filters, setFilters] = useState<{
    from: Date | null;
    to: Date | null;
  }>({from: null, to: null});
  const [draft, setDraft] = useState<typeof filters>();
  const [detail, setDetail] = useState<string>();
  const [request, setRequest] = useState<JoinRequest>();
  const [member, setMember] = useState<Member>();
  const [picker, setPicker] = useState(false);
  const [decision, setDecision] = useState<'approve' | 'reject'>();
  const managers = useSettingsResource(
    () =>
      joins
        ? Promise.resolve([])
        : management.list<Manager>(churchId, '/managers', {
            name: query || undefined,
            orderDirection: 'ASC',
            isPermissionActive:
              active === 'all' ? undefined : active === 'active',
          }),
    JSON.stringify([churchId, joins, query, active]),
  );
  const requests = useSettingsResource(
    () =>
      joins
        ? management.list<JoinRequest>(churchId, '/join', {
            status: 'pending',
            fromCreatedAt: filters.from
              ? getDateStringFromDate(filters.from)
              : undefined,
            toCreatedAt: filters.to
              ? getDateStringFromDate(filters.to)
              : undefined,
          })
        : Promise.resolve([]),
    JSON.stringify([churchId, joins, filters.from, filters.to]),
  );
  const result = joins ? requests : managers;
  const closeRequest = () => {
    setRequest(undefined);
    setMember(undefined);
    setPicker(false);
    setDecision(undefined);
  };
  const foundRequests = requests.data?.filter(
    item =>
      !query ||
      [item.user?.name, item.user?.mobilePhone].some(value =>
        value?.toLocaleLowerCase().includes(query.toLocaleLowerCase()),
      ),
  );
  return (
    <SettingsFrame
      parentTitle={t('settings.title')}
      back={back}
      actions={
        joins && (
          <V2IconButton
            icon="filter"
            label={t('domain.filters')}
            onPress={() => setDraft(filters)}
          />
        )
      }>
      <View style={styles.searchRow}>
        <View style={styles.searchField}>
          <V2SearchInput
            label={t('settings.searchPeople')}
            roomy
            value={name}
            onChange={setName}
          />
        </View>
        {!joins && (
          <View style={styles.statusFilter}>
            <SelectField
              label={t('domain.status')}
              showLabel={false}
              roomy
              value={active}
              options={[
                {value: 'all', label: t('domain.all')},
                {value: 'active', label: t('settings.active')},
                {value: 'inactive', label: t('settings.inactive')},
              ]}
              onChange={setActive}
            />
          </View>
        )}
      </View>
      <SettingsState
        {...result}
        people={!joins}
        empty={joins ? !foundRequests?.length : !managers.data?.length}>
        <SettingsPanel>
          {joins
            ? foundRequests?.map(item => (
                <SettingsRow
                  key={item.id}
                  title={item.user?.name || t('domain.notEntered')}
                  detail={[
                    formatVisibleMobilePhone(item.user?.mobilePhone),
                    item.createdAt?.slice(0, 10),
                  ]}
                  onPress={() => setRequest(item)}
                />
              ))
            : managers.data?.map(item => {
                const owner = item.role === 'owner';
                const isActive = owner || item.isPermissionActive;
                const group = item.member?.group?.name;
                return (
                  <SettingsRow
                    key={item.id}
                    title={managerName(item) || t('domain.notEntered')}
                    person={item.member ?? item.user ?? {}}
                    avatarSize={control.touch}
                    detail={[
                      owner
                        ? t('settings.owner')
                        : item.permissionTemplate?.title,
                      group === CONCEALED_MEMBER_VALUE ? undefined : group,
                      formatVisibleMobilePhone(
                        item.member?.mobilePhone ?? item.user?.mobilePhone,
                      ),
                    ]}
                    trailing={
                      <View
                        style={[
                          styles.statusTag,
                          isActive && styles.activeTag,
                        ]}>
                        <MainText
                          fontSize={typography.caption}
                          fontWeight={600}
                          color={isActive ? colors.accentText : colors.muted}>
                          {t(
                            isActive ? 'settings.active' : 'settings.inactive',
                          )}
                        </MainText>
                      </View>
                    }
                    onPress={() => setDetail(String(item.id))}
                  />
                );
              })}
        </SettingsPanel>
      </SettingsState>
      {draft && (
        <SettingsEdit
          title={t('domain.filters')}
          reset={() => setDraft({from: null, to: null})}
          close={() => setDraft(undefined)}
          disabled={!!(draft.from && draft.to && draft.from > draft.to)}
          save={async () => setFilters(draft)}>
          <View style={styles.joinDateFields}>
            <Field label={t('domain.from')}>
              <DateField
                fieldLabel={t('domain.from')}
                mode="date"
                value={draft.from}
                onChange={from => setDraft({...draft, from})}
                onClear={() => setDraft({...draft, from: null})}
              />
            </Field>
            <Field label={t('domain.to')}>
              <DateField
                fieldLabel={t('domain.to')}
                mode="date"
                value={draft.to}
                onChange={to => setDraft({...draft, to})}
                onClear={() => setDraft({...draft, to: null})}
              />
            </Field>
          </View>
        </SettingsEdit>
      )}
      {detail && (
        <SafeAreaModal
          visible
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setDetail(undefined)}>
          <ManagerDetail
            churchId={churchId}
            id={detail}
            currentId={churchUserId}
            back={() => setDetail(undefined)}
            changed={managers.reload}
            onLeave={onLeave}
          />
        </SafeAreaModal>
      )}
      {request && (
        <SafeAreaModal
          visible
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={closeRequest}>
          <SettingsFrame
            personName={request.user?.name || t('domain.notEntered')}
            parentTitle={t('settings.joinRequests')}
            context={t('settings.pendingApproval')}
            back={closeRequest}>
            <SettingsPanel>
              <SettingsRow
                title={t('domain.phone')}
                detail={formatVisibleMobilePhone(request.user?.mobilePhone)}
              />
              <SettingsRow
                title={t('settings.requestedAt')}
                detail={
                  getDateFromString(request.createdAt || '')
                    ? request.createdAt?.slice(0, 10)
                    : ''
                }
              />
            </SettingsPanel>
            <SettingsSectionTitle>
              {t('settings.linkedMember')}
            </SettingsSectionTitle>
            {!member && (
              <MainText color={colors.muted} fontSize={typography.secondary}>
                {t('settings.joinLinkMemberHint')}
              </MainText>
            )}
            <SettingsPanel>
              <SettingsRow
                title={
                  member
                    ? getMemberDisplayName(member)
                    : t('settings.chooseJoinMember')
                }
                detail={member?.group?.name || undefined}
                person={member}
                onPress={() => setPicker(true)}
              />
            </SettingsPanel>
            <View style={styles.joinDecisions}>
              <SettingsDecisionButton
                label={t('settings.reject')}
                onPress={() => setDecision('reject')}
                destructive
              />
              <SettingsDecisionButton
                label={t('settings.approve')}
                onPress={() =>
                  member ? setDecision('approve') : setPicker(true)
                }
              />
            </View>
            {picker && (
              <MemberPicker
                visible
                churchId={churchId}
                mode="single"
                fullScreen
                title={t('settings.chooseJoinMember')}
                initialSelected={member ? [member] : undefined}
                onClose={() => setPicker(false)}
                onConfirm={items => setMember(items[0])}
              />
            )}
            {decision && (
              <SettingsEdit
                presentation={
                  decision === 'reject' ? 'destructiveDialog' : 'dialog'
                }
                title={t(`settings.${decision}`)}
                close={() => setDecision(undefined)}
                label={t(`settings.${decision}`)}
                successMessage={t(
                  decision === 'approve'
                    ? 'toast.joinApproved'
                    : 'toast.joinRejected',
                )}
                disabled={decision === 'approve' && !member}
                save={async () => {
                  if (decision === 'approve') {
                    if (!member) return;
                    await management.approveJoinRequest(
                      churchId,
                      request.id,
                      member.id,
                    );
                  } else {
                    await management.write(
                      churchId,
                      'patch',
                      `/join/${request.id}/reject`,
                    );
                  }
                  closeRequest();
                  requests.reload();
                }}>
                <MainText fontSize={typography.body}>
                  {decision === 'approve'
                    ? t('settings.approveLinkedJoinHint', {
                        name: getMemberDisplayName(member),
                      })
                    : t('settings.rejectJoinHint')}
                </MainText>
              </SettingsEdit>
            )}
          </SettingsFrame>
        </SafeAreaModal>
      )}
    </SettingsFrame>
  );
}

const styles = StyleSheet.create({
  searchRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  searchField: {flex: 1, minWidth: 0},
  statusFilter: {width: control.touch * 2 + spacing.xl},
  joinDecisions: {flexDirection: 'row', gap: spacing.sm},
  joinDateFields: {gap: spacing.lg, paddingVertical: spacing.sm},
  statusTag: {
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.background,
  },
  activeTag: {backgroundColor: colors.summary},
});
