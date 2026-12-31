import {useAppToast} from '../../atoms/common/popup/app-toast';
import SafeAreaModal from '../../atoms/common/layout/safe-area-modal';
import {isAxiosError} from 'axios';
import {ReactNode, useEffect, useRef, useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {useTranslation} from 'react-i18next';
import {
  colors,
  control,
  radius,
  spacing,
  typography,
} from '../../../constants/style/tokens';
import V2IconButton, {V2Icon} from '../../atoms/common/button/v2-icon-button';
import ScreenLayout from '../../atoms/common/layout/screen-layout';
import {Edge} from 'react-native-safe-area-context';
import {v2SectionStyles} from '../../atoms/common/layout/v2-section';
import BorderInput from '../../atoms/common/input/border-input';
import ConfirmationDialog from '../../atoms/common/popup/confirmation-dialog';
import BottomSheet from '../../atoms/common/popup/bottom-sheet';
import ScreenState from '../../atoms/common/state/screen-state';
import {Avatar} from '../../atoms/common/layout/domain-elements';
import {SkeletonRows} from '../../atoms/common/state/skeleton';
import {MainText} from '../../atoms/common/text/main-text';

export function useSettingsResource<T>(
  load: () => Promise<T>,
  key: string,
  {preserveOnError = false}: {preserveOnError?: boolean} = {},
) {
  const latest = useRef(load);
  latest.current = load;
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    attempt: number;
    value?: T;
    error?: boolean;
    errorStatus?: number;
  }>();
  useEffect(() => {
    let active = true;
    latest
      .current()
      .then(value => {
        if (active) setResult({key, attempt, value});
      })
      .catch(error => {
        if (active)
          setResult(previous => ({
            key,
            attempt,
            value:
              preserveOnError && previous?.key === key
                ? previous.value
                : undefined,
            error: true,
            errorStatus: isAxiosError(error)
              ? error.response?.status
              : undefined,
          }));
      });
    return () => {
      active = false;
    };
  }, [key, attempt, preserveOnError]);
  const current =
    result?.key === key &&
    (result.attempt === attempt || result.value !== undefined)
      ? result
      : undefined;
  const update = (value: T) => setResult({key, attempt, value});
  return {
    data: current?.value,
    update,
    error: current?.error,
    errorStatus: current?.errorStatus,
    loading: !current,
    reload: () => setAttempt(value => value + 1),
  };
}

type SettingsPerson = {name?: string; profileImageUrl?: string};

export function SettingsFrame({
  personName,
  parentTitle,
  person,
  context,
  back,
  actions,
  children,
  scroll = true,
  width,
  edges,
  scrollToTop,
}: {
  personName?: string;
  parentTitle?: string;
  person?: SettingsPerson;
  context?: string;
  back?: () => void;
  actions?: ReactNode;
  children: ReactNode;
  scroll?: boolean;
  width?: 'auth' | 'content' | 'form';
  edges?: Edge[];
  scrollToTop?: {visible: boolean; onPress: () => void};
}) {
  const {t} = useTranslation();
  const toolbar =
    back || actions ? (
      <View pointerEvents="box-none" style={styles.header}>
        {back && (
          <V2IconButton
            icon="back"
            label={
              parentTitle
                ? t('settings.backTo', {title: parentTitle})
                : t('common.back')
            }
            onPress={back}
          />
        )}
        <View pointerEvents="none" style={styles.fill} />
        {actions}
      </View>
    ) : undefined;
  return (
    <ScreenLayout
      grouped
      width={width}
      scroll={scroll}
      edges={edges ?? (back ? ['top', 'left', 'right', 'bottom'] : undefined)}
      scrollToTop={scrollToTop}
      contentStyle={[
        styles.content,
        scroll && toolbar ? styles.contentUnderToolbar : undefined,
      ]}
      floatingHeader={scroll ? toolbar : undefined}
      header={scroll ? undefined : toolbar}>
      {(personName || context) && (
        <View style={styles.heading}>
          {personName && (
            <View style={styles.headingTitle}>
              {person && (
                <Avatar uri={person.profileImageUrl} size={control.touch} />
              )}
              <MainText
                style={styles.fill}
                fontSize={typography.body}
                fontWeight={600}>
                {personName}
              </MainText>
            </View>
          )}
          {!!context && (
            <MainText fontSize={typography.secondary} color={colors.muted}>
              {context}
            </MainText>
          )}
        </View>
      )}
      {children}
    </ScreenLayout>
  );
}

