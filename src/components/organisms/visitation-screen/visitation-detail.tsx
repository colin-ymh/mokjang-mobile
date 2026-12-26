import {useEffect, useMemo, useState} from 'react';
import {Alert, View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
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
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {
  InfoRow,
  SectionTitle,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import SelectField from '../../atoms/common/input/select-field';
import ScreenState from '../../atoms/common/state/screen-state';
const dateTime = (str: string) => {
  const d = getDateFromString(str);
  return d ? `${getDateStringFromDate(d)} ${getTimeStringFromDate(d)}` : '—';
};
export default function VisitationDetail({
  visible,
  churchId,
  visitationId,
  onClose,
  onDeleted,
  onEdit,
}: {
  visible: boolean;
  churchId?: number;
  visitationId?: string;
  onClose: () => void;
  onDeleted: () => void;
  onEdit?: (v: Visitation) => void;
}) {
  const {t} = useTranslation();
  const api = useMemo(() => new VisitationApi(), []);
  const [visit, setVisit] = useState<Visitation | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(false),
    [attempt, setAttempt] = useState(0),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    if (!visible || !churchId || !visitationId) {
      setVisit(null);
      return;
    }
    setVisit(null);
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
    if (!churchId || !visit || saving) return;
    setSaving(true);
    try {
      await api.editVisitation({
        churchId,
        visitationId: visit.id,
        body: {status: value},
      });
      setVisit(prev => (prev ? {...prev, status: value} : prev));
      onDeleted();
    } catch (e) {
      showErrorAlert(e);
    } finally {
      setSaving(false);
    }
  };
  return (
    <SafeAreaModal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}>
      <ScreenLayout
        scroll
        edges={['top', 'left', 'right', 'bottom']}
        header={
          <PageHeader title={t('domain.visitationInfo')} onBack={onClose} />
        }
        footer={
          visit ? (
            <View style={domainStyles.row}>
              <Button
                variant="secondary"
                width="auto"
                text={t('domain.delete')}
                onPress={remove}
              />
              <View style={domainStyles.cell}>
                <Button
                  text={t('domain.edit')}
                  onPress={() => onEdit?.(visit)}
                />
              </View>
            </View>
          ) : undefined
        }>
        {loading ? (
          <ScreenState kind="loading" />
        ) : error ? (
          <ScreenState kind="error" onRetry={() => setAttempt(v => v + 1)} />
        ) : visit ? (
          <>
            <MainText fontSize={24} fontWeight={700}>
              {visit.title}
            </MainText>
            <SelectField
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
                label: t(`domain.statuses.${value}`, {defaultValue: value}),
              }))}
              onChange={status}
            />
            <InfoRow
              label={t('domain.method')}
              value={t(`domain.methods.${visit.visitationMethod}`, {
                defaultValue: visit.visitationMethod,
              })}
            />
            <InfoRow
              label={t('domain.period')}
              value={`${dateTime(visit.startDate)} – ${dateTime(
                visit.endDate,
              )}`}
            />
            <InfoRow
              label={t('domain.assignee')}
              value={visit.inCharge?.name}
            />
            <InfoRow
              label={t('domain.visitedMembers')}
              value={visit.members?.map(m => m.name).join(' · ')}
            />
            <InfoRow
              label={t('domain.receivers')}
              value={visit.reports?.map(r => r.receiver.name).join(' · ')}
            />
            <View style={[domainStyles.section, domainStyles.divider]}>
              <SectionTitle>{t('domain.content')}</SectionTitle>
              {(visit.visitationDetails ?? []).map((d, i) => (
                <InfoRow
                  key={d.id || i}
                  label={d.member?.name || t('domain.content')}
                  value={plainTextFromHtml(d.visitationContent || '')}
                />
              ))}
            </View>
            <View style={[domainStyles.section, domainStyles.divider]}>
              <SectionTitle>{t('domain.prayer')}</SectionTitle>
              {(visit.visitationDetails ?? []).map((d, i) => (
                <InfoRow
                  key={d.id || i}
                  label={d.member?.name || t('domain.prayer')}
                  value={plainTextFromHtml(d.visitationPray || '')}
                />
              ))}
            </View>
          </>
        ) : null}
      </ScreenLayout>
    </SafeAreaModal>
  );
}
