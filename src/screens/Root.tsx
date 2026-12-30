import {
  AppToastHost,
  AppToastProvider,
} from '../components/atoms/common/popup/app-toast';
import AuthStack from '../navigators/auth-stack';
import {DefaultTheme, NavigationContainer} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {colors} from '../constants/style/tokens';

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.surface,
    card: colors.surface,
    text: colors.text,
    border: colors.border,
    notification: colors.danger,
  },
};

import {Provider} from 'react-redux';
import Store from '../redux/store';

const Root = () => {
  return (
    <Provider store={Store}>
      <SafeAreaProvider>
        <AppToastProvider>
          <NavigationContainer theme={theme}>
            <AuthStack />
          </NavigationContainer>
          <AppToastHost />
        </AppToastProvider>
      </SafeAreaProvider>
    </Provider>
  );
};

export default Root;
