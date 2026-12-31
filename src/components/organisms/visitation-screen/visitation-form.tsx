import {useAppToast} from '../../atoms/common/popup/app-toast';
import {getTaskStatusColor} from '../../../constants/style/task-status-color';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import {useEffect, useMemo, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {useTranslation} from 'react-i18next';
import {VisitationApi} from '../../../api/visitation/visitation.api';
import {Visitation} from '../../../models/visitation/visitation';
import {Member} from '../../../models/member/member';
import {getDateFromString} from '../../../utils/date';
import {plainTextFromHtml, htmlFromPlainText} from '../../../utils/rich-text';
import {showErrorAlert} from '../../../utils/error-handler';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import V2Disclosure from '../../atoms/common/layout/v2-disclosure';
import V2IconButton, {
  V2Icon,
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import {DESTRUCTIVE} from '../../../constants/style/color';
import {
  Avatar,
  Field,
  SectionTitle,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import BorderInput from '../../atoms/common/input/border-input';
import DateField from '../../atoms/common/date-field/date-field';
import SelectField from '../../atoms/common/input/select-field';
import MemberPicker from './member-picker';
const peoplePreviewLimit = 6;

function PeoplePickerButton({
  label,
  people,
  single = false,
  onPress,
}: {
  label: string;
  people: readonly Member[];
  single?: boolean;
  onPress: () => void;
}) {
  const {t} = useTranslation();
  const first = people[0];
  const remaining = people.length - peoplePreviewLimit;
  const selection = first
    ? single
      ? getMemberDisplayName(first)
      : t('domain.totalMembers', {count: people.length})
    : t('common.select');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${selection}`}
      style={({pressed}) => [
        styles.peoplePicker,
        pressed && styles.peoplePickerPressed,
      ]}
      onPress={onPress}>
      {!first ? (
        <MainText style={styles.pickerContent} color={colors.muted}>
          {selection}
        </MainText>
      ) : single ? (
        <View style={[styles.pickerContent, styles.assignee]}>
          <Avatar uri={first.profileImageUrl} size={control.touch} />
          <View style={domainStyles.cell}>
            <MainText fontSize={typography.body} fontWeight={600}>
              {selection}
            </MainText>
            {!!first.group?.name && (
              <MainText fontSize={typography.label} color={colors.muted}>
                {first.group.name}
              </MainText>
            )}
          </View>
        </View>
      ) : (
        <View style={[styles.pickerContent, styles.peopleChips]}>
          {people.slice(0, peoplePreviewLimit).map(person => (
            <View key={person.id} style={styles.personChip}>
              <Avatar uri={person.profileImageUrl} size={spacing.xl} />
              <MainText
                style={styles.personName}
                numberOfLines={1}
                fontSize={typography.label}>
                {getMemberDisplayName(person)}
              </MainText>
            </View>
          ))}
          {remaining > 0 && (
            <View style={styles.personChip}>
              <MainText fontSize={typography.label} color={colors.accentText}>
                +{remaining}
              </MainText>
            </View>
          )}
        </View>
      )}
      <V2Icon name="next" size={16} color={colors.muted} />
    </Pressable>
  );
}

const parse = (v?: string) => getDateFromString(v || '') ?? new Date();
export default function VisitationForm({
  visible,
  churchId,
  visitation,
  onClose,
  onSaved,
  onPreview,
  onReconcile,
}: {
  visible: boolean;
  churchId?: number;
  visitation?: Visitation | null;
  onClose: () => void;
  onSaved: () => void;
  onPreview?: (visit: Visitation) => void;
  onReconcile?: () => void;
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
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
  const writing = useRef(false);
  const [saveFailed, setSaveFailed] = useState(false);
  useEffect(() => {
    if (!visible || writing.current) return;
    setSaveFailed(false);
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
    if (!churchId || !assignee || !valid || writing.current) return;
    writing.current = true;
    setSaveFailed(false);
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
        if (onPreview) {
          onPreview({
            ...visitation,
            ...body,
            inCharge: assignee,
            members,
            visitationDetails: [
              {...original, ...details},
              ...(visitation.visitationDetails ?? []).slice(1),
            ],
            receiverIds: receivers.map(member => member.id),
            reports: receivers.map(receiver => ({receiver})),
          });
          onClose();
        }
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
      showToast(t('toast.saved'));
      onSaved();
      if (!visitation || !onPreview) onClose();
    } catch (e) {
      if (visitation && onPreview) {
        onPreview(visitation);
        // The edit uses multiple requests. Reload any changes the server already accepted.
        onReconcile?.();
      }
      setSaveFailed(true);
      showErrorAlert(e);
    } finally {
      writing.current = false;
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
      presentationStyle={visitation ? 'overFullScreen' : 'fullScreen'}
      onRequestClose={onClose}>
      <ScreenLayout
        width="form"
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
            <V2IconButton
              icon="check"
              label={t('domain.save')}
              onPress={save}
              loading={saving}
              disabled={!valid}
              emphasis
            />
          </View>
        }>
        <View style={v2SectionStyles.heading}>
          <MainText
            accessibilityRole="header"
            fontSize={typography.title}
            fontWeight={700}>
            {visitation?.title || t('domain.addVisitation')}
          </MainText>
          <MainText style={domainStyles.hint}>
            {t('domain.visitationFormIntro')}
          </MainText>
        </View>
        {saveFailed && (
          <View
            style={[
              v2SectionStyles.panel,
              v2SectionStyles.inset,
              styles.failure,
            ]}
            accessibilityLiveRegion="polite">
            <MainText color={colors.danger} fontWeight={600}>
              {t('domain.saveFailed')}
            </MainText>
            <MainText>{t('domain.savedDraftHint')}</MainText>
          </View>
        )}
        <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
          <Field label={`${t('domain.title')} *`}>
            <BorderInput
              accessibilityLabel={t('domain.title')}
              placeholder={t('placeholder.visitationTitle')}
              value={title}
              onChangeText={setTitle}
              maxLength={100}
            />
          </Field>
          <Field label={`${t('domain.visitedMembers')} *`}>
            <PeoplePickerButton
              label={t('domain.visitedMembers')}
              people={members}
              onPress={() => setPicker('members')}
            />
          </Field>
          <Field label={t('domain.date')}>
            <DateField
              appearance="grouped"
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
                <DateField
                  appearance="grouped"
                  mode="time"
                  value={start}
                  onChange={setStart}
                />
              </Field>
            </View>
            <View style={domainStyles.cell}>
              <Field label={t('domain.endTime')}>
                <DateField
                  appearance="grouped"
                  mode="time"
                  value={end}
                  onChange={setEnd}
                />
              </Field>
            </View>
          </View>
          <Field label={t('domain.to')}>
            <DateField
              appearance="grouped"
              mode="date"
              value={end}
              onChange={setEnd}
            />
          </Field>
          {end.getTime() < start.getTime() && (
            <MainText color={colors.danger}>
              {t('domain.invalidFilterRange')}
            </MainText>
          )}
        </View>
        <SectionTitle>{t('domain.visitationAssignment')}</SectionTitle>
        <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
          <Field label={`${t('domain.assignee')} *`}>
            <PeoplePickerButton
              label={t('domain.assignee')}
              people={assignee ? [assignee] : []}
              single
              onPress={() => setPicker('manager')}
            />
          </Field>
          <Field label={t('domain.receivers')}>
            <PeoplePickerButton
              label={t('domain.receivers')}
              people={receivers}
              onPress={() => setPicker('receivers')}
            />
          </Field>
          <SelectField
            appearance="grouped"
            label={t('domain.status')}
            value={status}
            options={[
              'reserve',
              'inProgress',
              'done',
              'pending',
              'canceled',
            ].map(value => ({
              value,
              label: t(`domain.statuses.${value}`),
              indicatorColor: getTaskStatusColor(value),
            }))}
            onChange={setStatus}
          />
          <SelectField
            appearance="grouped"
            label={t('domain.method')}
            value={method}
            options={['inPerson', 'remote'].map(value => ({
              value,
              label: t(`domain.methods.${value}`),
            }))}
            onChange={setMethod}
          />
        </View>
        <V2Disclosure title={t('domain.visitationRecordSection')}>
          <SectionTitle>{t('domain.content')}</SectionTitle>
          <BorderInput
            multiline
            accessibilityLabel={t('domain.content')}
            placeholder={t('placeholder.visitationContent')}
            value={content}
            onChangeText={setContent}
            backgroundColor={colors.background}
            style={styles.multiline}
          />
          <SectionTitle>{t('domain.prayer')}</SectionTitle>
          <BorderInput
            multiline
            accessibilityLabel={t('domain.prayer')}
            placeholder={t('placeholder.visitationPrayer')}
            value={pray}
            onChangeText={setPray}
            backgroundColor={colors.background}
            style={styles.multiline}
          />
        </V2Disclosure>
        <MemberPicker
          visible={!!picker}
          churchId={churchId}
          mode={picker === 'manager' ? 'single' : 'multi'}
          title={t(
            picker === 'manager'
              ? 'domain.assignee'
              : picker === 'receivers'
              ? 'domain.receivers'
              : 'domain.visitedMembers',
          )}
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

const styles = StyleSheet.create({
  peoplePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: control.height,
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.control,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: colors.surface,
  },
  peoplePickerPressed: {backgroundColor: colors.background},
  pickerContent: {flex: 1, minWidth: 0},
  assignee: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  peopleChips: {flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs},
  personChip: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    minHeight: spacing.xxl,
    gap: spacing.xs,
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.background,
    borderRadius: radius.control,
  },
  personName: {flexShrink: 1},
  failure: {backgroundColor: DESTRUCTIVE.EXTRA_LIGHT},
  multiline: {minHeight: control.multiline, textAlignVertical: 'top'},
});
