import {CONCEALED_MEMBER_VALUE} from '../../../constants/member-privacy';
import {useAppToast} from '../../atoms/common/popup/app-toast';
import {getMemberDisplayName} from '../../../utils/member-display-name';
import {useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {useTranslation} from 'react-i18next';
import {Member, CreateMemberBody} from '../../../models/member/member';
import {MemberApi} from '../../../api/member/member.api';
import {uploadMemberPhoto} from '../../../api/member/upload-member-photo';
import MemberPhotoPicker from '../../molecules/member/member-photo-picker';
import {showErrorAlert} from '../../../utils/error-handler';
import {getDateFromString, getDateStringFromDate} from '../../../utils/date';
import {getFormattedMobilePhone} from '../../../utils/format';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import V2Disclosure from '../../atoms/common/layout/v2-disclosure';
import V2IconButton, {
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import {colors, spacing, typography} from '../../../constants/style/tokens';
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
import SectionTabs from '../../atoms/common/tabs/section-tabs';
const DEFAULT_BIRTH_DATE = new Date(2000, 0, 1);
const concealed = (value?: string) => value === CONCEALED_MEMBER_VALUE;
const initial = (member?: Member | null): CreateMemberBody => ({
  name: member?.name || '',
  mobilePhone: concealed(member?.mobilePhone)
    ? CONCEALED_MEMBER_VALUE
    : getFormattedMobilePhone(member?.mobilePhone ?? ''),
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
  onPreview,
}: {
  visible: boolean;
  churchId?: number;
  member?: Member | null;
  onClose: () => void;
  onSaved: () => void;
  onPreview?: (update: Member) => void;
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const api = useMemo(() => new MemberApi(), []);
  const [form, setForm] = useState(initial(member)),
    [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [dateValidity, setDateValidity] = useState({
    birth: true,
    registeredAt: true,
  });
  const writing = useRef(false);
  const [photo, setPhoto] = useState('');
  const [uploadedPhoto, setUploadedPhoto] = useState('');
  useEffect(() => {
    if (visible && !writing.current) {
      setForm(initial(member));
      setSaveFailed(false);
      setDateValidity({birth: true, registeredAt: true});
      setPhoto('');
      setUploadedPhoto('');
    }
  }, [visible, member]);
  const update = <K extends keyof CreateMemberBody>(
    key: K,
    value: CreateMemberBody[K],
  ) => setForm(prev => ({...prev, [key]: value}));
  const phoneHidden = concealed(member?.mobilePhone);
  const canSave =
    !!form.name.trim() &&
    (phoneHidden || /^010\d{8}$/.test(form.mobilePhone.replace(/\D/g, ''))) &&
    dateValidity.birth &&
    dateValidity.registeredAt &&
    !saving;
  const save = async () => {
    if (!churchId || !canSave || writing.current) return;
    writing.current = true;
    setSaveFailed(false);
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
              v !==
                (k === 'mobilePhone'
                  ? original.mobilePhone.replace(/\D/g, '')
                  : original[k as keyof CreateMemberBody]),
          ),
        );
        if (onPreview) {
          onPreview({
            ...member,
            ...changes,
            ...(photo ? {profileImageUrl: photo} : {}),
          });
          onClose();
        }
        if (photo) {
          const photoUrl =
            uploadedPhoto || (await uploadMemberPhoto(churchId, photo));
          setUploadedPhoto(photoUrl);
          changes.profileImageUrl = photoUrl;
        }
        await api.updateMember({churchId, memberId: member.id, body: changes});
      } else
        await api.createMember({
          churchId,
          body: Object.fromEntries(
            Object.entries(body).filter(([, v]) => v !== undefined && v !== ''),
          ) as CreateMemberBody,
        });
      showToast(t('toast.saved'));
      onSaved();
      if (!member || !onPreview) onClose();
    } catch (e) {
      if (member && onPreview)
        onPreview({...member, profileImageUrl: member.profileImageUrl});
      setSaveFailed(true);
      showErrorAlert(e);
    } finally {
      writing.current = false;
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
        testID={`member-field-${key}`}
        placeholder={t(`placeholder.${key}`)}
        value={concealed(form[key]) ? t('domain.privateInfo') : form[key] || ''}
        readOnly={concealed(form[key])}
        backgroundColor={colors.background}
        keyboardType={phone ? 'phone-pad' : 'default'}
        onChangeText={v => update(key, phone ? getFormattedMobilePhone(v) : v)}
      />
    </Field>
  );
  const date = (key: 'birth' | 'registeredAt', label: string) => (
    <Field label={label}>
      <DateField
        appearance="grouped"
        fieldLabel={label}
        mode="date"
        value={getDateFromString(form[key] || '')}
        maximumDate={key === 'birth' ? new Date() : undefined}
        initialDate={key === 'birth' ? DEFAULT_BIRTH_DATE : undefined}
        onChange={v => update(key, getDateStringFromDate(v))}
        onClear={() => update(key, '')}
        onValidityChange={valid =>
          setDateValidity(previous => ({...previous, [key]: valid}))
        }
      />
    </Field>
  );
  return (
    <SafeAreaModal
      visible={visible}
      animationType="slide"
      presentationStyle={member ? 'overFullScreen' : 'fullScreen'}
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
              disabled={!canSave}
              emphasis
            />
          </View>
        }>
        {member ? (
          <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
            <View style={domainStyles.row}>
              <Avatar uri={photo || member.profileImageUrl} size={76} />
              <View style={domainStyles.cell}>
                <MainText
                  accessibilityRole="header"
                  fontSize={typography.title}
                  fontWeight={700}>
                  {getMemberDisplayName({
                    ...member,
                    name: form.name || member.name,
                  })}
                </MainText>
                <MainText color={colors.muted} style={styles.affiliation}>
                  {member.group?.name && !concealed(member.group.name)
                    ? member.group.name
                    : t('domain.affiliationNotEntered')}
                </MainText>
              </View>
            </View>
            {!concealed(member.profileImageUrl) && (
              <MemberPhotoPicker
                hasPhoto={Boolean(photo || member.profileImageUrl)}
                disabled={saving}
                onSelect={image => {
                  setPhoto(image);
                  setUploadedPhoto('');
                }}
              />
            )}
          </View>
        ) : (
          <View style={v2SectionStyles.heading}>
            <MainText
              accessibilityRole="header"
              fontSize={typography.title}
              fontWeight={700}>
              {t('domain.addTitle')}
            </MainText>
            <MainText style={domainStyles.hint}>
              {t('domain.registerIntro')}
            </MainText>
          </View>
        )}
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
        <SectionTitle>{t('domain.basic')}</SectionTitle>
        <View style={[v2SectionStyles.panel, v2SectionStyles.inset]}>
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
          <Field label={t('domain.gender')}>
            <SectionTabs
              value={form.gender ?? ''}
              options={[
                {value: 'male', label: t('domain.male')},
                {value: 'female', label: t('domain.female')},
              ]}
              onChange={v => update('gender', v)}
            />
          </Field>
        </View>
        <SectionTitle>{t('domain.additionalInformation')}</SectionTitle>
        <V2Disclosure title={t('domain.church')}>
          {date('registeredAt', t('domain.registeredAt'))}
          <SelectField
            appearance="grouped"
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
        </V2Disclosure>
        <V2Disclosure title={t('domain.personal')}>
          {input('occupation', t('domain.occupation'))}
          {input('school', t('domain.school'))}
          {input('address', t('domain.address'))}
          {input('detailAddress', t('domain.detailAddress'))}
          {input('homePhone', t('domain.homePhone'))}
          <SelectField
            appearance="grouped"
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
        </V2Disclosure>
      </ScreenLayout>
    </SafeAreaModal>
  );
}

const styles = StyleSheet.create({
  affiliation: {marginTop: spacing.xs},
  failure: {backgroundColor: DESTRUCTIVE.EXTRA_LIGHT},
});
