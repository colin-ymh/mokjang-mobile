import {useEffect, useMemo, useState} from 'react';
import {View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {useTranslation} from 'react-i18next';
import {Member, CreateMemberBody} from '../../../models/member/member';
import {MemberApi} from '../../../api/member/member.api';
import {showErrorAlert} from '../../../utils/error-handler';
import {getDateFromString, getDateStringFromDate} from '../../../utils/date';
import {getFormattedMobilePhone} from '../../../utils/format';
import ScreenLayout, {
  PageHeader,
} from '../../atoms/common/layout/screen-layout';
import {
  Field,
  SectionTitle,
  Avatar,
  domainStyles,
} from '../../atoms/common/layout/domain-elements';
import {MainText} from '../../atoms/common/text/main-text';
import BorderInput from '../../atoms/common/input/border-input';
import DateField from '../../atoms/common/date-field/date-field';
import SelectField from '../../atoms/common/input/select-field';
import Button from '../../atoms/common/button/button';
import SectionTabs from '../../atoms/common/tabs/section-tabs';
const initial = (member?: Member | null): CreateMemberBody => ({
  name: member?.name || '',
  mobilePhone: member?.mobilePhone || '',
  gender: member?.gender || undefined,
  birth: member?.birth
    ? getDateStringFromDate(getDateFromString(member.birth))
    : undefined,
  isLunar: member?.isLunar || false,
  occupation: member?.occupation || '',
  marriage: member?.marriage || undefined,
  detailMarriage: member?.detailMarriage || '',
  baptism: member?.baptism || undefined,
  homePhone: member?.homePhone || '',
  previousChurch: member?.previousChurch || '',
  school: member?.school || '',
  address: member?.address || '',
  detailAddress: member?.detailAddress || '',
  registeredAt: member?.registeredAt
    ? getDateStringFromDate(getDateFromString(member.registeredAt))
    : undefined,
});
export default function MemberForm({
  visible,
  churchId,
  member,
  onClose,
  onSaved,
}: {
  visible: boolean;
  churchId?: number;
  member?: Member | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const {t} = useTranslation();
  const api = useMemo(() => new MemberApi(), []);
  const [form, setForm] = useState(initial(member)),
    [saving, setSaving] = useState(false);
  useEffect(() => {
    if (visible) setForm(initial(member));
  }, [visible, member]);
  const update = <K extends keyof CreateMemberBody>(
    key: K,
    value: CreateMemberBody[K],
  ) => setForm(prev => ({...prev, [key]: value}));
  const concealed = (value?: string) => value === 'CONCEALED';
  const phoneHidden = concealed(member?.mobilePhone);
  const canSave =
    !!form.name.trim() &&
    (phoneHidden || /^010\d{8}$/.test(form.mobilePhone.replace(/\D/g, ''))) &&
    !saving;
  const save = async () => {
    if (!churchId || !canSave) return;
    setSaving(true);
    try {
      const body = {
        ...form,
        name: form.name.trim(),
        mobilePhone: form.mobilePhone.replace(/\D/g, ''),
      };
      if (member) {
        const original = initial(member);
        const changes = Object.fromEntries(
          Object.entries(body).filter(
            ([k, v]) =>
              !concealed(member[k as keyof Member] as string) &&
              v !== original[k as keyof CreateMemberBody],
          ),
        );
        await api.updateMember({churchId, memberId: member.id, body: changes});
      } else
        await api.createMember({
          churchId,
          body: Object.fromEntries(
            Object.entries(body).filter(([, v]) => v !== undefined && v !== ''),
          ) as CreateMemberBody,
        });
      onSaved();
      onClose();
    } catch (e) {
      showErrorAlert(e);
    } finally {
      setSaving(false);
    }
  };
  const input = (
    key:
      | 'name'
      | 'mobilePhone'
      | 'occupation'
      | 'school'
      | 'address'
      | 'detailAddress'
      | 'homePhone'
      | 'previousChurch'
      | 'detailMarriage',
    label: string,
    phone = false,
  ) => (
    <Field label={label}>
      <BorderInput
        accessibilityLabel={label}
        value={concealed(form[key]) ? '—' : form[key] || ''}
        readOnly={concealed(form[key])}
        keyboardType={phone ? 'phone-pad' : 'default'}
        onChangeText={v => update(key, phone ? getFormattedMobilePhone(v) : v)}
      />
    </Field>
  );
  const date = (key: 'birth' | 'registeredAt', label: string) => (
    <Field label={label}>
      {form[key] ? (
        <View style={domainStyles.row}>
          <View style={domainStyles.cell}>
            <DateField
              mode="date"
              value={getDateFromString(form[key] || '') ?? new Date()}
              maximumDate={key === 'birth' ? new Date() : undefined}
              onChange={v => update(key, getDateStringFromDate(v))}
            />
          </View>
          <Button
            text={t('domain.clearDate')}
            variant="secondary"
            width="auto"
            onPress={() => update(key, '')}
          />
        </View>
      ) : (
        <Button
          text={t('common.select')}
          variant="secondary"
          onPress={() => update(key, getDateStringFromDate(new Date()))}
        />
      )}
    </Field>
  );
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
            title={t(member ? 'domain.editTitle' : 'domain.addTitle')}
            onBack={onClose}
          />
        }
        footer={
          <Button
            text={t('domain.save')}
            loading={saving}
            disabled={!canSave}
            onPress={save}
          />
        }>
        <MainText style={domainStyles.hint}>
          {t(member ? 'domain.editIntro' : 'domain.registerIntro')}
        </MainText>
        <Avatar uri={member?.profileImageUrl} size={64} />
        <SectionTitle>{t('domain.basic')}</SectionTitle>
        {input('name', `${t('domain.name')} *`)}
        {input('mobilePhone', `${t('domain.phone')} *`, true)}
        {date('birth', t('domain.birth'))}
        <SectionTabs
          options={[
            {value: 'solar', label: t('domain.solar')},
            {value: 'lunar', label: t('domain.lunar')},
          ]}
          value={form.isLunar ? 'lunar' : 'solar'}
          onChange={v => update('isLunar', v === 'lunar')}
        />
        <SelectField
          label={t('domain.gender')}
          value={form.gender}
          options={[
            {value: 'male', label: t('domain.male')},
            {value: 'female', label: t('domain.female')},
          ]}
          onChange={v => update('gender', v)}
        />
        <View style={[domainStyles.section, domainStyles.divider]}>
          <SectionTitle>{t('domain.church')}</SectionTitle>
          {date('registeredAt', t('domain.registeredAt'))}
          <SelectField
            label={t('domain.baptism')}
            value={form.baptism}
            disabled={concealed(form.baptism)}
            options={[
              'none',
              'baptized',
              'immersionBaptism',
              'infantBaptism',
              'catechumenate',
              'confirmation',
            ].map(value => ({
              value,
              label: t(`domain.baptismValues.${value}`),
            }))}
            onChange={value => update('baptism', value)}
          />
          {input('previousChurch', t('domain.previousChurch'))}
        </View>
        <View style={[domainStyles.section, domainStyles.divider]}>
          <SectionTitle>{t('domain.personal')}</SectionTitle>
          {input('occupation', t('domain.occupation'))}
          {input('school', t('domain.school'))}
          {input('address', t('domain.address'))}
          {input('detailAddress', t('domain.detailAddress'))}
          {input('homePhone', t('domain.homePhone'))}
          <SelectField
            label={t('domain.marriage')}
            value={form.marriage}
            disabled={concealed(form.marriage)}
            options={['married', 'single', 'marriageNone'].map(value => ({
              value,
              label: t(`domain.marriageValues.${value}`),
            }))}
            onChange={value => update('marriage', value)}
          />
          {input('detailMarriage', t('domain.detailMarriage'))}
        </View>
      </ScreenLayout>
    </SafeAreaModal>
  );
}
