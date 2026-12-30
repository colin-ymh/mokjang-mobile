import {useEffect, useRef, useState} from 'react';
import {Platform} from 'react-native';
import {useDispatch} from 'react-redux';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useTranslation} from 'react-i18next';
import Config from 'react-native-config';

import {GoogleSignin} from '@react-native-google-signin/google-signin';
import {
  getProfile,
  loginWithKakaoAccount,
} from '@react-native-seoul/kakao-login';
import NaverLogin from '@react-native-seoul/naver-login';

import {setAuthorizationToken} from '../../../api/authorize-axios';
import {setUser} from '../../../redux/reducers/user-reducer';

import {AUTH, AuthApi} from '../../../api/auth/auth.api';
import {UserApi} from '../../../api/user/user.api';

import {
  AUTH_STACK,
  AuthStackParams,
} from '../../../constants/navigator/navigator';
import {OAUTH_PROVIDER} from '../../../constants/common';
import {setProvider, setProviderId} from '../../../redux/reducers/auth-reducer';
import LoginView from './login.view';
import {showErrorAlert} from '../../../utils/error-handler';

type OauthListProps = NativeStackScreenProps<
  AuthStackParams,
  typeof AUTH_STACK.LOGIN.NAME
>;

const OauthList = ({navigation}: Pick<OauthListProps, 'navigation'>) => {
  const dispatch = useDispatch();
  const {t} = useTranslation();
  const busy = useRef(false);
  const [pending, setPending] = useState<AUTH>();
  const authApi = new AuthApi(false);
  const userApi = new UserApi(false);

  // 초기 설정
  useEffect(() => {
    NaverLogin.initialize({
      appName: 'ekkly',
      consumerKey: Config.NAVER_CONSUMER_KEY ?? '',
      consumerSecret: Config.NAVER_CONSUMER_SECRET ?? '',
      serviceUrlSchemeIOS: 'mokjang',
      disableNaverAppAuthIOS: true,
    });
  }, []);

  const onPressOauth = async (button: AUTH) => {
    const provider = providers[button];
    if (busy.current) return;
    busy.current = true;
    setPending(button);
    try {
      let providerId: string | undefined;

      if (provider === OAUTH_PROVIDER.GOOGLE) {
        if (Platform.OS === 'ios' && !Config.GOOGLE_IOS_CLIENT_ID) {
          throw new Error('Google 로그인 설정이 완료되지 않았습니다.');
        }
        GoogleSignin.configure({
          iosClientId: Config.GOOGLE_IOS_CLIENT_ID,
          webClientId: Config.GOOGLE_WEB_CLIENT_ID,
        });
        await GoogleSignin.hasPlayServices();
        const userInfo = await GoogleSignin.signIn();
        providerId = userInfo.data?.user.id;
      } else if (provider === OAUTH_PROVIDER.KAKAO) {
        await loginWithKakaoAccount();
        const profile = await getProfile();
        providerId = profile.id?.toString();
      } else if (provider === OAUTH_PROVIDER.NAVER) {
        const result = await NaverLogin.login();
        if (result.successResponse) {
          const naverProfile = await NaverLogin.getProfile(
            result.successResponse.accessToken,
          );
          providerId = naverProfile.response?.id?.toString();
        } else if (!result.failureResponse?.isCancel) {
          throw new Error(
            result.failureResponse?.lastErrorDescriptionFromNaverSDK ??
              result.failureResponse?.message ??
              '네이버 인증에 실패했습니다.',
          );
        }
      }

      if (!providerId) return;

      const response = await authApi.getMobileAuth({provider, providerId});

      if (response.data.accessToken) {
        await setAuthorizationToken({
          accessToken: response.data.accessToken,
          refreshToken: response.data.refreshToken,
        });

        const userResponse = await userApi.getUser();
        // GET /me 응답은 {data: user, timestamp} 래퍼 → 실제 user는 .data.data
        const me = userResponse.data?.data ?? userResponse.data;
        if (me) {
          dispatch(setUser(me));
        }
      } else if (response.data.temporal) {
        dispatch(setProvider(provider));
        dispatch(setProviderId(providerId));
        await setAuthorizationToken({temporalToken: response.data.temporal});
        navigation.navigate(AUTH_STACK.REGISTER.NAME);
      }
    } catch (error) {
      showErrorAlert(error, t('login.failed'));
    } finally {
      busy.current = false;
      setPending(undefined);
    }
  };

  const providers: Record<AUTH, OAUTH_PROVIDER> = {
    [AUTH.KAKAO]: OAUTH_PROVIDER.KAKAO,
    [AUTH.GOOGLE]: OAUTH_PROVIDER.GOOGLE,
    [AUTH.NAVER]: OAUTH_PROVIDER.NAVER,
  };
  return <LoginView onPressItem={onPressOauth} pending={pending} />;
};

export default OauthList;
