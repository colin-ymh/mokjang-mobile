import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  management,
  Manager,
  PermissionUnit,
  Template,
} from '../../../api/management/management.api';
import V2IconButton from '../../atoms/common/button/v2-icon-button';
import {MainText} from '../../atoms/common/text/main-text';
import {
  SettingsEdit,
  SettingsField,
  SettingsFrame,
  SettingsPanel,
  SettingsRow,
  SettingsSectionTitle,
  SettingsState,
  useSettingsResource,
} from './settings-ui';

function PermissionRows({
  units,
  selected,
  onToggle,
}: {
  units: PermissionUnit[];
  selected?: number[];
  onToggle?: (id: number) => void;
}) {
  const {t} = useTranslation();
  const domains = new Map<string, PermissionUnit[]>();
  for (const unit of units) {
    const entries = domains.get(unit.domain) ?? [];
    entries.push(unit);
    domains.set(unit.domain, entries);
  }
  return (
    <SettingsPanel>
      {[...domains].map(([domain, entries], index) => {
        const label = t(`settings.unitDomains.${domain}`, {
          defaultValue: domain,
        });
        return (
          <View
            key={domain}
            style={[styles.permissionRow, index > 0 && styles.divider]}>
            <MainText
              style={styles.domain}
              fontSize={typography.body}
              fontWeight={600}>
              {label}
            </MainText>
            <View style={styles.actions}>
              {[...entries]
                .sort(
                  (a, b) =>
                    Number(a.action !== 'read') - Number(b.action !== 'read'),
                )
                .map(unit => {
                  const action = t(
                    `settings.permissionActions.${unit.action}`,
                    {
                      defaultValue: t(`settings.${unit.action}`, {
                        defaultValue: unit.action,
                      }),
                    },
                  );
                  if (!onToggle) {
                    return (
                      <View key={unit.id} style={styles.actionLabel}>
                        <MainText
                          fontSize={typography.secondary}
                          color={colors.muted}>
                          {action}
                        </MainText>
                      </View>
                    );
                  }
                  const checked = selected?.includes(unit.id) ?? false;
                  return (
                    <Pressable
                      key={unit.id}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`${label}, ${action}`}
                      accessibilityState={{checked}}
                      onPress={() => onToggle(unit.id)}
                      style={[
                        styles.actionLabel,
                        styles.toggle,
                        checked && styles.selected,
                      ]}>
                      <MainText
                        fontSize={typography.secondary}
                        color={checked ? colors.surface : colors.text}>
                        {action}
                      </MainText>
                    </Pressable>
                  );
                })}
            </View>
          </View>
        );
      })}
    </SettingsPanel>
  );
}