export function SettingsSectionTitle({children}: {children: ReactNode}) {
  return (
    <MainText
      accessibilityRole="header"
      style={styles.sectionTitle}
      fontSize={typography.section}
      fontWeight={600}>
      {children}
    </MainText>
  );
}

export function SettingsInlineAction({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: 'retry' | 'down' | 'add';
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({pressed}) => [styles.inlineAction, pressed && styles.pressed]}>
      {icon === 'add' && (
        <V2Icon name="add" size={16} color={colors.accentText} />
      )}
      {icon !== 'retry' && (
        <MainText
          fontSize={typography.secondary}
          color={icon === 'add' ? colors.accentText : colors.muted}>
          {label}
        </MainText>
      )}
      {icon !== 'add' && (
        <V2Icon
          name={icon}
          size={18}
          color={icon === 'retry' ? colors.accentText : colors.muted}
        />
      )}
    </Pressable>
  );
}

export function SettingsPanel({children}: {children: ReactNode}) {
  return <View style={v2SectionStyles.panel}>{children}</View>;
}

export function SettingsRow({
  title,
  detail,
  person,
  avatarSize = control.icon,
  onPress,
  trailing,
  destructive,
  checked,
}: {
  title: string;
  detail?: string | readonly (string | undefined)[];
  person?: SettingsPerson;
  avatarSize?: number;
  onPress?: () => void;
  trailing?: ReactNode;
  destructive?: boolean;
  checked?: boolean;
}) {
  const {t} = useTranslation();
  const details =
    typeof detail === 'string'
      ? [detail || t('domain.notEntered')]
      : detail?.filter(line => !!line) ?? [];
  const content = (
    <>
      {person && <Avatar uri={person.profileImageUrl} size={avatarSize} />}
      <View style={[styles.fill, styles.rowCopy]}>
        <MainText
          color={destructive ? colors.danger : colors.text}
          fontSize={typography.body}
          fontWeight={500}>
          {title}
        </MainText>
        {details.map((line, index) => (
          <MainText
            key={`${index}:${line}`}
            color={colors.muted}
            fontSize={typography.secondary}>
            {line}
          </MainText>
        ))}
      </View>
      {trailing ??
        (checked === undefined ? (
          onPress && <V2Icon name="next" color={colors.muted} size={16} />
        ) : (
          <View style={[styles.radio, checked && styles.radioSelected]}>
            {checked && <View style={styles.radioDot} />}
          </View>
        ))}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole={checked === undefined ? 'button' : 'radio'}
      accessibilityState={checked === undefined ? undefined : {checked}}
      style={({pressed}) => [
        styles.row,
        details.length > 0 && styles.detailRow,
        pressed && styles.pressed,
      ]}
      onPress={onPress}>
      {content}
    </Pressable>
  ) : (
    <View style={[styles.row, details.length > 0 && styles.detailRow]}>
      {content}
    </View>
  );
}

export function SettingsDecisionButton({
  label,
  onPress,
  destructive = false,
}: {
  label: string;
  onPress: () => void;
  destructive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({pressed}) => [
        styles.approval,
        destructive && styles.reject,
        pressed && styles.pressed,
      ]}>
      <MainText
        fontSize={typography.body}
        fontWeight={600}
        color={destructive ? colors.danger : colors.accentText}>
        {label}
      </MainText>
    </Pressable>
  );
}

