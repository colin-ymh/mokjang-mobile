import {useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {useTranslation} from 'react-i18next';
import {VisitationApi} from '../../../api/visitation/visitation.api';
import {Visitation} from '../../../models/visitation/visitation';
import {Member} from '../../../models/member/member';
import {getDateFromString} from '../../../utils/date';
import {plainTextFromHtml, htmlFromPlainText} from '../../../utils/rich-text';
import {showErrorAlert} from '../../../utils/error-handler';
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {
  Field,
  SectionTitle,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import BorderInput from '../../atoms/common/input/border-input';
import DateField from '../../atoms/common/date-field/date-field';
import SelectField from '../../atoms/common/input/select-field';
import MemberPicker from './member-picker';
const parse = (v?: string) => getDateFromString(v || '') ?? new Date();
export default function VisitationForm({
  visible,
  churchId,
  visitation,
  onClose,
  onSaved,
}: {
  visible: boolean;
  churchId?: number;
  visitation?: Visitation | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {t} = useTranslation();
  const api = useMemo(() => new VisitationApi(), []);
  const [title, setTitle] = useState(''),
    [start, setStart] = useState(new Date()),
    [end, setEnd] = useState(new Date()),
    [assignee, setAssignee] = useState<Member>(),
    [members, setMembers] = useState<Member[]>([]),
    [receivers, setReceivers] = useState<Member[]>([]),
    [content, setContent] = useState(''),
    [pray, setPray] = useState(''),
    [status, setStatus] = useState('reserve'),
    [method, setMethod] = useState('inPerson'),
    [picker, setPicker] = useState<'members' | 'manager' | 'receivers'>(),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setTitle(visitation?.title || '');
    setStart(parse(visitation?.startDate));
    setEnd(
      visitation?.endDate
        ? parse(visitation.endDate)
        : new Date(Date.now() + 3600000),
    );
    setAssignee(visitation?.inCharge || undefined);
    setMembers(visitation?.members || []);
    setReceivers(visitation?.reports?.map(report => report.receiver) || []);
    setContent(
      plainTextFromHtml(
        visitation?.visitationDetails?.[0]?.visitationContent || '',
      ),
    );
    setPray(
      plainTextFromHtml(
        visitation?.visitationDetails?.[0]?.visitationPray || '',
      ),
    );
    setStatus(visitation?.status || 'reserve');
    setMethod(visitation?.visitationMethod || 'inPerson');
  }, [visible, visitation]);
  const valid =
    !!title.trim() &&
    !!assignee &&
    members.length > 0 &&
    end.getTime() >= start.getTime() &&
    !saving;
  const save = async () => {
    if (!churchId || !assignee || !valid) return;
    setSaving(true);
    try {
      const body = {
        title: title.trim(),
        status,
        visitationMethod: method,
        inChargeId: assignee.id,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        memberIds: members.map(m => m.id),
      };
      const original = visitation?.visitationDetails?.[0];
      const details = {
        visitationContent:
          original &&
          content === plainTextFromHtml(original.visitationContent || '')
            ? original.visitationContent
            : htmlFromPlainText(content),
        visitationPray:
          original && pray === plainTextFromHtml(original.visitationPray || '')
            ? original.visitationPray
            : htmlFromPlainText(pray),
      };
      if (visitation) {
        await api.editVisitation({churchId, visitationId: visitation.id, body});
        const old = visitation.visitationDetails?.[0];
        if (
          details.visitationContent !== (old?.visitationContent || '') ||
          details.visitationPray !== (old?.visitationPray || '')
        )
          await api.editVisitationDetails({
            churchId,
            visitationId: visitation.id,
            body: details,
          });
        const before =
          visitation.receiverIds ??
          visitation.reports?.map(r => r.receiver.id) ??
          [];
        const after = receivers.map(m => m.id);
        await api.updateReceivers({
          churchId,
          visitationId: visitation.id,
          receiverIds: after.filter(id => !before.includes(id)),
        });
        await api.updateReceivers({
          churchId,
          visitationId: visitation.id,
          receiverIds: before.filter(id => !after.includes(id)),
          remove: true,
        });
      } else
        await api.createVisitation({
          churchId,
          body: {
            ...body,
            visitationDetails: [details],
            receiverIds: receivers.map(m => m.id),
          },
        });
      onSaved();
      onClose();
    } catch (e) {
      showErrorAlert(e);
    } finally {
      setSaving(false);
    }
  };
  const choose = (value: Member[]) => {
    if (picker === 'manager') setAssignee(value[0]);
    else if (picker === 'members') setMembers(value);
    else if (picker === 'receivers') setReceivers(value);
    setPicker(undefined);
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
          <PageHeader
            title={t(
              visitation ? 'domain.editVisitation' : 'domain.addVisitation',
            )}
            onBack={onClose}
          />
        }
        footer={
          <Button
            text={t('domain.save')}
            loading={saving}
            disabled={!valid}
            onPress={save}
          />
        }>
        <MainText style={domainStyles.hint}>
          {t('domain.visitationIntro')}
        </MainText>
        <Field label={`${t('domain.title')} *`}>
          <BorderInput value={title} onChangeText={setTitle} maxLength={100} />
        </Field>
        <Field label={`${t('domain.visitedMembers')} *`}>
          <Button
            variant="secondary"
            text={members.map(m => m.name).join(' · ') || t('common.select')}
            onPress={() => setPicker('members')}
          />
        </Field>
        <Field label={t('domain.date')}>
          <DateField
            mode="date"
            value={start}
            onChange={d => {
              const days = end.getTime() - start.getTime();
              setStart(d);
              setEnd(new Date(d.getTime() + Math.max(0, days)));
            }}
          />
        </Field>
        <View style={domainStyles.row}>
          <View style={domainStyles.cell}>
            <Field label={t('domain.startTime')}>
              <DateField mode="time" value={start} onChange={setStart} />
            </Field>
          </View>
          <View style={domainStyles.cell}>
            <Field label={t('domain.endTime')}>
              <DateField mode="time" value={end} onChange={setEnd} />
            </Field>
          </View>
        </View>
        <Field label={t('domain.to')}>
          <DateField mode="date" value={end} onChange={setEnd} />
        </Field>
        <Field label={`${t('domain.assignee')} *`}>
          <Button
            variant="secondary"
            text={assignee?.name || t('common.select')}
            onPress={() => setPicker('manager')}
          />
        </Field>
        <Field label={t('domain.receivers')}>
          <Button
            variant="secondary"
            text={receivers.map(m => m.name).join(' · ') || t('common.select')}
            onPress={() => setPicker('receivers')}
          />
        </Field>
        <SelectField
          label={t('domain.status')}
          value={status}
          options={['reserve', 'inProgress', 'done', 'pending', 'canceled'].map(
            value => ({value, label: t(`domain.statuses.${value}`)}),
          )}
          onChange={setStatus}
        />
        <SelectField
          label={t('domain.method')}
          value={method}
          options={['inPerson', 'remote'].map(value => ({
            value,
            label: t(`domain.methods.${value}`),
          }))}
          onChange={setMethod}
        />
        <View style={[domainStyles.section, domainStyles.divider]}>
          <SectionTitle>{t('domain.content')}</SectionTitle>
          <BorderInput
            multiline
            accessibilityLabel={t('domain.content')}
            value={content}
            onChangeText={setContent}
            style={{minHeight: 140, textAlignVertical: 'top'}}
          />
        </View>
        <View style={[domainStyles.section, domainStyles.divider]}>
          <SectionTitle>{t('domain.prayer')}</SectionTitle>
          <BorderInput
            multiline
            accessibilityLabel={t('domain.prayer')}
            value={pray}
            onChangeText={setPray}
            style={{minHeight: 140, textAlignVertical: 'top'}}
          />
        </View>
        <MemberPicker
          visible={!!picker}
          churchId={churchId}
          mode={picker === 'manager' ? 'single' : 'multi'}
          initialSelected={
            picker === 'manager'
              ? assignee
                ? [assignee]
                : []
              : picker === 'members'
              ? members
              : receivers
          }
          onClose={() => setPicker(undefined)}
          onConfirm={choose}
        />
      </ScreenLayout>
    </SafeAreaModal>
  );
}
