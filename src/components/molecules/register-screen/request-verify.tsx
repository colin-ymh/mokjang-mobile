import {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useDispatch, useSelector} from 'react-redux';
import {UserApi} from '../../../api/user/user.api';
import {setAuthorizationToken} from '../../../api/authorize-axios';
import {setUser} from '../../../redux/reducers/user-reducer';
import Loading from '../../atoms/common/loading/loading';
import ToastPopup from '../../atoms/common/popup/toast-popup';
import {TOAST_DIRECTION} from '../../atoms/common/popup/toast-popup.view';
import {AuthApi, IS_TEST} from '../../../api/auth/auth.api';

import RequestVerifyView from './request-verify.view';
import {BLANK} from '../../../constants/common';
import {getFormattedMobilePhone, getFormattedName} from '../../../utils/format';
import {DESTRUCTIVE} from '../../../constants/style/color';
import {showErrorAlert} from '../../../utils/error-handler';
import {RootState} from '../../../redux/store';

const RequestVerify = () => {
  const dispatch = useDispatch();
  const {t} = useTranslation();
  const {provider, providerId} = useSelector((state: RootState) => state.auth);

  const authApi = new AuthApi(false);

  const [isErrorShown, setIsErrorShown] = useState<boolean>(false);
  const [errorText, setErrorText] = useState<string>(BLANK);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const [name, setName] = useState<string>(BLANK);
  const [mobilePhone, setMobilePhone] = useState<string>(BLANK);
  const [verifyNumber, setVerifyNumber] = useState<string>(BLANK);

  // 요청 여부
  const [isRequested, setIsRequested] = useState<boolean>(false);
  // 인증 여부
  const [isVerified, setIsVerified] = useState<boolean>(false);
  // 개인정보 동의 여부
  const [isConsent, setIsConsent] = useState<boolean>(false);
  // 인증 시간 타이머
  const [second, setSecond] = useState<number>(0);

  const onChangeName = (event: string): void => {
    setName(getFormattedName(event));
  };

  const onChangeMobilePhone = (event: string): void => {
    setMobilePhone(getFormattedMobilePhone(event));
  };

  const onChangeVerifyNumber = (event: string): void => {
    setVerifyNumber(event.slice(0, 6));
  };

  const onPressRequest = async () => {
    try {
      const response = await authApi.getVerificationRequest(
        {},
        {
          name,
          mobilePhone: mobilePhone.replace(/-/g, ''),
          isTest: IS_TEST.PRODUCTION,
        },
      );

      if (response.status >= 200 && response.status < 300) {
        setSecond(300);
        setIsRequested(true);
      }
    } catch (error: any) {
      showErrorAlert(error, t('register.requestFailed'));
    }
  };

  const onPressVerify = async () => {
    try {
      const response = await authApi.getVerificationVerify({
        code: verifyNumber,
      });
      if (!response.data?.verified) {
        setErrorText(t('register.verifyFailed'));
        setIsErrorShown(true);
        return;
      }
      setIsVerified(true);
    } catch {
      setIsVerified(false);
      setIsErrorShown(true);
      setErrorText(t('register.verifyFailed'));
    }
  };

  const onChangeConsent = (value: boolean) => {
    setIsConsent(value);
  };

  // 회원 가입 완료 버튼 이벤트
  const onPressDone = async () => {
    if (!isVerified || !isConsent || !provider || !providerId) return;
    setIsLoading(true);
    try {
      const response = await authApi.getSignIn({
        privacyPolicyAgreed: isConsent,
      });

      if (response.status === 201) {
        const login = await authApi.getMobileAuth({provider, providerId});
        if (!login.data.accessToken) {
          showErrorAlert(undefined, t('register.signInFailed'));
          return;
        }
        await setAuthorizationToken({
          accessToken: login.data.accessToken,
          refreshToken: login.data.refreshToken,
        });
        const userResponse = await new UserApi(false).getUser();
        dispatch(setUser(userResponse.data?.data ?? userResponse.data));
      }
    } catch (error) {
      showErrorAlert(error, t('register.failed'));
    } finally {
      setIsLoading(false);
    }
  };

  // 인증시간 타이머
  useEffect(() => {
    let timer: number | undefined;

    if (isRequested && second > 0) {
      timer = setInterval(() => {
        setSecond(prevSecond => prevSecond - 1);
      }, 1000) as unknown as number;
    }

    if (second === 0 && isRequested) {
      setIsRequested(false);
    }

    return () => {
      if (timer) {
        clearInterval(timer);
      }
    };
  }, [isRequested, second]);

  const props = {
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
  };

  return (
    <>
      <RequestVerifyView {...props} />
      {isErrorShown && (
        <ToastPopup
          text={errorText}
          setIsShow={setIsErrorShown}
          backgroundColor={DESTRUCTIVE.DEFAULT}
          direction={TOAST_DIRECTION.BOTTOM}
        />
      )}
      <Loading isShow={isLoading} />
    </>
  );
};

export default RequestVerify;