export default function PermissionSettings({
  churchId,
  back,
}: {
  churchId: number;
  back: () => void;
}) {
  const {t} = useTranslation();
  const [id, setId] = useState<string>();
  const [draft, setDraft] = useState<{
    title: string;
    description: string;
    unitIds: number[];
  }>();
  const [deleting, setDeleting] = useState(false);
  const templates = useSettingsResource(
    () => management.list<Template>(churchId, '/permissions/templates'),
    String(churchId),
  );
  const units = useSettingsResource(
    () => management.list<PermissionUnit>(churchId, '/permissions/units'),
    String(churchId),
  );
  const detail = useSettingsResource(
    () =>
      id && id !== 'owner'
        ? management.get<Template>(churchId, `/permissions/templates/${id}`)
        : Promise.resolve(undefined),
    `${churchId}:${id}`,
  );
  const managers = useSettingsResource(
    () =>
      id && id !== 'owner'
        ? management.list<Manager>(
            churchId,
            `/permissions/templates/${id}/managers`,
          )
        : Promise.resolve([]),
    `${churchId}:${id}`,
  );
  const owner = id === 'owner';
  const template = detail.data;
  const visibleUnits = owner
    ? units.data
    : template?.permissionUnits ??
      units.data?.filter(unit => template?.unitIds?.includes(unit.id));
  const availableUnitIds = (units.data ?? []).map(unit => unit.id);
  const allSelected =
    availableUnitIds.length > 0 &&
    availableUnitIds.every(unitId => draft?.unitIds.includes(unitId));
  const editor = draft && (
    <SettingsEdit
      title={t(id ? 'settings.template' : 'settings.addTemplate')}
      presentation={id ? 'sheet' : 'fullScreen'}
      successMessage={t('toast.saved')}
      close={() => setDraft(undefined)}
      disabled={units.loading || units.error || !draft.title.trim()}
      save={async () => {
        await management.write(
          churchId,
          id ? 'patch' : 'post',
          `/permissions/templates${id ? `/${id}` : ''}`,
          {
            ...draft,
            title: draft.title.trim(),
            description: draft.description.trim(),
          },
        );
        templates.reload();
        detail.reload();
      }}>
      <SettingsField
        label={t('domain.name')}
        value={draft.title}
        onChange={title => setDraft({...draft, title})}
      />
      <SettingsField
        label={t('settings.description')}
        value={draft.description}
        multiline
        onChange={description => setDraft({...draft, description})}
      />
      <View style={styles.permissionHeading}>
        <SettingsSectionTitle>
          {t('settings.permissionUnits')}
        </SettingsSectionTitle>
        <Pressable
          accessibilityRole="button"
          disabled={units.loading || units.error || !units.data?.length}
          onPress={() =>
            setDraft(
              current =>
                current && {
                  ...current,
                  unitIds: availableUnitIds.every(unitId =>
                    current.unitIds.includes(unitId),
                  )
                    ? []
                    : [...new Set([...current.unitIds, ...availableUnitIds])],
                },
            )
          }
          style={styles.selectAll}>
          <MainText
            fontSize={typography.secondary}
            color={
              units.loading || units.error || !units.data?.length
                ? colors.muted
                : colors.accentText
            }>
            {t(
              allSelected
                ? 'settings.clearAllSelections'
                : 'settings.selectAll',
            )}
          </MainText>
        </Pressable>
      </View>
      <SettingsState {...units} empty={!units.data?.length}>
        <PermissionRows
          units={units.data ?? []}
          selected={draft.unitIds}
          onToggle={unitId =>
            setDraft(
              current =>
                current && {
                  ...current,
                  unitIds: current.unitIds.includes(unitId)
                    ? current.unitIds.filter(value => value !== unitId)
                    : [...current.unitIds, unitId],
                },
            )
          }
        />
      </SettingsState>
    </SettingsEdit>
  );
  const closeDetail = () => {
    setDraft(undefined);
    setDeleting(false);
    setId(undefined);
  };
  return (
    <SettingsFrame
      parentTitle={t('settings.title')}
      back={back}
      actions={
        <V2IconButton
          icon="add"
          label={t('settings.addTemplate')}
          onPress={() => setDraft({title: '', description: '', unitIds: []})}
        />
      }>
      <SettingsState {...templates}>
        <SettingsPanel>
          <SettingsRow
            title={t('settings.owner')}
            detail={t('settings.allPermissions')}
            onPress={() => setId('owner')}
          />
          {templates.data
            ?.filter(item => item.id !== 'owner')
            .map(item => (
              <SettingsRow
                key={item.id}
                title={item.title}
                detail={item.description || ''}
                onPress={() => setId(String(item.id))}
              />
            ))}
        </SettingsPanel>
      </SettingsState>
      {!id && editor}
      {id && (
        <SafeAreaModal
          visible
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={closeDetail}>
          <SettingsFrame
            parentTitle={t('settings.template')}
            context={
              template?.description ||
              (owner ? t('settings.allPermissions') : undefined)
            }
            back={closeDetail}
            actions={
              template && (
                <V2IconButton
                  icon="edit"
                  label={t('domain.edit')}
                  onPress={() =>
                    setDraft({
                      title: template.title,
                      description: template.description || '',
                      unitIds:
                        template.permissionUnits?.map(unit => unit.id) ??
                        template.unitIds ??
                        [],
                    })
                  }
                />
              )
            }>
            <SettingsState {...(owner ? units : detail)}>
              {template && (
                <SettingsPanel>
                  <SettingsRow
                    title={t('domain.name')}
                    detail={template.title}
                  />
                  <SettingsRow
                    title={t('settings.description')}
                    detail={template.description || ''}
                  />
                </SettingsPanel>
              )}
              <SettingsSectionTitle>
                {t('settings.permissionUnits')}
              </SettingsSectionTitle>
              <SettingsState
                {...units}
                loading={!visibleUnits && units.loading}
                error={!visibleUnits && units.error}
                empty={!visibleUnits?.length}>
                <PermissionRows units={visibleUnits ?? []} />
              </SettingsState>
            </SettingsState>
            {!owner && (
              <>
                <SettingsSectionTitle>
                  {t('settings.manager')}
                </SettingsSectionTitle>
                <SettingsState
                  {...managers}
                  people
                  empty={!managers.data?.length}>
                  <SettingsPanel>
                    {managers.data?.map(person => (
                      <SettingsRow
                        key={person.id}
                        person={person.member ?? person.user}
                        title={
                          getMemberDisplayName(person.member) ||
                          person.user?.name ||
                          t('domain.notEntered')
                        }
                        detail={t(
                          person.isPermissionActive
                            ? 'settings.active'
                            : 'settings.inactive',
                        )}
                      />
                    ))}
                  </SettingsPanel>
                </SettingsState>
                {!!template && (
                  <SettingsPanel>
                    <SettingsRow
                      title={t('settings.deleteTemplate')}
                      destructive
                      onPress={() => setDeleting(true)}
                    />
                  </SettingsPanel>
                )}
              </>
            )}
            {editor}
            {deleting && (
              <SettingsEdit
                presentation="destructiveDialog"
                title={t('settings.deleteTemplate')}
                close={() => setDeleting(false)}
                label={t('common.confirm')}
                successMessage={t('toast.deleted')}
                save={async () => {
                  await management.write(
                    churchId,
                    'delete',
                    `/permissions/templates/${id}`,
                  );
                  setId(undefined);
                  templates.reload();
                }}>
                <MainText fontSize={typography.body}>
                  {t('settings.confirmChange')}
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
  permissionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  divider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  domain: {flexShrink: 1},
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.control,
    backgroundColor: colors.background,
  },
  toggle: {
    minHeight: control.touch,
    paddingHorizontal: spacing.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: {backgroundColor: colors.primary, borderColor: colors.primary},
  permissionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  selectAll: {
    minHeight: control.touch,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
});
