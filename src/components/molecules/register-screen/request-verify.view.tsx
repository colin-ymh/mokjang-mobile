import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';

import BorderInput from '../../atoms/common/input/border-input';
import {MainText} from '../../atoms/common/text/main-text';
import Button from '../../atoms/common/button/button';
import {getIsWellFormedMobilePhone} from '../../../utils/check';
import {getMinuteFromSecond} from '../../../utils/date';
import {colors, spacing, typography} from '../../../constants/style/tokens';
import CheckButton from '../../atoms/common/button/check-button';

type RequestVerifyViewProps = {
  name: string;
  mobilePhone: string;
  verifyNumber: string;
  second: number;
  isRequested: boolean;
  isVerified: boolean;
  isConsent: boolean;
  onChangeName: (event: string) => void;
  onChangeMobilePhone: (event: string) => void;
  onChangeVerifyNumber: (event: string) => void;
  onPressRequest: () => void;
  onPressVerify: () => void;
  onChangeConsent: (value: boolean) => void;
  onPressDone: () => void;
};

const RequestVerifyView = ({
  name,
  mobilePhone,
  verifyNumber,
  second,
  isRequested,
  isVerified,
  isConsent,
  onChangeName,
  onChangeMobilePhone,
  onChangeVerifyNumber,
  onPressRequest,
  onPressVerify,
  onChangeConsent,
  onPressDone,
}: RequestVerifyViewProps) => {
  const {t} = useTranslation();

  const isTimeShown = !!second && !isVerified;

  return (
    <View style={styles.container}>
      <View style={styles.intro}>
        <MainText
          accessibilityRole="header"
          fontSize={typography.title}
          fontWeight={700}>
          {t('register.title')}
        </MainText>
        <MainText color={colors.muted}>{t('register.description')}</MainText>
      </View>
      <View style={styles.row}>
        <View style={styles.title}>
          <MainText>{t('name')}</MainText>
        </View>
        <View style={styles.inputContainer}>
          <BorderInput
            accessibilityLabel={t('name')}
            value={name}
            onChangeText={onChangeName}
            readOnly={isRequested}
            placeholder={t('placeholder.name')}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.title}>
          <MainText>{t('mobilePhone')}</MainText>
        </View>
        <View style={styles.inputContainer}>
          <BorderInput
            accessibilityLabel={t('mobilePhone')}
            value={mobilePhone}
            onChangeText={onChangeMobilePhone}
            readOnly={isRequested}
            placeholder={t('placeholder.mobilePhone')}
          />
        </View>
        <Button
          width="auto"
          height={44}
          text={t('register.sendCode')}
          disabled={
            !name.trim() ||
            !getIsWellFormedMobilePhone(mobilePhone) ||
            isRequested ||
            isVerified
          }
          onPress={onPressRequest}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.title}>
          <MainText>{t('verifyNumber')}</MainText>
        </View>
        <View style={styles.inputContainer}>
          <BorderInput
            accessibilityLabel={t('verifyNumber')}
            value={verifyNumber}
            onChangeText={onChangeVerifyNumber}
            readOnly={isVerified}
            placeholder={t('placeholder.verifyNumber')}
          />
        </View>
        <Button
          width="auto"
          height={44}
          text={t('register.verifyCode')}
          disabled={!isRequested || verifyNumber.length !== 6 || isVerified}
          onPress={onPressVerify}
        />
      </View>

      <View
        style={[
          styles.timeContainer,
          isTimeShown ? styles.timeShown : styles.timeHidden,
        ]}>
        <MainText>{getMinuteFromSecond(second)}</MainText>
      </View>

      <View style={styles.consentContainer}>
        <MainText style={styles.consentLabel} fontSize={typography.secondary}>
          {t('register.privacyConsent')}
        </MainText>
        <CheckButton value={isConsent} onChange={onChangeConsent} />
      </View>

      <Button
        onPress={onPressDone}
        height={40}
        text={t('register.createAccount')}
        disabled={!isConsent || !isVerified}
      />
    </View>
  );
};

export default RequestVerifyView;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.md,
  },
  intro: {gap: spacing.sm, marginBottom: spacing.md},

  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 50,
    gap: 10,
  },

  title: {
    justifyContent: 'center',
    alignItems: 'flex-start',
    width: 60,
  },

  inputContainer: {
    flex: 1,
    minWidth: 0,
  },

  timeContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: 10,
  },
  timeShown: {
    opacity: 1,
  },
  timeHidden: {
    opacity: 0,
    height: 0,
  },

  consentLabel: {flex: 1},
  consentContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
});
