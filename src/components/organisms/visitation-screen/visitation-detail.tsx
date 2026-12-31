import {useAppToast} from '../../atoms/common/popup/app-toast';
import {getTaskStatusColor} from '../../../constants/style/task-status-color';
import VisitationEdit from './visitation-edit';
import {useEffect, useMemo, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {AdaptiveDetail} from '../../atoms/common/layout/adaptive-layout';
import {useTranslation} from 'react-i18next';
import {VisitationApi} from '../../../api/visitation/visitation.api';
import {Visitation} from '../../../models/visitation/visitation';
import {
  getDateFromString,
  getDateStringFromDate,
  getTimeStringFromDate,
} from '../../../utils/date';
import {plainTextFromHtml} from '../../../utils/rich-text';
import {showErrorAlert} from '../../../utils/error-handler';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import V2IconButton, {
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {
  Field,
  InfoRow,
  PeopleLabels,
  SectionTitle,
} from '../../atoms/common/layout/domain-elements';
import {
  colors,
  control,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {MainText} from '../../atoms/common/text/main-text';
import SelectField from '../../atoms/common/input/select-field';
import {Skeleton, SkeletonBlock} from '../../atoms/common/state/skeleton';
import ScreenState from '../../atoms/common/state/screen-state';
const dateTime = (str: string) => {
  const d = getDateFromString(str);
  return d ? `${getDateStringFromDate(d)} ${getTimeStringFromDate(d)}` : '—';
};
export default function VisitationDetail({
  visible,
  inline = false,
  churchId,
  visitationId,
  onClose,
  onDeleted,
  onUpdated,
  onPreview,
}: {
  visible: boolean;
  inline?: boolean;
  churchId?: number;
  visitationId?: string;
  onClose: () => void;
  onDeleted: () => void;
  onUpdated: () => void;
  onPreview?: (visit: Visitation) => void;
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const [editing, setEditing] = useState(false);
  const [editorInline, setEditorInline] = useState(false);
  const api = useMemo(() => new VisitationApi(), []);
  const [visit, setVisit] = useState<Visitation | null>(null),
    [loading, setLoading] = useState(
      Boolean(visible && churchId && visitationId),
    ),
    [error, setError] = useState(false),
    [attempt, setAttempt] = useState(0),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    if (!visible || !churchId || !visitationId) {
      setVisit(null);
      setEditing(false);
      return;
    }
    setVisit(previous => (previous?.id === visitationId ? previous : null));
    setLoading(true);
    setError(false);
    api
      .getVisitation({churchId, visitationId})
      .then(r => {
        if (active) setVisit(r.data.data ?? r.data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [visible, churchId, visitationId, api, attempt]);
  const remove = () => {
    if (!churchId || !visit) return;
    Alert.alert(t('domain.delete'), visit.title, [
      {text: t('domain.cancel'), style: 'cancel'},
      {
        text: t('domain.delete'),
        style: 'destructive',
        onPress: async () => {
          try {
            await api.deleteVisitation({churchId, visitationId: visit.id});
            showToast(t('toast.deleted'));
            onDeleted();
            onClose();
          } catch (e) {
            showErrorAlert(e);
          }
        },
      },
    ]);
  };
  const status = async (value: string) => {
    if (!churchId || !visit || saving || visit.status === value) return;
    const previous = visit;
    const next = {...visit, status: value};
    setSaving(true);
    setVisit(next);
    onPreview?.(next);
    try {
      await api.editVisitation({
        churchId,
        visitationId: visit.id,
        body: {status: value},
      });
      onUpdated();
    } catch (reason) {
      setVisit(current => (current === next ? previous : current));
      onPreview?.(previous);
      showErrorAlert(reason);
    } finally {
      setSaving(false);
    }
  };
  const details = visit?.visitationDetails ?? [];
  return (
    <AdaptiveDetail
      visible={visible}
      inline={editing ? editorInline : inline}
      onClose={onClose}>
      <ScreenLayout
        grouped
        scroll
        edges={['top', 'left', 'right', 'bottom']}
        floatingHeader={
          <View pointerEvents="box-none" style={v2ActionStyles.bar}>
            <V2IconButton
              icon="back"
              label={t('common.back')}
              onPress={onClose}
            />
            {visit && (
              <View pointerEvents="box-none" style={v2ActionStyles.group}>
                <V2IconButton
                  icon="edit"
                  label={t('domain.edit')}
                  disabled={saving}
                  onPress={() => {
                    setEditorInline(inline);
                    setEditing(true);
                  }}
                />
                <V2IconButton
                  icon="trash"
                  label={t('domain.delete')}
                  destructive
                  disabled={saving}
                  onPress={remove}
                />
              </View>
            )}
          </View>
        }>
        {loading && !visit ? (
          <Skeleton>
            <View style={v2SectionStyles.heading}>
              <SkeletonBlock width="67%" height={typography.title} />
              <SkeletonBlock width="78%" />
            </View>
            <View style={styles.infoHeading}>
              <SkeletonBlock width="32%" height={typography.section} />
              <SkeletonBlock width={72} />
            </View>
            <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
              <SkeletonBlock width="38%" />
              <SkeletonBlock width="52%" />
              <SkeletonBlock width="45%" />
            </View>
            <SectionTitle>{t('domain.visitationRecordSection')}</SectionTitle>
            <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
              <SkeletonBlock width="64%" />
              <SkeletonBlock width="48%" />
            </View>
          </Skeleton>
        ) : error ? (
          <ScreenState
            kind="error"
            onRetry={() => setAttempt(value => value + 1)}
          />
        ) : visit ? (
          <>
            <View style={v2SectionStyles.heading}>
              <MainText
                accessibilityRole="header"
                fontSize={typography.title}
                fontWeight={700}>
                {visit.title}
              </MainText>
              <MainText color={colors.muted}>
                {dateTime(visit.startDate)} – {dateTime(visit.endDate)}
              </MainText>
            </View>
            <View style={styles.infoHeading}>
              <View style={styles.infoTitle}>
                <SectionTitle>{t('domain.visitationInfo')}</SectionTitle>
              </View>
              <View style={styles.status}>
                <SelectField
                  surface="plain"
                  showLabel={false}
                  label={t('domain.status')}
                  disabled={saving}
                  value={visit.status}
                  options={Array.from(
                    new Set([
                      'reserve',
                      'inProgress',
                      'done',
                      'pending',
                      'canceled',
                      visit.status,
                    ]),
                  ).map(value => ({
                    value,
                    indicatorColor: getTaskStatusColor(value),
                    label: t(`domain.statuses.${value}`, {defaultValue: value}),
                  }))}
                  onChange={status}
                />
              </View>
            </View>
            <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
              <InfoRow
                label={t('domain.method')}
                value={t(`domain.methods.${visit.visitationMethod}`, {
                  defaultValue: visit.visitationMethod,
                })}
              />
              {[
                {
                  label: t('domain.assignee'),
                  people: visit.inCharge ? [visit.inCharge] : [],
                },
                {
                  label: t('domain.visitedMembers'),
                  people: visit.members ?? [],
                },
                {
                  label: t('domain.receivers'),
                  people: visit.reports?.map(report => report.receiver) ?? [],
                },
              ].map(({label, people}) =>
                people.length ? (
                  <Field key={label} label={label}>
                    <PeopleLabels people={people} />
                  </Field>
                ) : (
                  <InfoRow key={label} label={label} />
                ),
              )}
            </View>
            <SectionTitle>{t('domain.visitationRecordSection')}</SectionTitle>
            <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
              {details.length > 0 ? (
                <>
                  <SectionTitle>{t('domain.content')}</SectionTitle>
                  {details.map((detail, index) => (
                    <InfoRow
                      key={detail.id || index}
                      label={
                        detail.member ? (
                          <PeopleLabels people={[detail.member]} />
                        ) : (
                          t('domain.content')
                        )
                      }
                      value={plainTextFromHtml(detail.visitationContent || '')}
                    />
                  ))}
                  <SectionTitle>{t('domain.prayer')}</SectionTitle>
                  {details.map((detail, index) => (
                    <InfoRow
                      key={detail.id || index}
                      label={
                        detail.member ? (
                          <PeopleLabels people={[detail.member]} />
                        ) : (
                          t('domain.prayer')
                        )
                      }
                      value={plainTextFromHtml(detail.visitationPray || '')}
                    />
                  ))}
                </>
              ) : (
                <>
                  <InfoRow label={t('domain.content')} />
                  <InfoRow label={t('domain.prayer')} />
                </>
              )}
            </View>
          </>
        ) : null}
      </ScreenLayout>
      <VisitationEdit
        visible={visible && editing}
        churchId={churchId}
        visitation={visit}
        onClose={() => setEditing(false)}
        onPreview={next => {
          setVisit(current => (current?.id === next.id ? next : current));
          onPreview?.(next);
        }}
        onReconcile={() => {
          setAttempt(value => value + 1);
          onUpdated();
        }}
        onUpdated={() => {
          setAttempt(value => value + 1);
          onUpdated();
        }}
      />
    </AdaptiveDetail>
  );
}

const styles = StyleSheet.create({
  infoHeading: {
    minHeight: control.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  infoTitle: {flex: 1, minWidth: 0},
  status: {maxWidth: '50%'},
});
