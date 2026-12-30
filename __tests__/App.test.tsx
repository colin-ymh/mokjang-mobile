/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';
import CheckButton from '../src/components/atoms/common/button/check-button';

import {Pressable} from 'react-native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {
  AppToastHost,
  AppToastProvider,
  useAppToast,
} from '../src/components/atoms/common/popup/app-toast';
import {MainText} from '../src/components/atoms/common/text/main-text';

jest.mock('react-native-config', () => ({}));
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(),
    signIn: jest.fn(),
  },
}));
jest.mock('@react-native-seoul/kakao-login', () => ({
  getProfile: jest.fn(),
  loginWithKakaoAccount: jest.fn(),
}));
jest.mock('@react-native-seoul/naver-login', () => ({
  __esModule: true,
  default: {initialize: jest.fn(), login: jest.fn(), getProfile: jest.fn()},
}));
jest.mock('@dr.pogodin/react-native-webview', () => 'WebView');
jest.mock('@react-native-cookies/cookies', () => ({
  set: jest.fn(),
  get: jest.fn(),
  clearAll: jest.fn(),
}));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});

// Regression: an SVG asset loaded as a number caused a native render error.
test('renders the shared check button', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<CheckButton value={true} />);
  });
});

function ToastFixture({modal}: {modal: boolean}) {
  const showToast = useAppToast();
  return (
    <>
      <Pressable
        testID="show-success-toast"
        onPress={() => showToast('Join request sent.')}
      />
      <AppToastHost />
      {modal && <AppToastHost modal />}
    </>
  );
}

test('a success toast carries over when the modal closes and then dismisses', async () => {
  jest.useFakeTimers();
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;
  const render = (modal: boolean) => (
    <SafeAreaProvider>
      <AppToastProvider>
        <ToastFixture modal={modal} />
      </AppToastProvider>
    </SafeAreaProvider>
  );
  const notices = () =>
    tree?.root
      .findAllByType(MainText)
      .filter(node => node.props.children === 'Join request sent.') ?? [];
  try {
    await ReactTestRenderer.act(() => {
      tree = ReactTestRenderer.create(render(true));
    });
    await ReactTestRenderer.act(() => {
      const trigger = tree?.root
        .findAllByProps({testID: 'show-success-toast'})
        .find(node => typeof node.props.onPress === 'function');
      trigger?.props.onPress();
    });
    expect(notices()).toHaveLength(1);
    await ReactTestRenderer.act(() => {
      tree?.update(render(false));
    });
    expect(notices()).toHaveLength(1);
    await ReactTestRenderer.act(() => {
      jest.advanceTimersByTime(2800);
    });
    expect(notices()).toHaveLength(0);
  } finally {
    await ReactTestRenderer.act(() => tree?.unmount());
    jest.useRealTimers();
  }
});
