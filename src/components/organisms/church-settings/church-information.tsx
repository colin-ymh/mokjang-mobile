import {useAppToast} from '../../atoms/common/popup/app-toast';
import {useEffect, useRef, useState} from 'react';
import {Keyboard, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {Church, management} from '../../../api/management/management.api';
import {
  churchDenominations,
  customDenomination,
} from '../../../constants/church-denominations';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {colors, typography} from '../../../constants/style/tokens';
import SelectField from '../../atoms/common/input/select-field';
import AddressSearch from './address-search';
import V2IconButton from '../../atoms/common/button/v2-icon-button';
import {MainText} from '../../atoms/common/text/main-text';
import {
  SettingsEdit,
  SettingsField,
  SettingsFrame,
  SettingsPanel,
  SettingsRow,
  SettingsState,
  type useSettingsResource,
} from './settings-ui';

const fields = [
  'name',
  'pastor',
  'phone',
  'address',
  'detailAddress',
  'identifyNumber',
  'denomination',
] as const;
export default function ChurchInformation({
  churchId,
  owner,
  back,
  onLeave,
  info,
}: {
  churchId: number;
  owner: boolean;
  back: () => void;
  onLeave: () => void;
  info: ReturnType<typeof useSettingsResource<Church | undefined>>;
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const [draft, setDraft] = useState<Church>();
  const [address, setAddress] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const editBusy = useRef(false);
  const [writingDenomination, setWritingDenomination] = useState(false);
  const [action, setAction] = useState<'delete' | 'verify'>();
  const [deadline, setDeadline] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [code, setCode] = useState('');
  const codeRequest = useRef(false);
  useEffect(() => {
    if (!deadline) return;
    const update = () =>
      setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [deadline]);
  const closeEditor = () => {
    if (editBusy.current) return;
    if (address) setAddress(false);
    else setDraft(undefined);
  };
  const saveEditor = async () => {
    if (!draft?.name.trim() || editBusy.current) return;
    editBusy.current = true;
    const previous = info.data;
    const next = Object.fromEntries(
      fields.map(key => [key, (draft[key] || '').trim()]),
    );
    setSaving(true);
    setSaveError(false);
    if (previous) info.update({...previous, ...next});
    setDraft(undefined);
    try {
      await management.write(churchId, 'patch', '', next);
      showToast(t('toast.saved'));
      info.reload();
    } catch {
      if (previous) info.update(previous);
      setDraft(draft);
      setSaveError(true);
    } finally {
      editBusy.current = false;
      setSaving(false);
    }
  };
  return (
    <SettingsFrame
      parentTitle={t('settings.title')}
      back={back}
      actions={
        info.data && (
          <V2IconButton
            icon="edit"
            label={t('domain.edit')}
            onPress={() => {
              const value = info.data?.denomination;
              setWritingDenomination(
                !!value && !churchDenominations.some(item => item === value),
              );
              setSaveError(false);
              setDraft(info.data);
            }}
          />
        )
      }>
      <SettingsState {...info}>
        {info.data && (
          <>
            <SettingsPanel>
              {fields.map(key => (
                <SettingsRow
                  key={key}
                  title={t(`settings.churchFields.${key}`)}
                  detail={info.data![key] || ''}
                />
              ))}
            </SettingsPanel>
            {owner && (
              <SettingsPanel>
                <SettingsRow
                  title={t('settings.deleteChurch')}
                  destructive
                  onPress={() => {
                    setDeadline(0);
                    setCode('');
                    setAction('delete');
                  }}
                />
              </SettingsPanel>
            )}
          </>
        )}
      </SettingsState>
      {draft && (
        <SafeAreaModal
          visible
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={closeEditor}>
          {address ? (
            <SettingsFrame
              parentTitle={t('settings.churchInformation')}
              back={closeEditor}
              scroll={false}
              edges={['top', 'left', 'right', 'bottom']}>
              <AddressSearch
                onSelect={value => {
                  setDraft(previous =>
                    previous ? {...previous, address: value} : previous,
                  );
                  setAddress(false);
                }}
              />
            </SettingsFrame>
          ) : (
            <SettingsFrame
              parentTitle={t('settings.churchInformation')}
              back={closeEditor}
              edges={['top', 'left', 'right', 'bottom']}
              actions={
                <V2IconButton
                  icon="check"
                  label={t('domain.save')}
                  emphasis
                  loading={saving}
                  disabled={!draft.name.trim()}
                  onPress={saveEditor}
                />
              }>
              {saveError && (
                <MainText
                  accessibilityLiveRegion="polite"
                  color={colors.danger}>
                  {t('domain.saveFailed')}
                </MainText>
              )}
              {fields.map(key => {
                const label = t(`settings.churchFields.${key}`);
                if (key === 'address')
                  return (
                    <SettingsField
                      key={key}
                      label={label}
                      value={draft.address || ''}
                      placeholder={t('settings.roadAddressPlaceholder')}
                      onPress={() => {
                        if (editBusy.current) return;
                        Keyboard.dismiss();
                        setAddress(true);
                      }}
                    />
                  );
                if (key === 'denomination')
                  return (
                    <View key={key}>
                      <SelectField
                        label={label}
                        presentation="picker"
                        roomy
                        disabled={saving}
                        options={[
                          ...churchDenominations.map(value => ({
                            value,
                            label: value,
                          })),
                          {
                            value: customDenomination,
                            label: t('settings.customDenomination'),
                          },
                        ]}
                        value={
                          writingDenomination
                            ? customDenomination
                            : draft.denomination
                        }
                        onChange={value => {
                          const custom = value === customDenomination;
                          setWritingDenomination(custom);
                          setDraft(previous =>
                            previous
                              ? {
                                  ...previous,
                                  denomination: custom
                                    ? writingDenomination
                                      ? previous.denomination
                                      : ''
                                    : value,
                                }
                              : previous,
                          );
                        }}
                      />
                      {writingDenomination && (
                        <SettingsField
                          label={t('settings.customDenomination')}
                          value={draft.denomination || ''}
                          disabled={saving}
                          onChange={value =>
                            setDraft(previous =>
                              previous
                                ? {...previous, denomination: value}
                                : previous,
                            )
                          }
                        />
                      )}
                    </View>
                  );
                return (
                  <SettingsField
                    key={key}
                    label={label}
                    value={draft[key] || ''}
                    disabled={saving}
                    onChange={value =>
                      setDraft(previous =>
                        previous ? {...previous, [key]: value} : previous,
                      )
                    }
                  />
                );
              })}
            </SettingsFrame>
          )}
        </SafeAreaModal>
      )}
      {action && (action === 'delete' || action === 'verify') ? (
        <SettingsEdit
          presentation={action === 'verify' ? 'destructiveDialog' : 'dialog'}
          title={t('settings.deleteChurch')}
          close={() => {
            if (codeRequest.current) {
              codeRequest.current = false;
              setAction('verify');
            } else setAction(undefined);
          }}
          label={t(
            action === 'delete' ? 'settings.sendCode' : 'settings.verifyDelete',
          )}
          disabled={
            action === 'verify' && (seconds <= 0 || !/^\d{6}$/.test(code))
          }
          successMessage={action === 'verify' ? t('toast.deleted') : undefined}
          save={async () => {
            if (action === 'delete') {
              await management.write(
                churchId,
                'post',
                '/delete/phone-verification/requests',
                {isTest: false},
              );
              setDeadline(Date.now() + 300000);
              codeRequest.current = true;
            } else {
              await management.write(
                churchId,
                'delete',
                '/delete/phone-verification/confirm',
                {inputCode: code},
              );
              onLeave();
            }
          }}>
          <MainText fontSize={typography.body}>
            {t('settings.deleteChurchHint')}
          </MainText>
          {action === 'verify' && (
            <>
              <SettingsField
                label={t('settings.code')}
                numeric
                value={code}
                onChange={value =>
                  setCode(value.replace(/\D/g, '').slice(0, 6))
                }
              />
              <MainText fontSize={typography.body}>
                {seconds > 0
                  ? `${Math.floor(seconds / 60)}:${String(
                      seconds % 60,
                    ).padStart(2, '0')}`
                  : t('settings.codeExpired')}
              </MainText>
              {seconds === 0 && (
                <SettingsRow
                  title={t('settings.sendCode')}
                  onPress={() => {
                    setCode('');
                    setAction('delete');
                  }}
                />
              )}
            </>
          )}
        </SettingsEdit>
      ) : null}
    </SettingsFrame>
  );
}
