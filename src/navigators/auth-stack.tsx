import {useEffect, useState} from 'react';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useDispatch, useSelector} from 'react-redux';
import {useTranslation} from 'react-i18next';

import {AUTH_STACK, AuthStackParams} from '../constants/navigator/navigator';
import LoginScreen from '../screens/auth-stack/login-screen';
import ChurchOnboardingScreen from '../screens/auth-stack/church-onboarding-screen';
import RegisterScreen from '../screens/auth-stack/register-screen';
import MainBottomTab from './main-bottom-tab';
import AppScreen from '../screens/app/app-screen';
import {hasAuthorizationSession} from '../api/authorize-axios';
import {UserApi} from '../api/user/user.api';
import {RootState} from '../redux/store';
import {setUser} from '../redux/reducers/user-reducer';
import ScreenLayout from '../components/atoms/common/layout/screen-layout';
import ScreenState from '../components/atoms/common/state/screen-state';
import {CustomError} from '../api/error/error';

const Stack = createNativeStackNavigator<AuthStackParams>();

export default function AuthStack() {
  const dispatch = useDispatch();
  const {t} = useTranslation();
  const signedIn = useSelector((state: RootState) =>
    Boolean(state.user.user.id),
  );
  const hasChurch = useSelector((state: RootState) =>
    Boolean(state.user.user.churchUser?.[0]?.churchId),
  );
  const [status, setStatus] = useState<'loading' | 'error' | 'ready'>(
    'loading',
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const restore = async () => {
      try {
        if (await hasAuthorizationSession()) {
          const {data} = await new UserApi(false).getUser();
          const user = data?.data ?? data;
          if (active && user?.id) dispatch(setUser(user));
        }
        if (active) setStatus('ready');
      } catch (error) {
        if (active)
          setStatus(
            error instanceof CustomError &&
              [401, 403].includes(error.statusCode)
              ? 'ready'
              : 'error',
          );
      }
    };
    restore();
    return () => {
      active = false;
    };
  }, [attempt, dispatch]);

  if (status !== 'ready') {
    return (
      <ScreenLayout grouped>
        <ScreenState
          kind={status === 'loading' ? 'loading' : 'error'}
          message={t(
            status === 'loading'
              ? 'login.restoringSession'
              : 'login.restoreFailed',
          )}
          onRetry={() => {
            setStatus('loading');
            setAttempt(current => current + 1);
          }}
        />
      </ScreenLayout>
    );
  }

  return (
    <Stack.Navigator screenOptions={{headerShown: false}}>
      {signedIn && hasChurch ? (
        <>
          <Stack.Screen
            name={AUTH_STACK.MAIN_BOTTOM_TAB.NAME}
            component={MainBottomTab}
          />
          <Stack.Screen name={AUTH_STACK.APP.NAME} component={AppScreen} />
        </>
      ) : signedIn ? (
        <Stack.Screen
          name={AUTH_STACK.CHURCH_ONBOARDING.NAME}
          component={ChurchOnboardingScreen}
        />
      ) : (
        <>
          <Stack.Screen name={AUTH_STACK.LOGIN.NAME} component={LoginScreen} />
          <Stack.Screen
            name={AUTH_STACK.REGISTER.NAME}
            component={RegisterScreen}
          />
        </>
      )}
    </Stack.Navigator>
  );
}