export function SettingsField({
  label,
  value,
  placeholder,
  onChange,
  onPress,
  numeric = false,
  multiline = false,
  disabled = false,
}: {
  label: string;
  value: string;
  placeholder?: string;
  onChange?: (value: string) => void;
  onPress?: () => void;
  numeric?: boolean;
  multiline?: boolean;
  disabled?: boolean;
}) {
  const {t} = useTranslation();
  const hint = placeholder ?? t('settings.enter', {label});
  return (
    <View style={styles.field}>
      <MainText fontSize={typography.secondary} fontWeight={600}>
        {label}
      </MainText>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          accessibilityValue={{text: value || hint}}
          accessibilityState={{disabled}}
          disabled={disabled}
          style={({pressed}) => [
            styles.inputTrigger,
            pressed && styles.pressed,
          ]}
          onPress={onPress}>
          <MainText
            style={styles.fill}
            fontSize={typography.body}
            color={value ? colors.text : colors.muted}>
            {value || hint}
          </MainText>
          <V2Icon name="search" size={18} color={colors.muted} />
        </Pressable>
      ) : (
        <BorderInput
          accessibilityLabel={label}
          placeholder={hint}
          value={value}
          onChangeText={onChange}
          editable={!disabled}
          keyboardType={numeric ? 'number-pad' : 'default'}
          multiline={multiline}
          style={styles.input}
        />
      )}
    </View>
  );
}

export function SettingsState({
  loading,
  error,
  errorStatus,
  empty,
  people,
  reload,
  children,
}: {
  loading: boolean;
  error?: boolean;
  errorStatus?: number;
  empty?: boolean;
  people?: boolean;
  reload: () => void;
  children: ReactNode;
}) {
  const {t} = useTranslation();
  if (loading)
    return <SkeletonRows kind={people ? 'member' : 'record'} roomy />;
  if (error)
    return (
      <ScreenState
        kind="error"
        onRetry={reload}
        message={
          errorStatus === 401
            ? t('settings.sessionExpired')
            : errorStatus === 403
            ? t('settings.noAccess')
            : errorStatus
            ? t('settings.loadFailedStatus', {status: errorStatus})
            : undefined
        }
      />
    );
  if (empty) return <ScreenState kind="empty" />;
  return <>{children}</>;
}

export function getSettingsSaveError(
  error: unknown,
  t: (key: string) => string,
) {
  const response = isAxiosError(error) ? error.response : undefined;
  const status = response?.status;
  const message: unknown = response?.data?.message;
  const serverReason =
    typeof message === 'string'
      ? message
      : Array.isArray(message)
      ? message.find((entry): entry is string => typeof entry === 'string')
      : undefined;
  const reason =
    status === 401
      ? t('settings.sessionExpired')
      : status === 403
      ? t('common.permissionDenied')
      : status === 429
      ? t('common.tryAgainLater')
      : status && status >= 400 && status < 500 && serverReason
      ? serverReason
      : t('domain.saveFailed');
  return status ? `${reason} (${status})` : reason;
}

export function getLeaderSaveError(
  error: unknown,
  t: (key: string, params?: Record<string, string>) => string,
) {
  const message = getSettingsSaveError(error, t);
  const response = isAxiosError(error) ? error.response : undefined;
  if (
    !response ||
    (response.status < 500 && response.data?.message !== '데이터베이스 에러')
  )
    return message;

  // These are public error messages from the leader endpoint. Never show
  // arbitrary database errors or stack traces in the app.
  const serverMessage = response.data?.message;
  let failure: string | undefined;
  switch (serverMessage) {
    case '교인 업데이트 도중 에러 발생':
      failure = t('settings.leaderSaveMemberUpdateFailed');
      break;
    case '사역그룹 역할 이력 업데이트 도중 에러 발생':
      failure = t('settings.leaderSaveRoleHistoryFailed');
      break;
    case '업데이트 도중 에러 발생':
      failure = t('settings.leaderSaveOrganizationUpdateFailed');
      break;
    case '데이터베이스 에러':
      failure = t('settings.leaderSaveDatabaseFailed');
      break;
  }

  const requestId = response.headers?.['x-request-id'];
  const time = new Date().toISOString();
  const details = [
    t('settings.leaderSaveFailedTime', {time}),
    typeof requestId === 'string' && /^[\w.-]{1,128}$/.test(requestId)
      ? t('settings.leaderSaveRequestId', {id: requestId})
      : undefined,
  ];
  return [message, failure, ...details].filter(Boolean).join('\n');
}

