import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {AUTH_STACK, AuthStackParams} from '../../constants/navigator/navigator';
import OauthList from '../../components/organisms/login-screen/oauth-list';

type LoginScreenProps = NativeStackScreenProps<
  AuthStackParams,
  typeof AUTH_STACK.LOGIN.NAME
>;

export default function LoginScreen({navigation}: LoginScreenProps) {
  return <OauthList navigation={navigation} />;
}
