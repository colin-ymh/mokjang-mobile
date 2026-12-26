import {View, StyleSheet} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useDispatch} from 'react-redux';
import {startDemo, stopDemo, DEMO_USER} from '../../api/demo-api';

import {AUTH_STACK, AuthStackParams} from '../../constants/navigator/navigator';
import OauthList from '../../components/organisms/login-screen/oauth-list';
import {showErrorAlert} from '../../utils/error-handler';
import Button from '../../components/atoms/common/button/button';
import {AuthApi} from '../../api/auth/auth.api';
import {UserApi} from '../../api/user/user.api';
import {setUser} from '../../redux/reducers/user-reducer';
import {IS_PRODUCTION} from '../../constants/env';
import {GRAY} from '../../constants/style/color';

type LoginScreenProps = NativeStackScreenProps<
  AuthStackParams,
  typeof AUTH_STACK.LOGIN.NAME
>;

const LoginScreen = ({navigation}: LoginScreenProps) => {
  const dispatch = useDispatch();
  const authApi = new AuthApi(false);
  const userApi = new UserApi(false);

  // 개발용: OAuth 키 없이 백엔드 테스트 계정(테스트/1)으로 로그인해 화면 검증.
  const onTestLogin = async () => {
    try {
      stopDemo();
      await authApi.getTestAuth({provider: '테스트', providerId: '1'});
      const userResponse = await userApi.getUser();
      const me = userResponse.data?.data ?? userResponse.data;
      if (me) {
        dispatch(setUser(me));
        navigation.navigate(AUTH_STACK.MAIN_BOTTOM_TAB.NAME);
      }
    } catch (error) {
      showErrorAlert(error, '테스트 로그인 실패');
    }
  };

  return (
    <View style={styles.container}>
      <OauthList navigation={navigation} />
      {__DEV__ && (
        <View style={styles.demoBox}>
          <Button
            text="가상 데이터 검증"
            onPress={() => {
              startDemo();
              dispatch(setUser(DEMO_USER));
              navigation.reset({
                index: 0,
                routes: [{name: AUTH_STACK.MAIN_BOTTOM_TAB.NAME}],
              });
            }}
          />
        </View>
      )}
      {__DEV__ && (
        <View style={styles.testBox}>
          <Button
            variant="secondary"
            text="공통 UI 검증"
            onPress={() => navigation.navigate(AUTH_STACK.FOUNDATION.NAME)}
          />
        </View>
      )}
      {__DEV__ && !IS_PRODUCTION && (
        <View style={styles.testBox}>
          <Button
            text={'🧪 테스트 로그인 (테스트/1)'}
            height={44}
            backgroundColor={GRAY.DARK}
            onPress={onTestLogin}
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {flex: 1},
  demoBox: {paddingHorizontal: 24, paddingBottom: 12},
  testBox: {paddingHorizontal: 24, paddingBottom: 12},
});

export default LoginScreen;