export function SettingsEdit({
  title,
  close,
  save,
  disabled,
  children,
  label,
  reset,
  onDelete,
  successMessage,
  presentation = 'sheet',
}: {
  title: string;
  close: () => void;
  save?: () => Promise<void>;
  disabled?: boolean;
  children: ReactNode;
  label?: string;
  reset?: () => void;
  onDelete?: () => void;
  successMessage?: string;
  presentation?: 'sheet' | 'fullScreen' | 'dialog' | 'destructiveDialog';
}) {
  const {t} = useTranslation();
  const showToast = useAppToast();
  const [saving, setSaving] = useState(false);
  const busy = useRef(false);
  const onClose = () => {
    if (!busy.current) close();
  };
  const confirm = save
    ? {
        label: label || t('domain.save'),
        disabled,
        loading: saving,
        onPress: async () => {
          if (busy.current || disabled) return;
          busy.current = true;
          setSaving(true);
          try {
            await save();
            if (successMessage) showToast(successMessage);
            close();
          } catch (reason) {
            showToast(getSettingsSaveError(reason, t), 'error');
          } finally {
            busy.current = false;
            setSaving(false);
          }
        },
      }
    : undefined;
  if (presentation === 'fullScreen') {
    return (
      <SafeAreaModal
        visible
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={onClose}>
        <SettingsFrame
          width="form"
          back={onClose}
          actions={
            confirm && (
              <V2IconButton
                icon="check"
                label={confirm.label}
                onPress={confirm.onPress}
                disabled={confirm.disabled}
                loading={confirm.loading}
                emphasis
              />
            )
          }>
          <SettingsSectionTitle>{title}</SettingsSectionTitle>
          {children}
        </SettingsFrame>
      </SafeAreaModal>
    );
  }
  if (presentation !== 'sheet' && confirm) {
    return (
      <ConfirmationDialog
        title={title}
        onClose={onClose}
        confirm={confirm}
        destructive={presentation === 'destructiveDialog'}>
        {children}
      </ConfirmationDialog>
    );
  }
  return (
    <BottomSheet
      visible
      scroll
      presentation="v2"
      prominentTitle
      title={title}
      onReset={
        reset &&
        (() => {
          if (!busy.current) reset();
        })
      }
      onDelete={onDelete}
      onClose={onClose}
      confirm={confirm}>
      {children}
    </BottomSheet>
  );
}

export function SettingsCheck({
  label,
  checked,
  disabled,
  onPress,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{checked, disabled}}
      disabled={disabled}
      onPress={onPress}
      style={styles.row}>
      <MainText
        style={styles.fill}
        fontSize={typography.body}
        color={disabled ? colors.muted : colors.text}>
        {label}
      </MainText>
      <View style={[styles.checkbox, checked && styles.checked]}>
        {checked && <V2Icon name="check" size={14} color={colors.accentText} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  headingTitle: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  header: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    minHeight: control.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fill: {flex: 1, minWidth: 0},
  content: {
    paddingHorizontal: spacing.xl,
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  contentUnderToolbar: {paddingTop: control.touch + spacing.lg * 2},
  heading: {gap: spacing.xs, marginBottom: spacing.sm},
  sectionTitle: {marginTop: spacing.sm},
  rowCopy: {gap: spacing.xs},
  detailRow: {minHeight: control.settingsDetailRow},
  field: {gap: spacing.sm},
  inputTrigger: {
    minHeight: control.settingsField,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.control,
    backgroundColor: colors.surface,
  },
  input: {minHeight: control.settingsField, fontSize: typography.body},
  pressed: {backgroundColor: colors.background},
  inlineAction: {
    minWidth: control.touch,
    minHeight: control.touch,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xs,
  },
  row: {
    minHeight: control.settingsRow,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  approval: {
    flex: 1,
    minHeight: control.settingsField,
    borderRadius: radius.control,
    backgroundColor: colors.summary,
    padding: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reject: {backgroundColor: colors.surface},
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {borderColor: colors.accentText},
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accentText,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checked: {backgroundColor: colors.summary, borderColor: colors.accentText},
});
