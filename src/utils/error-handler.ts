import {isAxiosError} from 'axios';
import {Alert} from 'react-native';
import {CustomError} from '../api/error/error';
import i18n from 'i18next';

export const showErrorAlert = (error: unknown, title?: string) => {
  const status =
    error instanceof CustomError
      ? error.statusCode
      : isAxiosError(error)
      ? error.response?.status
      : undefined;
  const messageKey =
    status === 401
      ? 'settings.sessionExpired'
      : status === 403
      ? 'common.permissionDenied'
      : status === 429
      ? 'common.tryAgainLater'
      : 'common.actionFailed';

  Alert.alert(title || i18n.t('common.errorTitle'), i18n.t(messageKey));
};
