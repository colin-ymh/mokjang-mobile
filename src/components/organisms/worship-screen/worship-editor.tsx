import {useAppToast} from '../../atoms/common/popup/app-toast';
import {useMemo, useRef, useState} from 'react';
import {Alert, Pressable, StyleSheet, TextInput, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {WorshipApi, WorshipInput} from '../../../api/worship/worship.api';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import useChurchGroups from '../../../hooks/use-church-groups';
import {Worship} from '../../../models/worship/worship';
import {showErrorAlert} from '../../../utils/error-handler';
import V2IconButton, {
  v2ActionStyles,
} from '../../atoms/common/button/v2-icon-button';
import SelectField from '../../atoms/common/input/select-field';
import {Field} from '../../atoms/common/layout/domain-elements';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import ScreenState from '../../atoms/common/state/screen-state';
import {MainText} from '../../atoms/common/text/main-text';

export default function WorshipEditor({
  churchId,
  worship,
  api,
  onClose,
  onSaved,
  onPreview,
}: {
  churchId: number;
  worship?: Worship;
  api: WorshipApi;
  onClose: () => void;
  onSaved: (input?: WorshipInput) => void;
  onPreview?: (
    values: Pick<Worship, 'title' | 'worshipDay' | 'repeatPeriod'>,
  ) => void;
}) {
  const {t, i18n} = useTranslation();
  const showToast = useAppToast();
  const language = i18n?.resolvedLanguage || i18n?.language || 'ko';
  const weekdayLabels = useMemo(() => {
    const formatter = new Intl.DateTimeFormat(language, {weekday: 'short'});
    return Array.from({length: 7}, (_, day) =>
      formatter.format(new Date(2024, 0, 7 + day)),
    );
  }, [language]);
  const [weekdayDiameter, setWeekdayDiameter] = useState(0);
  const {groups, loading, error, retry} = useChurchGroups(churchId);
  const [draft, setDraft] = useState<WorshipInput>(() => ({
    title: worship?.title ?? '',
    description: worship?.description ?? '',
    worshipDay: worship?.worshipDay ?? 0,
    repeatPeriod: worship?.repeatPeriod ?? 1,
    worshipTargetGroupIds: (
      worship?.worshipTargetGroupIds ??
      worship?.worshipTargetGroups?.map(item => item.group.id) ??
      []
    ).map(String),
  }));
  const lock = useRef(false);
  const [saving, setSaving] = useState(false);
  const close = () => {
    if (!lock.current) onClose();
  };
  const write = async (
    operation: () => Promise<unknown>,
    input?: WorshipInput,
  ) => {
    if (lock.current) return;
    lock.current = true;
    setSaving(true);
    try {
      if (input && worship) onPreview?.(input);
      await operation();
      showToast(t(input ? 'toast.saved' : 'toast.deleted'));
      onSaved(input);
    } catch (reason) {
      if (input && worship) onPreview?.(worship);
      showErrorAlert(reason);
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };
  const save = () => {
    const title = draft.title.trim();
    if (!title) return;
    const input = {...draft, title, description: draft.description.trim()};
    return write(
      () =>
        worship
          ? api.editWorship(churchId, worship.id, input)
          : api.createWorship(churchId, input),
      input,
    );
  };
  const remove = (id: string) =>
    Alert.alert(
      t('domain.deleteWorshipTitle'),
      t('domain.deleteWorshipMessage'),
      [
        {text: t('domain.cancel'), style: 'cancel'},
        {
          text: t('domain.delete'),
          style: 'destructive',
          onPress: () => write(() => api.deleteWorship(churchId, id)),
        },
      ],
    );
  return (
    <SafeAreaModal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={close}>
      <ScreenLayout
        width="form"
        grouped
        scroll
        edges={['top', 'left', 'right', 'bottom']}
        floatingHeader={
          <View style={v2ActionStyles.bar}>
            <V2IconButton
              icon="close"
              label={t('domain.cancel')}
              onPress={close}
              disabled={saving}
            />
            <View style={v2ActionStyles.group}>
              {worship && (
                <V2IconButton
                  icon="trash"
                  destructive
                  label={t('domain.delete')}
                  disabled={saving}
                  onPress={() => remove(worship.id)}
                />
              )}
              <V2IconButton
                icon="check"
                emphasis
                label={t('domain.save')}
                disabled={saving || !draft.title.trim()}
                onPress={save}
              />
            </View>
          </View>
        }>
        <View style={styles.form}>
          <MainText
            accessibilityRole="header"
            fontSize={typography.title}
            fontWeight={700}>
            {t(worship ? 'domain.editWorship' : 'domain.addWorship')}
          </MainText>
          <Field label={t('domain.worshipName')}>
            <TextInput
              style={styles.input}
              value={draft.title}
              maxLength={50}
              editable={!saving}
              accessibilityLabel={t('domain.worshipName')}
              placeholder={t('domain.worshipNameHint')}
              placeholderTextColor={colors.muted}
              onChangeText={title => setDraft(current => ({...current, title}))}
            />
          </Field>
          <SelectField
            label={t('domain.group')}
            hierarchy
            loading={loading}
            disabled={saving}
            value={draft.worshipTargetGroupIds[0] ?? 'all'}
            options={[
              {value: 'all', label: t('domain.allGroups'), standalone: true},
              ...groups,
            ]}
            onChange={value =>
              setDraft(current => ({
                ...current,
                worshipTargetGroupIds: value === 'all' ? [] : [value],
              }))
            }
          />
          {error && <ScreenState kind="error" onRetry={retry} />}
          <Field label={t('domain.worshipDayLabel')}>
            <View
              accessibilityRole="radiogroup"
              style={styles.weekdayRow}
              onLayout={({nativeEvent}) => {
                const gaps = spacing.xs * (weekdayLabels.length - 1);
                const available =
                  (nativeEvent.layout.width - gaps) / weekdayLabels.length;
                setWeekdayDiameter(
                  Math.max(0, Math.min(control.touch, Math.floor(available))),
                );
              }}>
              {weekdayLabels.map((label, day) => {
                const checked = day === draft.worshipDay;
                return (
                  <Pressable
                    key={day}
                    accessibilityRole="radio"
                    accessibilityLabel={t(`domain.weekdays.${day}`)}
                    accessibilityState={{checked, disabled: saving}}
                    disabled={saving}
                    onPress={() =>
                      setDraft(current => ({...current, worshipDay: day}))
                    }
                    style={styles.weekday}>
                    {weekdayDiameter > 0 && (
                      <View
                        style={[
                          styles.weekdayCircle,
                          {
                            width: weekdayDiameter,
                            height: weekdayDiameter,
                            borderRadius: weekdayDiameter / 2,
                          },
                          checked && styles.weekdaySelected,
                        ]}>
                        <MainText
                          color={checked ? colors.surface : colors.text}
                          fontSize={typography.secondary}
                          fontWeight={600}>
                          {label}
                        </MainText>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          </Field>
          <Field label={t('domain.worshipDescription')}>
            <TextInput
              style={[styles.input, styles.description]}
              value={draft.description}
              maxLength={500}
              editable={!saving}
              multiline
              accessibilityLabel={t('domain.worshipDescription')}
              placeholder={t('domain.worshipDescriptionHint')}
              placeholderTextColor={colors.muted}
              onChangeText={description =>
                setDraft(current => ({...current, description}))
              }
            />
          </Field>
        </View>
      </ScreenLayout>
    </SafeAreaModal>
  );
}

const styles = StyleSheet.create({
  form: {gap: spacing.lg, paddingBottom: spacing.xl},
  input: {
    backgroundColor: colors.surface,
    color: colors.text,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.control,
    padding: spacing.md,
    fontSize: typography.body,
  },
  weekdayRow: {flexDirection: 'row', gap: spacing.xs},
  weekday: {
    flex: 1,
    minHeight: control.touch,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: StyleSheet.hairlineWidth,
  },
  weekdaySelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  description: {minHeight: spacing.xl * 5, textAlignVertical: 'top'},
});
